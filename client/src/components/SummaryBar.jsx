import { CountUp } from './reactbits/CountUp.jsx';
import { SpotlightCard } from './reactbits/SpotlightCard.jsx';

export function SummaryBar({ summary, currency = '₹' }) {
  const estTotal = summary?.estimatedShoppingTotal ?? 0;

  return (
    <section className="summary-grid" aria-label="Kitchen summary">
      <SpotlightCard className="summary-card" spotlightColor="rgba(34, 197, 94, 0.16)">
        <div className="summary-label">Items in Stock</div>
        <div className="summary-value ok">
          <CountUp to={summary?.totalInStock ?? 0} />
        </div>
      </SpotlightCard>

      <SpotlightCard className="summary-card" spotlightColor="rgba(245, 158, 11, 0.18)">
        <div className="summary-label">Expiring Soon (≤ 3d)</div>
        <div className={`summary-value ${(summary?.expiringSoonCount ?? 0) > 0 ? 'warning' : ''}`}>
          <CountUp to={summary?.expiringSoonCount ?? 0} />
        </div>
      </SpotlightCard>

      <SpotlightCard className="summary-card" spotlightColor="rgba(239, 68, 68, 0.16)">
        <div className="summary-label">Expired Items</div>
        <div className={`summary-value ${(summary?.expiredCount ?? 0) > 0 ? 'danger' : ''}`}>
          <CountUp to={summary?.expiredCount ?? 0} />
        </div>
      </SpotlightCard>

      <SpotlightCard className="summary-card" spotlightColor="rgba(14, 165, 233, 0.16)">
        <div className="summary-label">Shopping List</div>
        <div className="summary-value">
          <CountUp to={summary?.shoppingListCount ?? 0} />
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              marginLeft: 8,
            }}
          >
            (<CountUp to={estTotal} decimals={0} prefix={`Est. ${currency}`} />)
          </span>
        </div>
      </SpotlightCard>
    </section>
  );
}
