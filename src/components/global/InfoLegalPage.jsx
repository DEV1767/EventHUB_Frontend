import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  IndianRupee,
  Info,
  Mail,
  PhoneCall,
  QrCode,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import GlobalNavBar from './GlobalNavBar';
import GlobalWatermarkFooter from './GlobalWatermarkFooter';
import BookCallModal from './BookCallModal';
import { submitPublicInquiryApi } from '../../api/public';

const FOUNDERS_AND_TEAM = [
  {
    initials: 'SH',
    name: 'Shivam',
    role: 'Lead Developer · Backend & AI',
    college: 'JNNCE · Dept. of AI & ML',
    focus: 'Backend Systems, APIs & AI Architecture',
    photoUrl: '/team/shivam.png',
    bio: 'Initiated EventHub as a college mini project and engineered the backend architecture, scalable APIs, QR pass security, UPI payment workflows, and the AI event assistant.',
    linkedinUrl: 'https://www.linkedin.com/in/shivam076/',
    portfolioUrl: 'https://my-portfoliyo-nine.vercel.app/',
  },
  {
    initials: 'VS',
    name: 'Vikram Singh',
    role: 'Frontend & ML Developer',
    college: 'JNNCE · Dept. of AI & ML',
    focus: 'Frontend UI, User Experience & ML',
    photoUrl: '/team/vikram.jpg',
    bio: 'Designed and built responsive frontend pages, polished student & organizer interfaces, and contributed to ML features and smooth event-day registration flows.',
    linkedinUrl: 'https://www.linkedin.com/in/vikram-singh-02b336399',
    portfolioUrl: '',
  },
  {
    initials: 'MY',
    name: 'Mahesh Yadav',
    role: 'Testing & Documentation',
    college: 'JNNCE · Dept. of AI & ML',
    focus: 'QA Testing, Validation & Documentation',
    photoUrl: '/team/mahesh.png',
    bio: 'Led end-to-end testing, validated registration, payment & check-in workflows across student and faculty portals, and prepared complete mini project documentation.',
    linkedinUrl:
      'https://www.linkedin.com/in/mahesh-yadav-25b5443a3?utm_source=share_via&utm_content=profile&utm_medium=member_android',
    portfolioUrl: '',
  },
  {
    initials: 'SA',
    name: 'Saurav Anand',
    role: 'Testing & Documentation',
    college: 'JNNCE · Dept. of AI & ML',
    focus: 'QA Testing, Validation & Documentation',
    photoUrl: '/team/saurav.jpg',
    photoPosition: 'object-center',
    bio: 'Collaborated on functional testing, verified student & coordinator workflows across event lifecycles, and helped organize technical & mini project documentation.',
    linkedinUrl:
      'https://www.linkedin.com/in/saurav-anand-7a3339333?utm_source=share_via&utm_content=profile&utm_medium=member_android',
    portfolioUrl: '',
  },
];

