import { LayoutGrid, RotateCcw, Search, Table } from 'lucide-react';
import {
  FRESHNESS_FILTERS,
  ITEM_CATEGORIES,
  STORAGE_LOCATIONS,
} from '../constants/pantryOptions.js';

const QUICK_PILL_CATEGORIES = ['meat', 'seafood', 'spices', 'herbs', 'produce', 'grains', 'dairy'];

export function ItemFilters({
  filters,
  summary,
  viewMode,
  onViewModeChange,
  onChange,
  onReset,
}) {
  const hasFilters = Boolean(
    filters.q || filters.category || filters.storage || filters.freshness
  );
  const breakdown = summary?.categoryBreakdown ?? {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <section className="filters-bar" aria-label="Inventory filters">
        <div className="search-pill">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search pantry items"
            placeholder="Search spices, herbs, meats, produce..."
            value={filters.q}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
          />
        </div>

        <select
          aria-label="Filter by category"
          className="filter-select-pill"
          value={filters.category}
          onChange={(e) => onChange({ ...filters, category: e.target.value })}
        >
          <option value="">Category: All</option>
          {ITEM_CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by storage"
          className="filter-select-pill"
          value={filters.storage}
          onChange={(e) => onChange({ ...filters, storage: e.target.value })}
        >
          <option value="">Storage: All</option>
          {STORAGE_LOCATIONS.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by freshness"
          className="filter-select-pill"
          value={filters.freshness}
          onChange={(e) => onChange({ ...filters, freshness: e.target.value })}
        >
          <option value="">Freshness: All</option>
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
          <RotateCcw size={13} />
          Reset
        </button>
      </section>

      <div className="toolbar-row">
        <div className="pill-strip" role="group" aria-label="Quick category filters">
          <button
            type="button"
            className={`filter-pill ${filters.category === '' ? 'active' : ''}`}
            onClick={() => onChange({ ...filters, category: '' })}
          >
            All ({summary?.totalInStock ?? 0})
          </button>
          {ITEM_CATEGORIES.filter((c) => QUICK_PILL_CATEGORIES.includes(c.value)).map((cat) => (
            <button
              key={cat.value}
              type="button"
              className={`filter-pill ${filters.category === cat.value ? 'active' : ''}`}
              onClick={() =>
                onChange({
                  ...filters,
                  category: filters.category === cat.value ? '' : cat.value,
                })
              }
            >
              {cat.label} ({breakdown[cat.value] ?? 0})
            </button>
          ))}
        </div>

        <div className="view-switch" role="group" aria-label="Inventory layout switcher">
          <button
            type="button"
            className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => onViewModeChange('grid')}
          >
            <LayoutGrid size={14} aria-hidden="true" />
            Grid
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => onViewModeChange('table')}
          >
            <Table size={14} aria-hidden="true" />
            Table
          </button>
        </div>
      </div>
    </div>
  );
}
