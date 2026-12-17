import {
  buildDemoSeedState,
  resolveDemoCategoryImage,
  resolveDemoCuisineImage,
} from './demoSeed.js';

const STORAGE_KEY = 'pantry-demo-v3';
const MS_PER_DAY = 86_400_000;

const SINGULAR_EXCEPTIONS = new Set([
  'rice', 'oats', 'cheese', 'peas', 'lentils', 'chickpeas', 'noodles', 'pasta',
  'hummus', 'couscous', 'spinach', 'garlic', 'ginger', 'asparagus', 'lemongrass', 'masala',
]);

const PREP_MODIFIERS = new Set([
  'fresh', 'dried', 'ground', 'crushed', 'chopped', 'minced', 'sliced', 'diced',
  'whole', 'boneless', 'skinless', 'raw', 'cooked', 'smoked',
]);

const MASS_G = { g: 1, gram: 1, grams: 1, kg: 1000 };
const VOL_ML = { ml: 1, l: 1000, liter: 1000, liters: 1000, tsp: 5, tbsp: 15, cup: 240, cups: 240 };

function normalizeName(raw) {
  if (!raw) return '';
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned
    .split(' ')
    .map((word) => {
      if (SINGULAR_EXCEPTIONS.has(word) || word.length <= 3) return word;
      if (word === 'leaves') return 'leaf';
      if (word === 'chillies' || word === 'chilies') return 'chili';
      if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
      if (word.endsWith('oes') && word.length > 4) return word.slice(0, -2);
      if (word.endsWith('es') && /(sh|ch|x|z|s)es$/.test(word)) return word.slice(0, -2);
      if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
      return word;
    })
    .join(' ');
}

function stripPrep(norm) {
  const parts = norm.split(' ').filter((w) => !PREP_MODIFIERS.has(w));
  return parts.length > 0 ? parts.join(' ') : norm;
}

function ingredientsMatch(a, b) {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ca = stripPrep(na);
  const cb = stripPrep(nb);
  if (ca === cb) return true;
  const ta = ca.split(' ');
  const tb = cb.split(' ');
  return (ta.length > 1 && ta.includes(cb)) || (tb.length > 1 && tb.includes(ca));
}

function computeFreshness(item, now = new Date()) {
  const qty = Number(item.quantity ?? 0);
  const minQty = Number(item.minQuantity ?? 0);
  const isLowStock = qty > 0 && qty <= minQty;
  if (qty <= 0) return { freshness: 'out', daysRemaining: null, isLowStock: true };
  if (!item.expiryDate) return { freshness: 'no_expiry', daysRemaining: null, isLowStock };
  const exp = new Date(item.expiryDate);
  if (Number.isNaN(exp.getTime())) return { freshness: 'no_expiry', daysRemaining: null, isLowStock };
  const utcExp = Date.UTC(exp.getUTCFullYear(), exp.getUTCMonth(), exp.getUTCDate());
  const utcNow = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysRemaining = Math.round((utcExp - utcNow) / MS_PER_DAY);
  const freshness = daysRemaining < 0 ? 'expired' : daysRemaining <= 3 ? 'expiring_soon' : 'fresh';
  return { freshness, daysRemaining, isLowStock };
}

function convertUnit(qty, fromUnit, toUnit) {
  const from = (fromUnit || 'pcs').toLowerCase().trim();
  const to = (toUnit || 'pcs').toLowerCase().trim();
  if (from === to) return qty;
  if (MASS_G[from] && MASS_G[to]) return (qty * MASS_G[from]) / MASS_G[to];
  if (VOL_ML[from] && VOL_ML[to]) return (qty * VOL_ML[from]) / VOL_ML[to];
  return null;
}

function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.items) && Array.isArray(parsed?.recipes)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed state
  }
  const seeded = buildDemoSeedState();
  writeState(seeded);
  return seeded;
}

function writeState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted browsers
  }
}

export function resetDemoState() {
  const seeded = buildDemoSeedState();
  writeState(seeded);
  return seeded;
}

