import { create } from "zustand";
import { sessionService } from "../services/session.service";
import { socketClient } from "../services/socket.client";

interface SessionState {
  currentSession: any | null;
  players: any[];
  gameState: any | null;
  isInSession: boolean;
  isLoading: boolean;
  error: string | null;

  // Session lifecycle
  createSession: (campaignId: string, name: string) => Promise<any>;
  joinSession: (inviteCode: string, characterId: string) => Promise<void>;
  leaveSession: () => void;
  fetchSession: (id: string) => Promise<void>;
  updateStatus: (status: string) => Promise<void>;

  // Socket event handlers
  handleStateSync: (data: any) => void;
  handlePlayerJoined: (data: any) => void;
  handlePlayerLeft: (data: any) => void;
  handlePlayerDisconnected: (data: any) => void;
  handlePlayerReconnected: (data: any) => void;
  handleStatusChanged: (data: any) => void;
  handleStateUpdated: (data: any) => void;
  handleSceneSet: (data: any) => void;

  clearSession: () => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  currentSession: null,
  players: [],
  gameState: null,
  isInSession: false,
  isLoading: false,
  error: null,

  createSession: async (campaignId, name) => {
    set({ isLoading: true });
    try {
      const session = await sessionService.create(campaignId, name);
      set({ currentSession: session, isInSession: true, isLoading: false });
      return session;
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  joinSession: async (inviteCode, characterId) => {
    set({ isLoading: true, error: null });
    try {
      const result = await sessionService.join(inviteCode, characterId);
      set({
        currentSession: result.session || result,
        isInSession: true,
        isLoading: false,
      });
      // Tell server we joined via socket
      socketClient.joinSession(
        result.session?.id || result.id,
        characterId
      );
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  leaveSession: () => {
    const session = get().currentSession;
    if (session) {
      socketClient.leaveSession(session.id);
    }
    set({
      currentSession: null,
      players: [],
      gameState: null,
      isInSession: false,
    });
  },

  fetchSession: async (id) => {
    set({ isLoading: true });
    try {
      const session = await sessionService.get(id);
      set({
        currentSession: session,
        players: session.players || [],
        gameState: session.gameState || null,
        isInSession: true,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  updateStatus: async (status) => {
    const session = get().currentSession;
    if (!session) return;
    await sessionService.updateStatus(session.id, status);
    set((s) => ({
      currentSession: { ...s.currentSession, status },
    }));
  },

  // Socket event handlers
  handleStateSync: (data) => {
    set({
      currentSession: data.session,
      players: data.players || [],
      gameState: data.gameState || null,
      isInSession: true,
    });
  },

  handlePlayerJoined: (data) => {
    set((s) => ({
      players: [...s.players.filter((p) => p.userId !== data.userId), data],
    }));
  },

  handlePlayerLeft: (data) => {
    set((s) => ({
      players: s.players.filter((p) => p.userId !== data.userId),
    }));
  },

  handlePlayerDisconnected: (data) => {
    set((s) => ({
      players: s.players.map((p) =>
        p.userId === data.userId ? { ...p, isConnected: false, aiControlled: true } : p
      ),
    }));
  },

  handlePlayerReconnected: (data) => {
    set((s) => ({
      players: s.players.map((p) =>
        p.userId === data.userId ? { ...p, isConnected: true, aiControlled: false } : p
      ),
    }));
  },

  handleStatusChanged: (data) => {
    set((s) => ({
      currentSession: s.currentSession
        ? { ...s.currentSession, status: data.status }
        : null,
    }));
  },

  handleStateUpdated: (data) => {
    set((s) => ({
      gameState: { ...s.gameState, ...data },
    }));
  },

  handleSceneSet: (data) => {
    set((s) => ({
      gameState: { ...s.gameState, ...data },
    }));
  },

  clearSession: () =>
    set({
      currentSession: null,
      players: [],
      gameState: null,
      isInSession: false,
      error: null,
    }),
}));
