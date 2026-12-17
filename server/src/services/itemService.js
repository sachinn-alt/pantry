import { PantryItem } from '../models/PantryItem.js';
import { Recipe } from '../models/Recipe.js';
import { AppError } from '../utils/AppError.js';
import {
  computeFreshnessStatus,
  ingredientsMatch,
  normalizeIngredientName,
} from '../utils/pantryHelpers.js';
import { escapeRegex } from '../validators/common.js';
import {
  ensureImageExists,
  findImageIdByKey,
  resolveCategoryImageKey,
} from './imageService.js';

const FRESHNESS_ORDER = {
  expired: 0,
  expiring_soon: 1,
  fresh: 2,
  no_expiry: 3,
  out: 4,
};

function enrichItem(doc, now = new Date()) {
  const status = computeFreshnessStatus(doc, now);
  return {
    ...doc,
    imageUrl: doc.imageId ? `/api/images/${doc.imageId}` : null,
    ...status,
  };
}

function sortByUrgency(a, b) {
  const rankDiff = FRESHNESS_ORDER[a.freshness] - FRESHNESS_ORDER[b.freshness];
  if (rankDiff !== 0) return rankDiff;

  if (a.daysRemaining !== null && b.daysRemaining !== null) {
    return a.daysRemaining - b.daysRemaining;
  }
  if (a.daysRemaining !== null) return -1;
  if (b.daysRemaining !== null) return 1;
  return a.name.localeCompare(b.name);
}

/**
 * Lists pantry items enriched with freshness status, category breakdown, and urgency sorting.
 */
export async function listItems({ q, category, storage, freshness, shoppingOnly } = {}) {
  const now = new Date();
  const allDocs = await PantryItem.find({}).lean();
  const allEnriched = allDocs.map((doc) => enrichItem(doc, now));

  const inStock = allEnriched.filter((item) => item.quantity > 0);
  const categoryBreakdown = inStock.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});

  const shoppingItems = allEnriched.filter((item) => item.onShoppingList);
  const estimatedShoppingTotal = Number(
    shoppingItems
      .reduce(
        (sum, item) => sum + (item.plannedBuyQty ?? 1) * (item.estimatedUnitPrice ?? 0),
        0
      )
      .toFixed(2)
  );

  const summary = {
    totalInStock: inStock.length,
    expiringSoonCount: allEnriched.filter((item) => item.freshness === 'expiring_soon').length,
    expiredCount: allEnriched.filter((item) => item.freshness === 'expired').length,
    lowStockCount: allEnriched.filter((item) => item.isLowStock).length,
    shoppingListCount: shoppingItems.length,
    estimatedShoppingTotal,
    categoryBreakdown,
  };

  const queryRegex = q ? new RegExp(escapeRegex(q), 'i') : null;

  const items = allEnriched
    .filter((item) => {
      if (shoppingOnly && !item.onShoppingList) return false;
      if (category && item.category !== category) return false;
      if (storage && item.storage !== storage) return false;
      if (freshness === 'low_stock' && !item.isLowStock) return false;
      if (freshness && freshness !== 'low_stock' && item.freshness !== freshness) return false;
      if (queryRegex && !queryRegex.test(item.name) && !queryRegex.test(item.notes || '')) {
        return false;
      }
      return true;
    })
    .sort(sortByUrgency);

  return {
    items,
    summary,
  };
}

/**
 * Retrieves one pantry item by ID or throws 404.
 */
export async function getItemById(id) {
  const item = await PantryItem.findById(id).lean();
  if (!item) {
    throw new AppError('Pantry item not found', 404, 'ITEM_NOT_FOUND');
  }
  return enrichItem(item);
}

/**
 * Creates a pantry item (or shopping list entry when quantity is 0 and onShoppingList is true).
 * Links a custom uploaded image or falls back to the seeded category image in MongoDB.
 */
