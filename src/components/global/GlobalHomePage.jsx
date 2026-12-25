import React, { useState } from 'react';
import GlobalNavBar from './GlobalNavBar';
import HeroShowcaseSection from './HeroShowcaseSection';
import AllEventsDirectorySection from './AllEventsDirectorySection';
import FeaturedDirectorySection from './FeaturedDirectorySection';
import OrganizerCtaSection from './OrganizerCtaSection';
import GlobalWatermarkFooter from './GlobalWatermarkFooter';
import { ToastAlert } from './EventHubLoader';
import StudentRagChat from '../dashboard/StudentRagChat';

export default function GlobalHomePage({
  user,
  events = [],
  teams = [],
  isLoadingEvents = false,
  selectedSharedEvent = null,
  onSelectSharedEvent,
  onCloseSharedEvent,
  onRegisterEvent,
  onOpenAuth,
  onOpenDashboard,
  onNavigateHost,
  onOpenPricing,
  onOpenInfoPage,
  onLogout
}) {
  const registeredEventIds = new Set(
    (Array.isArray(teams) ? teams : [])
      .map((t) =>
        String(
          (typeof t?.eventId === 'object' ? t.eventId?._id || t.eventId?.id : t?.eventId) ||
          (typeof t?.event === 'object' ? t.event?._id || t.event?.id : t?.event) ||
          ''
        )
      )
      .filter(Boolean)
  );
  const [ragChatOpen, setRagChatOpen] = useState(false);
  const [activeRagEvent, setActiveRagEvent] = useState(null);
  const [toastAlert, setToastAlert] = useState(null);

  const showToast = (message, type = 'success') => {
    setToastAlert({ message, type });
    setTimeout(() => setToastAlert((prev) => (prev?.message === message ? null : prev)), 5500);
  };

  const handleShareEvent = async (event) => {
    const eventId = event?._id || event?.id;
    if (!eventId) return;
    const shareUrl = `${window.location.origin}/events/${eventId}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: event.title || 'EventHub Event',
          text: `Check out ${event.title || 'this event'} on EventHub!`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Fallback to clipboard copy if user cancels native share or share API is unavailable
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable event link copied to clipboard!');
    } catch {
      showToast(`Share link: ${shareUrl}`);
    }
  };

  const handleNavigateSection = (sectionId) => {
    if (sectionId === 'host') {
      onNavigateHost?.('top');
      return;
    }
    if (sectionId === 'pricing') {
      onOpenPricing?.();
      return;
    }
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenRagForEvent = (event) => {
    setActiveRagEvent(event);
    setRagChatOpen(true);
  };

  const isStudentLoggedIn = Boolean(user && !['organiser', 'faculty', 'admin'].includes(user.role));

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF3E6] via-[#FFFAF5] to-[#FFF5EB] text-[#111827] flex flex-col font-sans selection:bg-[#FFF7ED] selection:text-[#FF6B00] w-full max-w-[100vw] overflow-x-clip">
      <ToastAlert alert={toastAlert} onClose={() => setToastAlert(null)} />

      <GlobalNavBar
        user={user}
        onOpenAuth={onOpenAuth}
        onNavigateSection={handleNavigateSection}
        onOpenDashboard={onOpenDashboard}
        onLogout={onLogout}
      />

      <HeroShowcaseSection
        events={events}
        isLoading={isLoadingEvents}
        registeredEventIds={registeredEventIds}
        onQuickRegister={onRegisterEvent}
        onOpenDashboard={onOpenDashboard}
        onViewDetails={onSelectSharedEvent}
        onShareEvent={handleShareEvent}
        onExploreEvents={() => handleNavigateSection('events-section')}
        onHostEvent={!isStudentLoggedIn ? () => onNavigateHost?.('top') : undefined}
      />

      <AllEventsDirectorySection
        events={events}
        registeredEventIds={registeredEventIds}
        isLoading={isLoadingEvents}
        isFacultyUser={['organiser', 'faculty', 'admin'].includes(user?.role)}
        currentUser={user}
        onRegisterEvent={onRegisterEvent}
        onOpenDashboard={onOpenDashboard}
        onViewDetails={onSelectSharedEvent}
        onShareEvent={handleShareEvent}
        onOpenRagChat={handleOpenRagForEvent}
      />

      <OrganizerCtaSection
        user={user}
        onNavigateHost={onNavigateHost}
        showHostActions={!isStudentLoggedIn}
      />

      <FeaturedDirectorySection
        isLoggedIn={Boolean(user)}
        onLaunchPortal={() => {
          if (user) {
            onOpenDashboard();
          } else {
            onOpenAuth('signin');
          }
        }}
        onNavigateHost={!isStudentLoggedIn ? () => onNavigateHost?.('top') : undefined}
        onOpenPricing={onOpenPricing}
        onNavigateSection={handleNavigateSection}
        onOpenInfoPage={onOpenInfoPage}
      />

      <GlobalWatermarkFooter showQuickLinks={false} />

      {/* Public Grounded RAG Assistant */}
      <StudentRagChat
        isOpen={ragChatOpen}
        onToggle={() => setRagChatOpen(!ragChatOpen)}
        activeEvent={activeRagEvent}
        onClearActiveEvent={() => setActiveRagEvent(null)}
        student={user}
        events={events}
      />
    </div>
  );
}
