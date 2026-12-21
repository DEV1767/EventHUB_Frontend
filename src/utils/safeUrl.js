import { getApiBaseUrl } from '../api/config';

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

export function getRulebookDownloadUrl(raw, eventId = '') {
  const safe = getSafeHttpUrl(raw);
  if (!safe) return null;
  // Route Cloudinary PDFs through the backend proxy so signed access works even when direct CDN PDF ACLs are restricted
  const cleanEventId = String(eventId || '').trim();
  if (cleanEventId && safe.includes('res.cloudinary.com')) {
    return `${getApiBaseUrl('public')}/events/${encodeURIComponent(cleanEventId)}/rulebook`;
  }
  if (safe.includes('res.cloudinary.com') && safe.includes('/upload/') && !safe.includes('/fl_attachment')) {
    return safe.replace('/upload/', '/upload/fl_attachment/');
  }
  return safe;
}
