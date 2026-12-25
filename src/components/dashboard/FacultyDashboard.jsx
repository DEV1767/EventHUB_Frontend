import React, { useState, useMemo, useEffect, useRef } from 'react';
import { getSafeHttpUrl } from '../../utils/safeUrl';
import EventFormBuilderModal from './EventFormBuilderModal';
import EventDetailsModal from './EventDetailsModal';
import InspectReceiptModal from './InspectReceiptModal';
import ConfirmDeleteModal from './ConfirmDeleteModal';
import SettleExpenseModal from './SettleExpenseModal';
import ConfigureBudgetModal from './ConfigureBudgetModal';
import AssignCoordinatorModal from './AssignCoordinatorModal';
import AssignMentorModal from './AssignMentorModal';
import EventKnowledgeBaseModal from './EventKnowledgeBaseModal';
import QrCheckInModal from './QrCheckInModal';
import OperationsAgentConsole from './OperationsAgentConsole';
import PptShortlistReviewPanel from './PptShortlistReviewPanel';
import TeamPaymentVerificationControls from './TeamPaymentVerificationControls';
import PaginationControls from './PaginationControls';
import IdCardPreviewModal from './IdCardPreviewModal';
import { ThemeMenuItem } from '../global/ThemeToggleButton';
import { teamMatchesSearch } from '../../utils/teamFilters';
import {
  Calendar,
  Users,
  Plus,
  Settings,
  SlidersHorizontal,
  ArrowUpRight,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  FileText,
  Clock,
  MapPin,
  Search,
  Filter,
  Edit3,
  Award,
  Sparkles,
  LogOut,
  ChevronDown,
  ChevronUp,
  UserCheck,
  QrCode,
  Building2,
  LayoutGrid,
  Check,
  Download,
  AlertCircle,
  Layers,
  GraduationCap,
  X,
  Phone,
  Mail,
  Hash,
  Printer,
  Eye,
  Trash2,
  ExternalLink,
  FileSpreadsheet,
  UserPlus,
  ChevronRight,
  Grid,
  List,
  Menu,
  User,
  Camera,
  Pencil,
  Receipt,
  IndianRupee,
  AlertTriangle,
  TrendingUp,
  Bot,
  Share2,
  Wallet,
  Lock,
  ClipboardList,
  IdCard,
} from 'lucide-react';
import { updateUserProfile, updateProfilePicture } from '../../api/auth';
import { fetchMyWalletApi, unlockEventTeamsWithWalletApi } from '../../api/wallet';
import FacultyWalletModal from './FacultyWalletModal';
import ProfilePasswordCard from './ProfilePasswordCard';
import ExportEventModal from './ExportEventModal';
import {
  fetchApproverQueueApi,
  fetchEventExpensesApi,
  decidePreApprovalApi,
  decideExpenseApi,
  settleExpenseApi,
  deleteRejectedExpenseApi,
} from '../../api/expenses';
import { fetchAllEvents, deleteEventApi, preloadEventDataApi } from '../../api/events';
import { getEffectiveEventStatus, isEventRegistrationClosed, isTeamEligibleForHallPass } from '../../utils/eventRegistration';
import { fetchEventTeamsApi, fetchTeamWinnerBankApi, resendTeamHallPassApi } from '../../api/teams';
import { prepareConstrainedImage } from '../../utils/imageCompressor';

