import { TokenService } from '../../services/tokenService';
import { FilterOptions, SortOptions } from '../../types';

// Mock dependencies
jest.mock('../../services/aggregator');
jest.mock('../../services/cache');

describe('TokenService', () => {
  let tokenService: TokenService;

  beforeEach(() => {
    tokenService = new TokenService();
  });

  describe('applyFilters', () => {
    it('should filter by minimum volume', () => {
      const tokens = [
        { token_address: '1', volume_sol: 100, liquidity_sol: 50 } as any,
        { token_address: '2', volume_sol: 200, liquidity_sol: 50 } as any,
        { token_address: '3', volume_sol: 50, liquidity_sol: 50 } as any,
      ];

      const filters: FilterOptions = { min_volume: 100 };
      const result = (tokenService as any).applyFilters(tokens, filters);

      expect(result).toHaveLength(2);
      expect(result.every((t: any) => t.volume_sol >= 100)).toBe(true);
    });

    it('should filter by minimum liquidity', () => {
      const tokens = [
        { token_address: '1', volume_sol: 100, liquidity_sol: 100 } as any,
        { token_address: '2', volume_sol: 100, liquidity_sol: 200 } as any,
        { token_address: '3', volume_sol: 100, liquidity_sol: 50 } as any,
      ];

      const filters: FilterOptions = { min_liquidity: 100 };
      const result = (tokenService as any).applyFilters(tokens, filters);

      expect(result).toHaveLength(2);
    });

    it('should filter by protocol', () => {
      const tokens = [
        { token_address: '1', protocol: 'Raydium' } as any,
        { token_address: '2', protocol: 'Jupiter' } as any,
        { token_address: '3', protocol: 'Raydium' } as any,
      ];

      const filters: FilterOptions = { protocol: 'Raydium' };
      const result = (tokenService as any).applyFilters(tokens, filters);

      expect(result).toHaveLength(2);
      expect(result.every((t: any) => t.protocol === 'Raydium')).toBe(true);
    });
  });

  describe('applySorting', () => {
    it('should sort by volume descending', () => {
      const tokens = [
        { token_address: '1', volume_sol: 100 } as any,
        { token_address: '2', volume_sol: 300 } as any,
        { token_address: '3', volume_sol: 200 } as any,
      ];

      const sort: SortOptions = { field: 'volume_sol', order: 'desc' };
      const result = (tokenService as any).applySorting(tokens, sort);

      expect(result[0].volume_sol).toBe(300);
      expect(result[1].volume_sol).toBe(200);
      expect(result[2].volume_sol).toBe(100);
    });

    it('should sort by price change ascending', () => {
      const tokens = [
        { token_address: '1', price_1hr_change: 10 } as any,
        { token_address: '2', price_1hr_change: 30 } as any,
        { token_address: '3', price_1hr_change: 20 } as any,
      ];

      const sort: SortOptions = { field: 'price_1hr_change', order: 'asc' };
      const result = (tokenService as any).applySorting(tokens, sort);

      expect(result[0].price_1hr_change).toBe(10);
      expect(result[1].price_1hr_change).toBe(20);
      expect(result[2].price_1hr_change).toBe(30);
    });
  });

  describe('applyPagination', () => {
    it('should paginate tokens correctly', () => {
      const tokens = Array.from({ length: 50 }, (_, i) => ({
        token_address: `${i}`,
      })) as any;

      const pagination = { limit: 10, cursor: '0' };
      const result = (tokenService as any).applyPagination(tokens, pagination);

      expect(result.tokens).toHaveLength(10);
      expect(result.next_cursor).toBe('10');
    });

    it('should handle last page without next_cursor', () => {
      const tokens = Array.from({ length: 15 }, (_, i) => ({
        token_address: `${i}`,
      })) as any;

      const pagination = { limit: 10, cursor: '10' };
      const result = (tokenService as any).applyPagination(tokens, pagination);

      expect(result.tokens).toHaveLength(5);
      expect(result.next_cursor).toBeUndefined();
    });
  });
});

