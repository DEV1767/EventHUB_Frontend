import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileText,
  QrCode,
  Share2,
  Sparkles,
  Users,
  Wallet,
  MessageSquare
} from 'lucide-react';
import GlobalNavBar from './GlobalNavBar';
import EventHubEcosystemFlow from './EventHubEcosystemFlow';
import SubscriptionPlansSection from './SubscriptionPlansSection';
import GlobalWatermarkFooter from './GlobalWatermarkFooter';

export default function HostGuidePage({
  user,
  onBackHome,
  onOpenAuth,
  onOpenHostAuth = null,
  onOpenDashboard,
  onLogout
}) {
  const steps = [
    {
      step: '01',
      title: 'Create Your Faculty Account & Start Free',
      desc: 'Sign up with your college email and launch events immediately at ₹0 upfront. Unlimited team registrations are currently open with full member details, passes, and profile management while testing mode is active.',
      icon: Building2,
    },
    {
      step: '02',
      title: 'Upload Your UPI QR, PPT Rounds & AI Rulebook',
      desc: 'Collect student fees directly into your bank/UPI via uploaded Payment QR & UPI ID (with Share QR, screenshot, and 12-digit UTR verification), enable Google Drive PPT rounds & winner bank collection, and upload PDF rulebooks for 24/7 AI answers.',
      icon: FileText,
    },
    {
      step: '03',
      title: 'Delegate Coordinators, Mentors & Screen PPTs',
      desc: 'Share clean event links (/events/:id), assign student Coordinators and Mentors, post Live Event Updates directly into the AI Assistant, review PPT decks, and send shortlist emails exclusively to Team Leaders.',
      icon: Share2,
    },
    {
      step: '04',
      title: 'Manage Rosters, Scan QRs & Settle Claims',
      desc: 'Search, toggle, and paginate large team rosters, run Gate & Meal QR scans, approve coordinator bill claims with UTR, export CSVs, and manage your Razorpay-backed Faculty Wallet.',
      icon: QrCode,
    },
  ];

  const highlights = [
    {
      icon: CreditCard,
      title: 'Direct UPI QR & Share QR',
      desc: 'Students scan or share your uploaded UPI QR directly to pay your official account, then submit their 12-digit UTR & payment screenshot.',
    },
    {
      icon: Wallet,
      title: 'Open Testing · Unlimited Teams',
      desc: 'The 15-team quota lock is currently paused for testing—all rosters stay unlocked automatically, with Razorpay Wallet ready for tiered scaling (5% < ₹1,500 · 2.5% ₹1,500+).',
    },
    {
      icon: FileCheck2,
      title: 'PPT Review & Leader Alerts',
      desc: 'Screen Drive pitch decks without spamming, then confirm and blast shortlist emails strictly to each team leader.',
    },
    {
      icon: Users,
      title: 'Coordinators & Mentors',
      desc: 'Delegate live updates, gate/meal QR scanning, payment checks, mentor mapping, and out-of-pocket expense claims.',
    },
    {
      icon: Sparkles,
      title: 'AI Assistant & Live Notices',
      desc: 'PDF rulebooks and real-time room/schedule updates sync directly into the semantic-cached RAG chatbot.',
    },
    {
      icon: QrCode,
      title: 'QR Passes & Roster Controls',
      desc: 'Instant gate check-in and food-slot scanning alongside searchable, toggleable, paginated team rosters and CSV backups.',
    },
  ];

  const handleStartHosting = (mode = 'signup') => {
    if (user) {
      onOpenDashboard?.();
    } else if (onOpenHostAuth) {
      onOpenHostAuth(mode);
    } else {
      onOpenAuth?.(mode);
    }
  };

  const handleNavFromHost = (sectionId) => {
    if (sectionId === 'host') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    onBackHome?.(sectionId);
  };

  const scrollToEl = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF3E6] via-[#FFFAF5] to-[#FFF5EB] text-[#111827] flex flex-col font-sans selection:bg-[#FFF7ED] selection:text-[#FF6B00] w-full max-w-[100vw] overflow-x-clip">
      <GlobalNavBar
        user={user}
        onOpenAuth={onOpenAuth}
        onNavigateSection={handleNavFromHost}
        onOpenDashboard={onOpenDashboard}
        onLogout={onLogout}
      />

      {/* Host Hero Section */}
      <section className="relative pt-8 sm:pt-14 pb-12 sm:pb-20 overflow-hidden bg-gradient-to-br from-[#FFF3E6] via-[#FFF9F3] to-white border-b border-orange-200/60">
        <div
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            backgroundImage: 'radial-gradient(#FDBA74 1.15px, transparent 1.15px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-orange-300/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onBackHome?.('top')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#E5E7EB] text-sm font-bold text-[#4B5563] hover:text-[#FF6B00] hover:border-orange-200 transition-all shadow-2xs cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>Back to All Events</span>
            </button>
          </div>

          <div className="max-w-4xl mx-auto text-center space-y-4 pt-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs sm:text-sm font-extrabold uppercase tracking-wider">
              <Sparkles size={14} />
              <span>For Colleges, Clubs &amp; Fest Organizers</span>
            </div>

            <h1 className="text-2xl sm:text-5xl md:text-6xl font-black tracking-tight text-[#111827] leading-[1.12] sm:leading-[1.08]">
              Host your campus fest or hackathon on{' '}
              <span className="text-[#FF6B00]">EventHub</span>.
            </h1>

            <p className="text-sm sm:text-xl text-[#4B5563] font-medium max-w-3xl mx-auto leading-relaxed">
              Publish events for free (15-team quota lock currently paused for testing), collect fees directly via your uploaded UPI QR &amp; Share QR flow, screen PPT submissions, and assign coordinators &amp; mentors.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleStartHosting('signup')}
                className="px-6 sm:px-8 py-3.5 rounded-full bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm sm:text-base font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>{user ? 'Open Host Console' : 'Create Faculty Account'}</span>
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
              </button>

              {!user && (
                <button
                  type="button"
                  onClick={() => handleStartHosting('signin')}
                  className="px-6 sm:px-7 py-3.5 rounded-full bg-white hover:bg-orange-50 border border-orange-200 text-[#111827] text-sm sm:text-base font-bold shadow-snow transition-all text-center cursor-pointer"
                >
                  Faculty Login
                </button>
              )}

              <button
                type="button"
                onClick={() => scrollToEl('subscriptions-section')}
                className="px-6 sm:px-8 py-3.5 rounded-full bg-white hover:bg-gray-50 border border-[#E5E7EB] text-[#111827] text-sm sm:text-base font-bold shadow-snow transition-all text-center cursor-pointer"
              >
                View Wallet &amp; Pricing Model
              </button>
            </div>
          </div>

          <EventHubEcosystemFlow />
        </div>
      </section>

      {/* How to Host Step-by-Step */}
      <section className="py-14 sm:py-20 bg-gradient-to-b from-white via-[#FFF9F2] to-[#FFF4E8] border-b border-orange-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#FF6B00]">
              How Hosting Works
            </span>
            <h2 className="text-2xl sm:text-5xl font-black text-[#111827] tracking-tight">
              From idea to live check-in in 4 simple steps
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280] font-medium">
              Whether you are hosting a 50-seat coding workshop or an inter-college national hackathon, your entire workflow lives in one dashboard.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {steps.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-8 shadow-snow hover:shadow-snow-md hover:border-orange-200 transition-all space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] border border-[#FFEDD5] text-[#FF6B00] flex items-center justify-center">
                      <Icon size={22} />
                    </div>
                    <span className="text-sm font-mono font-black text-[#FF6B00] bg-[#FFF7ED] px-3 py-1 rounded-full border border-[#FFEDD5]">
                      Step {item.step}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#111827]">
                    {item.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {highlights.map((h) => {
              const Icon = h.icon;
              return (
                <div
                  key={h.title}
                  className="rounded-2xl bg-white/80 border border-orange-200/70 p-6 space-y-2.5 shadow-2xs"
                >
                  <div className="flex items-center gap-2.5 text-[#111827] font-bold text-base sm:text-lg">
                    <Icon size={18} className="text-[#FF6B00]" />
                    <span>{h.title}</span>
                  </div>
                  <p className="text-sm text-[#6B7280] leading-relaxed">{h.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Subscription Plans */}
      <SubscriptionPlansSection onSelectPlan={() => handleStartHosting('signup')} />

      {/* Talk to Us / College Onboarding CTA */}
      <section
        id="contact-host"
        className="py-14 sm:py-16 bg-gradient-to-b from-white via-[#FFF8F0] to-[#FFF3E6] border-t border-orange-200/50"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0D1017] text-white p-8 sm:p-12 shadow-snow-xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF8A33]">
                <MessageSquare size={14} />
                <span>Need Custom Campus Onboarding?</span>
              </div>
              <h3 className="text-2xl sm:text-4xl font-black tracking-tight">
                Launching a multi-department fest across your university?
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Launch with unlimited team rosters unlocked during open testing, request Admin free-tier grants for flagship institutional fests, delegate student coordinators &amp; mentors, and keep event day effortless with semantic-cached AI Q&amp;A.
              </p>
              <div className="flex flex-wrap gap-4 pt-1 text-xs sm:text-sm text-slate-200 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-[#FF8A33]" />
                  Unlimited unlocked teams (testing active)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-[#FF8A33]" />
                  Direct UPI QR Scan &amp; Share collections
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-[#FF8A33]" />
                  Admin custom subscription grants
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => handleStartHosting('signup')}
                className="px-6 py-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm sm:text-base font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{user ? 'Go to Dashboard' : 'Create Faculty Account'}</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => onBackHome?.('events-section')}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-bold transition-all cursor-pointer"
              >
                Browse Live Events
              </button>
            </div>
          </div>
        </div>
      </section>

      <GlobalWatermarkFooter />
    </div>
  );
}
