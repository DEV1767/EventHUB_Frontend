import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Building2,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  FileText,
  Layers,
  MessageSquare,
  QrCode,
  Receipt,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  XCircle,
  Zap,
} from 'lucide-react';
import GlobalNavBar from './GlobalNavBar';
import EventHubEcosystemFlow from './EventHubEcosystemFlow';
import SubscriptionPlansSection from './SubscriptionPlansSection';
import GlobalWatermarkFooter from './GlobalWatermarkFooter';
import BookCallModal from './BookCallModal';

const PITCH_METRICS = [
  {
    badge: '₹0 UPFRONT',
    title: 'Free to Launch',
    sub: 'Start at zero upfront cost — pay only on paid registrations',
    icon: Wallet,
  },
  {
    badge: '100% DIRECT',
    title: 'Your Own UPI QR',
    sub: 'Student fees go directly to your organizer account',
    icon: CreditCard,
  },
  {
    badge: 'INSTANT CHECK-IN',
    title: 'Gate & Meal Passes',
    sub: 'Fast QR verification at venue gates & food counters',
    icon: QrCode,
  },
  {
    badge: '24/7 ASSISTANT',
    title: 'AI Rulebook Bot',
    sub: 'PDF rules & live schedule updates answered automatically',
    icon: Bot,
  },
];

const PAIN_VS_SOLVED = {
  before: [
    'Juggling registration forms, spreadsheets & messy WhatsApp groups',
    'Payment screenshots flooding DMs with manual follow-ups',
    'Repeated student calls asking rules, timings & room changes',
    'Long queues at entry gates & food counters using paper lists',
    'Unclear coordinator cash spending & delayed bill tracking',
  ],
  after: [
    'One live team list with search, expandable details & instant download',
    'Official UPI QR + Share QR with screenshot & transaction verification',
    '24/7 AI assistant answering questions from your rulebook & live notices',
    'Digital QR passes scanned cleanly at entry gates & meal counters',
    'Built-in Expense Desk for coordinator bills & organiser settlement tracking',
  ],
};

const ROLE_SHOWCASE = {
  faculty: {
    badge: 'Organiser Console',
    title: 'Full command over events, funds, PPT shortlisting & team lists.',
    subtitle: 'Build your registration form once—choose teammate details, domain tracks, custom questions, and two-phase entry fees.',
    bullets: [
      'Direct UPI ID + Payment QR Code upload (money comes straight to you)',
      'Two-phase fee support: Phase 1 entry fee + post-PPT final fee',
      'Review Drive pitch decks & send shortlist emails only to Team Leaders',
      'Track event budget and approve coordinator expense claims cleanly',
    ],
  },
  coordinator: {
    badge: 'Student Coordinator Desk',
    title: 'Delegate event-day work to trusted student coordinators.',
    subtitle: 'Assign student coordinators for your event so they can run check-ins, payment checks, and live announcements smoothly.',
    bullets: [
      'Scan Gate Entry & Meal QR passes with instant duplicate-entry protection',
      'Verify pending student UPI payment screenshots & transaction IDs',
      'Assign mentors, review PPT decks & post live updates into AI Q&A',
      'Upload vendor bills & submit reimbursement claims to organiser',
    ],
  },
  student: {
    badge: 'Student & Team Lead Experience',
    title: 'Smooth registration, Shareable QR payments & instant passes.',
    subtitle: 'From discovering a campus event to entering the venue—everything stays in one clean dashboard.',
    bullets: [
      'Scan organizer UPI QR or tap Share QR so teammates or parents can pay',
      'Save your verified College ID once and reuse it for team events',
      'Submit Google Drive PPT links & track shortlist status live',
      'Get digital QR Hall Passes + ask the AI event assistant anytime',
    ],
  },
};

