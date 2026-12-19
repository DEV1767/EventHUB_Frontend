import React, { useEffect, useMemo, useState } from 'react';
import { X, Send, CheckCircle2 } from 'lucide-react';
import { submitPublicInquiryApi } from '../../api/public';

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

export default function MaintenancePage({ message = '', maintenanceUntil = null }) {
  const targetMs = useMemo(() => {
    if (!maintenanceUntil) return null;
    if (typeof maintenanceUntil === 'number') return maintenanceUntil;
    const parsed = Date.parse(String(maintenanceUntil));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [maintenanceUntil]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [contactOpen, setContactOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState('');

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetMs]);

  const remaining = getRemainingParts(targetMs, nowMs);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      setSendError('Please fill in your name, email, and message.');
      return;
    }
    setSending(true);
    setSendError('');
    try {
      await submitPublicInquiryApi({
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        subject: 'Maintenance Inquiry',
        message: contactForm.message.trim(),
      });
      setSent(true);
      setContactForm({ name: '', email: '', message: '' });
    } catch (err) {
      setSendError(err?.message || 'Unable to send message right now. Please try again shortly.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8 lg:p-12"
      style={{ backgroundColor: '#F5A300', fontFamily: "'Plus Jakarta Sans', 'Inter', sans-serif" }}
    >
      <div className="relative w-full max-w-[1060px] bg-white rounded-[26px] shadow-[0_24px_64px_rgba(120,66,0,0.22)] border-[5px] border-[#F8BE46]/60 overflow-hidden">
        <div className="px-6 pt-7 pb-8 sm:px-14 sm:pt-12 sm:pb-12">
          {/* Header Row: Brand + Contact Us */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8 sm:mb-10">
            <div className="flex items-center gap-2.5">
              <img
                src="/eventhub-logo.png"
                alt="EventHub"
                className="w-8 h-8 rounded-lg object-contain"
              />
              <span className="text-lg font-extrabold tracking-tight text-[#22304C]">
                EventHub
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setSent(false);
                setSendError('');
                setContactOpen(true);
              }}
              className="px-6 py-2.5 border border-[#94A3B8] text-[#22304C] text-xs font-semibold tracking-[0.12em] uppercase rounded-[2px] hover:bg-[#22304C] hover:text-white hover:border-[#22304C] transition-colors"
            >
              CONTACT US
            </button>
          </div>

          {/* Main Heading + Countdown */}
          <div className="max-w-[540px] relative z-10">
            <h1 className="text-[30px] sm:text-[42px] font-extrabold text-[#22304C] leading-[1.18] tracking-tight">
              This site is under
              <br />
              maintenance
            </h1>

            {message ? (
              <p className="mt-3.5 text-sm sm:text-base text-[#52607A] font-medium leading-relaxed">
                {message}
              </p>
            ) : null}

            {/* Countdown Timer */}
            <div className="mt-8 sm:mt-10 grid grid-cols-4 max-w-[430px]">
              {[
                { label: 'DD', value: padTwo(remaining.days) },
                { label: 'HR', value: padTwo(remaining.hours) },
                { label: 'MIN', value: padTwo(remaining.minutes) },
                { label: 'SEC', value: padTwo(remaining.seconds) },
              ].map((unit, idx) => (
                <div
                  key={unit.label}
                  className={`flex flex-col items-center justify-center py-1 ${
                    idx < 3 ? 'border-r border-[#E2E8F0]' : ''
                  }`}
                >
                  <span className="text-[28px] sm:text-[38px] font-extrabold text-[#22304C] tabular-nums leading-none">
                    {unit.value}
                  </span>
                  <span className="mt-2.5 text-[11px] sm:text-xs font-semibold tracking-[0.12em] text-[#334155]">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>

            {remaining.hasTarget && remaining.isExpired ? (
              <p className="mt-4 text-xs sm:text-sm font-semibold text-[#D97706]">
                Scheduled maintenance is wrapping up — we will be back online shortly.
              </p>
            ) : !remaining.hasTarget ? (
              <p className="mt-4 text-xs sm:text-sm font-medium text-[#64748B]">
                We are upgrading EventHub to serve you better. Please check back soon.
              </p>
            ) : (
              <p className="mt-4 text-xs text-[#64748B] font-medium">
                Expected return: {new Date(targetMs).toLocaleString()}
              </p>
            )}
          </div>

          {/* Bottom-right Illustration */}
          <div className="mt-6 sm:mt-2 flex justify-end pointer-events-none select-none">
            <svg
              viewBox="0 0 640 270"
              className="w-full max-w-[590px] h-auto -mr-6 sm:-mr-14 -mb-8 sm:-mb-12"
              aria-hidden="true"
            >
              {/* Faint background UI blocks */}
              <rect x="275" y="18" width="90" height="72" rx="10" fill="#F4F7FA" />
              <rect x="378" y="18" width="90" height="72" rx="10" fill="#F4F7FA" />
              <rect x="275" y="102" width="90" height="72" rx="10" fill="#F4F7FA" />
              <rect x="378" y="102" width="90" height="72" rx="10" fill="#F4F7FA" />

              {/* Ground shadow */}
              <ellipse cx="320" cy="242" rx="235" ry="18" fill="#EBEEF2" />

              {/* Right-edge stacked colored blocks */}
              <rect x="526" y="0" width="124" height="86" rx="16" fill="#FACC15" />
              <rect x="526" y="90" width="124" height="86" rx="16" fill="#FF6B00" />
              <rect x="526" y="180" width="124" height="90" rx="16" fill="#2589D8" />

              {/* Worker 1 (Left, carrying "Events" capsule) */}
              <g>
                {/* Legs */}
                <path
                  d="M276 176 L266 210 L254 220"
                  stroke="#2563EB"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M292 176 L296 208 L292 232"
                  stroke="#1D4ED8"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                {/* Shoes */}
                <ellipse cx="250" cy="224" rx="8" ry="4.5" fill="#1E293B" />
                <ellipse cx="295" cy="235" rx="9" ry="4.5" fill="#1E293B" />

                {/* Torso */}
                <path d="M270 112 Q288 108 302 122 L298 178 L272 178 Z" fill="#2EB8B0" />

                {/* Tilted "Events" Capsule */}
                <g transform="translate(278 66) rotate(-32)">
                  <rect x="-56" y="-26" width="128" height="52" rx="26" fill="#1E2D4B" />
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

                {/* Head & Hardhat */}
                <circle cx="286" cy="96" r="11" fill="#FDBA74" />
                <path d="M272 95 Q286 78 301 95 Z" fill="#FBBF24" />
                <rect x="270" y="93" width="33" height="4" rx="2" fill="#F59E0B" />

                {/* Raised Arm supporting capsule */}
                <path
                  d="M295 124 L310 114 L304 94"
                  stroke="#38BDF8"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </g>

              {/* Worker 2 (Right, carrying "Login" capsule) */}
              <g>
                {/* Legs */}
                <path
                  d="M424 176 L402 204 L390 198"
                  stroke="#2563EB"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M438 176 L444 210 L438 236"
                  stroke="#1D4ED8"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                {/* Shoes */}
                <ellipse cx="387" cy="200" rx="8" ry="4.5" fill="#1E293B" />
                <ellipse cx="442" cy="238" rx="9" ry="4.5" fill="#1E293B" />

                {/* Torso */}
                <path d="M418 112 Q436 108 450 122 L446 178 L420 178 Z" fill="#2EB8B0" />

                {/* Tilted "Login" Capsule */}
                <g transform="translate(426 66) rotate(-32)">
                  <rect x="-56" y="-26" width="128" height="52" rx="26" fill="#1E2D4B" />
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

                {/* Head & Hardhat */}
                <circle cx="434" cy="96" r="11" fill="#FDBA74" />
                <path d="M420 95 Q434 78 449 95 Z" fill="#FBBF24" />
                <rect x="418" y="93" width="33" height="4" rx="2" fill="#F59E0B" />

                {/* Raised Arm supporting capsule */}
                <path
                  d="M443 124 L458 114 L452 94"
                  stroke="#38BDF8"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </g>

              {/* Construction Barrier Posts */}
              <g fill="#4B5563">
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
                stroke="#E2E8F0"
                strokeWidth="1"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Contact Us Modal */}
      {contactOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 relative">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              aria-label="Close contact dialog"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-bold text-[#22304C]">Contact EventHub</h2>
            <p className="mt-1 text-sm text-slate-500">
              Need urgent assistance while we perform maintenance? Send us a quick note.
            </p>

            {sent ? (
              <div className="mt-6 py-6 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <p className="mt-3 font-semibold text-[#22304C]">Message received</p>
                <p className="mt-1 text-sm text-slate-500">
                  Our team has received your inquiry and will get back to you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  className="mt-5 px-5 py-2 rounded-lg bg-[#22304C] text-white text-sm font-semibold"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                {sendError ? (
                  <div className="p-3 rounded-lg bg-red-50 text-red-700 text-xs font-medium">
                    {sendError}
                  </div>
                ) : null}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5A300]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@college.edu"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5A300]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Message
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={contactForm.message}
                    onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder="How can we help?"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#F5A300]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={sending}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#22304C] text-white text-sm font-semibold hover:bg-[#19243A] disabled:opacity-60 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  {sending ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
