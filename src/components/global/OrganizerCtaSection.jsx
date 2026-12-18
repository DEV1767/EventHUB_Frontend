import React, { useState } from 'react';
import {
  Check,
  ArrowRight,
  Compass,
  PhoneCall,
} from 'lucide-react';
import BookCallModal from './BookCallModal';

export default function OrganizerCtaSection({
  user = null,
  onNavigateHost,
  showHostActions = true
}) {
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [callMode, setCallMode] = useState('book_call');

  const handleOpenCallModal = (mode = 'book_call') => {
    setCallMode(mode);
    setCallModalOpen(true);
  };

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
              <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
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
                  onClick={() => handleOpenCallModal('custom_event')}
                  className="px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm sm:text-base font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PhoneCall size={16} className="text-[#FF8A33]" />
                  <span>Build Custom Event · Book a Call</span>
                </button>
              </div>
            ) : (
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-5">
                <button
                  type="button"
                  onClick={() => handleOpenCallModal('book_call')}
                  className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm sm:text-base font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 group cursor-pointer"
                >
                  <PhoneCall size={17} />
                  <span>Book a Call with Us</span>
                  <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                </button>

                <span className="text-xs sm:text-sm text-slate-300 font-medium text-center sm:text-left">
                  Planning a club event or campus hackathon? Schedule a quick callback.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <BookCallModal
        isOpen={callModalOpen}
        onClose={() => setCallModalOpen(false)}
        user={user}
        mode={callMode}
        sourcePage="home_cta"
      />
    </section>
  );
}
