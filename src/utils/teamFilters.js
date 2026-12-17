export function teamMatchesSearch(team, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;

  const teamName = String(team?.teamName || team?.name || '').toLowerCase();
  const regNum = String(team?.registrationNumber || '').toLowerCase();
  const eventTitle = String(team?.event || team?.eventId?.title || '').toLowerCase();
  const track = String(team?.domainTrack || '').toLowerCase();
  const leaderEmail = String(team?.leaderId?.email || '').toLowerCase();
  const leaderName = String(team?.leaderId?.name || '').toLowerCase();

  if (
    teamName.includes(q) ||
    regNum.includes(q) ||
    eventTitle.includes(q) ||
    track.includes(q) ||
    leaderEmail.includes(q) ||
    leaderName.includes(q)
  ) {
    return true;
  }

  return Array.isArray(team?.members) && team.members.some((m) => {
    const name = String(m?.name || '').toLowerCase();
    const usn = String(m?.usn || m?.collegeId || '').toLowerCase();
    const email = String(m?.email || '').toLowerCase();
    const dept = String(m?.department || '').toLowerCase();
    return name.includes(q) || usn.includes(q) || email.includes(q) || dept.includes(q);
  });
}
