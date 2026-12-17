import { formatLabel } from '../constants/pantryOptions.js';
import { SpotlightCard } from './reactbits/SpotlightCard.jsx';

export function AnalyticsPanel({ analytics }) {
  if (!analytics) return null;

  const storageItems = analytics.storageBreakdown ?? [];
  const totalInStock = storageItems.reduce((sum, item) => sum + item.count, 0);
  const topCooked = analytics.topCookedRecipes ?? [];

  return (
    <section className="analytics-panel" aria-label="Kitchen storage analytics">
      <SpotlightCard className="analytics-card" spotlightColor="rgba(24, 51, 33, 0.08)">
        <div className="analytics-head">
          <h3 className="analytics-title">Storage Distribution (MongoDB $facet)</h3>
          <span className="summary-meta mono">{totalInStock} total items</span>
        </div>
        <div className="storage-bar-track" role="img" aria-label="Storage distribution bar">
          {totalInStock > 0
            ? storageItems.map((entry) => {
                const widthPct = (entry.count / totalInStock) * 100;
                return (
                  <div
                    key={entry.storage}
                    className={`storage-${entry.storage}`}
                    style={{ width: `${widthPct}%` }}
                    title={`${formatLabel(entry.storage)}: ${entry.count}`}
                  />
                );
              })
            : null}
        </div>
        <div className="legend-row">
          {storageItems.map((entry) => (
            <span key={entry.storage} className="legend-item">
              <span className={`legend-dot storage-${entry.storage}`} />
              {formatLabel(entry.storage)}{' '}
              <strong className="mono">{entry.count}</strong>
            </span>
          ))}
        </div>
      </SpotlightCard>

      <SpotlightCard className="analytics-card" spotlightColor="rgba(162, 62, 24, 0.08)">
        <div className="analytics-head">
          <h3 className="analytics-title">Most Cooked Dishes</h3>
          <span className="summary-meta">Kitchen history</span>
        </div>
        {topCooked.length === 0 ? (
          <p className="summary-meta" style={{ margin: 0 }}>
            Cook a matched recipe in &quot;Cook Now&quot; to track cooking stats.
          </p>
        ) : (
          <div className="pill-strip">
            {topCooked.map((recipe) => (
              <span key={recipe._id} className="tag">
                {recipe.title}{' '}
                <span className="mono" style={{ color: 'var(--accent)' }}>
                  · {recipe.timesCooked}x
                </span>
              </span>
            ))}
          </div>
        )}
      </SpotlightCard>
    </section>
  );
}
