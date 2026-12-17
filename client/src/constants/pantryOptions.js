export const ITEM_CATEGORIES = [
  { value: 'meat', label: 'Meat & Poultry' },
  { value: 'seafood', label: 'Seafood' },
  { value: 'spices', label: 'Spices & Masalas' },
  { value: 'herbs', label: 'Fresh & Dried Herbs' },
  { value: 'produce', label: 'Produce' },
  { value: 'dairy', label: 'Dairy & Eggs' },
  { value: 'grains', label: 'Grains & Pasta' },
  { value: 'condiments', label: 'Oils & Sauces' },
  { value: 'protein', label: 'Plant Protein' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'other', label: 'Other' },
];

export const CUISINE_STYLES = [
  'Indian',
  'Italian',
  'Mexican',
  'East Asian',
  'Thai',
  'Mediterranean',
  'Middle Eastern',
  'American',
  'French',
  'Fusion',
];

export const STORAGE_LOCATIONS = [
  { value: 'fridge', label: 'Fridge' },
  { value: 'freezer', label: 'Freezer' },
  { value: 'pantry', label: 'Pantry' },
  { value: 'counter', label: 'Counter' },
];

export const FRESHNESS_FILTERS = [
  { value: 'expiring_soon', label: 'Expiring Soon (≤ 3d)' },
  { value: 'expired', label: 'Expired' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'fresh', label: 'Fresh' },
  { value: 'out', label: 'Out of Stock' },
];

export const COMMON_UNITS = ['pcs', 'g', 'kg', 'ml', 'L', 'tsp', 'tbsp', 'cup', 'cloves', 'pack'];

const CATEGORY_LABEL_MAP = Object.fromEntries(
  ITEM_CATEGORIES.map((item) => [item.value, item.label])
);

export function formatLabel(value) {
  if (!value) return '';
  if (CATEGORY_LABEL_MAP[value]) return CATEGORY_LABEL_MAP[value];
  return value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
