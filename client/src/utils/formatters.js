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

const SUPPORTED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

/**
 * Validates and converts a browser File selection into an API-ready base64 payload.
 */
export function readImageFilePayload(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image file selected.'));
      return;
    }
    if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
      reject(new Error('Please select a PNG, JPG, or WebP image file.'));
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      reject(new Error('Image file must be 2 MB or smaller.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        filename: file.name,
        contentType: file.type,
        dataBase64: String(reader.result || ''),
      });
    };
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });
}
