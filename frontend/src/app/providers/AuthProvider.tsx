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
  login: (email: string, password: string) => Promise<{ requires2fa: boolean; preAuthToken?: string }>;
  verify2FALogin: (preAuthToken: string, code: string) => Promise<void>;
  generate2FASecret: () => Promise<{ qrCodeUri: string; secret: string }>;
  enable2FA: (code: string) => Promise<void>;
  disable2FA: (code: string) => Promise<void>;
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

  // Periodic silent token refresh to prevent session and WebSocket disconnects
  useEffect(() => {
    if (!isAuthenticated) return;

    // Refresh token every 14 minutes (840000 ms) since the access token expires in 15 mins
    const interval = setInterval(() => {
      ApiClient.post("/auth/refresh").catch(() => {
        // If refresh fails in the background (e.g. refresh token expired), clear user state
        setUser(null);
        localStorage.removeItem('aitquiz_user');
      });
    }, 840000);

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);

      // Backend returns either success (sets cookie) or requires2fa
      const res = await ApiClient.post<any>("/auth/login", {
        email,
        password,
      });

      if (res.data?.requires2fa) {
        return { requires2fa: true, preAuthToken: res.data.preAuthToken };
      }

      // Fetch authenticated user
      const me = await ApiClient.get<any>("/users/me");

      // Artificial delay for a smooth UI loading transition
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Map the backend data
      const userData = me.data;
      setUser({
        ...userData,
        score: userData.score,
        globalRank: userData.globalRank,
        is2faEnabled: userData.is2faEnabled ?? false,
      });

      return { requires2fa: false };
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

  const verify2FALogin = async (preAuthToken: string, code: string) => {
    try {
      setIsLoading(true);
      await ApiClient.post("/auth/login/verify", { preAuthToken, code: parseInt(code) });
      
      const me = await ApiClient.get<any>("/users/me");
      await new Promise((resolve) => setTimeout(resolve, 800));
      
      const userData = me.data;
      setUser({
        ...userData,
        score: userData.score,
        globalRank: userData.globalRank,
        is2faEnabled: true,
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error?.message ?? "Invalid 2FA code.");
    } finally {
      setIsLoading(false);
    }
  };

  const generate2FASecret = async () => {
    try {
      const res = await ApiClient.post<any>("/auth/2fa/setup");
      return res.data; // Expects { secret, qrCodeUri }
    } catch (error: any) {
      throw new Error(error.response?.data?.error?.message ?? "Failed to generate 2FA secret.");
    }
  };

  const enable2FA = async (code: string) => {
    try {
      await ApiClient.post("/auth/2fa/verify", { code: parseInt(code) });
      setUser(prev => prev ? { ...prev, is2faEnabled: true } : null);
    } catch (error: any) {
      throw new Error(error.response?.data?.error?.message ?? "Failed to enable 2FA.");
    }
  };

  const disable2FA = async (code: string) => {
    try {
      await ApiClient.post("/auth/2fa/disable", { code: parseInt(code) });
      setUser(prev => prev ? { ...prev, is2faEnabled: false } : null);
    } catch (error: any) {
      throw new Error(error.response?.data?.error?.message ?? "Failed to disable 2FA.");
    }
  };

  const loginWith42 = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    const hostname = typeof window !== 'undefined' && window.location.hostname ? window.location.hostname : 'localhost';
    const protocol = typeof window !== 'undefined' && window.location.protocol ? window.location.protocol : 'http:';
    window.location.href = `${protocol}//${hostname}:8080/api/v1/auth/oauth/forty-two`;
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
        verify2FALogin,
        generate2FASecret,
        enable2FA,
        disable2FA,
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