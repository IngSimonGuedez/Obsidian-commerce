import { z } from "zod";

/**
 * Typed error raised when required environment variables are missing or invalid at startup.
 */
export class EnvConfigError extends Error {
  public readonly invalidFields: string[];

  constructor(invalidFields: string[], detailMessage: string) {
    super(
      `Invalid environment configuration for [${invalidFields.join(", ")}]: ${detailMessage}`,
    );
    this.name = "EnvConfigError";
    this.invalidFields = invalidFields;
  }
}

const appEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string({ required_error: "DATABASE_URL is required" })
    .min(1, "DATABASE_URL cannot be empty")
    .refine(
      (val) => val.startsWith("postgres://") || val.startsWith("postgresql://"),
      "DATABASE_URL must use postgres:// or postgresql:// scheme",
    ),
  NEXT_PUBLIC_ROOT_DOMAIN: z
    .string({ required_error: "NEXT_PUBLIC_ROOT_DOMAIN is required" })
    .min(3, "NEXT_PUBLIC_ROOT_DOMAIN must be a valid host (e.g. localhost:3000)"),
  APP_SECRET: z
    .string({ required_error: "APP_SECRET is required" })
    .min(32, "APP_SECRET must contain at least 32 characters"),
});

export type AppEnv = z.infer<typeof appEnvSchema>;

/**
 * Validates and parses application environment variables using a fail-fast contract.
 * Never logs raw secret values on failure.
 */
export function parseAppEnv(source: Record<string, string | undefined>): AppEnv {
  const result = appEnvSchema.safeParse(source);
  if (!result.success) {
    const fields = Array.from(
      new Set(
        result.error.issues.map((issue) => issue.path.join(".") || "root"),
      ),
    );
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new EnvConfigError(fields, details);
  }
  return result.data;
}