const FRESHNESS_ORDER = { expired: 0, expiring_soon: 1, fresh: 2, no_expiry: 3, out: 4 };

function getUsableItems(items) {
  return items
    .map((item) => ({ ...item, ...computeFreshness(item) }))
    .filter((item) => item.quantity > 0 && item.freshness !== 'expired')
    .sort((a, b) => (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999));
}

const SUBSTITUTIONS = {
  basil: ['dried oregano', 'dried thyme', 'fresh cilantro'],
  oregano: ['dried thyme', 'basil'],
  thyme: ['dried oregano', 'basil'],
  cilantro: ['fresh basil', 'curry leaf'],
  'curry leaf': ['bay leaf', 'fresh cilantro'],
  'bay leaf': ['dried thyme', 'dried oregano'],
  'garam masala': ['cumin seed', 'cinnamon stick', 'cardamom pod'],
  'cumin seed': ['garam masala', 'smoked paprika'],
  'smoked paprika': ['red chili flake', 'garam masala'],
  paprika: ['red chili flake', 'garam masala'],
  'red chili flake': ['smoked paprika', 'black peppercorn'],
  'chili flake': ['smoked paprika', 'black peppercorn'],
  'coconut milk': ['yogurt'],
  yogurt: ['coconut milk'],
  pasta: ['basmati rice'],
  'basmati rice': ['pasta'],
  lemon: ['tomato'],
  garlic: ['onion', 'ginger'],
  ginger: ['garlic'],
  onion: ['garlic'],
  'chicken thigh': ['minced lamb', 'egg', 'shrimp'],
  'minced lamb': ['chicken thigh', 'egg'],
  shrimp: ['chicken thigh', 'egg'],
};

function findSubstitute(name, usableItems) {
  const norm = normalizeName(name);
  if (!norm) return null;
  const core = stripPrep(norm);
  const candidates = SUBSTITUTIONS[norm] ?? SUBSTITUTIONS[core];
  if (!candidates) return null;

  for (const cand of candidates) {
    const match = usableItems.find(
      (item) => item.quantity > 0 && !ingredientsMatch(norm, item.name) && ingredientsMatch(cand, item.name)
    );
    if (match) {
      return {
        pantryItemId: match._id,
        pantryItemName: match.name,
        quantity: match.quantity,
        unit: match.unit,
      };
    }
  }
  return null;
}

function scoreRecipe(recipe, usableItems) {
  const matchedIngredients = [];
  const missingIngredients = [];
  const expiringSoonMatches = [];

  for (const ing of recipe.ingredients) {
    const match = usableItems.find((item) => ingredientsMatch(ing.name, item.name));
    if (match) {
      const entry = {
        ...ing,
        pantryItemId: match._id,
        pantryItemName: match.name,
        pantryCategory: match.category,
        pantryFreshness: match.freshness,
        daysRemaining: match.daysRemaining,
      };
      matchedIngredients.push(entry);
      if (match.freshness === 'expiring_soon') expiringSoonMatches.push(entry);
    } else {
      missingIngredients.push({
        ...ing,
        substitute: findSubstitute(ing.name, usableItems),
      });
    }
  }

  const total = recipe.ingredients.length || 1;
  const matchPercent = Math.round((matchedIngredients.length / total) * 100);
  const canCookNow = missingIngredients.length === 0;
  const substitutableCount = missingIngredients.filter((m) => Boolean(m.substitute)).length;
  return {
    ...recipe,
    matchPercent,
    canCookNow,
    substitutableCount,
    urgencyScore: matchPercent + expiringSoonMatches.length * 25,
    matchedIngredients,
    missingIngredients,
    expiringSoonMatches,
  };
}

