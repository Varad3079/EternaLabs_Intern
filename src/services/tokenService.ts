import { Token, FilterOptions, SortOptions, PaginationOptions } from '../types';
import { TokenAggregator } from './aggregator';
import { cacheService } from './cache';
import logger from '../utils/logger';

export class TokenService {
  private aggregator: TokenAggregator;
  private cachePrefix = 'tokens:';

  constructor() {
    this.aggregator = new TokenAggregator();
  }

  /**
   * Get tokens with caching, filtering, sorting, and pagination
   */
  async getTokens(
    filterOptions?: FilterOptions,
    sortOptions?: SortOptions,
    paginationOptions?: PaginationOptions
  ): Promise<{ tokens: Token[]; next_cursor?: string; total: number }> {
    const cacheKey = this.buildCacheKey(filterOptions, sortOptions);
    
    // Try cache first
    let tokens = await cacheService.get(cacheKey);
    
    if (!tokens) {
      // Fetch fresh data
      tokens = await this.aggregator.getPopularTokens();
      
      // Cache the raw data
      await cacheService.set(cacheKey, tokens);
    }

    // Apply filters
    let filtered = this.applyFilters(tokens, filterOptions);

    // Apply sorting
    if (sortOptions) {
      filtered = this.applySorting(filtered, sortOptions);
    }

    // Apply pagination
    const { tokens: paginatedTokens, next_cursor } = this.applyPagination(
      filtered,
      paginationOptions
    );

    return {
      tokens: paginatedTokens,
      next_cursor,
      total: filtered.length,
    };
  }

  /**
   * Search tokens by query
   */
  async searchTokens(query: string): Promise<Token[]> {
    const cacheKey = `${this.cachePrefix}search:${query.toLowerCase()}`;
    
    let tokens = await cacheService.get(cacheKey);
    
    if (!tokens) {
      tokens = await this.aggregator.fetchAndAggregateTokens(query);
      await cacheService.set(cacheKey, tokens);
    }

    return tokens;
  }

  /**
   * Get token by address
   */
  async getTokenByAddress(address: string): Promise<Token | null> {
    const cacheKey = `${this.cachePrefix}address:${address.toLowerCase()}`;
    
    let tokens = await cacheService.get(cacheKey);
    
    if (!tokens || tokens.length === 0) {
      tokens = await this.aggregator.fetchAndAggregateTokens(address);
      if (tokens.length > 0) {
        await cacheService.set(cacheKey, tokens);
      }
    }

    return tokens.length > 0 ? tokens[0] : null;
  }

  /**
   * Refresh tokens (bypass cache)
   */
  async refreshTokens(): Promise<Token[]> {
    const tokens = await this.aggregator.getPopularTokens();
    // Update cache
    await cacheService.set(`${this.cachePrefix}popular`, tokens);
    return tokens;
  }

  /**
   * Apply filters to tokens
   */
  private applyFilters(tokens: Token[], filters?: FilterOptions): Token[] {
    if (!filters) return tokens;

    return tokens.filter((token) => {
      if (filters.min_volume !== undefined && token.volume_sol < filters.min_volume) {
        return false;
      }
      if (filters.min_liquidity !== undefined && token.liquidity_sol < filters.min_liquidity) {
        return false;
      }
      if (filters.protocol && token.protocol !== filters.protocol) {
        return false;
      }
      return true;
    });
  }

  /**
   * Apply sorting to tokens
   */
  private applySorting(tokens: Token[], sort: SortOptions): Token[] {
    const sorted = [...tokens];
    
    sorted.sort((a, b) => {
      let aValue = a[sort.field] || 0;
      let bValue = b[sort.field] || 0;

      if (sort.order === 'asc') {
        return aValue - bValue;
      } else {
        return bValue - aValue;
      }
    });

    return sorted;
  }

  /**
   * Apply cursor-based pagination
   */
  private applyPagination(
    tokens: Token[],
    pagination?: PaginationOptions
  ): { tokens: Token[]; next_cursor?: string } {
    if (!pagination || !pagination.limit) {
      return { tokens };
    }

    const limit = Math.min(pagination.limit, 100); // Max 100 per page
    let startIndex = 0;

    if (pagination.cursor) {
      const cursorIndex = parseInt(pagination.cursor, 10);
      if (!isNaN(cursorIndex) && cursorIndex >= 0) {
        startIndex = cursorIndex;
      }
    }

    const endIndex = startIndex + limit;
    const paginatedTokens = tokens.slice(startIndex, endIndex);
    const next_cursor = endIndex < tokens.length ? endIndex.toString() : undefined;

    return { tokens: paginatedTokens, next_cursor };
  }

  /**
   * Build cache key from options
   */
  private buildCacheKey(
    filters?: FilterOptions,
    sort?: SortOptions
  ): string {
    const parts = [this.cachePrefix, 'popular'];
    
    if (filters) {
      if (filters.time_period) parts.push(`tp:${filters.time_period}`);
      if (filters.min_volume) parts.push(`mv:${filters.min_volume}`);
      if (filters.min_liquidity) parts.push(`ml:${filters.min_liquidity}`);
      if (filters.protocol) parts.push(`p:${filters.protocol}`);
    }
    
    if (sort) {
      parts.push(`sort:${sort.field}:${sort.order}`);
    }

    return parts.join(':');
  }
}

