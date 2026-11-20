/**
 * Sri Lankan Phone Number Normalization and Validation
 *
 * Sri Lankan numbers typically have 9 digits excluding the leading zero or country code:
 * Mobile: 70, 71, 72, 74, 75, 76, 77, 78 (e.g., 077 123 4567 -> +94771234567)
 * Landlines: 11, 21, 23, 24, 25, 26, 27, 31, 32, 33, 34, 35, 36, 37, 38, 41, 45, 47, 51, 52, 54, 55, 57, 63, 65, 66, 67
 */

export function normalizeSriLankanPhone(rawPhone: string): string {
  if (!rawPhone) return '';

  // Remove spaces, hyphens, parentheses, and leading '+'
  let cleaned = rawPhone.trim().replace(/[\s\-()]/g, '');

  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }

  // Handle leading 0094...
  if (cleaned.startsWith('0094')) {
    cleaned = cleaned.substring(4);
  } else if (cleaned.startsWith('94')) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }

  // At this point, valid Sri Lankan numbers should have exactly 9 digits
  return `+94${cleaned}`;
}

export function isValidSriLankanPhone(rawPhone: string): boolean {
  if (!rawPhone || typeof rawPhone !== 'string') return false;

  const normalized = normalizeSriLankanPhone(rawPhone);

  // Must match +94 followed by valid 9 digits
  // Mobile prefixes: 70, 71, 72, 74, 75, 76, 77, 78
  // Landline prefixes: 11, 21, 23, 24, 25, 26, 27, 31, 32, 33, 34, 35, 36, 37, 38, 41, 45, 47, 51, 52, 54, 55, 57, 63, 65, 66, 67
  const sriLankanPhoneRegex = /^\+94(7[0124-8]\d{7}|(11|2[13-7]|3[1-8]|4[157]|5[12457]|6[35-7])\d{7})$/;

  return sriLankanPhoneRegex.test(normalized);
}

