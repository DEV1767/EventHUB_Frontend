import React, { useState, useMemo } from 'react';
import {
  Check,
  Sparkles,
  Building2,
  ArrowRight,
  Wallet,
  PhoneCall,
  Calculator,
  ChevronDown,
  ShieldCheck,
  QrCode,
  Rocket,
  LockOpen,
} from 'lucide-react';

const LOW_FEE_RATE = 4;
const HIGH_FEE_RATE = 2;
const TIER_THRESHOLD = 1500;

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Rocket,
    title: 'Launch at ₹0',
    desc: 'Create and publish your event with zero upfront charge or monthly subscription.',
  },
  {
    step: '02',
    icon: QrCode,
    title: 'Direct Fee Collection',
    desc: 'Students pay straight to your UPI QR. EventHub never holds your registration money.',
  },
  {
    step: '03',
    icon: Wallet,
    title: 'Simple Wallet Fee',
    desc: '4% (< ₹1,500) or 2% (₹1,500+) deducts from your Organiser Wallet only on paid teams.',
  },
  {
    step: '04',
    icon: LockOpen,
    title: 'Never Blocks Signups',
    desc: 'If wallet runs low, teams keep registering safely. Top up ₹50–₹1,00,000 anytime to unlock details.',
  },
];

const PRICING_FAQS = [
  {
    q: 'Are free events really ₹0?',
    a: 'Yes. If your event registration fee is ₹0, EventHub charges ₹0 commission—no hidden charges or forced subscriptions.',
  },
  {
    q: 'Does EventHub hold student registration money?',
    a: 'No. With Manual UPI QR mode, students transfer fees directly into your own bank/UPI account. You simply verify the 12-digit UTR and screenshot.',
  },
  {
    q: 'Are there any payment gateway charges?',
    a: 'Manual UPI QR has ₹0 gateway fee. If you enable Razorpay Checkout, Razorpay charges its standard gateway fee (~2% + GST) separately.',
  },
  {
    q: 'What happens if my Organiser Wallet hits ₹0 mid-event?',
    a: 'Your event stays live and new students can keep registering without interruption. Simply recharge your wallet anytime to unlock locked team details.',
  },
  {
    q: 'Can our department or college get one fixed bill?',
    a: 'Yes. Book a quick call under the Department & College Plan for flat per-fest or annual campus pricing with no per-team percentage math.',
  },
];

