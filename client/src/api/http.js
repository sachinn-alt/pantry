import { demoApi } from './demoStore.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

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

let lastResponseTime = null;

export function getLastResponseTime() {
  return lastResponseTime;
}

async function apiRequest(path, options = {}) {
  const { method = 'GET', body, params, signal } = options;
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
      signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    throw new ApiError('Unable to reach Pantry API server. Check that the backend is running.', 0);
  }

  const timingHeader = response.headers?.get?.('X-Response-Time');
  if (timingHeader) {
    lastResponseTime = timingHeader;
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

const liveApi = {
  getHealth: () => apiRequest('/health'),
  getAnalytics: (signal) => apiRequest('/items/analytics', { signal }),
  uploadImage: (payload) => apiRequest('/images', { method: 'POST', body: payload }),
  listItems: (params, signal) => apiRequest('/items', { params, signal }),
  createItem: (body) => apiRequest('/items', { method: 'POST', body }),
  updateItem: (id, body) => apiRequest(`/items/${id}`, { method: 'PATCH', body }),
  bulkRestock: (items) => apiRequest('/items/restock-bulk', { method: 'POST', body: { items } }),
  generateShoppingList: (body) =>
    apiRequest('/items/generate-shopping-list', { method: 'POST', body }),
  deleteItem: (id) => apiRequest(`/items/${id}`, { method: 'DELETE' }),
  listRecipes: (params, signal) => apiRequest('/recipes', { params, signal }),
  createRecipe: (body) => apiRequest('/recipes', { method: 'POST', body }),
  updateRecipe: (id, body) => apiRequest(`/recipes/${id}`, { method: 'PATCH', body }),
  deleteRecipe: (id) => apiRequest(`/recipes/${id}`, { method: 'DELETE' }),
  cookRecipe: (id, servings) =>
    apiRequest(`/recipes/${id}/cook`, {
      method: 'POST',
      body: servings ? { servings } : {},
    }),
  shopMissingIngredients: (id) => apiRequest(`/recipes/${id}/shop-missing`, { method: 'POST' }),
};

export const api = IS_DEMO_MODE ? demoApi : liveApi;
