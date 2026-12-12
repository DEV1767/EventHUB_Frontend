import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Mail,
  Send,
  FileText,
  ExternalLink,
  Search,
  CheckSquare,
  Square,
  AlertCircle,
  Clock,
  Sparkles,
  X
} from 'lucide-react';
import { reviewTeamSubmissionApi, sendShortlistEmailsApi } from '../../api/teams';

const getSafeSubmissionUrl = (team) => {
  const raw = team?.submissionDocument?.url || team?.submissionDriveUrl || team?.submissionUrl || '';
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
};

const isPptRequiredForEvent = (ev) =>
  Boolean(ev?.submissionSettings?.isRequired || ev?.raw?.submissionSettings?.isRequired);

const STATUS_BADGE = {
  shortlisted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  awaiting_payment: 'bg-slate-100 text-slate-600 border-slate-200',
  awaiting_submission: 'bg-blue-50 text-blue-700 border-blue-200',
  not_required: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function PptShortlistReviewPanel({
  events = [],
  teams = [],
  onTeamsUpdated = () => {},
  selectedEventId: controlledEventId = null,
  showEventSelector = true,
  onNotify = () => {},
}) {
  const pptEvents = useMemo(() => events.filter(isPptRequiredForEvent), [events]);

  const [internalEventId, setInternalEventId] = useState(
    () =>
      controlledEventId ||
      pptEvents[0]?._id ||
      pptEvents[0]?.id ||
      events[0]?._id ||
      events[0]?.id ||
      ''
  );
  const selectableEvents = pptEvents.length > 0 ? pptEvents : events;
  const activeEventId =
    controlledEventId ||
    (pptEvents.some((ev) => String(ev._id || ev.id) === String(internalEventId))
      ? internalEventId
      : pptEvents[0]?._id || pptEvents[0]?.id || internalEventId || events[0]?._id || events[0]?.id || '');

  const activeEvent = useMemo(
    () => events.find((ev) => String(ev._id || ev.id) === String(activeEventId)) || null,
    [events, activeEventId]
  );
  const isActiveEventPptRequired = isPptRequiredForEvent(activeEvent);

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [reviewNotes, setReviewNotes] = useState({});
  const [reviewingTeamId, setReviewingTeamId] = useState(null);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const [resendAlreadySent, setResendAlreadySent] = useState(false);
  const [isSendingEmails, setIsSendingEmails] = useState(false);

  const eventTeams = useMemo(() => {
    if (!isActiveEventPptRequired) return [];
    return teams.filter((t) => {
      const tEventId = t.eventId?._id || t.eventId?.id || t.eventId || '';
      if (activeEventId && String(tEventId) !== String(activeEventId)) return false;
      const hasSubmission =
        Boolean(getSafeSubmissionUrl(t)) ||
        (t.submissionStatus && t.submissionStatus !== 'not_required');
      return hasSubmission || Boolean(activeEventId);
    });
  }, [teams, activeEventId, isActiveEventPptRequired]);

  const filteredTeams = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return eventTeams.filter((t) => {
      const subStatus = t.submissionStatus || 'pending';
      if (statusFilter !== 'all' && subStatus !== statusFilter) return false;
      if (!q) return true;
      const leaderEmail = t.leaderId?.email || t.members?.[0]?.email || '';
      const leaderName = t.leaderId?.name || t.members?.[0]?.name || '';
      return (
        (t.teamName || t.name || '').toLowerCase().includes(q) ||
        (t.registrationNumber || '').toLowerCase().includes(q) ||
        leaderEmail.toLowerCase().includes(q) ||
        leaderName.toLowerCase().includes(q)
      );
    });
  }, [eventTeams, statusFilter, searchTerm]);

  const shortlistedTeams = useMemo(
    () => eventTeams.filter((t) => t.submissionStatus === 'shortlisted'),
    [eventTeams]
  );

  const unnotifiedShortlistedIds = useMemo(
    () =>
      shortlistedTeams
        .filter((t) => !t.submissionReview?.emailSentAt)
        .map((t) => t._id || t.id),
    [shortlistedTeams]
  );

  const selectedTeamObjects = useMemo(
    () => shortlistedTeams.filter((t) => selectedIds.includes(t._id || t.id)),
    [shortlistedTeams, selectedIds]
  );

  const toggleSelectTeam = (teamId) => {
    setSelectedIds((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );
  };

  const handleSelectUnnotified = () => {
    setSelectedIds(unnotifiedShortlistedIds);
  };

  const handleSelectAllShortlisted = () => {
    setSelectedIds(shortlistedTeams.map((t) => t._id || t.id));
  };

  const handleReviewDecision = async (team, nextStatus) => {
    if (!isActiveEventPptRequired) {
      onNotify('PPT submission is not required for this event.');
      return;
    }
    const teamId = team._id || team.id;
    const note = reviewNotes[teamId] ?? team.submissionReview?.feedback ?? '';
    setReviewingTeamId(teamId);
    try {
      const res = await reviewTeamSubmissionApi(teamId, {
        status: nextStatus,
        feedback: note,
        sendEmail: false,
      });
      const updated = res?.data;
      onTeamsUpdated((prev) =>
        prev.map((item) =>
          (item._id || item.id) === teamId
            ? {
                ...item,
                ...(updated || {}),
                leaderId: item.leaderId || updated?.leaderId,
                eventId: item.eventId,
                eventTitle: item.eventTitle,
                event: item.event,
              }
            : item
        )
      );
      if (nextStatus !== 'shortlisted') {
        setSelectedIds((prev) => prev.filter((id) => id !== teamId));
      }
      onNotify(`Marked "${team.teamName || team.name}" as ${nextStatus} (email not sent yet).`);
    } catch (err) {
      onNotify(err.message || 'Failed to update PPT screening status.');
    } finally {
      setReviewingTeamId(null);
    }
  };

  const handleConfirmSendEmails = async () => {
    if (!isActiveEventPptRequired) {
      onNotify('PPT shortlist emails are only available for events that require PPT submissions.');
      return;
    }
    if (!activeEventId || selectedIds.length === 0) return;
    setIsSendingEmails(true);
    try {
      const res = await sendShortlistEmailsApi(activeEventId, {
        teamIds: selectedIds,
        customMessage,
        resendAlreadySent,
      });
      const data = res?.data || {};
      const updatedIds = data.updatedTeamIds || [];
      if (updatedIds.length > 0) {
        const nowIso = new Date().toISOString();
        onTeamsUpdated((prev) =>
          prev.map((item) => {
            const id = item._id || item.id;
            if (!updatedIds.includes(id)) return item;
            return {
              ...item,
              submissionReview: {
                ...(item.submissionReview || {}),
                emailSentAt: nowIso,
              },
            };
          })
        );
      }
      setConfirmModalOpen(false);
      setCustomMessage('');
      setSelectedIds([]);
      onNotify(
        res?.message ||
          `Sent ${data.sentCount || 0} confirmation email(s)${
            data.skippedCount ? ` (${data.skippedCount} already notified)` : ''
          }.`
      );
    } catch (err) {
      onNotify(err.message || 'Failed to send shortlist confirmation emails.');
    } finally {
      setIsSendingEmails(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Event + Status Filter + Bulk Selection + Confirm Button */}
      <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap flex-1">
            {showEventSelector && selectableEvents.length > 0 && (
              <select
                value={activeEventId}
                onChange={(e) => {
                  setInternalEventId(e.target.value);
                  setSelectedIds([]);
                }}
                className="px-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-[#FF6B00] cursor-pointer"
              >
                {selectableEvents.map((ev) => (
                  <option key={ev._id || ev.id} value={ev._id || ev.id}>
                    {ev.title}
                    {!isPptRequiredForEvent(ev) ? ' (PPT Not Required)' : ''}
                  </option>
                ))}
              </select>
            )}

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-[#FF6B00] cursor-pointer"
            >
              <option value="all">All Submissions ({eventTeams.length})</option>
              <option value="pending">Pending Review</option>
              <option value="shortlisted">Shortlisted ({shortlistedTeams.length})</option>
              <option value="rejected">Rejected</option>
            </select>

            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search team or leader email..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleSelectUnnotified}
              disabled={unnotifiedShortlistedIds.length === 0}
              className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#EA580C] border border-orange-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
            >
              Select Unnotified ({unnotifiedShortlistedIds.length})
            </button>
            <button
              type="button"
              onClick={handleSelectAllShortlisted}
              disabled={shortlistedTeams.length === 0}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
            >
              Select All Shortlisted
            </button>
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirmModalOpen(true)}
              disabled={selectedIds.length === 0}
              className="px-4 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Confirm &amp; Send Email ({selectedIds.length})</span>
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#FF6B00] flex-shrink-0" />
          <span>
            Step 1: Shortlist PPTs (saved without emailing). Step 2: Select teams manually or in bulk, then click{' '}
            <strong className="text-slate-700">Confirm &amp; Send Email</strong> to notify only each Team Leader.
          </span>
        </p>
      </div>

      {/* Team Submission Cards */}
      {!isActiveEventPptRequired ? (
        <div className="p-10 text-center rounded-2xl border border-slate-200 bg-white space-y-2">
          <FileText className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-800">
            PPT Submission Is Not Required for {activeEvent?.title || 'This Event'}
          </p>
          <p className="text-[11.5px] text-slate-500 max-w-md mx-auto">
            Shortlist review and confirmation emails only apply to events where PPT / presentation submission is enabled.
          </p>
        </div>
      ) : filteredTeams.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-slate-200 bg-white space-y-1.5">
          <FileText className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-700">No submissions match this filter</p>
          <p className="text-[11px] text-slate-400">
            Select another event or submission filter above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTeams.map((team) => {
            const teamId = team._id || team.id;
            const subStatus = team.submissionStatus || 'pending';
            const isShortlisted = subStatus === 'shortlisted';
            const isSelected = selectedIds.includes(teamId);
            const emailSentAt = team.submissionReview?.emailSentAt;
            const deckUrl = getSafeSubmissionUrl(team);
            const leaderEmail = team.leaderId?.email || team.members?.[0]?.email || 'No email';
            const leaderName = team.leaderId?.name || team.members?.[0]?.name || 'Team Leader';
            const isBusy = reviewingTeamId === teamId;

            return (
              <div
                key={teamId}
                className={`p-4 sm:p-5 rounded-2xl border bg-white shadow-xs transition-all space-y-3 ${
                  isSelected ? 'border-[#FF6B00] ring-1 ring-orange-200 bg-orange-50/20' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {isShortlisted ? (
                      <button
                        type="button"
                        onClick={() => toggleSelectTeam(teamId)}
                        className="mt-0.5 text-[#FF6B00] cursor-pointer flex-shrink-0"
                        title={isSelected ? 'Deselect team for shortlist email' : 'Select team for shortlist email'}
                      >
                        {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-slate-300 hover:text-[#FF6B00]" />}
                      </button>
                    ) : (
                      <div className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900 truncate">
                          {team.teamName || team.name}
                        </h4>
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold uppercase ${
                            STATUS_BADGE[subStatus] || STATUS_BADGE.pending
                          }`}
                        >
                          {subStatus.replace(/_/g, ' ')}
                        </span>
                        {isShortlisted && (
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold flex items-center gap-1 ${
                              emailSentAt
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-orange-50 text-[#EA580C] border-orange-200'
                            }`}
                          >
                            {emailSentAt ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            <span>{emailSentAt ? 'Email Sent' : 'Not Notified'}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-slate-500 mt-0.5 truncate">
                        Leader: <strong className="text-slate-700">{leaderName}</strong> ({leaderEmail}) •{' '}
                        <span className="font-mono">{team.registrationNumber || teamId}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
                    {deckUrl ? (
                      <a
                        href={deckUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#FF6B00]" />
                        <span>View PPT</span>
                        <ExternalLink className="w-3 h-3 text-slate-400" />
                      </a>
                    ) : (
                      <span className="text-[11px] font-mono text-slate-400 px-2">No PPT URL</span>
                    )}

                    <button
                      type="button"
                      disabled={isBusy || subStatus === 'shortlisted' || !deckUrl}
                      onClick={() => handleReviewDecision(team, 'shortlisted')}
                      title={!deckUrl ? 'Team must submit a Google Drive PPT link before shortlisting' : 'Shortlist team'}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{subStatus === 'shortlisted' ? 'Shortlisted' : 'Shortlist'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || subStatus === 'rejected'}
                      onClick={() => handleReviewDecision(team, 'rejected')}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>{subStatus === 'rejected' ? 'Rejected' : 'Reject'}</span>
                    </button>
                  </div>
                </div>

                <div className="pl-0 sm:pl-8">
                  <input
                    type="text"
                    value={reviewNotes[teamId] ?? team.submissionReview?.feedback ?? ''}
                    onChange={(e) => setReviewNotes((prev) => ({ ...prev, [teamId]: e.target.value }))}
                    placeholder="Optional reviewer feedback note (saved when clicking Shortlist/Reject)..."
                    className="w-full px-3 py-1.5 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Preview Modal */}
      {confirmModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => !isSendingEmails && setConfirmModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-slate-200 bg-orange-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">
                    Confirm &amp; Send Shortlist Emails
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Emails go ONLY to each selected team&apos;s Team Leader (1 email per team).
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isSendingEmails}
                onClick={() => setConfirmModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 no-scrollbar">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>
                  Selected <strong>{selectedTeamObjects.length}</strong> shortlisted team(s). Review recipients below before sending.
                </span>
              </div>

              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
                {selectedTeamObjects.map((t) => {
                  const id = t._id || t.id;
                  const alreadySent = Boolean(t.submissionReview?.emailSentAt);
                  return (
                    <div key={id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{t.teamName || t.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {t.leaderId?.email || t.members?.[0]?.email || 'No leader email'}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold ${
                          alreadySent
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-orange-50 text-[#EA580C] border-orange-200'
                        }`}
                      >
                        {alreadySent ? 'Already Sent' : 'Ready'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Optional Custom Instructions / Feedback (sent to all selected teams)
                </label>
                <textarea
                  rows={3}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="e.g. Report at Auditorium 2 by 9:00 AM with your final slides..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resendAlreadySent}
                  onChange={(e) => setResendAlreadySent(e.target.checked)}
                  className="w-4 h-4 accent-[#FF6B00] rounded"
                />
                <span>Re-send even to teams marked &ldquo;Already Sent&rdquo;</span>
              </label>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isSendingEmails}
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSendingEmails || selectedTeamObjects.length === 0}
                onClick={handleConfirmSendEmails}
                className="px-5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingEmails ? 'Sending...' : `Confirm & Send (${selectedTeamObjects.length})`}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
