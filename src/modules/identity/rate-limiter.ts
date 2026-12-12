import { RateLimitExceededError } from "@/shared/domain/errors";

/**
 * In-memory sliding-window rate limiter protecting sensitive authentication endpoints.
 */
export class SlidingWindowRateLimiter {
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(params: { maxAttempts: number; windowMs: number }) {
    this.maxAttempts = params.maxAttempts;
    this.windowMs = params.windowMs;
  }

  /**
   * Records an attempt for `key` and throws `RateLimitExceededError` if over quota.
   */
  public consume(key: string, nowMs = Date.now()): void {
    const normalized = key.trim().toLowerCase();
    const cutoff = nowMs - this.windowMs;
    const recent = (this.buckets.get(normalized) ?? []).filter((ts) => ts > cutoff);

    if (recent.length >= this.maxAttempts) {
      const oldest = recent[0] ?? nowMs;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((oldest + this.windowMs - nowMs) / 1000),
      );
      this.buckets.set(normalized, recent);
      throw new RateLimitExceededError(retryAfterSeconds);
    }

    recent.push(nowMs);
    this.buckets.set(normalized, recent);
  }

  public reset(key: string): void {
    this.buckets.delete(key.trim().toLowerCase());
  }
}

export const loginRateLimiter = new SlidingWindowRateLimiter({
  maxAttempts: 5,
  windowMs: 15 * 60 * 1000,
});

export const passwordRecoveryRateLimiter = new SlidingWindowRateLimiter({
  maxAttempts: 4,
  windowMs: 15 * 60 * 1000,
});

export const passwordRotationRateLimiter = new SlidingWindowRateLimiter({
  maxAttempts: 5,
  windowMs: 15 * 60 * 1000,
});
