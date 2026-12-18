import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  PhoneCall,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { submitPublicInquiryApi } from '../../api/public';

export default function BookCallModal({
  isOpen,
  onClose,
  user = null,
  mode = 'book_call', // 'book_call' | 'custom_event'
  sourcePage = 'website',
}) {
  const todayIso = new Date().toISOString().split('T')[0];
  const isCustomEvent = mode === 'custom_event';

  const [formData, setFormData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    collegeName: user?.collegename || '',
    preferredDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    timeSlot: '2:00 PM – 5:00 PM',
    topic: isCustomEvent
      ? 'Build Your Custom Event / Campus Program'
      : 'Club / College Event Onboarding',
    expectedTeams: '50–150 Teams',
    message: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    setErrorMsg('');
    setFormData((prev) => ({
      ...prev,
      name: prev.name || user?.name || '',
      phone: prev.phone || user?.phone || '',
      email: prev.email || user?.email || '',
      collegeName: prev.collegeName || user?.collegename || '',
      topic: isCustomEvent
        ? 'Build Your Custom Event / Campus Program'
        : prev.topic || 'Club / College Event Onboarding',
    }));
  }, [isOpen, isCustomEvent, user?.name, user?.phone, user?.email, user?.collegename]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      await submitPublicInquiryApi({
        requestType: isCustomEvent ? 'custom_event' : 'book_call',
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        collegeName: formData.collegeName.trim(),
        preferredDate: formData.preferredDate,
        timeSlot: formData.timeSlot,
        topic: formData.topic,
        expectedTeams: isCustomEvent ? formData.expectedTeams : '',
        message: formData.message.trim(),
        sourcePage,
      });
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to book call right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[140] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => onClose?.()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="preserve-light-surface w-full max-w-lg rounded-3xl bg-white text-[#111827] border border-orange-100 shadow-2xl p-6 sm:p-7 space-y-5 animate-view-fade max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-200/80 text-[#FF6B00] flex items-center justify-center shrink-0">
              {isCustomEvent ? <Sparkles size={18} /> : <PhoneCall size={18} />}
            </div>
            <div>
              <h3 className="text-lg font-black text-[#111827] leading-tight">
                {isCustomEvent ? 'Build Your Custom Event — Book a Call' : 'Book a Call with Us'}
              </h3>
              <p className="text-xs text-[#6B7280] font-medium">
                {isCustomEvent
                  ? 'Tell us your event or hackathon goals and schedule a quick setup call.'
                  : 'Pick a time and our EventHub team will reach out.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClose?.()}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-start gap-2">
            <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {submitted ? (
          <div className="py-4 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 size={28} />
            </div>
            <div className="space-y-1.5">
              <h4 className="text-base font-extrabold text-[#111827]">
                {isCustomEvent ? 'Custom Event Call Scheduled!' : 'Call Request Scheduled!'}
              </h4>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                We have logged your booking for{' '}
                <span className="font-bold text-[#111827]">{formData.preferredDate}</span>{' '}
                ({formData.timeSlot}) on{' '}
                <span className="font-bold text-[#111827]">{formData.phone}</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onClose?.()}
              className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm font-extrabold transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                  Your Name *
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
                  Phone / WhatsApp *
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                  Email Address *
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
              <div>
                <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                  <Building2 size={11} className="text-[#FF6B00]" />
                  <span>College / Organization</span>
                </label>
                <input
                  type="text"
                  value={formData.collegeName}
                  onChange={(e) => setFormData((p) => ({ ...p, collegeName: e.target.value }))}
                  placeholder="e.g. JNNCE / Club Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                  <Calendar size={11} className="text-[#FF6B00]" />
                  <span>Preferred Date *</span>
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

            {isCustomEvent && (
              <div>
                <label className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                  <Users size={11} className="text-[#FF6B00]" />
                  <span>Expected Scale</span>
                </label>
                <select
                  value={formData.expectedTeams}
                  onChange={(e) => setFormData((p) => ({ ...p, expectedTeams: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
                >
                  <option value="15–50 Teams">15–50 Teams (Workshop / Mini Event)</option>
                  <option value="50–150 Teams">50–150 Teams (Department Hackathon / Event)</option>
                  <option value="150+ Teams / Multi-Event">150+ Teams (College-Wide Annual Event Series)</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                Discussion Topic
              </label>
              <select
                value={formData.topic}
                onChange={(e) => setFormData((p) => ({ ...p, topic: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827]"
              >
                <option value="Build Your Custom Event / Campus Program">Build Your Custom Event / Campus Program</option>
                <option value="Club / College Event Onboarding">Club / College Event Onboarding</option>
                <option value="Hackathon / Event Hosting Walkthrough">Hackathon / Event Hosting Walkthrough</option>
                <option value="Team Registration & Support">Team Registration &amp; Support</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-1">
                Event Notes / Requirements (Optional)
              </label>
              <textarea
                rows={2}
                value={formData.message}
                onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))}
                placeholder="Share your target event date, custom requirements, or questions..."
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF6B00] focus:outline-none text-sm font-medium text-[#111827] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <PhoneCall size={16} />
              <span>{submitting ? 'Booking...' : 'Confirm Call Booking'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
