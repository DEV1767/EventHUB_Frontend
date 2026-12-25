import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import GlobalNavBar from './GlobalNavBar';
import SubscriptionPlansSection from './SubscriptionPlansSection';
import BookCallModal from './BookCallModal';
import GlobalWatermarkFooter from './GlobalWatermarkFooter';

export default function PricingPage({
  user,
  onBackHome,
  onNavigateHost,
  onOpenAuth,
  onOpenHostAuth = null,
  onOpenDashboard,
  onOpenInfoPage,
  onLogout,
}) {
  const [bookCallModalOpen, setBookCallModalOpen] = useState(false);

  const isStudentLoggedIn = Boolean(user && !['organiser', 'faculty', 'admin'].includes(user.role));

  const handleStartHosting = (mode = 'signup') => {
    if (user) {
      onOpenDashboard?.();
    } else if (onOpenHostAuth) {
      onOpenHostAuth(mode);
    } else {
      onOpenAuth?.(mode);
    }
  };

  const handleNav = (sectionId) => {
    if (sectionId === 'pricing') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (sectionId === 'host') {
      onNavigateHost?.('top');
      return;
    }
    onBackHome?.(sectionId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF3E6] via-[#FFFAF5] to-[#FFF5EB] text-[#111827] flex flex-col font-sans selection:bg-[#FFF7ED] selection:text-[#FF6B00] w-full max-w-[100vw] overflow-x-clip">
      <GlobalNavBar
        user={user}
        activeLink="pricing"
        onOpenAuth={onOpenAuth}
        onNavigateSection={handleNav}
        onOpenDashboard={onOpenDashboard}
        onLogout={onLogout}
      />

      <main className="flex-1">
        <SubscriptionPlansSection
          standalone
          onSelectPlan={() => handleStartHosting('signup')}
          onBookCustomCall={() => setBookCallModalOpen(true)}
        />

        {/* Bottom CTA */}
        <section className="py-10 sm:py-16 bg-gradient-to-b from-white via-[#FFF8F0] to-[#FFF3E6] border-t border-orange-200/50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0D1017] via-[#131924] to-[#0D1017] text-white p-5 sm:p-12 shadow-snow-xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
              <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FF6B00]/18 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

              <div className="relative z-10 space-y-3.5 sm:space-y-4 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-[#FF8A33]">
                  <Sparkles size={13} />
                  <span>Zero Upfront Commitment</span>
                </div>

                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-[1.15] text-white">
                  Ready to host with{' '}
                  <span className="text-[#FF8A33]">complete transparency?</span>
                </h2>

                <p className="text-[13px] sm:text-base text-slate-300 leading-relaxed">
                  Create your organiser account in minutes, publish free or paid events with direct UPI QR collections, and pay only when paid teams register.
                </p>

                <div className="flex flex-wrap gap-2 sm:gap-2.5 pt-1 text-[11px] sm:text-sm text-slate-100 font-medium">
                  {[
                    'Free events ₹0 forever',
                    '4% (< ₹1,500) · 2% (₹1,500+)',
                    'No monthly subscription',
                  ].map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-white/5 border border-white/10"
                    >
                      <CheckCircle2 size={13} className="text-[#FF8A33] flex-shrink-0 sm:w-[14px] sm:h-[14px]" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="relative z-10 flex flex-col sm:flex-row lg:flex-col gap-2.5 sm:gap-3 flex-shrink-0 lg:min-w-[230px]">
                {!isStudentLoggedIn && (
                  <button
                    type="button"
                    onClick={() => handleStartHosting('signup')}
                    className="w-full sm:w-auto lg:w-full px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#F97316] hover:from-[#E65100] hover:to-[#FF6B00] text-white text-sm sm:text-base font-bold shadow-orange-glow transition-all flex items-center justify-center gap-2 group cursor-pointer"
                  >
                    <span>{user ? 'Go to Dashboard' : 'Start Hosting Free'}</span>
                    <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                  </button>
                )}

                <div className={`${!isStudentLoggedIn ? 'grid grid-cols-2' : 'flex'} sm:flex lg:flex-col gap-2.5 sm:gap-3`}>
                  {!isStudentLoggedIn && (
                    <button
                      type="button"
                      onClick={() => onNavigateHost?.('top')}
                      className="w-full sm:w-auto lg:w-full px-3 sm:px-6 py-3 rounded-xl bg-transparent hover:bg-white/10 border border-white/40 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer text-center whitespace-nowrap"
                    >
                      Host Guide
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onBackHome?.('events-section')}
                    className="w-full sm:w-auto lg:w-full px-3 sm:px-6 py-3 rounded-xl bg-transparent hover:bg-white/10 border border-white/40 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer text-center whitespace-nowrap"
                  >
                    Live Events
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <BookCallModal
        isOpen={bookCallModalOpen}
        onClose={() => setBookCallModalOpen(false)}
        user={user}
        mode="custom_event"
        sourcePage="pricing_page"
      />

      <GlobalWatermarkFooter onOpenInfoPage={onOpenInfoPage} />
    </div>
  );
}
