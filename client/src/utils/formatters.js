/**
 * Formats expiry status and remaining days into a readable UI badge label.
 */
export function formatFreshnessBadge(item) {
  if (!item) return { label: 'Unknown', tone: 'neutral' };

  switch (item.freshness) {
    case 'expired':
      return {
        label:
          item.daysRemaining === -1
            ? 'Expired 1d ago'
            : `Expired ${Math.abs(item.daysRemaining ?? 0)}d ago`,
        tone: 'danger',
      };
    case 'expiring_soon':
      return {
        label:
          item.daysRemaining === 0
            ? 'Expires today'
            : `Expires in ${item.daysRemaining}d`,
        tone: 'warning',
      };
    case 'fresh':
      return {
        label: `${item.daysRemaining}d left`,
        tone: 'ok',
      };
    case 'out':
      return {
        label: 'Out of stock',
        tone: 'muted',
      };
    default:
      return {
        label: 'No expiry',
        tone: 'neutral',
      };
  }
}

/**
 * Formats an ISO date string into YYYY-MM-DD for HTML date inputs.
 */
export function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

/**
 * Extracts a clean error summary from ApiError including field validation details.
 */
export function formatApiError(error) {
  if (!error) return 'Unexpected error occurred.';
  if (Array.isArray(error.details) && error.details.length > 0) {
    const details = error.details.map((d) => `${d.field}: ${d.message}`).join(' • ');
    return `${error.message} (${details})`;
  }
  return error.message || 'Unexpected error occurred.';
}
