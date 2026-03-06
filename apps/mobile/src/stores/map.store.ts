import { create } from "zustand";
import { socketClient } from "../services/socket.client";

interface MapToken {
  id: string;
  name: string;
  type: "player" | "npc" | "monster" | "object";
  x: number;
  y: number;
  size: string;
  color: string;
  imageUrl?: string;
  currentHP?: number;
  maxHP?: number;
  conditions?: string[];
  visible?: boolean;
  characterId?: string;
  npcId?: string;
}

interface MapMarker {
  id: string;
  x: number;
  y: number;
  label: string;
  color: string;
  icon?: string;
}

interface PingEvent {
  x: number;
  y: number;
  username: string;
  timestamp: number;
}

interface MapState {
  currentMap: any | null;
  tokens: MapToken[];
  fogOfWar: boolean[][] | null;
  markers: MapMarker[];
  pings: PingEvent[];

  // GM actions
  switchMap: (mapId: string) => void;
  moveToken: (tokenId: string, x: number, y: number) => void;
  addToken: (token: Omit<MapToken, "id">) => void;
  removeToken: (tokenId: string) => void;
  revealFog: (cells: [number, number][]) => void;
  hideFog: (cells: [number, number][]) => void;
  addMarker: (data: Omit<MapMarker, "id">) => void;
  removeMarker: (markerId: string) => void;
  ping: (x: number, y: number) => void;

  // Socket event handlers
  handleMapSwitched: (data: any) => void;
  handleTokenMoved: (data: any) => void;
  handleTokenAdded: (data: any) => void;
  handleTokenRemoved: (data: any) => void;
  handleFogUpdated: (data: any) => void;
  handleMarkerAdded: (data: any) => void;
  handleMarkerRemoved: (data: any) => void;
  handlePinged: (data: any) => void;

  clearMap: () => void;
}

export const useMapStore = create<MapState>((set, get) => ({
  currentMap: null,
  tokens: [],
  fogOfWar: null,
  markers: [],
  pings: [],

  // GM actions — emit socket events
  switchMap: (mapId) => {
    socketClient.getSocket()?.emit("map:switch", { mapId } as any);
  },

  moveToken: (tokenId, x, y) => {
    socketClient.moveToken(tokenId, x, y);
    // Optimistic update
    set((s) => ({
      tokens: s.tokens.map((t) => (t.id === tokenId ? { ...t, x, y } : t)),
    }));
  },

  addToken: (token) => {
    socketClient.getSocket()?.emit("map:token_add", token as any);
  },

  removeToken: (tokenId) => {
    socketClient.getSocket()?.emit("map:token_remove", { tokenId } as any);
  },

  revealFog: (cells) => {
    socketClient.getSocket()?.emit("map:fog_reveal", { cells } as any);
  },

  hideFog: (cells) => {
    socketClient.getSocket()?.emit("map:fog_hide", { cells } as any);
  },

  addMarker: (data) => {
    socketClient.getSocket()?.emit("map:marker_add", data as any);
  },

  removeMarker: (markerId) => {
    socketClient.getSocket()?.emit("map:marker_remove", { markerId } as any);
  },

  ping: (x, y) => {
    socketClient.ping(x, y);
  },

  // Socket event handlers
  handleMapSwitched: (data) => {
    set({
      currentMap: data.map || data,
      tokens: data.map?.tokens || data.tokens || [],
      fogOfWar: data.map?.fogOfWar || data.fogOfWar || null,
      markers: data.map?.markers || data.markers || [],
    });
  },

  handleTokenMoved: (data) => {
    set((s) => ({
      tokens: s.tokens.map((t) =>
        t.id === data.tokenId ? { ...t, x: data.x, y: data.y } : t
      ),
    }));
  },

  handleTokenAdded: (data) => {
    set((s) => ({
      tokens: [...s.tokens, data.token || data],
    }));
  },

  handleTokenRemoved: (data) => {
    set((s) => ({
      tokens: s.tokens.filter((t) => t.id !== data.tokenId),
    }));
  },

  handleFogUpdated: (data) => {
    set({ fogOfWar: data.fogOfWar || data });
  },

  handleMarkerAdded: (data) => {
    set((s) => ({
      markers: [...s.markers, data.marker || data],
    }));
  },

  handleMarkerRemoved: (data) => {
    set((s) => ({
      markers: s.markers.filter((m) => m.id !== data.markerId),
    }));
  },

  handlePinged: (data) => {
    const ping: PingEvent = {
      x: data.x,
      y: data.y,
      username: data.username,
      timestamp: Date.now(),
    };
    set((s) => ({ pings: [...s.pings, ping] }));
    // Auto-remove ping after 3 seconds
    setTimeout(() => {
      set((s) => ({
        pings: s.pings.filter((p) => p.timestamp !== ping.timestamp),
      }));
    }, 3000);
  },

  clearMap: () =>
    set({
      currentMap: null,
      tokens: [],
      fogOfWar: null,
      markers: [],
      pings: [],
    }),
}));
