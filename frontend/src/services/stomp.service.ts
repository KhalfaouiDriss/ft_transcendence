import { Client, StompSubscription } from '@stomp/stompjs';

export interface RoomStateEvent {
  type: 'PLAYER_JOINED' | 'PLAYER_LEFT' | 'PLAYER_READY' | 'GAME_STARTED' | 'GAME_FINISHED' | 'ROOM_DISBANDED' | 'ERROR';
  roomCode: string;
  payload: any;
  timestamp: string;
}

export interface QuestionBroadcastEvent {
  questionIndex: number;
  totalQuestions: number;
  question: {
    id: string;
    content: string;
    answers: Array<{ id: string; content: string }>;
  };
  timeRemainingSeconds: number;
}

export interface ScoreboardBroadcastEvent {
  questionIndex: number;
  correctAnswerId: string | null;
  correctAnswerContent: string | null;
  playerScores: Array<{
    userId: string;
    nickname: string;
    avatarUrl: string | null;
    score: number;
  }>;
  isFinal: boolean;
}

export interface AnswerReceiptEvent {
  isCorrect: boolean;
  pointsEarned: number;
  correctAnswerId: string | null;
  correctAnswerContent: string | null;
  userTotalScore: number;
  isGameFinished: boolean;
}

export interface RoomSubscriptions {
  onStateUpdate?: (data: RoomStateEvent) => void;
  onQuestion?: (data: QuestionBroadcastEvent) => void;
  onScores?: (data: ScoreboardBroadcastEvent) => void;
  onAnswerReceipt?: (data: AnswerReceiptEvent) => void;
  onError?: (errorMessage: string) => void;
}

export class QuizStompService {
  private client: Client | null = null;
  private isConnected = false;
  private onConnectCallbacks: Array<() => void> = [];
  private activeSubscriptions = new Map<string, () => void>();
  private subscriptionCounter = 0;

  connect(onConnected?: () => void, onError?: (err: any) => void) {
    if (onConnected) {
      if (this.isConnected) {
        onConnected();
      } else {
        this.onConnectCallbacks.push(onConnected);
      }
    }

    if (this.client) {
      if (!this.client.active) {
        this.client.activate();
      }
      return;
    }

    const getWsUrl = (): string => {
      if (import.meta.env.VITE_WS_URL) {
        // The backend exposes a native STOMP WebSocket endpoint at /ws.
        // Accept HTTP(S) configuration for convenience, but give STOMP the
        // corresponding WebSocket scheme.
        return import.meta.env.VITE_WS_URL
          .replace(/^http:/, 'ws:')
          .replace(/^https:/, 'wss:');
      }
      if (typeof window !== 'undefined' && window.location.hostname) {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        if (window.location.port === '3000' || window.location.port === '443' || window.location.port === '') {
          return `${protocol}//${window.location.host}/ws`;
        }
        return `${protocol}//${window.location.hostname}:8080/ws`;
      }
      return 'wss://localhost:3000/ws';
    };

    const wsUrl = getWsUrl();

    this.client = new Client({
      brokerURL: wsUrl,
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: () => {},
      onConnect: () => {
        this.isConnected = true;
        const callbacks = [...this.onConnectCallbacks];
        this.onConnectCallbacks = [];
        callbacks.forEach((cb) => cb());
        // Re-establish all active room and public topic subscriptions on reconnection
        this.activeSubscriptions.forEach((resubscribe) => resubscribe());
      },
      onDisconnect: () => {
        this.isConnected = false;
      },
      onStompError: (frame) => {
        if (onError) onError(frame);
      },
      onWebSocketClose: () => {
        this.isConnected = false;
      },
      onWebSocketError: () => {
        this.isConnected = false;
      },
    });

    this.client.activate();
  }

