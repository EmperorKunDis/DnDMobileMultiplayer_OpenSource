import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL, TOKEN_STORAGE_KEY } from "../utils/constants";

class ApiClientError extends Error {
  constructor(
    public code: string,
    message: string,
    public status?: number
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async setToken(token: string | null): Promise<void> {
    this.token = token;
    if (token) {
      await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }

  async loadToken(): Promise<string | null> {
    this.token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
    return this.token;
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const url = `${this.baseUrl}${path}`;

    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok && response.status === 401) {
      // Token expired or invalid
      await this.setToken(null);
      throw new ApiClientError("UNAUTHORIZED", "Session expired. Please log in again.", 401);
    }

    const data = await response.json();

    if (!data.success) {
      throw new ApiClientError(
        data.error?.code || "UNKNOWN_ERROR",
        data.error?.message || "An unknown error occurred",
        response.status
      );
    }

    return data.data as T;
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>("GET", path);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", path, body);
  }

  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>("PATCH", path, body);
  }

  delete<T>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }

  async getRaw(path: string): Promise<Response> {
    const headers: Record<string, string> = {};
    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }
    return fetch(`${this.baseUrl}${path}`, { method: "GET", headers });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
export { ApiClientError };
