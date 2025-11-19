import { TokenAggregator } from '../../services/aggregator';
import { Token } from '../../types';

// Mock the API clients
jest.mock('../../services/apiClients/dexscreener');
jest.mock('../../services/apiClients/jupiter');

describe('TokenAggregator', () => {
  let aggregator: TokenAggregator;

  beforeEach(() => {
    aggregator = new TokenAggregator();
  });

  describe('mergeTokens', () => {
    it('should merge tokens from different sources', async () => {
      const mockTokens: Token[] = [
        {
          token_address: '0x123',
          token_name: 'Token A',
          token_ticker: 'TKA',
          price_sol: 0.1,
          market_cap_sol: 1000,
          volume_sol: 100,
          liquidity_sol: 500,
          transaction_count: 50,
          price_1hr_change: 10,
          protocol: 'Raydium',
          source: 'dexscreener',
        },
        {
          token_address: '0x123',
          token_name: 'Token A',
          token_ticker: 'TKA',
          price_sol: 0.1,
          market_cap_sol: 0,
          volume_sol: 0,
          liquidity_sol: 0,
          transaction_count: 0,
          price_1hr_change: 0,
          protocol: 'Jupiter',
          source: 'jupiter',
        },
      ];

      // Access private method via reflection for testing
      const result = (aggregator as any).mergeTokens(mockTokens);
      
      expect(result).toHaveLength(1);
      expect(result[0].source).toBe('dexscreener'); // Should prefer DexScreener
      expect(result[0].protocol).toBe('Raydium');
    });

    it('should handle empty token array', async () => {
      const result = (aggregator as any).mergeTokens([]);
      expect(result).toHaveLength(0);
    });

    it('should not merge tokens with different addresses', async () => {
      const mockTokens: Token[] = [
        {
          token_address: '0x123',
          token_name: 'Token A',
          token_ticker: 'TKA',
          price_sol: 0.1,
          market_cap_sol: 1000,
          volume_sol: 100,
          liquidity_sol: 500,
          transaction_count: 50,
          price_1hr_change: 10,
          protocol: 'Raydium',
          source: 'dexscreener',
        },
        {
          token_address: '0x456',
          token_name: 'Token B',
          token_ticker: 'TKB',
          price_sol: 0.2,
          market_cap_sol: 2000,
          volume_sol: 200,
          liquidity_sol: 600,
          transaction_count: 60,
          price_1hr_change: 20,
          protocol: 'Jupiter',
          source: 'jupiter',
        },
      ];

      const result = (aggregator as any).mergeTokens(mockTokens);
      expect(result).toHaveLength(2);
    });
  });
});

