import { PantryItem } from '../models/PantryItem.js';
import { AppError } from '../utils/AppError.js';
import { computeFreshnessStatus } from '../utils/pantryHelpers.js';
import { escapeRegex } from '../validators/common.js';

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

  const summary = {
    totalInStock: inStock.length,
    expiringSoonCount: allEnriched.filter((item) => item.freshness === 'expiring_soon').length,
    expiredCount: allEnriched.filter((item) => item.freshness === 'expired').length,
    lowStockCount: allEnriched.filter((item) => item.isLowStock).length,
    shoppingListCount: allEnriched.filter((item) => item.onShoppingList).length,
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
 */
export async function createItem(payload) {
  const created = await PantryItem.create(payload);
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
