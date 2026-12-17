const SINGULAR_EXCEPTIONS = new Set([
  'rice',
  'oats',
  'cheese',
  'peas',
  'lentils',
  'chickpeas',
  'noodles',
  'pasta',
  'hummus',
  'couscous',
  'spinach',
  'garlic',
  'ginger',
]);

const MS_PER_DAY = 86_400_000;

/**
 * Normalizes an ingredient or pantry item name into a consistent singular key
 * so "Fresh Tomatoes", "tomatoes", and "Tomato" match reliably during recipe scoring.
 */
export function normalizeIngredientName(rawName) {
  if (!rawName || typeof rawName !== 'string') return '';

  const cleaned = rawName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const tokens = cleaned.split(' ').map((word) => {
    if (SINGULAR_EXCEPTIONS.has(word) || word.length <= 3) return word;
    if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
    if (word.endsWith('oes') && word.length > 4) return word.slice(0, -2);
    if (word.endsWith('es') && /(sh|ch|x|z|s)es$/.test(word)) return word.slice(0, -2);
    if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
    return word;
  });

  return tokens.join(' ');
}

function toUtcDayEpoch(date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * Computes stock and expiry status for a pantry item using UTC calendar-day boundaries.
 */
export function computeFreshnessStatus(item, now = new Date()) {
  const quantity = Number(item.quantity ?? 0);
  const minQuantity = Number(item.minQuantity ?? 0);
  const isLowStock = quantity > 0 && quantity <= minQuantity;

  if (quantity <= 0) {
    return {
      freshness: 'out',
      daysRemaining: null,
      isLowStock: true,
    };
  }

  if (!item.expiryDate) {
    return {
      freshness: 'no_expiry',
      daysRemaining: null,
      isLowStock,
    };
  }

  const expiry = new Date(item.expiryDate);
  if (Number.isNaN(expiry.getTime())) {
    return {
      freshness: 'no_expiry',
      daysRemaining: null,
      isLowStock,
    };
  }

  const daysRemaining = Math.round((toUtcDayEpoch(expiry) - toUtcDayEpoch(now)) / MS_PER_DAY);

  let freshness = 'fresh';
  if (daysRemaining < 0) {
    freshness = 'expired';
  } else if (daysRemaining <= 3) {
    freshness = 'expiring_soon';
  }

  return {
    freshness,
    daysRemaining,
    isLowStock,
  };
}

/**
 * Matches an ingredient key against a usable pantry item key, allowing direct equality
 * or multi-word descriptors (e.g., "cheddar cheese" matches "cheese").
 */
export function ingredientsMatch(recipeNorm, pantryNorm) {
  if (!recipeNorm || !pantryNorm) return false;
  if (recipeNorm === pantryNorm) return true;

  const recipeTokens = recipeNorm.split(' ');
  const pantryTokens = pantryNorm.split(' ');

  return (
    (recipeTokens.length > 1 && recipeTokens.includes(pantryNorm)) ||
    (pantryTokens.length > 1 && pantryTokens.includes(recipeNorm))
  );
}
