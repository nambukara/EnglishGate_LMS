import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLKR(amount: number): string {
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Safely validates and returns a sanitized URL for href/src/router navigation.
 * Blocks javascript:, vbscript:, data:text/html, protocol-relative //evil.com, etc.
 */
export function sanitizeUrl(
  url: string | null | undefined,
  options: { allowRelative?: boolean; allowDataImage?: boolean } = {}
): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (options.allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return trimmed;
  }

  if (
    options.allowDataImage &&
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates that a redirect query parameter is strictly an internal relative route.
 * Prevents open redirects via //evil.com or /\evil.com.
 */
export function isSafeInternalRedirect(redirectUrl: string | null | undefined): boolean {
  if (!redirectUrl || typeof redirectUrl !== 'string') return false;
  const trimmed = redirectUrl.trim();
  return (
    trimmed.startsWith('/') &&
    !trimmed.startsWith('//') &&
    !trimmed.startsWith('/\\') &&
    !trimmed.startsWith('/login') &&
    !trimmed.includes('\r') &&
    !trimmed.includes('\n')
  );
}

/**
 * Safely serializes JSON-LD structured data, escaping `<` so `</script>` cannot break out.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Neutralizes CSV Formula Injection (CWE-1236) and properly quotes a CSV cell.
 */
export function csvEscapeCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Returns the server-side API base URL for SSR pages and sitemap generation
 * (supports INTERNAL_API_URL on Netlify where NEXT_PUBLIC_API_URL is '/api/v1').
 */
export function getServerApiBaseUrl(): string {
  return (
    process.env.INTERNAL_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    'http://localhost:5000/api/v1'
  );
}
