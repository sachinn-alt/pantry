export function SummaryBar({ summary, currency = '₹' }) {
  const estTotal = summary?.estimatedShoppingTotal ?? 0;

  return (
    <section className="summary-grid" aria-label="Kitchen summary">
      <div className="summary-card">
        <div className="summary-label">Items in Stock</div>
        <div className="summary-value ok">{summary?.totalInStock ?? 0}</div>
      </div>

      <div className="summary-card">
        <div className="summary-label">Expiring Soon (≤ 3d)</div>
        <div className={`summary-value ${(summary?.expiringSoonCount ?? 0) > 0 ? 'warning' : ''}`}>
          {summary?.expiringSoonCount ?? 0}
        </div>
      </div>

      <div className="summary-card">
        <div className="summary-label">Expired Items</div>
        <div className={`summary-value ${(summary?.expiredCount ?? 0) > 0 ? 'danger' : ''}`}>
          {summary?.expiredCount ?? 0}
        </div>
      </div>

      <div className="summary-card">
        <div className="summary-label">Shopping List</div>
        <div className="summary-value">
          {summary?.shoppingListCount ?? 0}
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginLeft: 8 }}>
            (Est. {currency}{estTotal.toFixed(0)})
          </span>
        </div>
      </div>
    </section>
  );
}
