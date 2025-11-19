import { rateLimiter } from '../../services/rateLimiter';

describe('RateLimiter', () => {
  beforeEach(() => {
    rateLimiter.clear();
  });

  it('should allow requests within limit', () => {
    const key = 'test';
    const maxRequests = 10;
    const windowMs = 60000;

    for (let i = 0; i < maxRequests; i++) {
      expect(rateLimiter.isAllowed(key, maxRequests, windowMs)).toBe(true);
    }
  });

  it('should block requests exceeding limit', () => {
    const key = 'test';
    const maxRequests = 5;
    const windowMs = 60000;

    // Make maxRequests
    for (let i = 0; i < maxRequests; i++) {
      rateLimiter.isAllowed(key, maxRequests, windowMs);
    }

    // Next request should be blocked
    expect(rateLimiter.isAllowed(key, maxRequests, windowMs)).toBe(false);
  });

  it('should reset after window expires', async () => {
    const key = 'test';
    const maxRequests = 2;
    const windowMs = 100; // 100ms window

    // Exhaust limit
    rateLimiter.isAllowed(key, maxRequests, windowMs);
    rateLimiter.isAllowed(key, maxRequests, windowMs);
    expect(rateLimiter.isAllowed(key, maxRequests, windowMs)).toBe(false);

    // Wait for window to expire
    await new Promise(resolve => setTimeout(resolve, 150));

    // Should be allowed again
    expect(rateLimiter.isAllowed(key, maxRequests, windowMs)).toBe(true);
  });
});

