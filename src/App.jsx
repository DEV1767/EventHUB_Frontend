import React, { useState, useEffect } from 'react';
import Auth from './Auth';
import GlobalHomePage from './components/global/GlobalHomePage';
import EventDetailPage from './components/global/EventDetailPage';
import HostGuidePage from './components/global/HostGuidePage';
import PricingPage from './components/global/PricingPage';
import InfoLegalPage from './components/global/InfoLegalPage';
import NotFoundPage from './components/global/NotFoundPage';
import MaintenancePage from './components/global/MaintenancePage';
import ReportIssueModal from './components/global/ReportIssueModal';
import { ToastAlert, BackendActivityIndicator } from './components/global/EventHubLoader';
import { initBackendActivityTracker } from './utils/networkActivity';
import { initAutoIssueReporter } from './utils/issueReporter';

initBackendActivityTracker();
initAutoIssueReporter();
import StudentDashboard from './components/dashboard/StudentDashboard';
import FacultyDashboard from './components/dashboard/FacultyDashboard';
import { fetchAllEvents, fetchEventById } from './api/events';
import { fetchMyRegistrations } from './api/teams';
import { getCurrentUser, logoutUser, setAuthToken, refreshAuthSession } from './api/auth';
import { fetchPublicSystemStatus } from './api/public';
import { isUserCoordinatorForEvent } from './utils/eventRegistration';

const INFO_PAGE_PATHS = {
  about: '/about',
  contact: '/contact',
  book_call: '/book-call',
  terms: '/terms',
  privacy: '/privacy-policy',
  refund: '/refund-policy',
};

