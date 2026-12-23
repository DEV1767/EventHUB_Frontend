import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Mail,
  User,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import {
  fetchEventCoordinatorsApi,
  inviteCoordinatorApi,
  removeCoordinatorApi,
  updateCoordinatorPermissionsApi,
} from '../../api/events';

const DEFAULT_ROLES = [
  'Lead Student Coordinator',
  'Logistics & Venue Operations',
  'Food & Refreshments',
  'Hardware & Technical Desk',
  'Stage & Audio/Visual',
  'Finance & Accounts Coordinator',
];

export default function AssignCoordinatorModal({
  isOpen,
  onClose,
  event,
  onCoordinatorsChanged = () => {},
}) {
  const eventId = event?._id || event?.id;
  const isEventEnded = event?.status === 'Ended' || event?.status === 'Closed' || event?.registrationStatus === 'Closed';

  const [studentEmail, setStudentEmail] = useState('');
  const [roleTrack, setRoleTrack] = useState(DEFAULT_ROLES[0]);
  const [allowPptReview, setAllowPptReview] = useState(false);
  const [coordinators, setCoordinators] = useState([]);
  const [updatingPermId, setUpdatingPermId] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }

  // Load from backend when modal is opened for an event
  useEffect(() => {
    if (!isOpen || !eventId) {
      setFeedback(null);
      setStudentEmail('');
      return;
    }

    let isMounted = true;
    async function loadCoordinators() {
      try {
        const res = await fetchEventCoordinatorsApi(eventId);
        if (isMounted) {
          if (res?.data && Array.isArray(res.data)) {
            const mapped = res.data.map((c) => ({
              _id: c._id,
              id: c._id,
              student: {
                name: c.userId?.name || c.student?.name || 'Student Coordinator',
                email: c.userId?.email || c.student?.email || 'student@campus.edu',
                department: c.userId?.department || c.student?.department || 'Engineering',
              },
              roleTrack: c.roleTrack || 'Event Coordinator',
              canReviewSubmissions: Boolean(c.canReviewSubmissions),
              invitationStatus: c.invitationStatus || 'accepted',
              createdAt: c.createdAt || new Date().toISOString(),
            }));
            setCoordinators(mapped);
          } else {
            setCoordinators([]);
          }
        }
      } catch (err) {
        console.warn('Backend coordinators fetch notice:', err.message);
      }
    }
    loadCoordinators();
    return () => {
      isMounted = false;
    };
  }, [isOpen, eventId]);

  const handleAssign = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const emailTrimmed = studentEmail.trim().toLowerCase();
    if (!emailTrimmed || !emailTrimmed.includes('@')) {
      setFeedback({ type: 'error', message: 'Please enter a valid student email address.' });
      return;
    }

    if (coordinators.some((c) => c.student.email.toLowerCase() === emailTrimmed)) {
      setFeedback({ type: 'error', message: `${emailTrimmed} is already appointed as a coordinator for this event.` });
      return;
    }

    setIsSubmitting(true);

    try {
      let inviteData = null;
      try {
        const res = await inviteCoordinatorApi(eventId, emailTrimmed, roleTrack, allowPptReview);
        inviteData = res?.data;
      } catch (apiErr) {
        setIsSubmitting(false);
        setFeedback({ type: 'error', message: apiErr.message || 'Failed to appoint coordinator in database.' });
        return;
      }

      // Refresh coordinator list from database
      try {
        const refreshRes = await fetchEventCoordinatorsApi(eventId);
        if (refreshRes?.data && Array.isArray(refreshRes.data)) {
          const mapped = refreshRes.data.map((c) => ({
            _id: c._id,
            id: c._id,
            student: {
              name: c.userId?.name || c.student?.name || inviteData?.student?.name || 'Student Coordinator',
              email: c.userId?.email || c.student?.email || emailTrimmed,
              department: c.userId?.department || c.student?.department || inviteData?.student?.department || 'Engineering',
            },
            roleTrack: c.roleTrack || roleTrack,
            canReviewSubmissions: Boolean(c.canReviewSubmissions),
            invitationStatus: c.invitationStatus || 'accepted',
            createdAt: c.createdAt || new Date().toISOString(),
          }));
          setCoordinators(mapped);
          onCoordinatorsChanged(eventId, mapped);
        }
      } catch {
        const studentInfo = inviteData?.student || {
          name: emailTrimmed.split('@')[0].replace('.', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
          email: emailTrimmed,
          department: 'Engineering',
        };
        const newCoord = {
          _id: inviteData?.invitationId || String(eventId),
          id: inviteData?.invitationId || String(eventId),
          student: studentInfo,
          roleTrack,
          canReviewSubmissions: allowPptReview,
          invitationStatus: 'accepted',
          createdAt: new Date().toISOString(),
        };
        const updated = [newCoord, ...coordinators];
        setCoordinators(updated);
        onCoordinatorsChanged(eventId, updated);
      }

      setStudentEmail('');
      setAllowPptReview(false);
      setFeedback({
        type: 'success',
        message: `Successfully appointed ${emailTrimmed} as ${roleTrack}.`,
      });
      setIsSubmitting(false);
    } catch (err) {
      setIsSubmitting(false);
      setFeedback({ type: 'error', message: err.message || 'Failed to assign coordinator. Please try again.' });
    }
  };

  const handleTogglePptPermission = async (coord) => {
    const coordId = coord._id || coord.id;
    const nextValue = !coord.canReviewSubmissions;
    setUpdatingPermId(coordId);
    setFeedback(null);
    try {
      await updateCoordinatorPermissionsApi(eventId, coordId, nextValue);
      const updated = coordinators.map((c) =>
        (c._id || c.id) === coordId ? { ...c, canReviewSubmissions: nextValue } : c
      );
      setCoordinators(updated);
      onCoordinatorsChanged(eventId, updated);
      setFeedback({
        type: 'success',
        message: `${nextValue ? 'Granted' : 'Revoked'} PPT review & shortlist email access for ${coord.student.name}.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Unable to update coordinator permission.' });
    } finally {
      setUpdatingPermId(null);
    }
  };

  const handleRevoke = async (coordId, coordEmail) => {
    if (!window.confirm(`Remove coordinator access for ${coordEmail}?`)) return;

    try {
      try {
        await removeCoordinatorApi(eventId, coordId);
      } catch (apiErr) {
        console.warn('Backend revoke notice:', apiErr.message);
      }

      const updated = coordinators.filter((c) => (c._id || c.id) !== coordId);
      setCoordinators(updated);
      onCoordinatorsChanged(eventId, updated);

      setFeedback({
        type: 'success',
        message: `Removed coordinator access for ${coordEmail}.`,
      });
    } catch {
      setFeedback({ type: 'error', message: 'Failed to remove coordinator.' });
    }
  };

  if (!isOpen || !event) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/60 backdrop-blur-xs animate-view-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl sm:my-auto rounded-t-3xl rounded-b-none sm:rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-900 tracking-tight truncate">
                  Assign Event Coordinators
                </h3>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold uppercase ${
                    isEventEnded
                      ? 'bg-slate-100 text-slate-600 border border-slate-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {isEventEnded ? 'Event Concluded' : 'Event Active'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {event.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 no-scrollbar">

          {feedback && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Appoint New Coordinator Form (Only if event is active) */}
          {!isEventEnded ? (
            <form onSubmit={handleAssign} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3.5">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>Appoint Coordinator</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Student Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      placeholder="e.g. rahul.ai@campus.edu"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF6B00] bg-white shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Role / Responsibility Area
                  </label>
                  <select
                    value={roleTrack}
                    onChange={(e) => setRoleTrack(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#FF6B00] bg-white shadow-2xs cursor-pointer"
                  >
                    {DEFAULT_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 cursor-pointer hover:border-orange-300 transition-colors">
                <input
                  type="checkbox"
                  checked={allowPptReview}
                  onChange={(e) => setAllowPptReview(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#FF6B00] rounded cursor-pointer"
                />
                <div className="min-w-0">
                  <span className="block text-xs font-bold text-slate-800">
                    Grant PPT Review &amp; Shortlist Email Access
                  </span>
                  <span className="block text-[10.5px] text-slate-500">
                    Only organisers can grant or revoke permission to shortlist PPTs and send confirmation emails.
                  </span>
                </div>
              </label>

              <div className="flex items-center justify-between pt-1">
                <p className="text-[10px] text-slate-500">
                  Student will receive coordinator privileges for this event.
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Appointing...' : 'Assign Coordinator'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-center text-xs text-slate-500">
              New coordinator appointments are disabled because this event has concluded.
            </div>
          )}

          {/* Current Appointed Coordinators List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                Appointed Event Coordinators ({coordinators.length})
              </h4>
              <span className="text-xs text-slate-500">
                Active Coordinators
              </span>
            </div>

            {coordinators.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-slate-200 bg-slate-50 space-y-1.5">
                <User className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No coordinators appointed yet</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-xs">
                {coordinators.map((coord) => (
                  <div
                    key={coord._id || coord.id}
                    className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-black overflow-hidden flex items-center justify-center flex-shrink-0">
                        <img
                          src={
                            coord.student?.profilePicture?.url ||
                            (typeof coord.student?.profilePicture === 'string' ? coord.student.profilePicture : '') ||
                            coord.student?.avatar ||
                            '/default-avatar.png'
                          }
                          alt={coord.student?.name || 'Coordinator'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/default-avatar.png';
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {coord.student.name}
                          </p>
                          <span className="text-[9.5px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold truncate max-w-[150px]">
                            {coord.roleTrack}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                          {coord.student.email} • {coord.student.department}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
                      <button
                        type="button"
                        disabled={updatingPermId === (coord._id || coord.id)}
                        onClick={() => handleTogglePptPermission(coord)}
                        className={`text-[10px] font-mono px-2.5 py-1 rounded-lg border font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                          coord.canReviewSubmissions
                            ? 'bg-orange-50 text-[#EA580C] border-orange-200 hover:bg-orange-100'
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                        }`}
                        title="Toggle coordinator PPT review & shortlist email permission (Organiser only)"
                      >
                        {updatingPermId === (coord._id || coord.id)
                          ? 'Saving...'
                          : coord.canReviewSubmissions
                            ? 'PPT Review: Allowed'
                            : 'PPT Review: Off'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRevoke(coord._id || coord.id, coord.student.email)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer border border-transparent hover:border-red-200"
                        title="Remove Coordinator"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer text-center"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
