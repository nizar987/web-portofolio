import { HttpException, HttpStatus } from "@nestjs/common";

/**
 * Fixed-window counter per key (usually the client IP).
 * shortcut: in-memory, so it resets on restart and is per instance; move to Redis if the API scales out.
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly message: string
  ) {}

  /** Throws 429 when the key is over the limit; otherwise does nothing. */
  assertAllowed(key: string, now = Date.now()): void {
    if (this.recent(key, now).length >= this.limit) throw new HttpException(this.message, HttpStatus.TOO_MANY_REQUESTS);
  }

  record(key: string, now = Date.now()): void {
    this.hits.set(key, [...this.recent(key, now), now]);
  }

  /** assertAllowed + record, for limits that count every attempt. */
  consume(key: string, now = Date.now()): void {
    this.assertAllowed(key, now);
    this.record(key, now);
  }

  reset(key: string): void {
    this.hits.delete(key);
  }

  private recent(key: string, now: number): number[] {
    return (this.hits.get(key) ?? []).filter((time) => now - time < this.windowMs);
  }
}
