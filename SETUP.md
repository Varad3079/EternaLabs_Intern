# Setup Guide

Quick setup guide for local development.

## Quick Start

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Setup Environment**:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your configuration (Redis is optional).

3. **Start Redis** (Optional):
   ```bash
   # Using Docker
   docker run -d -p 6379:6379 redis:alpine
   
   # Or install Redis locally
   # macOS: brew install redis && brew services start redis
   # Ubuntu: sudo apt-get install redis-server && sudo systemctl start redis
   ```

4. **Run in Development**:
   ```bash
   npm run dev
   ```

5. **Build for Production**:
   ```bash
   npm run build
   npm start
   ```

6. **Run Tests**:
   ```bash
   npm test
   ```

## Testing the Service

### 1. Health Check
```bash
curl http://localhost:3000/health
```

### 2. Get Tokens
```bash
curl http://localhost:3000/api/tokens?limit=10
```

### 3. Search Tokens
```bash
curl "http://localhost:3000/api/tokens/search?q=SOL"
```

### 4. WebSocket Test
Open `http://localhost:3000/` in your browser to see the WebSocket demo client.

### 5. Using Postman/Insomnia
Import `api-collection.json` into your API client.

## Project Structure

```
.
├── src/
│   ├── config/          # Configuration
│   ├── routes/          # Express routes
│   ├── services/        # Business logic
│   │   ├── apiClients/  # External API clients
│   │   ├── aggregator.ts
│   │   ├── cache.ts
│   │   ├── tokenService.ts
│   │   ├── websocket.ts
│   │   └── rateLimiter.ts
│   ├── types/           # TypeScript types
│   ├── utils/           # Utilities
│   ├── __tests__/       # Tests
│   └── index.ts         # Entry point
├── public/              # Static files (WebSocket demo)
├── package.json
├── tsconfig.json
└── README.md
```

## Common Issues

### Redis Connection Failed
The service will work without Redis, but without caching. Check:
- Redis is running: `redis-cli ping` (should return PONG)
- Correct host/port in `.env`
- Firewall settings

### API Rate Limits
If you hit rate limits:
- Increase `UPDATE_INTERVAL` in `.env`
- Reduce concurrent requests
- Check API status

### Port Already in Use
Change `PORT` in `.env` or kill the process using the port:
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:3000 | xargs kill
```

## Development Tips

1. **Hot Reload**: `npm run dev` uses `ts-node-dev` for auto-reload
2. **Logging**: Check console for detailed logs
3. **Testing**: Run `npm test:watch` for watch mode
4. **Type Checking**: `tsc --noEmit` to check types without building

## Next Steps

- Read [README.md](README.md) for API documentation
- Check [DEPLOYMENT.md](DEPLOYMENT.md) for deployment guide
- Review test files in `src/__tests__/` for examples

