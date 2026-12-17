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
  'asparagus',
  'lemongrass',
  'molasses',
  'masala',
]);

// Preparation/state modifiers ignored during ingredient matching while preserving
// distinct base forms such as "garlic powder" vs "garlic" or "chili flakes" vs "chili".
const MATCH_PREP_MODIFIERS = new Set([
  'fresh',
  'dried',
  'ground',
  'crushed',
  'chopped',
  'minced',
  'sliced',
  'diced',
  'whole',
  'boneless',
  'skinless',
  'raw',
  'cooked',
  'smoked',
]);

const MS_PER_DAY = 86_400_000;

function singularizeWord(word) {
  if (SINGULAR_EXCEPTIONS.has(word) || word.length <= 3) return word;
  if (word === 'leaves') return 'leaf';
  if (word === 'chillies' || word === 'chilies') return 'chili';
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('oes') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('es') && /(sh|ch|x|z|s)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

/**
 * Normalizes an ingredient or pantry item name into a consistent singular key
 * across meats, seafood, spices, herbs, and produce.
 */
export function normalizeIngredientName(rawName) {
  if (!rawName || typeof rawName !== 'string') return '';

  const cleaned = rawName
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  return cleaned.split(' ').map(singularizeWord).join(' ');
}

function stripPrepModifiers(normalizedName) {
  const filtered = normalizedName
    .split(' ')
    .filter((token) => !MATCH_PREP_MODIFIERS.has(token));
  return filtered.length > 0 ? filtered.join(' ') : normalizedName;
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
 * Matches a recipe ingredient key against a usable pantry item key,
 * handling preparation adjectives (e.g. "Fresh Basil" <-> "Basil",
 * "Ground Cumin" <-> "Cumin") and descriptor containment (e.g. "Chicken Breast" <-> "Chicken").
 */
export function ingredientsMatch(recipeNorm, pantryNorm) {
  if (!recipeNorm || !pantryNorm) return false;
  if (recipeNorm === pantryNorm) return true;

  const recipeCore = stripPrepModifiers(recipeNorm);
  const pantryCore = stripPrepModifiers(pantryNorm);
  if (recipeCore === pantryCore) return true;

  const recipeTokens = recipeCore.split(' ');
  const pantryTokens = pantryCore.split(' ');

  return (
    (recipeTokens.length > 1 && recipeTokens.includes(pantryCore)) ||
    (pantryTokens.length > 1 && pantryTokens.includes(recipeCore))
  );
}

// Culinary substitute lookup keyed by normalized ingredient or stripped core name.
export const INGREDIENT_SUBSTITUTIONS = {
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

/**
 * Finds an in-stock non-expired culinary substitute when a recipe ingredient is missing.
 */
export function findSubstituteForIngredient(ingredientNorm, usableItems = []) {
  const norm = normalizeIngredientName(ingredientNorm);
  if (!norm || !Array.isArray(usableItems) || usableItems.length === 0) return null;

  const core = stripPrepModifiers(norm);
  const candidates = INGREDIENT_SUBSTITUTIONS[norm] ?? INGREDIENT_SUBSTITUTIONS[core];
  if (!candidates?.length) return null;

  for (const candidate of candidates) {
    const candNorm = normalizeIngredientName(candidate);
    const match = usableItems.find(
      (item) =>
        item.quantity > 0 &&
        !ingredientsMatch(norm, item.normalizedName) &&
        ingredientsMatch(candNorm, item.normalizedName)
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
