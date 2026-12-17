import { useState } from 'react';
import { Minus, Pencil, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { formatLabel } from '../constants/pantryOptions.js';
import { formatFreshnessBadge } from '../utils/formatters.js';
import { AnimatedContent } from './reactbits/AnimatedContent.jsx';
import { SpotlightCard } from './reactbits/SpotlightCard.jsx';

export function PantryList({
  items,
  loading,
  viewMode = 'grid',
  onAdjustQuantity,
  onToggleShopping,
  onEditItem,
  onDeleteItem,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  if (loading) {
    return (
      <div className="panel">
        <div className="empty-state">Loading pantry inventory...</div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="panel">
        <div className="empty-state">
          <strong>No pantry items match your filters</strong>
          <p>
            Click <strong>Add Item</strong> to log groceries, clear active filters, or run{' '}
            <code>npm run seed</code> for sample kitchen stock.
          </p>
        </div>
      </div>
    );
  }

  function renderDeleteControl(item) {
    if (confirmDeleteId === item._id) {
      return (
        <>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => {
              onDeleteItem(item._id);
              setConfirmDeleteId(null);
            }}
          >
            Confirm
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setConfirmDeleteId(null)}
          >
            Cancel
          </button>
        </>
      );
    }

    return (
      <button
        type="button"
        className="btn btn-danger-outline btn-sm"
        aria-label={`Delete ${item.name}`}
        onClick={() => setConfirmDeleteId(item._id)}
      >
        <Trash2 size={13} />
      </button>
    );
  }

  if (viewMode === 'table') {
    return (
      <section className="panel" aria-label="Pantry inventory table">
        <div className="table-wrap">
          <table className="inventory-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Storage</th>
                <th>Quantity</th>
                <th>Freshness</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const badge = formatFreshnessBadge(item);
                const step = ['kg', 'l'].includes(item.unit.toLowerCase()) ? 0.5 : 1;
                return (
                  <tr key={item._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="thumb-sm"
                            loading="lazy"
                          />
                        ) : null}
                        <div>
                          <strong>{item.name}</strong>
                          {item.notes ? (
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {item.notes}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="tag">{formatLabel(item.category)}</span>
                    </td>
                    <td>{formatLabel(item.storage)}</td>
                    <td>
                      <div className="qty-controls">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          aria-label={`Decrease ${item.name} quantity`}
                          disabled={item.quantity <= 0}
                          onClick={() =>
                            onAdjustQuantity(
                              item,
                              Math.max(0, Number((item.quantity - step).toFixed(2)))
                            )
                          }
                        >
                          <Minus size={12} />
                        </button>
                        <span style={{ minWidth: 58, textAlign: 'center', fontWeight: 600 }}>
                          {item.quantity} {item.unit}
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          aria-label={`Increase ${item.name} quantity`}
                          onClick={() =>
                            onAdjustQuantity(item, Number((item.quantity + step).toFixed(2)))
                          }
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={`badge tone-${badge.tone}`}>{badge.label}</span>
                    </td>
                    <td>
                      <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onToggleShopping(item)}
                        >
                          {item.onShoppingList ? 'In List' : '+ List'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          aria-label={`Edit ${item.name}`}
                          onClick={() => onEditItem(item)}
                        >
                          <Pencil size={13} />
                        </button>
                        {renderDeleteControl(item)}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section className="pantry-grid" aria-label="Pantry inventory">
      {items.map((item, idx) => {
        const badge = formatFreshnessBadge(item);
        const step = ['kg', 'l'].includes(item.unit.toLowerCase()) ? 0.5 : 1;
        const spotlight =
          item.freshness === 'expired'
            ? 'rgba(239, 68, 68, 0.16)'
            : item.freshness === 'expiring_soon'
            ? 'rgba(245, 158, 11, 0.17)'
            : 'rgba(34, 197, 94, 0.14)';

        return (
          <AnimatedContent key={item._id} index={idx}>
            <SpotlightCard
              as="article"
              className={`item-card ${item.freshness}`}
              spotlightColor={spotlight}
            >
            <div>
              {item.imageUrl ? (
                <div className="card-media">
                  <img src={item.imageUrl} alt={item.name} loading="lazy" />
                  <span className={`badge tone-${badge.tone} media-overlay-badge`}>
                    {badge.label}
                  </span>
                </div>
              ) : null}

              <div className="card-top">
                <h3 className="card-title">{item.name}</h3>
                {!item.imageUrl ? (
                  <span className={`badge tone-${badge.tone}`}>{badge.label}</span>
                ) : null}
              </div>

              <div className="meta-row">
                <span className="tag">{formatLabel(item.storage)}</span>
                <span className="tag">{formatLabel(item.category)}</span>
                {item.isLowStock && item.quantity > 0 ? (
                  <span className="badge tone-warning">Low Stock</span>
                ) : null}
                {item.onShoppingList ? (
                  <span className="badge tone-neutral">On List</span>
                ) : null}
              </div>

              {item.notes ? (
                <p
                  style={{
                    margin: '0.5rem 0 0',
                    fontSize: '0.82rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {item.notes}
                </p>
              ) : null}
            </div>

            <div>
              <div className="qty-bar">
                <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>
                  {item.quantity} {item.unit}
                </span>
                <div className="qty-controls">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Decrease ${item.name} quantity`}
                    disabled={item.quantity <= 0}
                    onClick={() =>
                      onAdjustQuantity(
                        item,
                        Math.max(0, Number((item.quantity - step).toFixed(2)))
                      )
                    }
                  >
                    <Minus size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Increase ${item.name} quantity`}
                    onClick={() =>
                      onAdjustQuantity(item, Number((item.quantity + step).toFixed(2)))
                    }
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>

              <div className="card-actions" style={{ marginTop: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onToggleShopping(item)}
                >
                  <ShoppingCart size={13} />
                  {item.onShoppingList ? 'In List' : 'Add to List'}
                </button>

                <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => onEditItem(item)}
                  >
                    <Pencil size={13} />
                  </button>

                  {renderDeleteControl(item)}
                </div>
              </div>
            </div>
            </SpotlightCard>
          </AnimatedContent>
        );
      })}
    </section>
  );
}
