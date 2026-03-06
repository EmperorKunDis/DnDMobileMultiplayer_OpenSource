import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiClient } from "../services/api.client";
import { socketClient } from "../services/socket.client";
import { authService, type User } from "../services/auth.service";
import { USER_STORAGE_KEY } from "../utils/constants";

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<boolean>;
  updateProfile: (data: { displayName?: string; openrouterApiKey?: string }) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,

  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authService.login(email, password);
      await apiClient.setToken(result.token);
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(result.user));
      socketClient.connect(result.token);
      set({
        user: result.user,
        token: result.token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message || "Login failed", isLoading: false });
      throw err;
    }
  },

  register: async (email, username, password) => {
    set({ isLoading: true, error: null });
    try {
      const result = await authService.register(email, username, password);
      await apiClient.setToken(result.token);
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(result.user));
      socketClient.connect(result.token);
      set({
        user: result.user,
        token: result.token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message || "Registration failed", isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    socketClient.disconnect();
    await apiClient.setToken(null);
    await AsyncStorage.removeItem(USER_STORAGE_KEY);
    set({ user: null, token: null, isAuthenticated: false, isLoading: false });
  },

  restoreSession: async () => {
    set({ isLoading: true });
    try {
      const token = await apiClient.loadToken();
      if (!token) {
        set({ isLoading: false });
        return false;
      }

      const user = await authService.getMe();
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      socketClient.connect(token);
      set({ user, token, isAuthenticated: true, isLoading: false });
      return true;
    } catch {
      // Token invalid — clear and go to login
      await apiClient.setToken(null);
      await AsyncStorage.removeItem(USER_STORAGE_KEY);
      set({ isLoading: false });
      return false;
    }
  },

  updateProfile: async (data) => {
    const user = await authService.updateProfile(data);
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    set({ user });
  },

  clearError: () => set({ error: null }),
}));
