import React, { useState, useEffect } from 'react';
import {
  X,
  UserCheck,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Mail,
  User,
  Briefcase,
  Building2,
} from 'lucide-react';
import {
  fetchEventMentorsApi,
  assignMentorApi,
  removeMentorApi,
} from '../../api/events';

const DEFAULT_EXPERTISE_TRACKS = [
  'Project & Track Monitoring',
  'Technical & Architecture Review',
  'Team Progress & Doubt Resolution',
  'UI/UX & Product Evaluation',
  'Hardware & Lab Supervision',
  'Final Jury & Pitch Guidance',
];

export default function AssignMentorModal({
  isOpen,
  onClose,
  event,
  onMentorsChanged = () => {},
}) {
  const eventId = event?._id || event?.id;

  const [mentorName, setMentorName] = useState('');
  const [mentorEmail, setMentorEmail] = useState('');
  const [mentorDepartment, setMentorDepartment] = useState('');
  const [expertise, setExpertise] = useState(DEFAULT_EXPERTISE_TRACKS[0]);
  const [mentors, setMentors] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!isOpen || !eventId) {
      setFeedback(null);
      setMentorName('');
      setMentorEmail('');
      setMentorDepartment('');
      return;
    }

    if (Array.isArray(event?.mentors)) {
      setMentors(event.mentors);
    }

    let isMounted = true;
    fetchEventMentorsApi(eventId)
      .then((res) => {
        if (isMounted && Array.isArray(res?.data)) {
          setMentors(res.data);
        }
      })
      .catch((err) => {
        console.warn('Mentors fetch notice:', err.message);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, eventId]);

  if (!isOpen || !event) return null;

  const handleAssign = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const emailTrimmed = mentorEmail.trim().toLowerCase();
    if (!emailTrimmed || !emailTrimmed.includes('@')) {
      setFeedback({ type: 'error', message: 'Please enter a valid mentor email address.' });
      return;
    }

    if (mentors.some((m) => (m.email || '').toLowerCase() === emailTrimmed)) {
      setFeedback({ type: 'error', message: `${emailTrimmed} is already assigned as a mentor for this event.` });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await assignMentorApi(eventId, {
        name: mentorName.trim(),
        email: emailTrimmed,
        department: mentorDepartment.trim(),
        expertise,
      });

      const updatedMentors = Array.isArray(res?.data) ? res.data : mentors;
      setMentors(updatedMentors);
      onMentorsChanged(eventId, updatedMentors);

      setMentorName('');
      setMentorEmail('');
      setMentorDepartment('');
      setIsSubmitting(false);
      setFeedback({
        type: 'success',
        message: 'Mentor assigned to monitor this event.',
      });
    } catch (err) {
      setIsSubmitting(false);
      setFeedback({ type: 'error', message: err.message || 'Failed to assign mentor.' });
    }
  };

  const handleRemove = async (mentor) => {
    const targetId = mentor._id || mentor.email;
    if (!targetId) return;
    setFeedback(null);

    try {
      const res = await removeMentorApi(eventId, targetId);
      const updatedMentors = Array.isArray(res?.data)
        ? res.data
        : mentors.filter((m) => (m._id || m.email) !== targetId);
      setMentors(updatedMentors);
      onMentorsChanged(eventId, updatedMentors);
      setFeedback({ type: 'success', message: `${mentor.name} removed from event mentors.` });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message || 'Failed to remove mentor.' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-slate-950/70 backdrop-blur-sm animate-view-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl sm:my-auto rounded-t-3xl rounded-b-none sm:rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Assign Event Mentors (Monitors)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate max-w-md">
                {event.title} • {event.department || 'Campus Event'}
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

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 no-scrollbar">
          {feedback && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 animate-view-fade ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Assign Form */}
          <form onSubmit={handleAssign} className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-4">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Add New Mentor to Monitor Event
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mentor Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={mentorName}
                    onChange={(e) => setMentorName(e.target.value)}
                    placeholder="e.g., Dr. Anil Verma"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mentor Email <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={mentorEmail}
                    onChange={(e) => setMentorEmail(e.target.value)}
                    placeholder="mentor@college.edu"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department / Organization
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={mentorDepartment}
                    onChange={(e) => setMentorDepartment(e.target.value)}
                    placeholder="e.g., AIML / Industry Expert"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Monitoring Responsibility
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <select
                    value={expertise}
                    onChange={(e) => setExpertise(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs cursor-pointer"
                  >
                    {DEFAULT_EXPERTISE_TRACKS.map((track) => (
                      <option key={track} value={track}>
                        {track}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-[#EA5E00] text-white shadow-xs transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <UserCheck className="w-4 h-4" />
                <span>{isSubmitting ? 'Assigning Mentor...' : 'Assign Mentor'}</span>
              </button>
            </div>
          </form>

          {/* Assigned Mentors List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900">
                Assigned Mentors ({mentors.length})
              </h4>
              <span className="text-[11px] font-mono text-slate-500">
                Live monitoring roster
              </span>
            </div>

            {mentors.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/40 space-y-1.5">
                <User className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No mentors assigned yet</p>
                <p className="text-[11px] text-slate-500">
                  Organisers or coordinators can assign mentors above to monitor teams &amp; event progress.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-xs">
                {mentors.map((mentor, idx) => {
                  const avatarUrl =
                    mentor.userId?.profilePicture?.url ||
                    (typeof mentor.userId?.profilePicture === 'string' ? mentor.userId.profilePicture : '') ||
                    '/default-avatar.png';
                  return (
                    <div
                      key={mentor._id || mentor.email || idx}
                      className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-black overflow-hidden flex items-center justify-center flex-shrink-0">
                          <img
                            src={avatarUrl}
                            alt={mentor.name || 'Mentor'}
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
                              {mentor.name}
                            </p>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-50 text-[#FF6B00] border border-orange-200 font-semibold truncate max-w-[180px]">
                              {mentor.expertise || 'Project & Track Mentor'}
                            </span>
                            {mentor.assignedByRole && (
                              <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 uppercase">
                                By {mentor.assignedByRole}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                            {mentor.email}
                            {mentor.department ? ` • ${mentor.department}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(mentor)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer flex-shrink-0"
                        title="Remove Mentor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/80 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
