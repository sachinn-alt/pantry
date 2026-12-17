import { PantryItem } from '../models/PantryItem.js';
import { Recipe } from '../models/Recipe.js';
import { AppError } from '../utils/AppError.js';
import {
  computeFreshnessStatus,
  findSubstituteForIngredient,
  ingredientsMatch,
  normalizeIngredientName,
} from '../utils/pantryHelpers.js';
import { escapeRegex } from '../validators/common.js';
import {
  ensureImageExists,
  findImageIdByKey,
  resolveCuisineImageKey,
} from './imageService.js';

// Base conversions inside mass (grams) and volume (milliliters) for accurate stock deduction.
const MASS_IN_GRAMS = { g: 1, gram: 1, grams: 1, kg: 1000 };
const VOLUME_IN_ML = {
  ml: 1,
  l: 1000,
  liter: 1000,
  liters: 1000,
  tsp: 5,
  tbsp: 15,
  cup: 240,
  cups: 240,
};

/**
 * Converts a recipe ingredient quantity into the pantry item's unit when compatible.
 * Returns null if the units belong to incompatible dimensions (e.g. "pcs" vs "g").
 */
function convertToTargetUnit(quantity, fromUnit, toUnit) {
  const from = (fromUnit || 'pcs').toLowerCase().trim();
  const to = (toUnit || 'pcs').toLowerCase().trim();
  if (from === to) return quantity;

  if (MASS_IN_GRAMS[from] && MASS_IN_GRAMS[to]) {
    return (quantity * MASS_IN_GRAMS[from]) / MASS_IN_GRAMS[to];
  }
  if (VOLUME_IN_ML[from] && VOLUME_IN_ML[to]) {
    return (quantity * VOLUME_IN_ML[from]) / VOLUME_IN_ML[to];
  }
  return null;
}

/**
 * Builds an enriched pantry lookup list sorted FIFO (soonest expiry first)
 * excluding out-of-stock or expired items.
 */
function getUsablePantryItems(pantryDocs, now = new Date()) {
  return pantryDocs
    .map((doc) => ({ ...doc, ...computeFreshnessStatus(doc, now) }))
    .filter((item) => item.quantity > 0 && item.freshness !== 'expired')
    .sort((a, b) => {
      if (a.daysRemaining !== null && b.daysRemaining !== null) {
        return a.daysRemaining - b.daysRemaining;
      }
      if (a.daysRemaining !== null) return -1;
      if (b.daysRemaining !== null) return 1;
      return 0;
    });
}

/**
 * Evaluates a single recipe against usable pantry items, prioritizing expiring ingredients.
 */
function scoreRecipe(recipe, usableItems) {
  const matchedIngredients = [];
  const missingIngredients = [];
  const expiringSoonMatches = [];

  for (const ing of recipe.ingredients) {
    const match = usableItems.find((item) =>
      ingredientsMatch(ing.normalizedName, item.normalizedName)
    );

    if (match) {
      const entry = {
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        pantryItemId: match._id,
        pantryItemName: match.name,
        pantryCategory: match.category,
        pantryFreshness: match.freshness,
        daysRemaining: match.daysRemaining,
      };
      matchedIngredients.push(entry);
      if (match.freshness === 'expiring_soon') {
        expiringSoonMatches.push(entry);
      }
    } else {
      const ingNorm = ing.normalizedName || normalizeIngredientName(ing.name);
      missingIngredients.push({
        name: ing.name,
        quantity: ing.quantity,
        unit: ing.unit,
        substitute: findSubstituteForIngredient(ingNorm, usableItems),
      });
    }
  }

  const totalCount = recipe.ingredients.length || 1;
  const matchPercent = Math.round((matchedIngredients.length / totalCount) * 100);
  const canCookNow = missingIngredients.length === 0;
  const substitutableCount = missingIngredients.filter((m) => Boolean(m.substitute)).length;
  // Bonus weight encourages using ingredients expiring within 3 days before they spoil.
  const urgencyScore = matchPercent + expiringSoonMatches.length * 25;

  return {
    ...recipe,
    imageUrl: recipe.imageId ? `/api/images/${recipe.imageId}` : null,
    matchPercent,
    canCookNow,
    substitutableCount,
    urgencyScore,
    matchedIngredients,
    missingIngredients,
    expiringSoonMatches,
  };
}

