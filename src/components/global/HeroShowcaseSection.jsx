import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowRight,
  ArrowDown,
  Share2,
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Flame,
  Trophy,
  Users
} from 'lucide-react';
import { HeroShowcaseSkeleton } from './EventHubLoader';

const AUTO_PRESET_BANNER_PREFIXES = [
  'photo-1504384308090-c894fdcc538d',
  'photo-1526374965328-7f61d4dc18c5',
  'photo-1531482615713-2afd69097998',
  'photo-1514525253161-7a46d19cd819',
  'photo-1475721027785-f74eccf877e2',
];

const getOrganizerBannerUrl = (event) => {
  const raw =
    event?.banner?.url ||
    event?.bannerUrl ||
    (typeof event?.banner === 'string' ? event.banner : '');
  if (!raw || typeof raw !== 'string') return '';
  const isAutoPreset = AUTO_PRESET_BANNER_PREFIXES.some((prefix) => raw.includes(prefix));
  return isAutoPreset ? '' : raw;
};

export default function HeroShowcaseSection({
  events = [],
  isLoading = false,
  embedded = false,
  onViewDetails,
  onShareEvent,
  onExploreEvents,
  onHostEvent
}) {
  const featured = events.filter((ev) => Boolean(getOrganizerBannerUrl(ev))).slice(0, 8);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const touchStartXRef = useRef(0);

  useEffect(() => {
    if (activeIndex >= featured.length && featured.length > 0) {
      setActiveIndex(0);
    }
  }, [featured.length, activeIndex]);

  // Auto-advance event-wise banner slide inside the single fixed box
  useEffect(() => {
    if (featured.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % featured.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [featured.length, isPaused]);

  const goToPrev = (e) => {
    e?.stopPropagation();
    if (featured.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + featured.length) % featured.length);
  };

  const goToNext = (e) => {
    e?.stopPropagation();
    if (featured.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % featured.length);
  };

  const handleTouchStart = (e) => {
    setIsPaused(true);
    touchStartXRef.current = e.touches?.[0]?.clientX ?? 0;
  };

  const handleTouchEnd = (e) => {
    const endX = e.changedTouches?.[0]?.clientX ?? 0;
    const dx = endX - touchStartXRef.current;
    if (Math.abs(dx) > 40 && featured.length > 1) {
      if (dx < 0) goToNext();
      else goToPrev();
    }
    setIsPaused(false);
  };

  const handleShareClick = (e, event) => {
    e.stopPropagation();
    const id = event._id || event.id;
    onShareEvent?.(event);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#FFF3E6] via-[#FFF9F3] to-white select-none border-b border-orange-200/60 w-full ${
        embedded
          ? 'pt-8 sm:pt-12 pb-8 sm:pb-10 rounded-3xl border border-orange-200/70 shadow-xs'
          : 'pt-6 sm:pt-10 lg:pt-12 pb-10 sm:pb-16 max-w-[100vw]'
      }`}
    >
      <div
        className="absolute inset-0 pointer-events-none opacity-35"
        style={{
          backgroundImage: 'radial-gradient(#FDBA74 1.15px, transparent 1.15px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="absolute -top-24 -left-24 w-96 h-96 bg-orange-300/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-12 -right-24 w-96 h-96 bg-amber-200/25 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 lg:space-y-10 w-full flex flex-col justify-between flex-1">
        {/* SPLIT HERO: LEFT = TEXT & CTAs | RIGHT = SINGLE FIXED 16:9 BANNER SLIDER */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 sm:gap-10 pt-2 sm:pt-4">
          {/* 1. LEFT: EYEBROW BADGE, HIGHLIGHTED HEADLINE, TAGLINE & ACTION PILLS */}
          <div className="lg:col-span-5 text-center lg:text-left space-y-5 max-w-2xl mx-auto lg:mx-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 border border-orange-200/80 shadow-xs text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#111827] mx-auto lg:mx-0">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B00] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF6B00]" />
              </span>
              <span>Campus Events</span>
              <span className="text-orange-300">•</span>
              <span className="text-[#FF6B00]">AI &amp; QR Passes</span>
            </div>

            <h1 className="text-[32px] sm:text-5xl lg:text-[48px] xl:text-[54px] font-black tracking-[-0.03em] text-[#0F172A] leading-[1.08]">
              Explore events &amp; hackathons{' '}
              <span className="inline bg-gradient-to-r from-[#FF6B00] via-[#EA580C] to-[#F59E0B] bg-clip-text text-transparent">
                built for your weekend.
              </span>
            </h1>

            <p className="text-xs sm:text-base text-[#4B5563] font-medium max-w-md mx-auto lg:mx-0 leading-relaxed px-1 lg:px-0">
              Discover college hackathons, fests, and workshops — register your team in seconds and check in with instant QR passes.
            </p>

            <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3 px-1 lg:px-0">
              <button
                type="button"
                onClick={onExploreEvents}
                className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-gradient-to-r from-[#FF6B00] to-[#F97316] hover:from-[#E65100] hover:to-[#FF6B00] text-white text-xs sm:text-sm md:text-base font-extrabold shadow-orange-glow hover:-translate-y-0.5 transition-all flex items-center gap-2 group cursor-pointer"
              >
                <span>Explore Events</span>
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </button>

              {onHostEvent && (
                <button
                  type="button"
                  onClick={onHostEvent}
                  className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-white hover:bg-[#FFF7ED] border border-[#E5E7EB] hover:border-orange-200 text-[#111827] hover:text-[#FF6B00] text-xs sm:text-sm md:text-base font-bold shadow-snow hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  Host an Event
                </button>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-2 text-[11px] sm:text-xs font-semibold text-[#374151]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-orange-200/70 shadow-2xs whitespace-nowrap">
                <Flame size={14} className="text-[#FF6B00] shrink-0" />
                <span>Fests, Hackathons &amp; Workshops</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-orange-200/70 shadow-2xs whitespace-nowrap">
                <Trophy size={14} className="text-amber-500 shrink-0" />
                <span>Cash Prizes &amp; Certificates</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-orange-200/70 shadow-2xs whitespace-nowrap">
                <Users size={14} className="text-emerald-600 shrink-0" />
                <span>Solo &amp; Squad Events</span>
              </span>
            </div>
          </div>

          {/* 2. RIGHT: SINGLE FIXED EVENT BANNER SLIDER BOX (16:9 FOR BOTH PHONE & LAPTOP) */}
          <div className="lg:col-span-7 w-full">
            {featured.length > 0 ? (
              <div className="relative w-full max-w-[440px] sm:max-w-[660px] lg:max-w-none mx-auto">
            <div
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="preserve-light-surface relative w-full aspect-[16/9] rounded-3xl overflow-hidden shadow-[0_16px_40px_-12px_rgba(17,24,39,0.22)] ring-1 ring-black/10 bg-white group/box"
            >
              {/* Event-Wise Sliding Track */}
              <div
                className="flex w-full h-full transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${activeIndex * 100}%)` }}
              >
                {featured.map((event, idx) => {
                  const eventId = event._id || event.id;
                  const bannerImg = getOrganizerBannerUrl(event);

                  return (
                    <div
                      key={`${eventId}-${idx}`}
                      onClick={() => onViewDetails?.(event)}
                      className="w-full h-full flex-shrink-0 relative overflow-hidden cursor-pointer bg-slate-950"
                    >
                      <img
                        src={bannerImg}
                        alt={event.title || 'Event Banner'}
                        className="w-full h-full object-cover"
                      />

                      <div className="absolute top-2.5 sm:top-4 right-2.5 sm:right-4 z-20 flex items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={(e) => handleShareClick(e, event)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 hover:bg-[#FF6B00] border border-white/20 text-[10px] sm:text-[11px] font-bold text-white transition-colors backdrop-blur-xs cursor-pointer"
                          title="Copy shareable event link"
                        >
                          {copiedId === eventId ? <Check size={11} /> : <Share2 size={11} />}
                          <span>{copiedId === eventId ? 'Link Copied' : 'Share'}</span>
                        </button>
                        <div className="flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-black/65 border border-white/20 text-[10px] sm:text-[11px] font-mono font-bold text-white/90 backdrop-blur-xs">
                          <span className="text-[#FF6B00]">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="text-white/40">/</span>
                          <span>{String(featured.length).padStart(2, '0')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* White Left / Right Slide Buttons (visible only on hover) */}
              <button
                type="button"
                onClick={goToPrev}
                aria-label="Previous event banner"
                className="absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/95 hover:bg-white text-[#111827] hover:text-[#FF6B00] border border-black/10 shadow-lg flex items-center justify-center opacity-0 pointer-events-none group-hover/box:opacity-100 group-hover/box:pointer-events-auto transition-all duration-200 cursor-pointer"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={goToNext}
                aria-label="Next event banner"
                className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/95 hover:bg-white text-[#111827] hover:text-[#FF6B00] border border-black/10 shadow-lg flex items-center justify-center opacity-0 pointer-events-none group-hover/box:opacity-100 group-hover/box:pointer-events-auto transition-all duration-200 cursor-pointer"
              >
                <ChevronRight size={18} />
              </button>

              {/* Bottom Slide Indicator Dots */}
              {featured.length > 1 && (
                <div className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-xs border border-white/15">
                  {featured.map((ev, dotIdx) => (
                    <button
                      key={ev._id || ev.id || dotIdx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveIndex(dotIdx);
                      }}
                      aria-label={`Show banner ${dotIdx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        dotIdx === activeIndex ? 'w-5 bg-[#FF6B00]' : 'w-1.5 bg-white/60 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : isLoading ? (
          <HeroShowcaseSkeleton />
        ) : (
          <div className="w-full max-w-[440px] sm:max-w-[660px] lg:max-w-none mx-auto aspect-[16/9] rounded-3xl bg-white/90 border border-dashed border-orange-300 shadow-snow flex flex-col items-center justify-center p-6 text-center space-y-2.5">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#FF6B00] border border-orange-200 flex items-center justify-center">
              <ImageIcon size={20} />
            </div>
            <p className="text-sm sm:text-base font-bold text-[#111827]">
              Organiser Event Banners
            </p>
            <p className="text-xs text-[#6B7280] max-w-sm">
              Banners posted by event organisers (1280 × 720 px, 16:9) will slide right here.
            </p>
            {onHostEvent && (
              <button
                type="button"
                onClick={onHostEvent}
                className="mt-1 px-4 py-2 rounded-full bg-[#FF6B00] hover:bg-[#E65100] text-white text-xs font-bold shadow-orange-glow transition-colors cursor-pointer"
              >
                Host &amp; Upload Banner
              </button>
            )}
          </div>
        )}
          </div>
        </div>

        {/* 3. SCROLL EXPLORE INDICATOR */}
        <div className="pt-2 pb-1 flex items-center justify-center max-w-5xl mx-auto text-sm text-[#9CA3AF] border-t border-[#E5E7EB]/80 w-full px-2">
          <button
            type="button"
            onClick={onExploreEvents}
            className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-[#6B7280] hover:text-[#FF6B00] transition-colors group cursor-pointer"
          >
            <span>Scroll to explore</span>
            <ArrowDown size={15} className="text-[#FF6B00] group-hover:translate-y-1 transition-transform animate-bounce" />
          </button>
        </div>
      </div>
    </section>
  );
}
