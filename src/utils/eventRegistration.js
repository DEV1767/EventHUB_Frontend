/**
 * Computes effective event lifecycle status ("Upcoming" | "Ongoing" | "Completed")
 * from event dates while preserving terminal statuses.
 */
export function getEffectiveEventStatus(ev) {
  const target = ev?.raw || ev;
  if (!target) return 'Upcoming';
  const raw = target.status;
  if (['Cancelled', 'Deleted', 'Draft'].includes(raw)) return raw;

  const nowMs = Date.now();
  const startMs = target.startDate ? new Date(target.startDate).getTime() : null;
  const endMs = target.endDate ? new Date(target.endDate).getTime() : null;

  if (raw === 'Completed' || (endMs && Number.isFinite(endMs) && nowMs > endMs)) {
    return 'Completed';
  }
  if (startMs && Number.isFinite(startMs) && nowMs >= startMs) {
    return 'Ongoing';
  }
  return 'Upcoming';
}

/**
 * Determines whether an event's registration window has closed (by deadline, status, or capacity).
 */
export function isEventRegistrationClosed(ev) {
  const target = ev?.raw || ev;
  if (!target) return false;
  if (target.isRegistrationClosed === true || ev?.isRegistrationClosed === true) return true;
  if (target.registrationStatus === 'Closed' || ev?.registrationStatus === 'Closed') return true;
  const effectiveStatus = getEffectiveEventStatus(target);
  if (['Completed', 'Cancelled', 'Deleted'].includes(effectiveStatus)) return true;

  if (target.registrationEndDate) {
    const endMs = new Date(target.registrationEndDate).getTime();
    if (Number.isFinite(endMs) && Date.now() > endMs) {
      return true;
    }
  }

  const maxCap = Number(target.maxParticipants);
  const regCount = Number(target.registeredCount || 0);
  if (maxCap > 0 && regCount >= maxCap) {
    return true;
  }

  return false;
}

/**
 * Determines whether the given user is assigned as a coordinator for this specific event.
 */
export function isUserCoordinatorForEvent(ev, user) {
  if (!ev || !user) return false;
  const target = ev?.raw || ev;
  const coordinators = Array.isArray(target?.coordinators)
    ? target.coordinators
    : Array.isArray(ev?.coordinators)
      ? ev.coordinators
      : [];
  const userId = String(user._id || user.id || '');
  const userEmail = String(user.email || '').toLowerCase().trim();

  return coordinators.some((c) => {
    if (!c) return false;
    if (typeof c === 'string') {
      return (userId && c === userId) || (userEmail && c.toLowerCase() === userEmail);
    }
    const cIds = [c._id, c.id, c.userId].filter(Boolean).map(String);
    const cEmail = String(c.email || '').toLowerCase().trim();
    return (userId && cIds.includes(userId)) || (userEmail && cEmail === userEmail);
  });
}

/**
 * Determines whether a team is eligible for a QR Hall Pass (and pass email actions).
 * When PPT/shortlisting is enabled, teams only become eligible AFTER being shortlisted & confirmed.
 */
export function isTeamEligibleForHallPass(team, event) {
  if (!team) return false;
  const linkedEvent =
    event?.raw ||
    event ||
    (typeof team.eventId === 'object' && team.eventId ? team.eventId : null);
  const passFlag =
    linkedEvent?.isPassGenerationEnabled !== undefined
      ? linkedEvent.isPassGenerationEnabled
      : team.isPassGenerationEnabled;
  if (passFlag === false) return false;
  if (team.registrationStatus !== 'confirmed') return false;

  const subSettings = linkedEvent?.submissionSettings || {};
  if (subSettings.isRequired) {
    if (team.submissionStatus !== 'shortlisted') return false;
    const finalFee = Number(subSettings.finalParticipationFee || 0);
    if (finalFee > 0 && team.finalPayment?.status !== 'verified') return false;
  }

  return true;
}
