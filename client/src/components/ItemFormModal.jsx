import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  COMMON_UNITS,
  ITEM_CATEGORIES,
  STORAGE_LOCATIONS,
} from '../constants/pantryOptions.js';
import { formatApiError, toDateInputValue } from '../utils/formatters.js';
import { ImageUploadField } from './ImageUploadField.jsx';

const EMPTY_FORM = {
  name: '',
  category: 'produce',
  storage: 'fridge',
  quantity: '1',
  unit: 'pcs',
  minQuantity: '1',
  plannedBuyQty: '1',
  estimatedUnitPrice: '0',
  expiryDate: '',
  onShoppingList: false,
  notes: '',
  imageId: null,
  previewUrl: '',
};

export function ItemFormModal({ isOpen, initialItem, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (initialItem) {
      setForm({
        name: initialItem.name,
        category: initialItem.category,
        storage: initialItem.storage,
        quantity: String(initialItem.quantity),
        unit: initialItem.unit,
        minQuantity: String(initialItem.minQuantity ?? 1),
        plannedBuyQty: String(initialItem.plannedBuyQty ?? 1),
        estimatedUnitPrice: String(initialItem.estimatedUnitPrice ?? 0),
        expiryDate: toDateInputValue(initialItem.expiryDate),
        onShoppingList: Boolean(initialItem.onShoppingList),
        notes: initialItem.notes || '',
        imageId: initialItem.imageId || null,
        previewUrl: initialItem.imageUrl || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [isOpen, initialItem]);

  if (!isOpen) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg('');

    const qty = Number.parseFloat(form.quantity);
    const minQty = Number.parseFloat(form.minQuantity);
    const buyQty = Number.parseFloat(form.plannedBuyQty);
    const unitPrice = Number.parseFloat(form.estimatedUnitPrice);

    if (form.name.trim().length < 2) {
      setErrorMsg('Item name must be at least 2 characters.');
      return;
    }
    if (Number.isNaN(qty) || qty < 0) {
      setErrorMsg('Quantity must be 0 or greater.');
      return;
    }
    if (Number.isNaN(minQty) || minQty < 0) {
      setErrorMsg('Low-stock threshold must be 0 or greater.');
      return;
    }
    if (Number.isNaN(buyQty) || buyQty < 0 || Number.isNaN(unitPrice) || unitPrice < 0) {
      setErrorMsg('Planned buy quantity and estimated price must be 0 or greater.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          name: form.name.trim(),
          category: form.category,
          storage: form.storage,
          quantity: qty,
          unit: form.unit.trim() || 'pcs',
          minQuantity: minQty,
          plannedBuyQty: buyQty,
          estimatedUnitPrice: unitPrice,
          expiryDate: form.expiryDate || null,
          onShoppingList: form.onShoppingList,
          notes: form.notes.trim(),
          ...(form.imageId ? { imageId: form.imageId } : {}),
        },
        initialItem?._id ?? null
      );
      onClose();
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="item-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="item-modal-title">
              {initialItem ? 'Edit Pantry Item' : 'Add Pantry Item'}
            </h2>
            <p className="modal-subtitle">
              Update ingredient stock, expiry tracking, and smart restock thresholds.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            aria-label="Close item dialog"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-two-col">
            <ImageUploadField
              id="item-image-upload"
              label="Item Image (stored in MongoDB)"
              variant="dropzone"
              uploadButtonText="Upload Photo"
              previewUrl={form.previewUrl}
              onUploaded={({ imageId, previewUrl }) =>
                setForm((prev) => ({ ...prev, imageId, previewUrl }))
              }
              onError={setErrorMsg}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {errorMsg ? (
                <div className="banner banner-error" role="alert">
                  <span>{errorMsg}</span>
                </div>
              ) : null}

              <div className="form-grid">
                <div className="field field-full">
                  <label htmlFor="item-name">Item Name</label>
                  <input
                    id="item-name"
                    className="input"
                    placeholder="e.g. Smoked Kashmiri Paprika, Chicken Thighs"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="item-category">Category</label>
                  <select
                    id="item-category"
                    className="select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="item-storage">Storage Location</label>
                  <select
                    id="item-storage"
                    className="select"
                    value={form.storage}
                    onChange={(e) => setForm({ ...form, storage: e.target.value })}
                  >
                    {STORAGE_LOCATIONS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="item-quantity">Quantity</label>
                  <input
                    id="item-quantity"
                    type="number"
                    step="0.1"
                    min="0"
                    className="input mono"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="item-unit">Unit</label>
                  <select
                    id="item-unit"
                    className="select"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  >
                    {COMMON_UNITS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="item-expiry">Expiry Date (optional)</label>
                  <input
                    id="item-expiry"
                    type="date"
                    className="input mono"
                    value={form.expiryDate}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="item-min">Low-Stock Alert Threshold</label>
                  <input
                    id="item-min"
                    type="number"
                    step="0.1"
                    min="0"
                    className="input mono"
                    value={form.minQuantity}
                    onChange={(e) => setForm({ ...form, minQuantity: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="item-buy-qty">Planned Buy Qty</label>
                  <input
                    id="item-buy-qty"
                    type="number"
                    step="0.1"
                    min="0"
                    className="input mono"
                    value={form.plannedBuyQty}
                    onChange={(e) => setForm({ ...form, plannedBuyQty: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="item-unit-price">Estimated Cost per Unit</label>
                  <input
                    id="item-unit-price"
                    type="number"
                    step="0.01"
                    min="0"
                    className="input mono"
                    value={form.estimatedUnitPrice}
                    onChange={(e) => setForm({ ...form, estimatedUnitPrice: e.target.value })}
                  />
                </div>

                <div className="field field-full">
                  <label htmlFor="item-notes">Notes (optional)</label>
                  <input
                    id="item-notes"
                    className="input"
                    placeholder="e.g. Opened yesterday, top shelf"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>

                <div className="field field-full">
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={form.onShoppingList}
                      onChange={(e) => setForm({ ...form, onShoppingList: e.target.checked })}
                      style={{ accentColor: 'var(--primary)' }}
                    />
                    Include on Restock Shopping List
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : initialItem ? 'Save Changes' : 'Add to Pantry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
