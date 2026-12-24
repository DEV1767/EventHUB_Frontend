const DEFAULT_PRODUCTION_ORIGINS = [
  'https://eventhub-lb.eventhub-campus.workers.dev',
];

const STICKY_STORAGE_KEY = 'eventhub_backend_origin';

const normalizeOrigin = (raw) =>
  String(raw || '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api\/v1(\/users)?$/i, '');

/**
 * Returns the ordered pool of backend origins.
 * Priority:
 *  1) VITE_API_URLS (comma-separated multi-server pool)
 *  2) VITE_API_URL (single external Load Balancer / custom origin)
 *  3) Production Render server pool (https://eventhub-1-nefc.onrender.com, https://eventhub-1-ofnv.onrender.com)
 *  4) Empty in dev so Vite local proxy (/api/v1) is used
 */
export function getBackendOriginPool() {
  const multi = (import.meta.env.VITE_API_URLS || '').trim();
  if (multi) {
    const parsed = multi.split(',').map(normalizeOrigin).filter(Boolean);
    if (parsed.length > 0) return Array.from(new Set(parsed));
  }

  const single = normalizeOrigin(import.meta.env.VITE_API_URL || '');
  if (single) return [single];

  if (import.meta.env.PROD) {
    return [...DEFAULT_PRODUCTION_ORIGINS];
  }
  return [];
}

/**
 * Picks and pins one backend origin per browser in localStorage so HttpOnly auth
 * cookies stay scoped to the same server across reloads, while splitting traffic ~50/50.
 */
export function getActiveBackendOrigin() {
  const pool = getBackendOriginPool();
  if (pool.length === 0) return '';
  if (pool.length === 1) return pool[0];

  if (typeof window !== 'undefined') {
    try {
      const saved = normalizeOrigin(window.localStorage.getItem(STICKY_STORAGE_KEY));
      if (saved && pool.includes(saved)) {
        return saved;
      }
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      window.localStorage.setItem(STICKY_STORAGE_KEY, chosen);
      return chosen;
    } catch {
      return pool[0];
    }
  }
  return pool[0];
}

/**
 * Switches the sticky origin to the next healthy server in the pool on failover.
 */
export function switchToNextBackendOrigin(failedOrigin) {
  const pool = getBackendOriginPool();
  if (pool.length <= 1) return '';
  const normalizedFailed = normalizeOrigin(failedOrigin);
  const nextOrigin = pool.find((origin) => origin !== normalizedFailed) || pool[0];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STICKY_STORAGE_KEY, nextOrigin);
    } catch {}
  }
  return nextOrigin;
}

/**
 * Resolves the API v1 base URL for a given backend resource.
 */
export function getApiBaseUrl(resource) {
  const baseOrigin = getActiveBackendOrigin();
  const prefix = baseOrigin ? `${baseOrigin}/api/v1` : '/api/v1';
  return `${prefix}/${resource}`;
}
