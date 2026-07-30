import { Client, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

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

  connect(accessToken: string, onConnected?: () => void, onError?: (err: any) => void) {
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

    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws';
    const isSockJs = wsUrl.startsWith('http');

    this.client = new Client({
      brokerURL: isSockJs ? undefined : wsUrl,
      webSocketFactory: isSockJs ? () => new SockJS(wsUrl) : undefined,
      connectHeaders: {
        Authorization: accessToken ? `Bearer ${accessToken}` : '',
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: (msg) => {
        if (import.meta.env.DEV) {
          console.debug('[STOMP]', msg);
        }
      },
      onConnect: () => {
        this.isConnected = true;
        console.log('Successfully connected to STOMP Broker');
        const callbacks = [...this.onConnectCallbacks];
        this.onConnectCallbacks = [];
        callbacks.forEach((cb) => cb());
      },
      onStompError: (frame) => {
        console.error('STOMP Error:', frame.headers['message'], frame.body);
        if (onError) onError(frame);
      },
      onWebSocketClose: () => {
        this.isConnected = false;
        console.warn('STOMP WebSocket connection closed');
      },
    });

    this.client.activate();
  }

  subscribeToRoom(roomCode: string, callbacks: RoomSubscriptions): () => void {
    if (!this.client || !this.isConnected) {
      console.warn('Cannot subscribe to room topics: STOMP client is not connected');
      return () => {};
    }

    const subscriptions: StompSubscription[] = [];

    // State Topic
    if (callbacks.onStateUpdate) {
      const sub = this.client.subscribe(`/topic/room/${roomCode}/state`, (msg) => {
        try {
          const data: RoomStateEvent = JSON.parse(msg.body);
          callbacks.onStateUpdate!(data);
        } catch (e) {
          console.error('Error parsing state update:', e);
        }
      });
      subscriptions.push(sub);
    }

    // Question Topic
    if (callbacks.onQuestion) {
      const sub = this.client.subscribe(`/topic/room/${roomCode}/question`, (msg) => {
        try {
          const data: QuestionBroadcastEvent = JSON.parse(msg.body);
          callbacks.onQuestion!(data);
        } catch (e) {
          console.error('Error parsing question event:', e);
        }
      });
      subscriptions.push(sub);
    }

    // Scores Topic
    if (callbacks.onScores) {
      const sub = this.client.subscribe(`/topic/room/${roomCode}/scores`, (msg) => {
        try {
          const data: ScoreboardBroadcastEvent = JSON.parse(msg.body);
          callbacks.onScores!(data);
        } catch (e) {
          console.error('Error parsing scores event:', e);
        }
      });
      subscriptions.push(sub);
    }

    // User Direct Answer Receipt Queue
    if (callbacks.onAnswerReceipt) {
      const sub = this.client.subscribe(`/user/queue/answer-receipt`, (msg) => {
        try {
          const data: AnswerReceiptEvent = JSON.parse(msg.body);
          callbacks.onAnswerReceipt!(data);
        } catch (e) {
          console.error('Error parsing answer receipt:', e);
        }
      });
      subscriptions.push(sub);
    }

    // User Direct Errors Queue
    if (callbacks.onError) {
      const sub = this.client.subscribe(`/user/queue/errors`, (msg) => {
        callbacks.onError!(msg.body);
      });
      subscriptions.push(sub);
    }

    // Return cleanup function to unsubscribe from all topics
    return () => {
      subscriptions.forEach((sub) => sub.unsubscribe());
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
    if (!this.client || !this.isConnected) {
      console.error(`Failed to publish to ${destination}: STOMP client is not connected`);
      return;
    }

    this.client.publish({
      destination,
      body: JSON.stringify(body),
    });
  }

  disconnect() {
    if (this.client) {
      this.client.deactivate();
      this.client = null;
    }
    this.isConnected = false;
  }
}

export const stompService = new QuizStompService();


