import { useEffect, useState } from 'react';
import {
  getActiveBackendOrigin,
  getBackendOriginPool,
  switchToNextBackendOrigin,
} from '../api/config';
import { getAuthToken } from '../api/auth';
import { reportApiFailure } from './issueReporter';

let activeTotal = 0;
let activeMutations = 0;
let startedAt = null;
let lastFailureAt = null;
let isPatched = false;
const listeners = new Set();

function notifyListeners() {
  const snapshot = {
    isLoading: activeTotal > 0,
    isMutating: activeMutations > 0,
    activeCount: activeTotal,
    startedAt,
    lastFailureAt,
  };
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // ignore subscriber errors
    }
  });
}

function isBackendApiRequest(input) {
  let url = '';
  if (typeof input === 'string') {
    url = input;
  } else if (input && typeof input.url === 'string') {
    url = input.url;
  }
  if (!url) return false;
  if (url.includes('/api/v1/ai/') || url.includes('/rag/chat') || url.includes('/agent/query') || url.includes('/public/status')) {
    return false;
  }
  const configuredApiUrl = import.meta.env.VITE_API_URL || '';
  const pool = getBackendOriginPool();
  return (
    url.includes('/api/') ||
    (configuredApiUrl && url.startsWith(configuredApiUrl)) ||
    pool.some((origin) => url.startsWith(origin))
  );
}

function resolveCurrentPooledUrl(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return urlStr;
  const pool = getBackendOriginPool();
  if (pool.length <= 1) return urlStr;
  const matchedOrigin = pool.find((origin) => urlStr.startsWith(origin));
  if (!matchedOrigin) return urlStr;
  const activeOrigin = getActiveBackendOrigin();
  if (!activeOrigin || activeOrigin === matchedOrigin) return urlStr;
  return `${activeOrigin}${urlStr.slice(matchedOrigin.length)}`;
}

function canFailoverRetry(urlStr, method) {
  const upperMethod = String(method || 'GET').toUpperCase();
  if (upperMethod === 'GET' || upperMethod === 'HEAD') return true;
  return (
    urlStr.includes('/api/v1/public/') ||
    urlStr.includes('/api/v1/users/login') ||
    urlStr.includes('/api/v1/users/register') ||
    urlStr.includes('/api/v1/users/send-otp') ||
    urlStr.includes('/api/v1/users/verify-otp') ||
    urlStr.includes('/api/v1/users/forgot-password') ||
    urlStr.includes('/api/v1/users/reset-password')
  );
}

function getRetryFailoverUrl(urlStr, method) {
  if (!urlStr || typeof urlStr !== 'string') return null;
  const pool = getBackendOriginPool();
  if (pool.length <= 1 || !canFailoverRetry(urlStr, method)) return null;
  const matchedOrigin = pool.find((origin) => urlStr.startsWith(origin));
  if (!matchedOrigin) return null;
  const nextOrigin = switchToNextBackendOrigin(matchedOrigin);
  if (!nextOrigin || nextOrigin === matchedOrigin) return null;
  return `${nextOrigin}${urlStr.slice(matchedOrigin.length)}`;
}

function isBackendApiUrl(url) {
  if (!url) return false;
  const configuredApiUrl = import.meta.env.VITE_API_URL || '';
  const pool = getBackendOriginPool();
  return (
    url.includes('/api/') ||
    (configuredApiUrl && url.startsWith(configuredApiUrl)) ||
    pool.some((origin) => url.startsWith(origin))
  );
}

function attachAuthHeaderIfMissing(init, url) {
  if (!isBackendApiUrl(url)) return init;
  const token = getAuthToken();
  if (!token) return init;
  const nextInit = { ...(init || {}) };
  const headers = new Headers(nextInit.headers || undefined);
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  nextInit.headers = headers;
  return nextInit;
}

/**
 * Installs a single idempotent wrapper around window.fetch so every backend
 * API call automatically triggers the global loading animation and injects Bearer auth.
 */
export function initBackendActivityTracker() {
  if (typeof window === 'undefined' || isPatched || typeof window.fetch !== 'function') {
    return;
  }
  isPatched = true;
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input, init = undefined) => {
    const rawUrl = typeof input === 'string' ? input : (input?.url || '');
    const routedUrl = typeof input === 'string' ? resolveCurrentPooledUrl(rawUrl) : input;
    const authInit = attachAuthHeaderIfMissing(init, rawUrl);

    if (!isBackendApiRequest(input)) {
      return originalFetch(routedUrl, authInit);
    }

    const method = (
      authInit?.method ||
      (input && typeof input === 'object' && input.method) ||
      'GET'
    ).toUpperCase();
    const isMutation = method !== 'GET' && method !== 'HEAD';

    if (activeTotal === 0) {
      startedAt = Date.now();
    }
    lastFailureAt = null;
    activeTotal += 1;
    if (isMutation) activeMutations += 1;
    notifyListeners();

    try {
      let response = await originalFetch(routedUrl, authInit);
      if ([502, 503, 504].includes(response.status) && typeof routedUrl === 'string') {
        const fallbackUrl = getRetryFailoverUrl(routedUrl, method);
        if (fallbackUrl) {
          response = await originalFetch(fallbackUrl, authInit);
        }
      }
      if (!response.ok) {
        reportApiFailure({
          url: rawUrl,
          status: response.status,
          requestId: response.headers.get('x-request-id') || '',
        });
      }
      if (response.status >= 500) {
        lastFailureAt = Date.now();
      }
      return response;
    } catch (err) {
      if (typeof routedUrl === 'string') {
        const fallbackUrl = getRetryFailoverUrl(routedUrl, method);
        if (fallbackUrl) {
          try {
            const retryResponse = await originalFetch(fallbackUrl, authInit);
            if (!retryResponse.ok) {
              reportApiFailure({
                url: rawUrl,
                status: retryResponse.status,
                requestId: retryResponse.headers.get('x-request-id') || '',
              });
            }
            if (retryResponse.status >= 500) {
              lastFailureAt = Date.now();
            }
            return retryResponse;
          } catch (retryErr) {
            lastFailureAt = Date.now();
            if (retryErr?.name !== 'AbortError') {
              reportApiFailure({ url: rawUrl, status: 0, message: retryErr?.message || 'Network error' });
            }
            throw retryErr;
          }
        }
      }
      lastFailureAt = Date.now();
      if (err?.name !== 'AbortError') {
        reportApiFailure({ url: rawUrl, status: 0, message: err?.message || 'Network error' });
      }
      throw err;
    } finally {
      activeTotal = Math.max(0, activeTotal - 1);
      if (activeTotal === 0) {
        startedAt = null;
      }
      if (isMutation) {
        activeMutations = Math.max(0, activeMutations - 1);
      }
      notifyListeners();
    }
  };
}

export function useBackendActivity() {
  const [state, setState] = useState({
    isLoading: activeTotal > 0,
    isMutating: activeMutations > 0,
    activeCount: activeTotal,
    startedAt,
    lastFailureAt,
  });

  useEffect(() => {
    initBackendActivityTracker();
    listeners.add(setState);
    setState({
      isLoading: activeTotal > 0,
      isMutating: activeMutations > 0,
      activeCount: activeTotal,
      startedAt,
      lastFailureAt,
    });
    return () => {
      listeners.delete(setState);
    };
  }, []);

  return state;
}
