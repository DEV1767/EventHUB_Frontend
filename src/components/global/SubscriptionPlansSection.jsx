import React, { useState, useEffect } from 'react';
import {
  Check,
  Sparkles,
  Building2,
  ArrowRight,
  Wallet,
  RotateCw,
  Gift,
  Lock,
  PhoneCall,
  X,
} from 'lucide-react';

// Hidden reward pool (range is kept secret from the UI until spun)
const SECRET_REWARDS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
const WHEEL_SLICES = ['?', '★', '🎁', '?', '★', '🎁', '?', '★', '🎁', '?', '★'];
const SLICE_DEG = 360 / WHEEL_SLICES.length;

function describeSlice(cx, cy, r, startAngle, endAngle) {
  const toRad = (deg) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(toRad(startAngle));
  const y1 = cy + r * Math.sin(toRad(startAngle));
  const x2 = cx + r * Math.cos(toRad(endAngle));
  const y2 = cy + r * Math.sin(toRad(endAngle));
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
}

const SPIN_STORAGE_KEY_PREFIX = 'eventhub_luck_spin_v1';

export default function SubscriptionPlansSection({ user = null, onSelectPlan, onBookCustomCall }) {
  const spinStorageKey = `${SPIN_STORAGE_KEY_PREFIX}_${user?._id || user?.id || user?.email || 'guest'}`;

  const [spinModalOpen, setSpinModalOpen] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [wonTeams, setWonTeams] = useState(() => {
    try {
      const saved =
        localStorage.getItem(spinStorageKey) ||
        localStorage.getItem(`${SPIN_STORAGE_KEY_PREFIX}_guest`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Number.isFinite(Number(parsed?.teams)) && Number(parsed.teams) > 0) {
          return Number(parsed.teams);
        }
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const isSpinLocked = Boolean(wonTeams);

  useEffect(() => {
    if (!spinModalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !isSpinning) setSpinModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spinModalOpen, isSpinning]);

  const handleSpinWheel = () => {
    if (isSpinning || isSpinLocked) return;
    const chosenIdx = Math.floor(Math.random() * SECRET_REWARDS.length);
    const chosenVal = SECRET_REWARDS[chosenIdx];
    const sliceCenter = chosenIdx * SLICE_DEG + SLICE_DEG / 2;
    const targetMod = (360 - (sliceCenter % 360)) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const deltaMod = (targetMod - currentMod + 360) % 360;
    const extraSpins = 5 * 360;

    setIsSpinning(true);
    setRotation((prev) => prev + extraSpins + deltaMod);

    window.setTimeout(() => {
      setIsSpinning(false);
      setWonTeams(chosenVal);
      try {
        const record = JSON.stringify({ teams: chosenVal, spunAt: new Date().toISOString() });
        localStorage.setItem(spinStorageKey, record);
        localStorage.setItem(`${SPIN_STORAGE_KEY_PREFIX}_guest`, record);
      } catch {
        // ignore storage errors
      }
    }, 3900);
  };

  return (
    <section
      id="subscriptions-section"
      className="py-10 sm:py-20 bg-gradient-to-b from-[#FFF4E8] via-[#FFFAF5] to-white border-t border-orange-200/50 w-full max-w-[100vw] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-[11px] sm:text-xs font-bold uppercase tracking-wider">
            <Sparkles size={13} />
            <span>Transparent Wallet &amp; Hosting</span>
          </div>

          <h2 className="text-2xl sm:text-5xl font-black text-[#111827] tracking-tight">
            Start <span className="text-[#FF6B00]">Free</span>.{' '}
            <span className="text-[#9CA3AF] font-bold">Scale as you grow</span>.
          </h2>

          <p className="text-[13px] sm:text-base text-[#6B7280] font-medium max-w-2xl mx-auto">
            Zero upfront fees. Test your luck right on the hosting card to unlock surprise free team registrations—students pay directly via your UPI QR &amp; Share QR.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 max-w-5xl mx-auto items-stretch">
            {/* Free Starter Tier + Pay-As-You-Scale */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-[#FF6B00] p-5 sm:p-8 flex flex-col justify-between shadow-snow-lg relative transition-all">
              <div className="absolute -top-3 right-6 bg-[#FF6B00] text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-orange-glow">
                Default Hosting Plan
              </div>

              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                      Starter + Wallet Scale
                    </span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5]">
                      {wonTeams ? `${wonTeams} Free Teams Won` : 'Mystery Free Bonus'}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-4xl sm:text-5xl font-black text-[#111827] tracking-tight">
                      ₹0
                    </span>
                    <span className="text-xs font-semibold text-[#6B7280]">
                      upfront · {wonTeams ? `${wonTeams} free teams unlocked` : 'surprise free teams included'}
                    </span>
                  </div>

                  <p className="text-xs text-[#6B7280] mt-2 font-medium leading-relaxed">
                    Launch for free! Once your event crosses your free bonus teams, registrations keep running and extra paid teams use your Organiser Wallet:
                  </p>
                </div>

                {/* Single Button on Price Card to Test Luck (Opens Hidden Spinner, Locked After 1 Spin) */}
                {isSpinLocked ? (
                  <div className="w-full py-3 px-4 rounded-2xl border bg-emerald-50 border-emerald-300 text-emerald-900 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 select-none">
                    <Lock size={15} className="text-emerald-700 flex-shrink-0" />
                    <span>Reward Locked: {wonTeams} Free Teams Won!</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSpinModalOpen(true)}
                    className="w-full py-3 px-4 rounded-2xl border bg-gradient-to-r from-[#FFF7ED] to-amber-50 border-[#FF6B00]/50 text-[#FF6B00] hover:border-[#FF6B00] hover:shadow-xs text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Gift size={16} />
                    <span>Test Your Luck — Unlock Free Teams</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#FFF7ED] border border-[#FFEDD5]">
                  <div>
                    <div className="text-[11px] font-bold text-[#6B7280] uppercase">Fee &lt; ₹1,500</div>
                    <div className="text-xl font-black text-[#FF6B00] mt-0.5">5%</div>
                    <div className="text-[11px] text-[#4B5563]">per extra paid team</div>
                  </div>
                  <div className="border-l border-orange-200 pl-3">
                    <div className="text-[11px] font-bold text-[#6B7280] uppercase">Fee ₹1,500+</div>
                    <div className="text-xl font-black text-[#111827] mt-0.5">2.5%</div>
                    <div className="text-[11px] text-[#4B5563]">lower rate for big events</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan?.('faculty-wallet')}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-xs sm:text-sm font-extrabold transition-all shadow-orange-glow flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <Wallet size={15} />
                  <span>Start Hosting Free</span>
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </button>

                <div className="space-y-3 pt-4 border-t border-[#F3F4F6] text-xs">
                  {[
                    'Test your luck to unlock bonus free team registrations',
                    'Direct organizer UPI QR + Share QR + screenshot proof verification',
                    'Top up Organiser Wallet anytime with 1-click roster unlocks',
                    '24/7 AI Event Assistant synced with live room & schedule updates',
                  ].map((feat) => (
                    <div key={feat} className="flex items-start gap-2.5 text-[#111827] font-medium">
                      <div className="w-4 h-4 rounded-full bg-[#FFF7ED] text-[#FF6B00] flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check size={11} strokeWidth={3} />
                      </div>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-[#F3F4F6] text-[11px] text-[#6B7280] text-center">
                Registrations never stop—unlock extra team details anytime from Wallet
              </div>
            </div>

            {/* Institutional / Custom Campus Plan */}
            <div className="bg-gradient-to-b from-white to-[#FFF7ED]/40 rounded-2xl sm:rounded-3xl border border-[#E5E7EB] p-5 sm:p-8 flex flex-col justify-between shadow-snow hover:shadow-snow-md transition-all">
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280] flex items-center gap-1.5">
                      <Building2 size={14} className="text-[#FF6B00]" />
                      <span>Department &amp; College Plan</span>
                    </span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#10B981] border border-[#A7F3D0]">
                      Custom Grants
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl sm:text-4xl font-black text-[#111827] tracking-tight">
                      Campus-Wide Access
                    </span>
                  </div>

                  <p className="text-xs text-[#6B7280] mt-2 font-medium leading-relaxed">
                    Ideal for annual college events, partnered departments, or multi-event hackathon series across campus.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => (onBookCustomCall ? onBookCustomCall() : onSelectPlan?.('faculty-enterprise'))}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-xs sm:text-sm font-extrabold transition-all shadow-orange-glow flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PhoneCall size={15} />
                  <span>Build Custom Event · Book a Call</span>
                  <ArrowRight size={14} />
                </button>

                <div className="space-y-3 pt-4 border-t border-[#E5E7EB] text-xs">
                  {[
                    'Custom free team allowance per organiser or flagship event',
                    'Unlimited zero-fee unlock option for partnered colleges',
                    'PPT Review & Team-Leader-only Shortlist Email alerts',
                    'Coordinator bill claims with settled payout tracking & exports',
                    'Two-phase registration fees for multi-round hackathons',
                    'Searchable team list with expandable view & QR Gate/Meal Scanner',
                  ].map((feat) => (
                    <div key={feat} className="flex items-start gap-2.5 text-[#374151] font-semibold">
                      <div className="w-4 h-4 rounded-full bg-[#111827] text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check size={11} strokeWidth={3} />
                      </div>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 mt-5 border-t border-[#E5E7EB] text-[11px] text-[#6B7280] text-center">
                Hosting multi-round college events? Request custom college access anytime
              </div>
            </div>
        </div>
      </div>

      {/* Hidden Mystery Spin Wheel Modal (Range stays hidden) */}
      {spinModalOpen && (
        <div
          className="fixed inset-0 z-[150] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => !isSpinning && setSpinModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-3xl rounded-b-none sm:rounded-3xl bg-white border border-orange-200 shadow-2xl p-5 sm:p-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-8 space-y-4 sm:space-y-5 text-center animate-view-fade relative max-h-[92dvh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => setSpinModalOpen(false)}
              className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              aria-label="Close spin modal"
            >
              <X size={18} />
            </button>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs font-extrabold uppercase tracking-wider">
                <Gift size={13} />
                <span>Test Your Luck</span>
              </div>
              <h3 className="text-lg sm:text-2xl font-black text-[#111827]">
                Unlock Surprise Free Teams
              </h3>
              <p className="text-xs text-[#6B7280]">
                Spin the mystery wheel to reveal how many free team registrations you win!
              </p>
            </div>

            <div className="flex justify-center py-1">
              <div className="relative w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center">
                <div
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[#111827] drop-shadow-md"
                  aria-hidden="true"
                />

                <div className="w-full h-full rounded-full p-2 bg-gradient-to-br from-[#FF6B00] to-[#F59E0B] shadow-orange-glow">
                  <div className="w-full h-full rounded-full overflow-hidden bg-white relative">
                    <svg
                      viewBox="0 0 240 240"
                      className="w-full h-full"
                      style={{
                        transform: `rotate(${rotation}deg)`,
                        transition: isSpinning
                          ? 'transform 3.9s cubic-bezier(0.12, 0.86, 0.2, 1)'
                          : 'none',
                      }}
                    >
                      {WHEEL_SLICES.map((symbol, idx) => {
                        const start = idx * SLICE_DEG;
                        const end = start + SLICE_DEG;
                        const mid = start + SLICE_DEG / 2;
                        const isAccent = idx % 2 === 0;
                        const fill = isAccent ? '#FF6B00' : '#FFF7ED';
                        const textFill = isAccent ? '#FFFFFF' : '#111827';
                        const rad = ((mid - 90) * Math.PI) / 180;
                        const tx = 120 + 84 * Math.cos(rad);
                        const ty = 120 + 84 * Math.sin(rad);

                        return (
                          <g key={idx}>
                            <path
                              d={describeSlice(120, 120, 120, start, end)}
                              fill={fill}
                              stroke="#FFFFFF"
                              strokeWidth="1.5"
                            />
                            <text
                              x={tx}
                              y={ty}
                              fill={textFill}
                              fontSize="14"
                              fontWeight="800"
                              textAnchor="middle"
                              dominantBaseline="central"
                              transform={`rotate(${mid}, ${tx}, ${ty})`}
                            >
                              {symbol}
                            </text>
                          </g>
                        );
                      })}
                    </svg>

                    <button
                      type="button"
                      onClick={handleSpinWheel}
                      disabled={isSpinning || isSpinLocked}
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-[#111827] hover:bg-black text-white border-4 border-white shadow-lg flex flex-col items-center justify-center text-[11px] font-black tracking-wide uppercase cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed transition-transform active:scale-95"
                    >
                      {isSpinLocked ? (
                        <>
                          <Lock size={14} className="mb-0.5 text-emerald-400" />
                          <span>LOCKED</span>
                        </>
                      ) : (
                        <>
                          <RotateCw
                            size={14}
                            className={isSpinning ? 'animate-spin mb-0.5' : 'mb-0.5 text-[#FF8A33]'}
                          />
                          <span>{isSpinning ? '...' : 'SPIN'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {isSpinLocked && !isSpinning ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
                <div>
                  <div className="text-base font-black text-emerald-900 flex items-center justify-center gap-1.5">
                    <Lock size={15} className="text-emerald-700" />
                    <span>Congratulations! You won {wonTeams} Free Teams!</span>
                  </div>
                  <div className="text-xs text-emerald-700 mt-0.5">
                    Your first {wonTeams} team registrations on your event cost ₹0. (1 spin per user — locked)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSpinModalOpen(false);
                    onSelectPlan?.('faculty-wallet');
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition-colors"
                >
                  Claim &amp; Host Free →
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSpinWheel}
                disabled={isSpinning || isSpinLocked}
                className="w-full py-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm font-extrabold shadow-orange-glow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 transition-all"
              >
                <RotateCw size={15} className={isSpinning ? 'animate-spin' : ''} />
                <span>{isSpinning ? 'Revealing Your Luck...' : 'Spin Mystery Wheel'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
