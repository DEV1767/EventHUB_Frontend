import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ArrowLeft, Compass, Flashlight, LayoutDashboard } from 'lucide-react';
import './NotFoundPage.css';

const TOTAL_CLUES = 4;

export default function NotFoundPage({
  onGoHome,
  onGoBack,
  primaryLabel = 'Explore Events',
  isDashboardPrimary = false,
}) {
  const rootRef = useRef(null);
  const flickerRef = useRef(null);
  const clueRefs = useRef([]);
  const eyesAnchorRef = useRef(null);
  const pupilLeftRef = useRef(null);
  const pupilRightRef = useRef(null);
  const counterBadgeRef = useRef(null);
  const discoveredRef = useRef(new Set());
  const lightsOnRef = useRef(false);
  const toastTimerRef = useRef(null);

  const [lightsOn, setLightsOn] = useState(false);
  const [clueCount, setClueCount] = useState(0);
  const [discoveredIds, setDiscoveredIds] = useState(() => new Set());
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMsg(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 3400);
  }, []);

  useEffect(() => {
    lightsOnRef.current = lightsOn;
  }, [lightsOn]);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = '404 — Stage Lights Out | EventHub';

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;
    let rafId = null;

    const updateCatEyes = (pointerX, pointerY) => {
      const anchor = eyesAnchorRef.current;
      const pL = pupilLeftRef.current;
      const pR = pupilRightRef.current;
      if (!anchor || !pL || !pR) return;

      const rect = anchor.getBoundingClientRect();
      const eyeCenterX = rect.left + 38;
      const eyeCenterY = rect.top + 46;
      const angle = Math.atan2(pointerY - eyeCenterY, pointerX - eyeCenterX);
      const maxOffset = 2.1;
      const dx = Math.cos(angle) * maxOffset;
      const dy = Math.sin(angle) * maxOffset;

      pL.setAttribute('cx', (30 + dx).toFixed(2));
      pL.setAttribute('cy', (46 + dy).toFixed(2));
      pR.setAttribute('cx', (46 + dx).toFixed(2));
      pR.setAttribute('cy', (46 + dy).toFixed(2));
    };

    const checkClueDiscovery = (beamX, beamY) => {
      const radius = window.innerWidth < 640 ? 130 : 175;
      clueRefs.current.forEach((el, idx) => {
        if (!el) return;
        const id = String(idx + 1);
        if (discoveredRef.current.has(id)) return;

        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        if (Math.hypot(beamX - cx, beamY - cy) < radius) {
          discoveredRef.current.add(id);
          const nextSet = new Set(discoveredRef.current);
          setDiscoveredIds(nextSet);
          setClueCount(nextSet.size);

          if (counterBadgeRef.current) {
            counterBadgeRef.current.style.transform = 'scale(1.08)';
            setTimeout(() => {
              if (counterBadgeRef.current) {
                counterBadgeRef.current.style.transform = 'scale(1)';
              }
            }, 180);
          }

          if (nextSet.size === TOTAL_CLUES) {
            showToast('🕵️ All 4 clues found! Certified EventHub Detective.');
          }
        }
      });
    };

    const updateFrame = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;

      const root = rootRef.current;
      if (root) {
        root.style.setProperty('--mouse-x', `${currentX.toFixed(1)}px`);
        root.style.setProperty('--mouse-y', `${currentY.toFixed(1)}px`);

        const centerX = window.innerWidth / 2 || 1;
        const centerY = window.innerHeight / 2 || 1;
        const offsetX = ((centerX - currentX) / centerX) * 28;
        const offsetY = ((centerY - currentY) / centerY) * 24;
        root.style.setProperty('--shadow-x', `${offsetX.toFixed(1)}px`);
        root.style.setProperty('--shadow-y', `${offsetY.toFixed(1)}px`);
      }

      updateCatEyes(currentX, currentY);

      if (!lightsOnRef.current && discoveredRef.current.size < TOTAL_CLUES) {
        checkClueDiscovery(currentX, currentY);
      }

      rafId = requestAnimationFrame(updateFrame);
    };

    const onMouseMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const onTouch = (e) => {
      if (e.touches && e.touches.length > 0) {
        targetX = e.touches[0].clientX;
        targetY = e.touches[0].clientY;
      }
    };

    const onResize = () => {
      targetX = Math.min(targetX, window.innerWidth);
      targetY = Math.min(targetY, window.innerHeight);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('resize', onResize);

    rafId = requestAnimationFrame(updateFrame);

    return () => {
      document.title = prevTitle;
      if (rafId) cancelAnimationFrame(rafId);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('resize', onResize);
    };
  }, [showToast]);

  const handleToggleLights = () => {
    setLightsOn((prev) => {
      const next = !prev;
      if (next && flickerRef.current) {
        flickerRef.current.classList.remove('is-flickering');
        void flickerRef.current.offsetWidth;
        flickerRef.current.classList.add('is-flickering');
      }
      return next;
    });
  };

  const handleGoBack = () => {
    if (onGoBack) {
      onGoBack();
      return;
    }
    const sameOriginReferrer =
      typeof document !== 'undefined' &&
      document.referrer &&
      document.referrer.startsWith(window.location.origin);
    if (sameOriginReferrer && window.history.length > 1) {
      window.history.back();
    } else {
      onGoHome?.(isDashboardPrimary ? 'dashboard' : 'top');
    }
  };

  return (
    <div
      ref={rootRef}
      className={`eh-notfound-root eh-notfound-grid ${lightsOn ? 'eh-lights-on preserve-light-surface' : ''}`}
    >
      {/* LAYER 1: Hidden Venue Environment */}
      <div className="relative w-full h-full z-10">
        {/* Technical Venue Markings */}
        <div className="hidden sm:block absolute bottom-6 right-6 text-right eh-notfound-font-mono text-[10px] tracking-widest uppercase eh-nf-tech-mark pointer-events-none leading-relaxed">
          EVENTHUB // CAMPUS-SECTOR-404
          <br />
          STAGE_GRID: 40PX &bull; PASS_STATUS: NOT FOUND
        </div>

        {/* Dangling Stage Power Cord SVG */}
        <div className="absolute top-0 left-[22%] sm:left-[28%] eh-cord-sway pointer-events-none">
          <svg width="56" height="148" viewBox="0 0 56 148" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M28 0 C28 45, 22 74, 28 110" stroke="#52525b" strokeWidth="4" strokeLinecap="round" />
            <rect x="19" y="108" width="18" height="22" rx="4" fill="#27272a" stroke="#ff6b00" strokeWidth="1.5" />
            <circle cx="28" cy="119" r="2.2" fill="#ff8a33" />
            <rect x="23" y="130" width="3" height="11" rx="1" fill="#a1a1aa" />
            <rect x="30" y="130" width="3" height="11" rx="1" fill="#a1a1aa" />
          </svg>
        </div>

        {/* Giant 404 Typography — pinned strictly above vertical center */}
        <div
          className="fixed inset-x-0 bottom-[50vh] pb-5 sm:pb-7 flex items-end justify-center pointer-events-none select-none"
        >
          <h1 className="eh-giant-404 eh-notfound-font-display font-extrabold m-0">404</h1>
        </div>

        {/* CLUE 1: Top-Left Sticky Note */}
        <div
          ref={(el) => { clueRefs.current[0] = el; }}
          className={`eh-sticky-note ${discoveredIds.has('1') ? 'discovered' : ''} absolute top-[13%] left-[3%] sm:top-[18%] sm:left-[7%] w-36 sm:w-52 p-2.5 sm:p-3.5 rounded-sm -rotate-6 bg-amber-200 text-slate-900 pointer-events-none`}
        >
          <div className="w-10 sm:w-12 h-3 sm:h-3.5 bg-white/55 mx-auto -mt-4 sm:-mt-5 mb-1.5 sm:mb-2 rotate-2 rounded-sm" />
          <p className="eh-notfound-font-hand text-base sm:text-2xl leading-tight font-bold">
            Registration desk closed? Nah, wrong link...
          </p>
          <p className="eh-notfound-font-mono text-[9px] sm:text-[9.5px] text-slate-700 mt-1 sm:mt-1.5">— Event Coordinator</p>
        </div>

        {/* CLUE 2: Bottom-Left Chalk / Blueprint Scribble */}
        <div
          ref={(el) => { clueRefs.current[1] = el; }}
          className="absolute bottom-[14%] left-[3%] sm:bottom-[21%] sm:left-[9%] rotate-2 pointer-events-none max-w-[165px] sm:max-w-none"
        >
          <div className="eh-chalk-clue rounded-lg px-2.5 py-2 sm:px-4 sm:py-2.5">
            <p className="eh-notfound-font-hand text-lg sm:text-3xl leading-tight font-bold">
              Last seen:{' '}
              <span className="underline decoration-wavy decoration-emerald-400">QR Pass 200 OK</span>
            </p>
            <p className="eh-notfound-font-mono text-[8.5px] sm:text-[9.5px] opacity-80 mt-0.5">
              GATE: MAIN_AUDI &bull; 03:14:15 UTC
            </p>
          </div>
        </div>

        {/* CLUE 3: Top-Right Sticky Note */}
        <div
          ref={(el) => { clueRefs.current[2] = el; }}
          className={`eh-sticky-note ${discoveredIds.has('3') ? 'discovered' : ''} absolute top-[14%] right-[3%] sm:top-[22%] sm:right-[8%] w-36 sm:w-52 p-2.5 sm:p-3.5 rounded-sm rotate-3 bg-orange-200 text-slate-900 pointer-events-none`}
        >
          <div className="w-10 sm:w-12 h-3 sm:h-3.5 bg-white/55 mx-auto -mt-4 sm:-mt-5 mb-1.5 sm:mb-2 -rotate-2 rounded-sm" />
          <p className="eh-notfound-font-hand text-base sm:text-2xl leading-tight font-bold">
            404: This event went for chai break ☕
          </p>
          <p className="eh-notfound-font-mono text-[9px] sm:text-[9.5px] text-slate-700 mt-1 sm:mt-1.5">BRB — check Live Events</p>
        </div>

        {/* CLUE 4: Bottom-Right Sleeping Cat + Stage Note */}
        <div
          ref={(el) => { clueRefs.current[3] = el; }}
          className="absolute bottom-[9%] right-[3%] sm:bottom-[15%] sm:right-[9%] flex flex-col items-end pointer-events-none"
        >
          <div className="mb-1 mr-1 sm:mr-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-emerald-200 text-slate-900 -rotate-2 shadow-sm">
            <p className="eh-notfound-font-hand text-sm sm:text-xl font-bold leading-none">
              Checked behind the stage banner?
            </p>
          </div>
          <svg width="136" height="84" viewBox="0 0 136 84" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-md">
            <path d="M112 66 C130 66, 132 45, 118 40 C108 36, 106 48, 114 52" stroke="#52525b" strokeWidth="8" strokeLinecap="round" />
            <ellipse cx="74" cy="58" rx="44" ry="22" fill="#3f3f46" />
            <path d="M65 37 C68 43, 68 48, 65 52" stroke="#27272a" strokeWidth="3" strokeLinecap="round" />
            <path d="M77 36 C80 42, 80 48, 77 53" stroke="#27272a" strokeWidth="3" strokeLinecap="round" />
            <path d="M89 38 C92 43, 92 48, 89 52" stroke="#27272a" strokeWidth="3" strokeLinecap="round" />
            <circle cx="38" cy="48" r="21" fill="#3f3f46" />
            <path d="M21 36 L19 18 L34 29 Z" fill="#3f3f46" />
            <path d="M23 33 L22 23 L30 29 Z" fill="#fdba74" opacity="0.65" />
            <path d="M42 29 L55 18 L55 36 Z" fill="#3f3f46" />
            <path d="M45 29 L52 23 L52 33 Z" fill="#fdba74" opacity="0.65" />
            <polygon points="36,52 40,52 38,55" fill="#fb923c" />
            <ellipse cx="26" cy="68" rx="9" ry="5" fill="#52525b" />
            <ellipse cx="48" cy="69" rx="9" ry="5" fill="#52525b" />
          </svg>
        </div>
      </div>

      {/* LAYER 2: Flashlight Overlay & Warm Orange Halo */}
      <div className="eh-flashlight-overlay" />
      <div className="eh-flashlight-halo" />

      {/* LAYER 2.5: Glowing Cat Eyes (Above Darkness Overlay) */}
      <div
        ref={eyesAnchorRef}
        className="fixed bottom-[9%] right-[3%] sm:bottom-[15%] sm:right-[9%] w-[136px] h-[84px] z-30 pointer-events-none"
      >
        <svg width="136" height="84" viewBox="0 0 136 84" fill="none" xmlns="http://www.w3.org/2000/svg">
          <g className="eh-cat-eye-glow">
            <ellipse cx="30" cy="46" rx="4.5" ry="4.5" fill="#ff9e44" />
            <circle ref={pupilLeftRef} cx="30" cy="46" r="2.1" fill="#09090b" />
          </g>
          <g className="eh-cat-eye-glow">
            <ellipse cx="46" cy="46" rx="4.5" ry="4.5" fill="#ff9e44" />
            <circle ref={pupilRightRef} cx="46" cy="46" r="2.1" fill="#09090b" />
          </g>
        </svg>
      </div>

      {/* LAYER 3: Top-Left EventHub Brand Badge */}
      <div className="fixed top-4 left-4 sm:top-5 sm:left-5 z-40">
        <button
          type="button"
          onClick={() => onGoHome?.(isDashboardPrimary ? 'dashboard' : 'top')}
          className="eh-nf-pill flex items-center gap-2 px-3 py-2 sm:px-3.5 sm:py-2 rounded-full cursor-pointer"
          aria-label="Go to EventHub Home"
        >
          <img
            src="/eventhub-logo.png"
            alt="EventHub"
            className="w-6 h-6 sm:w-7 sm:h-7 object-contain flex-shrink-0"
          />
          <span className="eh-notfound-font-display font-black text-sm sm:text-base tracking-tight">
            Event<span style={{ color: '#ff6b00' }}>Hub</span>
          </span>
        </button>
      </div>

      {/* LAYER 3: Top-Right Stage Lights Breaker Switch */}
      <div className="fixed top-4 right-4 sm:top-5 sm:right-5 z-40">
        <button
          type="button"
          onClick={handleToggleLights}
          aria-label="Toggle Stage Lights"
          aria-pressed={lightsOn}
          className="eh-nf-pill group flex items-center gap-2.5 sm:gap-3 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-500/60"
        >
          <span
            className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${lightsOn
              ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
              : 'bg-[#ff6b00] shadow-[0_0_8px_#ff6b00]'
              }`}
          />
          <div className="text-left">
            <div className="eh-notfound-font-mono text-[9.5px] uppercase tracking-wider opacity-60 leading-none">
              Stage Breaker
            </div>
            <div className="eh-notfound-font-mono text-[11px] sm:text-xs font-bold tracking-wide mt-0.5">
              {lightsOn ? 'LIGHTS: ON' : 'LIGHTS: OFF'}
            </div>
          </div>
          <div
            className={`w-9 sm:w-10 h-5 rounded-full p-0.5 transition-colors duration-300 flex items-center ${lightsOn ? 'bg-emerald-500' : 'bg-zinc-700'
              }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-300 ${lightsOn ? 'translate-x-4 sm:translate-x-5' : 'translate-x-0'
                }`}
            />
          </div>
        </button>
      </div>

      {/* Center Foreground Content — pinned strictly below vertical center */}
      <main className="fixed inset-x-0 top-[51vh] z-30 flex flex-col items-center px-6 text-center pointer-events-none">
        <div className="max-w-lg pointer-events-auto">
          <h2 className="eh-nf-title eh-notfound-font-display text-xl sm:text-3xl font-extrabold tracking-tight">
            {lightsOn
              ? "Well, that's awkward."
              : 'Looks like the stage lights went out on this page.'}
          </h2>
          <p className="eh-nf-subtitle mt-2.5 sm:mt-3 text-xs sm:text-base leading-relaxed font-medium">
            {lightsOn
              ? "Even with the auditorium lights on, this EventHub page isn't here."
              : 'Move your cursor to search the venue, or flip the stage breaker.'}
          </p>

          <div className="mt-5 sm:mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onGoHome?.(isDashboardPrimary ? 'dashboard' : 'events-section')}
              className="eh-nf-btn-primary px-6 py-3 rounded-xl font-bold text-sm sm:text-base flex items-center gap-2 cursor-pointer"
            >
              {isDashboardPrimary ? <LayoutDashboard size={17} /> : <Compass size={17} />}
              <span>{primaryLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleGoBack}
              className="eh-nf-btn-secondary px-6 py-3 rounded-xl font-bold text-sm sm:text-base flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft size={17} />
              <span>Go Back</span>
            </button>
          </div>
        </div>
      </main>

      {/* Bottom-Left Clues Discovered Counter */}
      <div className="fixed bottom-4 left-4 sm:bottom-5 sm:left-5 z-40">
        <div
          ref={counterBadgeRef}
          className="eh-nf-pill flex items-center gap-2 px-3 py-2 sm:px-3.5 sm:py-2 rounded-xl eh-notfound-font-mono text-[11px] sm:text-xs transition-transform duration-200"
        >
          <Flashlight size={14} style={{ color: '#ff6b00' }} />
          {clueCount >= TOTAL_CLUES ? (
            <span>
              All <strong>4 / 4</strong> clues found! 🎉
            </span>
          ) : (
            <span>
              Clues found: <strong>{clueCount}</strong> / {TOTAL_CLUES}
            </span>
          )}
        </div>
      </div>

      {/* Inline Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-16 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none">
          <div
            className="eh-nf-toast px-5 py-3 rounded-xl font-semibold text-xs sm:text-sm shadow-2xl border whitespace-nowrap"
            style={
              lightsOn
                ? { backgroundColor: '#111827', color: '#ffffff', borderColor: '#374151' }
                : {
                  backgroundColor: 'rgba(13, 13, 16, 0.95)',
                  color: '#ffedd5',
                  borderColor: 'rgba(255, 107, 0, 0.45)',
                  backdropFilter: 'blur(10px)',
                }
            }
          >
            {toastMsg}
          </div>
        </div>
      )}

      {/* Fluorescent Flicker Layer */}
      <div ref={flickerRef} className="eh-flicker-layer" />
    </div>
  );
}
