import React, { useState } from 'react';
import {
  Check,
  Sparkles,
  ShieldCheck,
  Building2,
  ArrowRight,
  GraduationCap,
  Shield,
  Wallet
} from 'lucide-react';

export default function SubscriptionPlansSection({ onSelectPlan }) {
  const [previewRole, setPreviewRole] = useState('faculty');

  return (
    <section
      id="subscriptions-section"
      className="py-14 sm:py-20 bg-gradient-to-b from-[#FFF4E8] via-[#FFFAF5] to-white border-t border-orange-200/50 w-full max-w-[100vw] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs font-bold uppercase tracking-wider">
            <Sparkles size={13} />
            <span>Transparent Wallet &amp; Hosting Model</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-black text-[#111827] tracking-tight">
            First <span className="text-[#FF6B00]">15 teams free</span>{' '}
            <span className="text-[#9CA3AF] font-bold">per event</span>.
          </h2>

          <p className="text-sm sm:text-base text-[#6B7280] font-medium max-w-2xl mx-auto">
            Zero upfront subscription. Start hosting for free, keep registrations open continuously, and pay a tiny commission via your Faculty Wallet only when your paid event scales beyond 15 teams.
          </p>

          <div className="inline-flex items-center bg-[#F8F9FA] p-1 rounded-xl border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setPreviewRole('faculty')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                previewRole === 'faculty'
                  ? 'bg-white text-[#FF6B00] shadow-snow border border-[#E5E7EB]'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <Shield size={13} />
              <span>Faculty &amp; Organizers</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewRole('student')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                previewRole === 'student'
                  ? 'bg-white text-[#FF6B00] shadow-snow border border-[#E5E7EB]'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              <GraduationCap size={13} />
              <span>Students &amp; Participants</span>
            </button>
          </div>
        </div>

        {previewRole === 'student' ? (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-3xl border-2 border-orange-200 p-8 sm:p-10 flex flex-col justify-between shadow-snow-lg space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                    Student &amp; Coordinator Pass
                  </span>
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#ECFDF5] text-[#10B981] border border-[#A7F3D0]">
                    Free Forever
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-black text-[#111827] tracking-tight">
                    ₹0
                  </span>
                  <span className="text-xs font-semibold text-[#6B7280]">for all students</span>
                </div>

                <p className="text-xs sm:text-sm text-[#6B7280] font-medium">
                  No platform fee for students—pay only the official event registration fee (via Razorpay or Scan &amp; Pay UPI QR) when joining paid competitions.
                </p>

                <button
                  type="button"
                  onClick={() => onSelectPlan?.('student-free')}
                  className="w-full py-3.5 px-5 rounded-2xl bg-[#111827] hover:bg-black text-white text-xs sm:text-sm font-bold transition-all shadow-snow flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <span>Join Events Free</span>
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-5 border-t border-[#E5E7EB] text-xs">
                {[
                  'One-time College ID Card verification',
                  'Pay via Razorpay or organizer UPI QR',
                  '24/7 AI Event Assistant with live notices',
                  'Instant Gate Entry & Food Slot QR Passes',
                  'Google Drive PPT submission tracking',
                  'Coordinator Expense Desk & claim tracking',
                ].map((feat) => (
                  <div key={feat} className="flex items-start gap-2.5 text-[#374151] font-medium">
                    <div className="w-4 h-4 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check size={11} strokeWidth={3} />
                    </div>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto items-stretch">
            {/* Free Starter Tier + Pay-As-You-Scale */}
            <div className="bg-white rounded-3xl border-2 border-[#FF6B00] p-8 flex flex-col justify-between shadow-snow-lg relative transition-all">
              <div className="absolute -top-3 right-6 bg-[#FF6B00] text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-orange-glow">
                Default Hosting Plan
              </div>

              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                      Starter + Wallet Scale
                    </span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5]">
                      First 15 Teams Free
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-4xl sm:text-5xl font-black text-[#111827] tracking-tight">
                      ₹0
                    </span>
                    <span className="text-xs font-semibold text-[#6B7280]">upfront · pay only past 15 teams</span>
                  </div>

                  <p className="text-xs text-[#6B7280] mt-2 font-medium leading-relaxed">
                    After 15 free registrations on an event, new teams keep registering uninterrupted and full member details unlock via your Razorpay-backed Faculty Wallet:
                  </p>
                </div>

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
                    'First 15 team registrations 100% free per event with full rosters',
                    'Accept Razorpay Online Checkout OR Manual UPI QR + screenshot verify',
                    'Instant Wallet Recharge via Razorpay with 1-click roster unlock',
                    'AI Rulebook RAG + Semantic Caching + Live Event Updates',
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
                Registrations never stop past 15 teams — unlock any time from Wallet
              </div>
            </div>

            {/* Institutional / Admin Free Grant Card */}
            <div className="bg-gradient-to-b from-white to-[#FFF7ED]/40 rounded-3xl border border-[#E5E7EB] p-8 flex flex-col justify-between shadow-snow hover:shadow-snow-md transition-all">
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280] flex items-center gap-1.5">
                      <Building2 size={14} className="text-[#FF6B00]" />
                      <span>Department &amp; Admin License</span>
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
                    Managed directly from the Admin Live Ops Console for flagship fests, partnered departments, or custom college deployments.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPlan?.('faculty-enterprise')}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#111827] hover:bg-black text-white text-xs sm:text-sm font-bold transition-all shadow-snow flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <ShieldCheck size={15} />
                  <span>Open Faculty Portal</span>
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </button>

                <div className="space-y-3 pt-4 border-t border-[#E5E7EB] text-xs">
                  {[
                    'Admin-configurable global free team threshold & commission rates',
                    '1-click Free Unlimited Subscription grant per faculty or event',
                    'PPT Review & Team-Leader-only Shortlist Confirmation Emails',
                    'Coordinator Expense Claims with UTR settlement & CSV exports',
                    'Live RAG Cache & Telemetry monitoring in Admin Ops',
                    'Team details toggle, search, pagination & QR Gate/Meal Scanner',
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
                Need unlimited zero-fee hosting for your fest? Admin can enable it instantly
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
