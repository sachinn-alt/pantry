import { formatLabel } from '../constants/pantryOptions.js';
import { SpotlightCard } from './reactbits/SpotlightCard.jsx';

export function AnalyticsPanel({ analytics }) {
  if (!analytics) return null;

  const storageItems = analytics.storageBreakdown ?? [];
  const totalInStock = storageItems.reduce((sum, item) => sum + item.count, 0);
  const topCooked = analytics.topCookedRecipes ?? [];

  return (
    <SpotlightCard
      as="section"
      className="analytics-panel"
      aria-label="Kitchen storage analytics"
      spotlightColor="rgba(22, 163, 74, 0.12)"
    >
      <div>
        <div className="summary-label">Storage Distribution (MongoDB $facet)</div>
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
              {formatLabel(entry.storage)}: <strong>{entry.count}</strong>
            </span>
          ))}
        </div>
      </div>

      <div>
        <div className="summary-label">Most Cooked Dishes</div>
        {topCooked.length === 0 ? (
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Cook a matched recipe in &quot;Cook Now&quot; to track cooking stats.
          </p>
        ) : (
          <div className="meta-row" style={{ marginTop: '0.45rem' }}>
            {topCooked.map((recipe) => (
              <span key={recipe._id} className="tag">
                {recipe.title} ({recipe.timesCooked}x)
              </span>
            ))}
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