export const demoApi = {
  async getHealth() {
    return { service: 'pantry-static-demo', database: { status: 'demo-local', readyState: 1 } };
  },
  async getAnalytics() {
    const state = readState();
    const inStock = state.items.filter((i) => i.quantity > 0);
    const storageMap = {};
    const catMap = {};
    inStock.forEach((i) => {
      storageMap[i.storage] = (storageMap[i.storage] || 0) + 1;
      catMap[i.category] = (catMap[i.category] || 0) + 1;
    });
    return {
      storageBreakdown: Object.entries(storageMap).map(([storage, count]) => ({ storage, count })),
      categoryBreakdown: Object.entries(catMap).map(([category, count]) => ({ category, count })),
      totals: {
        totalDocuments: state.items.length,
        inStockCount: inStock.length,
        outOfStockCount: state.items.length - inStock.length,
        shoppingListCount: state.items.filter((i) => i.onShoppingList).length,
      },
      topCookedRecipes: state.recipes
        .filter((r) => r.timesCooked > 0)
        .sort((a, b) => b.timesCooked - a.timesCooked)
        .slice(0, 5),
    };
  },
  async listItems(params = {}) {
    const state = readState();
    const enriched = state.items.map((item) => ({ ...item, ...computeFreshness(item) }));
    const inStock = enriched.filter((i) => i.quantity > 0);
    const categoryBreakdown = inStock.reduce((acc, i) => {
      acc[i.category] = (acc[i.category] || 0) + 1;
      return acc;
    }, {});
    const shoppingItems = enriched.filter((i) => i.onShoppingList);
    const estimatedShoppingTotal = Number(
      shoppingItems
        .reduce((sum, i) => sum + (i.plannedBuyQty ?? 1) * (i.estimatedUnitPrice ?? 0), 0)
        .toFixed(2)
    );
    const summary = {
      totalInStock: inStock.length,
      expiringSoonCount: enriched.filter((i) => i.freshness === 'expiring_soon').length,
      expiredCount: enriched.filter((i) => i.freshness === 'expired').length,
      lowStockCount: enriched.filter((i) => i.isLowStock).length,
      shoppingListCount: shoppingItems.length,
      estimatedShoppingTotal,
      categoryBreakdown,
    };

    const q = (params.q || '').toLowerCase().trim();
    const items = enriched
      .filter((item) => {
        if (params.category && item.category !== params.category) return false;
        if (params.storage && item.storage !== params.storage) return false;
        if (params.freshness === 'low_stock' && !item.isLowStock) return false;
        if (params.freshness && params.freshness !== 'low_stock' && item.freshness !== params.freshness) return false;
        if (q && !item.name.toLowerCase().includes(q) && !(item.notes || '').toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const diff = FRESHNESS_ORDER[a.freshness] - FRESHNESS_ORDER[b.freshness];
        return diff !== 0 ? diff : a.name.localeCompare(b.name);
      });
    return { items, summary };
  },
  async uploadImage({ filename, contentType, dataBase64 }) {
    const state = readState();
    const id = `demo-img-${Date.now()}`;
    state.images = state.images || {};
    state.images[id] = dataBase64;
    writeState(state);
    return { _id: id, filename, contentType, imageUrl: dataBase64 };
  },
  async createItem(body) {
    const state = readState();
    const imageUrl =
      (body.imageId && state.images?.[body.imageId]) || resolveDemoCategoryImage(body.category);
    const created = { ...body, imageUrl, _id: `demo-i-${Date.now()}` };
    state.items.push(created);
    writeState(state);
    return { ...created, ...computeFreshness(created) };
  },
  async updateItem(id, body) {
    const state = readState();
    const idx = state.items.findIndex((i) => i._id === id);
    if (idx === -1) throw new Error('Item not found');
    const nextImageUrl =
      (body.imageId && state.images?.[body.imageId]) || state.items[idx].imageUrl;
    state.items[idx] = { ...state.items[idx], ...body, imageUrl: nextImageUrl };
    writeState(state);
    return { ...state.items[idx], ...computeFreshness(state.items[idx]) };
  },
  async bulkRestock(entries) {
    const state = readState();
    const updated = [];
    for (const entry of entries) {
      const idx = state.items.findIndex((i) => i._id === entry.id);
      if (idx !== -1) {
        state.items[idx] = {
          ...state.items[idx],
          quantity: Number((state.items[idx].quantity + entry.addQuantity).toFixed(2)),
          onShoppingList: false,
        };
        updated.push({ ...state.items[idx], ...computeFreshness(state.items[idx]) });
      }
    }
    writeState(state);
    return { restockedCount: updated.length, items: updated };
  },
  async generateShoppingList({ mode = 'low_and_expired', cuisine } = {}) {
    const state = readState();
    const generatedNames = [];

    if (mode === 'low_and_expired') {
      state.items.forEach((item) => {
        const status = computeFreshness(item);
        if (item.quantity <= (item.minQuantity ?? 1) || status.freshness === 'expired') {
          const eff = status.freshness === 'expired' ? 0 : item.quantity;
          item.onShoppingList = true;
          if (!item.plannedBuyQty || item.plannedBuyQty <= 0) {
            item.plannedBuyQty = Math.max(1, Number((((item.minQuantity ?? 1) * 2) - eff).toFixed(2)));
          }
          generatedNames.push(item.name);
        }
      });
    } else {
      const recipes = cuisine ? state.recipes.filter((r) => r.cuisine === cuisine) : state.recipes;
      const usable = getUsableItems(state.items);
      for (const recipe of recipes) {
        for (const ing of recipe.ingredients) {
          if (usable.some((u) => ingredientsMatch(ing.name, u.name))) continue;
          let target = state.items.find((i) => normalizeName(i.name) === normalizeName(ing.name));
          if (target) {
            target.onShoppingList = true;
            if (!target.plannedBuyQty || target.plannedBuyQty <= 0) {
              target.plannedBuyQty = Math.max(ing.quantity, target.minQuantity ?? 1);
            }
          } else {
            target = {
              _id: `demo-i-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: ing.name,
              category: 'other',
              storage: 'pantry',
              quantity: 0,
              unit: ing.unit || 'pcs',
              minQuantity: 1,
              plannedBuyQty: ing.quantity,
              estimatedUnitPrice: 0,
              imageUrl: resolveDemoCategoryImage('other'),
              expiryDate: null,
              onShoppingList: true,
              notes: `Generated for ${cuisine || 'multi-cuisine'} recipes`,
            };
            state.items.push(target);
          }
          if (!generatedNames.includes(target.name)) generatedNames.push(target.name);
        }
      }
    }

    writeState(state);
    const items = state.items
      .filter((i) => i.onShoppingList)
      .map((i) => ({ ...i, ...computeFreshness(i) }));
    const estimatedTotal = Number(
      items.reduce((sum, i) => sum + (i.plannedBuyQty ?? 1) * (i.estimatedUnitPrice ?? 0), 0).toFixed(2)
    );
    return {
      mode,
      cuisine: cuisine || null,
      generatedCount: generatedNames.length,
      generatedNames,
      estimatedTotal,
      items,
    };
  },
  async deleteItem(id) {
    const state = readState();
    state.items = state.items.filter((i) => i._id !== id);
    writeState(state);
    return { deletedId: id };
  },
  async listRecipes(params = {}) {
    const state = readState();
    const usable = getUsableItems(state.items);
    const q = (params.q || '').toLowerCase().trim();
    return state.recipes
      .filter((r) => !params.cuisine || r.cuisine === params.cuisine)
      .map((r) => scoreRecipe(r, usable))
      .filter((r) => {
        if (params.readyOnly === 'true' && !r.canCookNow) return false;
        if (q) {
          const hit =
            r.title.toLowerCase().includes(q) ||
            r.cuisine.toLowerCase().includes(q) ||
            r.ingredients.some((i) => i.name.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => (a.canCookNow !== b.canCookNow ? (a.canCookNow ? -1 : 1) : b.urgencyScore - a.urgencyScore));
  },
  async createRecipe(body) {
    const state = readState();
    const imageUrl =
      (body.imageId && state.images?.[body.imageId]) || resolveDemoCuisineImage(body.cuisine);
    const created = { ...body, imageUrl, _id: `demo-r-${Date.now()}`, timesCooked: 0 };
    state.recipes.push(created);
    writeState(state);
    return scoreRecipe(created, getUsableItems(state.items));
  },
  async updateRecipe(id, body) {
    const state = readState();
    const idx = state.recipes.findIndex((r) => r._id === id);
    if (idx === -1) throw new Error('Recipe not found');
    const existing = state.recipes[idx];
    const nextCuisine = body.cuisine ?? existing.cuisine;
    const nextImageUrl =
      body.imageId === null
        ? resolveDemoCuisineImage(nextCuisine)
        : (body.imageId && state.images?.[body.imageId]) || existing.imageUrl;
    state.recipes[idx] = { ...existing, ...body, imageUrl: nextImageUrl };
    writeState(state);
    return scoreRecipe(state.recipes[idx], getUsableItems(state.items));
  },
  async deleteRecipe(id) {
    const state = readState();
    state.recipes = state.recipes.filter((r) => r._id !== id);
    writeState(state);
    return { deletedId: id };
  },
  async cookRecipe(id, servings) {
    const state = readState();
    const recipe = state.recipes.find((r) => r._id === id);
    if (!recipe) throw new Error('Recipe not found');
    const targetServings = servings ?? recipe.servings;
    const scaleFactor = Number((targetServings / (recipe.servings || 1)).toFixed(4));
    const usable = getUsableItems(state.items);

    const deducted = [];
    const skipped = [];
    const restockTriggered = [];

    for (const ing of recipe.ingredients) {
      const match = usable.find((u) => u.quantity > 0 && ingredientsMatch(ing.name, u.name));
      if (!match) {
        skipped.push({ ingredient: ing.name, reason: 'Not in usable stock' });
        continue;
      }
      const amt = convertUnit(ing.quantity * scaleFactor, ing.unit, match.unit);
      if (amt === null) {
        skipped.push({ ingredient: ing.name, reason: `Unit mismatch (${ing.unit} vs ${match.unit})` });
        continue;
      }
      const idx = state.items.findIndex((i) => i._id === match._id);
      const nextQty = Math.max(0, Number((state.items[idx].quantity - amt).toFixed(2)));
      state.items[idx].quantity = nextQty;
      if (nextQty <= (state.items[idx].minQuantity ?? 1)) {
        state.items[idx].onShoppingList = true;
        restockTriggered.push(state.items[idx].name);
      }
      deducted.push({
        itemId: match._id,
        name: match.name,
        deductedAmount: Number(amt.toFixed(2)),
        remainingQuantity: nextQty,
        unit: match.unit,
      });
    }

    recipe.timesCooked = (recipe.timesCooked || 0) + 1;
    writeState(state);
    return { recipe, targetServings, scaleFactor, deducted, skipped, restockTriggered };
  },
  async shopMissingIngredients(id) {
    const state = readState();
    const recipe = state.recipes.find((r) => r._id === id);
    if (!recipe) throw new Error('Recipe not found');
    const scored = scoreRecipe(recipe, getUsableItems(state.items));
    const added = [];

    for (const missing of scored.missingIngredients) {
      const existing = state.items.find((i) => normalizeName(i.name) === normalizeName(missing.name));
      if (existing) {
        existing.onShoppingList = true;
        added.push(existing.name);
      } else {
        const created = {
          _id: `demo-i-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: missing.name,
          category: 'other',
          storage: 'pantry',
          quantity: 0,
          unit: missing.unit || 'pcs',
          minQuantity: 1,
          expiryDate: null,
          onShoppingList: true,
          notes: `Needed for ${recipe.title}`,
        };
        state.items.push(created);
        added.push(created.name);
      }
    }
    writeState(state);
    return { recipeTitle: recipe.title, addedCount: added.length, items: added };
  },
};
