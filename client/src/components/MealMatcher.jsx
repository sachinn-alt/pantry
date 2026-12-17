import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Minus,
  Pencil,
  Plus,
  Search,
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
  onEditRecipe,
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
    <section aria-label="Meal matcher" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      <div className="section-intro">
        <div>
          <h2>Cook Now</h2>
          <p>Multi-cuisine dishes matched against your live kitchen stock and expiring herbs.</p>
        </div>

        <button type="button" className="btn btn-outline-accent" onClick={onOpenNewRecipe}>
          <Plus size={15} />
          New Recipe
        </button>
      </div>

      <div className="filters-bar" aria-label="Recipe discovery toolbar">
        <div className="search-pill">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search recipes"
            placeholder="Search dish, spice, herb, meat..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter by cuisine"
          className="filter-select-pill"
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
          className={`filter-pill ${readyOnly ? 'active' : ''}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.48rem 0.95rem',
          }}
        >
          <input
            type="checkbox"
            checked={readyOnly}
            onChange={(e) => onReadyOnlyChange(e.target.checked)}
            style={{ accentColor: 'var(--primary)' }}
          />
          100% Ready Only
        </label>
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

      {lastCookReceipt ? (
        <div className="cook-receipt" role="status" aria-label="Cook stock receipt">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <strong style={{ fontFamily: 'var(--font-headline)', fontSize: '1.25rem' }}>
              Cooked {lastCookReceipt.recipe.title} ({lastCookReceipt.targetServings} servings)
            </strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearReceipt}>
              Close Receipt
            </button>
          </div>
          <ul>
            {lastCookReceipt.deducted.map((d) => (
              <li key={d.itemId}>
                {d.name}: deducted{' '}
                <strong className="mono">
                  {d.deductedAmount} {d.unit}
                </strong>{' '}
                (remaining: {d.remainingQuantity} {d.unit})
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
            const missingCount = recipe.missingIngredients?.length ?? 0;

            return (
              <AnimatedContent key={recipe._id} index={idx}>
                <SpotlightCard
                  as="article"
                  className={`recipe-card ${recipe.canCookNow ? 'ready' : ''}`}
                  spotlightColor={
                    recipe.canCookNow ? 'rgba(46, 111, 64, 0.14)' : 'rgba(162, 62, 24, 0.10)'
                  }
                >
                  <div>
                    {recipe.imageUrl ? (
                      <div className="recipe-media">
                        <img src={recipe.imageUrl} alt={recipe.title} loading="lazy" />
                        <span className="badge media-badge-left">{recipe.cuisine}</span>
                        <span
                          className={`badge ${
                            recipe.canCookNow ? 'tone-ok' : 'tone-warning'
                          } media-badge-right`}
                        >
                          <span className="status-dot" aria-hidden="true" />
                          {recipe.matchPercent}% match
                        </span>
                      </div>
                    ) : null}

                    <div className="recipe-body">
                      <div className="recipe-header-row">
                        <div>
                          <h3 className="recipe-title">{recipe.title}</h3>
                          <div className="meta-row" style={{ marginTop: '0.3rem' }}>
                            {!recipe.imageUrl ? (
                              <span className="tag">{recipe.cuisine}</span>
                            ) : null}
                            <span className="recipe-meta-mono">
                              <Clock size={12} aria-hidden="true" />
                              {recipe.prepMinutes} min
                            </span>
                            {recipe.expiringSoonMatches?.length > 0 ? (
                              <span className="badge tone-warning">
                                <Sparkles size={11} />
                                Uses {recipe.expiringSoonMatches.length} expiring soon
                              </span>
                            ) : null}
                            {recipe.timesCooked > 0 ? (
                              <span className="mono" style={{ fontSize: '0.74rem' }}>
                                · Cooked {recipe.timesCooked}x
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="servings-block">
                          <span className="servings-caption">Servings</span>
                          <div
                            className="pill-stepper"
                            role="group"
                            aria-label={`Servings for ${recipe.title}`}
                          >
                            <button
                              type="button"
                              className="stepper-btn"
                              aria-label={`Decrease servings for ${recipe.title}`}
                              disabled={targetServings <= 1}
                              onClick={() => adjustServings(recipe, -1)}
                            >
                              <Minus size={11} />
                            </button>
                            <span className="stepper-value">{targetServings} serv</span>
                            <button
                              type="button"
                              className="stepper-btn"
                              aria-label={`Increase servings for ${recipe.title}`}
                              disabled={targetServings >= 20}
                              onClick={() => adjustServings(recipe, 1)}
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="ingredient-chips">
                        {recipe.matchedIngredients?.map((ing, i) => {
                          const expiring = ing.pantryFreshness === 'expiring_soon';
                          const qty = formatScaledQty(ing.quantity, recipe.servings, targetServings);
                          return (
                            <span
                              key={`m-${i}`}
                              className={`chip ${expiring ? 'chip-expiring' : 'chip-ok'}`}
                              title={expiring ? `Expiring in ${ing.daysRemaining}d` : 'In stock'}
                            >
                              <CheckCircle2 size={11} aria-hidden="true" />
                              {ing.name} ({qty} {ing.unit})
                            </span>
                          );
                        })}
                        {recipe.missingIngredients?.map((ing, i) => {
                          const qty = formatScaledQty(ing.quantity, recipe.servings, targetServings);
                          return (
                            <span
                              key={`x-${i}`}
                              style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '0.3rem' }}
                            >
                              <span
                                className="chip chip-missing"
                                title="Missing or expired"
                              >
                                <AlertCircle size={11} aria-hidden="true" />
                                Missing: {ing.name} ({qty} {ing.unit})
                              </span>
                              {ing.substitute ? (
                                <span
                                  className="chip chip-sub"
                                  title={`In stock substitute: ${ing.substitute.pantryItemName} (${ing.substitute.quantity} ${ing.substitute.unit})`}
                                >
                                  <ArrowLeftRight size={10} aria-hidden="true" />
                                  Swap w/ {ing.substitute.pantryItemName}
                                </span>
                              ) : null}
                            </span>
                          );
                        })}
                      </div>

                      <ol className="recipe-steps">
                        {recipe.instructions?.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="recipe-footer">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', flex: 1 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ flex: '1 1 135px' }}
                        disabled={isBusy || recipe.matchedIngredients.length === 0}
                        onClick={() => handleCook(recipe)}
                      >
                        {recipe.canCookNow ? <CheckCircle2 size={14} /> : <Utensils size={14} />}
                        {isBusy ? 'Updating...' : 'Cook & Deduct Stock'}
                      </button>

                      {missingCount > 0 ? (
                        <button
                          type="button"
                          className="btn btn-outline-accent btn-sm"
                          disabled={isBusy}
                          onClick={() => handleShopMissing(recipe._id)}
                        >
                          <ShoppingCart size={13} />
                          Add Missing ({missingCount})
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
                      <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                        {onEditRecipe ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-icon"
                            aria-label={`Edit recipe ${recipe.title}`}
                            onClick={() => onEditRecipe(recipe)}
                          >
                            <Pencil size={13} />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-icon"
                          aria-label={`Delete recipe ${recipe.title}`}
                          onClick={() => setConfirmDeleteId(recipe._id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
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
