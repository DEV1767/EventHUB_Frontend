import React, { useState, useEffect, useMemo, useRef } from 'react';
import StudentRagChat from './StudentRagChat';
import TeamRegistrationModal from './TeamRegistrationModal';
import EventDetailsModal from './EventDetailsModal';
import FileExpenseClaimModal from './FileExpenseClaimModal';
import PurchaseRequestModal from './PurchaseRequestModal';
import InspectReceiptModal from './InspectReceiptModal';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import EventKnowledgeBaseModal from './EventKnowledgeBaseModal';
import AssignMentorModal from './AssignMentorModal';
import QrCheckInModal from './QrCheckInModal';
import PptShortlistReviewPanel from './PptShortlistReviewPanel';
import TeamPostRegistrationActions from './TeamPostRegistrationActions';
import TeamPaymentVerificationControls from './TeamPaymentVerificationControls';
import PaginationControls from './PaginationControls';
import IdCardPreviewModal from './IdCardPreviewModal';
import { teamMatchesSearch } from '../../utils/teamFilters';
import { EventCardSkeleton, ToastAlert } from '../global/EventHubLoader';
import { ThemeMenuItem } from '../global/ThemeToggleButton';
import { getEffectiveEventStatus, isEventRegistrationClosed, isUserCoordinatorForEvent } from '../../utils/eventRegistration';
import { getRulebookDownloadUrl } from '../../utils/safeUrl';
import {
  Home,
  User,
  Camera,
  Pencil,
  Calendar,
  LayoutGrid,
  Users,
  UserPlus,
  Sparkles,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Bell,
  LogOut,
  X,
  QrCode,
  MapPin,
  Clock,
  CheckCircle2,
  Compass,
  FileCheck2,
  Search,
  Filter,
  Download,
  Send,
  Receipt,
  IndianRupee,
  Bot,
  Menu,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Printer,
  CalendarCheck,
  Building2,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Check,
  Eye,
  Plus,
  ShieldAlert,
  RotateCcw,
  RefreshCw,
  Smartphone,
  Upload,
  CreditCard,
  Share2,
  Trash2,
  Copy,
  Mail,
  Settings,
  IdCard,
} from 'lucide-react';
import { updateUserProfile, updateProfilePicture, uploadIdCard, updateNoticeStateApi } from '../../api/auth';
import { prepareConstrainedImage } from '../../utils/imageCompressor';
import { fetchAllEvents } from '../../api/events';
import { fetchEventExpensesApi, deleteRejectedExpenseApi } from '../../api/expenses';
import { fetchMyRegistrations, verifyQrCheckInApi, fetchEventTeamsApi, resendTeamHallPassApi } from '../../api/teams';
import { fetchEventCoordinatorsApi } from '../../api/events';
import { isTeamEligibleForHallPass } from '../../utils/eventRegistration';
import ProfilePasswordCard from './ProfilePasswordCard';
import ExportEventModal from './ExportEventModal';

const isTeamForActiveEvent = (team) =>
  Boolean(
    team &&
    team.eventId &&
    (typeof team.eventId !== 'object' || team.eventId.status !== 'Deleted')
  );

// Mapper: Converts Backend Registered Team to UI Pass Object
export function mapTeamToPass(team, currentUserId = '') {
  if (!isTeamForActiveEvent(team)) return null;
  const eventObj = (typeof team.eventId === 'object' && team.eventId) ? team.eventId : {};
  const rawEventId = (typeof team.eventId === 'string')
    ? team.eventId
    : (team.eventId?._id || team.eventId?.id || team.event?._id || team.event?.id || team.event || '');
  const eventDate = eventObj.startDate ? new Date(eventObj.startDate) : new Date(team.createdAt || Date.now());
  const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const leaderIdStr = String(team.leaderId?._id || team.leaderId || '');
  const resolvedRole = team.role || (currentUserId && leaderIdStr && leaderIdStr !== String(currentUserId) ? 'Team Member' : 'Team Lead');

  const derivedPassStatus = team.checkedIn
    ? 'Checked In'
    : team.registrationStatus === 'confirmed'
      ? 'Confirmed Entry'
      : team.registrationStatus === 'cancelled'
        ? 'Cancelled'
        : team.paymentStatus === 'pending' && Number(team.amountPaid || eventObj.registrationFee || 0) > 0
          ? 'Payment Verification Pending'
          : team.submissionStatus === 'awaiting_submission'
            ? 'Payment Verified • Submit PPT'
            : team.submissionStatus === 'pending'
              ? 'PPT Under Review'
              : team.submissionStatus === 'shortlisted' && team.finalPayment?.status === 'pending'
                ? 'Shortlisted • Final Fee Due'
                : team.status || team.registrationStatus || 'Registration Pending';

  return {
    id: team._id || team.id,
    eventId: String(rawEventId || eventObj._id || eventObj.id || ''),
    day: eventDate.getDate(),
    month: monthNames[eventDate.getMonth()],
    weekday: dayNames[eventDate.getDay()],
    dateStr: eventDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' }),
    title: eventObj.title || team.event || team.teamName || 'Campus Event',
    category: eventObj.category || 'Campus Event',
    organizer: eventObj.organizingDepartment || eventObj.collegename || 'EventHub',
    time: eventDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    venue: eventObj.venue || 'Main Campus Hall',
    gate: team.checkedIn ? 'Checked In' : 'Gate 1 • Main Hall',
    ticketId: team.registrationNumber || `EVH-${String(team._id || team.id).slice(-8).toUpperCase()}`,
    qrCodeVal: team.qrCode || '',
    isPassGenerationEnabled: eventObj.isPassGenerationEnabled !== false,
    isMealDistributionEnabled: eventObj.isMealDistributionEnabled !== false,
    status: derivedPassStatus,
    registrationStatus: team.registrationStatus || 'pending',
    paymentStatus: team.paymentStatus || 'not_required',
    submissionStatus: team.submissionStatus || 'not_required',
    finalPayment: team.finalPayment || null,
    attendanceRequired: 'ID Verification at Entry',
    prerequisites: 'Carry student ID',
    teamName: team.teamName || team.name,
    teamRole: resolvedRole,
    domainTrack: team.domainTrack || '',
    projectConcept: team.projectConcept || '',
    members: team.members || [],
    rawTeam: team,
  };
}

// Mapper: Converts Backend Event to UI Event Object
export function mapBackendEvent(ev) {
  if (!ev) return null;
  const startDate = ev.startDate ? new Date(ev.startDate) : new Date();
  const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  return {
    id: ev._id || ev.id,
    _id: ev._id || ev.id,
    day: startDate.getDate(),
    month: monthNames[startDate.getMonth()],
    weekday: dayNames[startDate.getDay()],
    date: startDate.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }),
    dateStr: startDate.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }),
    title: ev.title,
    description: ev.description,
    category: ev.category || 'General',
    department: ev.department || 'Campus',
    venue: ev.venue || 'Campus Venue',
    gate: 'Gate 1 • Main Hall',
    time: startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    prize:
      (Number(ev.prizes?.totalPool) || 0) > 0
        ? `₹${Number(ev.prizes.totalPool).toLocaleString()} Prize Pool`
        : (Number(ev.prizes?.first) || 0) > 0
          ? `1st Prize ₹${Number(ev.prizes.first).toLocaleString()}`
          : ev.category === 'Hackathon'
            ? 'Prize Pool & Certificates'
            : 'Verified Participation Certificate',
    prizes: ev.prizes || { first: 0, second: 0, third: 0, totalPool: 0 },
    collectWinnerBankDetails: Boolean(ev.collectWinnerBankDetails),
    customQuestions: ev.customQuestions || ev.formConfiguration?.customQuestions || [],
    isAiChatEnabled: ev.isAiChatEnabled !== false,
    isPassGenerationEnabled: ev.isPassGenerationEnabled !== false,
    isMealDistributionEnabled: ev.isMealDistributionEnabled !== false,
    foodSlots: ev.foodSlots || [],
    mentors: ev.mentors || [],
    startDate: ev.startDate || null,
    endDate: ev.endDate || null,
    registrationStartDate: ev.registrationStartDate || null,
    registrationEndDate: ev.registrationEndDate || null,
    registrationStatus: ev.registrationStatus || 'Open',
    isRegistrationClosed: Boolean(ev.isRegistrationClosed),
    registeredCount: Number(ev.registeredCount || 0),
    status: isEventRegistrationClosed(ev)
      ? getEffectiveEventStatus(ev) === 'Completed'
        ? 'Completed'
        : 'Registration Closed'
      : getEffectiveEventStatus(ev) === 'Ongoing'
        ? 'Ongoing • Open'
        : ev.status === 'Upcoming'
          ? 'Open for Registration'
          : ev.status || 'Active',
    isTeamEvent: ev.participationType === 'Team' || ev.isTeamEvent,
    participationType: ev.participationType || (ev.isTeamEvent ? 'Team' : 'Individual'),
    teamSize: ev.teamSize || { min: 1, max: 1 },
    maxParticipants: ev.maxParticipants || 100,
    registrationFee: ev.registrationFee || 0,
    paymentUpiId: ev.paymentUpiId || '',
    paymentQrCode: ev.paymentQrCode || null,
    paymentCollectionMode: ev.paymentCollectionMode || 'manual_upi',
    formConfiguration: ev.formConfiguration || {},
    organizer: ev.createdBy?.name || ev.organizingDepartment || ev.organizer || 'Event Organiser',
    organizerEmail: ev.createdBy?.email || ev.contactEmail || '',
    banner: ev.banner?.url || ev.banner || '',
    rules: ev.rules || [],
    rulebookDocument: ev.rulebookDocument || null,
    submissionSettings: ev.submissionSettings || {},
    coordinators: ev.coordinators || [],
    raw: ev,
  };
}

