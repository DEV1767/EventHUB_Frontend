/**
 * Allows only explicit http:// or https:// URLs in clickable href sinks to block javascript:/data: XSS.
 */
export function getSafeHttpUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function getRulebookDownloadUrl(raw) {
  const safe = getSafeHttpUrl(raw);
  if (!safe) return null;
  if (safe.includes('res.cloudinary.com') && safe.includes('/upload/') && !safe.includes('/fl_attachment')) {
    return safe.replace('/upload/', '/upload/fl_attachment/');
  }
  return safe;
}
