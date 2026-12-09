/**
 * Determines whether an event's registration window has closed (by deadline, status, or capacity).
 */
export function isEventRegistrationClosed(ev) {
  if (!ev) return false;
  if (ev.isRegistrationClosed === true) return true;
  if (ev.registrationStatus === 'Closed') return true;
  if (['Completed', 'Cancelled', 'Deleted'].includes(ev.status)) return true;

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
