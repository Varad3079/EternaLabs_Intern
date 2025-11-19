# Deployment Guide

This guide covers deploying the Meme Coin Aggregator service to various free hosting platforms.

## Prerequisites

- GitHub repository with your code
- Account on hosting platform
- Redis instance (can use free tier)

## Option 1: Render.com (Recommended)

### Steps:

1. **Create Account**: Sign up at [render.com](https://render.com)

2. **Create Web Service**:
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select the repository and branch

3. **Configure Service**:
   - **Name**: `meme-coin-aggregator`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Plan**: Free tier

4. **Add Redis**:
   - Click "New +" → "Redis"
   - Name: `meme-coin-redis`
   - Plan: Free tier
   - Copy the Internal Redis URL

5. **Set Environment Variables**:
   ```
   PORT=10000
   NODE_ENV=production
   REDIS_HOST=<from Redis service>
   REDIS_PORT=6379
   REDIS_PASSWORD=<from Redis service>
   REDIS_TTL=30
   UPDATE_INTERVAL=30
   LOG_LEVEL=info
   ```

6. **Deploy**: Click "Create Web Service"

Your service will be available at: `https://meme-coin-aggregator.onrender.com`

## Option 2: Railway.app

### Steps:

1. **Create Account**: Sign up at [railway.app](https://railway.app)

2. **Create Project**:
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository

3. **Add Redis Service**:
   - Click "+ New"
   - Select "Redis"
   - This creates a Redis instance automatically

4. **Configure Environment Variables**:
   - Go to your service → Variables
   - Add:
     ```
     PORT=3000
     NODE_ENV=production
     REDIS_HOST=${{Redis.REDIS_HOST}}
     REDIS_PORT=${{Redis.REDIS_PORT}}
     REDIS_PASSWORD=${{Redis.REDIS_PASSWORD}}
     REDIS_TTL=30
     UPDATE_INTERVAL=30
     LOG_LEVEL=info
     ```

5. **Deploy**: Railway auto-deploys on push

Your service will be available at: `https://<your-project>.railway.app`

## Option 3: Fly.io

### Steps:

1. **Install Fly CLI**:
   ```bash
   curl -L https://fly.io/install.sh | sh
   ```

2. **Login**:
   ```bash
   fly auth login
   ```

3. **Create App**:
   ```bash
   fly launch
   ```

4. **Create Redis**:
   ```bash
   fly redis create
   ```

5. **Set Secrets**:
   ```bash
   fly secrets set REDIS_HOST=<redis-host>
   fly secrets set REDIS_PORT=6379
   fly secrets set REDIS_PASSWORD=<redis-password>
   ```

6. **Deploy**:
   ```bash
   fly deploy
   ```

## Option 4: Heroku (Free tier limited)

### Steps:

1. **Install Heroku CLI**

2. **Login**:
   ```bash
   heroku login
   ```

3. **Create App**:
   ```bash
   heroku create meme-coin-aggregator
   ```

4. **Add Redis Addon**:
   ```bash
   heroku addons:create heroku-redis:mini
   ```

5. **Set Config Vars**:
   ```bash
   heroku config:set NODE_ENV=production
   heroku config:set REDIS_TTL=30
   ```

6. **Deploy**:
   ```bash
   git push heroku main
   ```

## Environment Variables Summary

Required for all platforms:

```env
PORT=3000                    # Port (usually auto-set by platform)
NODE_ENV=production          # Environment
REDIS_HOST=localhost         # Redis host (from Redis service)
REDIS_PORT=6379              # Redis port
REDIS_PASSWORD=              # Redis password (if required)
REDIS_TTL=30                 # Cache TTL in seconds
UPDATE_INTERVAL=30           # WebSocket update interval
LOG_LEVEL=info               # Logging level
```

## Post-Deployment Checklist

- [ ] Service is accessible via HTTPS
- [ ] Health endpoint returns 200: `/health`
- [ ] API endpoints work: `/api/tokens`
- [ ] WebSocket connection works (test with `public/index.html`)
- [ ] Redis is connected (check logs)
- [ ] Environment variables are set correctly

## Testing Deployment

1. **Health Check**:
   ```bash
   curl https://your-service-url/health
   ```

2. **Get Tokens**:
   ```bash
   curl https://your-service-url/api/tokens?limit=10
   ```

3. **WebSocket Test**:
   - Open `https://your-service-url/` in browser
   - Should see WebSocket connection status
   - Should receive token updates

## Troubleshooting

### Service won't start
- Check build logs for errors
- Verify Node.js version (18+)
- Check environment variables

### Redis connection fails
- Verify Redis credentials
- Check Redis service is running
- Service will work without Redis (degraded mode)

### WebSocket not working
- Verify CORS settings
- Check firewall/network settings
- Test with browser console

### Rate limiting issues
- Adjust `DEXSCREENER_RATE_LIMIT` and `JUPITER_RATE_LIMIT`
- Increase `UPDATE_INTERVAL` to reduce API calls

## Monitoring

- Check application logs regularly
- Monitor Redis memory usage
- Track API rate limit usage
- Monitor response times

## Cost Considerations

- **Render.com**: Free tier with limitations (spins down after inactivity)
- **Railway.app**: Free tier with $5 credit/month
- **Fly.io**: Free tier with limited resources
- **Heroku**: No longer offers free tier

Choose based on your needs and traffic expectations.

