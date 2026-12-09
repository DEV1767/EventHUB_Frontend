/**
 * Computes effective event lifecycle status ("Upcoming" | "Ongoing" | "Completed")
 * from event dates while preserving terminal statuses.
 */
export function getEffectiveEventStatus(ev) {
  if (!ev) return 'Upcoming';
  const raw = ev.status;
  if (['Cancelled', 'Deleted', 'Draft'].includes(raw)) return raw;

  const nowMs = Date.now();
  const startMs = ev.startDate ? new Date(ev.startDate).getTime() : null;
  const endMs = ev.endDate ? new Date(ev.endDate).getTime() : null;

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
  if (!ev) return false;
  if (ev.isRegistrationClosed === true) return true;
  if (ev.registrationStatus === 'Closed') return true;
  const effectiveStatus = getEffectiveEventStatus(ev);
  if (['Completed', 'Cancelled', 'Deleted'].includes(effectiveStatus)) return true;

  if (ev.registrationEndDate) {
    const endMs = new Date(ev.registrationEndDate).getTime();
    if (Number.isFinite(endMs) && Date.now() > endMs) {
      return true;
    }
  }

  const maxCap = Number(ev.maxParticipants);
  const regCount = Number(ev.registeredCount || 0);
  if (maxCap > 0 && regCount >= maxCap) {
    return true;
  }

  return false;
}