/**
 * Lists all recipes filtered by cuisine/search and scored against live pantry stock.
 */
export async function listRecipes({ q, cuisine, readyOnly } = {}) {
  const now = new Date();
  const filter = {};
  if (cuisine) {
    filter.cuisine = cuisine;
  }

  const [recipes, pantryDocs] = await Promise.all([
    Recipe.find(filter).lean(),
    PantryItem.find({}).lean(),
  ]);

  const usableItems = getUsablePantryItems(pantryDocs, now);
  const queryRegex = q ? new RegExp(escapeRegex(q), 'i') : null;

  return recipes
    .map((recipe) => scoreRecipe(recipe, usableItems))
    .filter((recipe) => {
      if (readyOnly && !recipe.canCookNow) return false;
      if (queryRegex) {
        const matchesTitle = queryRegex.test(recipe.title);
        const matchesCuisine = queryRegex.test(recipe.cuisine || '');
        const matchesIngredient = recipe.ingredients.some((i) => queryRegex.test(i.name));
        if (!matchesTitle && !matchesCuisine && !matchesIngredient) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.canCookNow !== b.canCookNow) return a.canCookNow ? -1 : 1;
      if (b.urgencyScore !== a.urgencyScore) return b.urgencyScore - a.urgencyScore;
      return a.prepMinutes - b.prepMinutes;
    });
}

async function resolveRecipeImageId(imageId, cuisine, currentImageId = undefined) {
  if (imageId) {
    await ensureImageExists(imageId);
    return imageId;
  }
  if (imageId === null || currentImageId === undefined) {
    return (
      (await findImageIdByKey(resolveCuisineImageKey(cuisine))) ??
      (await findImageIdByKey('cuisine-indian'))
    );
  }
  return currentImageId;
}

async function scoreSingleRecipe(recipeObj) {
  const pantryDocs = await PantryItem.find({}).lean();
  const usableItems = getUsablePantryItems(pantryDocs);
  return scoreRecipe(recipeObj, usableItems);
}

/**
 * Creates a new custom recipe and returns it scored against current pantry stock.
 */
export async function createRecipe(payload) {
  const imageId = await resolveRecipeImageId(payload.imageId, payload.cuisine);
  const created = await Recipe.create({
    ...payload,
    imageId,
  });
  return scoreSingleRecipe(created.toObject());
}

/**
 * Updates an existing recipe's details, ingredients, or dish image and re-scores stock match.
 */
export async function updateRecipe(id, payload) {
  const existing = await Recipe.findById(id);
  if (!existing) {
    throw new AppError('Recipe not found', 404, 'RECIPE_NOT_FOUND');
  }

  const nextCuisine = payload.cuisine ?? existing.cuisine;
  const nextImageId = await resolveRecipeImageId(payload.imageId, nextCuisine, existing.imageId);

  const updatableFields = ['title', 'cuisine', 'prepMinutes', 'servings', 'ingredients', 'instructions'];
  for (const field of updatableFields) {
    if (payload[field] !== undefined) {
      existing[field] = payload[field];
    }
  }
  existing.imageId = nextImageId;

  await existing.save();
  return scoreSingleRecipe(existing.toObject());
}

/**
 * Deletes a recipe by ID.
 */
export async function deleteRecipe(id) {
  const deleted = await Recipe.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError('Recipe not found', 404, 'RECIPE_NOT_FOUND');
  }
  return { deletedId: id };
}

/**
 * Deducts used ingredient quantities (scaled by target servings) from matching non-expired
 * pantry stock, auto-adds low items to the shopping list, and increments timesCooked.
 */
