import dotenv from 'dotenv';

dotenv.config();

export const config = {
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    ttl: parseInt(process.env.REDIS_TTL || '30', 10), // seconds
  },
  api: {
    dexscreener: {
      baseUrl: 'https://api.dexscreener.com',
      rateLimit: parseInt(process.env.DEXSCREENER_RATE_LIMIT || '300', 10), // per minute
    },
    jupiter: {
      baseUrl: 'https://lite-api.jup.ag',
      rateLimit: parseInt(process.env.JUPITER_RATE_LIMIT || '100', 10), // per minute
    },
  },
  updateInterval: parseInt(process.env.UPDATE_INTERVAL || '30', 10), // seconds
  logLevel: process.env.LOG_LEVEL || 'info',
};

