import request from 'supertest';
import express from 'express';
import tokenRoutes from '../../routes/tokens';

const app = express();
app.use(express.json());
app.use('/api/tokens', tokenRoutes);

describe('Token Routes', () => {
  it('should return tokens list', async () => {
    const response = await request(app)
      .get('/api/tokens')
      .expect(200);
    
    expect(response.body).toHaveProperty('success', true);
    expect(response.body).toHaveProperty('data');
  });

  it('should handle search query', async () => {
    const response = await request(app)
      .get('/api/tokens/search')
      .query({ q: 'SOL' })
      .expect(200);
    
    expect(response.body).toHaveProperty('success', true);
  });

  it('should return 400 for search without query', async () => {
    const response = await request(app)
      .get('/api/tokens/search')
      .expect(400);
    
    expect(response.body).toHaveProperty('success', false);
  });

  it('should handle pagination', async () => {
    const response = await request(app)
      .get('/api/tokens')
      .query({ limit: 10, cursor: '0' })
      .expect(200);
    
    expect(response.body).toHaveProperty('success', true);
    expect(response.body.data).toHaveProperty('tokens');
  });

  it('should handle filtering', async () => {
    const response = await request(app)
      .get('/api/tokens')
      .query({ min_volume: 100, protocol: 'Raydium' })
      .expect(200);
    
    expect(response.body).toHaveProperty('success', true);
  });

  it('should handle sorting', async () => {
    const response = await request(app)
      .get('/api/tokens')
      .query({ sort_field: 'volume_sol', sort_order: 'desc' })
      .expect(200);
    
    expect(response.body).toHaveProperty('success', true);
  });
});

