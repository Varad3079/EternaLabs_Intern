import { DexScreenerClient } from '../../../services/apiClients/dexscreener';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('DexScreenerClient', () => {
  let client: DexScreenerClient;

  beforeEach(() => {
    client = new DexScreenerClient();
    jest.clearAllMocks();
  });

  it('should transform API response correctly', async () => {
    const mockResponse = {
      data: {
        pairs: [
          {
            baseToken: {
              address: '0x123',
              name: 'Test Token',
              symbol: 'TEST',
            },
            quoteToken: {
              symbol: 'SOL',
              address: 'So11111111111111111111111111111111111111112',
            },
            priceUsd: '100',
            priceNative: '1.5',
            volume: { h24: '10000' },
            liquidity: { usd: '50000' },
            priceChange: { h24: '10', h1: '5' },
            txns: { h24: { buys: '10', sells: '5' } },
            dexId: 'Raydium',
            fdv: '1000000',
          },
        ],
      },
    };

    mockedAxios.create = jest.fn(() => mockedAxios as any);
    (mockedAxios.get as jest.Mock).mockResolvedValue(mockResponse);

    const tokens = await client.searchTokens('TEST');

    expect(tokens).toHaveLength(1);
    expect(tokens[0].token_address).toBe('0x123');
    expect(tokens[0].token_name).toBe('Test Token');
    expect(tokens[0].token_ticker).toBe('TEST');
    expect(tokens[0].source).toBe('dexscreener');
  });

  it('should handle empty response', async () => {
    const mockResponse = { data: { pairs: [] } };
    mockedAxios.create = jest.fn(() => mockedAxios as any);
    (mockedAxios.get as jest.Mock).mockResolvedValue(mockResponse);

    const tokens = await client.searchTokens('TEST');
    expect(tokens).toHaveLength(0);
  });

  it('should handle API errors', async () => {
    mockedAxios.create = jest.fn(() => mockedAxios as any);
    (mockedAxios.get as jest.Mock).mockRejectedValue(new Error('API Error'));

    await expect(client.searchTokens('TEST')).rejects.toThrow();
  });
});

