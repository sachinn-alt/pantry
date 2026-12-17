import { AlertCircle, Clock, Package, ShoppingBag } from 'lucide-react';
import { CountUp } from './reactbits/CountUp.jsx';
import { SpotlightCard } from './reactbits/SpotlightCard.jsx';

export function SummaryBar({ summary, currency = '₹' }) {
  const estTotal = summary?.estimatedShoppingTotal ?? 0;
  const expiringCount = summary?.expiringSoonCount ?? 0;
  const expiredCount = summary?.expiredCount ?? 0;

  return (
    <section className="summary-grid" aria-label="Kitchen summary">
      <SpotlightCard className="summary-card" spotlightColor="rgba(24, 51, 33, 0.10)">
        <div className="summary-head">
          <div className="summary-label">Items in Stock</div>
          <Package size={18} className="summary-icon" aria-hidden="true" />
        </div>
        <div className="summary-foot">
          <div className="summary-value ok">
            <CountUp to={summary?.totalInStock ?? 0} />
          </div>
          <span className="summary-meta">Across 4 zones</span>
        </div>
      </SpotlightCard>

      <SpotlightCard className="summary-card" spotlightColor="rgba(180, 83, 9, 0.12)">
        <div className="summary-head">
          <div className="summary-label">Expiring Soon (≤ 3d)</div>
          <Clock size={18} className="summary-icon warning" aria-hidden="true" />
        </div>
        <div className="summary-foot">
          <div className={`summary-value ${expiringCount > 0 ? 'warning' : ''}`}>
            <CountUp to={expiringCount} />
          </div>
          {expiringCount > 0 ? (
            <span className="badge tone-warning">Use first</span>
          ) : (
            <span className="summary-meta">All good</span>
          )}
        </div>
      </SpotlightCard>

      <SpotlightCard className="summary-card" spotlightColor="rgba(186, 26, 26, 0.12)">
        <div className="summary-head">
          <div className="summary-label">Expired Items</div>
          <AlertCircle size={18} className="summary-icon danger" aria-hidden="true" />
        </div>
        <div className="summary-foot">
          <div className={`summary-value ${expiredCount > 0 ? 'danger' : ''}`}>
            <CountUp to={expiredCount} />
          </div>
          {expiredCount > 0 ? (
            <span className="badge tone-danger">Needs review</span>
          ) : (
            <span className="summary-meta">Zero waste</span>
          )}
        </div>
      </SpotlightCard>

      <SpotlightCard className="summary-card" spotlightColor="rgba(162, 62, 24, 0.12)">
        <div className="summary-head">
          <div className="summary-label">Shopping List</div>
          <ShoppingBag size={18} className="summary-icon accent" aria-hidden="true" />
        </div>
        <div className="summary-foot">
          <div className="summary-value">
            <CountUp to={summary?.shoppingListCount ?? 0} />
          </div>
          <span className="summary-meta mono">
            Est. <CountUp to={estTotal} decimals={0} prefix={currency} />
          </span>
        </div>
      </SpotlightCard>
    </section>
  );
}
