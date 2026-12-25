import React from 'react';
import {
  Check,
  Sparkles,
  Building2,
  ArrowRight,
  Wallet,
  PhoneCall,
} from 'lucide-react';

export default function SubscriptionPlansSection({ onSelectPlan, onBookCustomCall }) {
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
            Zero upfront fees. Pay only a small platform percentage on paid registrations—students pay directly via your UPI QR &amp; Share QR.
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
                    upfront · pay only on paid teams
                  </span>
                </div>

                <p className="text-xs text-[#6B7280] mt-2 font-medium leading-relaxed">
                  Launch for free! Paid team registrations use simple tiered rates deducted from your Organiser Wallet:
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#FFF7ED] border border-[#FFEDD5]">
                <div>
                  <div className="text-[11px] font-bold text-[#6B7280] uppercase">Fee &lt; ₹1,500</div>
                  <div className="text-xl font-black text-[#FF6B00] mt-0.5">4%</div>
                  <div className="text-[11px] text-[#4B5563]">per paid team</div>
                </div>
                <div className="border-l border-orange-200 pl-3">
                  <div className="text-[11px] font-bold text-[#6B7280] uppercase">Fee ₹1,500+</div>
                  <div className="text-xl font-black text-[#111827] mt-0.5">2%</div>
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
                  '₹0 upfront cost — pay only when teams register for paid events',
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
              Registrations never stop—unlock team details anytime from Wallet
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
                  'Custom wallet rates per organiser or flagship event',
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
    </section>
  );
}
