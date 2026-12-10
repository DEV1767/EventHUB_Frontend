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
