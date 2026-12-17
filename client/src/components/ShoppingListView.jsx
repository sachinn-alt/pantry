import { useState } from 'react';
import { Check, CheckCheck, ClipboardCopy, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import {
  COMMON_UNITS,
  CUISINE_STYLES,
  ITEM_CATEGORIES,
  formatLabel,
} from '../constants/pantryOptions.js';
import { formatApiError } from '../utils/formatters.js';
import { AnimatedContent } from './reactbits/AnimatedContent.jsx';
import { CountUp } from './reactbits/CountUp.jsx';
import { SpotlightCard } from './reactbits/SpotlightCard.jsx';

const CURRENCIES = ['₹', '$', '€', '£'];

export function ShoppingListView({
  items,
  currency,
  onCurrencyChange,
  onRestockItem,
  onBulkRestock,
  onUpdateCostFields,
  onGenerateList,
  onAddQuickItem,
  onRemoveFromList,
}) {
  const [buyQtyDraft, setBuyQtyDraft] = useState({});
  const [unitPriceDraft, setUnitPriceDraft] = useState({});
  const [budgetCap, setBudgetCap] = useState(() => {
    try {
      return localStorage.getItem('pantry-budget-cap') || '1500';
    } catch {
      return '1500';
    }
  });

  const [genCuisine, setGenCuisine] = useState('Indian');
  const [genBusy, setGenBusy] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);

  const [quickName, setQuickName] = useState('');
  const [quickCategory, setQuickCategory] = useState('produce');
  const [quickQty, setQuickQty] = useState('1');
  const [quickUnit, setQuickUnit] = useState('pcs');
  const [quickPrice, setQuickPrice] = useState('50');
  const [submittingQuick, setSubmittingQuick] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const shoppingItems = items.filter((item) => item.onShoppingList);

  function getBuyQtyValue(item) {
    return buyQtyDraft[item._id] ?? String(item.plannedBuyQty ?? Math.max(1, item.minQuantity || 1));
  }

  function getUnitPriceValue(item) {
    return unitPriceDraft[item._id] ?? String(item.estimatedUnitPrice ?? 0);
  }

  function computeLineTotal(item) {
    const qty = Number.parseFloat(getBuyQtyValue(item));
    const price = Number.parseFloat(getUnitPriceValue(item));
    if (Number.isNaN(qty) || Number.isNaN(price) || qty < 0 || price < 0) return 0;
    return Number((qty * price).toFixed(2));
  }

  const estimatedTotal = Number(
    shoppingItems.reduce((sum, item) => sum + computeLineTotal(item), 0).toFixed(2)
  );

  const categoryCosts = shoppingItems.reduce((acc, item) => {
    const line = computeLineTotal(item);
    if (line > 0) {
      acc[item.category] = Number(((acc[item.category] || 0) + line).toFixed(2));
    }
    return acc;
  }, {});

  const parsedBudget = Number.parseFloat(budgetCap);
  const hasBudget = !Number.isNaN(parsedBudget) && parsedBudget > 0;
  const budgetDelta = hasBudget ? Number((parsedBudget - estimatedTotal).toFixed(2)) : 0;

  function handleBudgetChange(value) {
    setBudgetCap(value);
    try {
      localStorage.setItem('pantry-budget-cap', value);
    } catch {
      // Ignore storage failures
    }
  }

  async function handleQuickAdd(event) {
    event.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const parsedQty = Number.parseFloat(quickQty);
    const parsedPrice = Number.parseFloat(quickPrice);

    if (quickName.trim().length < 2) {
      setErrorMsg('Enter an item name of at least 2 characters.');
      return;
    }
    if (Number.isNaN(parsedQty) || parsedQty <= 0) {
      setErrorMsg('Buy quantity must be greater than zero.');
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setErrorMsg('Estimated unit price cannot be negative.');
      return;
    }

    setSubmittingQuick(true);
    try {
      await onAddQuickItem({
        name: quickName.trim(),
        category: quickCategory,
        storage: 'pantry',
        quantity: 0,
        unit: quickUnit,
        minQuantity: 1,
        onShoppingList: true,
        plannedBuyQty: parsedQty,
        estimatedUnitPrice: parsedPrice,
        notes: 'Added via Buy-List Generator',
      });
      setQuickName('');
      setQuickQty('1');
      setQuickPrice('0');
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setSubmittingQuick(false);
    }
  }

  async function handleGenerate(payload) {
    setErrorMsg('');
    setInfoMsg('');
    setGenBusy(true);
    try {
      const res = await onGenerateList(payload);
      setInfoMsg(
        res.generatedCount > 0
          ? `Generated ${res.generatedCount} item(s). Estimated list total: ${currency}${res.estimatedTotal.toFixed(2)}.`
          : 'No additional low-stock, expired, or missing items needed.'
      );
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setGenBusy(false);
    }
  }

  async function persistLineCost(item) {
    const qty = Number.parseFloat(getBuyQtyValue(item));
    const price = Number.parseFloat(getUnitPriceValue(item));
    if (Number.isNaN(qty) || qty < 0 || Number.isNaN(price) || price < 0) return;

    if (qty === item.plannedBuyQty && price === item.estimatedUnitPrice) return;
    try {
      await onUpdateCostFields(item._id, {
        plannedBuyQty: qty,
        estimatedUnitPrice: price,
      });
    } catch (error) {
      setErrorMsg(formatApiError(error));
    }
  }

  async function handleRestockAll() {
    setErrorMsg('');
    setInfoMsg('');
    const entries = [];
    for (const item of shoppingItems) {
      const parsed = Number.parseFloat(getBuyQtyValue(item));
      if (Number.isNaN(parsed) || parsed <= 0) {
        setErrorMsg(`Invalid buy quantity for "${item.name}".`);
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

  async function handleCopyChecklist() {
    const lines = shoppingItems.map((item) => {
      const qty = getBuyQtyValue(item);
      const price = Number.parseFloat(getUnitPriceValue(item)) || 0;
      const lineTotal = computeLineTotal(item);
      return `[ ] ${item.name} — ${qty} ${item.unit} @ ${currency}${price} = ${currency}${lineTotal.toFixed(2)}`;
    });
    const summaryText = `Pantry Buy List (${shoppingItems.length} items)\n${lines.join('\n')}\nEstimated Total: ${currency}${estimatedTotal.toFixed(2)}`;

    try {
      await navigator.clipboard?.writeText(summaryText);
      setInfoMsg('Copied itemized buy list with estimated costs to clipboard.');
    } catch {
      setInfoMsg(summaryText);
    }
  }

  return (
    <section aria-label="Buy-list and cost generator">
      <div className="panel" style={{ marginBottom: '1rem' }}>
        <div className="panel-header">
          <div>
            <h2>Buy-List &amp; Estimated Cost Generator ({shoppingItems.length})</h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {shoppingItems.length > 0 ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyChecklist}>
                <ClipboardCopy size={14} />
                Copy List
              </button>
            ) : null}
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
        </div>

        <div className="panel-body">
          {errorMsg ? (
            <div className="banner banner-error" role="alert">
              <span>{errorMsg}</span>
            </div>
          ) : null}
          {infoMsg ? (
            <div className="banner banner-success" role="status">
              <span>{infoMsg}</span>
            </div>
          ) : null}

          <div className="cost-summary-grid" aria-label="Estimated cost summary">
            <SpotlightCard className="summary-card" spotlightColor="rgba(34, 197, 94, 0.18)">
              <div className="summary-label">Estimated Total Cost</div>
              <div className="summary-value ok">
                <CountUp to={estimatedTotal} decimals={2} prefix={currency} />
              </div>
            </SpotlightCard>

            <SpotlightCard
              className="summary-card"
              spotlightColor={
                hasBudget && budgetDelta < 0 ? 'rgba(239, 68, 68, 0.16)' : 'rgba(34, 197, 94, 0.14)'
              }
            >
              <div className="summary-label">Budget Status</div>
              <div
                className={`summary-value ${
                  !hasBudget ? '' : budgetDelta >= 0 ? 'ok' : 'danger'
                }`}
                style={{ fontSize: '1.15rem', marginTop: '0.35rem' }}
              >
                {!hasBudget
                  ? 'No budget limit set'
                  : budgetDelta >= 0
                  ? `${currency}${budgetDelta.toFixed(2)} under budget`
                  : `Over by ${currency}${Math.abs(budgetDelta).toFixed(2)}`}
              </div>
            </SpotlightCard>

            <SpotlightCard className="summary-card" spotlightColor="rgba(14, 165, 233, 0.14)">
              <label htmlFor="budget-cap-input" className="summary-label" style={{ display: 'block' }}>
                Target Budget &amp; Currency
              </label>
              <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.35rem' }}>
                <select
                  aria-label="Currency"
                  className="select"
                  style={{ width: 72 }}
                  value={currency}
                  onChange={(e) => onCurrencyChange(e.target.value)}
                >
                  {CURRENCIES.map((sym) => (
                    <option key={sym} value={sym}>
                      {sym}
                    </option>
                  ))}
                </select>
                <input
                  id="budget-cap-input"
                  aria-label="Target budget"
                  type="number"
                  min="0"
                  step="50"
                  className="input"
                  placeholder="Budget cap"
                  value={budgetCap}
                  onChange={(e) => handleBudgetChange(e.target.value)}
                />
              </div>
            </SpotlightCard>
          </div>

          <div className="generator-bar">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={genBusy}
              onClick={() => handleGenerate({ mode: 'low_and_expired' })}
            >
              <Sparkles size={14} />
              Auto-Fill Low &amp; Expired Stock
            </button>

            <div className="restock-inline">
              <select
                aria-label="Select cuisine to generate shopping list"
                className="select"
                style={{ width: 165 }}
                value={genCuisine}
                onChange={(e) => setGenCuisine(e.target.value)}
              >
                {CUISINE_STYLES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={genBusy}
                onClick={() => handleGenerate({ mode: 'cuisine', cuisine: genCuisine })}
              >
                <Wand2 size={14} />
                Generate Missing for {genCuisine}
              </button>
            </div>
          </div>

          {Object.keys(categoryCosts).length > 0 ? (
            <div className="meta-row" style={{ marginBottom: '0.9rem' }}>
              <span style={{ fontWeight: 600 }}>Cost by category:</span>
              {Object.entries(categoryCosts).map(([cat, total]) => (
                <span key={cat} className="tag">
                  {formatLabel(cat)}: {currency}
                  {total.toFixed(2)}
                </span>
              ))}
            </div>
          ) : null}

          <form onSubmit={handleQuickAdd} className="quick-buy-grid">
            <input
              aria-label="New shopping item name"
              className="input"
              placeholder="Item to buy (e.g. Salmon Fillet, Saffron)..."
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
            />
            <select
              aria-label="New shopping item category"
              className="select"
              value={quickCategory}
              onChange={(e) => setQuickCategory(e.target.value)}
            >
              {ITEM_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              aria-label="New shopping buy quantity"
              type="number"
              min="0.1"
              step="0.1"
              className="input"
              placeholder="Qty"
              value={quickQty}
              onChange={(e) => setQuickQty(e.target.value)}
            />
            <select
              aria-label="New shopping item unit"
              className="select"
              value={quickUnit}
              onChange={(e) => setQuickUnit(e.target.value)}
            >
              {COMMON_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
            <input
              aria-label="Estimated unit price"
              type="number"
              min="0"
              step="0.5"
              className="input"
              placeholder={`Est. ${currency}/unit`}
              value={quickPrice}
              onChange={(e) => setQuickPrice(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={submittingQuick}>
              <Plus size={14} />
              Add Item
            </button>
          </form>
        </div>
      </div>

      <div className="panel">
        {shoppingItems.length === 0 ? (
          <div className="empty-state">
            <strong>Your buy list is empty</strong>
            <p>
              Click <strong>Auto-Fill Low &amp; Expired Stock</strong>, generate missing ingredients
              for a cuisine, or add an item with its estimated price above.
            </p>
          </div>
        ) : (
          <div className="shopping-list">
            {shoppingItems.map((item, idx) => {
              const buyQtyVal = getBuyQtyValue(item);
              const unitPriceVal = getUnitPriceValue(item);
              const lineTotal = computeLineTotal(item);

              return (
                <AnimatedContent key={item._id} index={idx}>
                  <div className="shopping-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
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
                      <div className="meta-row" style={{ marginTop: 2 }}>
                        <span className="tag">{formatLabel(item.category)}</span>
                        <span className="tag">{formatLabel(item.storage)}</span>
                        <span>
                          In stock: {item.quantity} {item.unit}
                        </span>
                        {item.notes ? <span>• {item.notes}</span> : null}
                      </div>
                    </div>
                  </div>

                  <div className="restock-inline">
                    <label htmlFor={`buy-qty-${item._id}`} style={{ fontSize: '0.78rem' }}>
                      Buy ({item.unit}):
                    </label>
                    <input
                      id={`buy-qty-${item._id}`}
                      aria-label={`Buy qty for ${item.name}`}
                      type="number"
                      min="0.1"
                      step="0.1"
                      className="input"
                      style={{ width: 78 }}
                      value={buyQtyVal}
                      onChange={(e) =>
                        setBuyQtyDraft((prev) => ({ ...prev, [item._id]: e.target.value }))
                      }
                      onBlur={() => persistLineCost(item)}
                    />

                    <label htmlFor={`unit-price-${item._id}`} style={{ fontSize: '0.78rem' }}>
                      {currency}/{item.unit}:
                    </label>
                    <input
                      id={`unit-price-${item._id}`}
                      aria-label={`Est. unit price for ${item.name}`}
                      type="number"
                      min="0"
                      step="0.5"
                      className="input"
                      style={{ width: 82 }}
                      value={unitPriceVal}
                      onChange={(e) =>
                        setUnitPriceDraft((prev) => ({ ...prev, [item._id]: e.target.value }))
                      }
                      onBlur={() => persistLineCost(item)}
                    />

                    <span
                      className="line-total-pill"
                      aria-label={`Line total for ${item.name}`}
                    >
                      {currency}
                      {lineTotal.toFixed(2)}
                    </span>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        const added = Number.parseFloat(buyQtyVal);
                        const price = Number.parseFloat(unitPriceVal);
                        if (Number.isNaN(added) || added <= 0) {
                          setErrorMsg('Bought quantity must be greater than zero.');
                          return;
                        }
                        setErrorMsg('');
                        onRestockItem(
                          item,
                          Number((item.quantity + added).toFixed(2)),
                          added,
                          Number.isNaN(price) || price < 0 ? 0 : price
                        );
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
                </AnimatedContent>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
