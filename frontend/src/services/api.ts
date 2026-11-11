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
  withXSRFToken: true,
  xsrfCookieName: "XSRF-TOKEN",
  xsrfHeaderName: "X-XSRF-TOKEN",
  headers: {
    "Content-Type": "application/json",
  },
});

let authenticationActive = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url || '';
    const isTwoFactorCodeCheck = /\/auth\/2fa\/(verify|disable)$/.test(requestUrl);

    // A wrong 2FA code is an expected validation failure, not an expired session.
    if (authenticationActive && error.response?.status === 401 && !isTwoFactorCodeCheck) {
      authenticationActive = false;
      if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
        window.location.href = '/login';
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

  static get<T>(endpoint: string, options?: { signal?: AbortSignal; timeout?: number }): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  static post<T>(endpoint: string, data?: unknown, options?: { signal?: AbortSignal; timeout?: number }): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'POST', data });
  }

  static put<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', data });
  }

  static delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}
