/**
 * Event-Driven WebSocket Service Abstraction
 * Handles lobby and game room synchronization
 */

type EventCallback = (data: any) => void;

export class WebSocketService {
  private socket: WebSocket | null = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private isConnected = false;

  connect(url: string) {
    if (this.socket) return;

    try {
      this.socket = new WebSocket(url);

      this.socket.onopen = () => {
        this.isConnected = true;
        this.emitLocal('connection:status', { connected: true });
      };

      this.socket.onmessage = (event) => {
        try {
          const { eventName, data } = JSON.parse(event.data);
          this.emitLocal(eventName, data);
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      this.socket.onclose = () => {
        this.isConnected = false;
        this.socket = null;
        this.emitLocal('connection:status', { connected: false });
      };

      this.socket.onerror = (error) => {
        this.emitLocal('connection:error', error);
      };
    } catch (err) {
      console.warn('WebSocket connection fallback to mock mode:', err);
    }
  }

  on(eventName: string, callback: EventCallback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName)!.add(callback);

    return () => {
      this.listeners.get(eventName)?.delete(callback);
    };
  }

  send(eventName: string, data: unknown) {
    if (this.socket && this.isConnected) {
      this.socket.send(JSON.stringify({ eventName, data }));
    }
  }

  private emitLocal(eventName: string, data: any) {
    const callbacks = this.listeners.get(eventName);
    if (callbacks) {
      callbacks.forEach((cb) => cb(data));
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.listeners.clear();
  }
}

export const wsService = new WebSocketService();
