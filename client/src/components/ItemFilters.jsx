import {
  FRESHNESS_FILTERS,
  ITEM_CATEGORIES,
  STORAGE_LOCATIONS,
} from '../constants/pantryOptions.js';

export function ItemFilters({ filters, onChange, onReset }) {
  const hasFilters = Boolean(
    filters.q || filters.category || filters.storage || filters.freshness
  );

  return (
    <section className="filters-bar" aria-label="Inventory filters">
      <input
        type="search"
        aria-label="Search pantry items"
        className="input"
        placeholder="Search groceries, notes, or ingredients..."
        value={filters.q}
        onChange={(e) => onChange({ ...filters, q: e.target.value })}
      />

      <select
        aria-label="Filter by category"
        className="select"
        value={filters.category}
        onChange={(e) => onChange({ ...filters, category: e.target.value })}
      >
        <option value="">All categories</option>
        {ITEM_CATEGORIES.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by storage"
        className="select"
        value={filters.storage}
        onChange={(e) => onChange({ ...filters, storage: e.target.value })}
      >
        <option value="">All storage</option>
        {STORAGE_LOCATIONS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by freshness"
        className="select"
        value={filters.freshness}
        onChange={(e) => onChange({ ...filters, freshness: e.target.value })}
      >
        <option value="">All freshness</option>
        {FRESHNESS_FILTERS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>

      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={!hasFilters}
        onClick={onReset}
      >
        Reset
      </button>
    </section>
  );
}
