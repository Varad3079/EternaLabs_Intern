import axios, { AxiosInstance } from 'axios';
import { Token } from '../../types';
import { config } from '../../config';
import { retryWithBackoff } from '../../utils/retry';
import { rateLimiter } from '../rateLimiter';
import logger from '../../utils/logger';

export class DexScreenerClient {
  private client: AxiosInstance;
  private readonly rateLimitKey = 'dexscreener';
  private readonly windowMs = 60000; // 1 minute

  constructor() {
    this.client = axios.create({
      baseURL: config.api.dexscreener.baseUrl,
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
      config.api.dexscreener.rateLimit,
      this.windowMs
    );

    try {
      const response = await retryWithBackoff(async () => {
        return await this.client.get('/latest/dex/search', {
          params: { q: query },
        });
      });

      return this.transformResponse(response.data);
    } catch (error) {
      logger.error('DexScreener search error:', error);
      throw error;
    }
  }

  /**
   * Get token data by address
   */
  async getTokenByAddress(address: string): Promise<Token[]> {
    await rateLimiter.waitForAllowance(
      this.rateLimitKey,
      config.api.dexscreener.rateLimit,
      this.windowMs
    );

    try {
      const response = await retryWithBackoff(async () => {
        return await this.client.get(`/latest/dex/tokens/${address}`);
      });

      return this.transformResponse(response.data);
    } catch (error) {
      logger.error('DexScreener token fetch error:', error);
      throw error;
    }
  }

  /**
   * Transform DexScreener API response to our Token format
   */
  private transformResponse(data: any): Token[] {
    if (!data?.pairs || !Array.isArray(data.pairs)) {
      return [];
    }

    const tokens: Token[] = [];
    const tokenMap = new Map<string, any>();

    // Aggregate pairs by token address
    for (const pair of data.pairs) {
      const baseToken = pair.baseToken;
      const quoteToken = pair.quoteToken;
      
      // Focus on SOL pairs
      if (quoteToken?.symbol === 'SOL' || quoteToken?.address === 'So11111111111111111111111111111111111111112') {
        const address = baseToken?.address;
        if (!address) continue;

        if (!tokenMap.has(address)) {
          tokenMap.set(address, {
            pairs: [],
            baseToken,
          });
        }
        tokenMap.get(address).pairs.push(pair);
      }
    }

    // Convert to Token format
    for (const [address, data] of tokenMap.entries()) {
      // Use the pair with highest liquidity
      const bestPair = data.pairs.reduce((best: any, current: any) => {
        return (!best || (current.liquidity?.usd || 0) > (best.liquidity?.usd || 0)) ? current : best;
      }, null);

      if (!bestPair) continue;

      const priceUsd = parseFloat(bestPair.priceUsd || '0');
      const solPrice = parseFloat(bestPair.priceNative || '0'); // Price in SOL
      const volume24h = parseFloat(bestPair.volume?.h24 || '0');
      const liquidity = parseFloat(bestPair.liquidity?.usd || '0');
      const priceChange24h = parseFloat(bestPair.priceChange?.h24 || '0');

      // Convert USD values to SOL (approximate, using 1 SOL = $100 as fallback)
      const solPriceUsd = 100; // This should ideally come from a price feed
      const volumeSol = volume24h / solPriceUsd;
      const liquiditySol = liquidity / solPriceUsd;
      const marketCapSol = solPrice * parseFloat(bestPair.fdv || '0') / solPriceUsd;

      tokens.push({
        token_address: address,
        token_name: data.baseToken.name || 'Unknown',
        token_ticker: data.baseToken.symbol || 'UNKNOWN',
        price_sol: solPrice,
        market_cap_sol: marketCapSol,
        volume_sol: volumeSol,
        liquidity_sol: liquiditySol,
        transaction_count: parseInt(bestPair.txns?.h24?.buys || '0') + parseInt(bestPair.txns?.h24?.sells || '0'),
        price_1hr_change: parseFloat(bestPair.priceChange?.h1 || '0'),
        price_24hr_change: priceChange24h,
        price_7d_change: parseFloat(bestPair.priceChange?.h7 || '0'),
        protocol: bestPair.dexId || 'Unknown',
        source: 'dexscreener',
        last_updated: Date.now(),
      });
    }

    return tokens;
  }
}

