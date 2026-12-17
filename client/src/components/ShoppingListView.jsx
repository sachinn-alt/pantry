import { useState } from 'react';
import { Check, CheckCheck, Plus, Trash2 } from 'lucide-react';
import { COMMON_UNITS, formatLabel } from '../constants/pantryOptions.js';
import { formatApiError } from '../utils/formatters.js';

export function ShoppingListView({
  items,
  onRestockItem,
  onBulkRestock,
  onAddQuickItem,
  onRemoveFromList,
}) {
  const [restockQty, setRestockQty] = useState({});
  const [quickName, setQuickName] = useState('');
  const [quickUnit, setQuickUnit] = useState('pcs');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittingQuick, setSubmittingQuick] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const shoppingItems = items.filter((item) => item.onShoppingList);

  function getTargetQty(item) {
    return restockQty[item._id] ?? String(Math.max(1, item.minQuantity || 1));
  }

  async function handleQuickAdd(event) {
    event.preventDefault();
    setErrorMsg('');

    if (quickName.trim().length < 2) {
      setErrorMsg('Enter an item name of at least 2 characters.');
      return;
    }

    setSubmittingQuick(true);
    try {
      await onAddQuickItem({
        name: quickName.trim(),
        category: 'other',
        storage: 'pantry',
        quantity: 0,
        unit: quickUnit,
        minQuantity: 1,
        onShoppingList: true,
        notes: 'Added to shopping list',
      });
      setQuickName('');
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setSubmittingQuick(false);
    }
  }

  async function handleRestockAll() {
    setErrorMsg('');
    const entries = [];
    for (const item of shoppingItems) {
      const parsed = Number.parseFloat(getTargetQty(item));
      if (Number.isNaN(parsed) || parsed <= 0) {
        setErrorMsg(`Invalid bought quantity for "${item.name}".`);
        return;
      }
      entries.push({ id: item._id, addQuantity: parsed });
    }

    setBulkBusy(true);
    try {
      await onBulkRestock(entries);
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <section className="panel" aria-label="Shopping list">
      <div className="panel-header">
        <h2>Restock Shopping List ({shoppingItems.length})</h2>
        {shoppingItems.length > 1 ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={bulkBusy}
            onClick={handleRestockAll}
          >
            <CheckCheck size={14} />
            {bulkBusy ? 'Restocking...' : `Restock All (${shoppingItems.length})`}
          </button>
        ) : null}
      </div>

      <div className="panel-body" style={{ borderBottom: '1px solid var(--border-color)' }}>
        {errorMsg ? (
          <div className="banner banner-error" role="alert">
            <span>{errorMsg}</span>
          </div>
        ) : null}

        <form onSubmit={handleQuickAdd} className="restock-inline">
          <input
            aria-label="New shopping item name"
            className="input"
            style={{ flex: '1 1 220px' }}
            placeholder="Quick add grocery item to buy (e.g. Coconut Milk)..."
            value={quickName}
            onChange={(e) => setQuickName(e.target.value)}
          />
          <select
            aria-label="New shopping item unit"
            className="select"
            style={{ width: 110 }}
            value={quickUnit}
            onChange={(e) => setQuickUnit(e.target.value)}
          >
            {COMMON_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-primary btn-sm" disabled={submittingQuick}>
            <Plus size={14} />
            Add to List
          </button>
        </form>
      </div>

      {shoppingItems.length === 0 ? (
        <div className="empty-state">
          <strong>Your shopping list is clear</strong>
          <p>Items running low or missing from recipes will show up here for easy restocking.</p>
        </div>
      ) : (
        <div className="shopping-list">
          {shoppingItems.map((item) => {
            const targetQty = getTargetQty(item);
            return (
              <div key={item._id} className="shopping-row">
                <div>
                  <strong>{item.name}</strong>
                  <div className="meta-row" style={{ marginTop: 2 }}>
                    <span className="tag">{formatLabel(item.storage)}</span>
                    <span>
                      Current: {item.quantity} {item.unit}
                    </span>
                    {item.notes ? <span>• {item.notes}</span> : null}
                  </div>
                </div>

                <div className="restock-inline">
                  <label htmlFor={`restock-${item._id}`} style={{ fontSize: '0.8rem' }}>
                    Bought qty:
                  </label>
                  <input
                    id={`restock-${item._id}`}
                    type="number"
                    min="0.1"
                    step="0.1"
                    className="input"
                    style={{ width: 85 }}
                    value={targetQty}
                    onChange={(e) =>
                      setRestockQty((prev) => ({ ...prev, [item._id]: e.target.value }))
                    }
                  />
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    {item.unit}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const added = Number.parseFloat(targetQty);
                      if (Number.isNaN(added) || added <= 0) {
                        setErrorMsg('Bought quantity must be greater than zero.');
                        return;
                      }
                      setErrorMsg('');
                      onRestockItem(item, Number((item.quantity + added).toFixed(2)));
                    }}
                  >
                    <Check size={14} />
                    Mark Bought
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    aria-label={`Remove ${item.name} from shopping list`}
                    onClick={() => onRemoveFromList(item)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
