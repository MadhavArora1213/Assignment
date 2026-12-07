import 'dotenv/config';
import { z } from 'zod';

/**
 * Environment loading and validation.
 * Fails fast at boot so a misconfigured server never accepts traffic.
 */
const isProduction = process.env.NODE_ENV === 'production';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/ocai-awards'),
  // Blank/absent falls back to a dev-only secret; production refuses to boot on it.
  JWT_SECRET: z.preprocess(
    (v) => (v == null || v === '' ? undefined : v),
    z.string().min(16).default('dev-only-insecure-secret-change-me'),
  ),
  JWT_EXPIRES_IN: z.string().default('2h'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

if (isProduction && env.JWT_SECRET === 'dev-only-insecure-secret-change-me') {
  // eslint-disable-next-line no-console
  console.error('Refusing to start: JWT_SECRET must be set to a real secret in production.');
  process.exit(1);
}

const isTest = env.NODE_ENV === 'test';

export { env, isProduction, isTest };
