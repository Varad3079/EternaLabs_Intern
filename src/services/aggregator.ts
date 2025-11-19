import { Token } from '../types';
import { DexScreenerClient } from './apiClients/dexscreener';
import { JupiterClient } from './apiClients/jupiter';
import logger from '../utils/logger';

export class TokenAggregator {
  private dexscreener: DexScreenerClient;
  private jupiter: JupiterClient;

  constructor() {
    this.dexscreener = new DexScreenerClient();
    this.jupiter = new JupiterClient();
  }

  /**
   * Fetch tokens from all sources and merge intelligently
   */
  async fetchAndAggregateTokens(query?: string): Promise<Token[]> {
    const promises: Promise<Token[]>[] = [];

    // Fetch from DexScreener (primary source with full data)
    promises.push(
      query
        ? this.dexscreener.searchTokens(query)
        : this.dexscreener.getTokenByAddress('So11111111111111111111111111111111111111112') // SOL address as fallback
          .catch(() => this.dexscreener.searchTokens('SOL'))
    );

    // Fetch from Jupiter (secondary source)
    if (query) {
      promises.push(
        this.jupiter.searchTokens(query).catch((err) => {
          logger.warn('Jupiter search failed:', err.message);
          return [];
        })
      );
    }

    const results = await Promise.allSettled(promises);
    const allTokens: Token[] = [];

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allTokens.push(...result.value);
      } else {
        logger.error('Token fetch failed:', result.reason);
      }
    }

    return this.mergeTokens(allTokens);
  }

  /**
   * Intelligently merge duplicate tokens from different sources
   * Priority: DexScreener > Jupiter (DexScreener has more complete data)
   */
  private mergeTokens(tokens: Token[]): Token[] {
    const tokenMap = new Map<string, Token>();

    for (const token of tokens) {
      const address = token.token_address.toLowerCase();
      const existing = tokenMap.get(address);

      if (!existing) {
        tokenMap.set(address, { ...token });
      } else {
        // Merge: prefer data from DexScreener, fill gaps from other sources
        if (existing.source === 'dexscreener') {
          // Keep existing (DexScreener has better data)
          continue;
        } else if (token.source === 'dexscreener') {
          // Replace with DexScreener data
          tokenMap.set(address, { ...token });
        } else {
          // Merge missing fields
          const merged: Token = {
            ...existing,
            token_name: existing.token_name || token.token_name,
            token_ticker: existing.token_ticker || token.token_ticker,
            price_sol: existing.price_sol || token.price_sol,
            market_cap_sol: existing.market_cap_sol || token.market_cap_sol,
            volume_sol: existing.volume_sol || token.volume_sol,
            liquidity_sol: existing.liquidity_sol || token.liquidity_sol,
            transaction_count: existing.transaction_count || token.transaction_count,
            price_1hr_change: existing.price_1hr_change || token.price_1hr_change,
            price_24hr_change: existing.price_24hr_change || token.price_24hr_change,
            price_7d_change: existing.price_7d_change || token.price_7d_change,
            protocol: existing.protocol || token.protocol,
            last_updated: Math.max(
              existing.last_updated || 0,
              token.last_updated || 0
            ),
          };
          tokenMap.set(address, merged);
        }
      }
    }

    return Array.from(tokenMap.values());
  }

  /**
   * Get popular tokens (simulated by fetching SOL pairs)
   */
  async getPopularTokens(): Promise<Token[]> {
    try {
      // Fetch popular tokens from DexScreener by searching for SOL pairs
      // This will return tokens that are paired with SOL
      const tokens = await this.dexscreener.searchTokens('SOL');
      return this.mergeTokens(tokens);
    } catch (error) {
      logger.error('Failed to fetch popular tokens:', error);
      // Fallback: try to get tokens by a known popular token address
      try {
        const fallbackTokens = await this.dexscreener.getTokenByAddress('So11111111111111111111111111111111111111112');
        return this.mergeTokens(fallbackTokens);
      } catch (fallbackError) {
        logger.error('Fallback token fetch also failed:', fallbackError);
        return [];
      }
    }
  }
}