export default function FacultyDashboard({
  user,
  events: propEvents = [],
  teams: propTeams = [],
  onSaveEvent,
  onUpdateEvents = null,
  onLogout,
}) {
  // Pure Light Mode (Consistent Institutional Campus Theme)
  const isDark = false;

  // STRICT ROLE GATE: Only faculty can access this dashboard
  if (user?.role && !['organiser', 'faculty'].includes(user.role)) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#F8FAFC]">
        <div className="max-w-md w-full bg-white p-6 rounded-2xl border border-red-200 shadow-xl text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto shadow-xs">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Restricted Organiser Portal</h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              This dashboard is for verified event organisers. You are currently logged in with a student account ({user?.email || 'Student Account'}).
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 cursor-pointer"
          >
            Sign Out & Return to Portal Login
          </button>
        </div>
      </div>
    );
  }

  // Navigation tab state (matching StudentDashboard structure)
  // 'overview' | 'events' | 'rosters' | 'attendance' | 'profile'
  const [activeTab, setActiveTab] = useState('overview');

  // Mobile drawer state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Top bar Profile popover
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

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [rosterEventFilter, setRosterEventFilter] = useState('All');
  const [rosterStatusFilter, setRosterStatusFilter] = useState('All');
  const [rosterSubView, setRosterSubView] = useState('list'); // 'list' | 'ppt'
  const [expandedRosterTeamIds, setExpandedRosterTeamIds] = useState({});
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterPageSize, setRosterPageSize] = useState(10);
  const [eventsViewMode, setEventsViewMode] = useState('grid'); // 'grid' | 'table'

  // Profile Edit State
  const [currentName, setCurrentName] = useState(user?.name || 'Prof. S. R. Sharma');
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name || 'Prof. S. R. Sharma');
  const [profileAvatar, setProfileAvatar] = useState(
    user?.profilePicture?.url ||
    (typeof user?.profilePicture === 'string' ? user?.profilePicture : null) ||
    user?.avatar ||
    null
  );
  const [updateFeedback, setUpdateFeedback] = useState('');

  // Modals & Inspection State
  const [formBuilderOpen, setFormBuilderOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [previewEvent, setPreviewEvent] = useState(null);
  const [inspectingTeam, setInspectingTeam] = useState(null);
  const [revealedWinnerBank, setRevealedWinnerBank] = useState(null);
  const [loadingWinnerBank, setLoadingWinnerBank] = useState(false);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [exportModalState, setExportModalState] = useState(null);
  const [exportedBeforeDelete, setExportedBeforeDelete] = useState(false);
  const [deleteConfirmChecked, setDeleteConfirmChecked] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(false);
  const [knowledgeBaseModalEvent, setKnowledgeBaseModalEvent] = useState(null);
  const [facultyScannerOpen, setFacultyScannerOpen] = useState(false);
  const [preloadingEventId, setPreloadingEventId] = useState(null);
  const [toastNotice, setToastNotice] = useState('');
  const [resendingPassTeamId, setResendingPassTeamId] = useState(null);
  const [copiedEventId, setCopiedEventId] = useState(null);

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
      setToastNotice('Shareable event link copied to clipboard!');
      setTimeout(() => setCopiedEventId(null), 2000);
      setTimeout(() => setToastNotice(''), 5500);
    } catch {
      setToastNotice(`Share link: ${shareUrl}`);
      setTimeout(() => setToastNotice(''), 4000);
    }
  };

  // Faculty User Profile
  const rawEmpId = user?.idNumber || user?.employeeId || '';
  const isEmpPhone = /^[+]?[0-9]{10,15}$/.test(String(rawEmpId).trim());
  const sanitizedEmpId = !isEmpPhone && rawEmpId ? rawEmpId : 'Event Organiser';

  const faculty = {
    name: currentName,
    email: user?.email || 'organiser@college.edu',
    department: user?.department || 'Artificial Intelligence & Machine Learning',
    collegename: (user?.collegename || 'Campus Portal').toUpperCase(),
    employeeId: sanitizedEmpId,
    designation: user?.designation || 'Associate Professor & Event Convener',
    avatar: profileAvatar,
  };

  const facultyCollege = (user?.collegename || '').trim().toLowerCase();
  const isSpecificCollege = Boolean(
    facultyCollege && facultyCollege !== 'campus portal' && facultyCollege !== 'all'
  );
  const scopeEventsToCollege = (list = []) => {
    if (!Array.isArray(list)) return [];
    if (!isSpecificCollege) return list;
    return list.filter(
      (ev) => !ev?.collegename || ev.collegename.trim().toLowerCase() === facultyCollege
    );
  };

  // Empty institutional fallback arrays (Clean database state)
  const fallbackEvents = useMemo(() => [], []);
  const fallbackTeams = useMemo(() => [], []);

  // Events State: live backend data (scoped to the faculty's college)
  const [events, setEvents] = useState(() => scopeEventsToCollege(propEvents));
  const [teams, setTeams] = useState(() => (Array.isArray(propTeams) ? propTeams : []));
  const [walletData, setWalletData] = useState({ walletBalance: 0, lockedEvents: [], transactions: [], razorpayConfigured: false });
  const [walletError, setWalletError] = useState('');
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [previewIdCard, setPreviewIdCard] = useState(null);

  const refreshWalletData = async () => {
    try {
      const res = await fetchMyWalletApi();
      if (res?.data) {
        setWalletData(res.data);
        setWalletError('');
      }
    } catch (err) {
      console.warn('Failed to fetch wallet:', err?.statusCode, err?.message || err);
      setWalletError(err?.message || 'Unable to load wallet balance');
    }
  };

  useEffect(() => {
    refreshWalletData();
  }, []);

  // Sync with prop updates if parent fetches fresh data
  React.useEffect(() => {
    if (Array.isArray(propEvents) && propEvents.length > 0) {
      setEvents(scopeEventsToCollege(propEvents));
    }
  }, [propEvents, facultyCollege]);

  React.useEffect(() => {
    if (propTeams && propTeams.length > 0) {
      setTeams(propTeams);
    }
  }, [propTeams]);

  // Fetch live events for faculty if none passed in props
  const fetchFacultyEvents = async () => {
    try {
      const res = await fetchAllEvents({
        limit: 50,
        ...(isSpecificCollege ? { collegename: user.collegename } : {}),
      });
      if (res?.data?.events) {
        setEvents(scopeEventsToCollege(res.data.events));
      }
    } catch (err) {
      console.warn('Failed to refresh faculty events:', err.message);
    }
  };

  useEffect(() => {
    if (events.length === 0) {
      fetchFacultyEvents();
    }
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
        await fetchFacultyEvents();
      } catch {
        // Silent background refresh never blocks
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Sync live teams across faculty events from backend
  useEffect(() => {
    let isMounted = true;
    if (events.length > 0) {
      Promise.allSettled(
        events.map((ev) => fetchEventTeamsApi(ev._id || ev.id))
      ).then((results) => {
        if (!isMounted) return;
        const allFetchedTeams = [];
        results.forEach((res, index) => {
          if (res.status === 'fulfilled' && Array.isArray(res.value?.data)) {
            const evId = events[index]._id || events[index].id;
            const evTitle = events[index].title;
            res.value.data.forEach((t) => {
              allFetchedTeams.push({
                ...t,
                eventId: t.eventId || evId,
                eventTitle: t.eventTitle || evTitle,
                event: t.event || t.eventTitle || evTitle,
              });
            });
          }
        });
        if (allFetchedTeams.length > 0) {
          setTeams(allFetchedTeams);
        }
      }).catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [events]);

  // Attendance Check-in Logs State (Clean live records)
  const [attendanceLogs, setAttendanceLogs] = useState([]);

  // Quick Manual Check-In input state
  const [manualUsnInput, setManualUsnInput] = useState('');
  const [manualCheckinFeedback, setManualCheckinFeedback] = useState(null);

  // ========================================================
  // OUT-OF-POCKET EXPENSE & BUDGET LEDGER (PRD Module 4)
  // ========================================================
  const initialExpenseClaims = useMemo(() => [], []);
  const [expenseClaims, setExpenseClaims] = useState([]);
  const [expenseStatusFilter, setExpenseStatusFilter] = useState('all');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('All');
  const [requestStatusFilter, setRequestStatusFilter] = useState('all');
  const [requestSearchQuery, setRequestSearchQuery] = useState('');
  const [requestDateFilter, setRequestDateFilter] = useState('');
  const [requestEventFilter, setRequestEventFilter] = useState('all');
  const [inspectingExpense, setInspectingExpense] = useState(null);
  const [expandedExpenseIds, setExpandedExpenseIds] = useState({});
  const [deletingExpenseId, setDeletingExpenseId] = useState(null);
  const [expensePendingDelete, setExpensePendingDelete] = useState(null);

  const handleDeleteRejectedExpense = (claim) => {
    if (!claim?._id && !claim?.id) return;
    setExpensePendingDelete(claim);
  };

  const confirmDeleteRejectedExpense = async () => {
    const claim = expensePendingDelete;
    const id = claim?._id || claim?.id;
    if (!id) return;
    setDeletingExpenseId(String(id));
    try {
      await deleteRejectedExpenseApi(id);
      setExpenseClaims((prev) => prev.filter((c) => String(c._id || c.id) !== String(id)));
      setExpensePendingDelete(null);
      setToastNotice('Rejected entry permanently deleted from database.');
      setTimeout(() => setToastNotice(''), 3500);
    } catch (err) {
      setToastNotice(err?.message || 'Failed to delete rejected entry.');
      setTimeout(() => setToastNotice(''), 4000);
    } finally {
      setDeletingExpenseId(null);
    }
  };
  const [settlingExpense, setSettlingExpense] = useState(null);
  const [rejectingExpense, setRejectingExpense] = useState(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState('');
  const [configureBudgetModalOpen, setConfigureBudgetModalOpen] = useState(false);
  const [coordinatorsModalEvent, setCoordinatorsModalEvent] = useState(null);
  const [mentorsModalEvent, setMentorsModalEvent] = useState(null);
  const [selectedBudgetEventId, setSelectedBudgetEventId] = useState('');
  const [liveBudgetByEventId, setLiveBudgetByEventId] = useState({});
  const [agentSelectedEventId, setAgentSelectedEventId] = useState('');

  const getClaimEventId = (claim) =>
    String(
      claim?.eventId?._id ||
        claim?.eventId?.id ||
        (typeof claim?.eventId === 'string' ? claim.eventId : '') ||
        claim?.event?._id ||
        claim?.event?.id ||
        ''
    );

  // Selected event for budget scoping
  const selectedBudgetEvent = selectedBudgetEventId
    ? events.find((e) => String(e._id || e.id) === String(selectedBudgetEventId)) || null
    : (events.length > 0 ? events[0] : null);

  // Sync live expense claims + DB budget summaries across faculty's events
  const refreshBudgetExpenses = async (eventList = events) => {
    try {
      const targetEvents = Array.isArray(eventList) && eventList.length > 0 ? eventList : [];
      if (targetEvents.length > 0) {
        const results = await Promise.allSettled(
          targetEvents.map((ev) => fetchEventExpensesApi(ev._id || ev.id))
        );
        const mergedClaims = [];
        const seenIds = new Set();
        const nextBudgetMap = {};

        results.forEach((r, idx) => {
          if (r.status !== 'fulfilled' || !r.value?.data) return;
          const ev = targetEvents[idx];
          const evId = String(ev._id || ev.id);
          const { expenses: evExpenses, budgetSummary } = r.value.data;

          if (budgetSummary) {
            nextBudgetMap[evId] = {
              totalAllocated: Number(budgetSummary.totalAllocated || 0),
              totalSpent: Number(budgetSummary.totalSpent || 0),
              categories: (budgetSummary.categories || []).map((c) => ({
                name: c.name,
                allocatedAmount: Number(c.allocatedAmount || 0),
                spentAmount: Number(c.spentAmount || 0),
              })),
            };
          }

          if (Array.isArray(evExpenses)) {
            evExpenses.forEach((item) => {
              const cid = String(item._id || item.id);
              if (!seenIds.has(cid)) {
                seenIds.add(cid);
                mergedClaims.push({
                  ...item,
                  eventName: item.eventName || item.eventId?.title || ev.title,
                });
              }
            });
          }
        });

        setExpenseClaims(mergedClaims.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)));
        if (Object.keys(nextBudgetMap).length > 0) {
          setLiveBudgetByEventId((prev) => ({ ...prev, ...nextBudgetMap }));
        }
        return;
      }

      const res = await fetchApproverQueueApi('all');
      if (Array.isArray(res?.data)) {
        setExpenseClaims(res.data);
      }
    } catch (err) {
      console.warn('Expense ledger sync notice:', err.message);
    }
  };

  useEffect(() => {
    refreshBudgetExpenses(events);
  }, [events.length, activeTab === 'expenses', activeTab === 'requests']);

  // Budget calculations based on selected event (or aggregate across all events when "All Events" selected)
  const getEventBudget = (ev) => {
    if (!ev) return null;
    const evId = String(ev._id || ev.id || '');
    return liveBudgetByEventId[evId] || (typeof ev.budget === 'object' ? ev.budget : null);
  };

  const activeBudgetConfig = selectedBudgetEventId
    ? getEventBudget(selectedBudgetEvent)
    : null;

  const totalAllocatedBudget = selectedBudgetEventId
    ? Number(activeBudgetConfig?.totalAllocated) ||
      (typeof selectedBudgetEvent?.budget === 'number' ? selectedBudgetEvent.budget : 0)
    : events.reduce((sum, ev) => {
        const b = getEventBudget(ev);
        return sum + (Number(b?.totalAllocated) || (typeof ev.budget === 'number' ? ev.budget : 0));
      }, 0);

  const relevantClaims = selectedBudgetEventId
    ? expenseClaims.filter((c) => getClaimEventId(c) === String(selectedBudgetEventId))
    : expenseClaims;

  const approvedClaims = relevantClaims.filter(
    (c) =>
      c.approvalStatus === 'approved' ||
      c.approvalStatus === 'reimbursed' ||
      c.paymentStatus === 'paid'
  );
  const claimsApprovedSpending = approvedClaims.reduce(
    (acc, c) => acc + Number(c.approvedAmount || c.requestedAmount || 0),
    0
  );
  const dbTotalSpent = selectedBudgetEventId
    ? Number(activeBudgetConfig?.totalSpent || 0)
    : events.reduce((sum, ev) => sum + Number(getEventBudget(ev)?.totalSpent || 0), 0);
  const totalAllocated = totalAllocatedBudget;
  const totalSpent = claimsApprovedSpending > 0 ? claimsApprovedSpending : dbTotalSpent;
  const remainingBudget = Math.max(0, totalAllocated - totalSpent);
  const overallUtilization = totalAllocated > 0 ? Number(((totalSpent / totalAllocated) * 100).toFixed(1)) : 0;
  const isBudgetAlarmTriggered = overallUtilization >= 90;
  const preApprovalRequests = useMemo(
    () => expenseClaims.filter((c) => c.requestStage === 'pre_approval'),
    [expenseClaims]
  );
  const pendingPreApprovalCount = useMemo(
    () => preApprovalRequests.filter((c) => c.preApprovalStatus === 'pending').length,
    [preApprovalRequests]
  );
  const approvedPreApprovalCount = useMemo(
    () => preApprovalRequests.filter((c) => c.preApprovalStatus === 'approved').length,
    [preApprovalRequests]
  );
  const rejectedPreApprovalCount = useMemo(
    () => preApprovalRequests.filter((c) => c.preApprovalStatus === 'rejected').length,
    [preApprovalRequests]
  );

  const filteredPurchaseRequests = useMemo(() => {
    const q = requestSearchQuery.trim().toLowerCase();
    return preApprovalRequests.filter((c) => {
      const matchEvent =
        requestEventFilter === 'all' || getClaimEventId(c) === String(requestEventFilter);
      const matchStatus =
        requestStatusFilter === 'all' ||
        (c.preApprovalStatus || 'pending') === requestStatusFilter;
      const createdDate = c.createdAt ? new Date(c.createdAt) : null;
      const localDateKey =
        createdDate && !Number.isNaN(createdDate.getTime())
          ? `${createdDate.getFullYear()}-${String(createdDate.getMonth() + 1).padStart(2, '0')}-${String(createdDate.getDate()).padStart(2, '0')}`
          : '';
      const matchDate = !requestDateFilter || localDateKey === requestDateFilter;
      const coord = c.coordinator || c.coordinatorId || {};
      const matchSearch =
        !q ||
        [
          c.title,
          c.preApprovalNote,
          c.category,
          c.eventName,
          coord.name,
          coord.email,
          coord.department,
          coord.phonenumber,
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(q));
      return matchEvent && matchStatus && matchDate && matchSearch;
    });
  }, [
    preApprovalRequests,
    requestEventFilter,
    requestStatusFilter,
    requestDateFilter,
    requestSearchQuery,
  ]);

  const pendingClaims = relevantClaims.filter(
    (c) => c.requestStage !== 'pre_approval' && c.approvalStatus === 'pending'
  );
  const pendingClaimsCount = pendingClaims.length;

  const categoryAllocations = useMemo(() => {
    const targetEventsForCats = selectedBudgetEventId
      ? (selectedBudgetEvent ? [selectedBudgetEvent] : [])
      : events;
    const catMap = new Map();
    targetEventsForCats.forEach((ev) => {
      const b = getEventBudget(ev);
      if (Array.isArray(b?.categories)) {
        b.categories.forEach((c) => {
          if (!c?.name) return;
          const prev = catMap.get(c.name) || { name: c.name, allocated: 0, dbSpent: 0 };
          catMap.set(c.name, {
            name: c.name,
            allocated: prev.allocated + Number(c.allocatedAmount ?? c.allocated ?? 0),
            dbSpent: prev.dbSpent + Number(c.spentAmount ?? c.spent ?? 0),
          });
        });
      }
    });
    return Array.from(catMap.values());
  }, [selectedBudgetEventId, selectedBudgetEvent, events, liveBudgetByEventId]);

  const categoryGauges = useMemo(() => {
    return categoryAllocations.map((cat) => {
      const claimSpent = approvedClaims
        .filter((c) => (c.category || '').toLowerCase() === cat.name.toLowerCase())
        .reduce((sum, c) => sum + Number(c.approvedAmount || c.requestedAmount || 0), 0);
      const spent = claimSpent > 0 ? claimSpent : cat.dbSpent || 0;
      const util = cat.allocated > 0 ? Number(((spent / cat.allocated) * 100).toFixed(1)) : 0;
      return {
        name: cat.name,
        allocated: cat.allocated,
        spent,
        utilization: util,
        isWarning: util >= 90 && util < 100,
        isLocked: util >= 100,
      };
    });
  }, [categoryAllocations, approvedClaims]);

  // Approve claim handler
  const handleApproveExpense = async (expenseId, approvedAmount) => {
    try {
      await decideExpenseApi(expenseId, { action: 'approve', approvedAmount });
      setExpenseClaims((prev) =>
        prev.map((c) =>
          (c._id === expenseId || c.id === expenseId)
            ? { ...c, approvalStatus: 'approved', approvedAmount: Number(approvedAmount) }
            : c
        )
      );
      setToastNotice('Expense claim approved and budget updated.');
      setInspectingExpense(null);
      refreshBudgetExpenses(events);
      fetchFacultyEvents();
    } catch (err) {
      setToastNotice(err.message || 'Failed to approve expense claim.');
    }
    setTimeout(() => setToastNotice(''), 4500);
  };

  // Approve purchase pre-approval request handler
  const handleApprovePreApproval = async (expenseId) => {
    try {
      await decidePreApprovalApi(expenseId, { action: 'approve' });
      setExpenseClaims((prev) =>
        prev.map((c) =>
          (c._id === expenseId || c.id === expenseId)
            ? { ...c, preApprovalStatus: 'approved', preApprovalRejectionReason: '' }
            : c
        )
      );
      setToastNotice('Purchase request approved! Coordinator can now upload the bill.');
      refreshBudgetExpenses(events);
    } catch (err) {
      setToastNotice(err.message || 'Failed to approve purchase request.');
    }
    setTimeout(() => setToastNotice(''), 4500);
  };

  // Reject claim or purchase request handler
  const handleRejectExpense = async (expenseId, reason, isPreApproval = false) => {
    try {
      if (isPreApproval) {
        await decidePreApprovalApi(expenseId, { action: 'reject', rejectionReason: reason });
        setExpenseClaims((prev) =>
          prev.map((c) =>
            (c._id === expenseId || c.id === expenseId)
              ? {
                  ...c,
                  preApprovalStatus: 'rejected',
                  preApprovalRejectionReason: reason,
                  approvalStatus: 'rejected',
                  rejectionReason: reason,
                }
              : c
          )
        );
        setToastNotice('Purchase request rejected with reason sent to coordinator.');
      } else {
        await decideExpenseApi(expenseId, { action: 'reject', rejectionReason: reason });
        setExpenseClaims((prev) =>
          prev.map((c) =>
            (c._id === expenseId || c.id === expenseId)
              ? { ...c, approvalStatus: 'rejected', rejectionReason: reason }
              : c
          )
        );
        setToastNotice('Bill claim rejected with reason sent to coordinator.');
      }
      setInspectingExpense(null);
      refreshBudgetExpenses(events);
    } catch (err) {
      setToastNotice(err.message || 'Failed to reject request.');
    }
    setTimeout(() => setToastNotice(''), 4500);
  };

  // Settle claim handler
  const handleSettleExpenseSuccess = (expenseId, utr) => {
    setExpenseClaims((prev) =>
      prev.map((c) =>
        (c._id === expenseId || c.id === expenseId)
          ? {
            ...c,
            approvalStatus: 'approved',
            paymentStatus: 'paid',
            settlementTransactionId: utr,
            paidAt: new Date().toISOString(),
          }
          : c
      )
    );
    refreshBudgetExpenses(events);
    setToastNotice(`Reimbursement settled successfully! Bank UTR: ${utr}`);
    setTimeout(() => setToastNotice(''), 4000);
  };

  // New claim filed by coordinator
  const handleNewClaimSubmitted = (newClaim) => {
    setExpenseClaims((prev) => [newClaim, ...prev]);
    setToastNotice('New expense claim logged in ledger.');
    setTimeout(() => setToastNotice(''), 3500);
  };

  // CSV Export for Budget Ledger
  const handleExportExpensesCsv = () => {
    if (expenseClaims.length === 0) {
      setToastNotice('No expense records to export.');
      setTimeout(() => setToastNotice(''), 3000);
      return;
    }

    const headers = [
      'Claim ID',
      'Expense Title',
      'Category',
      'Event',
      'Claimed By',
      'Coordinator Dept',
      'Receiving UPI ID',
      'Amount (INR)',
      'Approval Status',
      'Settlement UTR',
      'Filed Date',
    ];

    const rows = expenseClaims.map((c) => [
      `"${c._id || c.id}"`,
      `"${c.title.replace(/"/g, '""')}"`,
      `"${c.category}"`,
      `"${c.eventName || 'Fest Event'}"`,
      `"${c.coordinator?.name || c.coordinatorId?.name || 'Coordinator'}"`,
      `"${c.coordinator?.department || c.coordinatorId?.department || 'AIML'}"`,
      `"${c.coordinatorUpiId || ''}"`,
      c.approvedAmount || c.requestedAmount || 0,
      `"${c.approvalStatus || c.status || 'Pending'}"`,
      `"${c.settlementTransactionId || 'N/A'}"`,
      `"${new Date(c.createdAt || Date.now()).toLocaleDateString()}"`,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `EventHub_Expense_Ledger_${new Date().getFullYear()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setToastNotice(`Exported ${expenseClaims.length} expense records to CSV.`);
    setTimeout(() => setToastNotice(''), 3500);
  };

  const filteredExpenseClaims = useMemo(() => {
    return relevantClaims.filter((c) => {
      // Pre-approval buy requests live on the dedicated "Purchase Requests" page
      if (c.requestStage === 'pre_approval') return false;
      const isPaid = c.paymentStatus === 'paid' || c.approvalStatus === 'reimbursed' || c.status === 'Reimbursed';
      const matchStatus =
        expenseStatusFilter === 'all' ||
        (expenseStatusFilter === 'reimbursed'
          ? isPaid
          : expenseStatusFilter === 'approved'
            ? (c.approvalStatus === 'approved' && !isPaid)
            : expenseStatusFilter === 'pending'
              ? c.approvalStatus === 'pending'
              : expenseStatusFilter === 'rejected'
                ? c.approvalStatus === 'rejected'
                : c.approvalStatus?.toLowerCase() === expenseStatusFilter.toLowerCase());
      const matchCat =
        expenseCategoryFilter === 'All' ||
        (c.category || '').toLowerCase() === expenseCategoryFilter.toLowerCase();
      return matchStatus && matchCat;
    });
  }, [relevantClaims, expenseStatusFilter, expenseCategoryFilter]);

  // Profile Save Name
  const handleSaveName = async (e) => {
    e?.preventDefault();
    if (currentName && currentName.trim()) {
      setIsEditingName(false);
      return;
    }
    if (!nameInput.trim()) return;
    try {
      setCurrentName(nameInput.trim());
      setIsEditingName(false);
      setUpdateFeedback('Convener profile name updated.');
      setTimeout(() => setUpdateFeedback(''), 3000);
      await updateUserProfile({ name: nameInput.trim() });
    } catch (err) {
      console.warn('Profile name update notice:', err.message);
    }
  };

  // Profile Avatar Upload (restricted to <= 200KB, once every 14 days enforced by backend)
  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const prevAvatar = profileAvatar;
    const originalKB = (file.size / 1024).toFixed(1);
    setUpdateFeedback(`Optimizing photo (${originalKB} KB)...`);
    setToastNotice(`Optimizing photo (${originalKB} KB)...`);
    try {
      const compressed = await prepareConstrainedImage(file, {
        maxKB: 200,
        maxWidth: 600,
        maxHeight: 600,
      });
      const finalKB = (compressed.size / 1024).toFixed(1);
      setToastNotice(`Uploading photo (${finalKB} KB)...`);
      const res = await updateProfilePicture(compressed);
      const cloudUrl = res?.data?.profilePicture?.url || res?.data?.url;
      if (cloudUrl) {
        setProfileAvatar(cloudUrl);
        try {
          const saved = localStorage.getItem('eventhub_user');
          if (saved) {
            const userObj = JSON.parse(saved);
            userObj.profilePicture = { url: cloudUrl };
            userObj.avatar = cloudUrl;
            localStorage.setItem('eventhub_user', JSON.stringify(userObj));
          }
        } catch (_) {}
      }
      const successMsg = `Profile photo updated (${finalKB} KB)!`;
      setUpdateFeedback(successMsg);
      setToastNotice(successMsg);
    } catch (err) {
      setProfileAvatar(prevAvatar);
      const errMsg = err?.message || 'Image size must not exceed 200KB.';
      setUpdateFeedback(errMsg);
      setToastNotice(errMsg);
    }
    e.target.value = '';
    setTimeout(() => {
      setUpdateFeedback('');
      setToastNotice('');
    }, 5000);
  };

  // Open Form Builder for new event
  const handleCreateNew = () => {
    setEditingEvent(null);
    setFormBuilderOpen(true);
  };

  // Edit existing event form
  const handleEditEvent = (ev) => {
    setEditingEvent(ev);
    setFormBuilderOpen(true);
  };

  const handleOpenDeleteModal = (ev) => {
    setExportedBeforeDelete(false);
    setDeleteConfirmChecked(false);
    setEventToDelete(ev);
  };

  const handleExportEventBackup = (ev, markForDelete = false) => {
    const targetId = ev?._id || ev?.id;
    if (!targetId) return;
    setExportModalState({ event: ev, markForDelete });
  };

  // Delete event confirmation (Connected to Backend API — 3-day soft-delete in Trash)
  const handleConfirmDeleteEvent = async () => {
    if (!eventToDelete || deletingEvent || !deleteConfirmChecked) return;
    const targetId = String(eventToDelete._id || eventToDelete.id);
    const targetTitle = String(eventToDelete.title || '').trim().toLowerCase();
    setDeletingEvent(true);
    try {
      await deleteEventApi(targetId);
      setEvents((prev) => prev.filter((e) => String(e._id || e.id) !== targetId));
      setTeams((prev) =>
        prev.filter((t) => {
          const tEvId = String(t?.eventId?._id || t?.eventId?.id || t?.eventId || '');
          const tTitle = String(t?.event || t?.eventTitle || '').trim().toLowerCase();
          return tEvId !== targetId && (!targetTitle || tTitle !== targetTitle);
        })
      );
      setExpenseClaims((prev) =>
        prev.filter((ex) => String(ex?.eventId?._id || ex?.eventId || '') !== targetId)
      );
      setToastNotice(`"${eventToDelete.title}" & team details moved to Trash (Admin can recover within 3 days).`);
      setEventToDelete(null);
      setExportedBeforeDelete(false);
      setDeleteConfirmChecked(false);
    } catch (err) {
      setToastNotice(err.message || 'Failed to delete event.');
    } finally {
      setDeletingEvent(false);
      setTimeout(() => setToastNotice(''), 4500);
    }
  };

  // Internal Save Event handler
  const handleSaveInternal = (savedEvent) => {
    setEvents((prev) => {
      const targetId = savedEvent._id || savedEvent.id;
      const idx = prev.findIndex((e) => (e._id || e.id) === targetId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = savedEvent;
        return next;
      }
      return [savedEvent, ...prev];
    });

    onSaveEvent?.(savedEvent);
    setToastNotice(`Event "${savedEvent.title}" published & specifications saved.`);
    setTimeout(() => setToastNotice(''), 3500);
  };

  // Real CSV Export Function
  const handleExportRoster = (eventName = 'All Events') => {
    const targetTeams = filteredTeams;
    if (targetTeams.length === 0) {
      setToastNotice('No student rosters match the current filter to export.');
      setTimeout(() => setToastNotice(''), 3000);
      return;
    }

    const headers = [
      'Registration ID',
      'Event Name',
      'Team Name',
      'Lead Student Name',
      'Lead USN',
      'Lead Email',
      'Lead Phone',
      'Total Members',
      'All Teammates (Name - USN - Dept)',
      'Verification Status',
      'Attendance Check-In',
    ];

    const rows = targetTeams.map((t) => {
      const lead =
        t.members?.find((m) => m.role?.toLowerCase().includes('lead')) ||
        t.members?.[0] ||
        {};
      const membersStr = (t.members || [])
        .map((m) => `${m.name} (${m.usn || m.collegeId || 'N/A'}, ${m.department || 'AIML'})`)
        .join('; ');

      return [
        `"${t.registrationNumber || t.id || 'N/A'}"`,
        `"${(t.event || '').replace(/"/g, '""')}"`,
        `"${(t.name || t.teamName || '').replace(/"/g, '""')}"`,
        `"${(lead.name || 'N/A').replace(/"/g, '""')}"`,
        `"${lead.usn || lead.collegeId || 'N/A'}"`,
        `"${lead.email || 'N/A'}"`,
        `"${lead.phone || 'N/A'}"`,
        t.members?.length || 1,
        `"${membersStr.replace(/"/g, '""')}"`,
        `"${t.status || 'Verified'}"`,
        `"${t.checkedIn ? 'Checked In' : 'Pending Gate Verification'}"`,
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const cleanEventName = eventName.replace(/[^a-zA-Z0-9]/g, '_');
    link.setAttribute('download', `EventHub_Roster_${cleanEventName}_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setToastNotice(`Exported ${targetTeams.length} student rosters to CSV.`);
    setTimeout(() => setToastNotice(''), 3500);
  };

  // Browser Print Roster
  const handlePrintAttendanceSheet = () => {
    window.print();
  };

  // Manual Check-In Handler
  const handleManualCheckIn = (e) => {
    e.preventDefault();
    if (!manualUsnInput.trim()) return;

    const query = manualUsnInput.trim().toUpperCase();
    let foundStudent = null;
    let foundTeam = null;

    for (const t of teams) {
      const match = t.members?.find(
        (m) =>
          m.usn?.toUpperCase() === query ||
          m.name?.toUpperCase().includes(query) ||
          t.registrationNumber?.toUpperCase() === query
      );
      if (match) {
        foundStudent = match;
        foundTeam = t;
        break;
      }
    }

    if (foundStudent) {
      const newLog = {
        id: `log-${Date.now()}`,
        studentName: foundStudent.name,
        usn: foundStudent.usn || foundTeam.registrationNumber,
        event: foundTeam.event,
        gate: foundTeam.gate || 'Gate 2 • Main Hall',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'Authorized Entry',
      };

      setAttendanceLogs((prev) => [newLog, ...prev]);
      setManualCheckinFeedback({
        type: 'success',
        message: `Verified: ${foundStudent.name} (${foundStudent.usn}) checked in for ${foundTeam.event}.`,
      });

      // Update team checkedIn state
      setTeams((prev) =>
        prev.map((t) => (t.id === foundTeam.id ? { ...t, checkedIn: true } : t))
      );
    } else {
      setManualCheckinFeedback({
        type: 'error',
        message: `No active registration pass found matching "${manualUsnInput}". Please verify student enrollment.`,
      });
    }

    setManualUsnInput('');
    setTimeout(() => setManualCheckinFeedback(null), 4000);
  };

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const titleStr = ev.title || '';
      const catStr = ev.category || '';
      const venueStr = ev.venue || '';
      const matchesSearch =
        titleStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
        catStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
        venueStr.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCat =
        selectedCategory === 'All' ||
        catStr.toLowerCase().includes(selectedCategory.toLowerCase());

      const matchesStatus =
        selectedStatus === 'All' ||
        (selectedStatus === 'Open' && (ev.registrationStatus === 'Open' || ev.status?.includes('Open'))) ||
        (selectedStatus === 'Upcoming' && (ev.registrationStatus === 'Upcoming' || ev.status?.includes('Upcoming'))) ||
        (selectedStatus === 'Closed' && (ev.registrationStatus === 'Closed' || ev.status?.includes('Closed')));

      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [events, searchQuery, selectedCategory, selectedStatus]);

  // Filtered Teams for Roster tab
  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      const matchesEvent =
        rosterEventFilter === 'All' || t.event === rosterEventFilter;

      const matchesSearch = teamMatchesSearch(t, searchQuery);

      const matchesStatus =
        rosterStatusFilter === 'All' ||
        (rosterStatusFilter === 'Attended' && t.checkedIn) ||
        (rosterStatusFilter === 'Verified' && !t.checkedIn);

      return matchesEvent && matchesSearch && matchesStatus;
    });
  }, [teams, rosterEventFilter, searchQuery, rosterStatusFilter]);

  useEffect(() => {
    setRosterPage(1);
  }, [rosterEventFilter, rosterStatusFilter, searchQuery, rosterPageSize]);

  const paginatedTeams = useMemo(() => {
    const start = (rosterPage - 1) * rosterPageSize;
    return filteredTeams.slice(start, start + rosterPageSize);
  }, [filteredTeams, rosterPage, rosterPageSize]);

  // Aggregate Metrics
  const totalStudentsCount = useMemo(() => {
    return teams.reduce((acc, t) => acc + (t.members?.length || 1), 0);
  }, [teams]);

  const checkedInCount = useMemo(() => {
    return teams.filter((t) => t.checkedIn).length;
  }, [teams]);

  const attendancePercentage = teams.length > 0
    ? Math.round((checkedInCount / teams.length) * 100)
    : 100;

  return (
    <div
      className={`w-full flex bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#FF6B00] selection:text-white transition-colors duration-200 ${activeTab === 'agent' ? 'h-screen max-h-screen overflow-hidden' : 'min-h-screen'
        }`}
    >
      {/* ========================================================
          1. ENTERPRISE SIDEBAR NAVIGATION (Matching Student Dashboard)
         ======================================================== */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200/90 shadow-[0_1px_3px_0_rgba(0,0,0,0.02)] flex flex-col justify-between transition-transform duration-200 ease-out lg:translate-x-0 ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex flex-col h-full overflow-y-auto no-scrollbar p-3.5 sm:p-4">
          {/* Institution & Portal Title */}
          <div className="pb-4 border-b border-slate-200/90 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/eventhub-logo.png"
                alt="EventHub"
                className="w-10 h-10 object-contain flex-shrink-0"
              />
              <div>
                <span className="font-black text-xl tracking-tight text-slate-900 block leading-tight">
                  EventHub
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#FF6B00] font-bold">
                  Organiser Portal
                </span>
              </div>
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
                  { id: 'overview', label: 'Overview', icon: LayoutGrid },
                  { id: 'events', label: 'Events & Forms', icon: Calendar, badge: events.length },
                  { id: 'rosters', label: 'Student Rosters', icon: Users, badge: teams.length },
                  { id: 'attendance', label: 'Gate Attendance', icon: QrCode },
                  { id: 'requests', label: 'Purchase Requests', icon: ClipboardList, badge: pendingPreApprovalCount || undefined },
                  { id: 'expenses', label: 'Budget & Ledger', icon: Receipt, badge: pendingClaimsCount || undefined },
                  { id: 'agent', label: 'AI Operations', icon: Bot },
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
                        <span className="text-sm font-semibold truncate block leading-none">
                          {item.label}
                        </span>
                      </div>
                      {item.badge !== undefined && (
                        <span
                          className={`ml-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold flex-shrink-0 whitespace-nowrap ${isActive
                            ? 'bg-orange-100 text-[#FF6B00]'
                            : 'bg-slate-100 text-slate-600'
                            }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Faculty Identity Bottom Card */}
          <div className="pt-3.5 mt-3 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setActiveTab('profile');
                setMobileSidebarOpen(false);
              }}
              title={faculty.name}
              className="w-11 h-11 rounded-full overflow-hidden bg-black text-white font-mono text-sm font-bold flex items-center justify-center border border-orange-200 flex-shrink-0 cursor-pointer"
            >
              <img
                src={faculty.avatar || '/default-avatar.png'}
                alt={faculty.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/default-avatar.png';
                }}
              />
            </button>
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
        className={`flex-1 lg:pl-64 flex flex-col min-w-0 ${activeTab === 'agent' ? 'h-[100dvh] max-h-[100dvh] overflow-hidden' : 'min-h-screen'
          }`}
      >
        {/* TOP BAR */}
        <header className="flex-shrink-0 z-30 h-14 px-4 sm:px-8 flex items-center justify-between border-b bg-white/95 border-slate-200/90 backdrop-blur-md transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              title="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 truncate">
              <span className="text-xs font-bold text-slate-900">{faculty.collegename}</span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500 truncate">{faculty.department}</span>
            </div>
          </div>

          {/* Right Header Utility Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                refreshWalletData();
                setWalletModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-full bg-orange-50 hover:bg-orange-100 border border-orange-200 text-xs font-bold text-slate-900 flex items-center gap-1.5 cursor-pointer transition-colors"
              title={walletError ? `Wallet error: ${walletError}` : 'Open EventHub Wallet & Recharge'}
            >
              <Wallet className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>
                {walletError
                  ? 'Wallet: Error'
                  : `Wallet: ₹${Number(walletData?.walletBalance || 0).toLocaleString('en-IN')}`}
              </span>
              {(walletData?.lockedEvents?.length || 0) > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#FF6B00] text-white text-[10px]">
                  {walletData.lockedEvents.reduce((s, e) => s + (e.lockedCount || 0), 0)} locked
                </span>
              )}
            </button>
            {/* Profile Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-label="Open profile menu"
                title={faculty.name}
                className="flex items-center justify-center p-0.5 rounded-full border transition-colors cursor-pointer bg-slate-100 border-slate-200 hover:border-orange-300"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden bg-black text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                  <img
                    src={faculty.avatar || '/default-avatar.png'}
                    alt={faculty.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/default-avatar.png';
                    }}
                  />
                </div>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl p-2 border border-slate-200 shadow-xl z-50 bg-white text-slate-800 animate-view-fade">
                    <div className="px-2.5 py-2 border-b border-slate-200 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full overflow-hidden bg-black text-white font-mono text-xs font-bold flex items-center justify-center border border-orange-200 flex-shrink-0">
                          <img
                            src={faculty.avatar || '/default-avatar.png'}
                            alt={faculty.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = '/default-avatar.png';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">{faculty.name}</p>
                          <p className="text-[11px] font-mono text-slate-500 mt-0.5">{faculty.employeeId}</p>
                          <p className="text-[10px] text-slate-500 truncate mt-0.5">{faculty.department}</p>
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
                        setActiveTab('events');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <span>Events & Forms</span>
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setActiveTab('rosters');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <span>Student Rosters</span>
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setActiveTab('expenses');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <span>Budget & Ledger</span>
                      <Receipt className="w-3.5 h-3.5 text-slate-400" />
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

            <button
              type="button"
              onClick={onLogout}
              className="p-1.5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* WORKSPACE BODY CONTENT */}
        <main className={
          activeTab === 'agent'
            ? "flex-1 min-h-0 w-full overflow-hidden flex flex-col p-0 m-0 max-w-full"
            : "flex-1 p-4 sm:p-6 lg:p-8 pb-32 sm:pb-24 max-w-7xl mx-auto w-full space-y-6"
        }>
          {/* ================= TAB 1: EXECUTIVE OVERVIEW ================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-view-fade">
              {/* Faculty Welcome Hero Card */}
              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                    Welcome back!
                  </h1>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleCreateNew}
                    className="px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center gap-2 cursor-pointer active:scale-[0.98]"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>Create Event & Form</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportRoster('All_Events')}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
                    title="Export all student rosters"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-600" />
                    <span>Download Rosters (CSV)</span>
                  </button>
                </div>
              </div>

              {/* 4 CORE EXECUTIVE METRICS */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                {[
                  {
                    title: 'Organized Events',
                    value: String(events.length).padStart(2, '0'),
                    status: 'Active on Campus Portal',
                    tag: 'Published',
                    tagColor: 'bg-orange-50 text-[#FF6B00] border-orange-200',
                    icon: Calendar,
                    tabTarget: 'events',
                  },
                  {
                    title: 'Registered Teams',
                    value: String(teams.length).padStart(2, '0'),
                    status: 'Verified Student Rosters',
                    tag: 'Confirmed',
                    tagColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    icon: Users,
                    tabTarget: 'rosters',
                  },
                  {
                    title: 'Enrolled Students',
                    value: String(totalStudentsCount).padStart(2, '0'),
                    status: `Across ${faculty.department?.split(' ')[0] || 'AIML'} & Campus`,
                    tag: 'Enrolled',
                    tagColor: 'bg-blue-50 text-blue-700 border-blue-200',
                    icon: UserCheck,
                    tabTarget: 'rosters',
                  },
                  {
                    title: 'Pass Check-In Rate',
                    value: `${attendancePercentage}%`,
                    status: `${checkedInCount} of ${teams.length} Checked In`,
                    tag: 'QR Validated',
                    tagColor: 'bg-purple-50 text-purple-700 border-purple-200',
                    icon: QrCode,
                    tabTarget: 'attendance',
                  },
                ].map((metric, i) => {
                  const Icon = metric.icon;
                  return (
                    <div
                      key={i}
                      onClick={() => setActiveTab(metric.tabTarget)}
                      className="p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-[#FF6B00]/40 hover:shadow-xs transition-all flex flex-col justify-between cursor-pointer group"
                    >
                      <div className="flex items-start justify-between gap-1.5 mb-2">
                        <span className="text-[11px] font-semibold text-slate-500">{metric.title}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold whitespace-nowrap border ${metric.tagColor}`}
                        >
                          {metric.tag}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <span className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight text-slate-900 group-hover:text-[#FF6B00] transition-colors">
                          {metric.value}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 group-hover:bg-orange-50 group-hover:text-[#FF6B00] transition-colors">
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium truncate">{metric.status}</p>
                    </div>
                  );
                })}
              </div>

              {/* TWO-COLUMN OVERVIEW LAYOUT */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
                {/* Left Column (7 cols): Active Managed Events Portfolio */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                          Active Campus Events Portfolio
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('events')}
                        className="text-xs font-semibold text-[#FF6B00] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>All Events ({events.length})</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>

                    {events.length === 0 ? (
                      <div className="py-8 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 p-4">
                        <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-xs font-bold text-slate-700">No events created yet</p>
                        <p className="text-[11px] text-slate-400 mt-1 max-w-xs mx-auto">
                          Get started by designing your first campus competition and registration form.
                        </p>
                        <button
                          type="button"
                          onClick={handleCreateNew}
                          className="mt-3 px-3.5 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          + Create First Event
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {events.slice(0, 3).map((ev) => {
                          const regCount = ev.registeredCount || 0;
                          const maxCap = ev.maxParticipants || 60;
                          const capPercent = Math.min(100, Math.round((regCount / maxCap) * 100));

                          return (
                            <div
                              key={ev.id || ev._id}
                              className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-slate-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-orange-100 text-[#FF6B00] border border-orange-200">
                                    {ev.category}
                                  </span>
                                  <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                                    {ev.registrationStatus || ev.status || 'Active'}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-500">
                                    {regCount} / {maxCap} Seats ({capPercent}%)
                                  </span>
                                </div>
                                <h3
                                  onClick={() => setPreviewEvent(ev)}
                                  className="text-xs sm:text-sm font-bold text-slate-900 truncate hover:text-[#FF6B00] cursor-pointer transition-colors"
                                  title="Click to preview student view"
                                >
                                  {ev.title}
                                </h3>
                                <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                                  <span>{ev.date || ev.dateStr}</span>
                                  <span>•</span>
                                  <span className="truncate">{ev.venue}</span>
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                                <button
                                  type="button"
                                  onClick={(e) => handleShareEvent(e, ev)}
                                  className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-600 hover:text-[#FF6B00] bg-white hover:bg-orange-50 border border-slate-200 hover:border-orange-200 cursor-pointer transition-colors shadow-2xs flex-shrink-0"
                                  title="Copy shareable event link"
                                >
                                  {copiedEventId === (ev._id || ev.id) ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Share2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPreviewEvent(ev)}
                                  className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer transition-colors shadow-2xs flex-shrink-0"
                                  title="Preview Student View"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEditEvent(ev)}
                                  className="h-8 px-2.5 sm:px-3 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
                                >
                                  <Edit3 className="w-3.5 h-3.5 flex-shrink-0" />
                                  <span>Edit Form</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRosterEventFilter(ev.title);
                                    setActiveTab('rosters');
                                  }}
                                  className="h-8 px-2.5 sm:px-3 rounded-lg text-xs font-semibold bg-orange-100 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border border-orange-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
                                >
                                  <Users className="w-3.5 h-3.5 flex-shrink-0" />
                                  <span>Rosters</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column (5 cols): Verified Student Team Registrations Feed */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <div>
                        <h2 className="text-sm font-bold text-slate-900 tracking-tight">
                          Recent Team Submissions
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('rosters')}
                        className="text-xs font-semibold text-[#FF6B00] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>View All ({teams.length})</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>

                    {teams.length === 0 ? (
                      <div className="py-8 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 p-4">
                        <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-xs font-bold text-slate-700">No teams registered yet</p>
                        <p className="text-[11px] text-slate-400 mt-1 max-w-xs mx-auto">
                          Student team submissions will appear here in real time as they register.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {teams.slice(0, 3).map((t, idx) => (
                          <div
                            key={t.id || idx}
                            onClick={() => setInspectingTeam(t)}
                            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-50 transition-all space-y-2 cursor-pointer group"
                          >
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-bold text-slate-900 truncate group-hover:text-[#FF6B00] transition-colors">
                                {t.name || t.teamName}
                              </h4>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                {t.status || 'Verified'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 truncate">{t.event}</p>
                            <div className="flex items-center justify-between pt-1 border-t border-slate-200 text-[10px] text-slate-500 font-mono">
                              <span>{t.members?.length || 4} Members</span>
                              <span className="flex items-center gap-1 text-[#FF6B00]">
                                <span>Inspect Roster</span>
                                <ChevronRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: EVENTS & REGISTRATION FORM STUDIO ================= */}
          {activeTab === 'events' && (
            <div className="space-y-5 animate-view-fade">
              {/* Action Bar with Search, Category Filter Pills, & Controls */}
              <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by event title, category, or venue..."
                      className="pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00] w-full"
                    />
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Status Filter */}
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="px-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-700 font-medium focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                    >
                      <option value="All">All Statuses</option>
                      <option value="Open">Open for Registration</option>
                      <option value="Upcoming">Upcoming</option>
                      <option value="Closed">Closed</option>
                    </select>

                    {/* Grid vs Table View Mode */}
                    <div className="flex items-center border border-slate-200 rounded-xl p-0.5 bg-slate-50">
                      <button
                        type="button"
                        onClick={() => setEventsViewMode('grid')}
                        className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${eventsViewMode === 'grid'
                          ? 'bg-white text-slate-900 shadow-2xs font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                          }`}
                        title="Grid Cards View"
                      >
                        <Grid className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEventsViewMode('table')}
                        className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${eventsViewMode === 'table'
                          ? 'bg-white text-slate-900 shadow-2xs font-bold'
                          : 'text-slate-500 hover:text-slate-800'
                          }`}
                        title="Compact Table View"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleCreateNew}
                      className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center gap-2 cursor-pointer flex-shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Create Event & Form</span>
                    </button>
                  </div>
                </div>

                {/* Category Filter Pills (DB Schema Compliant) */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                  {['All', 'Hackathon', 'Technical', 'Workshop', 'Seminar', 'Cultural', 'Sports', 'Other'].map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${selectedCategory === cat
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* View Mode: Grid vs Table */}
              {filteredEvents.length === 0 ? (
                <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-800">No events found matching your criteria</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Try adjusting your search query, status, or category filter to inspect other published campus events.
                  </p>
                </div>
              ) : eventsViewMode === 'grid' ? (
                /* GRID CARDS VIEW */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredEvents.map((ev) => {
                    const regCount = ev.registeredCount || 0;
                    const maxCap = ev.maxParticipants || 60;
                    const capPercent = Math.min(100, Math.round((regCount / maxCap) * 100));
                    const effectiveStatus = getEffectiveEventStatus(ev);
                    const regClosed = isEventRegistrationClosed(ev);
                    const isCompleted = effectiveStatus === 'Completed';

                    return (
                      <div
                        key={ev.id || ev._id}
                        className="p-5 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 shadow-xs transition-all flex flex-col justify-between gap-4"
                      >
                        <div>
                          {/* Category & Status */}
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-orange-100 text-[#FF6B00] border border-orange-200">
                              {ev.category}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-xs font-mono px-2 py-0.5 rounded border font-semibold ${
                                  isCompleted
                                    ? 'bg-orange-50 text-[#C2410C] border-orange-200'
                                    : effectiveStatus === 'Ongoing'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {effectiveStatus}
                              </span>
                              {regClosed && !isCompleted && (
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 font-semibold">
                                  Reg Closed
                                </span>
                              )}
                            </div>
                          </div>

                          <h3
                            onClick={() => setPreviewEvent(ev)}
                            className="font-bold text-sm sm:text-base text-slate-900 leading-snug hover:text-[#FF6B00] cursor-pointer transition-colors"
                            title="Click to preview event details"
                          >
                            {ev.title}
                          </h3>

                          <div className="flex items-center gap-3 text-xs text-slate-500 mt-2 flex-wrap">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
                              <span>{ev.date || ev.dateStr}</span>
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              <span>{ev.venue}</span>
                            </span>
                          </div>

                          {/* Capacity Progress Bar */}
                          <div className="mt-3 space-y-1">
                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-600">
                              <span>Capacity Enrollment</span>
                              <span className="font-semibold text-slate-800">
                                {regCount} / {maxCap} Seats ({capPercent}%)
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-orange-500 to-[#FF6B00] rounded-full"
                                style={{ width: `${capPercent}%` }}
                              ></div>
                            </div>
                          </div>

                          {/* Configured Registration Form Specifications Box */}
                          <div className="mt-3.5 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                            <div className="flex items-center justify-between pb-1 border-b border-slate-200/80">
                              <span className="text-[10px] font-mono uppercase text-[#FF6B00] font-bold">
                                Configured Registration Form
                              </span>
                              <span className="text-[10px] font-mono text-slate-500">
                                Gate: {ev.gate || 'Gate 2'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-600 text-[11px]">
                              <span>Participation Mode:</span>
                              <strong className="text-slate-900 font-mono">
                                {ev.isTeamEvent || ev.participationType === 'Team'
                                  ? `Team (${ev.teamSize?.min || 2}–${ev.teamSize?.max || 4} Members)`
                                  : 'Individual Entry'}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between text-slate-600 text-[11px]">
                              <span>Pitch Deck / Proposal:</span>
                              <span className="text-slate-500 font-medium">
                                {ev.submissionSettings?.isRequired ? 'Mandatory (PDF/PPT)' : 'Optional'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-slate-600 text-[11px]">
                              <span>Registration Fee:</span>
                              <span className="text-emerald-700 font-mono font-semibold">
                                {ev.registrationFee > 0 ? `₹${ev.registrationFee}` : 'Free (University Waiver)'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Actions Row */}
                        <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setPreviewEvent(ev)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              title="Preview Student View"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                              <span>Preview</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleShareEvent(e, ev)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-orange-50 text-slate-700 hover:text-[#FF6B00] border border-slate-300 hover:border-orange-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              title="Copy shareable event link"
                            >
                              {copiedEventId === (ev._id || ev.id) ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Share2 className="w-3.5 h-3.5 text-[#FF6B00]" />
                              )}
                              <span>{copiedEventId === (ev._id || ev.id) ? 'Copied' : 'Share'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setKnowledgeBaseModalEvent(ev)}
                              className="px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              title="Event Knowledge Base & Updates"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Knowledge Base</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setCoordinatorsModalEvent(ev)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              title="Assign / Manage Student Coordinators"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Coordinators</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setMentorsModalEvent(ev)}
                              className="px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                              title="Assign / Manage Mentors to Monitor Event"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Mentors{Array.isArray(ev.mentors) && ev.mentors.length > 0 ? ` (${ev.mentors.length})` : ''}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRosterEventFilter(ev.title);
                                setActiveTab('rosters');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Rosters</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => handleExportEventBackup(ev, false)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                              title="Export student roster & event data (Excel or PDF)"
                            >
                              <Download className="w-3.5 h-3.5 text-[#FF6B00]" />
                              <span>Export</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditEvent(ev)}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-300 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1 shadow-xs whitespace-nowrap"
                            >
                              <Edit3 className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>Edit Form</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenDeleteModal(ev)}
                              className={
                                isCompleted
                                  ? 'px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1 shadow-xs'
                                  : 'p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer'
                              }
                              title="Export & Delete Event"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {isCompleted && <span>Delete Event</span>}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* DENSE ACADEMIC TABLE VIEW */
                <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono text-[11px] uppercase">
                          <th className="py-3 px-4">Event Details</th>
                          <th className="py-3 px-4">Schedule & Venue</th>
                          <th className="py-3 px-4">Mode & Cap</th>
                          <th className="py-3 px-4">Registration Fee</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {filteredEvents.map((ev) => (
                          <tr key={ev.id || ev._id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4">
                              <p
                                onClick={() => setPreviewEvent(ev)}
                                className="font-bold text-slate-900 hover:text-[#FF6B00] cursor-pointer"
                              >
                                {ev.title}
                              </p>
                              <span className="text-[10px] font-mono text-slate-400">{ev.category}</span>
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-medium text-slate-800">{ev.date || ev.dateStr}</p>
                              <p className="text-[10px] text-slate-400">{ev.venue}</p>
                            </td>
                            <td className="py-3 px-4 font-mono">
                              <p className="font-semibold text-slate-800">
                                {ev.isTeamEvent || ev.participationType === 'Team' ? 'Team' : 'Individual'}
                              </p>
                              <p className="text-[10px] text-slate-500">
                                {ev.registeredCount || 0} / {ev.maxParticipants || 60} Seats
                              </p>
                            </td>
                            <td className="py-3 px-4 font-mono">
                              {ev.registrationFee > 0 ? `₹${ev.registrationFee}` : 'Free'}
                            </td>
                            <td className="py-3 px-4">
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                                {getEffectiveEventStatus(ev)}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => handleShareEvent(e, ev)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-[#FF6B00] hover:bg-orange-50 cursor-pointer"
                                  title="Share event link"
                                >
                                  {copiedEventId === (ev._id || ev.id) ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Share2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPreviewEvent(ev)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                  title="Preview"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEditEvent(ev)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                  title="Edit Form"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRosterEventFilter(ev.title);
                                    setActiveTab('rosters');
                                  }}
                                  className="p-1.5 rounded-lg text-[#FF6B00] hover:bg-orange-50 cursor-pointer"
                                  title="View Rosters"
                                >
                                  <Users className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setKnowledgeBaseModalEvent(ev)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-[#FF6B00] hover:bg-orange-50 cursor-pointer"
                                  title="Knowledge Base & Live Updates"
                                >
                                  <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCoordinatorsModalEvent(ev)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-[#FF6B00] hover:bg-orange-50 cursor-pointer"
                                  title="Assign / Manage Coordinators"
                                >
                                  <UserPlus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setMentorsModalEvent(ev)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-[#FF6B00] hover:bg-orange-50 cursor-pointer"
                                  title="Assign / Manage Mentors"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleExportEventBackup(ev, false)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-[#FF6B00] hover:bg-orange-50 cursor-pointer"
                                  title="Export Event Data (Excel / PDF)"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDeleteModal(ev)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                  title="Delete Event"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: STUDENT TEAMS & ROSTERS ================= */}
          {activeTab === 'rosters' && (
            <div className="space-y-5 animate-view-fade">
              {/* Roster vs PPT Screening Sub-View Switch */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setRosterSubView('list')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    rosterSubView !== 'ppt' || !events.some((ev) => Boolean(ev?.submissionSettings?.isRequired || ev?.raw?.submissionSettings?.isRequired))
                      ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  All Team Rosters ({teams.length})
                </button>
                {events.some((ev) => Boolean(ev?.submissionSettings?.isRequired || ev?.raw?.submissionSettings?.isRequired)) && (
                  <button
                    type="button"
                    onClick={() => setRosterSubView('ppt')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                      rosterSubView === 'ppt'
                        ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>PPT Review &amp; Shortlist Emails</span>
                  </button>
                )}
              </div>

              {rosterSubView === 'ppt' && events.some((ev) => Boolean(ev?.submissionSettings?.isRequired || ev?.raw?.submissionSettings?.isRequired)) ? (
                <PptShortlistReviewPanel
                  events={events}
                  teams={teams}
                  onTeamsUpdated={setTeams}
                  onNotify={(msg) => {
                    setToastNotice(msg);
                    setTimeout(() => setToastNotice(''), 4000);
                  }}
                />
              ) : (
                <>
              {/* Filter & Export Bar */}
              <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 flex-wrap">
                  {/* Event Selector Dropdown */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-500 whitespace-nowrap">Filter Event:</span>
                    <select
                      value={rosterEventFilter}
                      onChange={(e) => setRosterEventFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-800 font-medium focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                    >
                      <option value="All">All Organized Events ({events.length})</option>
                      {events.map((ev) => (
                        <option key={ev.id || ev._id} value={ev.title}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status Filter */}
                  <select
                    value={rosterStatusFilter}
                    onChange={(e) => setRosterStatusFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-800 font-medium focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                  >
                    <option value="All">All Verification States</option>
                    <option value="Verified">Verified Roster</option>
                    <option value="Attended">Checked In at Gate</option>
                  </select>

                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search team, member, USN, or reg ID..."
                      className="pl-8 pr-7 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00] w-full"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
                  {paginatedTeams.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const keys = paginatedTeams.map((t, i) => String(t._id || t.id || `${rosterPage}-${i}`));
                        const allOpen = keys.every((k) => expandedRosterTeamIds[k]);
                        setExpandedRosterTeamIds((prev) => {
                          const next = { ...prev };
                          keys.forEach((k) => {
                            next[k] = !allOpen;
                          });
                          return next;
                        });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer"
                      title="Toggle member details for all visible teams"
                    >
                      {paginatedTeams.every((t, i) => expandedRosterTeamIds[String(t._id || t.id || `${rosterPage}-${i}`)]) ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          <span>Collapse All</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          <span>Expand All</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handlePrintAttendanceSheet}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Print Printable Attendance Roll Call"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Print Sheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetEv =
                        rosterEventFilter !== 'All'
                          ? events.find(
                              (ev) =>
                                String(ev._id || ev.id) === String(rosterEventFilter) ||
                                ev.title === rosterEventFilter
                            )
                          : events[0];
                      if (!targetEv) {
                        setToastNotice('No event selected to export.');
                        setTimeout(() => setToastNotice(''), 3000);
                        return;
                      }
                      setExportModalState({ event: targetEv, markForDelete: false });
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-orange-50 text-[#FF6B00] text-xs font-bold border border-orange-200 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Export team-wise PDF, Excel, or CSV roster"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Export PDF / Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportRoster(rosterEventFilter)}
                    className="px-3.5 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Download CSV spreadsheet"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Teams Roster List */}
              {Array.isArray(walletData?.lockedEvents) && walletData.lockedEvents.length > 0 && (
                <div className="p-4 rounded-2xl border border-orange-200 bg-orange-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
                    <p className="text-xs font-bold text-slate-900">
                      Some teams past your free registrations are showing Team Name &amp; Bill only
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWalletModalOpen(true)}
                    className="px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold whitespace-nowrap cursor-pointer shadow-xs"
                  >
                    Open Wallet (₹{Number(walletData?.walletBalance || 0)})
                  </button>
                </div>
              )}

              <div className="space-y-4">
                {filteredTeams.length === 0 ? (
                  <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
                    <Users className="w-10 h-10 text-slate-300 mx-auto" />
                    <h3 className="text-sm font-bold text-slate-800">No student rosters found</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      No registrations recorded for the selected event filter or search term.
                    </p>
                  </div>
                ) : (
                  <>
                    {paginatedTeams.map((team, idx) => {
                      const teamKey = String(team._id || team.id || `${rosterPage}-${idx}`);
                      const isExpanded = Boolean(expandedRosterTeamIds[teamKey]);
                      const hasPendingPayment =
                        team.paymentStatus === 'pending' || team.finalPayment?.status === 'pending';
                      const teamEventId = String(team.eventId?._id || team.eventId?.id || team.eventId || '');
                      const linkedEvent =
                        events.find((ev) => String(ev._id || ev.id) === teamEventId) ||
                        (typeof team.eventId === 'object' ? team.eventId : null);
                      const canSendHallPass = isTeamEligibleForHallPass(team, linkedEvent);
                      return (
                        <div
                          key={teamKey}
                          className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3.5 hover:border-slate-300 transition-colors"
                        >
                          {/* Header Row: Team Name, Event, Status */}
                          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${isExpanded ? 'pb-3 border-b border-slate-200' : ''}`}>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3
                                  onClick={() => {
                                    if (!team.detailsLocked) setInspectingTeam(team);
                                  }}
                                  className={`font-bold text-sm sm:text-base text-slate-900 ${
                                    team.detailsLocked ? '' : 'hover:text-[#FF6B00] cursor-pointer transition-colors'
                                  }`}
                                >
                                  {team.name || team.teamName}
                                </h3>
                                <span
                                  className={`text-[10px] font-mono px-2 py-0.5 rounded border font-semibold ${team.checkedIn
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-blue-50 text-blue-700 border-blue-200'
                                    }`}
                                >
                                  {team.checkedIn ? 'Checked In' : team.status || 'Verified'}
                                </span>
                                {hasPendingPayment && (
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                                    Payment Pending
                                  </span>
                                )}
                                {team.detailsLocked && (
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-50 text-[#FF6B00] border border-orange-200 font-semibold flex items-center gap-1">
                                    <Lock className="w-3 h-3" />
                                    Details Locked (₹{team.platformFeeDue || 0} fee)
                                  </span>
                                )}
                                {team.domainTrack && (
                                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-50 text-[#FF6B00] border border-orange-200 font-semibold">
                                    {team.domainTrack}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Enrolled Event: <strong className="text-slate-700">{team.event}</strong> •{' '}
                                <span className="font-mono text-[11px]">{team.memberCount || team.members?.length || 1} Member(s)</span>
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto pt-2.5 border-t border-slate-100 sm:pt-0 sm:border-t-0 flex-wrap">
                              <span className="text-[10px] font-mono px-2.5 py-1.5 sm:py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 font-semibold whitespace-nowrap">
                                {team.registrationNumber || 'REG-CONFIRMED'}
                              </span>
                              {!team.detailsLocked && (team.leaderIdCard?.url || team.leaderId?.idCard?.url) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewIdCard({
                                      url: team.leaderIdCard?.url || team.leaderId?.idCard?.url,
                                      name: team.leaderId?.name || team.members?.[0]?.name || 'Team Leader',
                                      role: 'Team Leader',
                                      usn: team.members?.[0]?.usn || team.members?.[0]?.collegeId || '',
                                      teamName: team.teamName || team.name || '',
                                    })
                                  }
                                  title="View Team Leader College ID Card"
                                  className="px-2.5 py-1.5 sm:py-1 rounded-lg bg-white hover:bg-orange-50 text-slate-700 hover:text-[#FF6B00] border border-slate-200 hover:border-orange-200 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                >
                                  <IdCard className="w-3.5 h-3.5 text-[#FF6B00]" />
                                  <span>Leader ID</span>
                                </button>
                              )}
                              {canSendHallPass && (() => {
                                const resendCount = Number(team.hallPassResendCount || 0);
                                const resendLimit = Number(team.hallPassResendLimit || 3);
                                const atResendLimit = resendCount >= resendLimit;
                                return (
                                  <button
                                    type="button"
                                    disabled={resendingPassTeamId === teamKey || atResendLimit}
                                    onClick={async () => {
                                      const tid = team?._id || team?.id;
                                      if (!tid || resendingPassTeamId) return;
                                      setResendingPassTeamId(teamKey);
                                      try {
                                        const res = await resendTeamHallPassApi(tid);
                                        const nextCount = res?.data?.resendCount ?? (resendCount + 1);
                                        const limit = res?.data?.resendLimit ?? resendLimit;
                                        setTeams((prev) =>
                                          prev.map((t) =>
                                            String(t._id || t.id) === String(tid)
                                              ? { ...t, hallPassResendCount: nextCount, hallPassResendLimit: limit }
                                              : t
                                          )
                                        );
                                        setToastNotice(
                                          `Hall Pass emailed to ${res?.data?.sentTo || 'team leader'} (${nextCount}/${limit}) for "${team.teamName || team.name || 'team'}".`
                                        );
                                      } catch (err) {
                                        setToastNotice(err?.message || 'Failed to resend Hall Pass email.');
                                      } finally {
                                        setResendingPassTeamId(null);
                                        setTimeout(() => setToastNotice(''), 4000);
                                      }
                                    }}
                                    title={
                                      atResendLimit
                                        ? `Resend limit reached (${resendCount}/${resendLimit}). Ask an admin to increase the limit.`
                                        : `Resend QR Hall Pass to team leader (${resendCount}/${resendLimit} used)`
                                    }
                                    className="px-2.5 py-1.5 sm:py-1 rounded-lg bg-orange-50 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border border-orange-200 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>
                                      {resendingPassTeamId === teamKey
                                        ? 'Sending...'
                                        : atResendLimit
                                          ? `Limit (${resendCount}/${resendLimit})`
                                          : `Resend Pass (${resendCount}/${resendLimit})`}
                                    </span>
                                  </button>
                                );
                              })()}
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRosterTeamIds((prev) => ({
                                    ...prev,
                                    [teamKey]: !prev[teamKey],
                                  }))
                                }
                                className="px-2.5 py-1.5 sm:py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                              >
                                <span>{isExpanded ? 'Hide Details' : 'Team Details'}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>
                              {team.detailsLocked ? (
                                <button
                                  type="button"
                                  onClick={() => setWalletModalOpen(true)}
                                  className="px-2.5 py-1.5 sm:py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                                >
                                  <Lock className="w-3.5 h-3.5" />
                                  <span>Unlock</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setInspectingTeam(team)}
                                  className="px-2.5 py-1.5 sm:py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-300 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors shadow-2xs whitespace-nowrap"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                                  <span>Inspect</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Team Members Grid or Locked Notice (toggled) */}
                          {isExpanded && (
                            <>
                              {team.detailsLocked ? (
                                <div className="p-3.5 rounded-xl border border-dashed border-orange-300 bg-orange-50/40 flex items-center justify-between gap-3 flex-wrap">
                                  <div className="text-xs text-slate-700">
                                    <strong>{team.memberCount || 1} member(s) registered</strong> — student names, emails &amp; IDs are hidden until unlocked via your Wallet (Bill: <strong>₹{team.amountPaid || 0}</strong>).
                                  </div>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        const evId = typeof team.eventId === 'object' ? team.eventId?._id : team.eventId;
                                        const res = await unlockEventTeamsWithWalletApi(evId);
                                        setToastNotice(`Unlocked ${res?.data?.unlockedCount || 1} team(s)!`);
                                        setTimeout(() => setToastNotice(''), 3500);
                                        await refreshWalletData();
                                        fetchFacultyEvents();
                                      } catch (err) {
                                        setWalletModalOpen(true);
                                        setToastNotice(err?.message || 'Recharge wallet to unlock team details');
                                        setTimeout(() => setToastNotice(''), 4000);
                                      }
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold cursor-pointer"
                                  >
                                    Unlock From Wallet
                                  </button>
                                </div>
                              ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                                  {team.members?.map((m, mIdx) => {
                                    const isLead =
                                      mIdx === 0 ||
                                      Boolean(m.role?.includes('Leader') || m.role?.includes('Lead'));
                                    const memberCardUrl =
                                      m.idCardUrl ||
                                      m.userId?.idCard?.url ||
                                      (isLead ? (team.leaderIdCard?.url || team.leaderId?.idCard?.url) : '');
                                    return (
                                    <div
                                      key={mIdx}
                                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-2"
                                    >
                                      <div>
                                        <div className="flex items-center justify-between gap-1 mb-1">
                                          <span className="text-xs font-bold text-slate-900 truncate">{m.name}</span>
                                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-orange-100 text-[#FF6B00] font-semibold whitespace-nowrap">
                                            {isLead ? 'Lead' : 'Member'}
                                          </span>
                                        </div>
                                        <p className="text-[10px] font-mono text-slate-500">{m.usn || m.collegeId}</p>
                                      </div>
                                      <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-200/70">
                                        <p className="text-[10px] text-slate-400 truncate">
                                          {m.department || 'Campus'} • {m.role || 'Teammate'}
                                        </p>
                                        {memberCardUrl && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setPreviewIdCard({
                                                url: memberCardUrl,
                                                name: m.name,
                                                role: isLead ? 'Team Leader' : 'Member',
                                                usn: m.usn || m.collegeId || '',
                                                teamName: team.teamName || team.name || '',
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
                                team={team}
                                compact
                                onTeamUpdated={(updated) => {
                                  const updId = String(updated._id || updated.id || '');
                                  setTeams((prev) =>
                                    prev.map((t) => (String(t._id || t.id) === updId ? { ...t, ...updated } : t))
                                  );
                                }}
                                onNotify={(msg) => {
                                  setToastNotice(msg);
                                  setTimeout(() => setToastNotice(''), 4000);
                                }}
                              />
                            </>
                          )}
                        </div>
                      );
                    })}

                    <PaginationControls
                      currentPage={rosterPage}
                      totalItems={filteredTeams.length}
                      pageSize={rosterPageSize}
                      onPageChange={setRosterPage}
                      onPageSizeChange={(size) => {
                        setRosterPageSize(size);
                        setRosterPage(1);
                      }}
                      itemLabel="teams"
                    />
                  </>
                )}
              </div>
                </>
              )}
            </div>
          )}

          {/* ================= TAB 4: GATE ACCESS & ATTENDANCE DESK ================= */}
          {activeTab === 'attendance' && (
            <div className="space-y-6 animate-view-fade">
              {/* Real-time Manual USN Check-In & Scanner Station Card */}
              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                      Live Gate Scanner & Manual USN Check-In Desk
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                    <button
                      type="button"
                      onClick={() => setFacultyScannerOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Open Gate &amp; Meal QR Scanner</span>
                    </button>
                    <span className="px-2.5 py-1 rounded-lg text-xs font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>Scanners Online</span>
                    </span>
                  </div>
                </div>

                {/* Fast USN Entry Form */}
                <form onSubmit={handleManualCheckIn} className="flex flex-col sm:flex-row items-center gap-2.5">
                  <div className="relative flex-1 w-full">
                    <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={manualUsnInput}
                      onChange={(e) => setManualUsnInput(e.target.value)}
                      placeholder="Enter Student USN (e.g. 4JN23AI042) or Registration Pass ID..."
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify & Check In</span>
                  </button>
                </form>

                {/* Feedback Alert */}
                {manualCheckinFeedback && (
                  <div
                    className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${manualCheckinFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                      }`}
                  >
                    {manualCheckinFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    )}
                    <span>{manualCheckinFeedback.message}</span>
                  </div>
                )}
              </div>

              {/* Gate Scanner Station Concourse Allocations */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {events.length === 0 ? (
                  <div className="col-span-full py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500 font-medium">
                    No active gate scanner stations. Create an event to configure entrance check-in gates.
                  </div>
                ) : (
                  events.slice(0, 3).map((ev, idx) => (
                    <div
                      key={ev._id || ev.id || idx}
                      className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-[#FF6B00]">{ev.gate || `Gate ${idx + 1} • Main Hall`}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded border font-semibold text-emerald-700 bg-emerald-50 border-emerald-200">
                          Online
                        </span>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 truncate">{ev.venue || 'Campus Innovation Center'}</h4>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">{ev.title}</p>
                      </div>
                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs font-mono text-slate-600 gap-2">
                        <span>{ev.registeredCount || 0} Registered</span>
                        <button
                          type="button"
                          disabled={preloadingEventId === (ev._id || ev.id)}
                          onClick={async () => {
                            const id = ev._id || ev.id;
                            setPreloadingEventId(id);
                            try {
                              const res = await preloadEventDataApi(id);
                              const d = res?.data || {};
                              setToastNotice(
                                `Event Ready for "${ev.title}": ${d.totalConfirmed ?? 0} teams & ${d.mealSlotsLoaded ?? 0} meal slots preloaded.`
                              );
                            } catch (err) {
                              setToastNotice(err.message || 'Failed to preload event data.');
                            } finally {
                              setPreloadingEventId(null);
                              setTimeout(() => setToastNotice(''), 4000);
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-orange-50 hover:bg-orange-100 text-[#EA580C] border border-orange-200 text-[10.5px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {preloadingEventId === (ev._id || ev.id) ? 'Preparing Event...' : 'Ready for the Event'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Live Gate Attendance Timeline Log */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider font-mono">
                    Live Attendance Roll Call Log
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    {attendanceLogs.length} Records Logged
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {attendanceLogs.map((log) => (
                    <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">
                            {log.studentName}{' '}
                            <span className="font-mono font-normal text-slate-500 text-[11px]">({log.usn})</span>
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {log.event} • {log.gate}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          {log.status}
                        </span>
                        <p className="text-[10px] font-mono text-slate-400 mt-0.5">{log.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4B: DEDICATED PURCHASE REQUESTS PAGE ================= */}
          {activeTab === 'requests' && (
            <div className="space-y-6 animate-view-fade">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                    <ClipboardList className="w-6 h-6 text-[#FF6B00] flex-shrink-0" />
                    <span>Purchase Requests</span>
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('expenses')}
                  className="self-start sm:self-auto px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Receipt className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>Open Budget &amp; Ledger</span>
                </button>
              </div>

              {/* Compact KPI Strip */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <div className="px-3 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-slate-200 bg-white shadow-2xs">
                  <p className="text-[10px] font-mono uppercase font-semibold text-slate-500 truncate flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] flex-shrink-0" />
                    <span>Pending</span>
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 leading-tight mt-0.5">{pendingPreApprovalCount}</p>
                </div>
                <div className="px-3 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-slate-200 bg-white shadow-2xs">
                  <p className="text-[10px] font-mono uppercase font-semibold text-slate-500 truncate flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                    <span>Approved</span>
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 leading-tight mt-0.5">{approvedPreApprovalCount}</p>
                </div>
                <div className="px-3 py-2.5 sm:px-4 sm:py-3 rounded-xl border border-slate-200 bg-white shadow-2xs">
                  <p className="text-[10px] font-mono uppercase font-semibold text-slate-500 truncate flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                    <span>Rejected</span>
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 leading-tight mt-0.5">{rejectedPreApprovalCount}</p>
                </div>
              </div>

              {/* Search, Date & Event Filter Bar */}
              <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="relative md:col-span-5">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={requestSearchQuery}
                      onChange={(e) => setRequestSearchQuery(e.target.value)}
                      placeholder="Search student name, dept, email, item, or note..."
                      className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#FF6B00]"
                    />
                    {requestSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setRequestSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="md:col-span-3">
                    <input
                      type="date"
                      value={requestDateFilter}
                      onChange={(e) => setRequestDateFilter(e.target.value)}
                      aria-label="Filter by request date"
                      title="Filter by the day the student raised the request"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>

                  <div className="md:col-span-4 flex items-center gap-2">
                    <select
                      value={requestEventFilter}
                      onChange={(e) => setRequestEventFilter(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                    >
                      <option value="all">All Events</option>
                      {events.map((ev) => (
                        <option key={ev._id || ev.id} value={ev._id || ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    {(requestSearchQuery || requestDateFilter || requestEventFilter !== 'all' || requestStatusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setRequestSearchQuery('');
                          setRequestDateFilter('');
                          setRequestEventFilter('all');
                          setRequestStatusFilter('all');
                        }}
                        className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 whitespace-nowrap cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                {/* Status Filter Pills */}
                <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {[
                      { id: 'all', label: `All (${preApprovalRequests.length})` },
                      { id: 'pending', label: `Pending (${pendingPreApprovalCount})` },
                      { id: 'approved', label: `Approved (${approvedPreApprovalCount})` },
                      { id: 'rejected', label: `Rejected (${rejectedPreApprovalCount})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setRequestStatusFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                          requestStatusFilter === f.id
                            ? 'bg-[#FF6B00] text-white shadow-2xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    Showing {filteredPurchaseRequests.length} request{filteredPurchaseRequests.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {/* Requests Table / Mobile Cards */}
              {filteredPurchaseRequests.length === 0 ? (
                <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 space-y-2">
                  <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
                  <h4 className="text-sm font-bold text-slate-800">No purchase requests found</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Try adjusting the student search, date, event, or status filter.
                  </p>
                </div>
              ) : (
                <>
                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-xs">
                    <table className="w-full min-w-[860px] text-left text-xs">
                      <thead className="bg-slate-50/80 border-b border-slate-200 font-mono uppercase text-slate-500 text-[10px]">
                        <tr>
                          <th className="py-3 px-4 whitespace-nowrap">Student</th>
                          <th className="py-3 px-3 whitespace-nowrap">Event</th>
                          <th className="py-3 px-3 whitespace-nowrap">Category</th>
                          <th className="py-3 px-3 whitespace-nowrap">Date</th>
                          <th className="py-3 px-3 text-right whitespace-nowrap">Amount</th>
                          <th className="py-3 px-3 text-center whitespace-nowrap">Status</th>
                          <th className="py-3 px-3 text-center whitespace-nowrap">Details</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPurchaseRequests.map((reqItem) => {
                          const reqKey = String(reqItem._id || reqItem.id);
                          const st = reqItem.preApprovalStatus || 'pending';
                          const isPending = st === 'pending';
                          const isApproved = st === 'approved';
                          const isRejected = st === 'rejected';
                          const coord = reqItem.coordinator || reqItem.coordinatorId || {};
                          const dtStr = reqItem.createdAt
                            ? new Date(reqItem.createdAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '—';
                          const isExpanded = Boolean(expandedExpenseIds[`req-${reqKey}`]);
                          const rejectReason = reqItem.preApprovalRejectionReason || reqItem.rejectionReason;
                          const toggleReqExpand = () =>
                            setExpandedExpenseIds((prev) => ({
                              ...prev,
                              [`req-${reqKey}`]: !prev[`req-${reqKey}`],
                            }));
                          return (
                            <React.Fragment key={reqKey}>
                              <tr className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  <p className="font-bold text-slate-900">{coord.name || 'Coordinator'}</p>
                                  <p className="text-[11px] text-slate-500 font-mono">
                                    {coord.department || '—'}
                                    {coord.email ? ` • ${coord.email}` : ''}
                                  </p>
                                </td>
                                <td className="py-3.5 px-3 whitespace-nowrap">
                                  <span className="font-semibold text-slate-800">
                                    {reqItem.eventName || 'Campus Event'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-3 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-mono font-semibold text-slate-700 whitespace-nowrap">
                                    {reqItem.category}
                                  </span>
                                </td>
                                <td className="py-3.5 px-3 whitespace-nowrap font-mono text-[11px] text-slate-600">
                                  {dtStr}
                                </td>
                                <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900 text-sm whitespace-nowrap">
                                  ₹{Number(reqItem.requestedAmount || reqItem.amount || 0).toLocaleString()}
                                </td>
                                <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase whitespace-nowrap border ${
                                      isApproved
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : isRejected
                                          ? 'bg-red-50 text-red-700 border-red-200'
                                          : 'bg-amber-50 text-amber-700 border-amber-200'
                                    }`}
                                  >
                                    {isApproved ? 'Approved to Buy' : isRejected ? 'Rejected' : 'Pending'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={toggleReqExpand}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    <span>{isExpanded ? 'Hide' : 'View'}</span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  {isPending ? (
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleApprovePreApproval(reqKey)}
                                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs border border-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        Approve to Buy
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setRejectingExpense(reqItem);
                                          setRejectReasonInput('');
                                          setRejectReasonError('');
                                        }}
                                        className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs border border-red-200 transition-colors cursor-pointer whitespace-nowrap"
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  ) : isRejected ? (
                                    <button
                                      type="button"
                                      disabled={deletingExpenseId === reqKey}
                                      onClick={() => handleDeleteRejectedExpense(reqItem)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs border border-red-200 transition-colors cursor-pointer disabled:opacity-50"
                                      title="Permanently delete rejected request"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>{deletingExpenseId === reqKey ? 'Deleting...' : 'Delete'}</span>
                                    </button>
                                  ) : (
                                    <span className="text-[11px] text-slate-400 font-mono">
                                      Awaiting bill
                                    </span>
                                  )}
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr className="bg-slate-50/70">
                                  <td colSpan={8} className="px-4 py-3 text-xs space-y-1.5">
                                    <div>
                                      <span className="font-mono text-[10px] uppercase font-bold text-slate-500 mr-2">
                                        Request:
                                      </span>
                                      <span className="font-semibold text-slate-900">
                                        {reqItem.title || '—'}
                                      </span>
                                    </div>
                                    {reqItem.preApprovalNote && (
                                      <div>
                                        <span className="font-mono text-[10px] uppercase font-bold text-slate-500 mr-2">
                                          Note:
                                        </span>
                                        <span className="text-slate-700 italic">
                                          {reqItem.preApprovalNote}
                                        </span>
                                      </div>
                                    )}
                                    {isRejected && rejectReason && (
                                      <div className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] inline-block">
                                        <strong>Rejection Reason:</strong> {rejectReason}
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="grid grid-cols-1 gap-3 md:hidden">
                    {filteredPurchaseRequests.map((reqItem) => {
                      const reqKey = String(reqItem._id || reqItem.id);
                      const st = reqItem.preApprovalStatus || 'pending';
                      const isPending = st === 'pending';
                      const isApproved = st === 'approved';
                      const isRejected = st === 'rejected';
                      const coord = reqItem.coordinator || reqItem.coordinatorId || {};
                      const dtStr = reqItem.createdAt
                        ? new Date(reqItem.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—';
                      const isExpanded = Boolean(expandedExpenseIds[`req-${reqKey}`]);
                      const rejectReason = reqItem.preApprovalRejectionReason || reqItem.rejectionReason;
                      const toggleReqExpand = () =>
                        setExpandedExpenseIds((prev) => ({
                          ...prev,
                          [`req-${reqKey}`]: !prev[`req-${reqKey}`],
                        }));
                      return (
                        <div
                          key={reqKey}
                          className="p-3.5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-2.5"
                        >
                          {/* Top: Student + Event on left, Amount on right */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <h4 className="text-sm font-bold text-slate-900 truncate">
                                {coord.name || 'Coordinator'}
                              </h4>
                              <p className="text-[11px] text-slate-500 font-mono truncate">
                                {reqItem.eventName || 'Campus Event'} • {dtStr}
                              </p>
                            </div>
                            <p className="text-[15px] font-extrabold font-mono text-slate-900 flex-shrink-0">
                              ₹{Number(reqItem.requestedAmount || reqItem.amount || 0).toLocaleString()}
                            </p>
                          </div>

                          {/* Tags */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono font-semibold text-slate-700">
                              {reqItem.category}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                                isApproved
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : isRejected
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {isApproved ? 'Approved' : isRejected ? 'Rejected' : 'Pending'}
                            </span>
                          </div>

                          {/* Expandable Request / Reason Drawer */}
                          {isExpanded && (
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] space-y-1.5">
                              <p className="font-semibold text-slate-900 leading-snug">
                                {reqItem.title || '—'}
                              </p>
                              {coord.email && (
                                <p className="text-slate-500 font-mono truncate">{coord.email}</p>
                              )}
                              {reqItem.preApprovalNote && (
                                <p className="text-slate-600 italic pt-1 border-t border-slate-200/60">
                                  Note: {reqItem.preApprovalNote}
                                </p>
                              )}
                              {isRejected && rejectReason && (
                                <div className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700">
                                  <strong>Rejection Reason:</strong> {rejectReason}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Compact Action Bar */}
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={toggleReqExpand}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors cursor-pointer"
                            >
                              <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <div className="flex items-center gap-1.5">
                              {isRejected && (
                                <button
                                  type="button"
                                  disabled={deletingExpenseId === reqKey}
                                  onClick={() => handleDeleteRejectedExpense(reqItem)}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs border border-red-200 transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{deletingExpenseId === reqKey ? 'Deleting...' : 'Delete'}</span>
                                </button>
                              )}
                              {isPending && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApprovePreApproval(reqKey)}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs border border-emerald-200 transition-colors cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingExpense(reqItem);
                                      setRejectReasonInput('');
                                      setRejectReasonError('');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs border border-red-200 transition-colors cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ================= TAB 5: FEST BUDGET & EXPENSE LEDGER (PRD Module 4) ================= */}
          {activeTab === 'expenses' && (
            <div className="space-y-6 animate-view-fade">
              {/* Header Row */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                      Budget & Expense Ledger
                    </h1>
                    {events && events.length > 0 ? (
                      <div className="relative flex items-center">
                        <label className="text-[11px] font-bold text-slate-500 mr-2 uppercase tracking-wider">
                          Select Event:
                        </label>
                        <select
                          value={selectedBudgetEventId}
                          onChange={(e) => setSelectedBudgetEventId(e.target.value)}
                          className="text-xs bg-white hover:bg-slate-50 border-2 border-orange-200 text-slate-900 font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-[#FF6B00] cursor-pointer shadow-xs max-w-[260px] truncate"
                          title="Select Event to View & Configure Budget"
                        >
                          <option value="">All Events (Overview)</option>
                          {events.map((ev) => (
                            <option key={ev._id || ev.id} value={ev._id || ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg font-medium">
                        No live events published yet
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleExportExpensesCsv}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Export expense claims to CSV"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-600" />
                    <span>Download Ledger (CSV)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoordinatorsModalEvent(selectedBudgetEvent || events[0] || null)}
                    className="px-3.5 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF6B00] text-xs font-semibold border border-orange-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    title="Appoint Student Coordinators"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Appoint Coordinators</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfigureBudgetModalOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                    title="Set total fest budget and category limits"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Configure Budget & Caps</span>
                  </button>
                </div>
              </div>

              {/* 90% / 100% High-Priority Utilization Alarm Banner */}
              {isBudgetAlarmTriggered && (
                <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border-2 border-amber-500/60 text-amber-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                      <AlertTriangle className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-amber-900 tracking-tight">
                          Budget Utilization Alert
                        </h4>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-200 text-amber-900 font-bold border border-amber-300">
                          {overallUtilization}% Burn Rate
                        </span>
                      </div>
                      <p className="text-xs text-amber-800 mt-1">
                        Total spending has reached {overallUtilization}% (₹{totalSpent.toLocaleString()} of ₹{totalAllocated.toLocaleString()}). Approvals for categories reaching 100% cap will lock automatically.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpenseStatusFilter('pending')}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer whitespace-nowrap shadow-xs self-start sm:self-auto"
                  >
                    Review Pending Claims ({pendingClaimsCount})
                  </button>
                </div>
              )}

              {/* 4-KPI Metric Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="p-3.5 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-xs font-mono uppercase text-slate-500 font-semibold truncate">Total Fest Budget</span>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                      <IndianRupee className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                    </div>
                  </div>
                  <p className="text-lg sm:text-2xl font-extrabold text-slate-900 mt-1.5 sm:mt-2 font-mono">
                    ₹{totalAllocated.toLocaleString()}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 sm:mt-1 truncate">Council Authorized Cap</p>
                </div>

                <div className="p-3.5 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-xs font-mono uppercase text-slate-500 font-semibold truncate">Approved Spending</span>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0">
                      <TrendingUp className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1.5 sm:gap-2 mt-1.5 sm:mt-2">
                    <p className="text-lg sm:text-2xl font-extrabold text-slate-900 font-mono">
                      ₹{totalSpent.toLocaleString()}
                    </p>
                    <span className="text-[11px] sm:text-xs font-bold font-mono text-amber-600">
                      ({overallUtilization}%)
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 sm:mt-1 truncate">Disbursed & Approved</p>
                </div>

                <div className="p-3.5 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-xs font-mono uppercase text-slate-500 font-semibold truncate">Remaining Buffer</span>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center flex-shrink-0">
                      <ShieldCheck className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                    </div>
                  </div>
                  <p className="text-lg sm:text-2xl font-extrabold text-slate-900 mt-1.5 sm:mt-2 font-mono">
                    ₹{remainingBudget.toLocaleString()}
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 sm:mt-1 truncate">Treasury Reserve</p>
                </div>

                <div className="p-3.5 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-xs font-mono uppercase text-slate-500 font-semibold truncate">Pending Review</span>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
                      <Clock className="w-3 sm:w-3.5 h-3 sm:h-3.5" />
                    </div>
                  </div>
                  <p className="text-lg sm:text-2xl font-extrabold text-slate-900 mt-1.5 sm:mt-2 font-mono">
                    {pendingClaimsCount} <span className="text-[11px] sm:text-xs font-sans font-medium text-slate-500">claims</span>
                  </p>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 sm:mt-1 truncate">Awaiting Convener</p>
                </div>
              </div>

              {/* Categorical Budget Allocation Gauges */}
              <div className="p-4 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Category Allocations & Burn Rate
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 self-start sm:self-auto">
                    {categoryGauges.length} Categories
                  </span>
                </div>

                {categoryGauges.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 pt-1">
                    {categoryGauges.map((cat) => {
                      const isHigh = cat.utilization >= 90;
                      return (
                        <div
                          key={cat.name}
                          className={`p-3.5 sm:p-4 rounded-xl border transition-all ${isHigh
                            ? 'bg-amber-50/50 border-amber-300'
                            : 'bg-slate-50/80 border-slate-200'
                            }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-bold text-slate-900">{cat.name}</span>
                            <span
                              className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${isHigh
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-emerald-100 text-emerald-800'
                                }`}
                            >
                              {cat.utilization}% {isHigh && '• 90% CAP'}
                            </span>
                          </div>

                          {/* Progress Bar */}
                          <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden my-2">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${isHigh
                                ? 'bg-gradient-to-r from-amber-500 to-[#FF6B00]'
                                : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                                }`}
                              style={{ width: `${Math.min(100, cat.utilization)}%` }}
                            ></div>
                          </div>

                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-1">
                            <span>Spent: ₹{cat.spent.toLocaleString()}</span>
                            <span>Cap: ₹{cat.allocated.toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 space-y-2">
                    <p className="text-xs font-semibold text-slate-700">No category spending caps allocated for this event yet</p>
                    <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                      Click "Configure Budget & Caps" to define departmental spending limits for food, printing, equipment, prizes, and logistics.
                    </p>
                    <button
                      type="button"
                      onClick={() => setConfigureBudgetModalOpen(true)}
                      className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-2xs cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Configure Budget Caps</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Claims Ledger & Approvals Desk */}
              <div className="p-4 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Expense Claims &amp; Reimbursements
                    </h3>
                    {pendingPreApprovalCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('requests')}
                        className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#FF6B00] hover:underline cursor-pointer"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>
                          {pendingPreApprovalCount} buy {pendingPreApprovalCount === 1 ? 'request' : 'requests'} awaiting approval — open Purchase Requests
                        </span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Filter Pills with Horizontal Scroll on Mobile */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap">
                    {[
                      { id: 'all', label: 'All Claims' },
                      { id: 'pending', label: `Pending (${pendingClaimsCount})` },
                      { id: 'approved', label: 'Approved' },
                      { id: 'reimbursed', label: 'Reimbursed' },
                      { id: 'rejected', label: 'Rejected' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setExpenseStatusFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${expenseStatusFilter === f.id
                          ? 'bg-[#FF6B00] text-white shadow-2xs'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Claims Table / List */}
                {filteredExpenseClaims.length === 0 ? (
                  <div className="p-12 text-center rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                    <Receipt className="w-10 h-10 text-slate-300 mx-auto" />
                    <h4 className="text-sm font-bold text-slate-800">No expense claims found</h4>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      No claims match your current filter.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Desktop View: Clean Structured Table */}
                    <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl bg-white">
                      <table className="w-full min-w-[920px] text-left text-xs">
                        <thead className="bg-slate-50/80 border-b border-slate-200 font-mono uppercase text-slate-500 text-[10px]">
                          <tr>
                            <th className="py-3 px-4 whitespace-nowrap min-w-[230px]">Claim &amp; Details</th>
                            <th className="py-3 px-3 whitespace-nowrap">Category</th>
                            <th className="py-3 px-3 whitespace-nowrap">Claimed By</th>
                            <th className="py-3 px-3 whitespace-nowrap">Receiving UPI</th>
                            <th className="py-3 px-3 text-right whitespace-nowrap">Amount</th>
                            <th className="py-3 px-3 text-center whitespace-nowrap">Bill Score</th>
                            <th className="py-3 px-3 text-center whitespace-nowrap">Status</th>
                            <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredExpenseClaims.map((claim) => {
                            const isPreStage = claim.requestStage === 'pre_approval';
                            const isPrePending = isPreStage && claim.preApprovalStatus === 'pending';
                            const isPreApproved = isPreStage && claim.preApprovalStatus === 'approved';
                            const isPreRejected = isPreStage && claim.preApprovalStatus === 'rejected';
                            const isReimbursed = !isPreStage && (claim.paymentStatus === 'paid' || claim.approvalStatus === 'reimbursed' || claim.status === 'Reimbursed');
                            const isPending = !isPreStage && (claim.approvalStatus === 'pending' || claim.status === 'Pending');
                            const isApproved = !isPreStage && !isReimbursed && (claim.approvalStatus === 'approved' || claim.status === 'Approved');
                            const isRejected = isPreRejected || claim.approvalStatus === 'rejected' || claim.status === 'Rejected';
                            const rejectReason = isPreRejected
                              ? (claim.preApprovalRejectionReason || claim.rejectionReason)
                              : claim.rejectionReason;
                            const statusText = isPrePending
                              ? 'Buy Approval Pending'
                              : isPreApproved
                                ? 'Approved to Buy'
                                : isPreRejected
                                  ? 'Purchase Rejected'
                                  : isReimbursed
                                    ? 'Reimbursed'
                                    : isRejected
                                      ? 'Bill Rejected'
                                      : (claim.approvalStatus || claim.status || 'Pending');

                            return (
                              <tr key={claim._id || claim.id} className="hover:bg-slate-50/60 transition-colors">
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="font-bold text-slate-900 leading-tight">{claim.title}</p>
                                    {isPreStage && (
                                      <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-orange-50 text-[#FF6B00] border border-orange-200">
                                        BUY REQUEST
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                                    {claim.eventName || 'Fest Event'} • {new Date(claim.createdAt || Date.now()).toLocaleDateString()}
                                  </p>
                                  {isPreStage && claim.preApprovalNote && (
                                    <p className="text-[10.5px] text-slate-600 italic mt-0.5">
                                      Note: {claim.preApprovalNote}
                                    </p>
                                  )}
                                  {isRejected && rejectReason && (
                                    <p className="text-[10.5px] text-red-600 font-medium mt-1">
                                      Reason: {rejectReason}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px]">
                                    {claim.category}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4">
                                  <p className="font-semibold text-slate-900">
                                    {claim.coordinator?.name || claim.coordinatorId?.name || 'Coordinator'}
                                  </p>
                                  <p className="text-[11px] text-slate-500 font-mono">
                                    {claim.coordinator?.department || claim.coordinatorId?.department || 'AIML'}
                                  </p>
                                </td>
                                <td className="py-3.5 px-4 font-mono text-[#FF6B00] font-semibold text-[11px]">
                                  {claim.coordinatorUpiId || '—'}
                                  {claim.coordinatorBankDetails?.accountNumberLast4 && (
                                    <p className="text-[10px] text-slate-600 mt-0.5">
                                      A/C ••••{claim.coordinatorBankDetails.accountNumberLast4} ({claim.coordinatorBankDetails.ifscCode})
                                    </p>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 text-sm">
                                  ₹{(claim.approvedAmount || claim.requestedAmount || claim.amount || 0).toLocaleString()}
                                </td>
                                <td className="py-3.5 px-4 text-center">
                                  {(() => {
                                    if (isPreStage) {
                                      return (
                                        <span className="inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded-full bg-orange-50 text-[#FF6B00] border border-orange-200 uppercase">
                                          No Bill Yet
                                        </span>
                                      );
                                    }
                                    const ba = claim.billAnalysis;
                                    if (ba && typeof ba.correctnessScore === 'number') {
                                      const hasAmtMismatch = Boolean(ba.amountCheck && !ba.amountCheck.matches);
                                      const lvl = hasAmtMismatch ? 'MISMATCH' : (ba.confidenceLevel || 'SCORED');
                                      const shownScore = hasAmtMismatch
                                        ? Math.min(Math.round(ba.correctnessScore), 45)
                                        : Math.round(ba.correctnessScore);
                                      const cls =
                                        hasAmtMismatch || lvl === 'LOW' || lvl === 'UNREADABLE'
                                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                                          : lvl === 'HIGH'
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : lvl === 'MEDIUM'
                                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                                              : 'bg-slate-100 text-slate-600 border-slate-200';
                                      return (
                                        <div className="inline-flex flex-col items-center gap-0.5">
                                          <button
                                            type="button"
                                            onClick={() => setInspectingExpense(claim)}
                                            className={`inline-flex items-center gap-1 text-[10.5px] font-mono px-2 py-0.5 rounded-full font-bold border cursor-pointer ${cls}`}
                                            title={ba.summary || 'View full bill correctness breakdown'}
                                          >
                                            <span>{shownScore}%</span>
                                            <span>{lvl}</span>
                                          </button>
                                          {hasAmtMismatch && (
                                            <span className="text-[9.5px] font-mono font-semibold text-rose-700">
                                              Amt Mismatch
                                            </span>
                                          )}
                                          {ba.duplicateCheck?.potentialDuplicate && (
                                            <span className="text-[9.5px] font-mono font-semibold text-amber-700">
                                              Dup {Math.round(ba.duplicateCheck.matchPercentage || 0)}%
                                            </span>
                                          )}
                                        </div>
                                      );
                                    }
                                    const st = claim.aiProcessingStatus || 'pending';
                                    return (
                                      <span className={`inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded-full border uppercase ${
                                        st === 'failed'
                                          ? 'bg-rose-50 text-rose-700 border-rose-200 font-semibold'
                                          : 'bg-slate-100 text-slate-500 border-slate-200'
                                      }`}>
                                        {st === 'failed' ? 'Not Extractable' : st === 'processing' ? 'Scanning...' : 'OCR Pending'}
                                      </span>
                                    );
                                  })()}
                                </td>
                                <td className="py-3.5 px-3 text-center whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center gap-1 text-[10px] font-mono px-2.5 py-1 rounded-full font-semibold uppercase whitespace-nowrap ${isReimbursed || isPreApproved
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : isApproved
                                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                        : isRejected
                                          ? 'bg-red-50 text-red-700 border border-red-200'
                                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                                      }`}
                                  >
                                    {statusText}
                                  </span>
                                  {isReimbursed && claim.settlementTransactionId && (
                                    <p className="text-[9.5px] font-mono text-emerald-600 mt-0.5">
                                      UTR: {claim.settlementTransactionId}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {!isPreStage && claim.bill?.url && (
                                      <button
                                        type="button"
                                        onClick={() => setInspectingExpense(claim)}
                                        className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition-colors cursor-pointer shadow-2xs"
                                        title="Inspect Receipt & AI OCR Data"
                                      >
                                        <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                                      </button>
                                    )}

                                    {isPrePending && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handleApprovePreApproval(claim._id || claim.id)}
                                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs border border-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
                                          title="Allow coordinator to buy & upload bill"
                                        >
                                          Approve to Buy
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRejectingExpense(claim);
                                            setRejectReasonInput('');
                                            setRejectReasonError('');
                                          }}
                                          className="px-2 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs border border-red-200 transition-colors cursor-pointer"
                                          title="Reject Purchase Request"
                                        >
                                          Reject
                                        </button>
                                      </>
                                    )}

                                    {isRejected && (
                                      <button
                                        type="button"
                                        disabled={deletingExpenseId === String(claim._id || claim.id)}
                                        onClick={() => handleDeleteRejectedExpense(claim)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs border border-red-200 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                                        title="Permanently delete rejected claim"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>{deletingExpenseId === String(claim._id || claim.id) ? 'Deleting...' : 'Delete'}</span>
                                      </button>
                                    )}

                                    {isPending && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => handleApproveExpense(claim._id || claim.id, claim.requestedAmount || claim.amount)}
                                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs border border-blue-200 transition-colors cursor-pointer"
                                          title="Approve Claim"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setRejectingExpense(claim);
                                            setRejectReasonInput('');
                                            setRejectReasonError('');
                                          }}
                                          className="px-2 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-xs border border-red-200 transition-colors cursor-pointer"
                                          title="Reject Claim"
                                        >
                                          Reject
                                        </button>
                                      </>
                                    )}

                                    {isApproved && (
                                      <button
                                        type="button"
                                        onClick={() => setSettlingExpense(claim)}
                                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs border border-emerald-200 transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                                        title="Enter Bank Settlement UTR"
                                      >
                                        <CheckCircle2 className="w-3 h-3" />
                                        <span>Settle UTR</span>
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile View: Dedicated Structured Card List (Zero Mess, Crisp Readability) */}
                    <div className="block md:hidden space-y-3">
                      {filteredExpenseClaims.map((claim) => {
                        const isPreStage = claim.requestStage === 'pre_approval';
                        const isPrePending = isPreStage && claim.preApprovalStatus === 'pending';
                        const isPreApproved = isPreStage && claim.preApprovalStatus === 'approved';
                        const isPreRejected = isPreStage && claim.preApprovalStatus === 'rejected';
                        const isReimbursed = !isPreStage && (claim.paymentStatus === 'paid' || claim.approvalStatus === 'reimbursed' || claim.status === 'Reimbursed');
                        const isPending = !isPreStage && (claim.approvalStatus === 'pending' || claim.status === 'Pending');
                        const isApproved = !isPreStage && !isReimbursed && (claim.approvalStatus === 'approved' || claim.status === 'Approved');
                        const isRejected = isPreRejected || claim.approvalStatus === 'rejected' || claim.status === 'Rejected';
                        const rejectReason = isPreRejected
                          ? (claim.preApprovalRejectionReason || claim.rejectionReason)
                          : claim.rejectionReason;
                        const statusText = isPrePending
                          ? 'Buy Approval Pending'
                          : isPreApproved
                            ? 'Approved to Buy'
                            : isPreRejected
                              ? 'Purchase Rejected'
                              : isReimbursed
                                ? 'Reimbursed'
                                : isRejected
                                  ? 'Bill Rejected'
                                  : (claim.approvalStatus || claim.status || 'Pending');

                        return (
                          <div
                            key={claim._id || claim.id}
                            className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3"
                          >
                            {/* Card Top: Title, Category & Amount */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono font-semibold text-slate-700">
                                    {claim.category}
                                  </span>
                                  {isPreStage && (
                                    <span className="px-2 py-0.5 rounded bg-orange-50 border border-orange-200 text-[9.5px] font-mono font-bold text-[#FF6B00]">
                                      BUY REQUEST
                                    </span>
                                  )}
                                  <span
                                    className={`inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold uppercase ${isReimbursed || isPreApproved
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : isApproved
                                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                        : isRejected
                                          ? 'bg-red-50 text-red-700 border border-red-200'
                                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                                      }`}
                                  >
                                    {statusText}
                                  </span>
                                  {!isPreStage && (claim.billAnalysis && typeof claim.billAnalysis.correctnessScore === 'number' ? (
                                    <span
                                      className={`inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border ${
                                        claim.billAnalysis.confidenceLevel === 'HIGH'
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : claim.billAnalysis.confidenceLevel === 'MEDIUM'
                                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                                            : 'bg-rose-50 text-rose-700 border-rose-200'
                                      }`}
                                    >
                                      {Math.round(claim.billAnalysis.correctnessScore)}% {claim.billAnalysis.confidenceLevel}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                                      {claim.aiProcessingStatus === 'failed' ? 'OCR Failed' : 'OCR Pending'}
                                    </span>
                                  ))}
                                </div>
                                <h4 className="text-sm font-bold text-slate-900 leading-snug">
                                  {claim.title}
                                </h4>
                                {isPreStage && claim.preApprovalNote && (
                                  <p className="text-[11px] text-slate-600 italic mt-0.5">Note: {claim.preApprovalNote}</p>
                                )}
                              </div>
                              <div className="text-right flex-shrink-0">
                                <p className="text-base font-extrabold text-slate-900 font-mono">
                                  ₹{(claim.approvedAmount || claim.requestedAmount || claim.amount || 0).toLocaleString()}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                  {new Date(claim.createdAt || Date.now()).toLocaleDateString()}
                                </p>
                              </div>
                            </div>

                            {isRejected && rejectReason && (
                              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-[11px] text-red-700">
                                <strong>Rejection Reason:</strong> {rejectReason}
                              </div>
                            )}

                            {/* Card Middle: Coordinator & UPI info */}
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-slate-500">Coordinator:</span>
                                <span className="font-semibold text-slate-800">
                                  {claim.coordinator?.name || claim.coordinatorId?.name || 'Coordinator'} ({claim.coordinator?.department || claim.coordinatorId?.department || 'AIML'})
                                </span>
                              </div>
                              {(claim.coordinatorUpiId || claim.coordinatorBankDetails?.accountNumberLast4) && (() => {
                                const expKey = String(claim._id || claim.id || '');
                                const isOpen = Boolean(expandedExpenseIds[expKey]);
                                return (
                                  <div className="pt-1 border-t border-slate-200/60 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-[11px]">
                                      <span className="text-slate-500">Receiving Payout:</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedExpenseIds((prev) => ({
                                            ...prev,
                                            [expKey]: !prev[expKey],
                                          }))
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10.5px] font-bold bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 transition-colors cursor-pointer"
                                      >
                                        <Eye className="w-3 h-3" />
                                        <span>{isOpen ? 'Hide' : 'View'}</span>
                                      </button>
                                    </div>
                                    {isOpen && (
                                      <div className="p-2 rounded-lg bg-white border border-slate-200/80 text-[11px] font-mono space-y-1">
                                        {claim.coordinatorUpiId && (
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-slate-500">UPI ID:</span>
                                            <span className="text-[#FF6B00] font-semibold truncate">{claim.coordinatorUpiId}</span>
                                          </div>
                                        )}
                                        {claim.coordinatorBankDetails?.accountNumberLast4 && (
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-slate-500">Bank A/C:</span>
                                            <span className="text-slate-800 font-semibold">
                                              ••••{claim.coordinatorBankDetails.accountNumberLast4}
                                            </span>
                                          </div>
                                        )}
                                        {claim.coordinatorBankDetails?.ifscCode && (
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-slate-500">IFSC:</span>
                                            <span className="text-slate-800 font-semibold">
                                              {claim.coordinatorBankDetails.ifscCode}
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                              {isReimbursed && claim.settlementTransactionId && (
                                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60">
                                  <span className="text-emerald-600 font-medium">Bank UTR:</span>
                                  <span className="font-mono text-emerald-700 font-bold">
                                    {claim.settlementTransactionId}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Card Actions */}
                            <div className="flex items-center gap-2 pt-0.5">
                              {!isPreStage && claim.bill?.url && (
                                <button
                                  type="button"
                                  onClick={() => setInspectingExpense(claim)}
                                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                                  <span>View Receipt</span>
                                </button>
                              )}

                              {isPrePending && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApprovePreApproval(claim._id || claim.id)}
                                    className="flex-1 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs border border-emerald-200 transition-colors cursor-pointer"
                                  >
                                    Approve to Buy
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingExpense(claim);
                                      setRejectReasonInput('');
                                      setRejectReasonError('');
                                    }}
                                    className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs border border-red-200 transition-colors cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}

                              {isRejected && (
                                <button
                                  type="button"
                                  disabled={deletingExpenseId === String(claim._id || claim.id)}
                                  onClick={() => handleDeleteRejectedExpense(claim)}
                                  className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs border border-red-200 transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{deletingExpenseId === String(claim._id || claim.id) ? 'Deleting...' : 'Delete'}</span>
                                </button>
                              )}

                              {isPending && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveExpense(claim._id || claim.id, claim.requestedAmount || claim.amount)}
                                    className="py-2 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs border border-blue-200 transition-colors cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingExpense(claim);
                                      setRejectReasonInput('');
                                      setRejectReasonError('');
                                    }}
                                    className="py-2 px-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs border border-red-200 transition-colors cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}

                              {isApproved && (
                                <button
                                  type="button"
                                  onClick={() => setSettlingExpense(claim)}
                                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Settle UTR</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ================= TAB 5B: AI OPERATIONS AGENT CONSOLE (PRD UC-02 & FR-10) ================= */}
          {activeTab === 'agent' && (
            <div className="flex-1 min-h-0 h-full max-h-full w-full flex flex-col animate-view-fade overflow-hidden">
              <OperationsAgentConsole
                events={events}
                selectedEventId={agentSelectedEventId || events[0]?._id || events[0]?.id || ''}
                onSelectEventId={(id) => setAgentSelectedEventId(id)}
                userRole="organiser"
                userName={faculty.name}
                onOpenScanner={() => setFacultyScannerOpen(true)}
              />
            </div>
          )}

          {/* ================= TAB 6: FACULTY PROFILE (Matching Student Dashboard Profile Tab) ================= */}
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-view-fade">
              {/* Profile Card Header */}
              <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                  <div className="flex items-center gap-4">
                    {/* Faculty Profile Picture with Change Badge */}
                    <div className="relative">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-black text-white font-mono text-2xl font-bold flex items-center justify-center border-2 border-orange-200 shadow-sm relative group">
                        <img
                          src={faculty.avatar || '/default-avatar.png'}
                          alt={faculty.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/default-avatar.png';
                          }}
                        />
                        <label
                          htmlFor="faculty-avatar-upload"
                          className="absolute inset-0 bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        >
                          <Camera className="w-5 h-5 mb-0.5" />
                          <span className="text-[9px] font-bold uppercase tracking-wider">Change</span>
                        </label>
                        <input
                          id="faculty-avatar-upload"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAvatarUpload}
                        />
                      </div>

                      {/* Small Camera Badge Button */}
                      <label
                        htmlFor="faculty-avatar-upload"
                        className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FF6B00] hover:bg-[#EA5E00] text-white flex items-center justify-center shadow-md border-2 border-white cursor-pointer transition-transform hover:scale-110"
                        title="Upload profile photo"
                      >
                        <Camera className="w-3.5 h-3.5" />
                      </label>
                    </div>

                    <div className="space-y-1">
                      {/* Name (locked once set) */}
                      {!currentName?.trim() && isEditingName ? (
                        <form onSubmit={handleSaveName} className="flex items-center gap-2 flex-wrap">
                          <input
                            type="text"
                            value={nameInput}
                            onChange={(e) => setNameInput(e.target.value)}
                            placeholder="Enter full organiser name"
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
                          {!currentName?.trim() && (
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
                          <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-orange-50 text-[#FF6B00] border border-orange-200">
                            {faculty.employeeId}
                          </span>
                        </div>
                      )}

                      <p className="text-sm font-medium text-slate-600">
                        {faculty.department}
                      </p>

                      {updateFeedback && (
                        <p className="text-xs font-semibold text-emerald-600 animate-view-fade pt-0.5">
                          ✓ {updateFeedback}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Action Tools */}
                  <div className="flex items-center gap-2 self-start sm:self-auto pt-2 sm:pt-0">
                    {!currentName?.trim() && (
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

                {/* Key Stat Badges (Clean 3-column structured grid) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-8 pt-6 border-t border-slate-100">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Organized Events</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5 font-mono">{events.length} Active</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Registered Teams</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5 font-mono">
                      {teams.length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Organiser Email</p>
                    <p className="text-xs font-bold text-slate-800 font-mono mt-1.5 truncate">{faculty.email}</p>
                  </div>
                </div>
              </div>

              {/* Organiser Governance & Verification Summary */}
              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Organiser Verification &amp; Operations Summary
                    </h3>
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
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Pending Reviews</p>
                    <p className="text-lg font-bold text-amber-700 mt-0.5 font-mono">{pendingClaimsCount}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Total Claims</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5 font-mono">{expenseClaims.length}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">College Scope</p>
                    <p className="text-xs font-bold text-slate-800 mt-1.5 truncate">{faculty.collegename}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Access Status</p>
                    <p className="text-xs font-bold text-emerald-700 mt-1.5">✓ Active Organiser</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 7: SETTINGS ================= */}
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
                      Reset or change your password, review account details, and manage your session
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 flex-shrink-0">
                      <img
                        src={faculty.avatar || '/default-avatar.png'}
                        alt={faculty.name}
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
                    htmlFor="settings-faculty-avatar-upload"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Change Photo</span>
                  </label>
                  <input
                    id="settings-faculty-avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <ProfilePasswordCard
                  email={faculty.email}
                  onNotify={(msg) => {
                    setToastNotice(msg);
                    setTimeout(() => setToastNotice(''), 3500);
                  }}
                />
              </div>

              <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">Account &amp; Session</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Signed-in organiser account details on this device</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Email Address</p>
                    <p className="text-xs font-bold text-slate-800 font-mono mt-1 truncate">{faculty.email}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Institution</p>
                    <p className="text-xs font-bold text-slate-800 mt-1 truncate">{faculty.collegename}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <p className="text-[10px] font-mono uppercase text-slate-500 font-semibold">Role</p>
                    <p className="text-xs font-bold text-slate-800 mt-1 truncate">Event Organiser</p>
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

      {/* Floating Toast Notification */}
      {toastNotice && (() => {
        const isErrToast = /fail|error|invalid|required|unable|denied|cannot|missing/i.test(toastNotice);
        return (
          <div className="fixed bottom-5 inset-x-4 sm:inset-x-auto sm:right-6 z-50 flex justify-center pointer-events-none">
            <div className={`pointer-events-auto max-w-full sm:max-w-md p-3.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-2xl flex items-center gap-2.5 animate-view-fade border ${isErrToast ? 'border-red-500/70' : 'border-slate-700'}`}>
              {isErrToast ? (
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              )}
              <span className="leading-snug break-words">{toastNotice}</span>
            </div>
          </div>
        );
      })()}

      {/* ========================================================
          4. TEAM INSPECTION DRAWER / MODAL
         ======================================================== */}
      {inspectingTeam && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/60 backdrop-blur-xs animate-view-fade"
          onClick={() => {
            setInspectingTeam(null);
            setRevealedWinnerBank(null);
          }}
        >
          <div
            className="w-full max-w-2xl sm:my-auto rounded-t-3xl rounded-b-none sm:rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{inspectingTeam.name || inspectingTeam.teamName}</h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                      {inspectingTeam.checkedIn ? 'Checked In' : inspectingTeam.status || 'Verified'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono">
                    {inspectingTeam.registrationNumber || 'REG-ID'} • {inspectingTeam.event}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setInspectingTeam(null);
                  setRevealedWinnerBank(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scroll Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 no-scrollbar">
              {/* Pitch Deck / Concept Presentation Status */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <FileText className="w-4 h-4 text-[#FF6B00]" />
                    <span>Project Submission & Concept Paper</span>
                  </div>
                  {getSafeHttpUrl(inspectingTeam.submissionDocument?.url || inspectingTeam.submissionDriveUrl || inspectingTeam.submissionUrl) ? (
                    <a
                      href={getSafeHttpUrl(inspectingTeam.submissionDocument?.url || inspectingTeam.submissionDriveUrl || inspectingTeam.submissionUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#FF6B00] hover:underline flex items-center gap-1"
                    >
                      <span>Open Deck URL</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-400">No safe URL submitted</span>
                  )}
                </div>
                  {inspectingTeam.domainTrack && (
                    <p className="text-xs text-slate-700 font-semibold">
                      Track / Domain: <span className="text-[#FF6B00]">{inspectingTeam.domainTrack}</span>
                    </p>
                  )}
                  {inspectingTeam.projectConcept && (
                    <p className="text-xs text-slate-600 break-words whitespace-pre-line">
                      <strong>Concept:</strong> {inspectingTeam.projectConcept}
                    </p>
                  )}
                  {!inspectingTeam.domainTrack && !inspectingTeam.projectConcept && (
                    <p className="text-xs text-slate-600">
                      {inspectingTeam.submissionNote || 'Google Drive PPT submission & registration review.'}
                    </p>
                  )}
                </div>

                <TeamPaymentVerificationControls
                  team={inspectingTeam}
                  onTeamUpdated={(updated) => {
                    const updId = String(updated._id || updated.id || '');
                    setTeams((prev) =>
                      prev.map((t) => (String(t._id || t.id) === updId ? { ...t, ...updated } : t))
                    );
                    setInspectingTeam((prev) => (prev ? { ...prev, ...updated } : prev));
                  }}
                  onNotify={(msg) => {
                    setToastNotice(msg);
                    setTimeout(() => setToastNotice(''), 4000);
                  }}
                />

              {/* Winner Prize Payout Bank Details (if collected for prize event) */}
              {(inspectingTeam.winnerBankDetails?.accountNumberLast4 || inspectingTeam.winnerBankDetails?.ifscCode) && (
                <div className="p-4 rounded-2xl bg-orange-50/50 border border-orange-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      Prize Payout Bank Details (Team Lead)
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (revealedWinnerBank) {
                          setRevealedWinnerBank(null);
                          return;
                        }
                        setLoadingWinnerBank(true);
                        try {
                          const res = await fetchTeamWinnerBankApi(inspectingTeam._id || inspectingTeam.id);
                          setRevealedWinnerBank(res?.data || null);
                        } catch (err) {
                          setToastNotice(err.message || 'Unable to decrypt winner bank details.');
                          setTimeout(() => setToastNotice(''), 3500);
                        } finally {
                          setLoadingWinnerBank(false);
                        }
                      }}
                      className="text-[11px] font-bold text-[#FF6B00] hover:underline cursor-pointer"
                    >
                      {loadingWinnerBank ? 'Decrypting...' : revealedWinnerBank ? 'Mask Account No.' : 'Reveal Account No.'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono text-slate-800 bg-white p-3 rounded-xl border border-orange-100">
                    <div>Holder: <span className="font-bold">{inspectingTeam.winnerBankDetails.accountHolderName}</span></div>
                    <div>
                      A/C No:{' '}
                      <span className="font-bold">
                        {revealedWinnerBank?.accountNumber || `•••• •••• ${inspectingTeam.winnerBankDetails.accountNumberLast4 || '****'}`}
                      </span>
                    </div>
                    <div>IFSC: <span className="font-bold text-[#FF6B00]">{inspectingTeam.winnerBankDetails.ifscCode}</span></div>
                    {inspectingTeam.winnerBankDetails.bankName && (
                      <div>Bank: <span className="font-semibold">{inspectingTeam.winnerBankDetails.bankName}</span></div>
                    )}
                  </div>
                </div>
              )}

              {/* Teammates Roster Table */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-slate-500">
                  Verified Teammates ({inspectingTeam.members?.length || 0})
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl bg-white overflow-hidden">
                  {inspectingTeam.members?.map((m, mIdx) => (
                    <div key={mIdx} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">{m.name}</span>
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-orange-100 text-[#FF6B00] font-semibold">
                            {m.role || 'Teammate'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {m.usn || m.collegeId} • {m.department || 'AIML'}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap">
                        {m.email && (
                          <a href={`mailto:${m.email}`} className="flex items-center gap-1 hover:text-[#FF6B00]">
                            <Mail className="w-3 h-3" />
                            <span>{m.email}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => {
                  // Toggle check-in state
                  setTeams((prev) =>
                    prev.map((t) =>
                      t.id === inspectingTeam.id ? { ...t, checkedIn: !t.checkedIn } : t
                    )
                  );
                  setInspectingTeam((prev) => ({ ...prev, checkedIn: !prev.checkedIn }));
                  setToastNotice(`Updated check-in status for ${inspectingTeam.name}.`);
                  setTimeout(() => setToastNotice(''), 3000);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${inspectingTeam.checkedIn
                  ? 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                  }`}
              >
                {inspectingTeam.checkedIn ? 'Mark Pending' : 'Mark Gate Checked-In ✓'}
              </button>

              <button
                type="button"
                onClick={() => setInspectingTeam(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          5. DELETE EVENT CONFIRMATION MODAL
         ======================================================== */}
      {eventToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-view-fade"
          onClick={() => setEventToDelete(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-3xl rounded-b-none sm:rounded-2xl border border-slate-200 p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl space-y-4 max-h-[92dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-slate-900">Export Backup &amp; Delete Event?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Deleting <strong className="text-slate-800 font-semibold">{eventToDelete.title}</strong> removes the event and all its team details &amp; hall passes from dashboards. It stays in <strong className="text-slate-700">Admin Trash for 3 days</strong> so an admin can recover it if deleted by mistake.
              </p>
            </div>

            <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3 flex items-center justify-between gap-3">
              <div className="text-left min-w-0">
                <p className="text-xs font-bold text-slate-800">Event Data Backup</p>
                <p className="text-[11px] text-slate-500">
                  {exportedBeforeDelete ? 'Backup downloaded and ready.' : 'Download student details, teams & expenses as Excel or PDF first.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleExportEventBackup(eventToDelete, true)}
                className="px-3 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold flex items-center gap-1.5 flex-shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportedBeforeDelete ? 'Exported ✓' : 'Export Data'}</span>
              </button>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left cursor-pointer">
              <input
                type="checkbox"
                checked={deleteConfirmChecked}
                onChange={(e) => setDeleteConfirmChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-red-600 rounded cursor-pointer"
              />
              <span className="text-xs text-slate-700 leading-snug">
                Confirm deletion: move <strong>{eventToDelete.title}</strong> and its registered team details to Trash (auto-deletes permanently after 3 days).
              </span>
            </label>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEventToDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingEvent || !deleteConfirmChecked}
                onClick={handleConfirmDeleteEvent}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {deletingEvent ? 'Deleting...' : 'Confirm Delete Event'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          5B. EXPORT FORMAT PICKER MODAL (EXCEL / PDF / CSV)
         ======================================================== */}
      <ExportEventModal
        isOpen={Boolean(exportModalState?.event)}
        event={exportModalState?.event}
        onClose={() => setExportModalState(null)}
        onExported={({ formatLabel, evTitle, stats }) => {
          if (exportModalState?.markForDelete) setExportedBeforeDelete(true);
          setToastNotice(
            `Exported ${formatLabel} for "${evTitle}" (${stats.studentCount} students across ${stats.teamCount} teams).`
          );
          setTimeout(() => setToastNotice(''), 3500);
        }}
        onError={(msg) => {
          setToastNotice(msg);
          setTimeout(() => setToastNotice(''), 3500);
        }}
      />

      {/* ========================================================
          6. EVENT DETAILS PREVIEW MODAL (Reusing EventDetailsModal)
         ======================================================== */}
      {previewEvent && (
        <EventDetailsModal
          isOpen={Boolean(previewEvent)}
          onClose={() => setPreviewEvent(null)}
          event={previewEvent}
          student={{ name: faculty.name, usn: faculty.employeeId, department: faculty.department, role: 'organiser' }}
          isFacultyView
          actionLabel="Edit Event"
          onRegister={() => {
            setPreviewEvent(null);
            handleEditEvent(previewEvent);
          }}
          onAskAi={() => {
            setToastNotice('AI Assistant preview available in student portal.');
            setTimeout(() => setToastNotice(''), 3000);
          }}
          onShare={(ev) => handleShareEvent(null, ev)}
        />
      )}

      {/* ========================================================
          7. EVENT & FORM BUILDER STUDIO MODAL
         ======================================================== */}
      {formBuilderOpen && (
        <EventFormBuilderModal
          key={editingEvent?._id || editingEvent?.id || 'create-event'}
          isOpen={formBuilderOpen}
          onClose={() => {
            setFormBuilderOpen(false);
            setEditingEvent(null);
          }}
          onSaveEvent={handleSaveInternal}
          facultyUser={faculty}
          initialEvent={editingEvent}
          isDark={isDark}
        />
      )}

      {/* ========================================================
          8. INSPECT INVOICE VOUCHER MODAL (PRD FR-09)
         ======================================================== */}
      {inspectingExpense && (
        <InspectReceiptModal
          isOpen={Boolean(inspectingExpense)}
          onClose={() => setInspectingExpense(null)}
          expense={inspectingExpense}
          onApprove={handleApproveExpense}
          onReject={handleRejectExpense}
          onOpenSettle={(exp) => setSettlingExpense(exp)}
        />
      )}

      {/* ========================================================
          9. SETTLE REIMBURSEMENT UTR MODAL (PRD FR-09)
         ======================================================== */}
      {settlingExpense && (
        <SettleExpenseModal
          isOpen={Boolean(settlingExpense)}
          onClose={() => setSettlingExpense(null)}
          expense={settlingExpense}
          onSettleSuccess={handleSettleExpenseSuccess}
        />
      )}

      {rejectingExpense && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-xs animate-view-fade"
          onClick={() => setRejectingExpense(null)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl rounded-b-none sm:rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {rejectingExpense.requestStage === 'pre_approval'
                    ? 'Reject Purchase Request'
                    : 'Reject Expense Claim'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[300px]">
                  {rejectingExpense.title} • ₹{Number(rejectingExpense.requestedAmount || rejectingExpense.amount || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectingExpense(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = rejectReasonInput.trim();
                if (trimmed.length < 3) {
                  setRejectReasonError('Please enter a clear rejection reason (at least 3 characters).');
                  return;
                }
                const targetId = rejectingExpense._id || rejectingExpense.id;
                const isPreReq = rejectingExpense.requestStage === 'pre_approval';
                setRejectingExpense(null);
                setRejectReasonInput('');
                setRejectReasonError('');
                handleRejectExpense(targetId, trimmed, isPreReq);
              }}
              className="p-5 space-y-3"
            >
              <label className="block text-xs font-semibold text-slate-700">
                Rejection reason (visible to coordinator)
              </label>
              <textarea
                rows={3}
                value={rejectReasonInput}
                onChange={(e) => {
                  setRejectReasonInput(e.target.value);
                  if (rejectReasonError) setRejectReasonError('');
                }}
                placeholder="e.g., Receipt is unreadable, missing invoice ID, or exceeds approved budget..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-red-400"
                autoFocus
              />
              {rejectReasonError && (
                <p className="text-xs font-medium text-red-600">{rejectReasonError}</p>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectingExpense(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white cursor-pointer"
                >
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          10. CONFIGURE BUDGET & CATEGORICAL CAPS MODAL (PRD ST-01, FR-08)
         ======================================================== */}
      {configureBudgetModalOpen && (
        <ConfigureBudgetModal
          isOpen={configureBudgetModalOpen}
          onClose={() => setConfigureBudgetModalOpen(false)}
          events={events}
          selectedEventId={selectedBudgetEventId || events[0]?._id || events[0]?.id || ''}
          onSelectEventId={(newId) => setSelectedBudgetEventId(newId)}
          event={selectedBudgetEvent || events[0]}
          totalFestBudget={totalAllocated}
          currentAllocations={categoryGauges}
          onSaveBudget={(targetEvId, updated) => {
            if (targetEvId) {
              const nextBudget = {
                totalAllocated: updated.totalAllocated,
                totalSpent: updated.totalSpent,
                categories: updated.categories,
              };
              setLiveBudgetByEventId((prev) => ({
                ...prev,
                [String(targetEvId)]: nextBudget,
              }));
              setEvents((prev) => {
                const updatedList = prev.map((ev) =>
                  (ev._id || ev.id) === targetEvId
                    ? { ...ev, budget: nextBudget }
                    : ev
                );
                if (typeof onUpdateEvents === 'function') {
                  queueMicrotask(() => onUpdateEvents(updatedList));
                }
                return updatedList;
              });
              if (!selectedBudgetEventId) {
                setSelectedBudgetEventId(targetEvId);
              }
            }
            fetchFacultyEvents();
            setToastNotice('Event budget and categorical caps updated successfully.');
            setTimeout(() => setToastNotice(''), 3000);
          }}
        />
      )}

      {/* ========================================================
          11. ASSIGN / MANAGE EVENT COORDINATORS MODAL
         ======================================================== */}
      <AssignCoordinatorModal
        isOpen={Boolean(coordinatorsModalEvent)}
        onClose={() => setCoordinatorsModalEvent(null)}
        event={coordinatorsModalEvent}
        onCoordinatorsChanged={(evId, updated) => {
          setToastNotice(`Updated coordinators for event.`);
          setTimeout(() => setToastNotice(''), 3000);
          fetchFacultyEvents();
        }}
      />

      {/* ========================================================
          11B. ASSIGN / MANAGE EVENT MENTORS (MONITORS) MODAL
         ======================================================== */}
      {mentorsModalEvent && (
        <AssignMentorModal
          isOpen={Boolean(mentorsModalEvent)}
          onClose={() => setMentorsModalEvent(null)}
          event={mentorsModalEvent}
          onMentorsChanged={(evId, updatedMentors) => {
            setEvents((prev) =>
              prev.map((ev) =>
                String(ev._id || ev.id) === String(evId)
                  ? { ...ev, mentors: updatedMentors }
                  : ev
              )
            );
            setToastNotice('Updated event mentors roster.');
            setTimeout(() => setToastNotice(''), 3000);
            fetchFacultyEvents();
          }}
        />
      )}

      {/* ========================================================
          12. EVENT VECTOR RAG KNOWLEDGE BASE & NOTICES MODAL (PRD FR-03, 3.2)
         ======================================================== */}
      {knowledgeBaseModalEvent && (
        <EventKnowledgeBaseModal
          isOpen={Boolean(knowledgeBaseModalEvent)}
          onClose={() => setKnowledgeBaseModalEvent(null)}
          event={knowledgeBaseModalEvent}
          onEventUpdated={fetchFacultyEvents}
        />
      )}

      {/* ========================================================
          13. EVENT-DAY GATE SCANNER & PASS CHECK-IN MODAL (PRD ST-01, UC-01)
         ======================================================== */}
      <QrCheckInModal
        isOpen={facultyScannerOpen}
        onClose={() => setFacultyScannerOpen(false)}
        events={events}
        eventId={events[0]?._id || events[0]?.id || ''}
        eventTitle={events[0]?.title || 'Campus Event Operations'}
        foodSlots={events[0]?.foodSlots || []}
        isMealDistributionEnabled={events[0]?.isMealDistributionEnabled ?? true}
        onCheckInSuccess={(res) => {
          setToastNotice(
            res?.purpose === 'meal'
              ? `Meal verified (${res.slotName}): ${res.teamName}`
              : `Pass verified: ${res.teamName} checked in.`
          );
          setTimeout(() => setToastNotice(''), 3000);
        }}
      />

      <FacultyWalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        walletData={walletData}
        onWalletUpdated={async () => {
          await refreshWalletData();
          await fetchFacultyEvents();
        }}
        onNotify={(msg) => {
          setToastNotice(msg);
          setTimeout(() => setToastNotice(''), 4000);
        }}
      />
      <IdCardPreviewModal
        card={previewIdCard}
        onClose={() => setPreviewIdCard(null)}
      />
      <ConfirmDeleteModal
        isOpen={Boolean(expensePendingDelete)}
        title="Delete Rejected Record?"
        itemLabel={expensePendingDelete?.title || ''}
        loading={Boolean(deletingExpenseId)}
        onCancel={() => !deletingExpenseId && setExpensePendingDelete(null)}
        onConfirm={confirmDeleteRejectedExpense}
      />
    </div>
  );
}
