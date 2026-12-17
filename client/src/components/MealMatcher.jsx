import { useState } from 'react';
import { CheckCircle2, Clock, Plus, ShoppingCart, Sparkles, Trash2, Utensils } from 'lucide-react';
import { CUISINE_STYLES } from '../constants/pantryOptions.js';

export function MealMatcher({
  recipes,
  loading,
  readyOnly,
  selectedCuisine,
  searchQuery,
  onReadyOnlyChange,
  onCuisineChange,
  onSearchChange,
  onOpenNewRecipe,
  onCookRecipe,
  onShopMissing,
  onDeleteRecipe,
}) {
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  async function handleAction(recipeId, action) {
    setBusyId(recipeId);
    try {
      await action(recipeId);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-label="Meal matcher">
      <div className="panel" style={{ marginBottom: '0.85rem' }}>
        <div className="panel-header">
          <div>
            <h2>Global Cuisine Meal Matcher</h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <input
              type="search"
              aria-label="Search recipes"
              className="input"
              style={{ width: 210 }}
              placeholder="Search dish, spice, herb, meat..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            <select
              aria-label="Filter by cuisine"
              className="select"
              style={{ width: 165 }}
              value={selectedCuisine}
              onChange={(e) => onCuisineChange(e.target.value)}
            >
              <option value="">All Cuisines</option>
              {CUISINE_STYLES.map((cuisine) => (
                <option key={cuisine} value={cuisine}>
                  {cuisine}
                </option>
              ))}
            </select>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.85rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={readyOnly}
                onChange={(e) => onReadyOnlyChange(e.target.checked)}
              />
              100% Ready Only
            </label>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenNewRecipe}>
              <Plus size={14} />
              New Recipe
            </button>
          </div>
        </div>
      </div>

      <div className="pill-strip" role="group" aria-label="Quick cuisine filters">
        <button
          type="button"
          className={`filter-pill ${selectedCuisine === '' ? 'active' : ''}`}
          onClick={() => onCuisineChange('')}
        >
          All Cuisines
        </button>
        {CUISINE_STYLES.map((cuisine) => (
          <button
            key={cuisine}
            type="button"
            className={`filter-pill ${selectedCuisine === cuisine ? 'active' : ''}`}
            onClick={() => onCuisineChange(selectedCuisine === cuisine ? '' : cuisine)}
          >
            {cuisine}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="panel">
          <div className="empty-state">Matching recipes against your meats, spices, and herbs...</div>
        </div>
      ) : recipes.length === 0 ? (
        <div className="panel">
          <div className="empty-state">
            <strong>No matching recipes found</strong>
            <p>
              Try switching to <strong>All Cuisines</strong>, unchecking &quot;100% Ready Only&quot;,
              or adding a custom recipe.
            </p>
          </div>
        </div>
      ) : (
        <div className="recipes-grid">
          {recipes.map((recipe) => {
            const isBusy = busyId === recipe._id;
            return (
              <article
                key={recipe._id}
                className={`recipe-card ${recipe.canCookNow ? 'ready' : ''}`}
              >
                <div>
                  <div className="card-top">
                    <h3 className="card-title">{recipe.title}</h3>
                    <span
                      className={`badge ${recipe.canCookNow ? 'tone-ok' : 'tone-neutral'}`}
                    >
                      {recipe.matchPercent}% match
                    </span>
                  </div>

                  <div className="meta-row">
                    <span className="tag">{recipe.cuisine}</span>
                    <span className="tag">
                      <Clock size={12} style={{ marginRight: 3, verticalAlign: '-1px' }} />
                      {recipe.prepMinutes}m
                    </span>
                    <span className="tag">{recipe.servings} servings</span>
                    {recipe.expiringSoonMatches?.length > 0 ? (
                      <span className="badge tone-warning">
                        <Sparkles size={11} style={{ marginRight: 3 }} />
                        Uses {recipe.expiringSoonMatches.length} expiring soon
                      </span>
                    ) : null}
                    {recipe.timesCooked > 0 ? <span>Cooked {recipe.timesCooked}x</span> : null}
                  </div>

                  <div className="ingredient-chips">
                    {recipe.matchedIngredients?.map((ing, idx) => {
                      const expiring = ing.pantryFreshness === 'expiring_soon';
                      return (
                        <span
                          key={`m-${idx}`}
                          className={`chip ${expiring ? 'chip-expiring' : 'chip-ok'}`}
                          title={expiring ? `Expiring in ${ing.daysRemaining}d` : 'In stock'}
                        >
                          {ing.name} ({ing.quantity} {ing.unit})
                        </span>
                      );
                    })}
                    {recipe.missingIngredients?.map((ing, idx) => (
                      <span
                        key={`x-${idx}`}
                        className="chip chip-missing"
                        title="Missing or expired"
                      >
                        Missing: {ing.name} ({ing.quantity} {ing.unit})
                      </span>
                    ))}
                  </div>

                  <ol className="recipe-steps">
                    {recipe.instructions?.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="card-actions">
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={isBusy || recipe.matchedIngredients.length === 0}
                      onClick={() => handleAction(recipe._id, onCookRecipe)}
                    >
                      {recipe.canCookNow ? <CheckCircle2 size={14} /> : <Utensils size={14} />}
                      {isBusy ? 'Updating...' : 'Cook & Deduct Stock'}
                    </button>

                    {recipe.missingIngredients?.length > 0 ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={isBusy}
                        onClick={() => handleAction(recipe._id, onShopMissing)}
                      >
                        <ShoppingCart size={14} />
                        Add Missing ({recipe.missingIngredients.length})
                      </button>
                    ) : null}
                  </div>

                  {confirmDeleteId === recipe._id ? (
                    <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          onDeleteRecipe(recipe._id);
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
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      aria-label={`Delete recipe ${recipe.title}`}
                      onClick={() => setConfirmDeleteId(recipe._id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
