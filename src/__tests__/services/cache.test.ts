import { CacheService } from '../../services/cache';
import { Token } from '../../types';

describe('CacheService', () => {
  let cacheService: CacheService;

  beforeEach(() => {
    cacheService = new CacheService();
  });

  afterEach(async () => {
    await cacheService.clear();
    await cacheService.close();
  });

  it('should set and get tokens', async () => {
    const tokens: Token[] = [
      {
        token_address: '0x123',
        token_name: 'Test Token',
        token_ticker: 'TEST',
        price_sol: 0.1,
        market_cap_sol: 1000,
        volume_sol: 100,
        liquidity_sol: 500,
        transaction_count: 50,
        price_1hr_change: 10,
        protocol: 'Raydium',
      },
    ];

    await cacheService.set('test:key', tokens);
    const result = await cacheService.get('test:key');

    expect(result).toEqual(tokens);
  });

  it('should return null for non-existent key', async () => {
    const result = await cacheService.get('non:existent');
    expect(result).toBeNull();
  });

  it('should delete cached data', async () => {
    const tokens: Token[] = [];
    await cacheService.set('test:key', tokens);
    await cacheService.delete('test:key');
    const result = await cacheService.get('test:key');
    expect(result).toBeNull();
  });

  it('should handle cache unavailability gracefully', async () => {
    // If Redis is not available, operations should not throw
    const tokens: Token[] = [];
    await expect(cacheService.set('test:key', tokens)).resolves.not.toThrow();
    await expect(cacheService.get('test:key')).resolves.not.toThrow();
  });
});

