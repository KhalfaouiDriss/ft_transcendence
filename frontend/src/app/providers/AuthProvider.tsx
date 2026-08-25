import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { User } from "@/types";
import { stompService } from "@/services/stomp.service";
import { API_BASE_URL, ApiClient, toApiError } from "../../services/api";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitializing: boolean;
  notifications: string[];
  addNotification: (msg: string) => void;
  clearNotifications: () => void;
  login: (email: string, password: string) => Promise<{ requires2fa: boolean }>;
  verify2FALogin: (code: string) => Promise<void>;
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

interface AuthSessionResponse {
  authenticated: boolean;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [notifications, setNotifications] = useState<string[]>([]);
  const initializationStarted = useRef(false);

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
    if (initializationStarted.current) return;
    initializationStarted.current = true;

    const loadUser = async () => {
      try {
        const session = await ApiClient.get<{ data: AuthSessionResponse }>("/auth/session");
        if (!session.data.authenticated) {
          ApiClient.setAuthenticationActive(false);
          setUser(null);
          return;
        }

        const res = await ApiClient.get<any>("/users/me");
        ApiClient.setAuthenticationActive(true);

        // Map the backend data and inject temporary mock values for missing fields
        const userData = res.data;
        setUser({
          ...userData,
          score: userData.score,
          globalRank: userData.globalRank,
          is2faEnabled: userData.is2faEnabled ?? false,
        });
      } catch {
        ApiClient.setAuthenticationActive(false);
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
      ApiClient.setAuthenticationActive(false);

      // Backend returns either success (sets cookie) or requires2fa
      const res = await ApiClient.post<any>("/auth/login", {
        email,
        password,
      });

      if (res.data?.requires2fa) {
        return { requires2fa: true };
      }

      // Fetch authenticated user
      ApiClient.setAuthenticationActive(true);
      const me = await ApiClient.get<any>("/users/me");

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
      ApiClient.setAuthenticationActive(false);
      throw toApiError(error, "Unable to login.");
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (data: Partial<User>) => {
    try {
      setIsLoading(true);

      await ApiClient.post("/auth/register", data);
    } catch (error: any) {
      throw toApiError(error, "Signup failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const verify2FALogin = async (code: string) => {
    try {
      setIsLoading(true);
      await ApiClient.post("/auth/login/verify", { code: parseInt(code) });

      ApiClient.setAuthenticationActive(true);
      const me = await ApiClient.get<any>("/users/me");
      
      const userData = me.data;
      setUser({
        ...userData,
        score: userData.score,
        globalRank: userData.globalRank,
        is2faEnabled: true,
      });
    } catch (error: any) {
      ApiClient.setAuthenticationActive(false);
      throw toApiError(error, "Invalid 2FA code.");
    } finally {
      setIsLoading(false);
    }
  };

  const generate2FASecret = async () => {
    try {
      const res = await ApiClient.post<any>("/auth/2fa/setup");
      return res.data; // Expects { secret, qrCodeUri }
    } catch (error: any) {
      throw toApiError(error, "Failed to generate 2FA secret.");
    }
  };

  const enable2FA = async (code: string) => {
    try {
      await ApiClient.post("/auth/2fa/verify", { code: parseInt(code) });
      setUser(prev => prev ? { ...prev, is2faEnabled: true } : null);
    } catch (error: any) {
      throw toApiError(error, "Failed to enable 2FA.");
    }
  };

  const disable2FA = async (code: string) => {
    try {
      await ApiClient.post("/auth/2fa/disable", { code: parseInt(code) });
      setUser(prev => prev ? { ...prev, is2faEnabled: false } : null);
    } catch (error: any) {
      throw toApiError(error, "Failed to disable 2FA.");
    }
  };

  const loginWith42 = () => {
    setIsLoading(true);
    window.location.href = new URL(`${API_BASE_URL}/auth/oauth/forty-two`, window.location.origin).toString();
  };

  const verifyOTP = async (email: string, otp: string) => {
    try {
      setIsLoading(true);

      await ApiClient.post("/auth/verify-email", {
        email,
        code: otp,
      });

      // Fetch authenticated user
      ApiClient.setAuthenticationActive(true);
      const me = await ApiClient.get<any>("/users/me");

      // Map the backend data and inject temporary mock values for missing fields
      const userData = me.data;
      setUser({
        ...userData,
        score: userData.score,
        globalRank: userData.globalRank,
        is2faEnabled: userData.is2faEnabled ?? false,
      });
    } catch (error: any) {
      ApiClient.setAuthenticationActive(false);
      throw toApiError(error, "Invalid verification code.");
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
    ApiClient.setAuthenticationActive(false);
    setUser(null);
    stompService.disconnect();

    try {
      setIsLoading(true);
      await ApiClient.post("/auth/logout");
    } catch {
      // Local auth state is already cleared; a failed logout request should not surface
      // a raw console error for normal expired-session cases.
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