# Real-time Meme Coin Data Aggregation Service

A high-performance backend service that aggregates real-time meme coin data from multiple DEX sources (DexScreener, Jupiter) with efficient caching, WebSocket support, and intelligent token merging.

## 🚀 Features

- **Multi-Source Aggregation**: Fetches data from DexScreener and Jupiter APIs
- **Intelligent Token Merging**: Automatically deduplicates and merges tokens from different sources
- **Redis Caching**: Configurable TTL (default 30s) to reduce API calls
- **Real-time Updates**: WebSocket support for live price and volume updates
- **Rate Limiting**: Exponential backoff retry logic with rate limit handling
- **Filtering & Sorting**: Filter by time periods, volume, liquidity, protocol
- **Cursor-based Pagination**: Efficient pagination for large token lists
- **Error Handling**: Comprehensive error handling and graceful degradation

## 📋 Prerequisites

- Node.js 18+ 
- Redis (optional, service works without it but without caching)
- npm or yarn

## 🛠️ Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd EternaLabs_Intern
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file with the following content:
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Redis Configuration (optional - service works without Redis)
# Set REDIS_ENABLED=false to completely disable Redis (no connection attempts)
REDIS_ENABLED=true
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_TTL=30

# API Rate Limiting
DEXSCREENER_RATE_LIMIT=300
JUPITER_RATE_LIMIT=100
UPDATE_INTERVAL=30

# Logging
LOG_LEVEL=info
```

4. Configure environment variables in `.env` (adjust as needed)

5. Build the project:
```bash
npm run build
```

## 🚀 Running the Service

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

## 📡 API Endpoints

### GET /health
Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "cache": "connected"
}
```

### GET /api/tokens
Get tokens with optional filtering, sorting, and pagination.

**Query Parameters:**
- `limit` (number): Number of tokens per page (default: 20, max: 100)
- `cursor` (string): Pagination cursor
- `time_period` (string): Filter by time period (`1h`, `24h`, `7d`)
- `min_volume` (number): Minimum volume filter
- `min_liquidity` (number): Minimum liquidity filter
- `protocol` (string): Filter by protocol (e.g., "Raydium")
- `sort_field` (string): Field to sort by (`volume_sol`, `price_1hr_change`, `market_cap_sol`, `liquidity_sol`)
- `sort_order` (string): Sort order (`asc` or `desc`)

**Example:**
```bash
GET /api/tokens?limit=20&sort_field=volume_sol&sort_order=desc&min_volume=100
```

**Response:**
```json
{
  "success": true,
  "data": {
    "tokens": [...],
    "next_cursor": "20",
    "total": 150
  }
}
```

### GET /api/tokens/search?q={query}
Search for tokens by query string.

**Example:**
```bash
GET /api/tokens/search?q=SOL
```

### GET /api/tokens/:address
Get token by address.

**Example:**
```bash
GET /api/tokens/576P1t7XsRL4ZVj38LV2eYWxXRPguBADA8BxcNz1xo8y
```

### POST /api/tokens/refresh
Force refresh tokens (bypasses cache).

## 🔌 WebSocket API

Connect to `ws://localhost:3000` using Socket.io client.

### Events

**Client → Server:**
- `apply_filters`: Apply filters and get filtered tokens
  ```json
  {
    "min_volume": 100,
    "protocol": "Raydium"
  }
  ```

**Server → Client:**
- `tokens_initial`: Initial token data on connection
- `tokens_update`: Real-time token updates (broadcasted every 30s by default)
- `error`: Error messages

**Example Client (JavaScript):**
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:3000');

socket.on('tokens_initial', (data) => {
  console.log('Initial tokens:', data);
});

socket.on('tokens_update', (data) => {
  console.log('Token updates:', data);
});

