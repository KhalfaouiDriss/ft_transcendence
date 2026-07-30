import axios from "axios";
/**
 * Centralized API Client Abstraction
 * Enforces authoritative backend communication contract
 */

// const BASE_URL = 'http://localhost:8080/api/v1';
// const BASE_URL = 'http://10.122.80.186:8080/api/v1';


const api = axios.create({
  baseURL: `${process.env.BASE_URL}`,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export class ApiClient {
  private static async request<T>(endpoint: string, config = {}): Promise<T> {
    try {
      const response = await api.request<T>({
        url: endpoint,
        ...config,
      });

      return response.data;
    } catch (error: any) {
      // console.log(error.response?.status);
      // console.log(error.response?.data);
      throw error;
    }
  }

  static get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  static post<T>(endpoint: string, data?: unknown): Promise<T> {

    return this.request<T>(endpoint, { method: 'POST', data, });
  }

  static put<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', body: JSON.stringify(data), });
  }

  static delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}