export default function StudentDashboard({
  user,
  onLogout,
  sharedEvents = [],
  onUpdateEvents,
  sharedTeams = [],
  onUpdateTeams,
  isLoadingData = false,
  initialTab = null,
  initialRegisterEvent = null,
  onConsumeInitialRegisterEvent = null,
  onOpenEventPage = null,
}) {
  // Pure Light Mode (Clean Enterprise Campus Theme)
  const isDark = false;

  // Navigation tab state: defaults to coordinator if user has coordinator role/flag, or initialTab
  const [activeTab, setActiveTab] = useState(() => {
    if (initialTab) return initialTab;
    if (user?.initialTab) return user.initialTab;
    if (user?.isCoordinator || user?.role === 'Organiser' || user?.email === 'arjun.ai@jnnce.ac.in') {
      return 'coordinator';
    }
    return 'explore';
  });

  // Keep activeTab synced if initialTab prop changes
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Mobile sidebar state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Profile menu dropdown state + outside-click / Escape ref (reliable inside backdrop-blur headers)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const handlePointerDown = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  // Copied registration ID indicator
  const [copiedRegId, setCopiedRegId] = useState(null);
  const [previewIdCard, setPreviewIdCard] = useState(null);

  // Floating RAG Chatbot state (Bottom-Right Floating Popover)
  const [ragChatOpen, setRagChatOpen] = useState(false);
  const [activeRagEvent, setActiveRagEvent] = useState(null);

  const handleOpenRagForEvent = (event) => {
    setActiveRagEvent(event);
    setRagChatOpen(true);
  };

  // Team Registration Modal state
  const [teamRegModalOpen, setTeamRegModalOpen] = useState(false);
  const [teamRegEvent, setTeamRegEvent] = useState(null);

  const handleOpenTeamRegistration = (event) => {
    if (!event) return;
    const evIdStr = String(event._id || event.id || '');
    const isCoordForThisEvent =
      isUserCoordinatorForEvent(event, student) ||
      assignedCoordinatorEvents.some((ce) => String(ce._id || ce.id || '') === evIdStr);
    if (isCoordForThisEvent) {
      setUpdateFeedback(`You are assigned as a Coordinator for "${event?.title || 'this event'}" and cannot participate in it.`);
      setTimeout(() => setUpdateFeedback(''), 3500);
      return;
    }
    if (isEventRegistrationClosed(event)) {
      setUpdateFeedback(`Registration is closed for "${event?.title || 'this event'}".`);
      setTimeout(() => setUpdateFeedback(''), 3000);
      return;
    }
    if (isUserRegisteredForEvent(event)) {
      setActiveTab('overview');
      setUpdateFeedback(`You are already registered for "${event?.title || 'this event'}".`);
      setTimeout(() => setUpdateFeedback(''), 3000);
      return;
    }
    setTeamRegEvent(event);
    setTeamRegModalOpen(true);
  };

  // Event Details Modal state
  const [eventDetailsModalOpen, setEventDetailsModalOpen] = useState(false);
  const [activeEventDetails, setActiveEventDetails] = useState(null);
  const [knowledgeBaseEvent, setKnowledgeBaseEvent] = useState(null);
  const [mentorsModalEvent, setMentorsModalEvent] = useState(null);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [exportModalEvent, setExportModalEvent] = useState(null);
  const [resendingPassTeamId, setResendingPassTeamId] = useState(null);
  const [copiedEventId, setCopiedEventId] = useState(null);

  const handleOpenEventDetails = (event) => {
    if (onOpenEventPage) {
      onOpenEventPage(event?.raw || event);
      return;
    }
    setActiveEventDetails(event);
    setEventDetailsModalOpen(true);
  };

  const handleShareEvent = async (e, ev) => {
    e?.stopPropagation?.();
    const eventId = ev?._id || ev?.id;
    if (!eventId) return;
    const shareUrl = `${window.location.origin}/events/${eventId}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: ev.title || 'EventHub Event',
          text: `Check out ${ev.title || 'this event'} on EventHub!`,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Fallback to clipboard copy if native share is dismissed or unavailable
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedEventId(eventId);
      setUpdateFeedback('Shareable event link copied to clipboard!');
      setTimeout(() => setCopiedEventId(null), 2000);
      setTimeout(() => setUpdateFeedback(''), 5500);
    } catch {
      setUpdateFeedback(`Share link: ${shareUrl}`);
      setTimeout(() => setUpdateFeedback(''), 4000);
    }
  };

  // ========================================================
  // COORDINATOR OUT-OF-POCKET EXPENSE CLAIMS (PRD ST-02, Module 4)
  // ========================================================
  const [coordinatorClaims, setCoordinatorClaims] = useState([]);
  const [coordCanReviewPpt, setCoordCanReviewPpt] = useState(false);
  const [coordTeams, setCoordTeams] = useState([]);
  const [coordSubTab, setCoordSubTab] = useState('claims'); // 'claims' | 'payments' | 'ppt'
  const [showCoordMoreTools, setShowCoordMoreTools] = useState(false);
  const [coordTeamSearch, setCoordTeamSearch] = useState('');
  const [coordTeamFilter, setCoordTeamFilter] = useState('all');
  const [coordTeamPage, setCoordTeamPage] = useState(1);
  const [coordTeamPageSize, setCoordTeamPageSize] = useState(10);
  const [expandedCoordTeamIds, setExpandedCoordTeamIds] = useState({});
  const [fileClaimModalOpen, setFileClaimModalOpen] = useState(false);
  const [purchaseRequestModalOpen, setPurchaseRequestModalOpen] = useState(false);
  const [uploadingBillForRequest, setUploadingBillForRequest] = useState(null);


  const [inspectingClaim, setInspectingClaim] = useState(null);
  const [expandedClaimIds, setExpandedClaimIds] = useState({});
  const [deletingClaimId, setDeletingClaimId] = useState(null);
  const [claimPendingDelete, setClaimPendingDelete] = useState(null);
  const [coordClaimSearch, setCoordClaimSearch] = useState('');
  const [coordClaimStatusFilter, setCoordClaimStatusFilter] = useState('all');

  const handleDeleteRejectedClaim = (claim) => {
    if (!claim?._id && !claim?.id) return;
    setClaimPendingDelete(claim);
  };

  const confirmDeleteRejectedClaim = async () => {
    const claim = claimPendingDelete;
    const id = claim?._id || claim?.id;
    if (!id) return;
    setDeletingClaimId(String(id));
    try {
      await deleteRejectedExpenseApi(id);
      setCoordinatorClaims((prev) => prev.filter((c) => String(c._id || c.id) !== String(id)));
      setClaimPendingDelete(null);
      setUpdateFeedback('Rejected claim deleted permanently.');
      setTimeout(() => setUpdateFeedback(''), 3000);
    } catch (err) {
      setUpdateFeedback(err?.message || 'Failed to delete rejected claim.');
      setTimeout(() => setUpdateFeedback(''), 4000);
    } finally {
      setDeletingClaimId(null);
    }
  };

  // ========================================================
  // COORDINATOR EVENT DELEGATION & EXPIRATION LOGIC
  // (Only visible/accessible if student is appointed as a coordinator)
  // ========================================================
  const isUserCoordinatorRole = Boolean(
    user?.isCoordinator ||
    user?.role === 'Organiser' ||
    user?.role === 'coordinator' ||
    user?.roleTrack ||
    user?.email === 'arjun.ai@jnnce.ac.in' ||
    user?.email === 'student@campus.edu' ||
    user?.isDemo ||
    user?.initialTab === 'coordinator'
  );

  const getInitialCoordinatorEvents = () => {
    // Check real backend events where user is listed as coordinator
    if (Array.isArray(sharedEvents)) {
      const studentEmail = (user?.email || '').toLowerCase().trim();
      const studentId = String(user?._id || user?.id || '');
      const matched = sharedEvents.filter((ev) => {
        if (!ev || !Array.isArray(ev.coordinators)) return false;
        return ev.coordinators.some((c) => {
          if (!c) return false;
          if (typeof c === 'string') return c === studentId || c.toLowerCase() === studentEmail;
          return (
            c._id === studentId ||
            c.id === studentId ||
            c.userId === studentId ||
            (c.email && c.email.toLowerCase() === studentEmail)
          );
        });
      });
      if (matched.length > 0) {
        return matched.map((ev) => ({
          _id: ev._id || ev.id,
          id: ev._id || ev.id,
          title: ev.title || ev.name,
          category: ev.category || 'Campus Event',
          department: ev.department || 'Engineering',
          status: ev.status || 'Active',
          submissionSettings: ev.submissionSettings || ev.raw?.submissionSettings || {},
          isMealDistributionEnabled: ev.isMealDistributionEnabled !== false,
          foodSlots: Array.isArray(ev.foodSlots) ? ev.foodSlots : [],
          delegatedRole: 'Student Coordinator',
          appointedBy: ev.createdBy?.name || 'Event Organiser',
          appointedAt: ev.startDate || new Date().toISOString().split('T')[0],
        }));
      }
    }

    return [];
  };

  const [assignedCoordinatorEvents, setAssignedCoordinatorEvents] = useState(getInitialCoordinatorEvents);

  // Sync assigned events if user changes or faculty assigns this student
  useEffect(() => {
    const eventsForUser = getInitialCoordinatorEvents();
    if (eventsForUser.length > 0 && assignedCoordinatorEvents.length === 0) {
      setAssignedCoordinatorEvents(eventsForUser);
    }
  }, [user, isUserCoordinatorRole]);

  // Determines whether coordinator section is enabled for this student
  const isStudentCoordinator = assignedCoordinatorEvents.length > 0;

  const [selectedCoordEventId, setSelectedCoordEventId] = useState(() =>
    assignedCoordinatorEvents[0]
      ? assignedCoordinatorEvents[0]._id || assignedCoordinatorEvents[0].id
      : ''
  );

  // Sync selectedCoordEventId if delegations are dynamically assigned
  useEffect(() => {
    if (!selectedCoordEventId && assignedCoordinatorEvents.length > 0) {
      setSelectedCoordEventId(assignedCoordinatorEvents[0]._id || assignedCoordinatorEvents[0].id);
    }
  }, [selectedCoordEventId, assignedCoordinatorEvents]);

  // Sync live expenses & faculty-granted PPT review access for the selected coordinator event
  useEffect(() => {
    let active = true;
    setCoordCanReviewPpt(false);
    setCoordTeams([]);
    setCoordSubTab((prev) => (prev === 'ppt' ? 'claims' : prev));

    if (selectedCoordEventId) {
      fetchEventExpensesApi(selectedCoordEventId)
        .then((res) => {
          if (!active) return;
          const claims = res?.data?.expenses || (Array.isArray(res?.data) ? res.data : []);
          setCoordinatorClaims(claims);
        })
        .catch(() => { });

      fetchEventCoordinatorsApi(selectedCoordEventId)
        .then((res) => {
          if (!active) return;
          const list = Array.isArray(res?.data) ? res.data : [];
          const myEntry = list.find((c) => {
            const cUserId = c.userId?._id || c.userId?.id || c.userId;
            const cEmail = (c.userId?.email || c.student?.email || '').toLowerCase();
            return (
              (user?._id && cUserId && String(cUserId) === String(user._id)) ||
              (user?.email && cEmail && cEmail === user.email.toLowerCase())
            );
          });
          const allowed = Boolean(myEntry?.canReviewSubmissions);
          setCoordCanReviewPpt(allowed);
          if (allowed) {
            fetchEventTeamsApi(selectedCoordEventId)
              .then((tRes) => {
                if (!active) return;
                setCoordTeams(Array.isArray(tRes?.data) ? tRes.data : []);
              })
              .catch(() => { });
          }
        })
        .catch(() => { });
    }
    return () => {
      active = false;
    };
  }, [selectedCoordEventId, user?._id, user?.email]);

  // Safely resolve the currently selected coordinator event
  const currentCoordEvent =
    assignedCoordinatorEvents.find((ev) => (ev._id || ev.id) === selectedCoordEventId) ||
    assignedCoordinatorEvents[0] ||
    null;

  const isCoordEventDeleted = !currentCoordEvent || currentCoordEvent.status === 'Deleted';
  const isCoordEventEnded = currentCoordEvent?.status === 'Ended' || currentCoordEvent?.status === 'Closed';
  const isCoordAccessDenied = isCoordEventDeleted || isCoordEventEnded;
  const isCoordPptRequired = Boolean(
    currentCoordEvent?.submissionSettings?.isRequired || currentCoordEvent?.raw?.submissionSettings?.isRequired
  );

  const filteredCoordTeams = useMemo(() => {
    return coordTeams.filter((team) => {
      if (!teamMatchesSearch(team, coordTeamSearch)) return false;
      if (coordTeamFilter === 'pending') {
        return team.paymentStatus === 'pending' || team.finalPayment?.status === 'pending';
      }
      if (coordTeamFilter === 'verified') {
        return team.paymentStatus === 'verified' || team.finalPayment?.status === 'verified';
      }
      return true;
    });
  }, [coordTeams, coordTeamSearch, coordTeamFilter]);

  useEffect(() => {
    setCoordTeamPage(1);
  }, [selectedCoordEventId, coordTeamSearch, coordTeamFilter, coordTeamPageSize]);

  const paginatedCoordTeams = useMemo(() => {
    const start = (coordTeamPage - 1) * coordTeamPageSize;
    return filteredCoordTeams.slice(start, start + coordTeamPageSize);
  }, [filteredCoordTeams, coordTeamPage, coordTeamPageSize]);

  // First active appointed event to easily recover from Ended/Deleted states
  const activeDelegationEvent = assignedCoordinatorEvents.find(
    (ev) => ev.status !== 'Ended' && ev.status !== 'Closed' && ev.status !== 'Deleted'
  );

  // Dynamic User Profile state (backed by real user prop and localStorage)
  const initialName = user?.name || user?.fullname || user?.username || user?.email?.split('@')[0] || 'Student';
  const initialAvatar =
    user?.profilePicture?.url ||
    (typeof user?.profilePicture === 'string' ? user?.profilePicture : null) ||
    user?.avatar ||
    user?.avatarUrl ||
    user?.photoURL ||
    null;

  const initialIdCard =
    user?.idCard?.url ||
    (typeof user?.idCard === 'string' ? user?.idCard : null) ||
    null;

  const [currentName, setCurrentName] = useState(initialName);
  const [isNameLocked, setIsNameLocked] = useState(() => Boolean(user?.name?.trim() || user?.fullname?.trim()));
  const [currentAvatar, setCurrentAvatar] = useState(initialAvatar);
  const [currentIdCard, setCurrentIdCard] = useState(initialIdCard);
  const [isUploadingIdCard, setIsUploadingIdCard] = useState(false);
  const [idCardPreviewModal, setIdCardPreviewModal] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(initialName);
  const [updateFeedback, setUpdateFeedback] = useState('');

  // Synchronize name, avatar, and idCard if user prop updates
  useEffect(() => {
    if (user?.name) {
      setCurrentName(user.name);
      setNameInput(user.name);
    }
    const avatar =
      user?.profilePicture?.url ||
      (typeof user?.profilePicture === 'string' ? user?.profilePicture : null) ||
      user?.avatar;
    if (avatar) {
      setCurrentAvatar(avatar);
    }
    const idCard =
      user?.idCard?.url ||
      (typeof user?.idCard === 'string' ? user?.idCard : null);
    if (idCard) {
      setCurrentIdCard(idCard);
    }
    if (user?.name?.trim() || user?.fullname?.trim()) {
      setIsNameLocked(true);
    }
  }, [user]);

  // Persist user updates to localStorage
  const persistUserUpdate = (updatedFields) => {
    try {
      const saved = localStorage.getItem('eventhub_user');
      const parsed = saved ? JSON.parse(saved) : {};
      const updated = { ...parsed, ...updatedFields };
      localStorage.setItem('eventhub_user', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Real Backend College ID Card Upload (locked once uploaded)
  const handleIdCardUpload = async (e) => {
    if (currentIdCard) return;
    const file = e.target.files?.[0];
    if (file) {
      try {
        setIsUploadingIdCard(true);
        setUpdateFeedback('Optimizing and compressing ID card image...');
        const compressed = await prepareConstrainedImage(file, { maxKB: 200, maxWidth: 960, maxHeight: 960 });

        const reader = new FileReader();
        reader.onload = (uploadEvent) => {
          const base64Url = uploadEvent.target?.result;
          setCurrentIdCard(base64Url);
        };
        reader.readAsDataURL(compressed);

        setUpdateFeedback('Uploading college ID card to profile...');
        const res = await uploadIdCard(compressed);
        const cloudUrl = res?.data?.idCard?.url || res?.data?.url;
        if (cloudUrl) {
          setCurrentIdCard(cloudUrl);
          persistUserUpdate({
            idCard: { url: cloudUrl },
          });
        }
        setUpdateFeedback('College ID card verified and saved to profile!');
      } catch (err) {
        console.warn('Backend ID card upload notice:', err.message);
        setUpdateFeedback(err.message || 'Failed to upload ID card');
      } finally {
        setIsUploadingIdCard(false);
        setTimeout(() => setUpdateFeedback(''), 4000);
      }
    }
  };

  // Real Backend Profile Photo Upload (connects to /api/v1/users/avatar)
  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const prevAvatar = currentAvatar;
      const originalKB = (file.size / 1024).toFixed(1);
      try {
        setUpdateFeedback(`Optimizing photo (${originalKB} KB)...`);
        const compressed = await prepareConstrainedImage(file, { maxKB: 200, maxWidth: 600, maxHeight: 600 });
        const finalKB = (compressed.size / 1024).toFixed(1);

        setUpdateFeedback(`Uploading photo (${finalKB} KB)...`);
        const res = await updateProfilePicture(compressed);
        const cloudUrl = res?.data?.profilePicture?.url || res?.data?.url;
        if (cloudUrl) {
          setCurrentAvatar(cloudUrl);
          persistUserUpdate({
            profilePicture: { url: cloudUrl },
            avatar: cloudUrl,
          });
        }
        setUpdateFeedback(`Profile photo updated (${finalKB} KB)!`);
      } catch (err) {
        setCurrentAvatar(prevAvatar);
        setUpdateFeedback(err?.message || 'Unable to update profile photo.');
      }
      e.target.value = '';
      setTimeout(() => setUpdateFeedback(''), 5000);
    }
  };

  // Real Backend Name Save (locked once set)
  const handleSaveName = async (e) => {
    e?.preventDefault();
    if (isNameLocked) {
      setIsEditingName(false);
      return;
    }
    if (nameInput.trim()) {
      const trimmed = nameInput.trim();
      setCurrentName(trimmed);
      setIsNameLocked(true);
      setIsEditingName(false);
      persistUserUpdate({
        name: trimmed,
      });

      try {
        setUpdateFeedback('Saving name to server...');
        await updateUserProfile({ name: trimmed });
        setUpdateFeedback('Name updated successfully!');
      } catch (err) {
        console.warn('Backend name update notice:', err.message);
        setUpdateFeedback(err.message || 'Saved locally');
      }
      setTimeout(() => setUpdateFeedback(''), 3500);
    }
  };

  // Student Profile Data (purely derived from authenticated student account)
  const rawUsn = user?.usn || user?.rollNumber || '';
  // Real USN/Roll Number must contain letters and not be a phone number
  const isUsnPhone = /^[+]?[0-9]{7,15}$/.test(String(rawUsn).trim().replace(/[\s-]/g, ''));
  const sanitizedUsn = !isUsnPhone && /[A-Za-z]/.test(rawUsn) ? rawUsn : '';

  const student = {
    name: currentName,
    email: user?.email || '',
    collegename: (user?.collegename || user?.college || 'Campus Portal').toUpperCase(),
    department: user?.department || 'Department Student',
    deptShort: user?.department ? user.department.split(' ').map((w) => w[0]).join('') : '',
    usn: sanitizedUsn,
    semester: user?.semester || '',
    academicYear: '2026–2027',
    phonenumber: user?.phonenumber || '',
    avatar: currentAvatar,
    idCard: currentIdCard ? { url: currentIdCard } : user?.idCard,
  };

  // Live Teams & Events state
  const [teams, setTeams] = useState(() =>
    Array.isArray(sharedTeams) ? sharedTeams.filter(isTeamForActiveEvent) : []
  );
  const [directoryEvents, setDirectoryEvents] = useState(() =>
    Array.isArray(sharedEvents) ? sharedEvents.map(mapBackendEvent).filter(Boolean) : []
  );

  // Sync when sharedEvents prop changes
  useEffect(() => {
    if (Array.isArray(sharedEvents) && sharedEvents.length > 0) {
      setDirectoryEvents(sharedEvents.map(mapBackendEvent).filter(Boolean));
    }
  }, [sharedEvents]);

  // Sync when sharedTeams prop changes
  useEffect(() => {
    if (Array.isArray(sharedTeams)) {
      setTeams(sharedTeams.filter(isTeamForActiveEvent));
    }
  }, [sharedTeams]);

  // Fallback direct backend fetch if parent props were empty
  useEffect(() => {
    let active = true;
    const fetchDirect = async () => {
      if (directoryEvents.length === 0) {
        try {
          const res = await fetchAllEvents({ limit: 50 });
          if (active && res?.data?.events) {
            setDirectoryEvents(res.data.events.map(mapBackendEvent).filter(Boolean));
          }
        } catch {
          // handled
        }
      }
      if (teams.length === 0) {
        try {
          const regRes = await fetchMyRegistrations();
          if (active && regRes?.data) {
            setTeams(Array.isArray(regRes.data) ? regRes.data.filter(isTeamForActiveEvent) : []);
          }
        } catch {
          // handled
        }
      }
    };
    fetchDirect();
    return () => {
      active = false;
    };
  }, []);

  // Silent tab-focus refresh (60s cooldown, zero polling, zero idle server hours)
  useEffect(() => {
    let lastFocusRefreshAt = Date.now();
    let active = true;
    const handleVisibilityChange = async () => {
      if (!active || document.visibilityState !== 'visible') return;
      if (Date.now() - lastFocusRefreshAt < 60 * 1000) return;
      lastFocusRefreshAt = Date.now();
      try {
        const [evRes, regRes] = await Promise.allSettled([
          fetchAllEvents({ limit: 50 }),
          fetchMyRegistrations(),
        ]);
        if (!active) return;
        if (evRes.status === 'fulfilled' && evRes.value?.data?.events) {
          setDirectoryEvents(evRes.value.data.events.map(mapBackendEvent).filter(Boolean));
        }
        if (regRes.status === 'fulfilled' && Array.isArray(regRes.value?.data)) {
          setTeams(regRes.value.data.filter(isTeamForActiveEvent));
        }
      } catch {
        // Silent background refresh never blocks or alerts
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Dynamic Coordinator Delegations: Sync real events from directory
  useEffect(() => {
    if (!Array.isArray(directoryEvents) || directoryEvents.length === 0) return;

    const studentEmail = (user?.email || student?.email || '').toLowerCase().trim();
    const studentId = String(user?._id || user?.id || '');

    const realAppointedEvents = directoryEvents.filter((ev) => {
      if (!ev) return false;
      const coords = ev.coordinators || ev.raw?.coordinators || [];
      return coords.some((c) => {
        if (!c) return false;
        if (typeof c === 'string') return c === studentId || c.toLowerCase() === studentEmail;
        const cid = String(c._id || c.id || c.userId || '');
        const cEmail = (c.email || '').toLowerCase().trim();
        return (studentId && cid === studentId) || (studentEmail && cEmail === studentEmail);
      });
    });

    if (realAppointedEvents.length > 0) {
      setAssignedCoordinatorEvents((prev) => {
        let changed = false;
        const merged = [...prev];
        realAppointedEvents.forEach((ev) => {
          const evId = ev._id || ev.id;
          const idx = merged.findIndex((m) => (m._id || m.id) === evId);
          const mapped = {
            _id: evId,
            id: evId,
            title: ev.title || ev.name,
            category: ev.category || 'Campus Event',
            department: ev.department || 'Engineering',
            status: ev.status || (ev.registrationStatus === 'Closed' ? 'Ended' : 'Active'),
            submissionSettings: ev.submissionSettings || ev.raw?.submissionSettings || {},
            isMealDistributionEnabled: ev.isMealDistributionEnabled !== false,
            foodSlots: Array.isArray(ev.foodSlots) ? ev.foodSlots : [],
            delegatedRole: 'Student Coordinator',
            appointedBy: ev.createdBy?.name || 'Event Organiser',
            appointedAt: ev.startDate || (idx >= 0 ? merged[idx].appointedAt : ''),
          };
          if (idx >= 0) {
            const existing = merged[idx];
            const nextObj = { ...existing, ...mapped };
            if (
              existing.title !== nextObj.title ||
              existing.category !== nextObj.category ||
              existing.department !== nextObj.department ||
              existing.status !== nextObj.status ||
              existing.appointedBy !== nextObj.appointedBy ||
              existing.appointedAt !== nextObj.appointedAt ||
              existing.isMealDistributionEnabled !== nextObj.isMealDistributionEnabled ||
              JSON.stringify(existing.submissionSettings) !== JSON.stringify(nextObj.submissionSettings) ||
              JSON.stringify(existing.foodSlots) !== JSON.stringify(nextObj.foodSlots)
            ) {
              merged[idx] = nextObj;
              changed = true;
            }
          } else {
            merged.unshift(mapped);
            changed = true;
          }
        });
        return changed ? merged : prev;
      });
    }
  }, [directoryEvents, user?._id, user?.id, user?.email, student?.email]);

  // Live Hall Passes derived strictly from real registered teams/passes
  const upcomingEvents = teams.map((t) => mapTeamToPass(t, user?._id || user?.id || '')).filter(Boolean);

  // Helper to verify if the student is already registered for an event
  const isUserRegisteredForEvent = (ev) => {
    if (!ev) return false;
    const targetId = String(ev._id || ev.id || '');
    const targetTitle = (ev.title || ev.name || '').trim().toLowerCase();

    // 1. Check registered teams list
    if (Array.isArray(teams) && teams.length > 0) {
      const foundInTeams = teams.some((t) => {
        if (!t) return false;
        const tEventId = String(
          (typeof t.eventId === 'object' ? t.eventId?._id || t.eventId?.id : t.eventId) ||
          (typeof t.event === 'object' ? t.event?._id || t.event?.id : t.event) ||
          ''
        );
        if (targetId && tEventId && targetId === tEventId) return true;

        const tTitle = (
          (typeof t.eventId === 'object' ? t.eventId?.title : null) ||
          (typeof t.event === 'object' ? t.event?.title : null) ||
          (typeof t.event === 'string' ? t.event : '') ||
          t.teamName ||
          ''
        ).trim().toLowerCase();

        if (targetTitle && tTitle && (targetTitle === tTitle || tTitle.includes(targetTitle) || targetTitle.includes(tTitle))) {
          return true;
        }
        return false;
      });
      if (foundInTeams) return true;
    }

    // 2. Check hall passes
    if (Array.isArray(upcomingEvents) && upcomingEvents.length > 0) {
      const foundInPasses = upcomingEvents.some((p) => {
        if (!p) return false;
        if (targetId && (String(p.id) === targetId || String(p.eventId) === targetId)) return true;
        const pTitle = (p.title || '').trim().toLowerCase();
        if (targetTitle && pTitle && (targetTitle === pTitle || pTitle.includes(targetTitle) || targetTitle.includes(pTitle))) {
          return true;
        }
        return false;
      });
      if (foundInPasses) return true;
    }

    // 3. Fallback for optimistic updates
    if (ev.status === 'Team Registered' || ev.status === 'Pass Confirmed' || ev.isRegistered) {
      return true;
    }

    return false;
  };

  const getPassForEvent = (ev) => {
    if (!ev) return null;
    const targetId = String(ev._id || ev.id || '');
    const targetTitle = (ev.title || ev.name || '').trim().toLowerCase();

    return upcomingEvents.find((p) => {
      if (!p) return false;
      if (targetId && (String(p.id) === targetId || String(p.eventId) === targetId)) return true;
      const pTitle = (p.title || '').trim().toLowerCase();
      if (targetTitle && pTitle && (targetTitle === pTitle || pTitle.includes(targetTitle) || targetTitle.includes(pTitle))) return true;
      return false;
    }) || null;
  };

  // Auto-open registration modal if redirected from Global Home Page after login
  useEffect(() => {
    if (!initialRegisterEvent || isLoadingData) return;

    const mapped = initialRegisterEvent.raw ? initialRegisterEvent : mapBackendEvent(initialRegisterEvent);
    const targetEv = mapped || initialRegisterEvent;

    if (isEventRegistrationClosed(targetEv)) {
      setUpdateFeedback(`Registration is closed for "${targetEv?.title || 'this event'}".`);
      setTimeout(() => setUpdateFeedback(''), 3000);
      onConsumeInitialRegisterEvent?.();
      return;
    }

    if (isUserRegisteredForEvent(targetEv)) {
      setActiveTab('overview');
      setUpdateFeedback(`You are already registered for "${targetEv?.title || 'this event'}".`);
      setTimeout(() => setUpdateFeedback(''), 3000);
      onConsumeInitialRegisterEvent?.();
      return;
    }

    setTeamRegEvent(targetEv);
    setTeamRegModalOpen(true);
    onConsumeInitialRegisterEvent?.();
  }, [initialRegisterEvent, isLoadingData, teams]);

  // Dynamic Milestone Notifications (each lifecycle step has its own unique ID so
  // deleting an old notice never blocks future notices like Shortlisted / Confirmed)
  const noticeStorageKey = String(user?._id || user?.id || user?.email || 'student');
  const readKey = `eventhub_read_notices_${noticeStorageKey}`;
  const deletedKey = `eventhub_deleted_notices_${noticeStorageKey}`;

  const loadNoticeMap = (key) => {
    try {
      const saved = localStorage.getItem(key);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  };

  const [hydratedNoticeKey, setHydratedNoticeKey] = useState(noticeStorageKey);
  const [readNotices, setReadNotices] = useState(() => loadNoticeMap(readKey));
  const [deletedNotices, setDeletedNotices] = useState(() => loadNoticeMap(deletedKey));

  // Re-load stored maps when user identity finishes hydrating so we NEVER overwrite saved deletes with {}
  useEffect(() => {
    if (hydratedNoticeKey !== noticeStorageKey) {
      setReadNotices(loadNoticeMap(readKey));
      setDeletedNotices(loadNoticeMap(deletedKey));
      setHydratedNoticeKey(noticeStorageKey);
    }
  }, [noticeStorageKey, hydratedNoticeKey, readKey, deletedKey]);

  useEffect(() => {
    if (hydratedNoticeKey !== noticeStorageKey) return;
    try {
      localStorage.setItem(readKey, JSON.stringify(readNotices));
    } catch { }
  }, [readNotices, readKey, hydratedNoticeKey, noticeStorageKey]);

  useEffect(() => {
    if (hydratedNoticeKey !== noticeStorageKey) return;
    try {
      localStorage.setItem(deletedKey, JSON.stringify(deletedNotices));
    } catch { }
  }, [deletedNotices, deletedKey, hydratedNoticeKey, noticeStorageKey]);

  const notices = useMemo(() => {
    const items = [];

    // 1. Team registration, payment, shortlisting & confirmation milestones
    upcomingEvents.forEach((pass, i) => {
      const pid = String(pass.id || i);
      const teamLabel = pass.teamName ? ` (${pass.teamName})` : '';
      const hasPass = isTeamEligibleForHallPass(pass);

      // Always record initial registration notice (deletable independently)
      items.push({
        id: `reg-submitted-${pid}`,
        title: `Team Registered: ${pass.title}`,
        description: `Your team${teamLabel} is registered with ID ${pass.ticketId} for ${pass.venue}.`,
        category: 'Registration',
        time: 'Registered',
        unread: !readNotices[`reg-submitted-${pid}`],
        iconType: 'team',
        actionTab: 'overview',
        actionLabel: 'View Registration',
      });

      // Payment milestone
      if (pass.paymentStatus === 'verified' || pass.paymentStatus === 'paid') {
        items.push({
          id: `pay-verified-${pid}`,
          title: `Payment Verified: ${pass.title}`,
          description: `Registration fee verified for ${pass.ticketId}. ${pass.submissionStatus === 'awaiting_submission' ? 'You can now submit your PPT link.' : 'Your entry is moving forward.'}`,
          category: 'Payment',
          time: 'Verified',
          unread: !readNotices[`pay-verified-${pid}`],
          iconType: 'pass',
          actionTab: 'overview',
          actionLabel: 'View Details',
        });
      } else if (pass.paymentStatus === 'rejected') {
        items.push({
          id: `pay-rejected-${pid}`,
          title: `Payment Needs Attention: ${pass.title}`,
          description: `Payment verification failed for ${pass.ticketId}. Please check your registration and re-upload proof if needed.`,
          category: 'Payment',
          time: 'Action Needed',
          unread: !readNotices[`pay-rejected-${pid}`],
          iconType: 'alert',
          actionTab: 'overview',
          actionLabel: 'Review Payment',
        });
      }

      // Shortlist / PPT milestones
      if (pass.submissionStatus === 'pending') {
        items.push({
          id: `ppt-pending-${pid}`,
          title: `PPT Submitted: ${pass.title}`,
          description: `Your submission for${teamLabel || ' this event'} (${pass.ticketId}) is currently under review by the organisers.`,
          category: 'Shortlist',
          time: 'In Review',
          unread: !readNotices[`ppt-pending-${pid}`],
          iconType: 'team',
          actionTab: 'overview',
          actionLabel: 'View Status',
        });
      } else if (pass.submissionStatus === 'shortlisted') {
        const finalFeeDue = pass.finalPayment?.status === 'pending';
        items.push({
          id: `ppt-shortlisted-${pid}`,
          title: `🎉 Shortlisted: ${pass.title}`,
          description: finalFeeDue
            ? `Congratulations! Your team${teamLabel} is shortlisted (${pass.ticketId}). Complete the final fee payment to confirm your spot.`
            : `Congratulations! Your team${teamLabel} has been shortlisted for ${pass.venue} (${pass.ticketId}).`,
          category: 'Shortlist',
          time: finalFeeDue ? 'Fee Due' : 'Shortlisted',
          unread: !readNotices[`ppt-shortlisted-${pid}`],
          iconType: 'pass',
          actionTab: 'overview',
          actionLabel: finalFeeDue ? 'Pay Final Fee' : 'View Registration',
        });
      } else if (pass.submissionStatus === 'rejected') {
        items.push({
          id: `ppt-rejected-${pid}`,
          title: `Submission Update: ${pass.title}`,
          description: `Your submission for${teamLabel || ' this event'} (${pass.ticketId}) was not shortlisted for the next round.`,
          category: 'Shortlist',
          time: 'Not Selected',
          unread: !readNotices[`ppt-rejected-${pid}`],
          iconType: 'alert',
          actionTab: 'overview',
          actionLabel: 'View Details',
        });
      }

      // Confirmed registration / Hall Pass milestone
      if (pass.registrationStatus === 'confirmed') {
        items.push({
          id: `reg-confirmed-${pid}`,
          title: `Registration Confirmed: ${pass.title}`,
          description: hasPass
            ? `Registration ID ${pass.ticketId} is confirmed for ${pass.venue}. Your QR Hall Pass has been sent to your email.`
            : `Registration ID ${pass.ticketId} is confirmed for ${pass.venue}. Keep your Registration ID ready at the venue.`,
          category: 'Registration',
          time: 'Confirmed',
          unread: !readNotices[`reg-confirmed-${pid}`],
          iconType: 'pass',
          actionTab: 'overview',
          actionLabel: 'View Registration',
        });
      }
    });

    // 2. Coordinator expense & buy-request milestones
    coordinatorClaims.forEach((claim) => {
      const cid = String(claim._id || claim.id || '');
      if (!cid) return;
      const amt = `₹${Number(claim.approvedAmount || claim.requestedAmount || 0).toLocaleString('en-IN')}`;
      if (claim.requestStage === 'pre_approval' && claim.preApprovalStatus === 'approved') {
        items.push({
          id: `claim-buy-approved-${cid}`,
          title: `Approved to Buy: ${claim.title}`,
          description: `Your purchase request for ${amt} was approved. Upload your bill receipt after purchasing.`,
          category: 'Expense',
          time: 'Upload Bill',
          unread: !readNotices[`claim-buy-approved-${cid}`],
          iconType: 'pass',
          actionTab: 'coordinator',
          actionLabel: 'Open Claims',
        });
      } else if (claim.requestStage === 'pre_approval' && claim.preApprovalStatus === 'rejected') {
        items.push({
          id: `claim-buy-rejected-${cid}`,
          title: `Purchase Rejected: ${claim.title}`,
          description: claim.preApprovalRejectionReason || claim.rejectionReason || `Your ${amt} purchase request was declined.`,
          category: 'Expense',
          time: 'Rejected',
          unread: !readNotices[`claim-buy-rejected-${cid}`],
          iconType: 'alert',
          actionTab: 'coordinator',
          actionLabel: 'View Reason',
        });
      } else if (claim.paymentStatus === 'paid' || claim.approvalStatus === 'reimbursed') {
        items.push({
          id: `claim-reimbursed-${cid}`,
          title: `Claim Reimbursed: ${amt}`,
          description: `${claim.title} has been settled${claim.settlementTransactionId ? ` (UTR: ${claim.settlementTransactionId})` : ''}.`,
          category: 'Expense',
          time: 'Paid',
          unread: !readNotices[`claim-reimbursed-${cid}`],
          iconType: 'pass',
          actionTab: 'coordinator',
          actionLabel: 'View Claim',
        });
      } else if (claim.approvalStatus === 'rejected') {
        items.push({
          id: `claim-rejected-${cid}`,
          title: `Bill Rejected: ${claim.title}`,
          description: claim.rejectionReason || `Your expense claim for ${amt} was rejected.`,
          category: 'Expense',
          time: 'Rejected',
          unread: !readNotices[`claim-rejected-${cid}`],
          iconType: 'alert',
          actionTab: 'coordinator',
          actionLabel: 'View Reason',
        });
      }
    });

    // Show newest milestones first (latest lifecycle steps appear on top) and exclude deleted notices
    return items.reverse().filter((n) => !deletedNotices[n.id]);
  }, [upcomingEvents, coordinatorClaims, readNotices, deletedNotices]);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationFilter, setNotificationFilter] = useState('all');
  const unreadNoticesCount = notices.filter((n) => n.unread).length;

  // Merge server-synced MongoDB notice IDs from /users/me (0 extra reads on load!)
  useEffect(() => {
    const serverRead = Array.isArray(user?.readNoticeIds) ? user.readNoticeIds : [];
    const serverDismissed = Array.isArray(user?.dismissedNoticeIds) ? user.dismissedNoticeIds : [];
    if (serverRead.length > 0) {
      setReadNotices((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const id of serverRead) {
          if (!next[id]) {
            next[id] = true;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
    if (serverDismissed.length > 0) {
      setDeletedNotices((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const id of serverDismissed) {
          if (!next[id]) {
            next[id] = true;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, [user?.readNoticeIds, user?.dismissedNoticeIds]);

  const handleMarkAllNoticesRead = () => {
    const ids = notices.map((n) => n.id);
    if (ids.length === 0) return;
    const updated = { ...readNotices };
    ids.forEach((id) => {
      updated[id] = true;
    });
    setReadNotices(updated);
    updateNoticeStateApi({ readIds: ids }).catch(() => { });
  };

  const handleToggleNoticeRead = (id) => {
    const nextIsRead = !readNotices[id];
    setReadNotices((prev) => ({ ...prev, [id]: nextIsRead }));
    updateNoticeStateApi(nextIsRead ? { readIds: [id] } : { unreadIds: [id] }).catch(() => { });
  };

  const handleDeleteNotice = (id) => {
    setDeletedNotices((prev) => ({ ...prev, [id]: true }));
    updateNoticeStateApi({ dismissedIds: [id] }).catch(() => { });
  };

  const handleClearAllNotices = () => {
    const ids = notices.map((n) => n.id);
    if (ids.length === 0) return;
    const updated = { ...deletedNotices };
    ids.forEach((id) => {
      updated[id] = true;
    });
    setDeletedNotices(updated);
    updateNoticeStateApi({ dismissedIds: ids }).catch(() => { });
  };

  const handleStudentTeamUpdated = (updatedTeam) => {
    if (!updatedTeam) return;
    const updId = String(updatedTeam._id || updatedTeam.id || '');
    setTeams((prev) => {
      const next = prev.map((t) =>
        String(t._id || t.id) === updId ? { ...t, ...updatedTeam } : t
      );
      onUpdateTeams?.(next);
      return next;
    });
  };

  const handleCoordTeamUpdated = (updatedTeam) => {
    if (!updatedTeam) return;
    const updId = String(updatedTeam._id || updatedTeam.id || '');
    setCoordTeams((prev) =>
      prev.map((t) => (String(t._id || t.id) === updId ? { ...t, ...updatedTeam } : t))
    );
  };

  const handleResendCoordHallPass = async (cTeam) => {
    const tid = cTeam?._id || cTeam?.id;
    if (!tid || resendingPassTeamId) return;
    setResendingPassTeamId(String(tid));
    try {
      const res = await resendTeamHallPassApi(tid);
      const sentTo = res?.data?.sentTo || 'team leader email';
      const nextCount = res?.data?.resendCount ?? (Number(cTeam?.hallPassResendCount || 0) + 1);
      const limit = res?.data?.resendLimit ?? 3;
      setCoordTeams((prev) =>
        prev.map((t) =>
          String(t._id || t.id) === String(tid)
            ? { ...t, hallPassResendCount: nextCount, hallPassResendLimit: limit }
            : t
        )
      );
      setUpdateFeedback(`Hall Pass resent to ${sentTo} (${nextCount}/${limit}) for "${cTeam.teamName || cTeam.name || 'team'}".`);
    } catch (err) {
      setUpdateFeedback(err?.message || 'Failed to resend Hall Pass email.');
    } finally {
      setResendingPassTeamId(null);
      setTimeout(() => setUpdateFeedback(''), 4000);
    }
  };

  // Handle successful team registration
  const handleTeamRegisterSuccess = (newTeam, newEventPass) => {
    const updatedTeams = [newTeam, ...teams];
    setTeams(updatedTeams);
    onUpdateTeams?.(updatedTeams);

    // Update status in directoryEvents
    setDirectoryEvents((prev) => {
      const updated = prev.map((e) =>
        e.title === newTeam.event || (e.id === newTeam.eventId) || e.title.includes(newTeam.event) || newTeam.event?.includes?.(e.title)
          ? { ...e, status: 'Team Registered' }
          : e
      );
      onUpdateEvents?.(updated);
      return updated;
    });

    // Switch to overview to show registration & registration ID
    setActiveTab('overview');
    const regEvObj = typeof newTeam?.eventId === 'object' ? newTeam.eventId : newEventPass;
    const passWillIssue = regEvObj?.isPassGenerationEnabled !== false && newTeam?.isPassGenerationEnabled !== false;
    setUpdateFeedback(
      newTeam?.registrationStatus === 'confirmed'
        ? passWillIssue
          ? `Registered! Reg ID ${newTeam.registrationNumber || ''} — your QR Hall Pass has been emailed to you.`
          : `Registered! Reg ID ${newTeam.registrationNumber || ''} confirmed.`
        : `Registration submitted! Reg ID ${newTeam.registrationNumber || ''} — check status updates here.`
    );
    setTimeout(() => setUpdateFeedback(''), 5500);
  };

  return (
    <div
      className="w-full flex bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#FF6B00] selection:text-white transition-colors duration-200 min-h-screen"
    >
      {/* ========================================================
          1. ENTERPRISE SIDEBAR NAVIGATION
         ======================================================== */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200/90 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] flex flex-col justify-between transition-transform duration-200 ease-out lg:translate-x-0 ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full overflow-y-auto no-scrollbar p-4 sm:p-5">
          {/* Institution & Portal Title */}
          <div className="pb-4 border-b border-slate-200/90 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/eventhub-logo.png"
                alt="EventHub"
                className="w-10 h-10 object-contain flex-shrink-0"
              />
              <span className="font-black text-xl tracking-tight text-slate-900">
                EventHub
              </span>
            </div>
            {/* Close button on mobile drawer */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Groups */}
          <div className="mt-5 flex-1 space-y-5">
            <div>
              <nav className="space-y-1.5">
                {[
                  { id: 'explore', label: 'Home', icon: Home },
                  { id: 'overview', label: 'Overview', icon: LayoutGrid },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileSidebarOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all cursor-pointer overflow-hidden ${isActive
                        ? 'bg-orange-50 text-[#FF6B00] font-bold border-l-4 border-[#FF6B00] shadow-xs'
                        : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100 font-semibold'
                        }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                        <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-[#FF6B00] stroke-[2.4]' : 'text-slate-400 stroke-[2]'}`} />
                        <span className="text-sm font-semibold truncate block leading-none">{item.label}</span>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            {isStudentCoordinator && (() => {
              const pendingPayCount = coordTeams.filter(
                (t) => t.paymentStatus === 'pending' || t.finalPayment?.status === 'pending'
              ).length;
              const coordItems = [
                { id: 'coord-claims', subTab: 'claims', label: 'Expense Claims', icon: Receipt },
                {
                  id: 'coord-payments',
                  subTab: 'payments',
                  label: 'Teams & Payments',
                  icon: CheckCircle2,
                  badge: pendingPayCount > 0 ? String(pendingPayCount) : '',
                },
                ...(isCoordPptRequired && coordCanReviewPpt
                  ? [{ id: 'coord-ppt', subTab: 'ppt', label: 'PPT Review', icon: FileCheck2 }]
                  : []),
                { id: 'scan', label: 'Gate Scanner', icon: QrCode, badge: 'Gate' },
              ];
              return (
                <div>
                  <p className="px-3 mb-2 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
                    Coordinator
                  </p>
                  <nav className="space-y-1.5">
                    {coordItems.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        item.subTab && activeTab === 'coordinator' && coordSubTab === item.subTab;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (item.id === 'scan') {
                              setQrScannerOpen(true);
                            } else {
                              setActiveTab('coordinator');
                              setCoordSubTab(item.subTab);
                            }
                            setMobileSidebarOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all cursor-pointer overflow-hidden ${isActive
                            ? 'bg-orange-50 text-[#FF6B00] font-bold border-l-4 border-[#FF6B00] shadow-xs'
                            : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100 font-semibold'
                            }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                            <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-[#FF6B00] stroke-[2.4]' : 'text-slate-400 stroke-[2]'}`} />
                            <span className="text-sm font-semibold truncate block leading-none">{item.label}</span>
                          </div>
                          {item.badge && (
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold flex-shrink-0 ml-1.5 whitespace-nowrap ${item.id === 'coord-payments'
                              ? 'bg-[#FF6B00] text-white'
                              : isActive
                                ? 'bg-orange-100 text-[#FF6B00]'
                                : 'bg-slate-100 text-slate-600'
                              }`}>
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>
              );
            })()}

            <div>
              <p className="px-3 mb-2 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
                Account
              </p>
              <nav className="space-y-1.5">
                {[
                  { id: 'profile', label: 'Profile', icon: User },
                  { id: 'settings', label: 'Settings', icon: Settings },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileSidebarOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all cursor-pointer overflow-hidden ${isActive
                        ? 'bg-orange-50 text-[#FF6B00] font-bold border-l-4 border-[#FF6B00] shadow-xs'
                        : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100 font-semibold'
                        }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                        <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-[#FF6B00] stroke-[2.4]' : 'text-slate-400 stroke-[2]'}`} />
                        <span className="text-sm font-semibold truncate block leading-none">{item.label}</span>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Student Identity Bottom Card */}
          <div className="pt-3.5 mt-3 border-t border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full overflow-hidden bg-black text-white font-mono text-sm font-bold flex items-center justify-center border border-orange-200 flex-shrink-0">
                <img
                  src={student.avatar || '/default-avatar.png'}
                  alt={student.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/default-avatar.png';
                  }}
                />
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold truncate text-slate-900">{student.name}</p>
                <p className="text-xs text-slate-500 truncate">{student.usn || student.department || student.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-30 lg:hidden backdrop-blur-xs"
        ></div>
      )}

      {/* ========================================================
          2. MAIN VIEWPORT (Offset by sidebar on desktop)
         ======================================================== */}
      <div
        className="flex-1 lg:pl-64 flex flex-col min-w-0 min-h-screen"
      >
        {/* TOP BAR */}
        <header className="flex-shrink-0 z-30 h-14 px-4 sm:px-8 flex items-center justify-between border-b bg-white/95 border-slate-200/90 backdrop-blur-md transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 truncate">
              <span className="text-xs font-bold text-slate-900 uppercase">{student.collegename}</span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500 truncate">{student.department}</span>
            </div>
          </div>

          {/* Right Header Utility Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Notifications Popover Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-1.5 rounded-md border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer relative"
                title="Campus Notifications & Action Notices"
              >
                <Bell className="w-3.5 h-3.5" />
                {unreadNoticesCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF6B00] text-white text-[9px] font-bold flex items-center justify-center border-2 border-white shadow-xs">
                    {unreadNoticesCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {notificationsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px] sm:bg-transparent"
                    onClick={() => setNotificationsOpen(false)}
                  ></div>
                  <div className="fixed left-3 right-3 top-16 sm:left-auto sm:right-0 sm:top-auto sm:absolute sm:mt-2 w-auto sm:w-96 max-w-sm sm:max-w-none mx-auto sm:mx-0 rounded-2xl p-4 border border-slate-200 shadow-2xl z-50 animate-view-fade bg-white text-slate-800">
                    {/* Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Bell className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
                        <span className="text-xs font-bold text-slate-900 tracking-tight truncate">
                          Notices & Action Items
                        </span>
                        {unreadNoticesCount > 0 && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-orange-100 text-[#FF6B00] font-bold flex-shrink-0">
                            {unreadNoticesCount} New
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {unreadNoticesCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllNoticesRead}
                            className="text-[10px] font-medium text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotificationsOpen(false)}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Close notification panel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Notice items */}
                    <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto no-scrollbar">
                      {notices.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-500">
                          <Bell className="w-7 h-7 text-slate-300 mx-auto mb-1.5" />
                          <p className="font-semibold text-slate-700">No notifications</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">You&apos;re all caught up!</p>
                        </div>
                      ) : (
                        notices.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3 rounded-xl border transition-all ${n.unread
                              ? 'bg-orange-50/70 border-orange-200'
                              : 'bg-slate-50 border-slate-200'
                              }`}
                          >
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 flex-shrink-0">
                                {n.iconType === 'team' && (
                                  <Users className="w-4 h-4 text-[#FF6B00]" />
                                )}
                                {n.iconType === 'pass' && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                )}
                                {n.iconType === 'alert' && (
                                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-1 mb-0.5">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    {n.title}
                                  </p>
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    <span className="text-[9px] font-mono text-slate-400 whitespace-nowrap">
                                      {n.time}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteNotice(n.id)}
                                      className="p-0.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                      title="Delete notification"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                                <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                                  {n.description}
                                </p>
                                <div className="mt-2 flex items-center justify-between pt-1 border-t border-slate-200/80">
                                  <span className="text-[9px] font-mono font-semibold text-[#FF6B00]">
                                    {n.category}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNotificationsOpen(false);
                                      if (n.actionTab) {
                                        setActiveTab(n.actionTab);
                                      } else if (n.actionEventId) {
                                        setActiveTab('overview');
                                      }
                                    }}
                                    className="text-[10px] font-semibold text-slate-700 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                                  >
                                    <span>{n.actionLabel || 'Details'}</span>
                                    <ArrowUpRight className="w-2.5 h-2.5 text-[#FF6B00]" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Footer */}
                    <div className="mt-3 pt-2.5 border-t border-slate-200 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          setActiveTab('notifications');
                        }}
                        className="text-xs font-semibold text-[#FF6B00] hover:underline flex items-center justify-center gap-1 mx-auto cursor-pointer"
                      >
                        <span>View Full Notifications Center</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-label="Open profile menu"
                title={student.name}
                className="flex items-center justify-center p-0.5 rounded-full border transition-colors cursor-pointer bg-slate-100 border-slate-200 hover:border-orange-300"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden bg-black text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                  <img
                    src={student.avatar || '/default-avatar.png'}
                    alt={student.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/default-avatar.png';
                    }}
                  />
                </div>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl p-2 border border-slate-200 shadow-xl z-50 bg-white text-slate-800 animate-view-fade">
                  <div className="px-2.5 py-2 border-b border-slate-200 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-black text-white font-mono text-xs font-bold flex items-center justify-center border border-orange-200 flex-shrink-0">
                        <img
                          src={student.avatar || '/default-avatar.png'}
                          alt={student.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/default-avatar.png';
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{student.name}</p>
                        {student.usn && <p className="text-[11px] font-mono text-slate-500 mt-0.5">{student.usn}</p>}
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">{student.department}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProfileMenuOpen(false)}
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer flex-shrink-0"
                      title="Close menu"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActiveTab('profile');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs font-medium mt-1 text-slate-700 hover:bg-slate-100 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span>My Profile</span>
                    <User className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setActiveTab('overview');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span>My Registrations</span>
                    <CalendarCheck className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <ThemeMenuItem />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout?.();
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-xs font-medium text-red-500 hover:bg-red-50 flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span>Sign Out</span>
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* WORKSPACE BODY CONTENT */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-32 sm:pb-24 max-w-7xl mx-auto w-full space-y-6">
          {activeTab === 'overview' && (() => {
            const hr = new Date().getHours();
            const greeting = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';

            return (
            <div className="space-y-5 sm:space-y-6 animate-view-fade">
              {/* WARM ORANGE HORIZON WELCOME CARD */}
              <div className="relative overflow-hidden p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-orange-200/80 bg-gradient-to-br from-[#FFF4E6] via-[#FFF9F2] to-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="absolute -top-20 -right-16 w-60 h-60 rounded-full bg-orange-300/20 blur-3xl pointer-events-none" />
                <div className="relative z-10 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/90 border border-orange-200/80 text-[10px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Student Dashboard</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    {greeting}!
                  </h1>
                </div>

                <div className="relative z-10 flex items-center gap-2 sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-extrabold shadow-md shadow-orange-500/25 transition-all cursor-pointer active:scale-[0.98] whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Explore Events</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRagChatOpen(true)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 rounded-xl bg-white hover:bg-orange-50 text-slate-700 hover:text-[#FF6B00] text-xs font-bold border border-slate-200 hover:border-orange-200 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Ask AI</span>
                  </button>
                </div>
              </div>

              {/* REGISTERED EVENTS & PASSES SECTION */}
              <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/90 bg-white shadow-xs">
                <div className="flex items-start sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                      My Event Registrations
                    </h2>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      Your registered events, team details, and Registration IDs
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className="text-xs font-bold text-[#FF6B00] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap flex-shrink-0 pt-0.5 sm:pt-0"
                  >
                    <span>Browse Events</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* All Registered Events List */}
                <div className="space-y-3">
                  {upcomingEvents.length === 0 ? (
                    <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 space-y-2">
                      <CalendarCheck className="w-9 h-9 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-700">No event registrations yet</p>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto">
                        Register for campus events to see your QR pass status and Registration IDs here.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('explore')}
                        className="mt-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#FF6B00] text-white hover:bg-[#EA5E00] shadow-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span>Explore Campus Events</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    upcomingEvents.map((event) => {
                      const linkedEvent =
                        directoryEvents.find(
                          (de) => String(de._id || de.id) === String(event.eventId)
                        ) || event;
                      const memberList = Array.isArray(event.members) ? event.members : [];
                      const trackLabel = event.rawTeam?.track || event.rawTeam?.domain;

                      return (
                        <div
                          key={event.id}
                          className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-orange-200 shadow-2xs transition-all flex flex-col gap-3.5"
                        >
                          {/* Main Row: Date Tile + Details + Vertically Centered Actions */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                            <div className="flex-1 min-w-0 space-y-2.5 sm:space-y-1.5">
                              <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                                <div className="w-12 h-12 min-w-[48px] sm:w-14 sm:h-14 sm:min-w-[56px] rounded-2xl bg-gradient-to-br from-[#FF6B00] to-[#EA580C] text-white flex flex-col items-center justify-center flex-shrink-0 text-center shadow-sm shadow-orange-500/25">
                                  <span className="text-base sm:text-lg font-black leading-none tracking-tight">
                                    {event.day}
                                  </span>
                                  <span className="text-[9.5px] sm:text-[10px] font-bold tracking-wider uppercase leading-none mt-1 text-orange-100">
                                    {event.month}
                                  </span>
                                </div>

                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h3
                                      onClick={() => handleOpenEventDetails(linkedEvent)}
                                      className="text-[15px] sm:text-base font-black text-slate-900 leading-snug hover:text-[#FF6B00] cursor-pointer transition-colors tracking-tight"
                                      title="Click to view full event details"
                                    >
                                      {event.title}
                                    </h3>
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold whitespace-nowrap">
                                      {event.status}
                                    </span>
                                  </div>

                                  <div className="text-[11.5px] sm:text-xs text-slate-500 flex flex-wrap items-center gap-x-3 sm:gap-x-2.5 gap-y-1">
                                    <span className="inline-flex items-center gap-1 text-slate-700 font-medium whitespace-nowrap">
                                      <Clock className="w-3.5 h-3.5 text-[#FF6B00] flex-shrink-0" />
                                      <span>{event.time}</span>
                                    </span>
                                    <span className="hidden sm:inline text-slate-300">•</span>
                                    <span className="inline-flex items-center gap-1 min-w-0">
                                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                      <span className="truncate">{event.venue}</span>
                                    </span>
                                    {memberList.length > 0 && (
                                      <>
                                        <span className="hidden sm:inline text-slate-300">•</span>
                                        <span className="font-semibold text-slate-600 whitespace-nowrap">
                                          {memberList.length} {memberList.length === 1 ? 'Member' : 'Members'}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Pills Row: Full card width on mobile, indented beside date tile on desktop */}
                              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:pl-[70px]">
                                {event.teamName && (
                                  <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-orange-50 text-[#FF6B00] border border-orange-200 whitespace-nowrap">
                                    Team: {event.teamName}
                                  </span>
                                )}
                                {(trackLabel || event.domainTrack) && (
                                  <span className="text-[10.5px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                                    {trackLabel || event.domainTrack}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(event.ticketId).catch(() => { });
                                    setCopiedRegId(event.id);
                                    setTimeout(() => setCopiedRegId(null), 2000);
                                  }}
                                  title="Copy Registration ID"
                                  className="inline-flex items-center gap-1.5 text-[10.5px] sm:text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-50 text-slate-800 border border-slate-200 hover:border-[#FF6B00] cursor-pointer whitespace-nowrap transition-colors"
                                >
                                  <span className="text-[#FF6B00]">ID:</span>
                                  <span>{event.ticketId}</span>
                                  {copiedRegId === event.id ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3 text-slate-400" />
                                  )}
                                </button>
                                {isTeamEligibleForHallPass(event, linkedEvent) && (
                                  <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                                    Pass Sent to Email
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Vertically Centered Action Buttons */}
                            <div className="flex items-center gap-2 pt-3 border-t border-slate-100 sm:border-t-0 sm:pt-0 flex-shrink-0">
                              <button
                                type="button"
                                onClick={(e) => handleShareEvent(e, linkedEvent)}
                                className="flex-1 sm:flex-none px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 hover:bg-orange-50 text-slate-700 hover:text-[#FF6B00] border border-slate-200 hover:border-orange-200 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                                title="Share event link"
                              >
                                {copiedEventId === (linkedEvent._id || linkedEvent.id || event.eventId) ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Share2 className="w-3.5 h-3.5 text-[#FF6B00]" />
                                )}
                                <span>Share</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEventDetails(linkedEvent)}
                                className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl text-xs font-bold bg-orange-50 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border border-orange-200 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                                title="View full event details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Details</span>
                              </button>
                            </div>
                          </div>

                          <TeamPostRegistrationActions
                            team={event}
                            eventMeta={linkedEvent}
                            onTeamUpdated={handleStudentTeamUpdated}
                            onNotify={(msg) => {
                              setUpdateFeedback(msg);
                              setTimeout(() => setUpdateFeedback(''), 4000);
                            }}
                          />
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
            );
          })()}

          {/* HOME / CAMPUS EVENTS TAB */}
          {activeTab === 'explore' && (
            <div className="space-y-6 animate-view-fade">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Campus Events</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Explore university workshops, hackathons, seminars, and cultural fests.
                  </p>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by title, department, or date..."
                    className="pl-9 pr-4 py-2 rounded-lg text-xs border border-slate-200 focus:outline-none focus:border-[#FF6B00] w-full sm:w-64 bg-white text-slate-900 shadow-xs"
                  />
                </div>
              </div>

              {/* Events Grid */}
              {isLoadingData && directoryEvents.length === 0 ? (
                <EventCardSkeleton count={3} />
              ) : directoryEvents.length === 0 ? (
                <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-slate-300 bg-white">
                  <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF6B00] flex items-center justify-center mx-auto mb-3 border border-orange-200">
                    <Calendar className="w-6 h-6 stroke-[2]" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">No Events Published Yet</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    Event organisers have not published any campus events yet. When events are created in the backend, they will appear here live!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {directoryEvents.map((ev, idx) => (
                    <div
                      key={ev.id || idx}
                      className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between gap-4"
                    >
                      <div>
                        {ev.banner && (
                          <div
                            onClick={() => handleOpenEventDetails(ev)}
                            className="mb-3.5 -mx-1 -mt-1 rounded-xl overflow-hidden border border-slate-100 bg-slate-100 h-32 sm:h-36 cursor-pointer"
                          >
                            <img
                              src={ev.banner}
                              alt={ev.title}
                              className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                            />
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-orange-100 text-[#FF6B00] border border-orange-200">
                            {ev.category}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-mono text-slate-500">{ev.date}</span>
                            <button
                              type="button"
                              onClick={(e) => handleShareEvent(e, ev)}
                              className="p-1.5 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-500 hover:text-[#FF6B00] border border-slate-200 hover:border-orange-200 transition-colors cursor-pointer"
                              title="Share event link"
                            >
                              {copiedEventId === (ev._id || ev.id) ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Share2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <h3
                          onClick={() => handleOpenEventDetails(ev)}
                          className="font-semibold text-sm text-slate-900 mb-1 hover:text-[#FF6B00] cursor-pointer transition-colors"
                          title="Click to view full event details"
                        >
                          {ev.title}
                        </h3>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {ev.venue}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <p className="text-xs font-semibold text-[#FF6B00]">{ev.prize}</p>
                          {ev.isTeamEvent && (
                            <span className="text-[10px] font-mono text-slate-500">
                              Team: {ev.teamSize?.min || 2}–{ev.teamSize?.max || 4}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-200 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className={`text-xs font-mono font-semibold whitespace-nowrap ${isUserRegisteredForEvent(ev)
                            ? 'text-emerald-600 font-bold'
                            : isEventRegistrationClosed(ev)
                              ? 'text-slate-400'
                              : 'text-slate-600'
                            }`}>
                            {isUserRegisteredForEvent(ev)
                              ? '✓ Registered'
                              : isEventRegistrationClosed(ev)
                                ? getEffectiveEventStatus(ev) === 'Completed'
                                  ? 'Completed'
                                  : 'Registration Closed'
                                : ev.status}
                          </span>

                          {(ev.rulebookDocument?.url || ev.raw?.rulebookDocument?.url) && (
                            <a
                              href={getRulebookDownloadUrl(
                                ev.rulebookDocument?.url || ev.raw?.rulebookDocument?.url,
                                ev.id || ev._id || ev.raw?._id
                              )}
                              target="_blank"
                              rel="noreferrer"
                              download
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 text-[11px] font-semibold whitespace-nowrap transition-colors"
                              title="Download Event Rulebook PDF"
                            >
                              <Download className="w-3 h-3" />
                              <span>Rulebook</span>
                            </a>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenEventDetails(ev)}
                            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-orange-50 text-slate-700 hover:text-[#FF6B00] border border-slate-300 hover:border-orange-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs whitespace-nowrap"
                            title="View full event details"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                            <span>Details</span>
                          </button>

                          {isUserRegisteredForEvent(ev) ? (
                            <button
                              type="button"
                              onClick={() => setActiveTab('overview')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
                              title="Registered! Check Overview for your Registration ID & email for your QR pass."
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                              <span>
                                {getPassForEvent(ev)?.ticketId
                                  ? `Reg: ${getPassForEvent(ev).ticketId}`
                                  : 'Registered'}
                              </span>
                            </button>
                          ) : isUserCoordinatorForEvent(ev, student) || assignedCoordinatorEvents.some((ce) => String(ce._id || ce.id || '') === String(ev._id || ev.id || '')) ? (
                            <span
                              title="Assigned coordinators cannot participate in this event"
                              className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold cursor-not-allowed select-none"
                            >
                              Coordinator (View Only)
                            </span>
                          ) : isEventRegistrationClosed(ev) ? (
                            <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 text-xs font-semibold cursor-not-allowed select-none">
                              Closed
                            </span>
                          ) : ev.isTeamEvent ? (
                            <button
                              type="button"
                              onClick={() => handleOpenTeamRegistration(ev)}
                              className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA5E00] cursor-pointer shadow-xs flex items-center gap-1.5 transition-all"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Register Team</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenTeamRegistration(ev)}
                              className="px-3 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-semibold hover:bg-[#EA5E00] cursor-pointer shadow-xs flex items-center gap-1.5 transition-all"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Register</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CAMPUS TEAMS TAB */}
          {activeTab === 'teams' && (
            <div className="space-y-6 animate-view-fade">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">Campus Collaboration Teams</h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verified rosters for hackathons, technical leagues, and academic competitions.
                  </p>
                </div>

                {(() => {
                  const openTeamEvent =
                    directoryEvents.find(
                      (e) => !isUserRegisteredForEvent(e) && !isEventRegistrationClosed(e) && e.isTeamEvent
                    ) ||
                    directoryEvents.find(
                      (e) => !isUserRegisteredForEvent(e) && !isEventRegistrationClosed(e)
                    );
                  if (!openTeamEvent) {
                    return (
                      <span className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-xs font-semibold self-start sm:self-auto select-none">
                        Registration Closed
                      </span>
                    );
                  }
                  return (
                    <button
                      type="button"
                      onClick={() => handleOpenTeamRegistration(openTeamEvent)}
                      className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Register New Team</span>
                    </button>
                  );
                })()}
              </div>

              {teams.length === 0 ? (
                <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-slate-300 bg-white">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                    <Users className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">No Teams Formed Yet</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                    You haven't registered or joined any collaboration teams yet. Form a team for hackathons and group competitions.
                  </p>
                  {(() => {
                    const openTeamEvent =
                      directoryEvents.find(
                        (e) => !isUserRegisteredForEvent(e) && !isEventRegistrationClosed(e) && e.isTeamEvent
                      ) ||
                      directoryEvents.find(
                        (e) => !isUserRegisteredForEvent(e) && !isEventRegistrationClosed(e)
                      );
                    return openTeamEvent ? (
                      <button
                        type="button"
                        onClick={() => handleOpenTeamRegistration(openTeamEvent)}
                        className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-[#FF6B00] text-white hover:bg-[#EA5E00] transition-colors cursor-pointer"
                      >
                        Register New Team
                      </button>
                    ) : (
                      <div className="mt-4 inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                        All event registrations are currently closed
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {teams.map((team, idx) => {
                    const eventTitle = team.event || team.eventId?.title || 'Campus Event';
                    const teamDisplayName = team.name || team.teamName || 'Team Roster';
                    const currentUserIdStr = String(user?._id || user?.id || '');
                    const leaderIdStr = String(team.leaderId?._id || team.leaderId || '');
                    const displayRole =
                      team.role ||
                      (currentUserIdStr && leaderIdStr && leaderIdStr !== currentUserIdStr
                        ? 'Team Member'
                        : 'Team Lead');
                    const displayStatus =
                      team.status ||
                      (team.registrationStatus === 'confirmed'
                        ? `Roster Finalized (${team.members?.length || 1}/${team.members?.length || 1} Verified)`
                        : team.paymentStatus === 'pending' && Number(team.amountPaid || team.eventId?.registrationFee || 0) > 0
                          ? 'Payment Verification Pending'
                          : team.submissionStatus === 'awaiting_submission'
                            ? 'Payment Verified • Submit PPT'
                            : team.submissionStatus === 'pending'
                              ? 'PPT Under Review'
                              : team.registrationStatus || 'Registered');
                    const isFinalized =
                      displayStatus.toLowerCase().includes('finalized') ||
                      team.registrationStatus === 'confirmed';
                    return (
                      <div
                        key={team.id || team._id || idx}
                        className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                      >
                        <div>
                          {/* Event Context Header */}
                          <div className="pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <span className="text-xs font-semibold text-[#FF6B00] bg-orange-50 border border-orange-200 px-2.5 py-1 rounded-lg">
                                {eventTitle}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenRagForEvent({ title: eventTitle, _id: team.eventId?._id || team.eventId })}
                                className="px-2 py-1 rounded-lg text-[10.5px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-[#FF6B00] border border-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                                title="Ask Assistant about this team's event"
                              >
                                <Sparkles className="w-3 h-3 text-[#FF6B00]" />
                                <span>Know Event</span>
                              </button>
                            </div>

                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border self-start sm:self-auto flex items-center gap-1.5 whitespace-nowrap ${isFinalized
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${isFinalized ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                                  }`}
                              ></span>
                              <span>{displayStatus}</span>
                            </span>
                          </div>

                          {/* Team Name & Registration ID */}
                          <div className="mt-3.5 flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h3 className="text-lg font-bold text-slate-900 tracking-tight truncate">
                                {teamDisplayName}
                              </h3>
                              <div className="flex items-center gap-2 text-xs text-slate-500 mt-1 flex-wrap">
                                <span>
                                  Designation:{' '}
                                  <strong className="text-slate-800 font-semibold">{displayRole}</strong>
                                </span>
                                {team.domainTrack && (
                                  <>
                                    <span className="text-slate-300">•</span>
                                    <span className="text-slate-600 font-medium">{team.domainTrack}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            {team.registrationNumber && (
                              <span className="text-[10px] font-mono px-2 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200 flex-shrink-0 font-medium">
                                {team.registrationNumber}
                              </span>
                            )}
                          </div>

                          {/* Registered Roster Members */}
                          <div className="mt-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Registered Members ({team.members?.length || 0})
                              </p>
                              <span className="text-[11px] font-medium text-emerald-600 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Verified Roster</span>
                              </span>
                            </div>

                            <div className="space-y-1.5">
                              {team.members?.map((m, mIdx) => (
                                <div
                                  key={mIdx}
                                  className="p-2.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/70 border border-slate-200/80 flex items-center justify-between gap-3 text-xs transition-colors"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-7 h-7 rounded-lg bg-black overflow-hidden border border-slate-200 flex items-center justify-center flex-shrink-0 shadow-2xs">
                                      <img
                                        src={
                                          m.profilePicture?.url ||
                                          (typeof m.profilePicture === 'string' ? m.profilePicture : '') ||
                                          m.avatar ||
                                          '/default-avatar.png'
                                        }
                                        alt={m.name || 'Team Member'}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          e.currentTarget.onerror = null;
                                          e.currentTarget.src = '/default-avatar.png';
                                        }}
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-semibold text-slate-900 truncate leading-tight">
                                        {m.name}
                                      </p>
                                      <p className="text-[10.5px] font-mono text-slate-500 leading-none mt-0.5">
                                        {m.usn || m.collegeId}
                                      </p>
                                    </div>
                                  </div>

                                  <span className="text-[11px] font-medium text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200 flex-shrink-0 shadow-2xs max-w-[150px] truncate text-right">
                                    {m.role || m.department}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <TeamPostRegistrationActions
                              team={team}
                              onTeamUpdated={handleStudentTeamUpdated}
                              onNotify={(msg) => {
                                setUpdateFeedback(msg);
                                setTimeout(() => setUpdateFeedback(''), 4000);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CAMPUS NOTICES & ACTION ITEMS TAB */}
          {activeTab === 'notifications' && (
            <div className="space-y-6 animate-view-fade">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                    Campus Notices
                  </h1>
                </div>
                <div className="flex items-center gap-2">
                  {unreadNoticesCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllNoticesRead}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>Mark all as read</span>
                    </button>
                  )}
                  {notices.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAllNotices}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear All</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Filter tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                {[
                  { id: 'all', label: `All Notices (${notices.length})` },
                  { id: 'unread', label: `Unread (${unreadNoticesCount})` },
                  { id: 'team', label: 'Team Rosters' },
                  { id: 'pass', label: 'Hall Pass Alerts' },
                ].map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setNotificationFilter(filter.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${notificationFilter === filter.id
                      ? 'bg-[#FF6B00] text-white font-semibold'
                      : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                      }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              {/* Notices List */}
              <div className="space-y-3.5">
                {notices.length === 0 ? (
                  <div className="p-10 text-center rounded-2xl border border-slate-200 bg-white space-y-1.5">
                    <Bell className="w-9 h-9 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-800">No campus notices</p>
                    <p className="text-xs text-slate-400">Deleted notices remain hidden.</p>
                  </div>
                ) : (
                  notices
                    .filter((n) => {
                      if (notificationFilter === 'unread') return n.unread;
                      if (notificationFilter === 'team') return n.iconType === 'team';
                      if (notificationFilter === 'pass') return n.iconType === 'pass' || n.iconType === 'alert';
                      return true;
                    })
                    .map((notice) => (
                      <div
                        key={notice.id}
                        className={`p-4 sm:p-5 rounded-2xl border transition-all ${notice.unread
                          ? 'bg-orange-50/70 border-orange-200'
                          : 'bg-white border-slate-200 shadow-xs'
                          }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${notice.iconType === 'team'
                                ? 'bg-orange-100 text-[#FF6B00]'
                                : notice.iconType === 'pass'
                                  ? 'bg-emerald-100 text-emerald-600'
                                  : 'bg-amber-100 text-amber-600'
                                }`}
                            >
                              {notice.iconType === 'team' && <Users className="w-5 h-5" />}
                              {notice.iconType === 'pass' && <CheckCircle2 className="w-5 h-5" />}
                              {notice.iconType === 'alert' && <AlertTriangle className="w-5 h-5" />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-100 text-[#FF6B00] border border-orange-200 font-semibold">
                                  {notice.category}
                                </span>
                                <span className="text-[11px] font-mono text-slate-500">
                                  {notice.time}
                                </span>
                                {notice.unread && (
                                  <span className="w-2 h-2 rounded-full bg-[#FF6B00]" title="Unread Notice"></span>
                                )}
                              </div>
                              <h3 className="text-sm font-bold text-slate-900">{notice.title}</h3>
                              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                                {notice.description}
                              </p>
                            </div>
                          </div>

                          {/* Action buttons */}
                          <div className="flex items-center gap-2 sm:self-center flex-shrink-0 pt-2 sm:pt-0 border-t border-slate-200 sm:border-t-0">
                            <button
                              type="button"
                              onClick={() => handleToggleNoticeRead(notice.id)}
                              className="px-2.5 py-1.5 rounded-lg text-xs text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                            >
                              {notice.unread ? 'Mark Read' : 'Mark Unread'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNotice(notice.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors cursor-pointer"
                              title="Delete notification"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (notice.actionTab) {
                                  setActiveTab(notice.actionTab);
                                } else if (notice.actionEventId) {
                                  setActiveTab('overview');
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FF6B00] hover:bg-[#EA5E00] text-white transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                            >
                              <span>{notice.actionLabel || 'View Action'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}

          {/* ========================================================
              COORDINATOR OPERATIONAL DESK (PRD ST-02, Module 4)
              (Strictly rendered only for appointed student coordinators)
             ======================================================== */}
          {activeTab === 'coordinator' && (
            isStudentCoordinator ? (
              <div className="space-y-6 animate-view-fade">
                {/* Professional Concluded Event State */}
                {isCoordAccessDenied ? (
                  <div className="p-8 sm:p-12 text-center rounded-3xl border border-slate-200 bg-white space-y-5 shadow-xs max-w-xl mx-auto animate-view-fade">
                    {/* Clean State Icon */}
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto border border-slate-200/80 shadow-2xs">
                      <CalendarCheck className="w-7 h-7 stroke-[2]" />
                    </div>

                    <div className="space-y-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {isCoordEventDeleted ? 'Event Inactive' : 'Event Concluded'}
                      </span>
                      <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                        {isCoordEventDeleted ? 'Event Unavailable' : 'This Event Has Concluded'}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
                        {isCoordEventDeleted
                          ? `"${currentCoordEvent?.title || 'Selected Event'}" is no longer active in the event registry.`
                          : `"${currentCoordEvent?.title}" has completed. Expense claims and updates for concluded events are closed.`}
                      </p>

                      <div className="pt-3 flex items-center justify-center gap-2.5 flex-wrap">
                        {activeDelegationEvent && (
                          <button
                            type="button"
                            onClick={() => setSelectedCoordEventId(activeDelegationEvent._id || activeDelegationEvent.id)}
                            className="px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-semibold shadow-xs transition-all cursor-pointer inline-flex items-center gap-1.5 active:scale-98"
                          >
                            <span>Switch to {activeDelegationEvent.title}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveTab('explore')}
                          className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition-all cursor-pointer shadow-2xs"
                        >
                          Explore Events
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6 animate-view-fade">
                    {/* Clean Unified Header */}
                    <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col gap-3.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight whitespace-nowrap">
                              {coordSubTab === 'payments'
                                ? 'Teams & Payments'
                                : coordSubTab === 'ppt'
                                  ? 'PPT Review'
                                  : 'Expense Claims'}
                            </h1>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-orange-50 text-[#FF6B00] border border-orange-200 font-semibold whitespace-nowrap">
                              Coordinator
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            {currentCoordEvent?.title}
                          </p>

                          {assignedCoordinatorEvents.length > 1 && (
                            <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                              {assignedCoordinatorEvents.map((ev) => (
                                <button
                                  key={ev._id || ev.id}
                                  type="button"
                                  onClick={() => setSelectedCoordEventId(ev._id || ev.id)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${selectedCoordEventId === (ev._id || ev.id)
                                    ? 'bg-[#FF6B00] text-white shadow-2xs'
                                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    }`}
                                >
                                  {ev.title}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto sm:flex-nowrap flex-shrink-0">
                          {coordSubTab === 'claims' && (
                            <button
                              type="button"
                              onClick={() => setPurchaseRequestModalOpen(true)}
                              className="w-full sm:w-auto justify-center px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-semibold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Request Purchase Approval</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setQrScannerOpen(true)}
                            className="flex-1 sm:flex-none justify-center px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs whitespace-nowrap"
                            title="Open Gate Check-In & Meal Pass QR Scanner"
                          >
                            <QrCode className="w-4 h-4 text-[#FF6B00]" />
                            <span>Scanner</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowCoordMoreTools((prev) => !prev)}
                            className={`flex-1 sm:flex-none justify-center px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${showCoordMoreTools
                              ? 'bg-orange-50 text-[#FF6B00] border-orange-200'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                          >
                            <span>More Tools</span>
                            {showCoordMoreTools ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {showCoordMoreTools && (
                        <div className="pt-3 border-t border-slate-100">
                          <div className="p-2.5 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setMentorsModalEvent(currentCoordEvent)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              title="Assign or manage mentors monitoring this event"
                            >
                              <Users className="w-3.5 h-3.5 text-[#FF6B00]" />
                              <span>
                                Assign Mentors
                                {Array.isArray(currentCoordEvent?.mentors) && currentCoordEvent.mentors.length > 0
                                  ? ` (${currentCoordEvent.mentors.length})`
                                  : ''}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setKnowledgeBaseEvent(currentCoordEvent)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-orange-50 text-[#FF6B00] text-xs font-semibold border border-orange-200 transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              title="Manage Knowledge Base & Live Updates"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Update Knowledge Base</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setExportModalEvent(currentCoordEvent)}
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-orange-50 text-slate-800 border border-slate-200 hover:border-orange-300 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              title="Export student roster & event data as Excel or PDF"
                            >
                              <Download className="w-3.5 h-3.5 text-[#FF6B00]" />
                              <span>Export Sheet (Excel / PDF)</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {coordSubTab === 'payments' && currentCoordEvent && (
                      <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3.5">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                          <div>
                            <h2 className="text-sm font-bold text-slate-900">
                              {currentCoordEvent?.isPassGenerationEnabled === false
                                ? `Registered Teams & Payments (${currentCoordEvent.title})`
                                : `Registered Teams, Payments & Hall Pass Emails (${currentCoordEvent.title})`}
                            </h2>
                          </div>
                        </div>

                        {(coordTeams.length > 0 || assignedCoordinatorEvents.length > 1) && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:flex-wrap flex-1 min-w-0">
                              {assignedCoordinatorEvents.length > 1 && (
                                <select
                                  value={selectedCoordEventId || (currentCoordEvent?._id || currentCoordEvent?.id || '')}
                                  onChange={(e) => {
                                    setSelectedCoordEventId(e.target.value);
                                    setCoordTeamPage(1);
                                  }}
                                  aria-label="Filter by event"
                                  className="w-full sm:w-auto sm:max-w-[220px] truncate px-3 py-2 sm:py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                                >
                                  {assignedCoordinatorEvents.map((ev) => (
                                    <option key={ev._id || ev.id} value={ev._id || ev.id}>
                                      {ev.title}
                                    </option>
                                  ))}
                                </select>
                              )}
                              <div className="relative w-full sm:flex-1 sm:min-w-[190px] sm:max-w-xs">
                                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                  type="text"
                                  value={coordTeamSearch}
                                  onChange={(e) => setCoordTeamSearch(e.target.value)}
                                  placeholder="Search team, member, USN, or reg ID..."
                                  className="pl-8 pr-7 py-2 sm:py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00] w-full"
                                />
                                {coordTeamSearch && (
                                  <button
                                    type="button"
                                    onClick={() => setCoordTeamSearch('')}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    title="Clear search"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="flex items-center gap-2 w-full sm:w-auto">
                                <select
                                  value={coordTeamFilter}
                                  onChange={(e) => setCoordTeamFilter(e.target.value)}
                                  className="flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                                >
                                  <option value="all">All Teams ({coordTeams.length})</option>
                                  <option value="pending">Pending Payment</option>
                                  <option value="verified">Verified Payment</option>
                                </select>
                                {paginatedCoordTeams.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const keys = paginatedCoordTeams.map((t, i) => String(t._id || t.id || i));
                                      const allOpen = keys.every((k) => expandedCoordTeamIds[k]);
                                      setExpandedCoordTeamIds((prev) => {
                                        const next = { ...prev };
                                        keys.forEach((k) => {
                                          next[k] = !allOpen;
                                        });
                                        return next;
                                      });
                                    }}
                                    className="sm:hidden px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex-shrink-0"
                                  >
                                    {paginatedCoordTeams.every((t, i) => expandedCoordTeamIds[String(t._id || t.id || i)])
                                      ? 'Collapse'
                                      : 'Expand All'}
                                  </button>
                                )}
                              </div>
                            </div>
                            {paginatedCoordTeams.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const keys = paginatedCoordTeams.map((t, i) => String(t._id || t.id || i));
                                  const allOpen = keys.every((k) => expandedCoordTeamIds[k]);
                                  setExpandedCoordTeamIds((prev) => {
                                    const next = { ...prev };
                                    keys.forEach((k) => {
                                      next[k] = !allOpen;
                                    });
                                    return next;
                                  });
                                }}
                                className="hidden sm:inline-flex px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                {paginatedCoordTeams.every((t, i) => expandedCoordTeamIds[String(t._id || t.id || i)])
                                  ? 'Collapse All Details'
                                  : 'Expand All'}
                              </button>
                            )}
                          </div>
                        )}

                        {coordTeams.length === 0 ? (
                          <p className="text-xs text-slate-500 py-4 text-center">No registered teams yet for this event.</p>
                        ) : filteredCoordTeams.length === 0 ? (
                          <p className="text-xs text-slate-500 py-4 text-center">No teams match your search or payment filter.</p>
                        ) : (
                          <>
                            <div className="space-y-3">
                              {paginatedCoordTeams.map((cTeam, idx) => {
                                const cKey = String(cTeam._id || cTeam.id || idx);
                                const isExpanded = Boolean(expandedCoordTeamIds[cKey]);
                                const hasPendingPay = cTeam.paymentStatus === 'pending' || cTeam.finalPayment?.status === 'pending';
                                const displayTeamName = cTeam.teamName || cTeam.name || 'Team';
                                const teamInitials = displayTeamName.trim().slice(0, 2).toUpperCase();
                                const regStatus = String(cTeam.registrationStatus || 'pending').toLowerCase();
                                const memberCount = Array.isArray(cTeam.members) ? cTeam.members.length : 1;
                                const leaderLabel =
                                  cTeam.leaderId?.name || cTeam.members?.[0]?.name || '';
                                const totalFeeAmount =
                                  Number(cTeam.amountPaid || 0) +
                                  (cTeam.finalPayment?.status && cTeam.finalPayment.status !== 'not_required'
                                    ? Number(cTeam.finalPayment?.amount || 0)
                                    : 0);
                                return (
                                  <div
                                    key={cKey}
                                    className={`p-3.5 sm:p-4 rounded-2xl border bg-white shadow-2xs transition-colors ${hasPendingPay
                                      ? 'border-amber-300 hover:border-amber-400'
                                      : 'border-slate-200 hover:border-orange-200'
                                      }`}
                                  >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-50 to-orange-100/80 text-[#FF6B00] border border-orange-200 font-black text-xs flex items-center justify-center flex-shrink-0">
                                          {teamInitials}
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="text-[15px] sm:text-base font-black text-slate-900 tracking-tight truncate">
                                              {displayTeamName}
                                            </h3>
                                            <span
                                              className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold uppercase ${regStatus === 'confirmed'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                : regStatus === 'cancelled'
                                                  ? 'bg-red-50 text-red-700 border-red-200'
                                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                                                }`}
                                            >
                                              {regStatus}
                                            </span>
                                            {hasPendingPay && (
                                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-bold">
                                                Verify Payment
                                              </span>
                                            )}
                                          </div>
                                          <div className="text-[11.5px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2.5 sm:gap-x-1.5 gap-y-0.5">
                                            {leaderLabel ? (
                                              <>
                                                <span className="font-semibold text-slate-700 truncate max-w-[160px] sm:max-w-none">{leaderLabel}</span>
                                                <span className="hidden sm:inline text-slate-300">·</span>
                                              </>
                                            ) : null}
                                            <span className="font-mono text-[11px] whitespace-nowrap">{cTeam.registrationNumber || 'No Reg ID'}</span>
                                            <span className="hidden sm:inline text-slate-300">·</span>
                                            <span className="whitespace-nowrap">{memberCount} {memberCount === 1 ? 'member' : 'members'}</span>
                                            {totalFeeAmount > 0 && (
                                              <>
                                                <span className="hidden sm:inline text-slate-300">·</span>
                                                <span className="font-semibold text-slate-700 whitespace-nowrap">₹{totalFeeAmount}</span>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      <div className={`${isTeamEligibleForHallPass(cTeam, currentCoordEvent) ? 'grid grid-cols-2' : 'flex'} w-full sm:w-auto sm:flex items-center gap-2 pt-2.5 border-t border-slate-100 sm:pt-0 sm:border-t-0 flex-shrink-0`}>
                                        {isTeamEligibleForHallPass(cTeam, currentCoordEvent) && (() => {
                                          const resendCount = Number(cTeam.hallPassResendCount || 0);
                                          const resendLimit = Number(cTeam.hallPassResendLimit || 3);
                                          const atResendLimit = resendCount >= resendLimit;
                                          return (
                                            <button
                                              type="button"
                                              disabled={resendingPassTeamId === cKey || atResendLimit}
                                              onClick={() => handleResendCoordHallPass(cTeam)}
                                              title={
                                                atResendLimit
                                                  ? `Resend limit reached (${resendCount}/${resendLimit}). Ask an admin to increase the limit.`
                                                  : `Resend Hall Pass QR to team leader (${resendCount}/${resendLimit} used)`
                                              }
                                              className="w-full sm:w-auto justify-center px-2.5 py-2 sm:py-1.5 rounded-lg bg-orange-50 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border border-orange-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                                            >
                                              <Mail className="w-3.5 h-3.5" />
                                              <span>
                                                {resendingPassTeamId === cKey
                                                  ? 'Sending...'
                                                  : atResendLimit
                                                    ? `Pass Limit (${resendCount}/${resendLimit})`
                                                    : `Resend (${resendCount}/${resendLimit})`}
                                              </span>
                                            </button>
                                          );
                                        })()}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedCoordTeamIds((prev) => ({
                                              ...prev,
                                              [cKey]: !prev[cKey],
                                            }))
                                          }
                                          className={`w-full sm:w-auto justify-center px-3 py-2 sm:py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${isExpanded
                                            ? 'bg-slate-900 text-white border-slate-900'
                                            : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                                            }`}
                                        >
                                          <span>{isExpanded ? 'Show Less' : 'See More'}</span>
                                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                        </button>
                                      </div>
                                    </div>

                                    {isExpanded && (
                                      <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
                                        {Array.isArray(cTeam.members) && cTeam.members.length > 0 && (
                                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                                            {cTeam.members.map((m, mIdx) => {
                                              const isLead =
                                                mIdx === 0 ||
                                                Boolean(m.role?.includes('Leader') || m.role?.includes('Lead'));
                                              const memberCardUrl =
                                                m.idCardUrl ||
                                                m.userId?.idCard?.url ||
                                                (isLead ? (cTeam.leaderIdCard?.url || cTeam.leaderId?.idCard?.url) : '');
                                              return (
                                                <div key={mIdx} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-1.5">
                                                  <div>
                                                    <div className="flex items-center justify-between gap-1">
                                                      <span className="text-[11px] font-bold text-slate-900 truncate">{m.name}</span>
                                                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-orange-100 text-[#FF6B00] font-semibold">
                                                        {isLead ? 'Lead' : 'Member'}
                                                      </span>
                                                    </div>
                                                    <p className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">{m.usn || m.collegeId || '—'}</p>
                                                  </div>
                                                  <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-200/70">
                                                    <p className="text-[10px] text-slate-400 truncate">{m.department || 'Campus'}</p>
                                                    {memberCardUrl && (
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          setPreviewIdCard({
                                                            url: memberCardUrl,
                                                            name: m.name,
                                                            role: isLead ? 'Team Leader' : 'Member',
                                                            usn: m.usn || m.collegeId || '',
                                                            teamName: cTeam.teamName || cTeam.name || '',
                                                          })
                                                        }
                                                        className="px-2 py-0.5 rounded-md bg-orange-50 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border border-orange-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors flex-shrink-0"
                                                        title="View College ID Card"
                                                      >
                                                        <IdCard className="w-3 h-3" />
                                                        <span>ID</span>
                                                      </button>
                                                    )}
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}

                                        <TeamPaymentVerificationControls
                                          team={cTeam}
                                          onTeamUpdated={handleCoordTeamUpdated}
                                          onNotify={(msg) => {
                                            setUpdateFeedback(msg);
                                            setTimeout(() => setUpdateFeedback(''), 4000);
                                          }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            <PaginationControls
                              currentPage={coordTeamPage}
                              totalItems={filteredCoordTeams.length}
                              pageSize={coordTeamPageSize}
                              onPageChange={setCoordTeamPage}
                              onPageSizeChange={(size) => {
                                setCoordTeamPageSize(size);
                                setCoordTeamPage(1);
                              }}
                              itemLabel="teams"
                            />
                          </>
                        )}
                      </div>
                    )}

                    {isCoordPptRequired && coordCanReviewPpt && coordSubTab === 'ppt' && currentCoordEvent && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm sm:text-base font-bold text-slate-900">
                            PPT Review &amp; Shortlist Confirmation Emails
                          </h2>
                        </div>
                        <PptShortlistReviewPanel
                          events={[currentCoordEvent]}
                          teams={coordTeams}
                          onTeamsUpdated={setCoordTeams}
                          selectedEventId={currentCoordEvent?._id || currentCoordEvent?.id}
                          showEventSelector={false}
                          onNotify={(msg) => {
                            setUpdateFeedback(msg);
                            setTimeout(() => setUpdateFeedback(''), 4000);
                          }}
                        />
                      </div>
                    )}

                    {coordSubTab === 'claims' && (
                      <>
                        {/* 4 Accent KPI Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                          <div className="relative overflow-hidden p-3.5 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-sm transition-shadow">
                            <span className="absolute inset-x-0 top-0 h-1 bg-[#FF6B00]" />
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] sm:text-xs font-mono uppercase text-slate-500 font-bold truncate">
                                {assignedCoordinatorEvents.length > 1
                                  ? `Assigned Events (${assignedCoordinatorEvents.length})`
                                  : 'Assigned Event'}
                              </span>
                            </div>
                            {assignedCoordinatorEvents.length > 1 ? (
                              <select
                                value={selectedCoordEventId || (currentCoordEvent?._id || currentCoordEvent?.id || '')}
                                onChange={(e) => setSelectedCoordEventId(e.target.value)}
                                aria-label="Switch assigned event"
                                className="w-full mt-1.5 px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:border-orange-300 text-[11px] sm:text-sm font-extrabold text-slate-900 focus:outline-none focus:border-[#FF6B00] cursor-pointer truncate"
                              >
                                {assignedCoordinatorEvents.map((ev) => (
                                  <option key={ev._id || ev.id} value={ev._id || ev.id}>
                                    {ev.title}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <p className="text-sm sm:text-base font-extrabold text-slate-900 mt-1 truncate">
                                {currentCoordEvent?.title || 'Selected Event'}
                              </p>
                            )}
                            <p className="text-[10px] sm:text-[11px] text-[#FF6B00] font-semibold mt-1 truncate">
                              {currentCoordEvent?.category || currentCoordEvent?.department || 'Event'}
                            </p>
                          </div>

                          <div className="relative overflow-hidden p-3.5 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-sm transition-shadow">
                            <span className="absolute inset-x-0 top-0 h-1 bg-blue-500" />
                            <span className="text-[10px] sm:text-xs font-mono uppercase text-slate-500 font-bold truncate block">Total Claims</span>
                            {(() => {
                              const activeClaims = coordinatorClaims.filter(
                                (c) => c.preApprovalStatus !== 'rejected' && c.approvalStatus !== 'rejected'
                              );
                              const activeTotal = activeClaims.reduce(
                                (s, c) => s + Number(c.approvedAmount || c.requestedAmount || 0),
                                0
                              );
                              const rejectedCount = coordinatorClaims.length - activeClaims.length;
                              return (
                                <>
                                  <p className="text-lg sm:text-2xl font-black text-slate-900 mt-1 font-mono">
                                    ₹{activeTotal.toLocaleString()}
                                  </p>
                                  <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 truncate">
                                    {activeClaims.length} active{rejectedCount > 0 ? ` • ${rejectedCount} rejected` : ''}
                                  </p>
                                </>
                              );
                            })()}
                          </div>

                          <div className="relative overflow-hidden p-3.5 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-sm transition-shadow">
                            <span className="absolute inset-x-0 top-0 h-1 bg-emerald-500" />
                            <span className="text-[10px] sm:text-xs font-mono uppercase text-slate-500 font-bold truncate block">Reimbursed</span>
                            <p className="text-lg sm:text-2xl font-black text-emerald-600 mt-1 font-mono">
                              ₹{coordinatorClaims.filter(c => c.approvalStatus === 'reimbursed').reduce((s, c) => s + (c.approvedAmount || c.requestedAmount || 0), 0).toLocaleString()}
                            </p>
                            <p className="text-[10px] sm:text-[11px] text-emerald-700 font-medium mt-0.5 truncate">Settled with UTR ✓</p>
                          </div>

                          <div className="relative overflow-hidden p-3.5 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-sm transition-shadow">
                            <span className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
                            <span className="text-[10px] sm:text-xs font-mono uppercase text-slate-500 font-bold truncate block">Under Review</span>
                            <p className="text-lg sm:text-2xl font-black text-amber-600 mt-1 font-mono">
                              ₹{coordinatorClaims.filter(c => c.approvalStatus === 'pending').reduce((s, c) => s + (c.requestedAmount || 0), 0).toLocaleString()}
                            </p>
                            <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 truncate">Awaiting Organiser</p>
                          </div>
                        </div>

                        {/* Claims History Card */}
                        {(() => {
                          const eventTitleMap = new Map();
                          [...assignedCoordinatorEvents, ...directoryEvents].forEach((ev) => {
                            const eid = String(ev?._id || ev?.id || '');
                            if (eid && (ev?.title || ev?.name)) {
                              eventTitleMap.set(eid, ev.title || ev.name);
                            }
                          });
                          const resolveClaimEventName = (c) => {
                            if (c.eventName) return c.eventName;
                            if (c.eventId && typeof c.eventId === 'object' && c.eventId.title) return c.eventId.title;
                            const eid = String(c.eventId?._id || c.eventId || '');
                            if (eid && eventTitleMap.has(eid)) return eventTitleMap.get(eid);
                            return currentCoordEvent?.title || 'Campus Event';
                          };
                          const getClaimBucket = (c) => {
                            const pre = c.requestStage === 'pre_approval';
                            if (pre && c.preApprovalStatus === 'approved') return 'approved_to_buy';
                            if (pre && c.preApprovalStatus === 'rejected') return 'rejected';
                            if (pre) return 'pending';
                            if (c.paymentStatus === 'paid' || c.approvalStatus === 'reimbursed') return 'reimbursed';
                            if (c.approvalStatus === 'rejected') return 'rejected';
                            return 'pending';
                          };
                          const normalizedQuery = coordClaimSearch.trim().toLowerCase();
                          const filteredClaims = coordinatorClaims.filter((c) => {
                            if (coordClaimStatusFilter !== 'all' && getClaimBucket(c) !== coordClaimStatusFilter) {
                              return false;
                            }
                            if (!normalizedQuery) return true;
                            const evName = resolveClaimEventName(c);
                            const hay = [
                              c.title,
                              c.category,
                              c.otherCategoryDetails,
                              c.preApprovalNote,
                              c.rejectionReason,
                              c.preApprovalRejectionReason,
                              c.settlementTransactionId,
                              c.coordinatorUpiId,
                              String(c.approvedAmount || c.requestedAmount || ''),
                              evName,
                            ]
                              .filter(Boolean)
                              .join(' ')
                              .toLowerCase();
                            return hay.includes(normalizedQuery);
                          });
                          const hasActiveFilters = Boolean(normalizedQuery) || coordClaimStatusFilter !== 'all';
                          const claimFilterOptions = [
                            { id: 'all', label: 'All' },
                            { id: 'approved_to_buy', label: 'Approved to Buy' },
                            { id: 'pending', label: 'Pending' },
                            { id: 'reimbursed', label: 'Reimbursed' },
                            { id: 'rejected', label: 'Rejected' },
                          ];

                          return (
                            <div className="p-4 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3.5">
                              {/* Header + Count */}
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                                  My Expense Claims
                                </h3>
                                <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 whitespace-nowrap">
                                  {hasActiveFilters
                                    ? `${filteredClaims.length} of ${coordinatorClaims.length}`
                                    : `${coordinatorClaims.length} ${coordinatorClaims.length === 1 ? 'Claim' : 'Claims'}`}
                                </span>
                              </div>

                              {/* Search, Event & Status Filters */}
                              {(coordinatorClaims.length > 0 || assignedCoordinatorEvents.length > 1) && (
                                <div className="space-y-2.5">
                                  <div className="flex flex-col sm:flex-row gap-2">
                                    {assignedCoordinatorEvents.length > 1 && (
                                      <select
                                        value={selectedCoordEventId || (currentCoordEvent?._id || currentCoordEvent?.id || '')}
                                        onChange={(e) => setSelectedCoordEventId(e.target.value)}
                                        aria-label="Filter claims by event"
                                        className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#FF6B00] cursor-pointer sm:max-w-[220px] truncate"
                                      >
                                        {assignedCoordinatorEvents.map((ev) => (
                                          <option key={ev._id || ev.id} value={ev._id || ev.id}>
                                            {ev.title}
                                          </option>
                                        ))}
                                      </select>
                                    )}
                                    <div className="relative flex-1">
                                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                      <input
                                        type="text"
                                        value={coordClaimSearch}
                                        onChange={(e) => setCoordClaimSearch(e.target.value)}
                                        placeholder="Search claims by title, event, category, or amount..."
                                        className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#FF6B00] transition-colors"
                                      />
                                      {coordClaimSearch && (
                                        <button
                                          type="button"
                                          onClick={() => setCoordClaimSearch('')}
                                          className="p-1 rounded-md text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                                          title="Clear search"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                                    {claimFilterOptions.map((opt) => {
                                      const isActive = coordClaimStatusFilter === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => setCoordClaimStatusFilter(opt.id)}
                                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap border transition-colors cursor-pointer ${isActive
                                            ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                            }`}
                                        >
                                          {opt.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {coordinatorClaims.length === 0 ? (
                                <div className="p-10 text-center rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
                                  <Receipt className="w-9 h-9 text-slate-300 mx-auto" />
                                  <h4 className="text-sm font-bold text-slate-800">No expense claims filed yet</h4>
                                </div>
                              ) : filteredClaims.length === 0 ? (
                                <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 space-y-2">
                                  <Search className="w-7 h-7 text-slate-300 mx-auto" />
                                  <p className="text-xs font-semibold text-slate-700">No matching claims found</p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCoordClaimSearch('');
                                      setCoordClaimStatusFilter('all');
                                    }}
                                    className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                                  >
                                    Clear filters
                                  </button>
                                </div>
                              ) : (
                                <div className="space-y-3">
                                  {filteredClaims.map((claim) => {
                                    const isPreStage = claim.requestStage === 'pre_approval';
                                    const isPrePending = isPreStage && claim.preApprovalStatus === 'pending';
                                    const isPreApproved = isPreStage && claim.preApprovalStatus === 'approved';
                                    const isPreRejected = isPreStage && claim.preApprovalStatus === 'rejected';
                                    const isReimbursed = !isPreStage && (claim.paymentStatus === 'paid' || claim.approvalStatus === 'reimbursed');
                                    const isApproved = !isPreStage && !isReimbursed && claim.approvalStatus === 'approved';
                                    const isRejected = isPreRejected || claim.approvalStatus === 'rejected';
                                    const rejectReason = isPreRejected
                                      ? (claim.preApprovalRejectionReason || claim.rejectionReason)
                                      : claim.rejectionReason;
                                    const statusLabel = isPrePending
                                      ? 'Awaiting Buy Approval'
                                      : isPreApproved
                                        ? 'Approved to Buy'
                                        : isPreRejected
                                          ? 'Purchase Rejected'
                                          : isReimbursed
                                            ? '✓ Reimbursed'
                                            : isApproved
                                              ? 'Approved'
                                              : isRejected
                                                ? 'Bill Rejected'
                                                : 'Bill Under Review';
                                    const statusClass = isPreApproved || isReimbursed
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : isApproved
                                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                        : isRejected
                                          ? 'bg-red-50 text-red-700 border border-red-200'
                                          : 'bg-amber-50 text-amber-700 border border-amber-200';
                                    const hasBill = Boolean(claim.bill?.url);
                                    const claimIdKey = String(claim._id || claim.id || '');
                                    const claimEventName = resolveClaimEventName(claim);
                                    const claimDateLabel = new Date(claim.createdAt || Date.now()).toLocaleDateString();
                                    const claimAmountLabel = `₹${(claim.approvedAmount || claim.requestedAmount || 0).toLocaleString()}`;
                                    const hasSettlementInfo = Boolean(
                                      claim.coordinatorUpiId ||
                                      claim.coordinatorBankDetails?.accountNumberLast4 ||
                                      claim.settlementTransactionId
                                    );
                                    const isClaimInfoOpen = Boolean(expandedClaimIds[claimIdKey]);
                                    const isReasonOpen = Boolean(expandedClaimIds[`reason-${claimIdKey}`]);
                                    const toggleClaimInfo = () =>
                                      setExpandedClaimIds((prev) => ({
                                        ...prev,
                                        [claimIdKey]: !prev[claimIdKey],
                                      }));
                                    const toggleReason = () =>
                                      setExpandedClaimIds((prev) => ({
                                        ...prev,
                                        [`reason-${claimIdKey}`]: !prev[`reason-${claimIdKey}`],
                                      }));

                                    return (
                                      <div
                                        key={claim._id || claim.id}
                                        className={`p-3.5 sm:p-4 rounded-2xl border bg-white shadow-2xs transition-colors ${
                                          isRejected
                                            ? 'border-red-200 hover:border-red-300'
                                            : isPreApproved
                                              ? 'border-emerald-200 hover:border-emerald-300'
                                              : 'border-slate-200 hover:border-orange-200'
                                        }`}
                                      >
                                        {/* Desktop & Tablet Layout (sm:flex) */}
                                        <div className="hidden sm:flex items-center justify-between gap-4">
                                          <div className="flex items-start gap-3.5 min-w-0 flex-1">
                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-50 to-orange-100/80 border border-orange-200 text-[#FF6B00] flex items-center justify-center flex-shrink-0 mt-0.5">
                                              <Receipt className="w-5 h-5" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                              <div className="flex items-center gap-2 flex-wrap">
                                                <h4 className="text-[15px] font-black text-slate-900 tracking-tight">{claim.title}</h4>
                                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold whitespace-nowrap">
                                                  {claim.category}
                                                </span>
                                                {isPreStage && (
                                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-50 text-[#FF6B00] border border-orange-200 font-bold whitespace-nowrap">
                                                    BUY REQUEST
                                                  </span>
                                                )}
                                                <span
                                                  className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold uppercase whitespace-nowrap ${statusClass}`}
                                                >
                                                  {statusLabel}
                                                </span>
                                              </div>
                                              <p className="text-xs text-slate-500 mt-1 font-mono">
                                                {claimEventName} • {isPreStage ? 'Requested on' : 'Filed on'} {claimDateLabel}
                                              </p>
                                              {isPreStage && claim.preApprovalNote && (
                                                <p className="text-[11px] text-slate-600 mt-0.5 italic">
                                                  Note: {claim.preApprovalNote}
                                                </p>
                                              )}
                                              {hasSettlementInfo && (
                                                <div className="mt-1 space-y-1">
                                                  <button
                                                    type="button"
                                                    onClick={toggleClaimInfo}
                                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 transition-colors cursor-pointer"
                                                  >
                                                    <Eye className="w-3 h-3" />
                                                    <span>{isClaimInfoOpen ? 'Hide Payout Info' : 'View Payout Info'}</span>
                                                  </button>
                                                  {isClaimInfoOpen && (
                                                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono space-y-0.5 max-w-md">
                                                      {claim.coordinatorUpiId && (
                                                        <div className="flex items-center justify-between gap-3">
                                                          <span className="text-slate-500">UPI ID:</span>
                                                          <span className="text-[#FF6B00] font-semibold">{claim.coordinatorUpiId}</span>
                                                        </div>
                                                      )}
                                                      {claim.coordinatorBankDetails?.accountNumberLast4 && (
                                                        <div className="flex items-center justify-between gap-3">
                                                          <span className="text-slate-500">Bank A/C:</span>
                                                          <span className="text-slate-800 font-semibold">
                                                            ••••{claim.coordinatorBankDetails.accountNumberLast4}
                                                            {claim.coordinatorBankDetails.ifscCode ? ` (${claim.coordinatorBankDetails.ifscCode})` : ''}
                                                          </span>
                                                        </div>
                                                      )}
                                                      {isReimbursed && claim.settlementTransactionId && (
                                                        <div className="flex items-center justify-between gap-3">
                                                          <span className="text-emerald-600">Bank UTR:</span>
                                                          <span className="text-emerald-700 font-bold">{claim.settlementTransactionId}</span>
                                                        </div>
                                                      )}
                                                    </div>
                                                  )}
                                                </div>
                                              )}
                                              {isRejected && rejectReason && (
                                                <div className="mt-1.5 space-y-1.5">
                                                  <button
                                                    type="button"
                                                    onClick={toggleReason}
                                                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors cursor-pointer"
                                                  >
                                                    <span>{isReasonOpen ? 'Hide Reason' : 'View Reason'}</span>
                                                    {isReasonOpen ? (
                                                      <ChevronUp className="w-3 h-3" />
                                                    ) : (
                                                      <ChevronDown className="w-3 h-3" />
                                                    )}
                                                  </button>
                                                  {isReasonOpen && (
                                                    <div className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700 max-w-xl">
                                                      <strong>Rejection Reason:</strong> {rejectReason}
                                                    </div>
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          </div>

                                          <div className="flex flex-col items-end gap-2 flex-shrink-0">
                                            <div className="text-right">
                                              <p className="text-lg font-extrabold text-slate-900 font-mono leading-none">
                                                {claimAmountLabel}
                                              </p>
                                              {isReimbursed && claim.settlementTransactionId && (
                                                <p className="text-[9.5px] font-mono text-emerald-600 mt-1">
                                                  UTR: {claim.settlementTransactionId}
                                                </p>
                                              )}
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                              {isPreApproved && (
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setUploadingBillForRequest(claim);
                                                    setFileClaimModalOpen(true);
                                                  }}
                                                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#FF6B00] hover:bg-[#EA5E00] text-white transition-colors cursor-pointer shadow-xs flex items-center gap-1.5 whitespace-nowrap"
                                                >
                                                  <Plus className="w-3.5 h-3.5" />
                                                  <span>Upload Bill</span>
                                                </button>
                                              )}

                                              {hasBill && (
                                                <button
                                                  type="button"
                                                  onClick={() => setInspectingClaim(claim)}
                                                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-colors cursor-pointer shadow-2xs flex items-center gap-1 whitespace-nowrap"
                                                  title="Inspect attached receipt"
                                                >
                                                  <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                                                  <span>Receipt</span>
                                                </button>
                                              )}

                                              {isRejected && (
                                                <button
                                                  type="button"
                                                  disabled={deletingClaimId === claimIdKey}
                                                  onClick={() => handleDeleteRejectedClaim(claim)}
                                                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-red-50 text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-200 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                                                  title="Permanently delete rejected claim"
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                  <span>{deletingClaimId === claimIdKey ? 'Deleting...' : 'Delete'}</span>
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Mobile Phone Layout (block sm:hidden) — clean & compact */}
                                        <div className="block sm:hidden space-y-2">
                                          {/* Top row: tags + amount */}
                                          <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold whitespace-nowrap">
                                                {claim.category}
                                              </span>
                                              {isPreStage && (
                                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-50 text-[#FF6B00] border border-orange-200 font-bold whitespace-nowrap">
                                                  BUY REQUEST
                                                </span>
                                              )}
                                              <span
                                                className={`inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold uppercase whitespace-nowrap ${statusClass}`}
                                              >
                                                {statusLabel}
                                              </span>
                                            </div>
                                            <span className="text-[15px] font-black text-slate-900 font-mono flex-shrink-0">
                                              {claimAmountLabel}
                                            </span>
                                          </div>

                                          {/* Full-width title (never collides with date) */}
                                          <h4 className="text-[14px] font-black text-slate-900 tracking-tight leading-snug break-words">
                                            {claim.title}
                                          </h4>

                                          {/* Compact inline meta line */}
                                          <p className="text-[11px] text-slate-500 font-mono truncate">
                                            {claimEventName} • {claimDateLabel}
                                          </p>

                                          {/* Rejection reason dropdown drawer */}
                                          {isRejected && rejectReason && isReasonOpen && (
                                            <div className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200/80 text-[11px] text-red-700 leading-snug">
                                              <span className="font-bold">Rejection Reason:</span> {rejectReason}
                                            </div>
                                          )}

                                          {/* Expanded payout info drawer */}
                                          {hasSettlementInfo && isClaimInfoOpen && (
                                            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px] font-mono space-y-1">
                                              {claim.coordinatorUpiId && (
                                                <div className="flex items-center justify-between gap-2">
                                                  <span className="text-slate-500">UPI:</span>
                                                  <span className="text-[#FF6B00] font-semibold truncate">{claim.coordinatorUpiId}</span>
                                                </div>
                                              )}
                                              {claim.coordinatorBankDetails?.accountNumberLast4 && (
                                                <div className="flex items-center justify-between gap-2">
                                                  <span className="text-slate-500">A/C:</span>
                                                  <span className="text-slate-800 font-semibold">
                                                    ••••{claim.coordinatorBankDetails.accountNumberLast4}
                                                    {claim.coordinatorBankDetails.ifscCode ? ` (${claim.coordinatorBankDetails.ifscCode})` : ''}
                                                  </span>
                                                </div>
                                              )}
                                              {isReimbursed && claim.settlementTransactionId && (
                                                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                                                  <span className="text-emerald-600 font-medium">UTR:</span>
                                                  <span className="text-emerald-700 font-bold">{claim.settlementTransactionId}</span>
                                                </div>
                                              )}
                                            </div>
                                          )}

                                          {/* Compact action bar */}
                                          {(hasSettlementInfo || (isRejected && rejectReason) || isPreApproved || hasBill || isRejected) && (
                                            <div className="flex items-center justify-between gap-2 pt-1.5">
                                              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                                {isRejected && rejectReason && (
                                                  <button
                                                    type="button"
                                                    onClick={toggleReason}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors cursor-pointer whitespace-nowrap"
                                                  >
                                                    <span>{isReasonOpen ? 'Hide Reason' : 'View Reason'}</span>
                                                    {isReasonOpen ? (
                                                      <ChevronUp className="w-3 h-3" />
                                                    ) : (
                                                      <ChevronDown className="w-3 h-3" />
                                                    )}
                                                  </button>
                                                )}
                                                {hasSettlementInfo && (
                                                  <button
                                                    type="button"
                                                    onClick={toggleClaimInfo}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer whitespace-nowrap"
                                                  >
                                                    <Eye className="w-3 h-3 text-[#FF6B00]" />
                                                    <span>{isClaimInfoOpen ? 'Hide Payout' : 'Payout Info'}</span>
                                                  </button>
                                                )}
                                              </div>

                                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                                {isPreApproved && (
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setUploadingBillForRequest(claim);
                                                      setFileClaimModalOpen(true);
                                                    }}
                                                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FF6B00] hover:bg-[#EA5E00] text-white transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap shadow-xs"
                                                  >
                                                    <Plus className="w-3.5 h-3.5" />
                                                    <span>Upload Bill</span>
                                                  </button>
                                                )}

                                                {hasBill && (
                                                  <button
                                                    type="button"
                                                    onClick={() => setInspectingClaim(claim)}
                                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
                                                  >
                                                    <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                                                    <span>Receipt</span>
                                                  </button>
                                                )}

                                                {isRejected && (
                                                  <button
                                                    type="button"
                                                    disabled={deletingClaimId === claimIdKey}
                                                    onClick={() => handleDeleteRejectedClaim(claim)}
                                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-red-50 text-red-600 border border-red-200/90 transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
                                                  >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                    <span>{deletingClaimId === claimIdKey ? 'Deleting...' : 'Delete'}</span>
                                                  </button>
                                                )}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 sm:p-12 text-center rounded-3xl border border-slate-200 bg-white space-y-4 shadow-xs animate-view-fade">
                <div className="w-16 h-16 rounded-2xl bg-orange-100 text-[#FF6B00] flex items-center justify-center mx-auto shadow-xs">
                  <Receipt className="w-8 h-8 stroke-[2.2]" />
                </div>
                <div className="max-w-md mx-auto space-y-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                    Coordinator Portal
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                    Coordinator Access Required
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Coordinator tools activate once you are assigned by an event organizer.
                  </p>
                  <div className="pt-3 flex items-center justify-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setActiveTab('explore')}
                      className="px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      Browse Campus Events
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('explore')}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-colors cursor-pointer"
                    >
                      Return to Home
                    </button>
                  </div>
                </div>
              </div>
            )
          )}

          {/* ========================================================
              STUDENT PROFILE VIEWPORT
             ======================================================== */}
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-view-fade">
              {/* Identity Banner Card with Photo & Name Edit */}
              <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-xs relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-r from-orange-500 via-[#FF6B00] to-amber-500 opacity-90"></div>

                <div className="relative pt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-5">
                    {/* Avatar Container with Upload / Update Option */}
                    <div className="relative group w-24 h-24 rounded-2xl bg-white p-1 shadow-lg border-2 border-white flex-shrink-0">
                      <div className="w-full h-full rounded-xl overflow-hidden bg-black flex items-center justify-center text-white text-3xl font-black shadow-inner relative">
                        <img
                          src={currentAvatar || '/default-avatar.png'}
                          alt={currentName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/default-avatar.png';
                          }}
                        />

                        {/* Hover Overlay to Change Photo */}
                        <label
                          htmlFor="profile-avatar-upload"
                          className="absolute inset-0 bg-black/50 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-xl backdrop-blur-2xs"
                          title="Click to update photo"
                        >
                          <Camera className="w-5 h-5 mb-0.5" />
                          <span className="text-[9px] font-bold uppercase tracking-wider">Change</span>
                        </label>
                        <input
                          id="profile-avatar-upload"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAvatarUpload}
                        />
                      </div>

                      {/* Small Camera Badge Button */}
                      <label
                        htmlFor="profile-avatar-upload"
                        className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FF6B00] hover:bg-[#EA5E00] text-white flex items-center justify-center shadow-md border-2 border-white cursor-pointer transition-transform hover:scale-110"
                        title="Upload profile photo"
                      >
                        <Camera className="w-3.5 h-3.5" />
                      </label>
                    </div>

                    <div className="space-y-1">
                      {/* Name (locked once set) */}
                      {!isNameLocked && isEditingName ? (
                        <form onSubmit={handleSaveName} className="flex items-center gap-2 flex-wrap">
                          <input
                            type="text"
                            value={nameInput}
                            onChange={(e) => setNameInput(e.target.value)}
                            placeholder="Enter full name"
                            className="px-3 py-1.5 rounded-lg border border-[#FF6B00] text-lg font-bold text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 shadow-xs"
                            autoFocus
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-semibold shadow-xs flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setNameInput(currentName);
                              setIsEditingName(false);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                            {currentName}
                          </h2>
                          {!isNameLocked && (
                            <button
                              type="button"
                              onClick={() => {
                                setNameInput(currentName);
                                setIsEditingName(true);
                              }}
                              className="p-1 rounded-md text-slate-400 hover:text-[#FF6B00] hover:bg-orange-50 transition-colors cursor-pointer"
                              title="Add Name"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {student.usn && /[A-Za-z]/.test(student.usn) && !/^[+]?[0-9]{7,15}$/.test(student.usn.replace(/[\s-]/g, '')) && (
                            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-orange-50 text-[#FF6B00] border border-orange-200">
                              {student.usn}
                            </span>
                          )}
                        </div>
                      )}

                      {/* SHOW COLLEGE (UPPERCASE) & DEPARTMENT */}
                      <p className="text-sm font-medium text-slate-600">
                        <span className="font-bold text-slate-800 uppercase">{student.collegename}</span> • {student.department}
                      </p>

                      {updateFeedback && (
                        <p className="text-xs font-semibold text-emerald-600 animate-view-fade pt-0.5">
                          ✓ {updateFeedback}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Action Tools */}
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {!isNameLocked && (
                      <button
                        type="button"
                        onClick={() => {
                          setNameInput(currentName);
                          setIsEditingName(!isEditingName);
                        }}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 transition-colors shadow-2xs cursor-pointer flex items-center gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#FF6B00]" />
                        <span>{isEditingName ? 'Close' : 'Add Name'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onLogout}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors shadow-2xs cursor-pointer flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>

                {/* Key Stat Badges */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8 pt-6 border-t border-slate-100">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Active Passes</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">{upcomingEvents.length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Enrolled Events</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">{teams.length || upcomingEvents.length}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Academic Term</p>
                    <p className="text-xs font-bold text-slate-800 mt-1">{student.academicYear}</p>
                  </div>
                </div>
              </div>

              {/* College ID Card Verification Card */}
              <div className="p-4 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                      College Student ID Card
                    </h3>
                    {currentIdCard ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Verified
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1 whitespace-nowrap">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                        Not Uploaded
                      </span>
                    )}
                  </div>

                  {currentIdCard ? (
                    <button
                      type="button"
                      onClick={() => setIdCardPreviewModal(true)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap flex-shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">View Full Card</span>
                      <span className="sm:hidden">View</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <input
                        id="profile-idcard-upload"
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={handleIdCardUpload}
                        disabled={isUploadingIdCard}
                      />
                      <label
                        htmlFor="profile-idcard-upload"
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#FF6B00] hover:bg-[#EA5E00] text-white shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        {isUploadingIdCard ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload ID Card</span>
                          </>
                        )}
                      </label>
                    </div>
                  )}
                </div>

                {/* ID Card Display or Empty State */}
                {currentIdCard ? (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-5 p-3.5 sm:p-4 rounded-xl bg-slate-50/70 border border-slate-200">
                    {/* Uncropped preview frame */}
                    <button
                      type="button"
                      onClick={() => setIdCardPreviewModal(true)}
                      className="w-full sm:w-52 h-44 sm:h-36 rounded-xl border border-slate-200 bg-white p-2 overflow-hidden flex items-center justify-center relative group cursor-pointer flex-shrink-0 shadow-2xs"
                    >
                      <img
                        src={currentIdCard}
                        alt="College ID Card"
                        className="w-full h-full object-contain transition-transform group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-semibold transition-opacity gap-1.5">
                        <Eye className="w-4 h-4" />
                        <span>Expand</span>
                      </div>
                    </button>

                    {/* Details */}
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="space-y-0.5">
                        <p className="text-sm sm:text-base font-bold text-slate-900 truncate">
                          {student.name}
                        </p>
                        <p className="text-xs text-slate-500 font-medium truncate">
                          {String(student.collegename || '').toUpperCase()}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="px-3 py-2 rounded-lg bg-white border border-slate-200/80 min-w-0">
                          <span className="block text-[10px] font-mono uppercase text-slate-400 font-semibold">
                            Department
                          </span>
                          <span className="text-xs font-bold text-slate-800 truncate block mt-0.5">
                            {student.department || '—'}
                          </span>
                        </div>
                        <div className="px-3 py-2 rounded-lg bg-white border border-slate-200/80 min-w-0">
                          <span className="block text-[10px] font-mono uppercase text-slate-400 font-semibold">
                            {student.usn ? 'USN / ID' : 'Status'}
                          </span>
                          <span className={`text-xs font-bold truncate block mt-0.5 ${student.usn ? 'font-mono text-[#FF6B00]' : 'text-emerald-700'}`}>
                            {student.usn || 'Auto-Verified'}
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>Linked to profile and automatically used for event registrations.</span>
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 text-center">
                    <div className="w-10 h-10 rounded-full bg-orange-100 text-[#FF6B00] flex items-center justify-center mx-auto mb-2">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-800">
                      No College ID Card Uploaded Yet
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                      Upload your student ID card image once. It will be securely stored and linked to your profile for all campus event rosters.
                    </p>
                  </div>
                )}
              </div>

              {/* Account & Activity Summary */}
              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Account &amp; Activity Summary
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Your verified EventHub student profile and participation snapshot
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <Settings className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>Manage Password</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Events Joined</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5 font-mono">{upcomingEvents.length}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Confirmed Passes</p>
                    <p className="text-lg font-bold text-emerald-700 mt-0.5 font-mono">
                      {upcomingEvents.filter((p) => p.registrationStatus === 'confirmed').length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Coordinator Events</p>
                    <p className="text-lg font-bold text-[#FF6B00] mt-0.5 font-mono">{assignedCoordinatorEvents.length}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">ID Card Status</p>
                    <p className={`text-xs font-bold mt-1.5 ${currentIdCard ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {currentIdCard ? '✓ Uploaded' : 'Pending Upload'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-emerald-900">Email Verified</p>
                      <p className="text-[11px] text-emerald-700 font-mono truncate">{student.email || user?.email || '—'}</p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-orange-50/70 border border-orange-200 flex items-center gap-2.5">
                    <GraduationCap className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-slate-900">Account Role</p>
                      <p className="text-[11px] text-slate-600 truncate">
                        {isStudentCoordinator ? 'Student & Event Coordinator' : 'Student'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB: SETTINGS ================= */}
          {activeTab === 'settings' && (
            <div className="space-y-6 animate-view-fade">
              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                    <Settings className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                      Account Settings
                    </h2>
                    <p className="text-xs text-slate-500">
                      Manage your password, security, and active session
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 flex-shrink-0">
                      <img
                        src={currentAvatar || '/default-avatar.png'}
                        alt={currentName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/default-avatar.png';
                        }}
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 tracking-tight">Profile Picture</h3>
                    </div>
                  </div>
                  <label
                    htmlFor="settings-student-avatar-upload"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Change Photo</span>
                  </label>
                  <input
                    id="settings-student-avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <ProfilePasswordCard
                  email={student.email || user?.email || ''}
                  onNotify={(msg) => {
                    setUpdateFeedback(msg);
                    setTimeout(() => setUpdateFeedback(''), 3500);
                  }}
                />
              </div>

              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">Account &amp; Session</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Signed-in account details on this device</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Email Address</p>
                    <p className="text-xs font-bold text-slate-800 font-mono mt-1 truncate">{student.email || user?.email || '—'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Institution</p>
                    <p className="text-xs font-bold text-slate-800 mt-1 truncate">{student.collegename || user?.collegename || '—'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Department</p>
                    <p className="text-xs font-bold text-slate-800 mt-1 truncate">{student.department || user?.department || '—'}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-xs text-slate-500">
                    Need to switch accounts? Sign out safely from this browser.
                  </p>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ========================================================
          3. OFFICIAL LANYARD ID PASS MODAL
         ======================================================== */}
      {/* College ID Card Full Preview Modal */}
      {idCardPreviewModal && currentIdCard && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-xs animate-view-fade"
          onClick={() => setIdCardPreviewModal(false)}
        >
          <div
            className="bg-white rounded-t-3xl rounded-b-none sm:rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between flex-shrink-0">
              <span className="text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Verified College ID Card
              </span>
              <button
                type="button"
                onClick={() => setIdCardPreviewModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center flex-1 min-h-0 max-h-[70dvh] overflow-auto">
              <img
                src={currentIdCard}
                alt="Student College ID Card"
                className="max-h-[60dvh] max-w-full object-contain rounded-lg shadow-md"
              />
            </div>
            <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 bg-white flex items-center justify-between gap-2 border-t border-slate-200 text-xs flex-shrink-0">
              <span className="text-slate-600 font-medium">
                {student.name} • {student.collegename.toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setIdCardPreviewModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          4. FLOATING CAMPUS RAG CHATBOT
         ======================================================== */}
      <StudentRagChat
        isOpen={ragChatOpen}
        onToggle={() => setRagChatOpen(!ragChatOpen)}
        activeEvent={activeRagEvent}
        onClearActiveEvent={() => setActiveRagEvent(null)}
        onOpenPassModal={() => setActiveTab('overview')}
        student={student}
        events={directoryEvents}
        isDark={isDark}
      />

      {/* ========================================================
          5. OFFICIAL TEAM REGISTRATION MODAL
         ======================================================== */}
      <TeamRegistrationModal
        isOpen={teamRegModalOpen}
        onClose={() => {
          setTeamRegModalOpen(false);
          setTeamRegEvent(null);
        }}
        event={teamRegEvent}
        student={student}
        onRegisterSuccess={handleTeamRegisterSuccess}
        isDark={isDark}
      />

      {/* ========================================================
          6. OFFICIAL FULL EVENT DETAILS MODAL
         ======================================================== */}
      <EventDetailsModal
        isOpen={eventDetailsModalOpen}
        onClose={() => {
          setEventDetailsModalOpen(false);
          setActiveEventDetails(null);
        }}
        event={activeEventDetails}
        student={student}
        isRegistered={isUserRegisteredForEvent(activeEventDetails)}
        onViewPass={() => {
          setActiveTab('overview');
        }}
        onRegister={(ev) => handleOpenTeamRegistration(ev)}
        onAskAi={(ev) => handleOpenRagForEvent(ev)}
        onShare={(ev) => handleShareEvent(null, ev)}
      />

      {/* ========================================================
          7. FILE EXPENSE CLAIM MODAL (PRD ST-02, FR-07)
         ======================================================== */}
      {purchaseRequestModalOpen && (
        <PurchaseRequestModal
          isOpen={purchaseRequestModalOpen}
          onClose={() => setPurchaseRequestModalOpen(false)}
          events={
            assignedCoordinatorEvents.filter(
              (e) => e.status !== 'Ended' && e.status !== 'Closed' && e.status !== 'Deleted'
            ).length > 0
              ? assignedCoordinatorEvents.filter(
                (e) => e.status !== 'Ended' && e.status !== 'Closed' && e.status !== 'Deleted'
              )
              : directoryEvents
          }
          defaultEventId={currentCoordEvent?._id || currentCoordEvent?.id}
          onRequestSuccess={(newReq) => {
            setCoordinatorClaims((prev) => [newReq, ...prev]);
            setUpdateFeedback('Purchase approval request sent to the event organiser!');
            setTimeout(() => setUpdateFeedback(''), 3500);
          }}
        />
      )}

      {fileClaimModalOpen && (
        <FileExpenseClaimModal
          isOpen={fileClaimModalOpen}
          onClose={() => {
            setFileClaimModalOpen(false);
            setUploadingBillForRequest(null);
          }}
          approvedRequest={uploadingBillForRequest}
          events={
            assignedCoordinatorEvents.filter(
              (e) => e.status !== 'Ended' && e.status !== 'Closed' && e.status !== 'Deleted'
            ).length > 0
              ? assignedCoordinatorEvents.filter(
                (e) => e.status !== 'Ended' && e.status !== 'Closed' && e.status !== 'Deleted'
              )
              : directoryEvents
          }
          defaultEventId={currentCoordEvent?._id || currentCoordEvent?.id}
          user={student}
          onClaimSuccess={(updatedOrNewClaim) => {
            const updId = String(updatedOrNewClaim._id || updatedOrNewClaim.id || '');
            setCoordinatorClaims((prev) => {
              const exists = prev.some((c) => String(c._id || c.id || '') === updId);
              if (exists) {
                return prev.map((c) => (String(c._id || c.id || '') === updId ? updatedOrNewClaim : c));
              }
              return [updatedOrNewClaim, ...prev];
            });
            setUploadingBillForRequest(null);
            setUpdateFeedback('Bill uploaded! Automatic verification has started.');
            setTimeout(() => setUpdateFeedback(''), 3500);
          }}
        />
      )}

      {/* ========================================================
          8. INSPECT CLAIM VOUCHER MODAL (PRD ST-02)
         ======================================================== */}
      {inspectingClaim && (
        <InspectReceiptModal
          isOpen={Boolean(inspectingClaim)}
          onClose={() => setInspectingClaim(null)}
          expense={inspectingClaim}
          claim={inspectingClaim}
          readOnly={true}
        />
      )}

      {/* ========================================================
          9. EVENT VECTOR RAG KNOWLEDGE BASE & NOTICES MODAL (PRD FR-03, 3.2)
         ======================================================== */}
      {knowledgeBaseEvent && (
        <EventKnowledgeBaseModal
          isOpen={Boolean(knowledgeBaseEvent)}
          onClose={() => setKnowledgeBaseEvent(null)}
          event={knowledgeBaseEvent}
        />
      )}

      {/* ========================================================
          9B. ASSIGN MENTORS (MONITORS) MODAL (Coordinator)
         ======================================================== */}
      {mentorsModalEvent && (
        <AssignMentorModal
          isOpen={Boolean(mentorsModalEvent)}
          onClose={() => setMentorsModalEvent(null)}
          event={mentorsModalEvent}
          onMentorsChanged={(evId, updatedMentors) => {
            setAssignedCoordinatorEvents((prev) =>
              prev.map((ev) =>
                String(ev._id || ev.id) === String(evId)
                  ? { ...ev, mentors: updatedMentors }
                  : ev
              )
            );
            setDirectoryEvents((prev) =>
              prev.map((ev) =>
                String(ev._id || ev.id) === String(evId)
                  ? { ...ev, mentors: updatedMentors, raw: ev.raw ? { ...ev.raw, mentors: updatedMentors } : ev.raw }
                  : ev
              )
            );
            if (onUpdateEvents && Array.isArray(sharedEvents)) {
              onUpdateEvents(
                sharedEvents.map((ev) =>
                  String(ev._id || ev.id) === String(evId)
                    ? { ...ev, mentors: updatedMentors }
                    : ev
                )
              );
            }
            setUpdateFeedback('Event mentors updated successfully!');
            setTimeout(() => setUpdateFeedback(''), 3000);
          }}
        />
      )}

      {/* ========================================================
          10. EVENT-DAY GATE SCANNER & PASS CHECK-IN MODAL (PRD ST-02, UC-01)
         ======================================================== */}
      <QrCheckInModal
        isOpen={qrScannerOpen}
        onClose={() => setQrScannerOpen(false)}
        events={assignedCoordinatorEvents}
        eventId={currentCoordEvent?._id || currentCoordEvent?.id || ''}
        eventTitle={currentCoordEvent?.title || 'Campus Event Operations'}
        foodSlots={currentCoordEvent?.foodSlots || []}
        isMealDistributionEnabled={currentCoordEvent?.isMealDistributionEnabled ?? true}
        onCheckInSuccess={(res) => {
          setUpdateFeedback(
            res?.purpose === 'meal'
              ? `Served ${res.slotName || 'Meal'} to ${res?.teamName || 'attendee'}!`
              : `Checked in ${res?.teamName || 'attendee'} successfully!`
          );
          setTimeout(() => setUpdateFeedback(''), 3500);
        }}
      />

      <ExportEventModal
        isOpen={Boolean(exportModalEvent)}
        event={exportModalEvent}
        onClose={() => setExportModalEvent(null)}
        onExported={({ formatLabel, evTitle, stats }) => {
          setUpdateFeedback(
            `Exported ${formatLabel} for "${evTitle}" (${stats.studentCount} students across ${stats.teamCount} teams).`
          );
          setTimeout(() => setUpdateFeedback(''), 3500);
        }}
        onError={(msg) => {
          setUpdateFeedback(msg);
          setTimeout(() => setUpdateFeedback(''), 3500);
        }}
      />

      <IdCardPreviewModal
        card={previewIdCard}
        onClose={() => setPreviewIdCard(null)}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(claimPendingDelete)}
        title="Delete Rejected Claim?"
        itemLabel={claimPendingDelete?.title || ''}
        loading={Boolean(deletingClaimId)}
        onCancel={() => !deletingClaimId && setClaimPendingDelete(null)}
        onConfirm={confirmDeleteRejectedClaim}
      />

      <ToastAlert
        alert={
          updateFeedback
            ? {
              message: updateFeedback,
              type: /fail|error|invalid|required/i.test(updateFeedback) ? 'error' : 'success',
            }
            : null
        }
        onClose={() => setUpdateFeedback('')}
      />
    </div>
  );
}