socket.emit('apply_filters', { min_volume: 100 });
```

## 🏗️ Architecture & Design Decisions

### 1. **Service Architecture**
- **Layered Architecture**: Separation of concerns with routes → services → API clients
- **Dependency Injection**: Services are instantiated and can be easily mocked for testing
- **Error Handling**: Comprehensive error handling at each layer with graceful degradation

### 2. **Data Aggregation Strategy**
- **Multi-Source Fetching**: Parallel fetching from multiple APIs using `Promise.allSettled`
- **Intelligent Merging**: Tokens are merged by address with priority given to DexScreener (more complete data)
- **Source Tracking**: Each token tracks its source for debugging and data quality assessment

### 3. **Caching Strategy**
- **Redis Caching**: In-memory caching with configurable TTL (default 30s)
- **Cache Keys**: Structured keys based on filters and sort options
- **Graceful Degradation**: Service continues to work if Redis is unavailable
- **Cache Invalidation**: Manual refresh endpoint to bypass cache

### 4. **Rate Limiting**
- **In-Memory Rate Limiter**: Tracks API calls per source with sliding window
- **Exponential Backoff**: Retry logic with exponential backoff for failed requests
- **Per-API Limits**: Separate rate limits for each API (DexScreener: 300/min, Jupiter: 100/min)

### 5. **Real-time Updates**
- **WebSocket Server**: Socket.io for bidirectional communication
- **Periodic Updates**: Background job updates tokens every 30s (configurable)
- **Selective Broadcasting**: Only broadcasts significant updates (non-zero volume/liquidity)
- **Initial Data Load**: Sends full token list on client connection

### 6. **Pagination**
- **Cursor-based**: Efficient pagination using numeric cursors
- **Configurable Limit**: Max 100 tokens per page to prevent large payloads
- **Next Cursor**: Returns next cursor for seamless pagination

### 7. **Error Handling**
- **Retry Logic**: Automatic retries with exponential backoff
- **Graceful Degradation**: Continues operation if one API fails
- **Comprehensive Logging**: Winston logger for structured logging
- **Error Responses**: Consistent error response format

### 8. **Scalability Considerations**
- **Stateless Design**: Service can be horizontally scaled
- **Redis for Shared State**: Cache can be shared across instances
- **Efficient Data Structures**: Map-based token merging for O(1) lookups
- **Connection Pooling**: HTTP client connection reuse

## 🧪 Testing

Run tests:
```bash
npm test
```

Run tests with coverage:
```bash
npm run test:coverage
```

### Test Coverage
- Unit tests for services (aggregator, cache, token service, rate limiter)
- Integration tests for API routes
- Error handling and edge cases

## 📦 Project Structure

```
src/
├── config/           # Configuration management
├── routes/           # Express routes
├── services/         # Business logic
│   ├── apiClients/   # External API clients
│   ├── aggregator.ts # Token aggregation logic
│   ├── cache.ts      # Redis caching
│   ├── tokenService.ts # Main token service
│   ├── websocket.ts  # WebSocket service
│   └── rateLimiter.ts # Rate limiting
├── types/            # TypeScript type definitions
├── utils/            # Utility functions
│   ├── logger.ts     # Winston logger
│   └── retry.ts      # Retry logic
├── __tests__/        # Test files
└── index.ts          # Application entry point
```

## 🔧 Configuration

Key configuration options in `.env`:

- `PORT`: Server port (default: 3000)
- `REDIS_ENABLED`: Enable/disable Redis (default: true, set to 'false' to disable)
- `REDIS_HOST`: Redis host (default: localhost)
- `REDIS_PORT`: Redis port (default: 6379)
- `REDIS_TTL`: Cache TTL in seconds (default: 30)
- `UPDATE_INTERVAL`: WebSocket update interval in seconds (default: 30)
- `DEXSCREENER_RATE_LIMIT`: DexScreener API rate limit (default: 300/min)
- `JUPITER_RATE_LIMIT`: Jupiter API rate limit (default: 100/min)

## 🚢 Deployment

### Free Hosting Options

1. **Render.com**:
   - Connect GitHub repository
   - Set environment variables
   - Add Redis addon (free tier available)

2. **Railway.app**:
   - Connect GitHub repository
   - Add Redis service
   - Configure environment variables

3. **Fly.io**:
   - Deploy with `flyctl launch`
   - Add Redis with `flyctl redis create`

### Environment Variables for Production
Ensure all environment variables are set in your hosting platform.

## 📝 API Collection

Postman/Insomnia collection is available in `api-collection.json`. Import it to test all endpoints.

## 🎥 Demo Video

[Link to YouTube video demonstrating functionality]

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License

## 🔗 References

- [DexScreener API](https://docs.dexscreener.com/)
- [Jupiter API](https://station.jup.ag/docs/apis/lite-api)
- [Axiom.trade Discover Page](https://axiom.trade/discover) (Reference implementation)