function TeamActionLinks({ member, compact = false }) {
  const linkClass = compact
    ? 'inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white hover:bg-[#0A66C2] text-[#111827] hover:text-white border border-slate-200 hover:border-[#0A66C2] text-[11px] font-bold transition-colors shadow-2xs'
    : 'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#0A66C2] text-[#111827] hover:text-white border border-slate-200 hover:border-[#0A66C2] text-xs font-bold transition-colors shadow-2xs';
  const portfolioClass = compact
    ? 'inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#FF6B00] hover:bg-[#E65100] text-white text-[11px] font-bold transition-colors shadow-xs'
    : 'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-xs font-bold transition-colors shadow-xs';
  const iconSize = compact ? 11 : 12;

  return (
    <>
      {member.linkedinUrl && (
        <a
          href={member.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          <span>LinkedIn</span>
          <ExternalLink size={iconSize} />
        </a>
      )}
      {member.portfolioUrl && (
        <a
          href={member.portfolioUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={portfolioClass}
        >
          <span>Portfolio</span>
          <Globe size={iconSize} />
        </a>
      )}
    </>
  );
}

function TeamMemberCard({ member }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="py-4 px-1.5 sm:p-5 rounded-2xl flex flex-row sm:flex-col items-center text-left sm:text-center justify-start sm:justify-between gap-4 hover:bg-[#FFF9F3]/80 transition-colors">
      <div className="flex flex-row sm:flex-col items-center gap-3.5 sm:gap-0 sm:space-y-3 flex-1 min-w-0">
        <div className="w-20 h-20 sm:w-24 sm:h-24 lg:w-28 lg:h-28 rounded-full p-1 bg-white border-2 border-orange-200 shadow-snow flex-shrink-0 overflow-hidden">
          {member.photoUrl && !imgFailed ? (
            <img
              src={member.photoUrl}
              alt={member.name}
              onError={() => setImgFailed(true)}
              className={`w-full h-full rounded-full object-cover ${member.photoPosition || 'object-top'}`}
            />
          ) : (
            <div className="w-full h-full rounded-full bg-[#FFF7ED] text-[#FF6B00] font-extrabold text-xl flex items-center justify-center">
              {member.initials}
            </div>
          )}
        </div>

        <div className="space-y-0.5 sm:space-y-1 flex-1 min-w-0">
          <h3 className="text-base sm:text-lg font-extrabold text-[#111827] leading-tight">{member.name}</h3>
          <p className="text-xs font-bold text-[#FF6B00] leading-snug">{member.role}</p>
          <p className="text-[11px] sm:text-xs font-semibold text-[#4B5563] inline-flex items-center sm:justify-center gap-1 pt-0.5">
            <Building2 size={12} className="text-[#FF6B00] flex-shrink-0" />
            <span>{member.college}</span>
          </p>
          <p className="text-[11px] text-[#6B7280] leading-snug">{member.focus}</p>

          <div className="flex sm:hidden flex-wrap items-center gap-2 pt-2">
            <TeamActionLinks member={member} compact />
          </div>
        </div>
      </div>

      <div className="hidden sm:flex flex-wrap items-center justify-center gap-2 pt-1">
        <TeamActionLinks member={member} />
      </div>
    </div>
  );
}

const LEGAL_PAGES = {
  terms: {
    badge: 'Platform Terms',
    title: 'Terms & Conditions',
    updated: 'Last updated: December 2026',
    subtitle: 'Clear guidelines for students, faculty organizers, and event coordinators using EventHub.',
    icon: FileText,
    sections: [
      {
        heading: '1. Platform Usage & Eligibility',
        paragraphs: [
          'EventHub is designed for verified college students, faculty organizers, and authorized student coordinators managing or participating in campus events, hackathons, workshops, and competitions.',
          'By creating an account or registering a team, you agree to provide accurate identity details including your real name, valid college email address, USN/ID number, and genuine college ID proof where required.',
        ],
      },
      {
        heading: '2. Event Listings & Organizer Responsibility',
        paragraphs: [
          'All event schedules, rules, prize structures, eligibility criteria, and fee amounts are published directly by the organizing faculty member or campus department.',
          'Event organizers are responsible for verifying manual UPI payment proofs, reviewing submitted PPT decks, publishing accurate announcements, and honoring announced prize distributions and rules.',
        ],
      },
      {
        heading: '3. Digital Passes, Attendance & Fair Conduct',
        paragraphs: [
          'QR entry passes and meal coupons issued upon verified registration are strictly for the registered team members.',
          'Submitting fake payment references, tampered screenshots, duplicate registrations, or attempting unauthorized check-ins may lead to immediate disqualification or account restriction.',
        ],
      },
      {
        heading: '4. AI Assistant & Announcements',
        paragraphs: [
          'EventHub provides an automated event Q&A assistant synced with rulebook documents and organizer updates. In case of any discrepancy, official announcements issued by the faculty organizer take precedence.',
        ],
      },
    ],
  },
  privacy: {
    badge: 'Data & Privacy',
    title: 'Privacy Policy',
    updated: 'Last updated: December 2026',
    subtitle: 'How EventHub collects, protects, and uses student, coordinator, and faculty organizer information.',
    icon: ShieldCheck,
    sections: [
      {
        heading: '1. Information We Collect',
        paragraphs: [
          'When you sign up or register for an event, we collect your name, email address, phone number, college name, branch/department, USN or employee ID, and your uploaded college ID card.',
          'For paid events or PPT-based competitions, we also store submitted team member lists, Google Drive presentation links, payment transaction IDs, payment screenshots, and optional encrypted winner payout bank details when requested by an organizer.',
        ],
      },
      {
        heading: '2. How We Use Your Data',
        paragraphs: [
          'Your data is used strictly to verify student identity, confirm registration payments, generate digital gate and meal QR passes, send OTP verification and shortlist emails, and let event organizers manage rosters smoothly.',
          'We never sell, rent, or trade student, coordinator, or faculty personal information to third-party advertisers.',
        ],
      },
      {
        heading: '3. Access Control & Security',
        paragraphs: [
          'Event rosters, payment proofs, and uploaded IDs are accessible only to the organizing faculty, explicitly assigned coordinators for that event, and authorized platform administrators.',
          'Sensitive payout bank details (when collected for prize winners) are encrypted before storage, and only masked summaries are displayed in regular views.',
        ],
      },
      {
        heading: '4. Account Updates & Removal',
        paragraphs: [
          'Students and faculty can update their profile details and reset passwords directly inside their dashboard at any time. To request data removal after an event concludes, contact your campus faculty organizer or EventHub support.',
        ],
      },
    ],
  },
  refund: {
    badge: 'Billing & Payments',
    title: 'Payment & Refund Policy',
    updated: 'Last updated: December 2026',
    subtitle: 'Transparent rules for direct UPI QR event payments, two-phase hackathon fees, and refund requests.',
    icon: IndianRupee,
    sections: [
      {
        heading: '1. Direct UPI QR Payments to Organizers',
        paragraphs: [
          'Student registration fees and post-shortlist participation fees are paid directly to the host department or faculty organizer via their uploaded Payment QR Code and official UPI ID.',
          'Because payments go straight to the organizer account, EventHub does not hold student registration fees in escrow.',
        ],
      },
      {
        heading: '2. Payment Proof Verification',
        paragraphs: [
          'After scanning or sharing the UPI QR to pay, students submit their transaction reference number and payment screenshot. Confirmed team passes and QR entry tickets unlock once the organizer or coordinator verifies the payment.',
        ],
      },
      {
        heading: '3. Two-Phase Hackathon Fees',
        paragraphs: [
          'Some hackathons charge a Phase 1 registration fee first and a separate final participation fee only after your PPT submission is shortlisted. The Phase 2 fee applies strictly to shortlisted teams.',
        ],
      },
      {
        heading: '4. Cancellations & Refunds',
        paragraphs: [
          'Refund eligibility for accidental duplicate transfers, cancelled events, or rejected entries is managed directly by the host college or faculty organizer according to their event rules. Keep your transaction ID and screenshot handy when contacting the organizer.',
        ],
      },
    ],
  },
};

export default function InfoLegalPage({
  pageKey = 'about',
  user,
  onSelectPage,
  onBackHome,
  onOpenAuth,
  onOpenDashboard,
  onLogout,
}) {
  const activeKey =
    pageKey === 'contact' || pageKey === 'terms' || pageKey === 'privacy' || pageKey === 'refund'
      ? pageKey
      : 'about';
  const legalDoc = activeKey !== 'about' && activeKey !== 'contact' ? LEGAL_PAGES[activeKey] : null;
  const LegalIcon = legalDoc?.icon || Info;

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    collegeName: user?.collegename || '',
    message: '',
  });
  const [contactSending, setContactSending] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);

  useEffect(() => {
    setContactForm((prev) => ({
      ...prev,
      name: prev.name || user?.name || '',
      email: prev.email || user?.email || '',
      phone: prev.phone || user?.phone || '',
      collegeName: prev.collegeName || user?.collegename || '',
    }));
  }, [user?.name, user?.email, user?.phone, user?.collegename]);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactSending(true);
    setContactError('');
    setContactSuccess(false);
    try {
      await submitPublicInquiryApi({
        requestType: 'contact',
        name: contactForm.name.trim(),
        email: contactForm.email.trim(),
        phone: contactForm.phone.trim(),
        collegeName: contactForm.collegeName.trim(),
        topic: 'Contact Us Inquiry',
        message: contactForm.message.trim(),
        sourcePage: 'contact_page',
      });
      setContactSuccess(true);
      setContactForm((prev) => ({ ...prev, message: '' }));
    } catch (err) {
      setContactError(err?.message || 'Unable to send message. Please try again.');
    } finally {
      setContactSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF3E6] via-[#FFFAF5] to-[#FFF5EB] text-[#111827] flex flex-col font-sans selection:bg-[#FFF7ED] selection:text-[#FF6B00] w-full max-w-[100vw] overflow-x-clip">
      <GlobalNavBar
        user={user}
        onOpenAuth={onOpenAuth}
        onNavigateSection={(sec) => onBackHome?.(sec)}
        onOpenDashboard={onOpenDashboard}
        onLogout={onLogout}
      />

      <main className="flex-1 py-6 sm:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
          {activeKey === 'about' ? (
            <div className="space-y-8 sm:space-y-16 pt-2">
              {/* Open Editorial Hero Section */}
              <div className="text-center max-w-3xl mx-auto space-y-4 sm:space-y-5">
                <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#111827] leading-[1.15]">
                  From a college mini project to a complete campus event platform.
                </h1>

                <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
                  We started EventHub as our college mini project with friends after seeing the same chaos at every campus hackathon and workshop: messy registration forms, payment screenshots scattered across WhatsApp chats, and slow paper check-ins at venue gates and food counters. What began in our college lab grew into one unified platform where faculty, coordinators, and students manage every stage effortlessly.
                </p>
              </div>

              {/* Clean 3-Pillar Feature Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-orange-200/60 pt-8">
                {[
                  {
                    icon: Building2,
                    title: 'For Faculty Organizers',
                    desc: 'Launch events with direct UPI QR collection, PPT shortlisting, budget tracking, and clean downloadable rosters.',
                  },
                  {
                    icon: QrCode,
                    title: 'For Coordinators',
                    desc: 'Verify UPI proofs, scan gate entry & meal QR passes cleanly, assign mentors, and file vendor bills.',
                  },
                  {
                    icon: Users,
                    title: 'For Students & Teams',
                    desc: 'Register teams once, share QR passes to pay, track PPT shortlists, and ask our AI assistant event rules 24/7.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-extrabold text-[#111827]">
                        <div className="w-8 h-8 rounded-xl bg-white border border-orange-200/80 text-[#FF6B00] flex items-center justify-center shadow-2xs flex-shrink-0">
                          <Icon size={15} />
                        </div>
                        <span>{item.title}</span>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#6B7280] leading-relaxed">{item.desc}</p>
                    </div>
                  );
                })}
              </div>

              {/* Clean Team Band */}
              <div className="border-t border-orange-200/60 pt-8 sm:pt-12 space-y-6 sm:space-y-8">
                <div className="text-center max-w-2xl mx-auto space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#FF6B00] border border-orange-200/80 text-xs font-extrabold uppercase tracking-wider shadow-2xs">
                    <Heart size={13} className="fill-[#FF6B00]" />
                    <span>Me, My Friends &amp; Our Team</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                    The Team Behind EventHub
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                    Built together at JNNCE, combining backend &amp; AI, frontend &amp; ML, and end-to-end QA testing &amp; documentation.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y divide-orange-200/50 sm:divide-y-0 gap-0 sm:gap-6">
                  {FOUNDERS_AND_TEAM.map((member) => (
                    <TeamMemberCard key={member.name} member={member} />
                  ))}
                </div>
              </div>

              {/* Clean Bottom Action Row */}
              <div className="border-t border-orange-200/60 pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#111827]">
                    Want to explore live events or get in touch?
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6B7280]">
                    Read our Terms &amp; Privacy Policy, contact us, or browse campus events.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => onSelectPage?.('contact')}
                    className="px-4 py-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-orange-200 text-xs font-bold text-[#111827] hover:text-[#FF6B00] transition-colors cursor-pointer shadow-2xs"
                  >
                    Contact &amp; Book Call
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectPage?.('privacy')}
                    className="px-4 py-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-orange-200 text-xs font-bold text-[#111827] hover:text-[#FF6B00] transition-colors cursor-pointer shadow-2xs"
                  >
                    Privacy Policy
                  </button>
                  <button
                    type="button"
                    onClick={() => onBackHome?.('events-section')}
                    className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-xs font-extrabold shadow-orange-glow inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Browse Events</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          ) : activeKey === 'contact' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Contact Us Form */}
              <div className="lg:col-span-7 rounded-2xl sm:rounded-3xl bg-white border border-orange-200/70 p-5 sm:p-9 shadow-snow-lg space-y-5 sm:space-y-6">
                <div className="space-y-2 border-b border-[#F3F4F6] pb-5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs font-extrabold uppercase tracking-wider">
                    <Mail size={13} />
                    <span>Contact Us</span>
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">
                    Send a message to the EventHub team
                  </h1>
                  <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                    Have a question about hosting an event, registrations, or partnerships? Drop us a note and our team will follow up directly.
                  </p>
                </div>

                {contactError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-start gap-2">
                    <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
                    <span>{contactError}</span>
                  </div>
                )}

                {contactSuccess && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-900 font-semibold flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold">Message received!</p>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        Thanks for reaching out—our team will get back to you shortly.
                      </p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={contactForm.name}
                        onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Full name"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm text-[#111827]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={contactForm.email}
                        onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                        placeholder="you@college.edu"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm text-[#111827]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                        Phone / WhatsApp (Optional)
                      </label>
                      <input
                        type="tel"
                        value={contactForm.phone}
                        onChange={(e) => setContactForm((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm text-[#111827]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                        College / Club Name
                      </label>
                      <input
                        type="text"
                        value={contactForm.collegeName}
                        onChange={(e) => setContactForm((p) => ({ ...p, collegeName: e.target.value }))}
                        placeholder="e.g. JNNCE / Tech Club"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm text-[#111827]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                      Message *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={contactForm.message}
                      onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                      placeholder="Tell us how we can help..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm text-[#111827] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={contactSending}
                    className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm font-extrabold shadow-orange-glow inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all"
                  >
                    <Send size={15} />
                    <span>{contactSending ? 'Sending...' : 'Send Message'}</span>
                  </button>
                </form>
              </div>

              {/* Build Your Custom Event - Book a Call Card */}
              <div className="lg:col-span-5 space-y-5">
                <div className="rounded-3xl bg-[#0D1017] text-white p-7 shadow-snow-xl border border-white/10 space-y-5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#FF8A33] border border-white/10 text-xs font-extrabold uppercase tracking-wider">
                    <Sparkles size={13} />
                    <span>Custom Campus Setup</span>
                  </div>

                  <h2 className="text-2xl font-black tracking-tight">
                    Build Your Custom Event
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Planning an annual college event, multi-track hackathon, or department workshop? Schedule a 1-on-1 call with our team to configure your event flow, UPI QR setup, AI assistant, and custom free team allowance.
                  </p>

                  <button
                    type="button"
                    onClick={() => setBookModalOpen(true)}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm font-extrabold shadow-orange-glow inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <PhoneCall size={16} />
                    <span>Book a Call</span>
                    <ArrowRight size={15} />
                  </button>
                </div>

                <div className="rounded-3xl bg-white border border-orange-200/70 p-6 shadow-snow space-y-3">
                  <h3 className="text-sm font-extrabold text-[#111827]">Built by EventHub Team</h3>
                  <p className="text-xs text-[#6B7280] leading-relaxed">
                    Want to know more about Shivam, Vikram Singh, Mahesh Yadav, and Saurav Anand? View our team story on the About Us page.
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectPage?.('about')}
                    className="text-xs font-extrabold text-[#FF6B00] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Meet Our Team</span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
              /* Legal Page Layout (Terms / Privacy / Payment & Refund) */
              <div className="rounded-2xl sm:rounded-3xl bg-white border border-orange-200/70 p-5 sm:p-10 shadow-snow-lg space-y-6 sm:space-y-8">
              <div className="border-b border-[#F3F4F6] pb-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs font-extrabold uppercase tracking-wider">
                    <LegalIcon size={13} />
                    <span>{legalDoc.badge}</span>
                  </span>
                  <span className="text-xs font-semibold text-[#6B7280]">{legalDoc.updated}</span>
                </div>

                <h1 className="text-2xl sm:text-4xl font-black text-[#111827] tracking-tight">
                  {legalDoc.title}
                </h1>
                <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed">
                  {legalDoc.subtitle}
                </p>
              </div>

              <div className="space-y-6">
                {legalDoc.sections.map((sec) => (
                  <div key={sec.heading} className="space-y-2">
                    <h2 className="text-base sm:text-lg font-extrabold text-[#111827]">
                      {sec.heading}
                    </h2>
                    {sec.paragraphs.map((p, idx) => (
                      <p key={idx} className="text-sm text-[#4B5563] leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <BookCallModal
        isOpen={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        user={user}
        mode="custom_event"
        sourcePage="contact_page"
      />

      <GlobalWatermarkFooter onOpenInfoPage={onSelectPage} />
    </div>
  );
}
