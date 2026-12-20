import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const DEV_JWT_SECRET = 'development_jwt_secret_key_englishgate_2026';
const DEV_JWT_REFRESH_SECRET = 'development_jwt_refresh_secret_key_englishgate_2026';
const DEV_COOKIE_SECRET = 'development_cookie_secret_englishgate_2026';
const DEFAULT_ADMIN_PASSWORD = 'Admin@EG2026!';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  API_PREFIX: z.string().default('/api/v1'),
  CLIENT_URL: z.string().default('http://localhost:3000'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(8, 'JWT_SECRET must be at least 8 characters long').default(DEV_JWT_SECRET),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(8).default(DEV_JWT_REFRESH_SECRET),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  JWT_MFA_SECRET: z.string().optional().default(''),
  COOKIE_SECRET: z.string().default(DEV_COOKIE_SECRET),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).optional(),
  EMAIL_HOST: z.string().optional(),
  EMAIL_PORT: z
    .string()
    .optional()
    .transform((val) => {
      if (!val) return undefined;
      const parsed = parseInt(val, 10);
      return Number.isNaN(parsed) ? undefined : parsed;
    }),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('EnglishGate LMS <noreply@englishgate.lk>'),
  ADMIN_INITIAL_EMAIL: z.string().email().default('admin@englishgate.lk'),
  ADMIN_INITIAL_PASSWORD: z.string().default(DEFAULT_ADMIN_PASSWORD),
  ADMIN_INITIAL_PHONE: z.string().optional().default('+94412242620'),
  ADMIN_MFA_ENFORCED: z
    .string()
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true')),
  ALLOWED_ORIGINS: z.string().optional().default(''),
  INSTITUTE_CONTACT_PHONE: z.string().optional().default('+94 41 224 2620'),
  // Zoom Server-to-Server OAuth & Webhooks
  ZOOM_ACCOUNT_ID: z.string().optional().default(''),
  ZOOM_CLIENT_ID: z.string().optional().default(''),
  ZOOM_CLIENT_SECRET: z.string().optional().default(''),
  ZOOM_WEBHOOK_SECRET_TOKEN: z.string().optional().default(''),
  ZOOM_API_BASE_URL: z.string().default('https://api.zoom.us/v2'),
  // oZoneSender SMS Gateway (portal.ozonesender.com)
  OZONESENDER_API_KEY: z.string().optional().default(''),
  OZONESENDER_USER_ID: z.string().optional().default(''),
  OZONESENDER_SENDER_ID: z.string().optional().default('EnglishGate'),
  OZONESENDER_API_URL: z.string().default('https://api.ozonesender.com/v1/send/'),
});

const parseEnv = () => {
  const parsed = envSchema.safeParse(process.cwd() ? process.env : {});
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', JSON.stringify(parsed.error.format(), null, 2));
    throw new Error('Invalid environment configuration');
  }

  const rawData = parsed.data;
  const data = {
    ...rawData,
    // Default Admin MFA to enabled in production unless explicitly overridden
    ADMIN_MFA_ENFORCED:
      rawData.ADMIN_MFA_ENFORCED !== undefined
        ? rawData.ADMIN_MFA_ENFORCED
        : rawData.NODE_ENV === 'production',
  };

  // Enforce strict cryptographic secrets in production
  if (data.NODE_ENV === 'production') {
    const errors: string[] = [];
    if (!data.JWT_SECRET || data.JWT_SECRET === DEV_JWT_SECRET || data.JWT_SECRET.length < 32) {
      errors.push('JWT_SECRET must be set to a secure random string of at least 32 characters in production.');
    }
    if (!data.JWT_REFRESH_SECRET || data.JWT_REFRESH_SECRET === DEV_JWT_REFRESH_SECRET || data.JWT_REFRESH_SECRET.length < 32) {
      errors.push('JWT_REFRESH_SECRET must be set to a secure random string of at least 32 characters in production.');
    }
    if (!data.COOKIE_SECRET || data.COOKIE_SECRET === DEV_COOKIE_SECRET || data.COOKIE_SECRET.length < 32) {
      errors.push('COOKIE_SECRET must be set to a secure random string of at least 32 characters in production.');
    }
    if (data.JWT_SECRET === data.JWT_REFRESH_SECRET) {
      errors.push('JWT_SECRET and JWT_REFRESH_SECRET must be distinct in production.');
    }
    if (errors.length > 0) {
      console.error('❌ Production security configuration errors:\n - ' + errors.join('\n - '));
      throw new Error('Unsafe production secret configuration');
    }
  }

  return data;
};

export const DEFAULT_UNSAFE_ADMIN_PASSWORD = DEFAULT_ADMIN_PASSWORD;
export const config = parseEnv();
export type Config = ReturnType<typeof parseEnv>;
