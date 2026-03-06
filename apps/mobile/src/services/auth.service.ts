import { apiClient } from "./api.client";

interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    username: string;
    displayName: string | null;
    role: string;
    openrouterApiKey: string | null;
  };
}

interface User {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  role: string;
  openrouterApiKey: string | null;
}

export const authService = {
  login: (email: string, password: string) =>
    apiClient.post<AuthResponse>("/auth/login", { email, password }),

  register: (email: string, username: string, password: string) =>
    apiClient.post<AuthResponse>("/auth/register", { email, username, password }),

  getMe: () => apiClient.get<User>("/auth/me"),

  updateProfile: (data: {
    displayName?: string;
    openrouterApiKey?: string;
  }) => apiClient.patch<User>("/auth/me", data),
};

export type { AuthResponse, User };
