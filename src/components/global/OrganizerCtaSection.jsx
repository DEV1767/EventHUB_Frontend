import React, { useState, useEffect } from 'react';
import {
  Check,
  ArrowRight,
  Compass,
  PhoneCall,
  Calendar,
  Clock,
  X,
  CheckCircle2
} from 'lucide-react';

export default function OrganizerCtaSection({
  user = null,
  onNavigateHost,
  showHostActions = true
}) {
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [callSubmitted, setCallSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    preferredDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    timeSlot: '2:00 PM – 5:00 PM',
    topic: 'Club / College Event Onboarding',
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      name: prev.name || user?.name || '',
      email: prev.email || user?.email || '',
      phone: prev.phone || user?.phone || '',
    }));
  }, [user?.name, user?.email, user?.phone]);

  const handleOpenCallModal = () => {
    setCallSubmitted(false);
    setCallModalOpen(true);
  };

  const handleBookSubmit = (e) => {
    e.preventDefault();
    setCallSubmitted(true);
  };

  const todayIso = new Date().toISOString().split('T')[0];

  const features = [
    'Stages, prizes, rules & AI FAQ bot',
    'Coordinator invites & role approvals',
    'Announcements emailed to teams',
    'Team registrations with CSV export',
    'UPI verification & expense ledger',
    'QR hall passes & gate check-ins',
  ];

  return (
    <section
      id="workflow-section"
      className="py-14 sm:py-20 bg-gradient-to-b from-[#FFF4E8] via-[#FFFAF5] to-white border-t border-orange-200/50 relative w-full max-w-[100vw] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        {/* Unified Architecture Headline */}
        <div className="text-center max-w-4xl mx-auto space-y-3 sm:space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs sm:text-sm font-bold uppercase tracking-wider">
            <Compass size={14} className="text-[#FF6B00]" />
            <span>Unified Architecture</span>
          </div>

          <h2 className="text-2xl sm:text-5xl md:text-6xl font-black text-[#111827] tracking-tight leading-tight">
            Your campus events are{' '}
            <span className="text-[#FF6B00] relative inline-block">
              everywhere
              <span className="absolute -bottom-1 inset-x-0 h-1 bg-[#FF6B00]/30 rounded-full" />
            </span>
            .<br className="hidden sm:inline" />
            <span className="text-[#9CA3AF] font-bold"> Now, so are </span>
            <span className="text-[#111827]">you</span>.
          </h2>
        </div>

        {/* For Organizers Dark Console Card */}
        <div
          id="organizers-section"
          className="relative rounded-3xl bg-[#0D1017] text-white p-6 sm:p-12 md:p-14 shadow-snow-xl border border-white/10 overflow-hidden"
        >
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#FF6B00]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-4xl space-y-6 sm:space-y-8">
            <div className="space-y-3">
              <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#9CA3AF]">
                For Organizers
              </div>
              <h3 className="text-xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-[1.15] max-w-2xl">
                Run the whole event & hackathon from one console.
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-4">
              {features.map((item) => (
                <div key={item} className="flex items-start gap-3 text-sm sm:text-base text-slate-200 font-medium">
                  <Check size={18} strokeWidth={2.75} className="text-[#FF8A33] flex-shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            {showHostActions ? (
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-6">
                <button
                  type="button"
                  onClick={() => onNavigateHost?.('top')}
                  className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm sm:text-base font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <span>Host an Event</span>
                  <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateHost?.('contact-host')}
                  className="px-3 py-2 text-center text-sm sm:text-base font-bold text-white hover:text-[#FF8A33] transition-colors cursor-pointer"
                >
                  Talk to us
                </button>
              </div>
            ) : (
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-5">
                <button
                  type="button"
                  onClick={handleOpenCallModal}
                  className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm sm:text-base font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <PhoneCall size={17} />
                  <span>Book a Call with Us</span>
                  <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                </button>

                <span className="text-xs sm:text-sm text-slate-300 font-medium text-center sm:text-left">
                  Planning a club fest or campus hackathon? Schedule a quick callback.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Book a Call Modal (Student Quick Walkthrough / Onboarding Request) */}
      {callModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setCallModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="preserve-light-surface w-full max-w-md rounded-3xl bg-white text-[#111827] border border-orange-100 shadow-2xl p-6 sm:p-7 space-y-5 animate-view-fade"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-200/80 text-[#FF6B00] flex items-center justify-center shrink-0">
                  <PhoneCall size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#111827] leading-tight">
                    Book a Call with Us
                  </h3>
                  <p className="text-xs text-[#6B7280] font-medium">
                    Pick a time and our EventHub team will reach out.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCallModalOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {callSubmitted ? (
              <div className="py-4 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={28} />
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-base font-extrabold text-[#111827]">
                    Call Request Scheduled!
                  </h4>
                  <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    We have noted your callback for{' '}
                    <span className="font-bold text-[#111827]">{formData.preferredDate}</span>{' '}
                    ({formData.timeSlot}) on{' '}
                    <span className="font-bold text-[#111827]">{formData.phone}</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCallModalOpen(false)}
                  className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm font-extrabold transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@college.edu"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                      <Calendar size={11} className="text-[#FF6B00]" />
                      <span>Preferred Date</span>
                    </label>
                    <input
                      type="date"
                      required
                      min={todayIso}
                      value={formData.preferredDate}
                      onChange={(e) => setFormData((p) => ({ ...p, preferredDate: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                      <Clock size={11} className="text-[#FF6B00]" />
                      <span>Time Slot</span>
                    </label>
                    <select
                      value={formData.timeSlot}
                      onChange={(e) => setFormData((p) => ({ ...p, timeSlot: e.target.value }))}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
                    >
                      <option value="10:00 AM – 1:00 PM">10:00 AM – 1:00 PM</option>
                      <option value="2:00 PM – 5:00 PM">2:00 PM – 5:00 PM</option>
                      <option value="5:00 PM – 8:00 PM">5:00 PM – 8:00 PM</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                    Discussion Topic
                  </label>
                  <select
                    value={formData.topic}
                    onChange={(e) => setFormData((p) => ({ ...p, topic: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
                  >
                    <option value="Club / College Event Onboarding">Club / College Event Onboarding</option>
                    <option value="Hackathon / Fest Hosting Walkthrough">Hackathon / Fest Hosting Walkthrough</option>
                    <option value="Team Registration & Support">Team Registration &amp; Support</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PhoneCall size={16} />
                  <span>Confirm Call Booking</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
