import React, { useState, useRef, useEffect } from 'react';
import {
  Calendar,
  MapPin,
  Users,
  IndianRupee,
  Sparkles,
  ArrowRight,
  Share2,
  Check,
  Search,
  Eye,
  Building2,
  SlidersHorizontal,
  ChevronDown,
  Download,
  X
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import { EventCardSkeleton } from './EventHubLoader';
import { getEffectiveEventStatus, isEventRegistrationClosed, isUserCoordinatorForEvent } from '../../utils/eventRegistration';
import { getRulebookDownloadUrl } from '../../utils/safeUrl';

export default function AllEventsDirectorySection({
  events = [],
  registeredEventIds = new Set(),
  isLoading = false,
  embedded = false,
  isFacultyUser = false,
  currentUser = null,
  onRegisterEvent,
  onOpenDashboard,
  onViewDetails,
  onShareEvent,
  onOpenRagChat
}) {
  const [selectedCategory, setSelectedCategory] = useState('All Events');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedCollege, setSelectedCollege] = useState('All Colleges');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const filterRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeFilterCount =
    (selectedCategory !== 'All Events' ? 1 : 0) +
    (selectedCollege !== 'All Colleges' ? 1 : 0) +
    (selectedStatus !== 'All' ? 1 : 0);

  const categories = ['All Events', 'Hackathon', 'Technical', 'Workshop', 'Seminar', 'Cultural', 'Sports', 'Other'];
  const statuses = ['All', 'Upcoming', 'Ongoing', 'Completed'];

  const collegeOptions = Array.from(
    new Set(
      events
        .map((evt) => (evt.collegename || '').trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  const filteredEvents = events.filter((evt) => {
    const evtCat = (evt.category || '').toLowerCase();
    const selCat = selectedCategory.toLowerCase();
    const matchesCategory =
      selectedCategory === 'All Events' ||
      evtCat === selCat ||
      evtCat.includes(selCat);

    const evtStatus = getEffectiveEventStatus(evt).toLowerCase();
    const matchesStatus =
      selectedStatus === 'All' || evtStatus === selectedStatus.toLowerCase();

    const evtCollege = (evt.collegename || '').trim().toLowerCase();
    const matchesCollege =
      selectedCollege === 'All Colleges' || evtCollege === selectedCollege.toLowerCase();

    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (evt.title || '').toLowerCase().includes(q) ||
      (evt.description || '').toLowerCase().includes(q) ||
      (evt.department || '').toLowerCase().includes(q) ||
      (evt.venue || '').toLowerCase().includes(q) ||
      evtCollege.includes(q);

    return matchesCategory && matchesStatus && matchesCollege && matchesSearch;
  });

  const handleShare = (e, evt) => {
    e.stopPropagation();
    const id = evt._id || evt.id;
    onShareEvent?.(evt);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section
      id="events-section"
      className={`bg-gradient-to-b from-white via-[#FFF9F2] to-[#FFF4E8] w-full overflow-x-clip ${
        embedded
          ? 'py-8 sm:py-10 rounded-3xl border border-orange-200/70 shadow-xs'
          : 'py-12 sm:py-16 border-t border-orange-200/50 max-w-[100vw]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#FF6B00] mb-1">
              Inter-College Event Calendar
            </div>
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-[#111827] tracking-tight">
              All Campus Events Directory
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-[#6B7280]">
              Showing <strong className="text-[#111827]">{filteredEvents.length}</strong> events
            </span>
          </div>
        </div>

        {/* Compact Search Bar + Filter Dropdown (Phone & Web) */}
        <div className="bg-white p-2.5 sm:p-3 rounded-2xl border border-[#E5E7EB] shadow-snow space-y-2.5">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative flex-1 min-w-0">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search events, college, venue..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-[#FF6B00] transition-colors"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#9CA3AF] hover:text-[#111827] hover:bg-gray-200/60 cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="relative flex-shrink-0" ref={filterRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((prev) => !prev)}
                className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                  filterOpen || activeFilterCount > 0
                    ? 'bg-[#FFF7ED] text-[#FF6B00] border-orange-300'
                    : 'bg-[#F8F9FA] text-[#111827] border-[#E5E7EB] hover:border-gray-300'
                }`}
              >
                <SlidersHorizontal size={15} />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FF6B00] text-white text-[10px] font-black leading-none">
                    {activeFilterCount}
                  </span>
                )}
                <ChevronDown
                  size={14}
                  className={`transition-transform ${filterOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {filterOpen && (
                <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2.5rem)] max-w-[320px] sm:w-80 rounded-2xl bg-white border border-[#E5E7EB] shadow-snow-xl p-4 space-y-4 z-30">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                      Filter Events
                    </span>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('All Events');
                          setSelectedCollege('All Colleges');
                          setSelectedStatus('All');
                        }}
                        className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
                      >
                        Reset all
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#6B7280]">Category</label>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#6B7280]">College</label>
                    <select
                      value={selectedCollege}
                      onChange={(e) => setSelectedCollege(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                    >
                      <option value="All Colleges">All Colleges</option>
                      {collegeOptions.map((col) => (
                        <option key={col} value={col}>
                          {col.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-[#6B7280]">Status</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {statuses.map((stat) => (
                        <button
                          key={stat}
                          type="button"
                          onClick={() => setSelectedStatus(stat)}
                          className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            selectedStatus === stat
                              ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                              : 'bg-[#F8F9FA] text-[#4B5563] border-[#E5E7EB] hover:text-[#111827]'
                          }`}
                        >
                          {stat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFilterOpen(false)}
                    className="w-full py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Apply Filters ({filteredEvents.length})
                  </button>
                </div>
              )}
            </div>
          </div>

          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {selectedCategory !== 'All Events' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All Events')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs font-bold cursor-pointer"
                >
                  <span>{selectedCategory}</span>
                  <X size={12} />
                </button>
              )}
              {selectedCollege !== 'All Colleges' && (
                <button
                  type="button"
                  onClick={() => setSelectedCollege('All Colleges')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs font-bold cursor-pointer"
                >
                  <span>{selectedCollege.toUpperCase()}</span>
                  <X size={12} />
                </button>
              )}
              {selectedStatus !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedStatus('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs font-bold cursor-pointer"
                >
                  <span>{selectedStatus}</span>
                  <X size={12} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Event Cards Grid */}
        {isLoading && events.length === 0 ? (
          <EventCardSkeleton count={3} />
        ) : filteredEvents.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((evt) => {
              const eventId = evt._id || evt.id;
              const formattedDate = evt.startDate
                ? new Date(evt.startDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : 'TBD';
              const isTeam = evt.participationType === 'Team';
              const sizeLabel = isTeam
                ? `${evt.teamSize?.min || 2}-${evt.teamSize?.max || 4} Members`
                : `Individual (${evt.maxParticipants || 100} Seats)`;

              const bannerSrc = evt.banner?.url || (typeof evt.banner === 'string' ? evt.banner : '');
              const rulebookUrl = getRulebookDownloadUrl(evt.rulebookDocument?.url, eventId);
              return (
                <div
                  key={eventId}
                  onClick={() => onViewDetails?.(evt)}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-snow hover:shadow-snow-md hover:border-[#FF6B00]/40 transition-all flex flex-col justify-between group cursor-pointer"
                >
                  <div>
                    {bannerSrc && (
                      <div className="mb-3.5 -mx-1 -mt-1 rounded-xl overflow-hidden border border-slate-100 bg-slate-100 h-32 sm:h-36">
                        <img
                          src={bannerSrc}
                          alt={evt.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      </div>
                    )}
                    {/* Top Row: Department Badge + Status + Share */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] truncate min-w-0 flex-1 max-w-[62%]">
                        {evt.department || 'CAMPUS'} • {evt.category || 'Event'}
                      </span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <StatusBadge status={getEffectiveEventStatus(evt)} size="xs" />
                        <button
                          type="button"
                          onClick={(e) => handleShare(e, evt)}
                          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#6B7280] hover:text-[#FF6B00] hover:border-orange-200 hover:bg-[#FFF7ED] transition-colors cursor-pointer"
                          title="Copy shareable link"
                        >
                          {copiedId === eventId ? (
                            <Check size={14} className="text-[#10B981]" />
                          ) : (
                            <Share2 size={14} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Host College + Title & Description */}
                    {evt.collegename && (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#4B5563] uppercase tracking-wide mb-1">
                        <Building2 size={13} className="text-[#FF6B00] flex-shrink-0" />
                        <span className="truncate">{evt.collegename}</span>
                      </div>
                    )}
                    <h3 className="text-base sm:text-xl font-bold text-[#111827] group-hover:text-[#FF6B00] transition-colors leading-snug line-clamp-1">
                      {evt.title}
                    </h3>

                    {/* Meta Spec Grid */}
                    <div className="grid grid-cols-2 gap-x-2.5 gap-y-2.5 sm:gap-3 mt-4 pt-3.5 border-t border-[#F3F4F6] text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-[#6B7280] min-w-0">
                        <MapPin size={14} className="text-[#FF6B00] flex-shrink-0" />
                        <span className="truncate">{evt.venue || 'Campus Hall'}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[#6B7280] min-w-0">
                        <Calendar size={14} className="text-[#FF6B00] flex-shrink-0" />
                        <span className="truncate">{formattedDate}</span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[#6B7280] min-w-0">
                        <Users size={14} className="text-[#FF6B00] flex-shrink-0" />
                        <span className="truncate">{sizeLabel}</span>
                      </div>

                      {(() => {
                        const regFee =
                          Number(
                            evt.registrationFee ??
                              evt.submissionSettings?.initialRegistrationFee ??
                              0
                          ) || 0;
                        const finalPptFee = evt.submissionSettings?.isRequired
                          ? Number(evt.submissionSettings?.finalParticipationFee || 0) || 0
                          : 0;

                        return (
                          <div className="flex items-start gap-1.5 text-[#111827] font-semibold min-w-0">
                            <IndianRupee size={14} className="text-[#10B981] flex-shrink-0 mt-0.5" />
                            {finalPptFee > 0 ? (
                              <div className="leading-snug min-w-0">
                                <span className="block">
                                  {regFee === 0 ? 'Phase 1: Free' : `Phase 1: ₹${regFee}`}
                                </span>
                                <span className="block text-[10.5px] sm:text-[11px] font-bold text-[#FF6B00]">
                                  Next: ₹{finalPptFee} (after PPT)
                                </span>
                              </div>
                            ) : (
                              <span>{regFee === 0 ? 'Free Entry' : `₹${regFee}`}</span>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {(() => {
                      const tiers = Array.isArray(evt.prizes?.tiers) ? evt.prizes.tiers : [];
                      const otherNote = (evt.prizes?.otherNote || '').trim();
                      const totalPool =
                        Number(evt.prizes?.totalPool) ||
                        tiers.reduce((s, t) => s + (Number(t.amount) || 0), 0) ||
                        (Number(evt.prizes?.first) || 0) +
                          (Number(evt.prizes?.second) || 0) +
                          (Number(evt.prizes?.third) || 0);
                      if (tiers.length === 0 && totalPool === 0 && !otherNote) return null;

                      return (
                        <div className="mt-3 px-2.5 py-1.5 rounded-xl bg-amber-50/80 border border-amber-200/80 text-[11px] font-bold text-amber-900 truncate">
                          🏆{' '}
                          {tiers.length > 0
                            ? tiers
                                .slice(0, 2)
                                .map((t) =>
                                  Number(t.amount) > 0
                                    ? `${t.label} ₹${Number(t.amount).toLocaleString()}`
                                    : t.label
                                )
                                .join(' • ') +
                              (tiers.length > 2 ? ` +${tiers.length - 2} more` : '')
                            : totalPool > 0
                              ? `Prize Pool ₹${totalPool.toLocaleString()}`
                              : otherNote}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-4 mt-4 border-t border-[#F3F4F6] flex flex-wrap items-center gap-2">
                    {rulebookUrl && (
                      <a
                        href={rulebookUrl}
                        target="_blank"
                        rel="noreferrer"
                        download
                        onClick={(e) => e.stopPropagation()}
                        title="Download Event Rulebook PDF"
                        className="h-10 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Download size={14} className="flex-shrink-0" />
                        <span>Rulebook</span>
                      </a>
                    )}
                    {isFacultyUser ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewDetails?.(evt);
                        }}
                        className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Eye size={15} className="flex-shrink-0" />
                        <span className="truncate">View Details</span>
                      </button>
                    ) : registeredEventIds.has(String(eventId)) ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenDashboard?.();
                        }}
                        title="Already registered — View your pass in dashboard"
                        className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <Check size={15} strokeWidth={3} className="flex-shrink-0" />
                        <span className="truncate">View Pass</span>
                      </button>
                    ) : isUserCoordinatorForEvent(evt, currentUser) ? (
                      <button
                        type="button"
                        disabled
                        onClick={(e) => e.stopPropagation()}
                        title="Assigned coordinators cannot participate in this event"
                        className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold flex items-center justify-center whitespace-nowrap cursor-not-allowed"
                      >
                        <span className="truncate">Coordinator (View Only)</span>
                      </button>
                    ) : isEventRegistrationClosed(evt) ? (
                      <button
                        type="button"
                        disabled
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-xs sm:text-sm font-bold flex items-center justify-center whitespace-nowrap cursor-not-allowed"
                      >
                        <span className="truncate">Closed</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRegisterEvent?.(evt);
                        }}
                        className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#FF6B00] hover:bg-[#E65100] text-white text-xs sm:text-sm font-bold transition-all shadow-orange-glow flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <span className="truncate">{isTeam ? 'Register Team' : 'Register Now'}</span>
                        <ArrowRight size={15} className="flex-shrink-0" />
                      </button>
                    )}

                    {!isFacultyUser && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewDetails?.(evt);
                        }}
                        className="h-10 w-10 flex-shrink-0 rounded-xl border border-[#E5E7EB] hover:border-gray-300 bg-[#F8F9FA] hover:bg-gray-100 text-[#111827] text-sm font-semibold transition-all flex items-center justify-center cursor-pointer"
                        title="View full event details"
                      >
                        <Eye size={15} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenRagChat?.(evt);
                      }}
                      className="h-10 px-3 flex-shrink-0 rounded-xl border border-[#E5E7EB] hover:border-orange-200 hover:bg-[#FFF7ED] text-[#6B7280] hover:text-[#FF6B00] text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                      title="Ask AI Rulebook Assistant"
                    >
                      <Sparkles size={15} className="text-[#FF6B00] flex-shrink-0" />
                      <span className="hidden sm:inline">Ask AI</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-[#E5E7EB] p-6 space-y-3">
            <Calendar size={32} className="mx-auto text-[#9CA3AF]" />
            <h3 className="text-sm font-bold text-[#111827]">No events found matching your filter</h3>
            <p className="text-xs text-[#6B7280]">Try selecting "All Events" or clearing your search.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All Events');
                setSelectedCollege('All Colleges');
                setSelectedStatus('All');
                setSearchTerm('');
              }}
              className="px-4 py-1.5 rounded-xl bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
