import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { TokenService } from './tokenService';
import { Token } from '../types';
import logger from '../utils/logger';
import { config } from '../config';

export class WebSocketService {
  private io: SocketIOServer;
  private tokenService: TokenService;
  private updateInterval: NodeJS.Timeout | null = null;

  constructor(httpServer: HTTPServer) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    });
    this.tokenService = new TokenService();
    this.setupConnectionHandlers();
  }

  private setupConnectionHandlers(): void {
    this.io.on('connection', (socket) => {
      logger.info(`Client connected: ${socket.id}`);

      // Send initial data
      this.sendInitialData(socket);

      // Handle client disconnection
      socket.on('disconnect', () => {
        logger.info(`Client disconnected: ${socket.id}`);
      });

      // Handle filter requests
      socket.on('apply_filters', async (filters: any) => {
        try {
          const result = await this.tokenService.getTokens(filters);
          socket.emit('tokens_update', result);
        } catch (error) {
          logger.error('Error applying filters:', error);
          socket.emit('error', { message: 'Failed to apply filters' });
        }
      });
    });
  }

  /**
   * Send initial token data to newly connected client
   */
  private async sendInitialData(socket: any): Promise<void> {
    try {
      const result = await this.tokenService.getTokens();
      socket.emit('tokens_initial', result);
    } catch (error) {
      logger.error('Error sending initial data:', error);
      socket.emit('error', { message: 'Failed to load initial data' });
    }
  }

  /**
   * Start periodic updates
   */
  startUpdates(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }

    this.updateInterval = setInterval(async () => {
      try {
        // Get fresh data
        const tokens = await this.tokenService.refreshTokens();
        
        // Calculate price changes and detect significant updates
        const updates = this.detectSignificantUpdates(tokens);
        
        if (updates.length > 0) {
          this.io.emit('tokens_update', {
            tokens: updates,
            timestamp: Date.now(),
          });
          logger.info(`Broadcasted ${updates.length} token updates`);
        }
      } catch (error) {
        logger.error('Error in periodic update:', error);
      }
    }, config.updateInterval * 1000);
  }

  /**
   * Detect significant price/volume changes
   */
  private detectSignificantUpdates(tokens: Token[]): Token[] {
    // For now, return all tokens
    // In production, you'd compare with previous state and only send changed ones
    return tokens.filter((token) => {
      // Filter out tokens with zero volume or very low liquidity
      return token.volume_sol > 0 && token.liquidity_sol > 0;
    });
  }

  /**
   * Stop periodic updates
   */
  stopUpdates(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  /**
   * Broadcast manual update
   */
  async broadcastUpdate(): Promise<void> {
    try {
      const tokens = await this.tokenService.refreshTokens();
      this.io.emit('tokens_update', {
        tokens,
        timestamp: Date.now(),
      });
    } catch (error) {
      logger.error('Error broadcasting update:', error);
    }
  }

  /**
   * Get connected clients count
   */
  getConnectedCount(): number {
    return this.io.sockets.sockets.size;
  }
}

