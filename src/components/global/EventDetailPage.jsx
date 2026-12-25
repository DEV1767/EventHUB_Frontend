import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  MapPin,
  Users,
  Clock,
  ShieldCheck,
  Award,
  Sparkles,
  CheckCircle2,
  Share2,
  Check,
  FileText,
  UtensilsCrossed,
  Tag,
  UserCheck,
  Download,
  Building2
} from 'lucide-react';
import GlobalNavBar from './GlobalNavBar';
import GlobalWatermarkFooter from './GlobalWatermarkFooter';
import StudentRagChat from '../dashboard/StudentRagChat';
import TeamRegistrationModal from '../dashboard/TeamRegistrationModal';
import NormalLoader from './EventHubLoader';
import { fetchEventById } from '../../api/events';
import { isEventRegistrationClosed, isUserCoordinatorForEvent } from '../../utils/eventRegistration';
import { getRulebookDownloadUrl } from '../../utils/safeUrl';

export default function EventDetailPage({
  event,
  isLoading = false,
  user = null,
  isRegistered = false,
  onBack,
  onOpenAuth,
  onOpenDashboard,
  onOpenInfoPage,
  onOpenPricing,
  onLogout,
  onRegisterRequireAuth,
  onRegistrationSuccess,
  onShareEvent,
}) {
  const [detailedEvent, setDetailedEvent] = useState(event || null);
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [ragChatOpen, setRagChatOpen] = useState(false);
  const [regModalOpen, setRegModalOpen] = useState(false);

  const isFacultyUser = Boolean(
    user && ['organiser', 'faculty', 'admin'].includes(user.role)
  );

  useEffect(() => {
    let isMounted = true;
    setAboutExpanded(false);
    if (event) {
      setDetailedEvent(event);
      const eventId = event._id || event.id;
      if (eventId && typeof eventId === 'string' && eventId.length === 24) {
        setIsFetchingDetails(true);
        fetchEventById(eventId)
          .then((res) => {
            if (isMounted && res?.data) {
              setDetailedEvent((prev) => ({ ...prev, ...res.data }));
            }
          })
          .catch(() => {})
          .finally(() => {
            if (isMounted) setIsFetchingDetails(false);
          });
      }
    } else {
      setDetailedEvent(null);
    }
    return () => {
      isMounted = false;
    };
  }, [event?._id, event?.id]);

  const handleDetailNav = (sectionId) => {
    if (sectionId === 'pricing' && onOpenPricing) {
      onOpenPricing();
      return;
    }
    onBack?.();
  };

  if ((isLoading || isFetchingDetails) && !detailedEvent) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFF3E6] via-[#FFFAF5] to-[#FFF5EB] flex flex-col">
        <GlobalNavBar
          user={user}
          onOpenAuth={onOpenAuth}
          onNavigateSection={handleDetailNav}
          onOpenDashboard={onOpenDashboard}
          onLogout={onLogout}
        />
        <div className="flex-1 flex items-center justify-center pt-10">
          <NormalLoader label="Loading event page..." />
        </div>
      </div>
    );
  }

  if (!detailedEvent) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFF3E6] via-[#FFFAF5] to-[#FFF5EB] flex flex-col">
        <GlobalNavBar
          user={user}
          onOpenAuth={onOpenAuth}
          onNavigateSection={handleDetailNav}
          onOpenDashboard={onOpenDashboard}
          onLogout={onLogout}
        />
        <div className="flex-1 flex flex-col items-center justify-center p-6 pt-12 text-center space-y-4">
          <h2 className="text-xl font-black text-slate-900">Event Not Found</h2>
          <p className="text-sm text-slate-600 max-w-md">
            This event link may have expired or been removed by the organiser.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="px-5 py-2.5 rounded-full bg-[#FF6B00] hover:bg-[#E65100] text-white text-sm font-bold cursor-pointer"
          >
            Browse Home
          </button>
        </div>
      </div>
    );
  }

  const ev = detailedEvent.raw || detailedEvent;
  const eventId = ev._id || ev.id;
  const isEventCoordinator = isUserCoordinatorForEvent(ev, user);
  const rawBanner = ev.banner?.url || (typeof ev.banner === 'string' ? ev.banner : '') || ev.bannerUrl;
  const isTeam = ev.participationType === 'Team' || ev.isTeamEvent;
  const regCount = ev.registeredCount || 0;
  const maxCap = ev.maxParticipants || 100;
  const capPercent = Math.min(100, Math.round((regCount / maxCap) * 100));

  const formatDate = (dateVal) => {
    if (!dateVal) return 'TBA';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return String(dateVal);
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(dateVal);
    }
  };

  const formatDateOnly = (dateVal) => {
    if (!dateVal) return '';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return String(dateVal);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return String(dateVal);
    }
  };

  const organizerName =
    (typeof ev.createdBy === 'object' ? ev.createdBy?.name : null) ||
    ev.organizer ||
    ev.organizingDepartment ||
    'Campus Event Organiser';

  const handleShareClick = async () => {
    if (onShareEvent) {
      await onShareEvent(ev);
    } else if (eventId) {
      const shareUrl = `${window.location.origin}/events/${eventId}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {}
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handlePrimaryRegisterClick = () => {
    if (!user) {
      onRegisterRequireAuth?.(ev);
      return;
    }
    if (isFacultyUser) {
      onOpenDashboard?.();
      return;
    }
    if (isEventCoordinator) {
      return;
    }
    if (isRegistered) {
      onOpenDashboard?.();
      return;
    }
    setRegModalOpen(true);
  };

  // Prizes resolution
  const prizeTiers =
    Array.isArray(ev.prizes?.tiers) && ev.prizes.tiers.length > 0
      ? ev.prizes.tiers
      : [
          (Number(ev.prizes?.first) || 0) > 0 && { label: '1st Prize', amount: Number(ev.prizes.first), rewardNote: '' },
          (Number(ev.prizes?.second) || 0) > 0 && { label: '2nd Prize', amount: Number(ev.prizes.second), rewardNote: '' },
          (Number(ev.prizes?.third) || 0) > 0 && { label: '3rd Prize', amount: Number(ev.prizes.third), rewardNote: '' },
        ].filter(Boolean);
  const prizeOtherNote = (ev.prizes?.otherNote || '').trim();
  const prizePoolTotal = prizeTiers.reduce((s, t) => s + (Number(t.amount) || 0), 0);

  // About text resolution (~5,000-word capable)
  const aboutText = ev.description || 'No detailed description provided for this campus event.';
  const aboutWordCount = aboutText.trim() ? aboutText.trim().split(/\s+/).length : 0;
  const isLongAbout = aboutText.length > 1500;
  const visibleAbout =
    isLongAbout && !aboutExpanded ? `${aboutText.slice(0, 1500).trimEnd()}...` : aboutText;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF3E6] via-[#FFFAF5] to-[#FFF5EB] text-[#111827] flex flex-col font-sans selection:bg-[#FFF7ED] selection:text-[#FF6B00] w-full max-w-[100vw] overflow-x-clip">
      <GlobalNavBar
        user={user}
        onOpenAuth={onOpenAuth}
        onNavigateSection={handleDetailNav}
        onOpenDashboard={onOpenDashboard}
        onLogout={onLogout}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-16 space-y-6">
        {/* Top Utility Bar (aligned edge-to-edge with hero & grid) */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onBack?.()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#FFF7ED] border border-[#E5E7EB] hover:border-orange-200 text-xs sm:text-sm font-semibold text-slate-700 hover:text-[#FF6B00] shadow-xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Events</span>
          </button>

          <button
            type="button"
            onClick={handleShareClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-[#FFF7ED] border border-[#E5E7EB] hover:border-orange-200 text-xs sm:text-sm font-bold text-[#111827] hover:text-[#FF6B00] shadow-xs transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Share2 className="w-4 h-4 text-[#FF6B00]" />
            )}
            <span>{copiedLink ? 'Link Copied!' : 'Share Event'}</span>
          </button>
        </div>

        {/* Main 2-Column Split Layout (Poster + Title/Content on left, Action Card right beside it from top!) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (8 COLS): POSTER, TITLE, PRIZES, ABOUT, RULES, LOGISTICS, TEAM */}
          <div className="lg:col-span-8 space-y-6">
            {/* Crisp Unobstructed Poster Card + Clean Title Strip */}
            <div className="w-full rounded-3xl overflow-hidden border border-[#E5E7EB] bg-white shadow-snow">
              {rawBanner && (
                <div className="w-full bg-slate-950 overflow-hidden">
                  <img
                    src={rawBanner}
                    alt={ev.title}
                    className="w-full h-auto max-h-[440px] object-contain mx-auto block"
                  />
                </div>
              )}

              <div className="p-5 sm:p-7 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FF6B00] text-white">
                    {ev.category || 'Campus Event'}
                  </span>
                  {ev.department && (
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5]">
                      {ev.department}
                    </span>
                  )}
                  {isEventRegistrationClosed(ev) ? (
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200 inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                      Closed
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {ev.registrationStatus || ev.status || 'Open'}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0F172A] tracking-tight leading-tight">
                  {ev.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm text-[#4B5563] font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#FF6B00]" />
                    <span>{organizerName}{ev.collegename ? ` • ${ev.collegename}` : ''}</span>
                  </span>
                  {ev.eligibility && (
                    <span className="inline-flex items-center gap-1.5 text-slate-600">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>{ev.eligibility}</span>
                    </span>
                  )}
                </div>

                {/* Mobile-only Quick Facts + Register CTA (right at the top on phones!) */}
                <div className="lg:hidden pt-3 mt-1 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center gap-2 flex-wrap text-xs">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-700">
                      <Calendar className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>{formatDateOnly(ev.startDate || ev.dateStr)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-bold text-emerald-700">
                      {!ev.registrationFee || Number(ev.registrationFee) === 0
                        ? 'Free'
                        : `Reg: ₹${ev.registrationFee}`}
                    </span>
                    {ev.submissionSettings?.isRequired && Number(ev.submissionSettings?.finalParticipationFee) > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 font-bold text-[#FF6B00]">
                        Final: ₹{ev.submissionSettings.finalParticipationFee}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 font-mono font-semibold text-slate-600">
                      {regCount}/{maxCap} spots
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isFacultyUser ? (
                      <button
                        type="button"
                        onClick={onOpenDashboard}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>Manage Event</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    ) : isRegistered ? (
                      <button
                        type="button"
                        onClick={onOpenDashboard}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>View Hall Pass</span>
                      </button>
                    ) : isEventCoordinator ? (
                      <button
                        type="button"
                        disabled
                        className="flex-1 py-2.5 px-4 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-extrabold cursor-not-allowed"
                      >
                        Coordinator · Cannot Register
                      </button>
                    ) : isEventRegistrationClosed(ev) ? (
                      <button
                        type="button"
                        disabled
                        className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-xs font-extrabold cursor-not-allowed"
                      >
                        Closed
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePrimaryRegisterClick}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#F97316] text-white text-xs font-extrabold shadow-orange-glow flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>{isTeam ? 'Register Team' : 'Register Now'}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setRagChatOpen(true)}
                      className="px-3.5 py-2.5 rounded-xl border border-orange-200 bg-[#FFF7ED] text-[#FF6B00] text-xs font-bold flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                      title="Ask EventHub AI"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ask AI</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Prizes & Participant Rewards */}
            {(prizeTiers.length > 0 || prizeOtherNote) && (
              <div className="p-6 sm:p-7 rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/50 shadow-snow space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#FF6B00]" />
                    <span>Prizes &amp; Rewards</span>
                  </h2>
                  {prizePoolTotal > 0 && (
                    <span className="text-xs sm:text-sm font-mono font-bold text-[#FF6B00] bg-white px-3 py-1 rounded-full border border-orange-200 shadow-2xs">
                      Total Pool: ₹{prizePoolTotal.toLocaleString()}
                    </span>
                  )}
                </div>

                {prizeTiers.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {prizeTiers.map((tier, idx) => (
                      <div
                        key={`${tier.label}-${idx}`}
                        className="p-4 rounded-2xl bg-white border border-amber-200/80 shadow-2xs flex flex-col justify-between gap-1.5"
                      >
                        <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B00]">
                          {idx === 0 ? '🥇 ' : idx === 1 ? '🥈 ' : idx === 2 ? '🥉 ' : '🏆 '}
                          {tier.label}
                        </span>
                        {Number(tier.amount) > 0 && (
                          <span className="text-lg sm:text-xl font-black font-mono text-slate-900">
                            ₹{Number(tier.amount).toLocaleString()}
                          </span>
                        )}
                        {tier.rewardNote && (
                          <span className="text-xs text-slate-600 font-medium">
                            {tier.rewardNote}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {prizeOtherNote && (
                  <div className="p-3.5 rounded-2xl bg-white border border-orange-200/80 text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
                    <Award className="w-4 h-4 text-[#FF6B00] flex-shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-900">For All Participants:</strong> {prizeOtherNote}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* About The Event (~5,000 words capable) */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E7EB] shadow-snow space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#FF6B00]" />
                  <span>About The Event</span>
                </h2>
                {aboutWordCount > 100 && (
                  <span className="text-[11px] font-mono text-slate-400">
                    {aboutWordCount.toLocaleString()} words
                  </span>
                )}
              </div>
              <div className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line break-words">
                {visibleAbout}
              </div>
              {isLongAbout && (
                <button
                  type="button"
                  onClick={() => setAboutExpanded((prev) => !prev)}
                  className="text-xs sm:text-sm font-bold text-[#FF6B00] hover:underline cursor-pointer pt-1"
                >
                  {aboutExpanded ? 'Show Less' : `Read Full Description (${aboutWordCount.toLocaleString()} words)`}
                </button>
              )}
            </div>

            {/* Official Rules & Guidelines */}
            {ev.rulesVisible !== false && Array.isArray(ev.rules) && ev.rules.length > 0 && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E7EB] shadow-snow space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
                    <span>Official Rules &amp; Guidelines</span>
                  </h2>
                  <span className="text-xs font-mono text-slate-500">
                    {ev.rules.length} {ev.rules.length === 1 ? 'Rule' : 'Rules'}
                  </span>
                </div>
                <ol className="space-y-3">
                  {ev.rules.map((rule, idx) => (
                    <li
                      key={idx}
                      className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3 text-sm text-slate-700"
                    >
                      <span className="w-6 h-6 rounded-full bg-orange-100 text-[#FF6B00] font-bold font-mono text-xs flex items-center justify-center flex-shrink-0">
                        {idx + 1}
                      </span>
                      <span className="leading-relaxed">{rule}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Submission, Perks & Meals */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E7EB] shadow-snow space-y-5">
              <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-slate-800 pb-2 border-b border-slate-100">
                Perks, Submissions &amp; Logistics
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5 min-w-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
                      Project / Pitch Submission
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 font-bold text-slate-700 flex-shrink-0">
                      {ev.submissionSettings?.isRequired ? 'Mandatory (Drive)' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed break-words [overflow-wrap:anywhere] whitespace-pre-line">
                    {ev.submissionSettings?.organiserNote || ev.submissionSettings?.facultyNote || 'Share project concept / PPT presentation via Google Drive link.'}
                  </p>
                  {(ev.submissionSettings?.demoDocument?.url || ev.rulebookDocument?.url) && (
                    <div className="flex items-center gap-2 flex-wrap pt-2">
                      {ev.submissionSettings?.demoDocument?.url && (
                        <a
                          href={ev.submissionSettings.demoDocument.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-xs font-bold text-[#FF6B00] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Demo Template</span>
                        </a>
                      )}
                      {ev.rulebookDocument?.url && (
                        <a
                          href={getRulebookDownloadUrl(ev.rulebookDocument.url, ev._id || ev.id)}
                          target="_blank"
                          rel="noreferrer"
                          download
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-700 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Rulebook PDF</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#FF6B00]" />
                    Official Certification
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {ev.certificate?.isProvided !== false
                      ? `Verified ${ev.certificate?.type || 'Participation'} Certificates issued to confirmed attendees.`
                      : 'Certificates as per department guidelines.'}
                  </p>
                </div>
              </div>

              {Array.isArray(ev.foodSlots) && ev.foodSlots.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <UtensilsCrossed className="w-4 h-4 text-[#FF6B00]" />
                      Complimentary Meal &amp; Refreshment Tokens
                    </span>
                    <span className="text-[11px] font-mono text-emerald-700 font-semibold">
                      QR Pass Linked
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {ev.foodSlots.map((slot, sIdx) => (
                      <div
                        key={slot.slotId || sIdx}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <p className="font-bold text-slate-900">{slot.name}</p>
                        <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {slot.startTime} – {slot.endTime}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(ev.tags) && ev.tags.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
                  <Tag className="w-3.5 h-3.5 text-slate-400" />
                  {ev.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Coordinators & Assigned Mentors (Monitors) */}
            {((Array.isArray(ev.coordinators) && ev.coordinators.length > 0) ||
              (Array.isArray(ev.mentors) && ev.mentors.length > 0)) && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E7EB] shadow-snow space-y-6">
                {Array.isArray(ev.coordinators) && ev.coordinators.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-800">
                      Student Coordinators ({ev.coordinators.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ev.coordinators.map((c, idx) => (
                        <div
                          key={c._id || idx}
                          className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3 text-xs"
                        >
                          <div className="w-9 h-9 rounded-xl bg-black overflow-hidden flex-shrink-0">
                            <img
                              src={
                                c.profilePicture?.url ||
                                (typeof c.profilePicture === 'string' ? c.profilePicture : '') ||
                                c.avatar ||
                                '/default-avatar.png'
                              }
                              alt={c.name || 'Coordinator'}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/default-avatar.png';
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {c.name || 'Student Coordinator'}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500 truncate">
                              {c.email || c.department || ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(ev.mentors) && ev.mentors.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-800">
                      Event Mentors &amp; Monitors ({ev.mentors.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ev.mentors.map((m, idx) => (
                        <div
                          key={m._id || m.email || idx}
                          className="p-3 rounded-2xl bg-orange-50/40 border border-orange-200/80 flex items-center gap-3 text-xs"
                        >
                          <div className="w-9 h-9 rounded-xl bg-black overflow-hidden flex-shrink-0">
                            <img
                              src={
                                m.userId?.profilePicture?.url ||
                                (typeof m.userId?.profilePicture === 'string' ? m.userId.profilePicture : '') ||
                                '/default-avatar.png'
                              }
                              alt={m.name || 'Mentor'}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = '/default-avatar.png';
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {m.name || 'Event Mentor'}
                            </p>
                            <p className="text-[11px] font-mono text-slate-600 truncate">
                              {m.expertise || 'Project & Track Mentor'}
                              {m.department ? ` • ${m.department}` : ''}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT STICKY SIDEBAR (4 COLS): SCHEDULE, CAPACITY & REGISTER CTA */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-5">
            <div className="p-6 rounded-3xl bg-white border border-[#E5E7EB] shadow-snow-xl space-y-5">
              {/* Primary CTA (desktop sidebar — mobile CTA sits at top right below title) */}
              <div className="hidden lg:block space-y-3">
                {isFacultyUser ? (
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="w-full py-3.5 px-5 rounded-2xl bg-slate-900 hover:bg-black text-white text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <span>Manage in Organiser Dashboard</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                ) : isRegistered ? (
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Registered • View Hall Pass</span>
                  </button>
                ) : isEventCoordinator ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3.5 px-5 rounded-2xl bg-amber-50 text-amber-800 border border-amber-200 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <span>Assigned Coordinator · Cannot Participate</span>
                  </button>
                ) : isEventRegistrationClosed(ev) ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3.5 px-5 rounded-2xl bg-slate-100 text-slate-500 border border-slate-200 text-sm sm:text-base font-extrabold flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <span>Closed</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePrimaryRegisterClick}
                    className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#F97316] hover:from-[#E65100] hover:to-[#FF6B00] text-white text-sm sm:text-base font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isTeam ? 'Register Team' : 'Register Now'}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setRagChatOpen(true)}
                  className="w-full py-3 px-4 rounded-2xl border border-slate-200 hover:border-orange-200 bg-[#FFF7ED]/70 hover:bg-[#FFF7ED] text-[#111827] hover:text-[#FF6B00] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#FF6B00]" />
                  <span>Ask EventHub AI Assistant</span>
                </button>
              </div>

              {/* Key Logistics Breakdown (balanced 2-col tiles on tablet/phone, clean vertical stack on desktop) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3 pt-0 lg:pt-4 lg:border-t lg:border-slate-100 text-xs sm:text-sm">
                <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200/80 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Schedule</p>
                    <p className="font-bold text-slate-900 mt-0.5 leading-snug">{formatDate(ev.startDate || ev.dateStr)}</p>
                    {ev.endDate && (
                      <p className="text-[11px] text-slate-500 mt-0.5">Until {formatDate(ev.endDate)}</p>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200/80 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Venue</p>
                    <p className="font-bold text-slate-900 mt-0.5 leading-snug">{ev.venue || 'Main Campus Hall'}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{ev.gate || 'Gate 1 Verification'}</p>
                  </div>
                </div>

                <div className="sm:col-span-2 lg:col-span-1 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200/80 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Format &amp; Fee</p>
                    <p className="font-bold text-slate-900 leading-snug">
                      {isTeam
                        ? `Team (${ev.teamSize?.min || 2}–${ev.teamSize?.max || 4} Members)`
                        : 'Individual Entry'}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                        {!ev.registrationFee || Number(ev.registrationFee) === 0
                          ? 'Free Registration'
                          : `Reg: ₹${ev.registrationFee}`}
                      </span>
                      {ev.submissionSettings?.isRequired && Number(ev.submissionSettings?.finalParticipationFee) > 0 && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-[#FF6B00] border border-orange-200 whitespace-nowrap">
                          Final: ₹{ev.submissionSettings.finalParticipationFee} (if shortlisted)
                        </span>
                      )}
                    </div>
                    {ev.submissionSettings?.isRequired && (
                      <p className="text-[11px] text-slate-500 leading-snug">
                        {Number(ev.registrationFee) > 0
                          ? 'PPT link unlocks after payment verification.'
                          : 'PPT submission required for shortlisting.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Capacity Progress */}
              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/70 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Enrollment</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {regCount} / {maxCap} ({capPercent}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white border border-slate-200/80 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-[#FF6B00] rounded-full transition-all"
                    style={{ width: `${capPercent}%` }}
                  />
                </div>
                {ev.registrationEndDate && (
                  <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-0.5">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>Closes on <strong className="text-slate-700">{formatDateOnly(ev.registrationEndDate)}</strong></span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <GlobalWatermarkFooter onOpenInfoPage={onOpenInfoPage} />

      {/* Direct Team Registration Modal when clicking Register on this dedicated Event Page */}
      {regModalOpen && user && !isFacultyUser && (
        <TeamRegistrationModal
          isOpen={regModalOpen}
          onClose={() => setRegModalOpen(false)}
          event={ev}
          student={user}
          onRegisterSuccess={(newTeam) => {
            setRegModalOpen(false);
            onRegistrationSuccess?.(newTeam);
          }}
        />
      )}

      {/* Grounded AI Assistant scoped to this Event */}
      <StudentRagChat
        isOpen={ragChatOpen}
        onToggle={() => setRagChatOpen(!ragChatOpen)}
        activeEvent={ev}
        onClearActiveEvent={() => {}}
        student={user}
      />
    </div>
  );
}
