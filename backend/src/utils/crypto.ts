import crypto from 'crypto';

export interface GeneratedResetToken {
  plainToken: string;
  hashedToken: string;
  expiresAt: Date;
}

/**
 * Generates a cryptographically secure random token.
 * Stores only SHA-256 hash in DB, while returning the plain token to be emailed to the user.
 */
export function generatePasswordResetToken(expirationMinutes = 60): GeneratedResetToken {
  const plainToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = hashToken(plainToken);
  const expiresAt = new Date(Date.now() + expirationMinutes * 60 * 1000);

  return {
    plainToken,
    hashedToken,
    expiresAt,
  };
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

