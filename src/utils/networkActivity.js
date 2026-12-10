import { useEffect, useState } from 'react';

let activeTotal = 0;
let activeMutations = 0;
let startedAt = null;
let isPatched = false;
const listeners = new Set();

function notifyListeners() {
  const snapshot = {
    isLoading: activeTotal > 0,
    isMutating: activeMutations > 0,
    activeCount: activeTotal,
    startedAt,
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
  return (
    url.includes('/api/') ||
    (configuredApiUrl && url.startsWith(configuredApiUrl))
  );
}

/**
 * Installs a single idempotent wrapper around window.fetch so every backend
 * API call automatically triggers the global loading animation.
 */
export function initBackendActivityTracker() {
  if (typeof window === 'undefined' || isPatched || typeof window.fetch !== 'function') {
    return;
  }
  isPatched = true;
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input, init = undefined) => {
    if (!isBackendApiRequest(input)) {
      return originalFetch(input, init);
    }

    const method = (
      init?.method ||
      (input && typeof input === 'object' && input.method) ||
      'GET'
    ).toUpperCase();
    const isMutation = method !== 'GET' && method !== 'HEAD';

    if (activeTotal === 0) {
      startedAt = Date.now();
    }
    activeTotal += 1;
    if (isMutation) activeMutations += 1;
    notifyListeners();

    try {
      return await originalFetch(input, init);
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
  });

  useEffect(() => {
    initBackendActivityTracker();
    listeners.add(setState);
    setState({
      isLoading: activeTotal > 0,
      isMutating: activeMutations > 0,
      activeCount: activeTotal,
      startedAt,
    });
    return () => {
      listeners.delete(setState);
    };
  }, []);

  return state;
}
