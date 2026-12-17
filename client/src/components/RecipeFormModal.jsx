import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CUISINE_STYLES } from '../constants/pantryOptions.js';
import { formatApiError } from '../utils/formatters.js';
import { ImageUploadField } from './ImageUploadField.jsx';

const INITIAL_RECIPE = {
  title: '',
  cuisine: 'Indian',
  prepMinutes: '20',
  servings: '2',
  ingredientsText: '',
  instructionsText: '',
  imageId: null,
  previewUrl: '',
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

function formatIngredientsText(ingredients) {
  if (!Array.isArray(ingredients)) return '';
  return ingredients.map((ing) => `${ing.name}, ${ing.quantity}, ${ing.unit || 'pcs'}`).join('\n');
}

export function RecipeFormModal({ isOpen, initialRecipe = null, onClose, onSave, onCreate }) {
  const [form, setForm] = useState(INITIAL_RECIPE);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (initialRecipe) {
      setForm({
        title: initialRecipe.title || '',
        cuisine: initialRecipe.cuisine || 'Indian',
        prepMinutes: String(initialRecipe.prepMinutes ?? 20),
        servings: String(initialRecipe.servings ?? 2),
        ingredientsText: formatIngredientsText(
          initialRecipe.ingredients ?? [
            ...(initialRecipe.matchedIngredients || []),
            ...(initialRecipe.missingIngredients || []),
          ]
        ),
        instructionsText: Array.isArray(initialRecipe.instructions)
          ? initialRecipe.instructions.join('\n')
          : '',
        imageId: initialRecipe.imageId || null,
        previewUrl: initialRecipe.imageUrl || '',
      });
    } else {
      setForm(INITIAL_RECIPE);
    }
  }, [isOpen, initialRecipe]);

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
      setErrorMsg('Provide at least one valid ingredient (e.g., Chicken Thighs, 300, g).');
      return;
    }
    if (instructions.length === 0) {
      setErrorMsg('Provide at least one preparation step.');
      return;
    }

    const clearedExistingImage = Boolean(initialRecipe && initialRecipe.imageUrl && !form.previewUrl);
    const payload = {
      title: form.title.trim(),
      cuisine: form.cuisine,
      prepMinutes: Number.parseInt(form.prepMinutes, 10) || 20,
      servings: Number.parseInt(form.servings, 10) || 2,
      ingredients,
      instructions,
      ...(form.imageId
        ? { imageId: form.imageId }
        : clearedExistingImage
        ? { imageId: null }
        : {}),
    };

    setSubmitting(true);
    try {
      if (onSave) {
        await onSave(payload, initialRecipe?._id ?? null);
      } else if (onCreate) {
        await onCreate(payload);
      }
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
        <div className="modal-header">
          <div>
            <h2 id="recipe-modal-title">
              {initialRecipe ? 'Edit Multi-Cuisine Recipe' : 'Add Multi-Cuisine Recipe'}
            </h2>
            <p className="modal-subtitle">
              Add a dish to match against your live pantry inventory and auto-deduct stock.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            aria-label="Close recipe dialog"
            onClick={handleClose}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-two-col">
            <ImageUploadField
              id="recipe-image-upload"
              label="Dish Image (stored in MongoDB)"
              variant="dropzone"
              uploadButtonText="Upload Dish Photo"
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
                  <label htmlFor="recipe-title">Recipe Title</label>
                  <input
                    id="recipe-title"
                    className="input"
                    placeholder="e.g. Thai Green Curry, Herb & Garlic Lamb Chops"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="recipe-cuisine">Cuisine Style</label>
                  <select
                    id="recipe-cuisine"
                    className="select"
                    value={form.cuisine}
                    onChange={(e) => setForm({ ...form, cuisine: e.target.value })}
                  >
                    {CUISINE_STYLES.map((cuisine) => (
                      <option key={cuisine} value={cuisine}>
                        {cuisine}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                  <div className="field">
                    <label htmlFor="recipe-prep">Prep Time (minutes)</label>
                    <input
                      id="recipe-prep"
                      type="number"
                      min="1"
                      className="input mono"
                      value={form.prepMinutes}
                      onChange={(e) => setForm({ ...form, prepMinutes: e.target.value })}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="recipe-servings">Base Servings</label>
                    <input
                      id="recipe-servings"
                      type="number"
                      min="1"
                      max="20"
                      className="input mono"
                      value={form.servings}
                      onChange={(e) => setForm({ ...form, servings: e.target.value })}
                    />
                  </div>
                </div>

                <div className="field field-full">
                  <label htmlFor="recipe-ingredients">
                    Ingredients — meats, herbs, spices &amp; staples (Name, Qty, Unit per line)
                  </label>
                  <textarea
                    id="recipe-ingredients"
                    className="textarea mono"
                    rows={4}
                    placeholder={'Chicken Thighs, 400, g\nGaram Masala, 1.5, tsp\nFresh Cilantro, 15, g'}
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
                    placeholder={'Marinate chicken with spices for 15 minutes\nSear until golden and garnish with cilantro'}
                    value={form.instructionsText}
                    onChange={(e) => setForm({ ...form, instructionsText: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : initialRecipe ? 'Save Changes' : 'Save Recipe'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
