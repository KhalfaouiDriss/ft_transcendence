import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { User } from "@/types";
import { ApiClient } from "../../services/api";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  notifications: string[];
  addNotification: (msg: string) => void;
  clearNotifications: () => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: Partial<User> & { password?: string }) => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  verifyOTP: (email: string, otp: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  loginWith42: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('aitquiz_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [notifications, setNotifications] = useState<string[]>([]);

  const addNotification = (msg: string) => {
    setNotifications(prev => [msg, ...prev]);
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const isAuthenticated = !!user;

  /**
   * Runs once when the app starts.
   * If the HttpOnly cookie is valid,
   * the backend returns the logged user.
   */
  useEffect(() => {
    const loadUser = async () => {
      try {
        const res = await ApiClient.get<any>("/users/me");

        // Map the backend data and inject temporary mock values for missing fields
        const userData = res.data;
        setUser({
          ...userData,
          score: userData.score,
          globalRank: userData.globalRank,
          isTwoFactorEnabled: userData.is2faEnabled ?? false,
        });
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
        setIsInitializing(false);
      }
    };

    loadUser();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);

      // Backend sets HttpOnly cookie
      await ApiClient.post("/auth/login", {
        email,
        password,
      });

      // Fetch authenticated user
      const me = await ApiClient.get<any>("/users/me");

      // Artificial delay for a smooth UI loading transition
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Map the backend data and inject temporary mock values for missing fields
      const userData = me.data;
      setUser({
        ...userData,
        score: userData.score,
        globalRank: userData.globalRank,
        isTwoFactorEnabled: userData.is2faEnabled ?? false,
      });
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error?.message ??
        "Unable to login."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (data: Partial<User>) => {
    try {
      setIsLoading(true);

      await ApiClient.post("/auth/register", data);
      await new Promise((resolve) => setTimeout(resolve, 800));
    } finally {
      setIsLoading(false);
    }
  };

  const loginWith42 = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    window.location.href = 'http://localhost:8080/api/v1/auth/oauth/forty-two';
  };

  const verifyOTP = async (email: string, otp: string) => {
    try {
      setIsLoading(true);

      await ApiClient.post("/auth/verify-email", {
        email,
        code: otp,
      });

      // Fetch authenticated user
      const me = await ApiClient.get<any>("/users/me");

      await new Promise((resolve) => setTimeout(resolve, 800));

      // Map the backend data and inject temporary mock values for missing fields
      const userData = me.data;
      setUser({
        ...userData,
        score: userData.score,
        globalRank: userData.globalRank,
        isTwoFactorEnabled: userData.is2faEnabled ?? false,
      });
    } catch (error: any) {
      throw new Error(
        error.response?.data?.error?.message ??
        "Invalid verification code."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const resendVerification = async (email: string) => {
    try {
      setIsLoading(true);
      await ApiClient.post("/auth/resend-verification", { email });
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      setIsLoading(true);

      await ApiClient.post("/auth/logout");
      setUser(null);
    } catch (error: any) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateUser = (data: Partial<User>) => {
    setUser((prev) => (prev ? { ...prev, ...data } : null));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isLoading,
        isInitializing,
        notifications,
        addNotification,
        clearNotifications,
        login,
        signup,
        updateUser,
        verifyOTP,
        resendVerification,
        logout,
        loginWith42,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error("useAuth must be used within an AuthProvider");
  return context;
};