const formatInr = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export default function SubscriptionPlansSection({ onSelectPlan, onBookCustomCall, standalone = false }) {
  const [teamFee, setTeamFee] = useState(500);
  const [teamCount, setTeamCount] = useState(50);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const calc = useMemo(() => {
    const safeFee = Math.max(0, Number(teamFee) || 0);
    const safeTeams = Math.max(1, Number(teamCount) || 1);
    const rate = safeFee <= 0 ? 0 : safeFee >= TIER_THRESHOLD ? HIGH_FEE_RATE : LOW_FEE_RATE;
    const gross = safeFee * safeTeams;
    const feePerTeam = Math.round(((safeFee * rate) / 100) * 100) / 100;
    const platformFee = Math.round(feePerTeam * safeTeams);
    const organiserKeeps = Math.max(0, gross - platformFee);
    const keepPct = gross > 0 ? Math.round((organiserKeeps / gross) * 100) : 100;
    return { safeFee, safeTeams, rate, gross, feePerTeam, platformFee, organiserKeeps, keepPct };
  }, [teamFee, teamCount]);

  return (
    <section
      id="subscriptions-section"
      className={`${standalone
          ? 'pt-8 sm:pt-14 pb-12 sm:pb-20'
          : 'py-12 sm:py-20 border-t border-orange-200/50'
        } bg-gradient-to-b from-[#FFF4E8] via-[#FFFAF5] to-white w-full max-w-[100vw] overflow-hidden`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
        {/* 1. Hero Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-[11px] sm:text-xs font-bold uppercase tracking-wider">
            <Sparkles size={13} />
            <span>Transparent Wallet &amp; Hosting</span>
          </div>

          {standalone ? (
            <h1 className="text-3xl sm:text-5xl font-black text-[#111827] tracking-tight">
              Start <span className="text-[#FF6B00]">Free</span>.{' '}
              <span className="text-[#9CA3AF] font-bold">Pay only when you earn</span>.
            </h1>
          ) : (
            <h2 className="text-2xl sm:text-5xl font-black text-[#111827] tracking-tight">
              Start <span className="text-[#FF6B00]">Free</span>.{' '}
              <span className="text-[#9CA3AF] font-bold">Pay only when you earn</span>.
            </h2>
          )}

          <p className="text-[13px] sm:text-base text-[#6B7280] font-medium max-w-2xl mx-auto">
            ₹0 upfront. No monthly subscription. Simple tiered wallet fees only when paid teams register—students pay directly to your UPI QR.
          </p>
        </div>

        {/* 2. Two Core Plan Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 max-w-5xl mx-auto items-stretch">
          {/* Pay-As-You-Go Card */}
          <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-[#FF6B00] p-5 sm:p-8 flex flex-col justify-between shadow-snow-lg relative transition-all">
            <div className="absolute -top-3 right-4 sm:right-6 bg-[#FF6B00] text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-orange-glow">
              Default Hosting Plan
            </div>

            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                    Pay-As-You-Go
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5]">
                    No Fixed Fees
                  </span>
                </div>

                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-4xl sm:text-5xl font-black text-[#111827] tracking-tight">
                    ₹0
                  </span>
                  <span className="text-xs font-semibold text-[#6B7280]">
                    upfront · free events ₹0 forever
                  </span>
                </div>

                <p className="text-xs text-[#6B7280] mt-2 font-medium leading-relaxed">
                  Launch immediately with zero commitment. Paid team registrations use simple tiered rates deducted from your Organiser Wallet:
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 p-3 sm:p-3.5 rounded-2xl bg-[#FFF7ED] border border-[#FFEDD5]">
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] uppercase">Fee &lt; ₹1,500</div>
                  <div className="text-2xl font-black text-[#FF6B00] mt-0.5">4%</div>
                  <div className="text-[10.5px] sm:text-[11px] text-[#4B5563]">per paid team</div>
                </div>
                <div className="border-l border-orange-200 pl-2.5 sm:pl-3 min-w-0">
                  <div className="text-[10px] sm:text-[11px] font-bold text-[#6B7280] uppercase">Fee ₹1,500+</div>
                  <div className="text-2xl font-black text-[#111827] mt-0.5">2%</div>
                  <div className="text-[10.5px] sm:text-[11px] text-[#4B5563] leading-snug">lower rate for big events</div>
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
                  'Direct UPI QR / Razorpay + duplicate 12-digit UTR protection',
                  'HMAC-signed QR Hall Passes & event-day meal scanner',
                  'Coordinator & Mentor desk with Bill Correctness OCR',
                  '24/7 AI Event Assistant synced with live event PDFs',
                  'PPT review, shortlist emails & Excel/PDF roster exports',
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
              Registrations never stop—unlock team details anytime from Wallet
            </div>
          </div>

          {/* Department / College Custom Plan */}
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
                  <span className="text-2xl sm:text-4xl font-black text-[#111827] tracking-tight leading-tight">
                    Campus-Wide Access
                  </span>
                </div>

                <p className="text-xs text-[#6B7280] mt-2 font-medium leading-relaxed">
                  Built for annual college fests, partnered departments, or multi-event hackathon series across campus.
                </p>
              </div>

              <button
                type="button"
                onClick={() => (onBookCustomCall ? onBookCustomCall() : onSelectPlan?.('faculty-enterprise'))}
                className="w-full py-3.5 px-4 rounded-xl bg-[#111827] hover:bg-black text-white text-xs sm:text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <PhoneCall size={15} />
                <span>Build Custom Event · Book a Call</span>
                <ArrowRight size={14} />
              </button>

              <div className="space-y-3 pt-4 border-t border-[#E5E7EB] text-xs">
                {[
                  'Flat per-fest or annual campus billing (no variable % math)',
                  'Unlimited zero-fee unlock option for partnered colleges',
                  'Custom wallet rates per organiser or flagship event',
                  'PPT Review & Team-Leader-only Shortlist Email alerts',
                  'Two-phase registration fees for multi-round hackathons',
                  'Priority setup, onboarding & event-day desk support',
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

        {/* 3. Live Interactive Fee Calculator */}
        <div className="max-w-5xl mx-auto bg-white rounded-2xl sm:rounded-3xl border border-orange-200/80 shadow-snow-md p-5 sm:p-8 space-y-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FF6B00]">
              <Calculator size={14} />
              <span>Live Fee Calculator</span>
            </div>
            <h3 className="text-lg sm:text-2xl font-black text-[#111827] mt-1">
              See exactly what you keep
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            {/* Inputs */}
            <div className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="calc-fee" className="block text-xs sm:text-sm font-bold text-[#111827]">
                  Registration Fee per Team (₹)
                </label>
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <div className="flex-1 min-w-0 space-y-1.5 pt-2">
                    <input
                      type="range"
                      min={0}
                      max={3000}
                      step={50}
                      value={Math.min(3000, teamFee)}
                      onChange={(e) => setTeamFee(Number(e.target.value))}
                      className="w-full accent-[#FF6B00] cursor-pointer block"
                    />
                    <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-medium text-[#6B7280] whitespace-nowrap">
                      <span>
                        ₹0<span className="hidden sm:inline"> (Free)</span>
                      </span>
                      <span>
                        <span className="sm:hidden">₹1.5k (2%)</span>
                        <span className="hidden sm:inline">₹1,500 (drops to 2%)</span>
                      </span>
                      <span>₹3,000+</span>
                    </div>
                  </div>
                  <input
                    id="calc-fee"
                    type="number"
                    min={0}
                    max={10000}
                    value={teamFee}
                    onChange={(e) => setTeamFee(Math.max(0, Math.min(10000, Number(e.target.value) || 0)))}
                    className="w-20 sm:w-28 flex-shrink-0 px-2.5 sm:px-3 py-1.5 rounded-lg border border-orange-200 bg-[#FFF7ED]/60 text-right text-sm font-extrabold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="calc-teams" className="block text-xs sm:text-sm font-bold text-[#111827]">
                  Number of Registered Teams
                </label>
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <div className="flex-1 min-w-0 space-y-1.5 pt-2">
                    <input
                      type="range"
                      min={10}
                      max={500}
                      step={5}
                      value={Math.min(500, Math.max(10, teamCount))}
                      onChange={(e) => setTeamCount(Number(e.target.value))}
                      className="w-full accent-[#FF6B00] cursor-pointer block"
                    />
                    <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-medium text-[#6B7280] whitespace-nowrap">
                      <span>
                        10<span className="hidden sm:inline"> teams</span>
                      </span>
                      <span>
                        250<span className="hidden sm:inline"> teams</span>
                      </span>
                      <span>
                        500+<span className="hidden sm:inline"> teams</span>
                      </span>
                    </div>
                  </div>
                  <input
                    id="calc-teams"
                    type="number"
                    min={1}
                    max={1000}
                    value={teamCount}
                    onChange={(e) => setTeamCount(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))}
                    className="w-20 sm:w-28 flex-shrink-0 px-2.5 sm:px-3 py-1.5 rounded-lg border border-orange-200 bg-[#FFF7ED]/60 text-right text-sm font-extrabold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Live Breakdown */}
            <div className="rounded-2xl bg-[#111114] border border-[#27272A] text-white p-4 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-[#27272A]">
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Payout Breakdown
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#FF6B00]/15 border border-[#FF6B00]/40 text-[10.5px] sm:text-[11px] font-bold text-[#FF8A33] whitespace-nowrap">
                  Active rate: {calc.rate}% {calc.safeFee === 0 ? '(Free event)' : calc.safeFee >= TIER_THRESHOLD ? '(₹1,500+ tier)' : '(< ₹1,500 tier)'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 text-center">
                <div className="rounded-xl bg-[#18181B] border border-[#27272A] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 whitespace-nowrap">
                    Collected
                  </div>
                  <div className="text-base sm:text-lg font-black text-white mt-1 whitespace-nowrap tabular-nums">
                    {formatInr(calc.gross)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/40 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#FF8A33] whitespace-nowrap">
                    EventHub ({calc.rate}%)
                  </div>
                  <div className="text-base sm:text-lg font-black text-[#FF8A33] mt-1 whitespace-nowrap tabular-nums">
                    {formatInr(calc.platformFee)}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 order-first sm:order-last rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 whitespace-nowrap">
                    You Keep
                  </div>
                  <div className="text-2xl sm:text-lg font-black text-emerald-400 mt-1 whitespace-nowrap tabular-nums">
                    {formatInr(calc.organiserKeeps)}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-emerald-400">Organiser share: {calc.keepPct}%</span>
                  <span className="text-zinc-300">
                    {calc.feePerTeam > 0 ? `₹${calc.feePerTeam}/team` : '₹0/team'}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[#FF6B00] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${calc.keepPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-zinc-400 pt-1">
                <ShieldCheck size={14} className="text-emerald-400 flex-shrink-0" />
                <span>Manual UPI QR has ₹0 gateway fee. Razorpay Checkout adds standard ~2% + GST separately.</span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. How Payments & Wallet Work */}
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="text-center space-y-1">
            <h3 className="text-xl sm:text-3xl font-black text-[#111827]">
              How Payments &amp; Wallet Work
            </h3>
            <p className="text-xs sm:text-sm text-[#6B7280] font-medium">
              Four simple steps from publishing your event to collecting fees directly
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white rounded-2xl border border-orange-200/70 p-4 sm:p-5 space-y-2.5 sm:space-y-3 shadow-snow hover:border-[#FF6B00]/50 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] flex items-center justify-center flex-shrink-0">
                      <Icon size={17} />
                    </div>
                    <span className="text-xs font-mono font-black text-[#FF6B00] bg-[#FFF7ED] px-2.5 py-0.5 rounded-full border border-[#FFEDD5]">
                      Step {item.step}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-extrabold text-[#111827]">{item.title}</h4>
                    <p className="text-xs text-[#6B7280] leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Compact Pricing FAQ */}
        <div className="max-w-3xl mx-auto space-y-4">
          <h3 className="text-xl sm:text-2xl font-black text-[#111827] text-center">
            Pricing FAQ
          </h3>
          <div className="space-y-2.5">
            {PRICING_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.q}
                  className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden shadow-snow"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-bold text-[#111827] hover:bg-[#FFF7ED] transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={16}
                      className={`text-[#FF6B00] flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 text-xs sm:text-[13px] text-[#4B5563] leading-relaxed border-t border-[#F3F4F6] pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
