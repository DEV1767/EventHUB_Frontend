import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Loader2, Sparkles } from 'lucide-react';
import { useBackendActivity } from '../../utils/networkActivity';

/**
 * Clean lightweight spinner loader (non-blocking pill or inline/centered loader)
 */
export default function NormalLoader({
  label = 'Loading...',
  overlay = false,
  className = '',
}) {
  if (overlay) {
    return (
      <div className="fixed inset-0 z-[70] bg-white/75 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white border border-[#E5E7EB] shadow-snow-xl rounded-2xl px-6 py-4 flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-[#FF6B00] animate-spin flex-shrink-0" />
          <span className="text-sm font-bold text-[#111827]">{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 text-sm font-semibold text-[#4B5563] ${className}`}>
      <Loader2 className="w-4 h-4 text-[#FF6B00] animate-spin flex-shrink-0" />
      <span>{label}</span>
    </div>
  );
}

/**
 * Skeleton placeholder matching the Hero Showcase banner card
 */
export function HeroShowcaseSkeleton() {
  return (
    <div className="w-full max-w-[440px] sm:max-w-[660px] lg:max-w-none mx-auto">
      <div className="w-full aspect-[16/9] rounded-3xl bg-white/85 border border-orange-200/70 shadow-snow p-6 sm:p-10 flex items-center justify-between gap-6 animate-pulse">
        <div className="hidden sm:flex items-center justify-center w-5/12 lg:w-4/12">
          <div className="w-44 h-48 rounded-2xl bg-orange-100/70 border border-orange-200/50" />
        </div>
        <div className="w-full sm:w-7/12 lg:w-8/12 space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-5 w-20 rounded-full bg-orange-200/70" />
            <div className="h-5 w-24 rounded-full bg-gray-200/80" />
            <div className="h-5 w-16 rounded-full bg-emerald-100/80" />
          </div>
          <div className="h-8 sm:h-11 w-3/4 rounded-xl bg-gray-200/85" />
          <div className="flex items-center gap-3 pt-2">
            <div className="h-10 w-36 rounded-xl bg-gray-200/70" />
            <div className="h-10 w-36 rounded-full bg-orange-200/80" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton cards matching the Event Directory & Student Dashboard grid cards
 */
export function EventCardSkeleton({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-snow space-y-4 animate-pulse"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="h-6 w-32 rounded-md bg-orange-100/80" />
            <div className="flex items-center gap-1.5">
              <div className="h-6 w-20 rounded-full bg-gray-200/80" />
              <div className="h-7 w-7 rounded-lg bg-gray-200/70" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="h-3.5 w-28 rounded bg-orange-100/70" />
            <div className="h-6 w-4/5 rounded-lg bg-gray-200/85" />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#F3F4F6]">
            <div className="h-4 w-24 rounded bg-gray-200/75" />
            <div className="h-4 w-20 rounded bg-gray-200/75" />
            <div className="h-4 w-28 rounded bg-gray-200/75" />
            <div className="h-4 w-16 rounded bg-emerald-100/80" />
          </div>

          <div className="pt-3 border-t border-[#F3F4F6] flex items-center gap-2">
            <div className="h-10 flex-1 rounded-xl bg-orange-200/75" />
            <div className="h-10 w-10 rounded-xl bg-gray-200/75" />
            <div className="h-10 w-20 rounded-xl bg-gray-200/75" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Clean floating toast/alert notification
 */
export function ToastAlert({ alert, onClose }) {
  if (!alert?.message) return null;

  const type = alert.type || 'info';
  const styles = {
    success: {
      wrap: 'bg-white/95 backdrop-blur-md text-[#111827] border-emerald-200 shadow-snow-xl',
      icon: (
        <span className="w-7 h-7 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center flex-shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
        </span>
      ),
    },
    error: {
      wrap: 'bg-white/95 backdrop-blur-md text-[#111827] border-red-200 shadow-snow-xl',
      icon: (
        <span className="w-7 h-7 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center flex-shrink-0">
          <AlertCircle className="w-4 h-4 text-red-600" />
        </span>
      ),
    },
    info: {
      wrap: 'bg-white/95 backdrop-blur-md text-[#111827] border-orange-200 shadow-snow-xl',
      icon: (
        <span className="w-7 h-7 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center flex-shrink-0">
          <Info className="w-4 h-4 text-[#FF6B00]" />
        </span>
      ),
    },
  };

  const current = styles[type] || styles.info;

  return (
    <div className="fixed bottom-5 inset-x-4 z-[80] flex justify-center pointer-events-none">
      <div
        role="alert"
        className={`pointer-events-auto w-auto max-w-[calc(100vw-32px)] sm:max-w-lg px-3.5 py-2.5 rounded-2xl border flex items-center gap-2.5 text-xs sm:text-[13px] font-semibold animate-view-fade ${current.wrap}`}
      >
        {current.icon}
        <span className="leading-snug break-words min-w-0">{alert.message}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss alert"
            className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-[#111827] transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

const DEFAULT_AI_STAGES = [
  'Thinking...',
  'Finding event details...',
  'Gathering relevant information...',
  'Preparing your answer...',
  'Almost there...',
];

const AI_STAGE_TIMINGS_MS = [0, 900, 2400, 4200, 7500];

export const AI_STATUS_MESSAGES = {
  rateLimit: "We're facing high traffic right now. Please wait a few minutes and try again.",
  quotaExhausted: "You've reached the AI usage limit. Please wait a while and try again.",
  disconnected: 'Reconnecting to AI...',
  fallback: 'Trying another way...',
  timeout: 'Taking longer than expected...',
  unavailable: 'Our AI is temporarily unavailable.',
};

export function classifyAiFailureMessage(err) {
  if (!err) return AI_STATUS_MESSAGES.unavailable;
  const status = Number(err.statusCode || err?.data?.statusCode || 0);
  const code = String(err?.data?.code || err?.code || '').toUpperCase();
  const msg = String(err.message || err?.data?.message || '').toLowerCase();

  if (
    code.includes('QUOTA') ||
    /quota|exhausted|usage limit|insufficient_quota|billing|credits/.test(msg)
  ) {
    return AI_STATUS_MESSAGES.quotaExhausted;
  }
  if (status === 429 || code === 'AI_RPM_LIMIT' || /rate limit|too many requests|rpm/.test(msg)) {
    return AI_STATUS_MESSAGES.rateLimit;
  }
  if (err.name === 'AbortError' || status === 408 || status === 504 || /timeout|timed out|aborted/.test(msg)) {
    return AI_STATUS_MESSAGES.timeout;
  }
  if (status === 502 || status === 503 || /failed to fetch|networkerror|network request failed|econnrefused/.test(msg)) {
    return AI_STATUS_MESSAGES.unavailable;
  }
  return AI_STATUS_MESSAGES.unavailable;
}

/**
 * AI thinking indicator:
 *  - variant="minimal": Gemini-style plain cycling text with subtle sparkle (no box) — used in Student RAG
 *  - variant="bubble": Original glowing shimmer bubble — kept for Operations Agent / legacy callers
 */
export function AiThinkingBubble({ stages = DEFAULT_AI_STAGES, statusText = '', compact = false, variant = 'bubble' }) {
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    setStageIdx(0);
    if (!Array.isArray(stages) || stages.length <= 1) return undefined;

    const timers = [];
    for (let i = 1; i < stages.length; i++) {
      const delay = AI_STAGE_TIMINGS_MS[i] ?? i * 1800;
      timers.push(setTimeout(() => setStageIdx(i), delay));
    }
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [stages]);

  const rawStage = stages[Math.min(stageIdx, stages.length - 1)] ?? DEFAULT_AI_STAGES[0];
  const stageLabel = typeof rawStage === 'string' ? rawStage : rawStage?.label || 'Thinking...';
  const label = statusText || stageLabel;

  if (variant === 'minimal') {
    return (
      <div
        className="flex items-center gap-2 py-1 px-1 animate-view-fade"
        role="status"
        aria-live="polite"
      >
        <Sparkles className="w-3.5 h-3.5 text-[#FF6B00] animate-pulse flex-shrink-0" />
        <span
          key={label}
          className="eh-ai-text-enter text-xs font-medium text-slate-500 tracking-tight"
        >
          {label}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2 animate-view-fade" role="status" aria-live="polite">
      <div
        className={`eh-ai-shimmer border border-orange-200/80 rounded-2xl rounded-bl-xs shadow-xs ${
          compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-[#FF6B00] flex-shrink-0">
            <span className="absolute inset-0 rounded-full bg-orange-400/25 animate-ping motion-reduce:animate-none" />
            <Sparkles className="relative w-3.5 h-3.5" />
          </span>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span key={label} className="text-xs font-bold text-slate-800 tracking-tight">
                {label}
              </span>
              <span className="flex items-end gap-0.5 h-3 flex-shrink-0" aria-hidden="true">
                <span className="w-0.5 h-full rounded-full bg-[#FF6B00] animate-eq-1" />
                <span className="w-0.5 h-full rounded-full bg-amber-400 animate-eq-2" />
                <span className="w-0.5 h-full rounded-full bg-[#FF6B00] animate-eq-3" />
              </span>
            </div>
          </div>
        </div>

        {!statusText && stages.length > 1 && (
          <div className="flex items-center gap-1 mt-2 pl-8">
            {stages.map((s, idx) => (
              <span
                key={typeof s === 'string' ? s : s.label}
                className={`h-1 rounded-full transition-all duration-300 ${
                  idx === stageIdx
                    ? 'w-5 bg-[#FF6B00]'
                    : idx < stageIdx
                      ? 'w-2.5 bg-orange-300'
                      : 'w-2.5 bg-slate-200'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export const SLOW_REQUEST_THRESHOLD_MS = 2500;

/**
 * Global non-blocking 650ms loading bar and 2.5s slow-request notification
 */
export function BackendActivityIndicator({ initialLoading = false }) {
  const { isLoading, startedAt } = useBackendActivity();
  const [initialStartedAt, setInitialStartedAt] = useState(() => (initialLoading ? Date.now() : null));
  const [showBar, setShowBar] = useState(false);
  const [isSlowRequest, setIsSlowRequest] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (initialLoading) {
      setInitialStartedAt((prev) => prev || Date.now());
    } else {
      setInitialStartedAt(null);
    }
  }, [initialLoading]);

  const effectiveLoading = isLoading || initialLoading;
  const effectiveStartedAt = startedAt || initialStartedAt;

  useEffect(() => {
    if (!effectiveLoading || !effectiveStartedAt) {
      setShowBar(false);
      setIsSlowRequest(false);
      setDismissed(false);
      return;
    }

    const elapsed = Date.now() - effectiveStartedAt;
    const barDelay = Math.max(0, 650 - elapsed);
    const slowDelay = Math.max(0, SLOW_REQUEST_THRESHOLD_MS - elapsed);

    const barTimer = setTimeout(() => setShowBar(true), barDelay);
    const slowTimer = setTimeout(() => setIsSlowRequest(true), slowDelay);
    return () => {
      clearTimeout(barTimer);
      clearTimeout(slowTimer);
    };
  }, [effectiveLoading, effectiveStartedAt]);

  const isVisible = effectiveLoading && isSlowRequest && !dismissed;

  return (
    <div aria-live="polite" aria-busy={effectiveLoading ? 'true' : 'false'}>
      {/* Subtle top edge shimmer bar for requests > 650ms */}
      {effectiveLoading && showBar && (
        <div className="fixed top-0 inset-x-0 z-[95] h-1 bg-orange-100/90 overflow-hidden pointer-events-none">
          <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#FF6B00] via-amber-400 to-[#FF6B00] animate-backend-bar motion-reduce:animate-none motion-reduce:w-full" />
        </div>
      )}

      {/* Single non-blocking floating notification for requests > 2.5s */}
      <div
        className={`fixed bottom-4 inset-x-3 sm:inset-x-auto sm:bottom-auto sm:top-4 sm:right-5 z-[95] flex justify-center sm:justify-end pointer-events-none transition-all duration-300 ease-out motion-reduce:transition-none ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-2 sm:-translate-y-2 scale-95'
        }`}
        aria-hidden={!isVisible}
      >
        <div
          role="status"
          className={`w-full max-w-[360px] sm:max-w-[310px] px-3.5 py-2.5 rounded-2xl bg-white/95 text-[#111827] border border-orange-200 shadow-snow-xl backdrop-blur-md flex items-center gap-3 ${
            isVisible ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <span className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center flex-shrink-0">
            <Loader2 className="w-4 h-4 text-[#FF6B00] animate-spin motion-reduce:animate-none" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold tracking-tight leading-tight text-[#FF6B00]">
              Hang tight!
            </div>
            <p className="mt-0.5 text-[11.5px] font-medium text-[#4B5563] leading-snug">
              We&apos;re getting things ready...
            </p>
          </div>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss loading notification"
            className="p-1 rounded-full hover:bg-slate-100 text-slate-400 hover:text-[#111827] transition-colors flex-shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
