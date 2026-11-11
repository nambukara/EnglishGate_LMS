import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform((val) => parseInt(val, 10)).default('5000'),
  API_PREFIX: z.string().default('/api/v1'),
  CLIENT_URL: z.string().default('http://localhost:3000'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(8, 'JWT_SECRET must be at least 8 characters long').default('development_jwt_secret_key_englishgate_2026'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(8).default('development_jwt_refresh_secret_key_englishgate_2026'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECRET: z.string().default('development_cookie_secret_englishgate_2026'),
  EMAIL_HOST: z.string().optional(),
  EMAIL_PORT: z.string().transform((val) => (val ? parseInt(val, 10) : undefined)).optional(),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('EnglishGate LMS <noreply@englishgate.lk>'),
  ADMIN_INITIAL_EMAIL: z.string().email().default('admin@englishgate.lk'),
  ADMIN_INITIAL_PASSWORD: z.string().default('Admin@EG2026!'),
});

const parseEnv = () => {
  const parsed = envSchema.safeParse(process.cwd() ? process.env : {});
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', JSON.stringify(parsed.error.format(), null, 2));
    throw new Error('Invalid environment configuration');
  }
  return parsed.data;
};

export const config = parseEnv();
export type Config = z.infer<typeof envSchema>;
