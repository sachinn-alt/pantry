import { useState } from 'react';
import { X } from 'lucide-react';
import { formatApiError } from '../utils/formatters.js';

const INITIAL_RECIPE = {
  title: '',
  cuisine: 'Home Style',
  prepMinutes: '15',
  servings: '2',
  ingredientsText: '',
  instructionsText: '',
};

/**
 * Parses lines formatted as "Name, qty, unit" (or defaults to "1 pcs") into structured objects.
 */
function parseIngredientLines(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [rawName, rawQty, rawUnit] = line.split(',').map((part) => part.trim());
      const quantity = Number.parseFloat(rawQty);
      return {
        name: rawName || '',
        quantity: Number.isNaN(quantity) || quantity <= 0 ? 1 : quantity,
        unit: rawUnit || 'pcs',
      };
    });
}

export function RecipeFormModal({ isOpen, onClose, onCreate }) {
  const [form, setForm] = useState(INITIAL_RECIPE);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  function handleClose() {
    setErrorMsg('');
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMsg('');

    const ingredients = parseIngredientLines(form.ingredientsText);
    const instructions = form.instructionsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    if (form.title.trim().length < 3) {
      setErrorMsg('Recipe title must be at least 3 characters.');
      return;
    }
    if (ingredients.length === 0 || ingredients.some((ing) => ing.name.length < 2)) {
      setErrorMsg('Provide at least one valid ingredient (e.g., Eggs, 2, pcs).');
      return;
    }
    if (instructions.length === 0) {
      setErrorMsg('Provide at least one preparation step.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        title: form.title.trim(),
        cuisine: form.cuisine.trim() || 'Home Style',
        prepMinutes: Number.parseInt(form.prepMinutes, 10) || 15,
        servings: Number.parseInt(form.servings, 10) || 2,
        ingredients,
        instructions,
      });
      setForm(INITIAL_RECIPE);
      onClose();
    } catch (error) {
      setErrorMsg(formatApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="recipe-modal-title">
      <div className="modal-card">
        <div className="panel-header">
          <h2 id="recipe-modal-title">Add Custom Recipe</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Close recipe dialog"
            onClick={handleClose}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="panel-body">
          {errorMsg ? (
            <div className="banner banner-error" role="alert">
              <span>{errorMsg}</span>
            </div>
          ) : null}

          <div className="form-grid">
            <div className="field field-full">
              <label htmlFor="recipe-title">Recipe Title</label>
              <input
                id="recipe-title"
                className="input"
                placeholder="e.g. Garlic Herb Omelette"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="recipe-cuisine">Cuisine / Meal Type</label>
              <input
                id="recipe-cuisine"
                className="input"
                value={form.cuisine}
                onChange={(e) => setForm({ ...form, cuisine: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="recipe-prep">Prep Time (minutes)</label>
              <input
                id="recipe-prep"
                type="number"
                min="1"
                className="input"
                value={form.prepMinutes}
                onChange={(e) => setForm({ ...form, prepMinutes: e.target.value })}
              />
            </div>

            <div className="field field-full">
              <label htmlFor="recipe-ingredients">
                Ingredients (one per line: Name, Qty, Unit)
              </label>
              <textarea
                id="recipe-ingredients"
                className="textarea"
                rows={3}
                placeholder={'Eggs, 2, pcs\nSpinach, 80, g\nTomato, 1, pcs'}
                value={form.ingredientsText}
                onChange={(e) => setForm({ ...form, ingredientsText: e.target.value })}
              />
            </div>

            <div className="field field-full">
              <label htmlFor="recipe-instructions">Cooking Steps (one per line)</label>
              <textarea
                id="recipe-instructions"
                className="textarea"
                rows={3}
                placeholder={'Whisk eggs with chopped spinach\nCook on medium heat for 4 minutes'}
                value={form.instructionsText}
                onChange={(e) => setForm({ ...form, instructionsText: e.target.value })}
              />
            </div>
          </div>

          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Recipe'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
