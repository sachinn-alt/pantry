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
  currency = '₹',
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
        className="btn btn-danger-outline btn-icon"
        aria-label={`Delete ${item.name}`}
        onClick={() => setConfirmDeleteId(item._id)}
      >
        <Trash2 size={14} />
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
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const badge = formatFreshnessBadge(item);
                const step = ['kg', 'l'].includes(item.unit.toLowerCase()) ? 0.5 : 1;
                return (
                  <tr key={item._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="thumb-sm"
                            loading="lazy"
                          />
                        ) : null}
                        <div>
                          <strong
                            style={{
                              fontFamily: 'var(--font-headline)',
                              fontSize: '1.18rem',
                              fontWeight: 600,
                            }}
                          >
                            {item.name}
                          </strong>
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
                      <div className="pill-stepper">
                        <button
                          type="button"
                          className="stepper-btn"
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
                        <span className="stepper-value">
                          {item.quantity} {item.unit}
                        </span>
                        <button
                          type="button"
                          className="stepper-btn"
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
                      <span className={`badge tone-${badge.tone}`}>
                        <span className="status-dot" aria-hidden="true" />
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            item.onShoppingList ? 'btn-primary' : 'btn-secondary'
                          }`}
                          onClick={() => onToggleShopping(item)}
                        >
                          {item.onShoppingList ? 'In List' : '+ List'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-icon"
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
            ? 'rgba(186, 26, 26, 0.12)'
            : item.freshness === 'expiring_soon'
            ? 'rgba(180, 83, 9, 0.12)'
            : 'rgba(24, 51, 33, 0.08)';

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
                    <span className="badge media-badge-left">{formatLabel(item.storage)}</span>
                    <span className={`badge tone-${badge.tone} media-badge-right`}>
                      <span className="status-dot" aria-hidden="true" />
                      {badge.label}
                    </span>
                  </div>
                ) : null}

                <div className="card-content">
                  <div className="card-top">
                    <h3 className="card-title">{item.name}</h3>
                    {item.estimatedUnitPrice > 0 ? (
                      <span className="card-price">
                        {currency}
                        {Number(item.estimatedUnitPrice).toFixed(
                          item.estimatedUnitPrice % 1 === 0 ? 0 : 2
                        )}
                        /{item.unit}
                      </span>
                    ) : null}
                  </div>

                  <div className="meta-row">
                    <span className="tag">{formatLabel(item.category)}</span>
                    {!item.imageUrl ? (
                      <span className="tag">{formatLabel(item.storage)}</span>
                    ) : null}
                    {!item.imageUrl ? (
                      <span className={`badge tone-${badge.tone}`}>{badge.label}</span>
                    ) : null}
                    {item.isLowStock && item.quantity > 0 ? (
                      <span className="badge tone-warning">Low Stock</span>
                    ) : null}
                    {item.onShoppingList ? (
                      <span className="badge tone-neutral">On List</span>
                    ) : null}
                  </div>

                  {item.notes ? <p className="card-notes">{item.notes}</p> : null}
                </div>
              </div>

              <div className="card-footer-wrap">
                <div className="qty-bar">
                  <span className="summary-meta">Stock level</span>
                  <div className="pill-stepper">
                    <button
                      type="button"
                      className="stepper-btn"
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
                    <span className="stepper-value">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      className="stepper-btn"
                      aria-label={`Increase ${item.name} quantity`}
                      onClick={() =>
                        onAdjustQuantity(item, Number((item.quantity + step).toFixed(2)))
                      }
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>

                <div className="card-actions">
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      item.onShoppingList ? 'btn-primary' : 'btn-secondary'
                    }`}
                    onClick={() => onToggleShopping(item)}
                  >
                    <ShoppingCart size={13} />
                    {item.onShoppingList ? 'In List' : 'Add to List'}
                  </button>

                  <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-icon"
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
