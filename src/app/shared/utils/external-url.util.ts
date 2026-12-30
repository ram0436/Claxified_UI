/**
 * An http(s) link for a URL typed by a user, or '' when it is not one.
 * "instagram.com/shop" gets https:// (it would otherwise open as a page of
 * this site); placeholders ("LINK"), handles and other schemes are rejected.
 */
export function externalUrl(raw: string | null | undefined): string {
  const text = (raw || '').trim();
  if (!text || /\s/.test(text)) return '';
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(text)
    ? text
    : `https://${text.replace(/^\/+/, '')}`;
  try {
    const url = new URL(candidate);
    const web = url.protocol === 'https:' || url.protocol === 'http:';
    return web && !url.username && /[^.]\.[^.]/.test(url.hostname)
      ? candidate
      : '';
  } catch {
    return '';
  }
}
