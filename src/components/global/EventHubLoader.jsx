import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Loader2 } from 'lucide-react';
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
      wrap: 'bg-[#111827] text-white border-emerald-500/40',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />,
    },
    error: {
      wrap: 'bg-red-950 text-white border-red-500/50',
      icon: <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />,
    },
    info: {
      wrap: 'bg-[#111827] text-white border-orange-500/40',
      icon: <Info className="w-4 h-4 text-[#FF8A33] flex-shrink-0" />,
    },
  };

  const current = styles[type] || styles.info;

  return (
    <div className="fixed bottom-5 inset-x-4 z-[80] flex justify-center pointer-events-none">
      <div
        role="alert"
        className={`pointer-events-auto w-auto max-w-full sm:max-w-md px-4 py-2.5 rounded-2xl sm:rounded-full border shadow-2xl flex items-center gap-2.5 text-xs sm:text-sm font-bold animate-view-fade ${current.wrap}`}
      >
        {current.icon}
        <span className="leading-snug break-words">{alert.message}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss alert"
            className="p-0.5 rounded-full hover:bg-white/15 text-white/70 hover:text-white transition-colors cursor-pointer flex-shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

const EXTENDED_WAIT_LINES = [
  'Ruko zara, sabar karo...',
  'Abhi aaya, bas 2 min pakka',
  'Bas ho gaya, 99.9% pe atka nahi hai',
  'Chill maro, apna hi app hai',
  'Traffic zyada hai gate pe, nikal rahe hai',
];

const pickRandomLineIndex = (excludeIdx = -1) => {
  if (EXTENDED_WAIT_LINES.length <= 1) return 0;
  let next = Math.floor(Math.random() * EXTENDED_WAIT_LINES.length);
  if (next === excludeIdx) {
    next = (next + 1) % EXTENDED_WAIT_LINES.length;
  }
  return next;
};

/**
 * Global non-blocking loading animation bar + friendly status pill
 */
export function BackendActivityIndicator() {
  const { isLoading, startedAt } = useBackendActivity();
  const [waitStage, setWaitStage] = useState('quick'); // 'quick' | 'preparing' | 'extended'
  const [lineIdx, setLineIdx] = useState(() => pickRandomLineIndex());

  useEffect(() => {
    if (!isLoading || !startedAt) {
      setWaitStage('quick');
      return;
    }

    const elapsed = Date.now() - startedAt;
    const prepDelay = Math.max(0, 3000 - elapsed);
    const extDelay = Math.max(0, 5000 - elapsed);

    const prepTimer = setTimeout(() => setWaitStage('preparing'), prepDelay);
    const extTimer = setTimeout(() => {
      setLineIdx((prev) => pickRandomLineIndex(prev));
      setWaitStage('extended');
    }, extDelay);

    return () => {
      clearTimeout(prepTimer);
      clearTimeout(extTimer);
    };
  }, [isLoading, startedAt]);

  if (!isLoading) return null;

  let pillText = 'Just a sec...';
  if (waitStage === 'preparing') {
    pillText = 'Just a sec, we are getting things ready for you';
  } else if (waitStage === 'extended') {
    pillText = EXTENDED_WAIT_LINES[lineIdx];
  }

  return (
    <div aria-live="polite" aria-busy="true">
      {/* Top edge smooth shimmer progress bar */}
      <div className="fixed top-0 inset-x-0 z-[95] h-1 bg-orange-100/90 overflow-hidden pointer-events-none">
        <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#FF6B00] via-amber-400 to-[#FF6B00] animate-backend-bar" />
      </div>

      {/* Clean animated status pill */}
      <div className="fixed top-3.5 inset-x-4 z-[95] flex justify-center pointer-events-none">
        <div className="max-w-full px-4 py-2 rounded-full bg-[#111827]/95 text-white border border-orange-500/40 shadow-xl backdrop-blur-md flex items-center gap-2.5 text-xs font-bold animate-view-fade transition-all duration-300">
          <span className="flex items-end gap-0.5 h-3.5 flex-shrink-0" aria-hidden="true">
            <span className="w-1 h-full rounded-full bg-[#FF6B00] animate-eq-1" />
            <span className="w-1 h-full rounded-full bg-amber-400 animate-eq-2" />
            <span className="w-1 h-full rounded-full bg-[#FF6B00] animate-eq-3" />
          </span>
          <span className="text-center leading-snug">{pillText}</span>
        </div>
      </div>
    </div>
  );
}
