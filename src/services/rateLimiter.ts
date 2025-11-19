import logger from '../utils/logger';

interface RateLimitState {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private limits: Map<string, RateLimitState> = new Map();

  /**
   * Check if request is allowed within rate limit
   * @param key Unique identifier for the rate limit (e.g., 'dexscreener')
   * @param maxRequests Maximum requests allowed
   * @param windowMs Time window in milliseconds
   * @returns true if allowed, false if rate limited
   */
  isAllowed(key: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const state = this.limits.get(key);

    if (!state || now > state.resetTime) {
      // Reset or initialize
      this.limits.set(key, {
        count: 1,
        resetTime: now + windowMs,
      });
      return true;
    }

    if (state.count >= maxRequests) {
      logger.warn(`Rate limit exceeded for ${key}. Resets in ${Math.ceil((state.resetTime - now) / 1000)}s`);
      return false;
    }

    state.count++;
    return true;
  }

  /**
   * Wait until rate limit allows request
   */
  async waitForAllowance(key: string, maxRequests: number, windowMs: number): Promise<void> {
    while (!this.isAllowed(key, maxRequests, windowMs)) {
      const state = this.limits.get(key);
      if (state) {
        const waitTime = state.resetTime - Date.now();
        if (waitTime > 0) {
          await new Promise((resolve) => setTimeout(resolve, waitTime));
        }
      }
    }
  }

  clear(): void {
    this.limits.clear();
  }
}

export const rateLimiter = new RateLimiter();

