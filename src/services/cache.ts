import Redis from 'ioredis';
import { config } from '../config';
import logger from '../utils/logger';
import { Token } from '../types';

export class CacheService {
  private client: Redis | null = null;
  private readonly ttl: number;
  private connectionErrorLogged: boolean = false;
  private maxRetryAttempts: number = 5;
  private retryCount: number = 0;

  constructor() {
    this.ttl = config.redis.ttl;
    // Check if Redis is disabled via environment variable
    if (process.env.REDIS_ENABLED === 'false') {
      logger.info('Redis is disabled via REDIS_ENABLED=false');
      return;
    }
    this.connect();
  }

  private connect(): void {
    try {
      this.client = new Redis({
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
        retryStrategy: (times) => {
          this.retryCount = times;
          // Stop retrying after max attempts
          if (times > this.maxRetryAttempts) {
            if (!this.connectionErrorLogged) {
              logger.warn(`Redis connection failed after ${this.maxRetryAttempts} attempts. Continuing without cache.`);
              this.connectionErrorLogged = true;
            }
            // Return null to stop retrying
            return null;
          }
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
        connectTimeout: 5000, // 5 second timeout
        lazyConnect: false,
      });

      this.client.on('connect', () => {
        logger.info('Redis connected');
        this.connectionErrorLogged = false;
        this.retryCount = 0;
      });

      this.client.on('error', (err: Error) => {
        // Only log the first error to avoid spam
        if (!this.connectionErrorLogged) {
          logger.warn(`Redis connection error: ${err.message}. Service will continue without cache.`);
          this.connectionErrorLogged = true;
        }
        // Disable client after repeated failures
        if (this.retryCount >= this.maxRetryAttempts) {
          this.client = null;
        }
      });

      this.client.on('close', () => {
        if (this.client && !this.connectionErrorLogged) {
          logger.warn('Redis connection closed. Service will continue without cache.');
        }
      });
    } catch (error) {
      if (!this.connectionErrorLogged) {
        logger.warn('Failed to initialize Redis connection:', error);
        logger.info('Service will continue without cache (graceful degradation)');
        this.connectionErrorLogged = true;
      }
      // Continue without cache (graceful degradation)
      this.client = null;
    }
  }

  /**
   * Get tokens from cache
   */
  async get(key: string): Promise<Token[] | null> {
    if (!this.client) return null;

    try {
      const data = await this.client.get(key);
      if (data) {
        return JSON.parse(data);
      }
    } catch (error) {
      logger.error(`Cache get error for key ${key}:`, error);
    }
    return null;
  }

  /**
   * Set tokens in cache
   */
  async set(key: string, tokens: Token[], ttl?: number): Promise<void> {
    if (!this.client) return;

    try {
      await this.client.setex(key, ttl || this.ttl, JSON.stringify(tokens));
    } catch (error) {
      logger.error(`Cache set error for key ${key}:`, error);
    }
  }

  /**
   * Delete from cache
   */
  async delete(key: string): Promise<void> {
    if (!this.client) return;

    try {
      await this.client.del(key);
    } catch (error) {
      logger.error(`Cache delete error for key ${key}:`, error);
    }
  }

  /**
   * Clear all cache
   */
  async clear(): Promise<void> {
    if (!this.client) return;

    try {
      await this.client.flushdb();
      logger.info('Cache cleared');
    } catch (error) {
      logger.error('Cache clear error:', error);
    }
  }

  /**
   * Check if cache is available
   */
  isAvailable(): boolean {
    return this.client !== null && this.client.status === 'ready';
  }

  /**
   * Close Redis connection
   */
  async close(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }
}

export const cacheService = new CacheService();

