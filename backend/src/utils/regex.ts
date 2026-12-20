/**
 * Escape all special RegExp metacharacters so user-supplied strings
 * can be safely used in MongoDB $regex / RegExp queries without ReDoS or wildcard injection.
 */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Validate that a URL uses an allowed protocol (http/https) or, optionally,
 * a safe relative path starting with a single '/'. Rejects javascript:, data:, vbscript:, //evil.com, etc.
 */
export function isSafeUrl(url: string, options: { allowRelative?: boolean; allowDataImage?: boolean } = {}): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;

  if (options.allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return true;
  }

  if (
    options.allowDataImage &&
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  ) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Validate PNG base64 Data URL and verify PNG magic bytes (89 50 4E 47 0D 0A 1A 0A).
 */
export function isValidPngDataUrl(dataUrl: string, maxBytes = 2 * 1024 * 1024): boolean {
  const match = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return false;

  const base64Body = match[1];
  const estimatedBytes = Math.ceil((base64Body.length * 3) / 4);
  if (estimatedBytes > maxBytes) return false;

  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length < 8 || buffer.length > maxBytes) return false;

  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  return pngMagic.every((byte, idx) => buffer[idx] === byte);
}
