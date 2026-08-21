import { stompService, RoomStateEvent, QuestionBroadcastEvent, ScoreboardBroadcastEvent } from './stomp.service';

type EventCallback = (data: any) => void;

/**
 * Event-Driven WebSocket Service Facade
 * Provides backward compatibility for `wsService.on()` and `wsService.send()`
 * while using the robust STOMP client under the hood.
 */
export class WebSocketServiceFacade {
  private listeners: Map<string, Set<EventCallback>> = new Map();
  public stomp = stompService;

  on(eventName: string, callback: EventCallback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }
    this.listeners.get(eventName)!.add(callback);

    return () => {
      this.listeners.get(eventName)?.delete(callback);
    };
  }

  emit(eventName: string, data: any) {
    const callbacks = this.listeners.get(eventName);
    if (callbacks) {
      callbacks.forEach((cb) => cb(data));
    }
  }

  send(eventName: string, data: any) {
    if (!data) return;
    const roomCode = typeof data === 'string' ? data : (data.roomCode || data.code || data.roomId);

    if ((eventName === 'room:player_ready' || eventName === 'ready') && roomCode) {
      this.stomp.sendReady(roomCode);
    } else if ((eventName === 'room:started' || eventName === 'start') && roomCode) {
      this.stomp.startGame(roomCode);
    } else if ((eventName === 'room:answer' || eventName === 'answer') && roomCode) {
      this.stomp.submitAnswer(roomCode, data.answerId || null);
    }
  }

  private activeRoomSubCleanup: (() => void) | null = null;

  /**
   * Subscribe to STOMP room topics and bridge incoming messages to local event listeners
   */
  subscribeToRoom(roomCode: string): () => void {
    if (this.activeRoomSubCleanup) {
      this.activeRoomSubCleanup();
      this.activeRoomSubCleanup = null;
    }

    this.stomp.connect();

    const unsub = this.stomp.subscribeToRoom(roomCode, {
      onStateUpdate: (event: RoomStateEvent) => {
        this.emit('room:state', event);
        if (event.type === 'PLAYER_JOINED') this.emit('room:player_joined', event.payload);
        if (event.type === 'PLAYER_LEFT') this.emit('room:player_left', event.payload);
        if (event.type === 'PLAYER_READY') this.emit('room:player_ready', event.payload);
        if (event.type === 'GAME_STARTED') this.emit('room:started', event.payload);
        if (event.type === 'ROOM_DISBANDED') this.emit('room:disbanded', event.payload);
      },
      onQuestion: (questionEvent: QuestionBroadcastEvent) => {
        this.emit('game:question', questionEvent);
      },
      onScores: (scoreEvent: ScoreboardBroadcastEvent) => {
        this.emit('game:scores', scoreEvent);
      },
      onError: (err: string) => {
        this.emit('room:error', err);
      },
    });

    this.activeRoomSubCleanup = unsub;

    return () => {
      unsub();
      if (this.activeRoomSubCleanup === unsub) {
        this.activeRoomSubCleanup = null;
      }
    };
  }

  connect(url?: string) {
    // Managed via the session-authenticated STOMP connection.
  }

  disconnect() {
    this.stomp.disconnect();
    this.listeners.clear();
  }
}

export const wsService = new WebSocketServiceFacade();
export * from './stomp.service';
