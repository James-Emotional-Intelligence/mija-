import { z } from 'zod';

export const envSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']).default('production'),
  SESSION_SECRET: z.string().min(32),
  JWT_SECRET: z.string().min(32),

  // Cloudflare Bindings
  DB_HYPERDRIVE: z.custom<any>((val) => val !== undefined && typeof val === 'object', {
    message: 'Hyperdrive binding DB_HYPERDRIVE is required',
  }).optional(), // Optional locally if we fall back to direct MySQL
  PRIVATE_BUCKET: z.custom<any>((val) => val !== undefined && typeof val === 'object', {
    message: 'R2 bucket PRIVATE_BUCKET is required',
  }),
  AI_JOBS_QUEUE: z.custom<any>((val) => val !== undefined && typeof val === 'object', {
    message: 'Queue binding AI_JOBS_QUEUE is required',
  }),

  // Database Direct Connections (Local Dev / Fallback)
  MYSQL_HOST: z.string().optional(),
  MYSQL_PORT: z.string().transform((val) => (val ? parseInt(val, 10) : 3306)).optional(),
  MYSQL_DATABASE: z.string().optional(),
  MYSQL_USERNAME: z.string().optional(),
  MYSQL_PASSWORD: z.string().optional(),

  // API Secrets
  GEMINI_API_KEY: z.string().optional(),
  GOOGLE_TTS_API_KEY: z.string().optional(),
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM_ADDRESS: z.string().email().default('noreply@mija.edu.vn'),

  // SMS Configuration
  ENABLE_SMS: z.string().transform((val) => val === 'true').or(z.boolean()).default(false),
  SMS_PROVIDER: z.string().default('esms'),
  ESMS_API_KEY: z.string().optional(),
  ESMS_SECRET_KEY: z.string().optional(),
  ESMS_BRANDNAME: z.string().optional(),

  // AI & Proctoring Configuration
  ENABLE_NUTRITION: z.string().transform((val) => val === 'true').or(z.boolean()).default(true),
  ENABLE_PROCTORING: z.string().transform((val) => val === 'true').or(z.boolean()).default(true),
});

export type Env = z.infer<typeof envSchema> & {
  // Bindings types for Worker runtime
  DB_HYPERDRIVE?: {
    connectionString: string;
  };
  PRIVATE_BUCKET: R2Bucket;
  AI_JOBS_QUEUE: Queue<any>;
};

export function validateEnv(env: any): Env {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const errorDetails = result.error.format();
    console.error('Environment validation failed:', JSON.stringify(errorDetails, null, 2));
    throw new Error('Invalid environment variables configured.');
  }
  return {
    ...env,
    ...result.data
  } as Env;
}
