import { Router, Request, Response } from 'express';
import { TokenService } from '../services/tokenService';
import { FilterOptions, SortOptions, PaginationOptions } from '../types';
import logger from '../utils/logger';

const router = Router();
const tokenService = new TokenService();

/**
 * GET /api/tokens
 * Get tokens with optional filtering, sorting, and pagination
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const filters: FilterOptions = {
      time_period: req.query.time_period as '1h' | '24h' | '7d' | undefined,
      min_volume: req.query.min_volume ? parseFloat(req.query.min_volume as string) : undefined,
      min_liquidity: req.query.min_liquidity ? parseFloat(req.query.min_liquidity as string) : undefined,
      protocol: req.query.protocol as string | undefined,
    };

    const sort: SortOptions | undefined = req.query.sort_field
      ? {
          field: req.query.sort_field as SortOptions['field'],
          order: (req.query.sort_order as 'asc' | 'desc') || 'desc',
        }
      : undefined;

    const pagination: PaginationOptions = {
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
      cursor: req.query.cursor as string | undefined,
    };

    const result = await tokenService.getTokens(filters, sort, pagination);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    logger.error('Error fetching tokens:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tokens',
    });
  }
});

/**
 * GET /api/tokens/search
 * Search tokens by query
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const query = req.query.q as string;
    
    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Query parameter "q" is required',
      });
    }

    const tokens = await tokenService.searchTokens(query);

    res.json({
      success: true,
      data: { tokens },
    });
  } catch (error) {
    logger.error('Error searching tokens:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search tokens',
    });
  }
});

/**
 * GET /api/tokens/:address
 * Get token by address
 */
router.get('/:address', async (req: Request, res: Response) => {
  try {
    const address = req.params.address;
    const token = await tokenService.getTokenByAddress(address);

    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'Token not found',
      });
    }

    res.json({
      success: true,
      data: { token },
    });
  } catch (error) {
    logger.error('Error fetching token:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch token',
    });
  }
});

/**
 * POST /api/tokens/refresh
 * Force refresh tokens (bypass cache)
 */
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const tokens = await tokenService.refreshTokens();

    res.json({
      success: true,
      data: { tokens, message: 'Tokens refreshed successfully' },
    });
  } catch (error) {
    logger.error('Error refreshing tokens:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to refresh tokens',
    });
  }
});

export default router;