  subscribeToRoom(roomCode: string, callbacks: RoomSubscriptions): () => void {
    const subId = `room-${roomCode}-${++this.subscriptionCounter}`;
    let subscriptions: StompSubscription[] = [];
    let unsubscribed = false;

    const doSubscribe = () => {
      if (unsubscribed || !this.client || !this.isConnected) return;

      // Clean existing subscriptions if any
      subscriptions.forEach((sub) => sub.unsubscribe());
      subscriptions = [];

      // State Topic
      if (callbacks.onStateUpdate) {
        subscriptions.push(
          this.client.subscribe(`/topic/room/${roomCode}/state`, (msg) => {
            try {
              const data: RoomStateEvent = JSON.parse(msg.body);
              callbacks.onStateUpdate!(data);
            } catch {
              callbacks.onError?.('Received an invalid room state update.');
            }
          })
        );
      }

      // Question Topic
      if (callbacks.onQuestion) {
        subscriptions.push(
          this.client.subscribe(`/topic/room/${roomCode}/question`, (msg) => {
            try {
              const data: QuestionBroadcastEvent = JSON.parse(msg.body);
              callbacks.onQuestion!(data);
            } catch {
              callbacks.onError?.('Received an invalid question update.');
            }
          })
        );
      }

      // Scores Topic
      if (callbacks.onScores) {
        subscriptions.push(
          this.client.subscribe(`/topic/room/${roomCode}/scores`, (msg) => {
            try {
              const data: ScoreboardBroadcastEvent = JSON.parse(msg.body);
              callbacks.onScores!(data);
            } catch {
              callbacks.onError?.('Received an invalid score update.');
            }
          })
        );
      }

      // User Direct Answer Receipt Queue
      if (callbacks.onAnswerReceipt) {
        subscriptions.push(
          this.client.subscribe(`/user/queue/answer-receipt`, (msg) => {
            try {
              const data: AnswerReceiptEvent = JSON.parse(msg.body);
              callbacks.onAnswerReceipt!(data);
            } catch {
              callbacks.onError?.('Received an invalid answer receipt.');
            }
          })
        );
      }

      // User Direct Errors Queue
      if (callbacks.onError) {
        subscriptions.push(
          this.client.subscribe(`/user/queue/errors`, (msg) => {
            callbacks.onError!(msg.body);
          })
        );
      }
    };

    this.activeSubscriptions.set(subId, doSubscribe);

    if (this.isConnected) {
      doSubscribe();
    }

    return () => {
      unsubscribed = true;
      this.activeSubscriptions.delete(subId);
      subscriptions.forEach((sub) => {
        try {
          if (this.isConnected && this.client?.connected) {
            sub.unsubscribe();
          }
        } catch {
          // Silently ignore if connection was already closed or closing
        }
      });
      subscriptions = [];
    };
  }

  subscribeToPublicRooms(onUpdate: () => void): () => void {
    const subId = `public-rooms-${++this.subscriptionCounter}`;
    let sub: StompSubscription | null = null;
    let unsubscribed = false;

    const doSubscribe = () => {
      if (unsubscribed || !this.client || !this.isConnected) return;
      if (sub) {
        try {
          if (this.isConnected && this.client?.connected) {
            sub.unsubscribe();
          }
        } catch {
          // Silently ignore
        }
      }
      try {
        sub = this.client.subscribe('/topic/public-rooms/update', () => {
          onUpdate();
        });
      } catch {
        // Silently ignore if client state changed
      }
    };

    this.activeSubscriptions.set(subId, doSubscribe);

    if (this.isConnected) {
      doSubscribe();
    }

    return () => {
      unsubscribed = true;
      this.activeSubscriptions.delete(subId);
      if (sub) {
        try {
          if (this.isConnected && this.client?.connected) {
            sub.unsubscribe();
          }
        } catch {
          // Silently ignore if connection was already closed or closing
        }
        sub = null;
      }
    };
  }

  sendReady(roomCode: string) {
    this.publish(`/app/room/${roomCode}/ready`, {});
  }

  startGame(roomCode: string) {
    this.publish(`/app/room/${roomCode}/start`, {});
  }

  submitAnswer(roomCode: string, answerId: string | null) {
    this.publish(`/app/room/${roomCode}/answer`, { answerId });
  }

  private publish(destination: string, body: any) {
    if (!this.client || !this.isConnected || !this.client.connected) {
      return;
    }

    try {
      this.client.publish({
        destination,
        body: JSON.stringify(body),
      });
    } catch {
      // Silently ignore send attempts on closing or closed sockets
    }
  }

  disconnect() {
    this.activeSubscriptions.clear();
    this.onConnectCallbacks = [];
    this.isConnected = false;

    if (this.client) {
      const activeClient = this.client;
      this.client = null;
      try {
        if (activeClient.active) {
          activeClient.deactivate().catch(() => {});
        }
      } catch {
        // Silently ignore if socket was already closing or closed
      }
    }
  }
}

export const stompService = new QuizStompService();
