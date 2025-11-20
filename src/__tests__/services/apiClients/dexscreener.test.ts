import { DexScreenerClient } from '../../../services/apiClients/dexscreener';
import axios from 'axios';
import { rateLimiter } from '../../../services/rateLimiter';
import { retryWithBackoff } from '../../../utils/retry';

jest.mock('axios');
jest.mock('../../../services/rateLimiter');
jest.mock('../../../utils/retry');

const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockedRateLimiter = rateLimiter as jest.Mocked<typeof rateLimiter>;
const mockedRetryWithBackoff = retryWithBackoff as jest.MockedFunction<typeof retryWithBackoff>;

describe('DexScreenerClient', () => {
  let client: DexScreenerClient;
  let mockAxiosInstance: any;

  beforeEach(() => {
    // Mock rate limiter to resolve immediately
    (mockedRateLimiter.waitForAllowance as jest.Mock) = jest.fn().mockResolvedValue(undefined);
    
    // Mock retry to just call the function directly without delays
    mockedRetryWithBackoff.mockImplementation(async (fn) => fn());
    
    // Create a mock axios instance with get method
    mockAxiosInstance = {
      get: jest.fn(),
    };
    
    // Mock axios.create to return our mock instance
    (mockedAxios.create as jest.Mock) = jest.fn(() => mockAxiosInstance);
    
    client = new DexScreenerClient();
    jest.clearAllMocks();
  });

  afterEach(() => {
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

    mockAxiosInstance.get.mockResolvedValue(mockResponse);

    const tokens = await client.searchTokens('TEST');

    expect(tokens).toHaveLength(1);
    expect(tokens[0].token_address).toBe('0x123');
    expect(tokens[0].token_name).toBe('Test Token');
    expect(tokens[0].token_ticker).toBe('TEST');
    expect(tokens[0].source).toBe('dexscreener');
  });

  it('should handle empty response', async () => {
    const mockResponse = { data: { pairs: [] } };
    mockAxiosInstance.get.mockResolvedValue(mockResponse);

    const tokens = await client.searchTokens('TEST');
    expect(tokens).toHaveLength(0);
  });

  it('should handle API errors', async () => {
    const error = new Error('API Error');
    mockAxiosInstance.get.mockRejectedValue(error);
    // Make retry throw the error immediately
    mockedRetryWithBackoff.mockRejectedValueOnce(error);

    await expect(client.searchTokens('TEST')).rejects.toThrow('API Error');
  }, 10000); // Increase timeout to 10s to be safe
});

