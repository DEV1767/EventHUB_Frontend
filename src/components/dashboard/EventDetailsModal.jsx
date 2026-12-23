import React, { useState, useEffect } from 'react';
import { getSafeHttpUrl, getRulebookDownloadUrl } from '../../utils/safeUrl';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Users,
  Award,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowUpRight,
  Tag,
  Utensils,
  Building2,
  Mail,
  Phone,
  UploadCloud,
  ShieldCheck,
  UserCheck,
  ExternalLink,
  Share2,
  Check,
  Download
} from 'lucide-react';
import { fetchEventById } from '../../api/events';
import { isEventRegistrationClosed } from '../../utils/eventRegistration';

const CATEGORY_DEFAULT_BANNERS = {
  Hackathon: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&auto=format&fit=crop&q=80',
  Technical: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&auto=format&fit=crop&q=80',
  Workshop: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1200&auto=format&fit=crop&q=80',
  Seminar: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=1200&auto=format&fit=crop&q=80',
  Cultural: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80',
  Sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&auto=format&fit=crop&q=80',
  Other: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1200&auto=format&fit=crop&q=80',
};

export default function EventDetailsModal({
  isOpen,
  onClose,
  event,
  student,
  isRegistered = false,
  isFacultyView = false,
  hideRegister = false,
  actionLabel = '',
  onViewPass,
  onRegister,
  onAskAi,
  onShare,
}) {
  const [detailedEvent, setDetailedEvent] = useState(event || null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'rules' | 'perks'
  const [copiedLink, setCopiedLink] = useState(false);
  const [aboutExpanded, setAboutExpanded] = useState(false);

  // Fetch full event details from backend if an event id is present
  useEffect(() => {
    let isMounted = true;
    if (event) {
      setDetailedEvent(event);
      setAboutExpanded(false);
      const eventId = event._id || event.id;
      if (eventId && typeof eventId === 'string' && eventId.length === 24) {
        setIsLoadingDetails(true);
        fetchEventById(eventId)
          .then((res) => {
            if (isMounted && res?.data) {
              setDetailedEvent((prev) => ({ ...prev, ...res.data }));
            }
          })
          .catch((err) => {
            console.warn('Backend fetchEventById notice:', err.message);
          })
          .finally(() => {
            if (isMounted) setIsLoadingDetails(false);
          });
      }
    }
    return () => {
      isMounted = false;
    };
  }, [event]);

  if (!isOpen || !event) return null;

  const ev = detailedEvent || event;

  // Formatting helpers
  const formatDateTime = (dateVal) => {
    if (!dateVal) return 'TBD';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    return d.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateOnly = (dateVal) => {
    if (!dateVal) return 'TBD';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const regCount = ev.registeredCount || 0;
  const maxCap = ev.maxParticipants || 100;
  const capPercent = Math.min(100, Math.round((regCount / maxCap) * 100));

  const isTeam = ev.participationType === 'Team' || ev.isTeamEvent;
  const rawBanner = ev.banner?.url || (typeof ev.banner === 'string' && ev.banner.trim() ? ev.banner : null);
  const rawAdBanner = ev.advertisementBanner?.url || (typeof ev.advertisementBanner === 'string' && ev.advertisementBanner.trim() ? ev.advertisementBanner : null);
  const bannerUrl = rawBanner || rawAdBanner || ev.bannerUrl || ev.imageUrl || CATEGORY_DEFAULT_BANNERS[ev.category] || CATEGORY_DEFAULT_BANNERS.Hackathon;

  const organizerName =
    ev.createdBy?.name ||
    ev.organizingDepartment ||
    ev.organizer ||
    'Organising Committee';
  const organizerEmail = ev.createdBy?.email || ev.contactEmail || '';
  const organizerPhone = ev.contactPhone || '';

  const rulesList = Array.isArray(ev.rules)
    ? ev.rules
    : typeof ev.rules === 'string'
    ? [ev.rules]
    : [];

  const foodSlotsList = Array.isArray(ev.foodSlots) ? ev.foodSlots : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/60 backdrop-blur-xs animate-view-fade"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[92dvh] sm:max-h-[92vh] flex flex-col bg-white rounded-t-3xl rounded-b-none sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden sm:my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= MODAL BANNER / HEADER ================= */}
        <div className="relative w-full min-h-[170px] sm:min-h-[220px] bg-slate-900 text-white p-5 sm:p-7 flex flex-col justify-between overflow-hidden flex-shrink-0">
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt={ev.title}
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/30"></div>

          {/* Top Bar inside Header: Category Pills & Close Button */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-white text-[#FF6B00] shadow-xs">
                {ev.category || 'Campus Event'}
              </span>
              {ev.department && (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-md text-white border border-white/30">
                  {ev.department}
                </span>
              )}
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs ${
                  ev.registrationStatus === 'Open' || ev.status === 'Open for Registration'
                    ? 'bg-emerald-500 text-white'
                    : ev.registrationStatus === 'Upcoming'
                    ? 'bg-amber-400 text-slate-900'
                    : 'bg-slate-700 text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                <span>{ev.registrationStatus || ev.status || 'Active'}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={async (e) => {
                  e.stopPropagation();
                  if (onShare) {
                    onShare(ev);
                  } else {
                    const shareId = ev._id || ev.id;
                    const shareUrl = `${window.location.origin}/events/${shareId}`;
                    try {
                      await navigator.clipboard.writeText(shareUrl);
                    } catch {}
                  }
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/60 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-white/20"
                title="Copy shareable event link"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied' : 'Share'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/20 flex-shrink-0"
                title="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Title & College context */}
          <div className="relative z-10 mt-4 sm:mt-6">
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight leading-snug drop-shadow-sm">
              {ev.title}
            </h2>
            <p className="text-xs sm:text-sm text-white/90 mt-1 flex items-center gap-2 flex-wrap font-medium">
              <span>{organizerName}</span>
              {ev.collegename && (
                <>
                  <span>•</span>
                  <span>{ev.collegename}</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* ================= MODAL NAVIGATION TABS ================= */}
        <div className="flex items-center border-b border-slate-200 px-5 sm:px-7 bg-slate-50/70 flex-shrink-0">
          {[
            { id: 'overview', label: 'Event Overview', icon: FileText },
            { id: 'rules', label: 'Rules & Guidelines', icon: ShieldCheck },
            { id: 'perks', label: 'Perks & Logistics', icon: Award },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-3 sm:px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#FF6B00] text-[#FF6B00]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ================= MODAL SCROLLABLE BODY ================= */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 no-scrollbar">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-view-fade">
              {/* Event Advertisement / Official Sponsor Banner */}
              {rawAdBanner && (
                <div className="rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 p-4 sm:p-5 space-y-3 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF6B00] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Official Event Advertisement & Sponsor Partner</span>
                    </span>
                    {getSafeHttpUrl(ev.advertisementBanner?.redirectUrl) && (
                      <a
                        href={getSafeHttpUrl(ev.advertisementBanner.redirectUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-[#FF6B00] hover:text-[#EA5E00] flex items-center gap-1 hover:underline"
                      >
                        <span>Visit Partner</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <div className="rounded-xl overflow-hidden border border-slate-200/80 shadow-xs max-h-56 bg-slate-950 flex items-center justify-center">
                    <img
                      src={rawAdBanner}
                      alt="Event Advertisement Banner"
                      className="w-full h-full object-contain sm:object-cover max-h-56"
                    />
                  </div>
                </div>
              )}

              {/* Key Logistics Quick Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Event Schedule</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 leading-snug">
                    {formatDateTime(ev.startDate)}
                  </p>
                  {ev.endDate && ev.endDate !== ev.startDate && (
                    <p className="text-[10px] text-slate-500">
                      Until: {formatDateTime(ev.endDate)}
                    </p>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Venue / Location</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 leading-snug">
                    {ev.venue || 'Main Campus Hall'}
                  </p>
                  <p className="text-[10px] text-slate-500">Entry: Gate 1 Verification</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1 sm:col-span-2 lg:col-span-1">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px] font-semibold">
                    <Users className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Participation Format</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900 leading-snug">
                    {isTeam
                      ? `Team Event (${ev.teamSize?.min || 2}–${ev.teamSize?.max || 4} Members)`
                      : 'Individual Participant'}
                  </p>
                  <p className="text-[10px] font-semibold text-emerald-600">
                    {ev.registrationFee === 0 || !ev.registrationFee
                      ? 'Free Registration'
                      : `Registration Fee: ₹${ev.registrationFee}`}
                  </p>
                  {ev.submissionSettings?.isRequired && Number(ev.submissionSettings?.finalParticipationFee) > 0 && (
                    <p className="text-[10px] font-bold text-[#FF6B00]">
                      PPT / Final Fee: ₹{ev.submissionSettings.finalParticipationFee} (after shortlist)
                    </p>
                  )}
                </div>
              </div>

              {/* Capacity & Registration Progress */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-[#FF6B00]" />
                    <span>Capacity & Enrollment</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {regCount} / {maxCap} Seats Registered ({capPercent}%)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-[#FF6B00] rounded-full transition-all duration-500"
                    style={{ width: `${capPercent}%` }}
                  ></div>
                </div>
                {ev.registrationEndDate && (
                  <p className="text-[11px] text-slate-500 flex items-center gap-1 pt-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>Registration closes on {formatDateOnly(ev.registrationEndDate)}</span>
                  </p>
                )}
              </div>

              {/* Event Prizes & Participation Rewards */}
              {(() => {
                const rawTiers =
                  Array.isArray(ev.prizes?.tiers) && ev.prizes.tiers.length > 0
                    ? ev.prizes.tiers
                    : [
                        (Number(ev.prizes?.first) || 0) > 0 && { label: '1st Prize', amount: Number(ev.prizes.first), rewardNote: '' },
                        (Number(ev.prizes?.second) || 0) > 0 && { label: '2nd Prize', amount: Number(ev.prizes.second), rewardNote: '' },
                        (Number(ev.prizes?.third) || 0) > 0 && { label: '3rd Prize', amount: Number(ev.prizes.third), rewardNote: '' },
                      ].filter(Boolean);
                const otherRewardNote = (ev.prizes?.otherNote || '').trim();
                const poolTotal = rawTiers.reduce((s, t) => s + (Number(t.amount) || 0), 0);

                if (rawTiers.length === 0 && !otherRewardNote) return null;

                return (
                  <div className="p-4 rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/70 via-white to-orange-50/50 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-[#FF6B00]" />
                        <span>Prizes &amp; Rewards</span>
                      </h3>
                      {poolTotal > 0 && (
                        <span className="text-[11px] font-mono font-bold text-[#FF6B00] bg-white px-2.5 py-0.5 rounded-full border border-orange-200">
                          Pool: ₹{poolTotal.toLocaleString()}
                        </span>
                      )}
                    </div>

                    {rawTiers.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {rawTiers.map((tier, tIdx) => (
                          <div
                            key={`${tier.label}-${tIdx}`}
                            className="p-3 rounded-xl bg-white border border-amber-200/80 shadow-2xs flex flex-col justify-between gap-1"
                          >
                            <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B00]">
                              {tIdx === 0 ? '🥇 ' : tIdx === 1 ? '🥈 ' : tIdx === 2 ? '🥉 ' : '🏆 '}
                              {tier.label}
                            </span>
                            {Number(tier.amount) > 0 && (
                              <span className="text-sm font-black font-mono text-slate-900">
                                ₹{Number(tier.amount).toLocaleString()}
                              </span>
                            )}
                            {tier.rewardNote && (
                              <span className="text-[11px] text-slate-600 font-medium">
                                {tier.rewardNote}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {otherRewardNote && (
                      <div className="px-3 py-2 rounded-xl bg-white/90 border border-orange-200/70 text-xs text-slate-700 flex items-start gap-2">
                        <Award className="w-3.5 h-3.5 text-[#FF6B00] flex-shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-900">All Participants:</strong> {otherRewardNote}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Event Description (~5,000-word capable with clean expand/collapse) */}
              {(() => {
                const aboutText = ev.description || 'No detailed description provided for this campus event.';
                const wordCount = aboutText.trim() ? aboutText.trim().split(/\s+/).length : 0;
                const isLongAbout = aboutText.length > 750;
                const visibleAbout =
                  isLongAbout && !aboutExpanded
                    ? `${aboutText.slice(0, 750).trimEnd()}...`
                    : aboutText;

                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        About The Event
                      </h3>
                      {wordCount > 100 && (
                        <span className="text-[10px] font-mono text-slate-400">
                          {wordCount.toLocaleString()} words
                        </span>
                      )}
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50/60 border border-slate-200/70 text-slate-700 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line break-words">
                      {visibleAbout}
                      {isLongAbout && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200/70">
                          <button
                            type="button"
                            onClick={() => setAboutExpanded((prev) => !prev)}
                            className="text-xs font-bold text-[#FF6B00] hover:text-[#EA5E00] hover:underline cursor-pointer"
                          >
                            {aboutExpanded
                              ? 'Show Less'
                              : `Read Full About (${wordCount.toLocaleString()} words)`}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Tags & Eligibility */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Tag className="w-3.5 h-3.5 text-slate-400" />
                  {Array.isArray(ev.tags) && ev.tags.length > 0 ? (
                    ev.tags.map((tag, tIdx) => (
                      <span
                        key={tIdx}
                        className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200"
                      >
                        #{tag}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">#CampusLife #EventHub</span>
                  )}
                </div>

                <div className="text-xs text-slate-600 font-medium">
                  Eligibility:{' '}
                  <span className="font-semibold text-slate-800">
                    {ev.eligibility || 'Open to all verified college students'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RULES & GUIDELINES */}
          {activeTab === 'rules' && (
            <div className="space-y-5 animate-view-fade">
              {(ev.rulebookDocument?.url || ev.raw?.rulebookDocument?.url) && (
                <div className="p-3.5 rounded-2xl bg-orange-50/80 border border-orange-200 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900">Official Event Rulebook</div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {(ev.rulebookDocument || ev.raw?.rulebookDocument)?.originalName || 'Rulebook PDF'}
                      </div>
                    </div>
                  </div>
                  <a
                    href={getRulebookDownloadUrl(
                      ev.rulebookDocument?.url || ev.raw?.rulebookDocument?.url,
                      ev.id || ev._id || ev.raw?._id
                    )}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="px-3.5 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </a>
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Event Guidelines & Rules
                </h3>
                {rulesList.length > 0 ? (
                  <div className="space-y-2">
                    {rulesList.map((rule, rIdx) => (
                      <div
                        key={rIdx}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-xs text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{rule}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
                    Standard campus code of conduct applies. Please carry your valid student ID card.
                  </div>
                )}
              </div>

              {/* Registration Instructions */}
              {ev.registrationInstructions && (
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-amber-800 text-xs font-bold">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Special Instructions</span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed whitespace-pre-line">
                    {ev.registrationInstructions}
                  </p>
                </div>
              )}

              {/* Terms and Conditions */}
              {ev.termsAndConditions && (
                <div className="space-y-1 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-700">Terms & Conditions</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed whitespace-pre-line">
                    {ev.termsAndConditions}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PERKS & LOGISTICS */}
          {activeTab === 'perks' && (
            <div className="space-y-5 animate-view-fade">
              {/* Perks Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Certificate */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
                    <div className="w-7 h-7 rounded-lg bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                      <Award className="w-4 h-4" />
                    </div>
                    <span>Certificate Status</span>
                  </div>
                  <p className="text-xs text-slate-700 font-medium">
                    {ev.certificate?.isProvided !== false
                      ? `Official ${ev.certificate?.type || 'Participation'} Certificate provided to all verified attendees.`
                      : 'No certificate specified for this event.'}
                  </p>
                </div>

                {/* Meals & Refreshments */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
                    <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                      <Utensils className="w-4 h-4" />
                    </div>
                    <span>Meals & Refreshments</span>
                  </div>
                  <p className="text-xs text-slate-700 font-medium">
                    {ev.isMealDistributionEnabled
                      ? 'Complimentary event refreshments and meal distribution enabled via badge scanning.'
                      : 'No food distribution scheduled for this event.'}
                  </p>
                  {foodSlotsList.length > 0 && (
                    <div className="pt-1 space-y-1">
                      {foodSlotsList.map((slot, sIdx) => (
                        <div
                          key={sIdx}
                          className="text-[10.5px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200 flex justify-between"
                        >
                          <span>{slot.name}</span>
                          <span>
                            {slot.startTime} – {slot.endTime}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Submission Requirements */}
                {ev.submissionSettings?.isRequired && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 sm:col-span-2 min-w-0 overflow-hidden">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
                      <div className="w-7 h-7 rounded-lg bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                        <UploadCloud className="w-4 h-4" />
                      </div>
                      <span>Project Submission Required (Google Drive Link Only)</span>
                    </div>
                    <p className="text-xs text-slate-700 break-words [overflow-wrap:anywhere] whitespace-pre-line">
                      {ev.submissionSettings.organiserNote || ev.submissionSettings.facultyNote ||
                        'Google Drive presentation link must be submitted by team lead.'}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {Number(ev.registrationFee) > 0
                        ? 'Unlocks after registration payment verification'
                        : 'Submit Google Drive link (Anyone with link can view)'}
                    </p>
                  </div>
                )}
              </div>

              {/* Faculty & Coordinator Contact Card */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Organizer Contact Information
                </h4>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-orange-100 text-[#FF6B00] font-bold text-xs flex items-center justify-center flex-shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{organizerName}</p>
                      <p className="text-[11px] text-slate-500">{ev.collegename || 'EventHub Campus'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    {organizerEmail && (
                      <a
                        href={`mailto:${organizerEmail}`}
                        className="flex items-center gap-1.5 text-xs text-[#FF6B00] hover:underline"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>{organizerEmail}</span>
                      </a>
                    )}
                    {organizerPhone && (
                      <a
                        href={`tel:${organizerPhone}`}
                        className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{organizerPhone}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Appointed Student Coordinators */}
              {Array.isArray(ev.coordinators) && ev.coordinators.length > 0 && (
                <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Student Coordinators ({ev.coordinators.length})
                    </h4>
                    <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Active
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ev.coordinators.map((c, cIdx) => (
                      <div
                        key={c._id || cIdx}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2.5 text-xs"
                      >
                        <div className="w-7 h-7 rounded-lg bg-black overflow-hidden flex items-center justify-center flex-shrink-0">
                          <img
                            src={
                              c.profilePicture?.url ||
                              (typeof c.profilePicture === 'string' ? c.profilePicture : '') ||
                              c.avatar ||
                              '/default-avatar.png'
                            }
                            alt={c.name || 'Student Coordinator'}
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
                          <p className="text-[10.5px] text-slate-500 font-mono truncate">
                            {c.email || c.department || ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Assigned Event Mentors (Monitoring Team) */}
              {Array.isArray(ev.mentors) && ev.mentors.length > 0 && (
                <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Event Mentors &amp; Monitors ({ev.mentors.length})
                    </h4>
                    <span className="text-[10px] text-[#FF6B00] font-semibold bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200">
                      Monitoring
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ev.mentors.map((m, mIdx) => (
                      <div
                        key={m._id || m.email || mIdx}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-2.5 text-xs"
                      >
                        <div className="w-7 h-7 rounded-lg bg-black overflow-hidden flex items-center justify-center flex-shrink-0">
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
                          <p className="text-[10.5px] text-slate-500 font-mono truncate">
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

        {/* ================= MODAL BOTTOM FOOTER BAR ================= */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50/90 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onAskAi?.(ev);
            }}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
          >
            <Sparkles className="w-4 h-4 text-[#FF6B00]" />
            <span>Ask Campus AI Assistant</span>
          </button>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              Close
            </button>
            {isRegistered ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewPass?.(ev);
                }}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs hover:shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>View Registration</span>
              </button>
            ) : !hideRegister && onRegister ? (
              !(isFacultyView || ['organiser', 'faculty', 'admin'].includes(student?.role)) &&
              !actionLabel &&
              isEventRegistrationClosed(ev) ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-xs font-bold flex items-center justify-center cursor-not-allowed"
                >
                  <span>Closed</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRegister?.(ev);
                  }}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold shadow-xs hover:shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {actionLabel ||
                      (isFacultyView || ['organiser', 'faculty', 'admin'].includes(student?.role)
                        ? 'Edit Event'
                        : isTeam
                          ? 'Register Team'
                          : 'Register Now')}
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              )
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
