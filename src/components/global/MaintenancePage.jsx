import React, { useEffect, useMemo, useState } from 'react';

function getRemainingParts(targetTimestampMs, nowMs) {
  if (!targetTimestampMs || !Number.isFinite(targetTimestampMs)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false, hasTarget: false };
  }
  const diff = Math.max(0, targetTimestampMs - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days,
    hours,
    minutes,
    seconds,
    isExpired: diff === 0,
    hasTarget: true,
  };
}

function padTwo(value) {
  return String(Math.max(0, value)).padStart(2, '0');
}

export default function MaintenancePage({
  title = '',
  message = '',
  maintenanceUntil = null,
  isAutoMaintenance = false,
}) {
  const targetMs = useMemo(() => {
    if (!maintenanceUntil) return null;
    if (typeof maintenanceUntil === 'number') return maintenanceUntil;
    const parsed = Date.parse(String(maintenanceUntil));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [maintenanceUntil]);

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!targetMs) return undefined;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetMs]);

  const remaining = getRemainingParts(targetMs, nowMs);

  return (
    <div
      className="min-h-screen w-full flex items-stretch sm:items-center justify-center p-0 sm:p-8 lg:p-12 relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #FFF3E6 0%, #FFE6CC 45%, #FFD8B3 100%)',
        fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif",
      }}
    >
      {/* Subtle EventHub orange ambient glows (desktop/tablet) */}
      <div
        className="hidden sm:block absolute -top-32 -left-32 w-96 h-96 rounded-full bg-[#FF6B00]/15 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="hidden sm:block absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-[#FF6B00]/20 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-[1040px] min-h-screen sm:min-h-0 bg-white rounded-none sm:rounded-[28px] shadow-none sm:shadow-[0_28px_70px_rgba(255,107,0,0.16)] border-0 sm:border sm:border-orange-200/80 overflow-hidden flex flex-col">
        {/* Top EventHub orange accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#FF6B00] via-[#FF8A33] to-[#EA5E00] flex-shrink-0" />

        <div className="flex-1 flex flex-col justify-between px-5 pt-6 pb-8 sm:px-14 sm:pt-11 sm:pb-12">
          <div>
            {/* Header Row: EventHub Brand + Status Pill */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8 sm:mb-10">
            <div className="flex items-center gap-2.5">
              <img
                src="/eventhub-logo.png"
                alt="EventHub"
                className="w-9 h-9 rounded-xl object-contain"
              />
              <span className="text-xl font-black tracking-tight text-[#111827]">
                Event<span className="text-[#FF6B00]">Hub</span>
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-50 border border-orange-200 text-xs font-bold text-[#EA5E00]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B00] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF6B00]" />
              </span>
              {isAutoMaintenance ? 'Service Interruption' : 'Scheduled Upgrade'}
            </div>
          </div>

          {/* Main Heading + Optional Countdown */}
          <div className="max-w-[540px] relative z-10">
            <h1 className="text-[32px] sm:text-[44px] font-black text-[#111827] leading-[1.14] tracking-tight">
              {title ? (
                title
              ) : (
                <>
                  Event<span className="text-[#FF6B00]">Hub</span> is under{' '}
                  <span className="text-[#FF6B00]">maintenance</span>
                </>
              )}
            </h1>

            <p className="mt-4 text-sm sm:text-base text-[#4B5563] font-medium leading-relaxed">
              {message ||
                'We are upgrading EventHub to bring you a faster, smoother campus event experience. We will be back online shortly.'}
            </p>

            {/* Countdown Timer (only shown when admin configures expected return time) */}
            {remaining.hasTarget && (
              <div className="mt-7 sm:mt-8">
                <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5 max-w-[440px]">
                  {[
                    { label: 'DAYS', value: padTwo(remaining.days) },
                    { label: 'HRS', value: padTwo(remaining.hours) },
                    { label: 'MIN', value: padTwo(remaining.minutes) },
                    { label: 'SEC', value: padTwo(remaining.seconds) },
                  ].map((unit) => (
                    <div
                      key={unit.label}
                      className="flex flex-col items-center justify-center py-3 sm:py-3.5 px-2 rounded-2xl bg-[#FFF8F2] border border-orange-200/80 shadow-2xs"
                    >
                      <span className="text-[26px] sm:text-[34px] font-black text-[#111827] tabular-nums leading-none">
                        {unit.value}
                      </span>
                      <span className="mt-1.5 text-[10px] sm:text-[11px] font-extrabold tracking-[0.14em] text-[#FF6B00]">
                        {unit.label}
                      </span>
                    </div>
                  ))}
                </div>

                {remaining.isExpired ? (
                  <p className="mt-3.5 text-xs sm:text-sm font-semibold text-[#EA5E00]">
                    {isAutoMaintenance
                      ? "Recovery is taking longer than expected. Our servers are still unavailable, and we're actively working to restore EventHub."
                      : 'Maintenance is wrapping up — we will be back online shortly.'}
                  </p>
                ) : (
                  <p className="mt-3.5 text-xs text-[#6B7280] font-medium">
                    Expected return: {new Date(targetMs).toLocaleString()}
                  </p>
                )}
              </div>
            )}
          </div>

          </div>

          {/* Bottom-right Illustration */}
          <div className="mt-10 sm:mt-4 flex justify-end pointer-events-none select-none">
            <svg
              viewBox="0 0 640 270"
              className="w-full max-w-[580px] h-auto -mr-5 sm:-mr-14 -mb-8 sm:-mb-12"
              aria-hidden="true"
            >
              {/* Faint background UI blocks */}
              <rect x="275" y="18" width="90" height="72" rx="12" fill="#FFF7ED" />
              <rect x="378" y="18" width="90" height="72" rx="12" fill="#FFF7ED" />
              <rect x="275" y="102" width="90" height="72" rx="12" fill="#F8FAFC" />
              <rect x="378" y="102" width="90" height="72" rx="12" fill="#F8FAFC" />

              {/* Ground shadow */}
              <ellipse cx="320" cy="242" rx="235" ry="18" fill="#F1F5F9" />

              {/* Right-edge stacked EventHub-themed blocks */}
              <rect x="526" y="0" width="124" height="86" rx="16" fill="#FF8A33" />
              <rect x="526" y="90" width="124" height="86" rx="16" fill="#FF6B00" />
              <rect x="526" y="180" width="124" height="90" rx="16" fill="#111827" />

              {/* Worker 1 (Left, carrying "Events" capsule) */}
              <g>
                <path
                  d="M276 176 L266 210 L254 220"
                  stroke="#1E293B"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M292 176 L296 208 L292 232"
                  stroke="#0F172A"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <ellipse cx="250" cy="224" rx="8" ry="4.5" fill="#111827" />
                <ellipse cx="295" cy="235" rx="9" ry="4.5" fill="#111827" />

                <path d="M270 112 Q288 108 302 122 L298 178 L272 178 Z" fill="#FF6B00" />

                {/* Tilted "Events" Capsule */}
                <g transform="translate(278 66) rotate(-32)">
                  <rect x="-56" y="-26" width="128" height="52" rx="26" fill="#111827" />
                  <text
                    x="8"
                    y="7"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="21"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', 'Inter', sans-serif"
                  >
                    Events
                  </text>
                </g>

                <circle cx="286" cy="96" r="11" fill="#FDBA74" />
                <path d="M272 95 Q286 78 301 95 Z" fill="#FBBF24" />
                <rect x="270" y="93" width="33" height="4" rx="2" fill="#F59E0B" />

                <path
                  d="M295 124 L310 114 L304 94"
                  stroke="#FF8A33"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </g>

              {/* Worker 2 (Right, carrying "Login" capsule) */}
              <g>
                <path
                  d="M424 176 L402 204 L390 198"
                  stroke="#1E293B"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M438 176 L444 210 L438 236"
                  stroke="#0F172A"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <ellipse cx="387" cy="200" rx="8" ry="4.5" fill="#111827" />
                <ellipse cx="442" cy="238" rx="9" ry="4.5" fill="#111827" />

                <path d="M418 112 Q436 108 450 122 L446 178 L420 178 Z" fill="#FF6B00" />

                {/* Tilted "Login" Capsule */}
                <g transform="translate(426 66) rotate(-32)">
                  <rect x="-56" y="-26" width="128" height="52" rx="26" fill="#111827" />
                  <text
                    x="8"
                    y="7"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="21"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', 'Inter', sans-serif"
                  >
                    Login
                  </text>
                </g>

                <circle cx="434" cy="96" r="11" fill="#FDBA74" />
                <path d="M420 95 Q434 78 449 95 Z" fill="#FBBF24" />
                <rect x="418" y="93" width="33" height="4" rx="2" fill="#F59E0B" />

                <path
                  d="M443 124 L458 114 L452 94"
                  stroke="#FF8A33"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </g>

              {/* Construction Barrier Posts */}
              <g fill="#374151">
                <rect x="174" y="136" width="7" height="104" rx="2" />
                <rect x="155" y="236" width="46" height="6" rx="3" />
                <rect x="476" y="136" width="7" height="104" rx="2" />
                <rect x="457" y="236" width="46" height="6" rx="3" />
              </g>

              {/* Striped Barrier Beam */}
              <defs>
                <clipPath id="barrierBeamClip">
                  <rect x="148" y="156" width="358" height="22" rx="4" />
                </clipPath>
              </defs>
              <g clipPath="url(#barrierBeamClip)">
                <rect x="148" y="156" width="358" height="22" fill="#FFFFFF" />
                {Array.from({ length: 14 }).map((_, idx) => {
                  const x = 140 + idx * 28;
                  return (
                    <polygon
                      key={idx}
                      points={`${x},178 ${x + 14},178 ${x + 26},156 ${x + 12},156`}
                      fill="#FF6B00"
                    />
                  );
                })}
              </g>
              <rect
                x="148"
                y="156"
                width="358"
                height="22"
                rx="4"
                fill="none"
                stroke="#FED7AA"
                strokeWidth="1"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
