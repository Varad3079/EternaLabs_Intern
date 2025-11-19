import axios, { AxiosInstance } from 'axios';
import { Token } from '../../types';
import { config } from '../../config';
import { retryWithBackoff } from '../../utils/retry';
import { rateLimiter } from '../rateLimiter';
import logger from '../../utils/logger';

export class JupiterClient {
  private client: AxiosInstance;
  private readonly rateLimitKey = 'jupiter';
  private readonly windowMs = 60000; // 1 minute

  constructor() {
    this.client = axios.create({
      baseURL: config.api.jupiter.baseUrl,
      timeout: 10000,
      headers: {
        'Accept': 'application/json',
      },
    });
  }

  /**
   * Search for tokens by query
   */
  async searchTokens(query: string): Promise<Token[]> {
    await rateLimiter.waitForAllowance(
      this.rateLimitKey,
      config.api.jupiter.rateLimit,
      this.windowMs
    );

    try {
      const response = await retryWithBackoff(async () => {
        return await this.client.get('/tokens/v2/search', {
          params: { query },
        });
      });

      return this.transformResponse(response.data);
    } catch (error) {
      logger.error('Jupiter search error:', error);
      throw error;
    }
  }

  /**
   * Transform Jupiter API response to our Token format
   */
  private transformResponse(data: any): Token[] {
    if (!data?.tokens || !Array.isArray(data.tokens)) {
      return [];
    }

    const tokens: Token[] = [];

    for (const token of data.tokens) {
      // Jupiter provides basic token info, but not all metrics
      // We'll create a basic token entry
      tokens.push({
        token_address: token.address || '',
        token_name: token.name || 'Unknown',
        token_ticker: token.symbol || 'UNKNOWN',
        price_sol: token.price || 0,
        market_cap_sol: 0, // Not available from Jupiter
        volume_sol: 0, // Not available from Jupiter
        liquidity_sol: 0, // Not available from Jupiter
        transaction_count: 0,
        price_1hr_change: 0,
        price_24hr_change: 0,
        price_7d_change: 0,
        protocol: 'Jupiter',
        source: 'jupiter',
        last_updated: Date.now(),
      });
    }

    return tokens;
  }
}