export async function createItem(payload) {
  let imageId = payload.imageId ?? null;
  if (imageId) {
    await ensureImageExists(imageId);
  } else {
    imageId =
      (await findImageIdByKey(resolveCategoryImageKey(payload.category))) ??
      (await findImageIdByKey('cat-produce'));
  }

  const created = await PantryItem.create({
    ...payload,
    imageId,
  });
  return enrichItem(created.toObject());
}

/**
 * Updates an existing pantry item, ensuring normalizedName stays synchronized via save().
 */
export async function updateItem(id, payload) {
  const item = await PantryItem.findById(id);
  if (!item) {
    throw new AppError('Pantry item not found', 404, 'ITEM_NOT_FOUND');
  }

  if (payload.imageId) {
    await ensureImageExists(payload.imageId);
  }

  Object.assign(item, payload);
  await item.save();
  return enrichItem(item.toObject());
}

/**
 * Permanently deletes a pantry item.
 */
export async function deleteItem(id) {
  const deleted = await PantryItem.findByIdAndDelete(id).lean();
  if (!deleted) {
    throw new AppError('Pantry item not found', 404, 'ITEM_NOT_FOUND');
  }
  return { deletedId: id };
}

/**
 * Computes storage and category distribution via a single MongoDB $facet aggregation
 * alongside the most frequently cooked recipes.
 */
export async function getInventoryAnalytics() {
  const [facetResult, topCookedRecipes] = await Promise.all([
    PantryItem.aggregate([
      {
        $facet: {
          storageBreakdown: [
            { $match: { quantity: { $gt: 0 } } },
            { $group: { _id: '$storage', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ],
          categoryBreakdown: [
            { $match: { quantity: { $gt: 0 } } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1, _id: 1 } },
          ],
          totals: [
            {
              $group: {
                _id: null,
                totalDocuments: { $sum: 1 },
                inStockCount: { $sum: { $cond: [{ $gt: ['$quantity', 0] }, 1, 0] } },
                outOfStockCount: { $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] } },
                shoppingListCount: { $sum: { $cond: ['$onShoppingList', 1, 0] } },
              },
            },
          ],
        },
      },
    ]),
    Recipe.find({ timesCooked: { $gt: 0 } })
      .sort({ timesCooked: -1, title: 1 })
      .limit(5)
      .select('title cuisine timesCooked prepMinutes')
      .lean(),
  ]);

  const facets = facetResult[0] ?? {};
  const totals = facets.totals?.[0] ?? {
    totalDocuments: 0,
    inStockCount: 0,
    outOfStockCount: 0,
    shoppingListCount: 0,
  };

  return {
    storageBreakdown: (facets.storageBreakdown ?? []).map((entry) => ({
      storage: entry._id,
      count: entry.count,
    })),
    categoryBreakdown: (facets.categoryBreakdown ?? []).map((entry) => ({
      category: entry._id,
      count: entry.count,
    })),
    totals: {
      totalDocuments: totals.totalDocuments,
      inStockCount: totals.inStockCount,
      outOfStockCount: totals.outOfStockCount,
      shoppingListCount: totals.shoppingListCount,
    },
    topCookedRecipes,
  };
}

/**
 * Restocks multiple shopping-list items atomically using MongoDB bulkWrite.
 */
export async function bulkRestockItems(entries) {
  const uniqueIds = [...new Set(entries.map((entry) => entry.id))];
  const existingDocs = await PantryItem.find({ _id: { $in: uniqueIds } }).lean();

  if (existingDocs.length !== uniqueIds.length) {
    throw new AppError(
      'One or more selected pantry items no longer exist',
      404,
      'ITEM_NOT_FOUND'
    );
  }

  const quantityMap = new Map(existingDocs.map((doc) => [String(doc._id), doc]));
  const operations = entries.map((entry) => {
    const current = quantityMap.get(entry.id);
    const nextQuantity = Number((current.quantity + entry.addQuantity).toFixed(2));
    return {
      updateOne: {
        filter: { _id: entry.id },
        update: {
          $set: {
            quantity: nextQuantity,
            onShoppingList: false,
          },
        },
      },
    };
  });

  await PantryItem.bulkWrite(operations, { ordered: true });
  const updated = await PantryItem.find({ _id: { $in: uniqueIds } }).lean();

  return {
    restockedCount: updated.length,
    items: updated.map((doc) => enrichItem(doc)),
  };
}