export async function cookRecipe(id, { servings } = {}) {
  const recipe = await Recipe.findById(id);
  if (!recipe) {
    throw new AppError('Recipe not found', 404, 'RECIPE_NOT_FOUND');
  }

  const targetServings = servings ?? recipe.servings;
  const scaleFactor = Number((targetServings / (recipe.servings || 1)).toFixed(4));

  const now = new Date();
  const pantryDocs = await PantryItem.find({});
  const usableById = new Map(
    getUsablePantryItems(
      pantryDocs.map((doc) => doc.toObject()),
      now
    ).map((item) => [String(item._id), item])
  );

  const usableDocs = pantryDocs
    .filter((doc) => usableById.has(String(doc._id)))
    .sort((a, b) => {
      const aDays = usableById.get(String(a._id)).daysRemaining;
      const bDays = usableById.get(String(b._id)).daysRemaining;
      if (aDays !== null && bDays !== null) return aDays - bDays;
      if (aDays !== null) return -1;
      if (bDays !== null) return 1;
      return 0;
    });

  const deducted = [];
  const skipped = [];
  const restockTriggered = [];

  for (const ing of recipe.ingredients) {
    const matchDoc = usableDocs.find(
      (doc) => doc.quantity > 0 && ingredientsMatch(ing.normalizedName, doc.normalizedName)
    );

    if (!matchDoc) {
      skipped.push({ ingredient: ing.name, reason: 'Not in usable stock' });
      continue;
    }

    const scaledQuantity = ing.quantity * scaleFactor;
    const amountInPantryUnit = convertToTargetUnit(scaledQuantity, ing.unit, matchDoc.unit);
    if (amountInPantryUnit === null) {
      skipped.push({
        ingredient: ing.name,
        reason: `Unit mismatch (${ing.unit} vs ${matchDoc.unit})`,
      });
      continue;
    }

    const nextQty = Math.max(0, Number((matchDoc.quantity - amountInPantryUnit).toFixed(2)));
    matchDoc.quantity = nextQty;
    if (nextQty <= matchDoc.minQuantity) {
      matchDoc.onShoppingList = true;
      restockTriggered.push(matchDoc.name);
    }

    await matchDoc.save();
    deducted.push({
      itemId: matchDoc._id,
      name: matchDoc.name,
      deductedAmount: Number(amountInPantryUnit.toFixed(2)),
      remainingQuantity: nextQty,
      unit: matchDoc.unit,
    });
  }

  recipe.timesCooked += 1;
  await recipe.save();

  return {
    recipe: recipe.toObject(),
    targetServings,
    scaleFactor,
    deducted,
    skipped,
    restockTriggered,
  };
}

/**
 * Adds any missing recipe ingredients onto the shopping list in MongoDB.
 */
export async function addMissingIngredientsToShoppingList(id) {
  const recipe = await Recipe.findById(id).lean();
  if (!recipe) {
    throw new AppError('Recipe not found', 404, 'RECIPE_NOT_FOUND');
  }

  const allPantryDocs = await PantryItem.find({});
  const usableItems = getUsablePantryItems(allPantryDocs.map((doc) => doc.toObject()));
  const scored = scoreRecipe(recipe, usableItems);

  const addedOrFlagged = [];

  for (const missing of scored.missingIngredients) {
    const key = normalizeIngredientName(missing.name);
    const existingDoc = allPantryDocs.find((doc) => doc.normalizedName === key);

    if (existingDoc) {
      if (!existingDoc.onShoppingList) {
        existingDoc.onShoppingList = true;
        await existingDoc.save();
      }
      addedOrFlagged.push(existingDoc.name);
    } else {
      const fallbackImgId =
        (await findImageIdByKey('cat-other')) ?? (await findImageIdByKey('cat-produce'));
      const created = await PantryItem.create({
        name: missing.name,
        normalizedName: key,
        category: 'other',
        storage: 'pantry',
        quantity: 0,
        unit: missing.unit || 'pcs',
        minQuantity: 1,
        onShoppingList: true,
        imageId: fallbackImgId,
        notes: `Needed for ${recipe.title}`,
      });
      allPantryDocs.push(created);
      addedOrFlagged.push(created.name);
    }
  }

  return {
    recipeTitle: recipe.title,
    addedCount: addedOrFlagged.length,
    items: addedOrFlagged,
  };
}
