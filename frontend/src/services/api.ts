import axios from "axios";
/**
 * Centralized API Client Abstraction
 * Enforces authoritative backend communication contract
 */

const normalizeApiBaseUrl = (configuredUrl?: string): string => {
  const apiBaseUrl = (configuredUrl || '/api/v1').replace(/\/+$/, '');

  if (typeof window === 'undefined') {
    return apiBaseUrl;
  }

  try {
    const parsedUrl = new URL(apiBaseUrl, window.location.origin);

    if (
      parsedUrl.hostname === 'localhost' &&
      parsedUrl.port === '' &&
      parsedUrl.pathname === '/api/v1'
    ) {
      return '/api/v1';
    }
  } catch {
    return '/api/v1';
  }

  return apiBaseUrl;
};

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export interface ApiError extends Error {
  status?: number;
  code?: string;
  cause?: unknown;
}

export const getApiErrorMessage = (error: unknown, fallbackMessage: string): string => {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data as any;
    return (
      responseData?.error?.message ||
      responseData?.message ||
      error.message ||
      fallbackMessage
    );
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
};

export const getApiErrorStatus = (error: unknown): number | undefined => {
  if (axios.isAxiosError(error)) {
    return error.response?.status;
  }

  if (error instanceof Error && "status" in error && typeof (error as ApiError).status === "number") {
    return (error as ApiError).status;
  }

  return undefined;
};

export const getApiErrorCode = (error: unknown): string | undefined => {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data as any;
    return responseData?.error?.code;
  }

  if (error instanceof Error && "code" in error && typeof (error as ApiError).code === "string") {
    return (error as ApiError).code;
  }

  return undefined;
};

export const toApiError = (error: unknown, fallbackMessage: string): ApiError => {
  const apiError = new Error(getApiErrorMessage(error, fallbackMessage)) as ApiError;
  apiError.status = getApiErrorStatus(error);
  apiError.code = getApiErrorCode(error);
  apiError.cause = error;
  return apiError;
};


const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let authenticationActive = false;
let failedQueue: Array<{ resolve: (value?: unknown) => void; reject: (reason?: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (authenticationActive && error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/login') && !originalRequest.url?.includes('/auth/logout') && !originalRequest.url?.includes('/auth/refresh')) {
      if (isRefreshing) {
        return new Promise(function(resolve, reject) {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          return api(originalRequest);
        }).catch((err) => {
          return Promise.reject(err);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await axios.post(`${API_BASE_URL}/auth/refresh`, {}, { withCredentials: true });
        isRefreshing = false;
        processQueue(null);
        return api(originalRequest);
      } catch (err) {
        isRefreshing = false;
        authenticationActive = false;
        processQueue(err);
        // If refresh fails (e.g., refresh token expired), clear state and redirect to login
        localStorage.removeItem('aitquiz_user');
        if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
          window.location.href = '/login';
        }
        return Promise.reject(err);
      }
    }

    return Promise.reject(error);
  }
);

export class ApiClient {
  static setAuthenticationActive(active: boolean): void {
    authenticationActive = active;
  }

  private static async request<T>(endpoint: string, config = {}): Promise<T> {
    const response = await api.request<T>({
      url: endpoint,
      ...config,
    });

    return response.data;
  }

  static get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  static post<T>(endpoint: string, data?: unknown): Promise<T> {

    return this.request<T>(endpoint, { method: 'POST', data, });
  }

  static put<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', data });
  }

  static delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}
