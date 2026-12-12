import { describe, expect, it } from "vitest";
import { EnvConfigError, parseAppEnv } from "@/shared/config/env";

describe("parseAppEnv fail-fast configuration validator", () => {
  const validEnv = {
    NODE_ENV: "development",
    DATABASE_URL:
      "postgresql://obsidian_user:obsidian_local_dev_password@localhost:5432/obsidian_commerce",
    NEXT_PUBLIC_ROOT_DOMAIN: "localhost:3000",
    APP_SECRET: "0123456789abcdef0123456789abcdef-super-secret",
  };

  it("parses a complete and valid environment object", () => {
    const parsed = parseAppEnv(validEnv);
    expect(parsed.NODE_ENV).toBe("development");
    expect(parsed.NEXT_PUBLIC_ROOT_DOMAIN).toBe("localhost:3000");
  });

  it("throws EnvConfigError listing missing required keys without exposing secret values", () => {
    expect(() => parseAppEnv({})).toThrowError(EnvConfigError);

    try {
      parseAppEnv({});
    } catch (err) {
      expect(err).toBeInstanceOf(EnvConfigError);
      const envErr = err as EnvConfigError;
      expect(envErr.invalidFields).toEqual(
        expect.arrayContaining([
          "DATABASE_URL",
          "NEXT_PUBLIC_ROOT_DOMAIN",
          "APP_SECRET",
        ]),
      );
    }
  });

  it("rejects non-PostgreSQL DATABASE_URL and short APP_SECRET", () => {
    const secretCandidate = "too-short-secret";
    expect(() =>
      parseAppEnv({
        ...validEnv,
        DATABASE_URL: "mysql://localhost:3306/wrong",
        APP_SECRET: secretCandidate,
      }),
    ).toThrowError(/DATABASE_URL must use postgres/);
  });
});
