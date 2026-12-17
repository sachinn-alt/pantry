const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Structured client error matching the Pantry API error payload.
 */
export class ApiError extends Error {
  constructor(message, status = 500, code = 'NETWORK_ERROR', details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function apiRequest(path, options = {}) {
  const { method = 'GET', body, params } = options;
  const query = new URLSearchParams();

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value));
      }
    });
  }

  const queryString = query.toString();
  const url = `${API_BASE}${path}${queryString ? `?${queryString}` : ''}`;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError('Unable to reach Pantry API server. Check that the backend is running.', 0);
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok || !payload?.success) {
    const err = payload?.error ?? {};
    throw new ApiError(
      err.message || `Request failed with status ${response.status}`,
      response.status,
      err.code || 'REQUEST_FAILED',
      err.details || null
    );
  }

  return payload.data;
}

export const api = {
  getHealth: () => apiRequest('/health'),
  listItems: (params) => apiRequest('/items', { params }),
  createItem: (body) => apiRequest('/items', { method: 'POST', body }),
  updateItem: (id, body) => apiRequest(`/items/${id}`, { method: 'PATCH', body }),
  deleteItem: (id) => apiRequest(`/items/${id}`, { method: 'DELETE' }),
  listRecipes: (params) => apiRequest('/recipes', { params }),
  createRecipe: (body) => apiRequest('/recipes', { method: 'POST', body }),
  deleteRecipe: (id) => apiRequest(`/recipes/${id}`, { method: 'DELETE' }),
  cookRecipe: (id) => apiRequest(`/recipes/${id}/cook`, { method: 'POST' }),
  shopMissingIngredients: (id) => apiRequest(`/recipes/${id}/shop-missing`, { method: 'POST' }),
};