/**
 * Generates or populates the shopping list either from low/expired stock
 * or from missing ingredients required by recipes of a chosen cuisine.
 */
export async function generateShoppingList({ mode = 'low_and_expired', cuisine } = {}) {
  const now = new Date();
  const pantryDocs = await PantryItem.find({});
  const generatedNames = [];

  if (mode === 'low_and_expired') {
    for (const doc of pantryDocs) {
      const status = computeFreshnessStatus(doc, now);
      if (doc.quantity <= doc.minQuantity || status.freshness === 'expired') {
        const effectiveStock = status.freshness === 'expired' ? 0 : doc.quantity;
        const suggestedBuy = Math.max(
          1,
          Number(((doc.minQuantity || 1) * 2 - effectiveStock).toFixed(2))
        );
        doc.onShoppingList = true;
        if (!doc.plannedBuyQty || doc.plannedBuyQty <= 0) {
          doc.plannedBuyQty = suggestedBuy;
        }
        await doc.save();
        generatedNames.push(doc.name);
      }
    }
  } else {
    const recipeFilter = cuisine ? { cuisine } : {};
    const recipes = await Recipe.find(recipeFilter).lean();
    const usableItems = pantryDocs
      .map((doc) => ({ ...doc.toObject(), ...computeFreshnessStatus(doc, now) }))
      .filter((item) => item.quantity > 0 && item.freshness !== 'expired');

    for (const recipe of recipes) {
      for (const ing of recipe.ingredients) {
        const inUsable = usableItems.some((item) =>
          ingredientsMatch(ing.normalizedName, item.normalizedName)
        );
        if (inUsable) continue;

        const key = normalizeIngredientName(ing.name);
        let targetDoc = pantryDocs.find((doc) => doc.normalizedName === key);

        if (targetDoc) {
          targetDoc.onShoppingList = true;
          if (!targetDoc.plannedBuyQty || targetDoc.plannedBuyQty <= 0) {
            targetDoc.plannedBuyQty = Math.max(ing.quantity, targetDoc.minQuantity || 1);
          }
          await targetDoc.save();
        } else {
          const fallbackImgId =
            (await findImageIdByKey('cat-other')) ?? (await findImageIdByKey('cat-produce'));
          targetDoc = await PantryItem.create({
            name: ing.name,
            normalizedName: key,
            category: 'other',
            storage: 'pantry',
            quantity: 0,
            unit: ing.unit || 'pcs',
            minQuantity: 1,
            onShoppingList: true,
            plannedBuyQty: ing.quantity,
            estimatedUnitPrice: 0,
            imageId: fallbackImgId,
            notes: `Generated for ${cuisine || 'multi-cuisine'} recipes`,
          });
          pantryDocs.push(targetDoc);
        }

        if (!generatedNames.includes(targetDoc.name)) {
          generatedNames.push(targetDoc.name);
        }
      }
    }
  }

  const allDocs = await PantryItem.find({ onShoppingList: true }).lean();
  const shoppingItems = allDocs.map((doc) => enrichItem(doc, now));
  const estimatedTotal = Number(
    shoppingItems
      .reduce(
        (sum, item) => sum + (item.plannedBuyQty ?? 1) * (item.estimatedUnitPrice ?? 0),
        0
      )
      .toFixed(2)
  );

  return {
    mode,
    cuisine: cuisine || null,
    generatedCount: generatedNames.length,
    generatedNames,
    estimatedTotal,
    items: shoppingItems,
  };
}
