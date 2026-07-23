import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@/types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: Partial<User> & { password?: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MOCK_USER: User = {
  id: 'usr_1',
  firstName: 'Aymane',
  lastName: 'Doe',
  nickname: 'quizmaster99',
  email: 'aymane@example.com',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  globalRank: 42,
  score: 12850,
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('aitquiz_user');
    return saved ? JSON.parse(saved) : MOCK_USER; // Default mock user for dev preview
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      localStorage.setItem('aitquiz_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('aitquiz_user');
    }
  }, [user]);

  const login = async (email: string, _password: string) => {
    setIsLoading(true);
    // Simulated auth latency
    await new Promise((resolve) => setTimeout(resolve, 600));
    setUser({
      ...MOCK_USER,
      email,
    });
    setIsLoading(false);
  };

  const signup = async (data: Partial<User>) => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    setUser({
      id: `usr_${Date.now()}`,
      firstName: data.firstName || 'New',
      lastName: data.lastName || 'User',
      nickname: data.nickname || 'quizzer',
      email: data.email || 'user@example.com',
      avatarUrl: MOCK_USER.avatarUrl,
      globalRank: 999,
      score: 0,
    });
    setIsLoading(false);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
