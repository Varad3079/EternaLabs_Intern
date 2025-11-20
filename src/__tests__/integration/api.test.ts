import request from 'supertest';
import express from 'express';
import cors from 'cors';
import tokenRoutes from '../../routes/tokens';
import { cacheService } from '../../services/cache';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/tokens', tokenRoutes);

// Health check route (matching the main app)
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    cache: cacheService.isAvailable() ? 'connected' : 'disconnected',
  });
});

describe('API Integration Tests', () => {
  it('should return health check', async () => {
    const response = await request(app)
      .get('/health')
      .expect(200);
    
    expect(response.body).toHaveProperty('status', 'ok');
  });

  it('should handle invalid token address', async () => {
    const response = await request(app)
      .get('/api/tokens/invalid-address')
      .expect(404);
    
    expect(response.body).toHaveProperty('success', false);
  });

  it('should handle search with special characters', async () => {
    const response = await request(app)
      .get('/api/tokens/search')
      .query({ q: 'SOL/USD' })
      .expect(200);
    
    expect(response.body).toHaveProperty('success', true);
  });

  it('should handle large limit values', async () => {
    const response = await request(app)
      .get('/api/tokens')
      .query({ limit: 1000 }) // Should be capped at 100
      .expect(200);
    
    expect(response.body).toHaveProperty('success', true);
    if (response.body.data.tokens) {
      expect(response.body.data.tokens.length).toBeLessThanOrEqual(100);
    }
  });

  it('should handle invalid sort field', async () => {
    const response = await request(app)
      .get('/api/tokens')
      .query({ sort_field: 'invalid_field', sort_order: 'desc' })
      .expect(200);
    
    // Should still return data, just without sorting
    expect(response.body).toHaveProperty('success', true);
  });
});

