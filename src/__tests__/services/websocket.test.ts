import { Server as HTTPServer } from 'http';
import { WebSocketService } from '../../services/websocket';
import { TokenService } from '../../services/tokenService';

jest.mock('../../services/tokenService');

describe('WebSocketService', () => {
  let httpServer: HTTPServer;
  let wsService: WebSocketService;

  beforeEach(() => {
    httpServer = new HTTPServer();
    wsService = new WebSocketService(httpServer);
  });

  afterEach(() => {
    wsService.stopUpdates();
  });

  it('should initialize WebSocket service', () => {
    expect(wsService).toBeDefined();
  });

  it('should start periodic updates', () => {
    wsService.startUpdates();
    expect(wsService.getConnectedCount()).toBe(0);
  });

  it('should stop periodic updates', () => {
    wsService.startUpdates();
    wsService.stopUpdates();
    // Should not throw
    expect(true).toBe(true);
  });

  it('should get connected clients count', () => {
    const count = wsService.getConnectedCount();
    expect(typeof count).toBe('number');
    expect(count).toBeGreaterThanOrEqual(0);
  });
});

