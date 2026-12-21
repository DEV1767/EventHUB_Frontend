import React, { useState, useEffect } from 'react';
import Auth from './Auth';
import StudentDashboard from './components/dashboard/StudentDashboard';
import FacultyDashboard from './components/dashboard/FacultyDashboard';
import { fetchAllEvents } from './api/events';
import { fetchMyRegistrations } from './api/teams';
import { getCurrentUser, logoutUser } from './api/auth';

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('eventhub_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Central live state for all events & registered teams fetched from backend
  const [events, setEvents] = useState([]);
  const [teams, setTeams] = useState([]);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);

  // Sync user and backend data on mount or user login
  useEffect(() => {
    let isMounted = true;

    const loadBackendData = async () => {
      setIsLoadingBackend(true);
      try {
        // 1. Fetch live events from Express backend
        const eventsRes = await fetchAllEvents({ limit: 50 });
        if (isMounted && eventsRes?.data?.events) {
          setEvents(eventsRes.data.events);
        }
      } catch (err) {
        console.warn('Backend events sync notice:', err.message);
      }

      // 2. If authenticated, fetch user's live registrations/passes & refresh profile
      if (user) {
        try {
          const [regRes, meRes] = await Promise.allSettled([
            fetchMyRegistrations(),
            getCurrentUser(),
          ]);

          if (isMounted && regRes.status === 'fulfilled' && regRes.value?.data) {
            setTeams(regRes.value.data);
          }

          if (isMounted && meRes.status === 'fulfilled' && meRes.value?.data?.user) {
            const freshUser = meRes.value.data.user;
            localStorage.setItem('eventhub_user', JSON.stringify(freshUser));
            setUser(freshUser);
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
  }, [user?._id || user?.email]);

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    setTeams([]);
  };

  // When faculty creates or edits an event with custom form requirements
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
  };

  // Student registration updates
  const handleUpdateTeams = (newTeams) => {
    setTeams(newTeams);
  };

  const handleUpdateEvents = (newEvents) => {
    setEvents(newEvents);
  };

  // Active Authenticated Session: Strict Role Isolation
  if (user) {
    // 1. DEDICATED FACULTY ORGANIZER DASHBOARD (Only faculty can access)
    if (['organiser', 'faculty'].includes(user.role)) {
      return (
        <FacultyDashboard
          user={user}
          events={events}
          teams={teams}
          onSaveEvent={handleSaveEvent}
          onLogout={handleLogout}
        />
      );
    }

    // 2. DEDICATED STUDENT DASHBOARD (Students only, connected to backend)
    return (
      <StudentDashboard
        user={user}
        sharedEvents={events}
        sharedTeams={teams}
        isLoadingData={isLoadingBackend}
        onUpdateEvents={handleUpdateEvents}
        onUpdateTeams={handleUpdateTeams}
        onLogout={handleLogout}
      />
    );
  }

  // Login / Registration View
  return (
    <div className="w-full h-screen min-h-screen overflow-hidden bg-[#FF6B00] lg:bg-white selection:bg-[#FF6B00] selection:text-white">
      <Auth
        onLoginSuccess={(loggedInUser) => {
          localStorage.setItem('eventhub_user', JSON.stringify(loggedInUser));
          setUser(loggedInUser);
        }}
        onDemoLogin={() => {
          const studentUser = {
            name: 'Demo Student',
            email: 'student@campus.edu',
            collegename: 'Campus Portal',
            department: 'Computer Science',
            usn: 'DEMO2026',
            role: 'student',
          };
          localStorage.setItem('eventhub_user', JSON.stringify(studentUser));
          setUser(studentUser);
        }}
        onDemoFacultyLogin={() => {
          const facultyUser = {
            name: 'Event Organiser',
            email: 'organiser@campus.edu',
            collegename: 'Campus Portal',
            department: 'Academic Council',
            employeeId: 'FAC-2026',
            designation: 'Event Organiser',
            role: 'organiser',
          };
          localStorage.setItem('eventhub_user', JSON.stringify(facultyUser));
          setUser(facultyUser);
        }}
        onDemoCoordinatorLogin={() => {
          const coordinatorUser = {
            name: 'Arjun Kumar',
            email: 'arjun.ai@jnnce.ac.in',
            collegename: 'Campus Portal',
            department: 'AIML',
            usn: '4JN23AI042',
            role: 'Organiser',
            isCoordinator: true,
            upiId: 'arjun.coordinator@okaxis',
            phonenumber: '9845012345',
          };
          localStorage.setItem('eventhub_user', JSON.stringify(coordinatorUser));
          setUser(coordinatorUser);
        }}
      />
    </div>
  );
}
