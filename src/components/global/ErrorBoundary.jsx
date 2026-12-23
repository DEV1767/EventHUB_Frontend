import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { sendAutoErrorReportApi } from '../../api/issues';

const recentReports = new Map();
const DEDUPE_WINDOW_MS = 60_000;

const IGNORED_PATTERNS = [
  /ResizeObserver loop/i,
  /Script error\.?$/i,
  /AbortError/i,
  /Non-Error promise rejection/i,
];

function getDeviceSummary() {
  try {
    const ua = navigator.userAgent || '';
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
    const vp = `${window.innerWidth}x${window.innerHeight}`;
    return `${isMobile ? 'Mobile' : 'Desktop'} (${vp})`.slice(0, 200);
  } catch {
    return 'Unknown';
  }
}

export function reportClientCrash({ errorMessage, stackTrace = '', title = '', description = '' }) {
  try {
    const msg = String(errorMessage || '').trim().slice(0, 1500);
    if (!msg) return;
    if (IGNORED_PATTERNS.some((re) => re.test(msg))) return;

    const now = Date.now();
    const lastSent = recentReports.get(msg) || 0;
    if (now - lastSent < DEDUPE_WINDOW_MS) return;
    recentReports.set(msg, now);
    if (recentReports.size > 100) {
      const oldestKey = recentReports.keys().next().value;
      if (oldestKey) recentReports.delete(oldestKey);
    }

    sendAutoErrorReportApi({
      category: 'Technical error',
      title: String(title || `Frontend Crash: ${msg}`).slice(0, 240),
      description: String(description || 'Automatic client crash report captured by ErrorBoundary').slice(0, 4000),
      pageUrl: String(window.location.href || '').slice(0, 1000),
      route: String(window.location.pathname || '/').slice(0, 300),
      browserInfo: String(navigator.userAgent || '').slice(0, 400),
      deviceInfo: getDeviceSummary(),
      errorMessage: msg,
      stackTrace: String(stackTrace || '').slice(0, 6000),
    }).catch(() => {});
  } catch {
    // Reporting must never crash the app
  }
}

let globalReporterInstalled = false;
export function installGlobalCrashReporter() {
  if (globalReporterInstalled || typeof window === 'undefined') return;
  globalReporterInstalled = true;

  window.addEventListener('error', (event) => {
    const err = event?.error;
    const msg = err?.message || event?.message || '';
    if (!msg) return;
    reportClientCrash({
      errorMessage: msg,
      stackTrace: err?.stack || `${event?.filename || ''}:${event?.lineno || 0}:${event?.colno || 0}`,
      title: `Unhandled JS Error: ${msg}`,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason;
    const msg =
      typeof reason === 'string'
        ? reason
        : reason?.message || '';
    if (!msg) return;
    reportClientCrash({
      errorMessage: msg,
      stackTrace: reason?.stack || '',
      title: `Unhandled Promise Rejection: ${msg}`,
    });
  });
}

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error, errorInfo) {
    const stack = [error?.stack || '', errorInfo?.componentStack || '']
      .filter(Boolean)
      .join('\n--- Component Stack ---\n');
    reportClientCrash({
      errorMessage: error?.message || String(error || 'React render crash'),
      stackTrace: stack,
      title: `UI Crash on ${window.location.pathname || '/'}`,
      description: 'A React component threw an unhandled error and ErrorBoundary caught it before showing a blank page.',
    });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F8FAFC]">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl shadow-xl p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-100 text-[#FF6B00] flex items-center justify-center">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Something went wrong
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              This page ran into an unexpected problem. Our team has been notified automatically in the Admin Portal.
            </p>
            {this.state.errorMessage && (
              <p className="text-xs font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 break-words">
                {this.state.errorMessage}
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Page
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Home className="w-4 h-4" />
              Go Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
