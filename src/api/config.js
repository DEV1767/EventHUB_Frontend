const PRODUCTION_BACKEND_ORIGIN = 'https://eventhub-47wh.onrender.com';

/**
 * Resolves the API v1 base URL for a given backend resource.
 * Supports VITE_API_URL with or without /api/v1(/users) and defaults to Render in production.
 */
export function getApiBaseUrl(resource) {
  const configured = (import.meta.env.VITE_API_URL || '').trim();
  const baseOrigin = configured
    ? configured.replace(/\/+$/, '').replace(/\/api\/v1(\/users)?$/i, '')
    : (import.meta.env.PROD ? PRODUCTION_BACKEND_ORIGIN : '');

  const prefix = baseOrigin ? `${baseOrigin}/api/v1` : '/api/v1';
  return `${prefix}/${resource}`;
}
