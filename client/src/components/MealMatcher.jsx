import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  ShoppingCart,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import { CUISINE_STYLES } from '../constants/pantryOptions.js';
import { AnimatedContent } from './reactbits/AnimatedContent.jsx';
import { SpotlightCard } from './reactbits/SpotlightCard.jsx';

function formatScaledQty(quantity, baseServings, targetServings) {
  const scaled = (quantity * targetServings) / (baseServings || 1);
  return Number(scaled.toFixed(2));
}

export function MealMatcher({
  recipes,
  loading,
  readyOnly,
  selectedCuisine,
  searchQuery,
  lastCookReceipt,
  onClearReceipt,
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
  const [servingsByRecipe, setServingsByRecipe] = useState({});

  async function handleCook(recipe) {
    const targetServings = servingsByRecipe[recipe._id] ?? recipe.servings;
    setBusyId(recipe._id);
    try {
      await onCookRecipe(recipe._id, targetServings);
    } finally {
      setBusyId(null);
    }
  }

  async function handleShopMissing(recipeId) {
    setBusyId(recipeId);
    try {
      await onShopMissing(recipeId);
    } finally {
      setBusyId(null);
    }
  }

  function adjustServings(recipe, delta) {
    const current = servingsByRecipe[recipe._id] ?? recipe.servings;
    const next = Math.min(20, Math.max(1, current + delta));
    setServingsByRecipe((prev) => ({ ...prev, [recipe._id]: next }));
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

      <div className="pill-strip" style={{ marginBottom: '1rem' }} role="group" aria-label="Quick cuisine filters">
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

      {lastCookReceipt ? (
        <div className="cook-receipt" role="status" aria-label="Cook stock receipt">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>
              Cooked {lastCookReceipt.recipe.title} ({lastCookReceipt.targetServings} servings)
            </strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearReceipt}>
              Close Receipt
            </button>
          </div>
          <ul>
            {lastCookReceipt.deducted.map((d) => (
              <li key={d.itemId}>
                {d.name}: deducted <strong>{d.deductedAmount} {d.unit}</strong> (remaining:{' '}
                {d.remainingQuantity} {d.unit})
              </li>
            ))}
            {lastCookReceipt.skipped.map((s, idx) => (
              <li key={idx} style={{ color: 'var(--text-muted)' }}>
                Skipped {s.ingredient}: {s.reason}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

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
          {recipes.map((recipe, idx) => {
            const isBusy = busyId === recipe._id;
            const targetServings = servingsByRecipe[recipe._id] ?? recipe.servings;
            return (
              <AnimatedContent key={recipe._id} index={idx}>
                <SpotlightCard
                  as="article"
                  className={`recipe-card ${recipe.canCookNow ? 'ready' : ''}`}
                  spotlightColor={
                    recipe.canCookNow ? 'rgba(34, 197, 94, 0.18)' : 'rgba(14, 165, 233, 0.12)'
                  }
                >
                <div>
                  {recipe.imageUrl ? (
                    <div className="recipe-media">
                      <img src={recipe.imageUrl} alt={recipe.title} loading="lazy" />
                      <span
                        className={`badge ${
                          recipe.canCookNow ? 'tone-ok' : 'tone-neutral'
                        } media-overlay-badge`}
                      >
                        {recipe.matchPercent}% match
                      </span>
                    </div>
                  ) : null}

                  <div className="card-top">
                    <h3 className="card-title">{recipe.title}</h3>
                    {!recipe.imageUrl ? (
                      <span
                        className={`badge ${recipe.canCookNow ? 'tone-ok' : 'tone-neutral'}`}
                      >
                        {recipe.matchPercent}% match
                      </span>
                    ) : null}
                  </div>

                  <div className="meta-row">
                    <span className="tag">{recipe.cuisine}</span>
                    <span className="tag">
                      <Clock size={12} style={{ marginRight: 3, verticalAlign: '-1px' }} />
                      {recipe.prepMinutes}m
                    </span>

                    <div className="servings-stepper" aria-label={`Servings for ${recipe.title}`}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.1rem 0.35rem' }}
                        aria-label={`Decrease servings for ${recipe.title}`}
                        disabled={targetServings <= 1}
                        onClick={() => adjustServings(recipe, -1)}
                      >
                        <Minus size={11} />
                      </button>
                      <span>{targetServings} serv</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.1rem 0.35rem' }}
                        aria-label={`Increase servings for ${recipe.title}`}
                        disabled={targetServings >= 20}
                        onClick={() => adjustServings(recipe, 1)}
                      >
                        <Plus size={11} />
                      </button>
                    </div>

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
                      const qty = formatScaledQty(ing.quantity, recipe.servings, targetServings);
                      return (
                        <span
                          key={`m-${idx}`}
                          className={`chip ${expiring ? 'chip-expiring' : 'chip-ok'}`}
                          title={expiring ? `Expiring in ${ing.daysRemaining}d` : 'In stock'}
                        >
                          {ing.name} ({qty} {ing.unit})
                        </span>
                      );
                    })}
                    {recipe.missingIngredients?.map((ing, idx) => {
                      const qty = formatScaledQty(ing.quantity, recipe.servings, targetServings);
                      return (
                        <span
                          key={`x-${idx}`}
                          className="chip chip-missing"
                          title="Missing or expired"
                        >
                          Missing: {ing.name} ({qty} {ing.unit})
                        </span>
                      );
                    })}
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
                      onClick={() => handleCook(recipe)}
                    >
                      {recipe.canCookNow ? <CheckCircle2 size={14} /> : <Utensils size={14} />}
                      {isBusy ? 'Updating...' : 'Cook & Deduct Stock'}
                    </button>

                    {recipe.missingIngredients?.length > 0 ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={isBusy}
                        onClick={() => handleShopMissing(recipe._id)}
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
                </SpotlightCard>
              </AnimatedContent>
            );
          })}
        </div>
      )}
    </section>
  );
}
