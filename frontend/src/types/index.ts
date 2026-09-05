export interface User {
  id: string;
  firstName: string;
  lastName: string;
  nickname: string;
  email: string;
  avatarUrl?: string;
  oauthProvider?: string | null;
  globalRank: number;
  score: number;
  is2faEnabled?: boolean;
  achievements?: Achievement[];
}

export type NotificationKind = 'info' | 'success' | 'achievement' | 'security';

export interface AppNotification {
  id: string;
  message: string;
  createdAt: string;
  kind: NotificationKind;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  notifications: AppNotification[];
  addNotification: (message: string, kind?: NotificationKind, id?: string) => void;
  clearNotifications: () => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: Partial<User> & { password?: string }) => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  verifyOTP: (email: string, otp: string) => Promise<void>;
  logout: () => Promise<void>;
  loginWith42: () => void;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  bgImage?: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface Player {
  id: string;
  nickname: string;
  avatarUrl: string;
  score: number;
  isReady: boolean;
  isHost: boolean;
  selectedAnswerIndex?: number | null;
  hasAnswered?: boolean;
  hasLeft?: boolean;
}

export interface QuizRoom {
  id: string;
  code?: string;
  name: string;
  category: string;
  subcategories: string[];
  isPrivate: boolean;
  maxPlayers: number;
  currentPlayersCount: number;
  questionCount: number;
  hostId: string;
  players: Player[];
  status: 'waiting' | 'in_game' | 'finished';
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  number: number;
  totalQuestions: number;
  category: string;
  text: string;
  options: QuestionOption[];
  timeLimitSeconds: number;
  correctOptionId?: string; // Server authoritative
}

export interface GameState {
  gameId: string;
  roomId: string;
  currentQuestion: Question | null;
  phase: 'question' | 'reveal' | 'finished';
  timerSecondsRemaining: number;
  players: Player[];
  selectedOptionId: string | null;
}

export interface PersonalStats {
  score: number;
  correctAnswers: number;
  incorrectAnswers: number;
  accuracy: number; // percentage
  avgSpeedSeconds: number;
  bestStreak: number;
  categoryPerformance: Record<string, number>;
  previousRank: number | null;
  newRank: number;
  rankGained?: number | null;
  pointsGained: number;
  currentTotalScore?: number;
}

export interface LeaderboardPlayer {
  rank: number;
  nickname: string;
  username: string;
  avatarUrl: string;
  score: number;
  accuracy: number;
  gamesPlayed: number;
  movementType: 'up' | 'down' | 'same';
  movementValue?: number;
  category: string;
  timeframe: 'all-time' | 'monthly' | 'weekly' | 'daily';
  isCurrentUser?: boolean;
}

export interface PlayerCategoryStats {
  category: string;
  totalScore: number;
  totalGames: number;
  winRate?: number;
  accuracy?: number;
}

export interface ScoreHistoryEntry {
  date: string;
  score: number;
}

export interface PlayerStats {
  userId: string;
  nickname: string;
  avatarUrl: string;
  totalScore: number;
  totalWins: number;
  totalRooms: number;
  globalRank: number;
  winRate: number;
  averageSpeed: number;
  accuracy: number;
  bestStreak: number;
  scoreHistory?: ScoreHistoryEntry[];
  categoryStats?: PlayerCategoryStats[];
}

export interface MatchOpponent {
  name: string;
  avatar: string;
  rank: number;
  score: number;
}

export interface MatchHistory {
  id: string;
  name: string;
  date: string;
  userRank: number;
  opponents: MatchOpponent[];
}

export interface UpdateProfileRequest {
  nickname?: string;
  email?: string;
  avatarUrl?: string;
}

export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword?: string;
}