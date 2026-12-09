import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load server/.env regardless of the folder the process was started from.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const bool = (fallback) =>
  z
    .string()
    .optional()
    .transform((value) => (value === undefined ? fallback : ['1', 'true', 'yes'].includes(value.toLowerCase())));

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/smart_medicine_reminder'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters long')
    .default('development-only-secret-change-me-please-1234567890'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  COOKIE_NAME: z.string().default('smr_token'),
  SERVE_CLIENT: bool(true),
  VAPID_PUBLIC_KEY: z.string().optional().default(''),
  VAPID_PRIVATE_KEY: z.string().optional().default(''),
  VAPID_SUBJECT: z.string().default('mailto:admin@smartmedicine.app'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:\n' + parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n'));
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
export const rootDir = path.resolve(__dirname, '../..');
export const clientDistDir = path.resolve(rootDir, '../client/dist');

if (isProduction && env.JWT_SECRET.startsWith('development-only')) {
  console.error('❌ Refusing to start in production with the default JWT_SECRET. Set a strong JWT_SECRET in server/.env.');
  process.exit(1);
}

if (!isProduction && !isTest && env.JWT_SECRET.startsWith('development-only')) {
  console.warn('⚠️  Using a development JWT secret. Set JWT_SECRET in server/.env before deploying.');
}
