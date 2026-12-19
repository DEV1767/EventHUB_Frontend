import { sendAutoErrorReportApi } from '../api/issues';

const sentDedupeMap = new Map();
const DEDUPE_WINDOW_MS = 2 * 60 * 1000;
let isInitialized = false;
let lastCapturedError = null;
let hasServer500Issue = false;
const triggerListeners = new Set();

function notifyTriggerListeners() {
  triggerListeners.forEach((cb) => {
    try {
      cb(hasServer500Issue);
    } catch {}
  });
}

export function subscribeServer500Issue(cb) {
  triggerListeners.add(cb);
  cb(hasServer500Issue);
  return () => triggerListeners.delete(cb);
}

export function clearServer500Issue() {
  hasServer500Issue = false;
  notifyTriggerListeners();
}

function sanitizeText(val = '') {
  return String(val || '')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/(password|token|secret|authorization|razorpay_signature)=[^&\s]+/gi, '$1=[REDACTED]')
    .slice(0, 1500);
}

function getDeviceInfo() {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = navigator.userAgent || '';
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
  const vp = typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '';
  return `${isMobile ? 'Mobile' : 'Desktop'} (${vp})`;
}

function shouldSendFingerprint(fp) {
  const now = Date.now();
  const prev = sentDedupeMap.get(fp);
  if (prev && now - prev < DEDUPE_WINDOW_MS) {
    return false;
  }
  if (sentDedupeMap.size > 100) {
    const oldest = sentDedupeMap.keys().next().value;
    if (oldest) sentDedupeMap.delete(oldest);
  }
  sentDedupeMap.set(fp, now);
  return true;
}

export function getLastCapturedError() {
  return lastCapturedError;
}

export function getAutoCapturedContext() {
  if (typeof window === 'undefined') {
    return { pageUrl: '', route: '', browserInfo: '', deviceInfo: '' };
  }
  return {
    pageUrl: sanitizeText(window.location.href).slice(0, 1000),
    route: String(window.location.pathname || '/').slice(0, 300),
    browserInfo: String(navigator.userAgent || '').slice(0, 400),
    deviceInfo: getDeviceInfo(),
  };
}

function inferCategory({ url = '', errorMessage = '' }) {
  const u = String(url).toLowerCase();
  const m = String(errorMessage).toLowerCase();
  if (u.includes('/ai/') || u.includes('/rag/')) return 'AI chatbot problem';
  if (u.includes('/wallet') || u.includes('/razorpay') || m.includes('payment')) return 'Payment problem';
  if (u.includes('/teams') || u.includes('register')) return 'Registration problem';
  if (u.includes('/users/login') || u.includes('/auth') || u.includes('/otp')) return 'Login/authentication problem';
  return 'Technical error';
}

export function dispatchAutoError(details) {
  if (typeof window === 'undefined') return;
  const errMsg = sanitizeText(details?.errorMessage || '');
  if (!errMsg) return;

  const ctx = getAutoCapturedContext();
  const endpoint = sanitizeText(details?.apiEndpoint || '').split('?')[0];
  const httpStatus = details?.httpStatus ? Number(details.httpStatus) : null;
  const category = details?.category || inferCategory({ url: endpoint, errorMessage: errMsg });

  lastCapturedError = {
    category,
    errorMessage: errMsg,
    stackTrace: sanitizeText(details?.stackTrace || '').slice(0, 4000),
    apiEndpoint: endpoint.slice(0, 400),
    httpStatus,
    requestId: String(details?.requestId || '').slice(0, 120),
    capturedAt: new Date().toISOString(),
  };

  if (httpStatus && httpStatus >= 500) {
    hasServer500Issue = true;
    notifyTriggerListeners();
  }

  const fp = `${category}|${endpoint}|${httpStatus || ''}|${errMsg.slice(0, 100)}|${ctx.route}`;
  if (!shouldSendFingerprint(fp)) return;

  sendAutoErrorReportApi({
    category,
    title: errMsg.slice(0, 180),
    description: `Automatic ${category} capture on ${ctx.route}`,
    pageUrl: ctx.pageUrl,
    route: ctx.route,
    browserInfo: ctx.browserInfo,
    deviceInfo: ctx.deviceInfo,
    errorMessage: lastCapturedError.errorMessage,
    stackTrace: lastCapturedError.stackTrace,
    apiEndpoint: lastCapturedError.apiEndpoint,
    httpStatus,
    requestId: lastCapturedError.requestId,
  }).catch(() => {});
}

export function reportApiFailure({ url = '', status = null, message = '', requestId = '' }) {
  if (!url || String(url).includes('/public/issues') || String(url).includes('/public/status')) {
    return;
  }
  const numStatus = Number(status) || 0;
  const isAiRoute = String(url).includes('/api/v1/ai/');
  // Ignore expected client validation/auth responses (400, 401, 403, 404, 422) unless AI/RAG failed
  if (numStatus > 0 && numStatus < 500 && numStatus !== 429 && numStatus !== 408 && !(isAiRoute && numStatus >= 400)) {
    return;
  }
  dispatchAutoError({
    apiEndpoint: url,
    httpStatus: numStatus || null,
    errorMessage: message || `API request failed with status ${numStatus || 'network_error'}`,
    requestId,
  });
}

export function initAutoIssueReporter() {
  if (typeof window === 'undefined' || isInitialized) return;
  isInitialized = true;

  window.addEventListener('error', (event) => {
    const msg = event?.message || event?.error?.message;
    if (!msg || /ResizeObserver loop/i.test(msg)) return;
    dispatchAutoError({
      category: 'Technical error',
      errorMessage: msg,
      stackTrace: event?.error?.stack || '',
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason;
    if (reason?.name === 'AbortError') return;
    const msg = reason?.message || (typeof reason === 'string' ? reason : '');
    if (!msg) return;
    dispatchAutoError({
      category: 'Technical error',
      errorMessage: msg,
      stackTrace: reason?.stack || '',
    });
  });
}
