export const ITEM_CATEGORIES = [
  { value: 'produce', label: 'Produce' },
  { value: 'dairy', label: 'Dairy' },
  { value: 'grains', label: 'Grains & Pasta' },
  { value: 'protein', label: 'Protein' },
  { value: 'spices', label: 'Spices & Herbs' },
  { value: 'beverages', label: 'Beverages' },
  { value: 'snacks', label: 'Snacks' },
  { value: 'other', label: 'Other' },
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

export const COMMON_UNITS = ['pcs', 'g', 'kg', 'ml', 'L', 'cup', 'tbsp', 'cloves', 'pack'];

export function formatLabel(value) {
  if (!value) return '';
  return value
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
