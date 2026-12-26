import { z } from "zod";

const envSchema = z.object({
  // **************************************************
  // * Core Environment Variables
  // **************************************************
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  // **************************************************
  // * Server Configuration
  // **************************************************
  API_PORT: z.coerce
    .number()
    .int()
    .positive()
    .default(4000),

  // "debug" adds every successful read, health check and live stream
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),

  API_HOST: z.string().default("0.0.0.0"),

  CORS_ORIGIN: z.string().url().default("http://localhost:3000"),

  TRUST_PROXY: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),

  // **************************************************
  // * Database Configuration
  // **************************************************
  MONGODB_URI: z
    .string()
    .url()
    .default("mongodb://localhost:27017/ember?replicaSet=rs0"),

  REDIS_URL: z
    .string()
    .url()
    .optional(),

  // **************************************************
  // * Authentication Configuration
  // **************************************************
  BETTER_AUTH_SECRET: z
    .string()
    .min(32)
    .optional(),

  BETTER_AUTH_URL: z
    .string()
    .url()
    .optional(),

  // Allows password sign-in even when it's turned off in Settings, for when the OAuth provider stops working
  FORCE_PASSWORD_SIGN_IN: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),

  // **************************************************
  // * Email Configuration
  // **************************************************
  EMAIL_TRANSPORT: z.enum(["console", "resend"]).default("console"),
  RESEND_API_KEY: z.string().startsWith("re_").optional(),
  EMAIL_FROM: z.string().default("Ember <onboarding@resend.dev>"),

  // **************************************************
  // * File Storage Configuration
  // **************************************************
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  // Relative paths resolve against the API's working directory
  STORAGE_LOCAL_DIR: z.string().default("storage"),
  // Base URL files are served from; defaults to /files on the API (proxied by the admin) for local storage
  STORAGE_PUBLIC_URL: z.string().url().optional(),

  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().default("us-east-1"),
  // Set for S3-compatible providers (R2, MinIO, Backblaze...); leave unset for AWS
  S3_ENDPOINT: z.string().url().optional(),
  // Optional: without them the AWS SDK falls back to its default credential chain (IAM roles etc.)
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),

  // **************************************************
  // * Release Information
  // **************************************************
  // Override the version read from the root package.json, e.g. when building images without it
  APP_VERSION: z.string().optional(),
  // Git commit the build came from, set by CI or the Docker build
  APP_COMMIT: z.string().optional(),

  // Only consumed by the admin seed script, which skips seeding when unset
  DEFAULT_ADMIN_EMAIL: z.string().email().optional(),
  DEFAULT_ADMIN_USERNAME: z.string().min(3).optional(),
});

export type Env = z.infer<typeof envSchema>;
type RawEnv = Record<string, string>;

export class EnvError extends Error {
  constructor(readonly issues: string[]) {
    super(`Invalid environment variables:\n${issues.map((issue) => `  - ${issue}`).join("\n")}`);
    this.name = "EnvError";
  }
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  // Treat blank entries in .env (e.g. `RESEND_API_KEY=`) as unset, and trim stray whitespace
  const raw: RawEnv = {};
  for (const [key, value] of Object.entries(source)) {
    const trimmed = value?.trim();
    if (trimmed) raw[key] = trimmed;
  }

  const result = envSchema.safeParse(raw);
  const issues = [
    ...(result.success ? [] : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`)),
    ...(result.success && result.data.EMAIL_TRANSPORT === "resend" && !result.data.RESEND_API_KEY
      ? ["RESEND_API_KEY: Required when EMAIL_TRANSPORT is \"resend\""]
      : []),
    ...(result.success && result.data.STORAGE_DRIVER === "s3"
      ? [
          ...(!result.data.S3_BUCKET ? ["S3_BUCKET: Required when STORAGE_DRIVER is \"s3\""] : []),
          ...(!result.data.STORAGE_PUBLIC_URL ? ["STORAGE_PUBLIC_URL: Required when STORAGE_DRIVER is \"s3\""] : []),
          ...(!!result.data.S3_ACCESS_KEY_ID !== !!result.data.S3_SECRET_ACCESS_KEY
            ? ["S3_ACCESS_KEY_ID: Set both S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY, or neither"]
            : []),
        ]
      : []),
  ];

  if (!result.success || issues.length > 0) {
    throw new EnvError(issues);
  }

  return Object.freeze(result.data);
}

function loadEnv(): Env {
  try {
    return parseEnv(process.env);
  } catch (error) {
    if (error instanceof EnvError) {
      console.error(`❌ ${error.message}`);
      process.exit(1);
    }
    throw error;
  }
}

export const env = loadEnv();
