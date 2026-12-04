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