export default function HostGuidePage({
  user,
  onBackHome,
  onOpenAuth,
  onOpenHostAuth = null,
  onOpenDashboard,
  onOpenInfoPage,
  onOpenPricing,
  onLogout,
}) {
  const [activeRoleTab, setActiveRoleTab] = useState('faculty');
  const [bookCallModalOpen, setBookCallModalOpen] = useState(false);

  const steps = [
    {
      step: '01',
      title: 'Launch Free in Minutes',
      desc: 'Sign up with your college email at ₹0 upfront. Pay only a simple wallet fee on paid team registrations (4% < ₹1,500 · 2% ₹1,500+).',
      icon: Building2,
    },
    {
      step: '02',
      title: 'Set UPI QR, Two-Phase Fees & AI Rules',
      desc: 'Upload your Payment QR & UPI ID, enable optional initial + post-PPT fees, customize form fields, and upload PDF rulebooks for 24/7 AI answers.',
      icon: FileText,
    },
    {
      step: '03',
      title: 'Screen PPTs & Assign Coordinators',
      desc: 'Share clean event links, review Google Drive pitch decks, email shortlist alerts only to Team Leaders, and assign Coordinators & Mentors.',
      icon: Share2,
    },
    {
      step: '04',
      title: 'Scan QRs, Settle Expenses & Export',
      desc: 'Run fast Gate Entry & Meal QR scans, approve coordinator bill claims, search & manage large team lists, and download spreadsheets anytime.',
      icon: QrCode,
    },
  ];

  const highlights = [
    {
      icon: CreditCard,
      title: 'Direct UPI QR & Share QR',
      desc: 'Students pay straight to your official UPI QR or share the QR with teammates, then submit their payment screenshot & reference ID.',
    },
    {
      icon: Layers,
      title: 'Two-Phase Hackathon Flows',
      desc: 'Collect Phase 1 registration + PPT submission first, and trigger the Phase 2 final fee only for shortlisted teams.',
    },
    {
      icon: Bot,
      title: '24/7 AI Event Assistant',
      desc: 'Upload your rulebook PDF once—live schedule & room updates automatically sync so students get accurate answers anytime.',
    },
    {
      icon: Users,
      title: 'Coordinator & Mentor Desk',
      desc: 'Assign student coordinators and mentors to verify payments, scan gate & meal passes, and manage event-day tasks.',
    },
    {
      icon: Receipt,
      title: 'Budget & Expense Ledger',
      desc: 'Coordinators upload bills and claim reimbursements; organisers verify, approve, and track settlements in one place.',
    },
    {
      icon: Wallet,
      title: 'Simple Tiered Pricing',
      desc: '₹0 upfront to publish. Pay only a small wallet fee on paid teams (4% < ₹1,500 · 2% ₹1,500+) with no fixed subscription.',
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
    if (sectionId === 'pricing') {
      onOpenPricing?.();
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

  const activeShowcase = ROLE_SHOWCASE[activeRoleTab];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF3E6] via-[#FFFAF5] to-[#FFF5EB] text-[#111827] flex flex-col font-sans selection:bg-[#FFF7ED] selection:text-[#FF6B00] w-full max-w-[100vw] overflow-x-clip">
      <GlobalNavBar
        user={user}
        activeLink="host"
        onOpenAuth={onOpenAuth}
        onNavigateSection={handleNavFromHost}
        onOpenDashboard={onOpenDashboard}
        onLogout={onLogout}
      />

      {/* Pitch Hero Section */}
      <section className="relative pt-5 sm:pt-12 pb-10 sm:pb-20 overflow-hidden bg-gradient-to-br from-[#FFF3E6] via-[#FFF9F3] to-white border-b border-orange-200/60">
        <div
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            backgroundImage: 'radial-gradient(#FDBA74 1.15px, transparent 1.15px)',
            backgroundSize: '24px 24px',
          }}
        />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-orange-300/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-200/25 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
          <div className="max-w-4xl mx-auto text-center space-y-4 sm:space-y-5 pt-1 sm:pt-2">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-white text-[#FF6B00] border border-orange-200/80 text-[10.5px] sm:text-xs font-extrabold uppercase tracking-wider shadow-snow whitespace-nowrap">
              <Zap size={12} className="fill-[#FF6B00] flex-shrink-0" />
              <span>For Colleges, Clubs &amp; Hackathons</span>
            </div>

            <h1 className="text-[28px] sm:text-5xl md:text-6xl font-extrabold tracking-tight text-[#111827] leading-[1.14] sm:leading-[1.12]">
              Host your entire campus event{' '}
              <span className="bg-gradient-to-r from-[#FF6B00] via-[#F97316] to-[#EA580C] bg-clip-text text-transparent">
                without spreadsheets
              </span>
              .
            </h1>

            <p className="text-[13px] sm:text-lg text-[#4B5563] font-medium max-w-2xl mx-auto leading-relaxed">
              Launch events at ₹0 upfront, collect fees straight into your UPI via Shareable QR, screen PPTs, automate student Q&amp;A with AI, and verify gate &amp; meal passes in seconds.
            </p>

            <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => handleStartHosting('signup')}
                className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-3.5 rounded-full bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm sm:text-base font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>{user ? 'Open Host Console' : 'Create Organiser Account'}</span>
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
              </button>

              {!user && (
                <button
                  type="button"
                  onClick={() => handleStartHosting('signin')}
                  className="w-full sm:w-auto px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-white hover:bg-orange-50 border border-orange-200 text-[#111827] text-sm sm:text-base font-bold shadow-snow transition-all text-center cursor-pointer"
                >
                  Organiser Login
                </button>
              )}

              <button
                type="button"
                onClick={() => (onOpenPricing ? onOpenPricing() : scrollToEl('subscriptions-section'))}
                className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-3.5 rounded-full bg-[#0D1017] hover:bg-black text-white text-sm sm:text-base font-bold shadow-snow transition-all text-center cursor-pointer"
              >
                View Pricing
              </button>
            </div>
          </div>

          {/* Sleek Pitch Feature Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 pt-2">
            {PITCH_METRICS.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.title}
                  className="rounded-2xl p-3.5 sm:p-5 transition-all flex flex-col justify-between gap-2.5 sm:gap-3 bg-white/95 text-[#111827] border border-orange-200/70 shadow-snow hover:border-orange-300 hover:-translate-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] flex-shrink-0">
                      <Icon size={16} />
                    </div>
                    <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-orange-50 text-[#FF6B00] border border-orange-200/60">
                      {m.badge}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm sm:text-base font-extrabold tracking-tight leading-snug">{m.title}</div>
                    <p className="text-[11px] sm:text-xs mt-1 leading-snug text-[#6B7280]">
                      {m.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <EventHubEcosystemFlow />
        </div>
      </section>

      {/* Old Way vs EventHub Comparison */}
      <section
        id="pitch-comparison"
        className="py-14 sm:py-16 bg-white border-b border-orange-200/50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-2.5">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#FF6B00]">
              Why Colleges Switch
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#111827] tracking-tight">
              Replace 5 messy tools with one campus OS
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280] font-medium">
              Every event hits the same operational bottlenecks—here is what changes on day one with EventHub.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            <div className="rounded-2xl sm:rounded-3xl bg-slate-50 border border-slate-200 p-5 sm:p-8 space-y-4 sm:space-y-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <span className="text-sm sm:text-base font-extrabold text-slate-800">
                  Without EventHub
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
                  Forms + Sheets + DMs
                </span>
              </div>
              <ul className="space-y-3">
                {PAIN_VS_SOLVED.before.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed">
                    <XCircle size={17} className="text-red-500 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#FFF7ED] via-white to-orange-50/40 border-2 border-[#FF6B00] p-5 sm:p-8 space-y-4 sm:space-y-5 shadow-snow-lg">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-orange-200/80">
                <span className="text-sm sm:text-base font-extrabold text-[#111827]">
                  With EventHub
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FF6B00] text-white">
                  Unified Event OS
                </span>
              </div>
              <ul className="space-y-3">
                {PAIN_VS_SOLVED.after.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-[#111827] font-semibold leading-relaxed">
                    <CheckCircle2 size={17} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How to Host Step-by-Step */}
      <section
        id="hosting-workflow"
        className="py-14 sm:py-20 bg-gradient-to-b from-white via-[#FFF9F2] to-[#FFF4E8] border-b border-orange-200/50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#FF6B00]">
              How Hosting Works
            </span>
            <h2 className="text-2xl sm:text-5xl font-extrabold text-[#111827] tracking-tight">
              From idea to live check-in in 4 steps
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280] font-medium">
              Whether you are running a 50-seat coding workshop or an inter-college national hackathon, your entire workflow lives in one console.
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

          {/* Interactive Role Showcase */}
          <div
            id="role-showcase"
            className="rounded-2xl sm:rounded-3xl bg-[#0D1017] text-white p-5 sm:p-10 border border-white/10 shadow-snow-xl space-y-5 sm:space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4 sm:pb-5">
              <div>
                <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#FF8A33]">
                  Built For Every Stakeholder
                </div>
                <h3 className="text-lg sm:text-3xl font-extrabold tracking-tight mt-1">
                  Click any role to explore what they get
                </h3>
              </div>

              <div className="flex flex-wrap sm:inline-flex gap-1.5 bg-white/5 p-1.5 rounded-2xl border border-white/10 w-full sm:w-auto">
                {[
                  { id: 'faculty', label: 'Event Organiser' },
                  { id: 'coordinator', label: 'Student Coordinator' },
                  { id: 'student', label: 'Student & Team Lead' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveRoleTab(tab.id)}
                    className={`flex-1 sm:flex-none text-center px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${activeRoleTab === tab.id
                      ? 'bg-[#FF6B00] text-white shadow-orange-glow'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 space-y-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-[#FF8A33] border border-white/10">
                  <ShieldCheck size={13} />
                  {activeShowcase.badge}
                </span>
                <h4 className="text-xl sm:text-2xl font-extrabold leading-snug">
                  {activeShowcase.title}
                </h4>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {activeShowcase.subtitle}
                </p>
              </div>

              <div className="lg:col-span-6 grid grid-cols-1 gap-3">
                {activeShowcase.bullets.map((b) => (
                  <div
                    key={b}
                    className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs sm:text-sm text-slate-100 font-medium"
                  >
                    <CheckCircle2 size={16} className="text-[#FF8A33] flex-shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {highlights.map((h) => {
              const Icon = h.icon;
              return (
                <div
                  key={h.title}
                  className="rounded-2xl bg-white/90 border border-orange-200/70 p-6 space-y-2.5 shadow-2xs hover:border-orange-300 transition-colors"
                >
                  <div className="flex items-center gap-2.5 text-[#111827] font-bold text-base sm:text-lg">
                    <Icon size={18} className="text-[#FF6B00] flex-shrink-0" />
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
      <SubscriptionPlansSection
        user={user}
        onSelectPlan={() => handleStartHosting('signup')}
        onBookCustomCall={() => setBookCallModalOpen(true)}
      />

      {/* Ready to Launch CTA */}
      <section
        id="contact-host"
        className="py-10 sm:py-20 bg-gradient-to-b from-white via-[#FFF8F0] to-[#FFF3E6] border-t border-orange-200/50"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0D1017] via-[#131924] to-[#0D1017] text-white p-6 sm:p-12 shadow-snow-xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FF6B00]/18 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-4 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-bold uppercase tracking-wider text-[#FF8A33]">
                <MessageSquare size={13} />
                <span>Ready To Launch On Campus</span>
              </div>

              <h3 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-[1.15] text-white">
                Host your next college event in{' '}
                <span className="text-[#FF8A33]">under 5 minutes.</span>
              </h3>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
                Launch with ₹0 upfront, collect registration fees directly through your UPI QR &amp; Share QR, delegate coordinators &amp; mentors, and let the AI assistant answer participant questions 24/7.
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1 text-xs sm:text-sm text-slate-100 font-medium">
                {[
                  '₹0 upfront · 4% / 2% wallet fee',
                  'Direct UPI QR Scan & Share collections',
                  'Custom college plans available',
                ].map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10"
                  >
                    <CheckCircle2 size={14} className="text-[#FF8A33] flex-shrink-0" />
                    <span>{item}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row lg:flex-col gap-3 flex-shrink-0 lg:min-w-[230px]">
              <button
                type="button"
                onClick={() => handleStartHosting('signup')}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#F97316] hover:from-[#E65100] hover:to-[#FF6B00] text-white text-sm sm:text-base font-bold shadow-orange-glow transition-all flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>{user ? 'Go to Dashboard' : 'Create Organiser Account'}</span>
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </button>
              <button
                type="button"
                onClick={() => onBackHome?.('events-section')}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition-all cursor-pointer text-center"
              >
                Browse Live Events
              </button>
            </div>
          </div>
        </div>
      </section>

      <BookCallModal
        isOpen={bookCallModalOpen}
        onClose={() => setBookCallModalOpen(false)}
        user={user}
        mode="custom_event"
        sourcePage="host_page"
      />

      <GlobalWatermarkFooter onOpenInfoPage={onOpenInfoPage} />
    </div>
  );
}