function getRouteContext() {
  if (typeof window === 'undefined') {
    return { view: 'global', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: null };
  }
  const path = window.location.pathname || '/';
  const lowerPath = path.toLowerCase();
  const params = new URLSearchParams(window.location.search);

  const resetMatch = path.match(/^\/reset-password\/([^/]+)\/?$/i);
  if (resetMatch?.[1]) {
    return { view: 'auth', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: decodeURIComponent(resetMatch[1]), infoPage: null };
  }

  if (/^\/about\b/i.test(lowerPath)) {
    return { view: 'info', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: 'about' };
  }
  if (/^\/book(-a)?-call\b/i.test(lowerPath)) {
    return { view: 'info', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: 'book_call' };
  }
  if (/^\/contact(-us)?\b/i.test(lowerPath)) {
    return { view: 'info', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: 'contact' };
  }
  if (/^\/terms(-and-conditions)?\b/i.test(lowerPath)) {
    return { view: 'info', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: 'terms' };
  }
  if (/^\/privacy(-policy)?\b/i.test(lowerPath)) {
    return { view: 'info', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: 'privacy' };
  }
  if (/^\/(refund-policy|payment-policy)\b/i.test(lowerPath)) {
    return { view: 'info', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: 'refund' };
  }

  const eventMatch = path.match(/^\/events\/([^/]+)\/?$/i);
  const queryEventId = params.get('event');
  const sharedEventId = eventMatch?.[1] || queryEventId || null;

  if (sharedEventId) {
    return { view: 'global', authMode: 'signin', hostMode: false, sharedEventId, resetToken: null, infoPage: null };
  }
  if (/^\/(pricing|plans)\b/i.test(lowerPath)) {
    return { view: 'pricing', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: null };
  }
  if (/^\/host\/(signup|register)\b/i.test(path)) {
    return { view: 'auth', authMode: 'signup', hostMode: true, sharedEventId: null, resetToken: null, infoPage: null };
  }
  if (/^\/host\/login\b/i.test(path)) {
    return { view: 'auth', authMode: 'signin', hostMode: true, sharedEventId: null, resetToken: null, infoPage: null };
  }
  if (lowerPath.startsWith('/host')) {
    return { view: 'host', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: null };
  }
  if (lowerPath.startsWith('/login')) {
    return { view: 'auth', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: null };
  }
  if (lowerPath.startsWith('/dashboard')) {
    return { view: 'dashboard', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: null };
  }
  if (lowerPath === '/' || lowerPath === '' || lowerPath === '/index.html') {
    return { view: 'global', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: null };
  }
  return { view: 'notfound', authMode: 'signin', hostMode: false, sharedEventId: null, resetToken: null, infoPage: null };
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('eventhub_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const isFacultyRole = (u) => Boolean(u && ['organiser', 'faculty', 'admin'].includes(u.role));

  const initialRoute = getRouteContext();
  const [viewMode, setViewMode] = useState(() => {
    if (initialRoute.resetToken) return 'auth';
    if (initialRoute.view === 'info') return 'info';
    if (initialRoute.view === 'pricing') return 'pricing';
    if (initialRoute.view === 'notfound') return 'notfound';
    if (isFacultyRole(user) && !initialRoute.sharedEventId) return 'dashboard';
    if (initialRoute.view === 'dashboard' && user) return 'dashboard';
    if (initialRoute.view === 'auth' && !user) return 'auth';
    if (initialRoute.view === 'host' && (!user || isFacultyRole(user))) return 'host';
    return 'global';
  });
  const [infoPage, setInfoPage] = useState(() => initialRoute.infoPage || 'about');
  const [authMode, setAuthMode] = useState(() => initialRoute.authMode || 'signin');
  const [authHostMode, setAuthHostMode] = useState(() => Boolean(initialRoute.hostMode));
  const [pendingRegisterEvent, setPendingRegisterEvent] = useState(null);
  const [sharedEvent, setSharedEvent] = useState(null);
  const [sharedEventIdFromUrl, setSharedEventIdFromUrl] = useState(initialRoute.sharedEventId);
  const [resetPasswordTokenFromUrl, setResetPasswordTokenFromUrl] = useState(initialRoute.resetToken || null);

  // Central live state for all events & registered teams fetched from backend
  const [events, setEvents] = useState([]);
  const [teams, setTeams] = useState([]);
  const [isLoadingBackend, setIsLoadingBackend] = useState(true);
  const [isFetchingSharedEvent, setIsFetchingSharedEvent] = useState(false);
  const [appAlert, setAppAlert] = useState(null);
  const [maintenanceState, setMaintenanceState] = useState({
    checked: false,
    active: false,
    autoMaintenance: false,
    title: '',
    message: '',
    maintenanceUntil: null,
  });

  useEffect(() => {
    let cancelled = false;
    const checkStatus = async () => {
      try {
        const status = await fetchPublicSystemStatus();
        if (cancelled) return;
        setMaintenanceState({
          checked: true,
          active: Boolean(status?.maintenance),
          autoMaintenance: Boolean(status?.autoMaintenance),
          title: typeof status?.title === 'string' ? status.title : '',
          message: typeof status?.message === 'string' ? status.message : '',
          maintenanceUntil: status?.maintenanceUntil || null,
        });
      } catch {
        if (cancelled) return;
        setMaintenanceState((prev) => ({
          ...prev,
          checked: true,
        }));
      }
    };

    checkStatus();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkStatus();
      }
    }, 15000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkStatus();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);

  const showAlert = (message, type = 'info') => {
    setAppAlert({ message, type });
    setTimeout(() => {
      setAppAlert((prev) => (prev?.message === message ? null : prev));
    }, 1000);
  };

  const navigateToPath = (path) => {
    if (typeof window !== 'undefined' && window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
  };

  // Sync URL cleanly with auth/view state (faculty only sees dashboard; never keep /login when signed in)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentPath = (window.location.pathname || '/').toLowerCase();
    if (isFacultyRole(user) && !sharedEventIdFromUrl && viewMode !== 'info' && viewMode !== 'pricing' && viewMode !== 'notfound') {
      if (viewMode !== 'dashboard') {
        setViewMode('dashboard');
      }
      if (currentPath !== '/dashboard') {
        window.history.replaceState({}, '', '/dashboard');
      }
      return;
    }
    if (user && !isFacultyRole(user) && currentPath.startsWith('/host')) {
      setViewMode('global');
      window.history.replaceState({}, '', '/');
      return;
    }
    if (user && currentPath.startsWith('/login')) {
      const targetPath = viewMode === 'dashboard' ? '/dashboard' : '/';
      window.history.replaceState({}, '', targetPath);
    } else if (!user && currentPath.startsWith('/dashboard') && viewMode !== 'auth') {
      window.history.replaceState({}, '', '/');
    }
  }, [user, viewMode, sharedEventIdFromUrl]);

  // Sync browser back/forward navigation for shareable /events/:id URLs
  useEffect(() => {
    const handlePopState = () => {
      const ctx = getRouteContext();
      setSharedEventIdFromUrl(ctx.sharedEventId);
      if (!ctx.sharedEventId) {
        setSharedEvent(null);
      }
      if (ctx.view === 'info') {
        setInfoPage(ctx.infoPage || 'about');
        setViewMode('info');
        return;
      }
      if (ctx.view === 'pricing') {
        setViewMode('pricing');
        return;
      }
      if (ctx.view === 'notfound') {
        setViewMode('notfound');
        return;
      }
      if (isFacultyRole(user) && !ctx.sharedEventId) {
        setViewMode('dashboard');
        window.history.replaceState({}, '', '/dashboard');
        return;
      }
      setResetPasswordTokenFromUrl(ctx.resetToken || null);
      if (ctx.resetToken) {
        setAuthHostMode(false);
        setViewMode('auth');
      } else if (ctx.view === 'dashboard' && user) {
        setViewMode('dashboard');
      } else if (ctx.view === 'auth' && !user) {
        setAuthMode(ctx.authMode || 'signin');
        setAuthHostMode(Boolean(ctx.hostMode));
        setViewMode('auth');
      } else if (ctx.view === 'auth' && user) {
        setViewMode('global');
        window.history.replaceState({}, '', '/');
      } else if (ctx.view === 'host' && (!user || isFacultyRole(user))) {
        setViewMode('host');
      } else if (ctx.view === 'host' && user) {
        setViewMode('global');
        window.history.replaceState({}, '', '/');
      } else {
        setViewMode('global');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]);

  // Clean up legacy mock and localStorage token keys
  useEffect(() => {
    try {
      const keysToPurge = [
        'eventhub_coordinator_assignments',
        'coordinator_assignments',
        'eventhub_token',
        'token',
        'user',
        'mock_events',
        'eventhub_events'
      ];
      keysToPurge.forEach((k) => localStorage.removeItem(k));
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('ev-') || key.startsWith('exp-') || key === 'token' || key === 'user' || key.includes('coordinator_assignment'))) {
          localStorage.removeItem(key);
        }
      }
    } catch {}
  }, []);

  // Sync events (always public) and user profile/registrations (when authenticated)
  useEffect(() => {
    if (!maintenanceState.checked || maintenanceState.active) return undefined;
    let isMounted = true;

    const isTransientWakeError = (err) => {
      const code = Number(err?.statusCode || 0);
      if (err?.data?.code === 'MAINTENANCE') return false;
      return !code || code === 502 || code === 503 || code === 504;
    };

    const fetchEventsWithWakeRetry = async () => {
      const delaysMs = [2500, 4000, 6000];
      for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
        try {
          return await fetchAllEvents({ limit: 50 });
        } catch (err) {
          if (!isMounted || !isTransientWakeError(err) || attempt === delaysMs.length) {
            throw err;
          }
          await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
          if (!isMounted) throw err;
        }
      }
    };

    const loadBackendData = async () => {
      setIsLoadingBackend(true);
      try {
        const eventsRes = await fetchEventsWithWakeRetry();
        if (isMounted && eventsRes?.data?.events) {
          setEvents(eventsRes.data.events);
        }
      } catch (err) {
        console.warn('Backend events sync notice:', err.message);
        if (isMounted) {
          showAlert('Could not sync live events from server.', 'error');
        }
      }

      if (user) {
        try {
          const [regRes, meRes] = await Promise.allSettled([
            fetchMyRegistrations(),
            getCurrentUser(),
          ]);

          const isSessionExpired =
            meRes.status === 'rejected' && meRes.reason?.statusCode === 401;

          if (isMounted && isSessionExpired) {
            setAuthToken('', '');
            try {
              localStorage.removeItem('eventhub_user');
            } catch {}
            setUser(null);
            setTeams([]);
            setPendingRegisterEvent(null);
            if (viewMode === 'dashboard') {
              setAuthMode('signin');
              setViewMode('auth');
              navigateToPath('/login');
            }
            showAlert('Session expired. Please sign in again.', 'error');
          } else {
            if (isMounted && regRes.status === 'fulfilled' && regRes.value?.data) {
              setTeams(regRes.value.data);
            }

            const resolvedUser = meRes.status === 'fulfilled'
              ? (meRes.value?.data?.user || (meRes.value?.data?._id ? meRes.value.data : null))
              : null;
            if (isMounted && resolvedUser) {
              localStorage.setItem('eventhub_user', JSON.stringify(resolvedUser));
              setUser(resolvedUser);
            }
          }
        } catch (err) {
          console.warn('Backend registration sync notice:', err.message);
        }
      }
      if (isMounted) setIsLoadingBackend(false);
    };

    loadBackendData();
    return () => {
      isMounted = false;
    };
  }, [user?._id || user?.email, maintenanceState.checked, maintenanceState.active]);

  // Keep active user session refreshed before short-lived accessToken expires
  useEffect(() => {
    if (!user) return;
    const intervalId = setInterval(() => {
      refreshAuthSession().catch(() => {});
    }, 10 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, [user?._id || user?.email]);

  // Resolve shared event link (/events/:id or ?event=:id)
  useEffect(() => {
    if (!sharedEventIdFromUrl) return;
    let isMounted = true;

    const match = events.find(
      (ev) => String(ev._id || ev.id) === String(sharedEventIdFromUrl)
    );
    if (match) {
      setSharedEvent(match);
      return;
    }

    setIsFetchingSharedEvent(true);
    fetchEventById(sharedEventIdFromUrl)
      .then((res) => {
        if (isMounted && res?.data) {
          setSharedEvent(res.data);
        }
      })
      .catch((err) => {
        console.warn('Shared event fetch notice:', err.message);
        if (isMounted) {
          showAlert('Could not find the shared event link.', 'error');
        }
      })
      .finally(() => {
        if (isMounted) setIsFetchingSharedEvent(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sharedEventIdFromUrl, events]);

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setTeams([]);
    setPendingRegisterEvent(null);
    setViewMode('global');
    navigateToPath('/');
    try {
      localStorage.clear();
    } catch {}
    showAlert('Signed out successfully.', 'info');
  };

  const handleSaveEvent = (savedEvent) => {
    setEvents((prev) => {
      const idx = prev.findIndex((e) => (e._id || e.id) === (savedEvent._id || savedEvent.id));
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = savedEvent;
        return next;
      }
      return [savedEvent, ...prev];
    });
    showAlert(`Event "${savedEvent?.title || 'Event'}" updated.`, 'success');
  };

  const handleSelectSharedEvent = (evt) => {
    const eventId = evt?._id || evt?.id;
    setSharedEvent(evt);
    if (eventId) {
      setSharedEventIdFromUrl(String(eventId));
      navigateToPath(`/events/${eventId}`);
    }
  };

  const handleCloseSharedEvent = () => {
    setSharedEvent(null);
    setSharedEventIdFromUrl(null);
    if (isFacultyRole(user) || (user && viewMode === 'dashboard')) {
      setViewMode('dashboard');
      navigateToPath('/dashboard');
      return;
    }
    navigateToPath('/');
  };

  const handleOpenAuth = (mode = 'signin', options = {}) => {
    if (user) {
      setViewMode('dashboard');
      navigateToPath('/dashboard');
      return;
    }
    const isHostAuth = Boolean(options?.hostMode);
    setResetPasswordTokenFromUrl(null);
    setAuthMode(mode);
    setAuthHostMode(isHostAuth);
    setViewMode('auth');
    if (isHostAuth) {
      navigateToPath(mode === 'signup' ? '/host/signup' : '/host/login');
    } else {
      navigateToPath('/login');
    }
  };

  const handleNavigateHost = (targetSection = 'top') => {
    if (user && !isFacultyRole(user)) return;
    setSharedEvent(null);
    setSharedEventIdFromUrl(null);
    setViewMode('host');
    navigateToPath('/host');
    setTimeout(() => {
      if (targetSection && targetSection !== 'top') {
        const el = document.getElementById(targetSection);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 60);
  };

  const handleOpenPricing = () => {
    setSharedEvent(null);
    setSharedEventIdFromUrl(null);
    setViewMode('pricing');
    navigateToPath('/pricing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenInfoPage = (pageKey = 'about') => {
    const cleanKey = INFO_PAGE_PATHS[pageKey] ? pageKey : 'about';
    setSharedEvent(null);
    setSharedEventIdFromUrl(null);
    setInfoPage(cleanKey);
    setViewMode('info');
    navigateToPath(INFO_PAGE_PATHS[cleanKey]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackFromHost = (targetSection = 'top') => {
    if (targetSection === 'pricing') {
      handleOpenPricing();
      return;
    }
    if (targetSection === 'host') {
      handleNavigateHost('top');
      return;
    }
    setViewMode('global');
    navigateToPath('/');
    setTimeout(() => {
      if (targetSection && targetSection !== 'top') {
        const el = document.getElementById(targetSection);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 60);
  };

  // Check if current logged-in user is already registered for a given event
  const isEventAlreadyRegistered = (evt) => {
    if (!user || !evt || !Array.isArray(teams) || teams.length === 0) return false;
    const evtId = String(evt._id || evt.id || '');
    return teams.some((t) => {
      if (!t) return false;
      const tEventId = String(
        (typeof t.eventId === 'object' ? t.eventId?._id || t.eventId?.id : t.eventId) ||
        (typeof t.event === 'object' ? t.event?._id || t.event?.id : t.event) ||
        ''
      );
      return Boolean(evtId && tEventId && evtId === tEventId);
    });
  };

  // Triggered whenever a visitor or user clicks "Register" on an event
  const handleRegisterFromGlobal = (evt) => {
    if (!user) {
      setPendingRegisterEvent(evt);
      setSharedEvent(null);
      setSharedEventIdFromUrl(null);
      setAuthHostMode(false);
      setAuthMode('signin');
      setViewMode('auth');
      navigateToPath('/login');
      return;
    }

    setSharedEvent(null);
    setSharedEventIdFromUrl(null);
    if (isUserCoordinatorForEvent(evt, user)) {
      setPendingRegisterEvent(null);
      showAlert(`You are assigned as a coordinator for "${evt?.title || 'this event'}" and cannot participate in it.`, 'info');
    } else if (!['organiser', 'faculty'].includes(user.role) && !isEventAlreadyRegistered(evt)) {
      setPendingRegisterEvent(evt);
    } else {
      setPendingRegisterEvent(null);
      if (isEventAlreadyRegistered(evt)) {
        showAlert(`You are already registered for "${evt?.title || 'this event'}".`, 'info');
      }
    }
    setViewMode('dashboard');
    navigateToPath('/dashboard');
  };

  const renderContent = () => {
    // Auth View (Sign In / Create Account)
    if (viewMode === 'auth' && (!user || resetPasswordTokenFromUrl)) {
      return (
        <div className="w-full h-[100dvh] min-h-[100dvh] overflow-hidden bg-white selection:bg-[#FF6B00] selection:text-white">
          <Auth
            initialMode={authMode}
            allowFacultySignup={authHostMode}
            defaultRole={authHostMode ? 'organiser' : 'student'}
            backLabel={authHostMode ? 'Back to Host Guide' : 'Back to Events'}
            initialResetToken={resetPasswordTokenFromUrl}
            onClearResetToken={() => {
              setResetPasswordTokenFromUrl(null);
              if (!user) {
                navigateToPath(authHostMode ? '/host/login' : '/login');
              }
            }}
            onNotify={showAlert}
            pendingEventTitle={pendingRegisterEvent?.title || ''}
            onOpenHost={() => handleNavigateHost('top')}
            onOpenPrivacyPolicy={() => handleOpenInfoPage('privacy')}
            onOpenInfoPage={handleOpenInfoPage}
            onBack={() => {
              setPendingRegisterEvent(null);
              setResetPasswordTokenFromUrl(null);
              if (authHostMode) {
                setAuthHostMode(false);
                setViewMode('host');
                navigateToPath('/host');
              } else {
                setViewMode('global');
                navigateToPath('/');
              }
            }}
            onLoginSuccess={(loggedInUser) => {
              setResetPasswordTokenFromUrl(null);
              localStorage.setItem('eventhub_user', JSON.stringify(loggedInUser));
              if (loggedInUser.accessToken || loggedInUser.token) {
                setAuthToken(loggedInUser.accessToken || loggedInUser.token);
              }
              setIsLoadingBackend(true);
              setUser(loggedInUser);
              setViewMode('dashboard');
              navigateToPath('/dashboard');
              showAlert('Welcome back!', 'success');
            }}
          />
        </div>
      );
    }

    // Dedicated Full-Page Event Details (/events/:id or shared event link)
    if (sharedEvent || sharedEventIdFromUrl) {
      return (
        <EventDetailPage
          event={sharedEvent}
          isLoading={isFetchingSharedEvent}
          user={user}
          isRegistered={Boolean(sharedEvent && isEventAlreadyRegistered(sharedEvent))}
          onBack={handleCloseSharedEvent}
          onOpenAuth={handleOpenAuth}
          onOpenInfoPage={handleOpenInfoPage}
          onOpenPricing={handleOpenPricing}
          onOpenDashboard={() => {
            setSharedEvent(null);
            setSharedEventIdFromUrl(null);
            if (user) {
              setViewMode('dashboard');
              navigateToPath('/dashboard');
            } else {
              handleOpenAuth('signin');
            }
          }}
          onLogout={handleLogout}
          onRegisterRequireAuth={(evt) => handleRegisterFromGlobal(evt)}
          onRegistrationSuccess={(newTeam) => {
            if (newTeam) {
              setTeams((prev) => [newTeam, ...prev]);
            }
            showAlert('Team registered successfully!', 'success');
          }}
          onShareEvent={async (evt) => {
            const eventId = evt?._id || evt?.id;
            if (!eventId) return;
            const shareUrl = `${window.location.origin}/events/${eventId}`;
            try {
              if (navigator.share) {
                await navigator.share({
                  title: evt.title || 'EventHub Event',
                  text: `Check out ${evt.title || 'this event'} on EventHub!`,
                  url: shareUrl,
                });
                return;
              }
            } catch {}
            try {
              await navigator.clipboard.writeText(shareUrl);
              showAlert('Shareable event link copied to clipboard!', 'success');
            } catch {
              showAlert(`Share link: ${shareUrl}`, 'info');
            }
          }}
        />
      );
    }

    // Existing EventHub Dashboards (faculty always goes directly to FacultyDashboard — no home page)
    if (user && (viewMode === 'dashboard' || (isFacultyRole(user) && !sharedEvent))) {
      if (isFacultyRole(user)) {
        return (
          <FacultyDashboard
            user={user}
            events={events}
            teams={teams}
            onSaveEvent={handleSaveEvent}
            onUpdateEvents={setEvents}
            onLogout={handleLogout}
          />
        );
      }

      return (
        <StudentDashboard
          key={user?.email || user?._id || 'student'}
          user={user}
          sharedEvents={events}
          sharedTeams={teams}
          isLoadingData={isLoadingBackend}
          onUpdateEvents={setEvents}
          onUpdateTeams={setTeams}
          onLogout={handleLogout}
          initialTab={user?.initialTab || (user?.isCoordinator || user?.role === 'Organiser' ? 'coordinator' : undefined)}
          initialRegisterEvent={pendingRegisterEvent}
          onConsumeInitialRegisterEvent={() => setPendingRegisterEvent(null)}
          onOpenEventPage={handleSelectSharedEvent}
        />
      );
    }

    if (viewMode === 'info') {
      return (
        <InfoLegalPage
          pageKey={infoPage}
          user={user}
          onSelectPage={handleOpenInfoPage}
          onBackHome={handleBackFromHost}
          onOpenAuth={handleOpenAuth}
          onOpenInfoPage={handleOpenInfoPage}
          onOpenPricing={handleOpenPricing}
          onOpenDashboard={() => {
            if (user) {
              setViewMode('dashboard');
              navigateToPath('/dashboard');
            } else {
              handleOpenAuth('signin');
            }
          }}
          onLogout={handleLogout}
        />
      );
    }

    if (viewMode === 'notfound') {
      const goToOrganiserDashboard = isFacultyRole(user);
      return (
        <NotFoundPage
          isDashboardPrimary={goToOrganiserDashboard}
          primaryLabel={goToOrganiserDashboard ? 'Go to Dashboard' : 'Explore Events'}
          onGoHome={(target) => {
            if (target === 'dashboard' || goToOrganiserDashboard) {
              setViewMode('dashboard');
              navigateToPath('/dashboard');
              return;
            }
            handleBackFromHost(target);
          }}
        />
      );
    }

    if (viewMode === 'pricing') {
      return (
        <PricingPage
          user={user}
          onBackHome={handleBackFromHost}
          onNavigateHost={handleNavigateHost}
          onOpenAuth={handleOpenAuth}
          onOpenInfoPage={handleOpenInfoPage}
          onOpenHostAuth={(mode = 'signup') => handleOpenAuth(mode, { hostMode: true })}
          onOpenDashboard={() => {
            if (user) {
              setViewMode('dashboard');
              navigateToPath('/dashboard');
            } else {
              handleOpenAuth('signin');
            }
          }}
          onLogout={handleLogout}
        />
      );
    }

    // Host Guide & Subscription Plans Page (/host) — hidden when a student is logged in
    if (viewMode === 'host' && (!user || isFacultyRole(user))) {
      return (
        <HostGuidePage
          user={user}
          onBackHome={handleBackFromHost}
          onOpenAuth={handleOpenAuth}
          onOpenInfoPage={handleOpenInfoPage}
          onOpenPricing={handleOpenPricing}
          onOpenHostAuth={(mode = 'signup') => handleOpenAuth(mode, { hostMode: true })}
          onOpenDashboard={() => {
            if (user) {
              setViewMode('dashboard');
              navigateToPath('/dashboard');
            } else {
              handleOpenAuth('signin');
            }
          }}
          onLogout={handleLogout}
        />
      );
    }

    // Default Landing View: Public Global Home Page
    return (
      <GlobalHomePage
        user={user}
        events={events}
        teams={teams}
        isLoadingEvents={isLoadingBackend}
        selectedSharedEvent={sharedEvent}
        onSelectSharedEvent={handleSelectSharedEvent}
        onCloseSharedEvent={handleCloseSharedEvent}
        onRegisterEvent={handleRegisterFromGlobal}
        onOpenAuth={handleOpenAuth}
        onNavigateHost={handleNavigateHost}
        onOpenPricing={handleOpenPricing}
        onOpenInfoPage={handleOpenInfoPage}
        onOpenDashboard={() => {
          if (user) {
            setViewMode('dashboard');
            navigateToPath('/dashboard');
          } else {
            handleOpenAuth('signin');
          }
        }}
        onLogout={handleLogout}
      />
    );
  };

  if (maintenanceState.active) {
    return (
      <MaintenancePage
        title={maintenanceState.title}
        message={maintenanceState.message}
        maintenanceUntil={maintenanceState.maintenanceUntil}
        isAutoMaintenance={maintenanceState.autoMaintenance}
      />
    );
  }

  return (
    <>
      {viewMode !== 'notfound' && (
        <BackendActivityIndicator initialLoading={!maintenanceState.checked || (isLoadingBackend && events.length === 0)} />
      )}
      {renderContent()}
      {viewMode !== 'notfound' && <ReportIssueModal />}
      <ToastAlert alert={appAlert} onClose={() => setAppAlert(null)} />
    </>
  );
}
