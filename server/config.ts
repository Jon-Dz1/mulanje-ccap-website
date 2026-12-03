import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  MAIN_ADMIN_EMAIL: z.string().trim().transform((value) => value.toLowerCase()).default(process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase() ?? ""),
  /** Comma-separated browser origins allowed to call the API with credentials */
  FRONTEND_ORIGINS: z.string().default("http://localhost:5173"),
  /** Minimum 32 characters in production */
  SESSION_SECRET: z.string().min(16),
  TRUST_PROXY: z.coerce.boolean().default(false),
  MEDIA_STORAGE_DIR: z.string().default("server/uploads"),
  MEDIA_PUBLIC_BASE_URL: z.string().default(""),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  SMTP_USER: z.string().default(""),
  SMTP_PASSWORD: z.string().default(""),
  SMTP_FROM: z.string().default(""),
  SECURITY_ALERT_EMAIL: z.string().email().or(z.literal("")).default(""),
  SECURITY_ALERT_THRESHOLD: z.coerce.number().int().min(2).max(100).default(3),
  SECURITY_ALERT_WINDOW_MINUTES: z.coerce.number().int().min(1).max(1440).default(7),
  OPENAI_API_KEY: z.string().default(""),
  OPENAI_TRANSLATION_MODEL: z.string().default("gpt-4o-mini"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;

export function parseOrigins(): string[] {
  return config.FRONTEND_ORIGINS.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export const isProd = config.NODE_ENV === "production";
