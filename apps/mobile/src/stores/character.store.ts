import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { characterService } from "../services/character.service";
import { CHARACTER_CACHE_KEY } from "../utils/constants";

interface CharacterState {
  characters: any[];
  activeCharacter: any | null;
  isLoading: boolean;
  error: string | null;

  fetchCharacters: () => Promise<void>;
  fetchCharacter: (id: string) => Promise<void>;
  createCharacter: (data: any) => Promise<any>;
  updateCharacter: (id: string, data: any) => Promise<void>;
  deleteCharacter: (id: string) => Promise<void>;
  setActiveCharacter: (character: any) => void;

  // Actions
  levelUp: (id: string) => Promise<void>;
  shortRest: (id: string) => Promise<void>;
  longRest: (id: string) => Promise<void>;

  // Inventory
  addItem: (charId: string, item: any) => Promise<void>;
  updateItem: (charId: string, itemId: string, data: any) => Promise<void>;
  removeItem: (charId: string, itemId: string) => Promise<void>;

  // Cache
  cacheCharacter: (character: any) => Promise<void>;
  loadCachedCharacter: (id: string) => Promise<any | null>;
}

export const useCharacterStore = create<CharacterState>((set, get) => ({
  characters: [],
  activeCharacter: null,
  isLoading: false,
  error: null,

  fetchCharacters: async () => {
    set({ isLoading: true, error: null });
    try {
      const characters = await characterService.list();
      set({ characters, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  fetchCharacter: async (id) => {
    set({ isLoading: true });
    try {
      const character = await characterService.get(id);
      set({ activeCharacter: character, isLoading: false });
      // Cache for offline use
      get().cacheCharacter(character);
    } catch (err: any) {
      // Try loading from cache
      const cached = await get().loadCachedCharacter(id);
      if (cached) {
        set({ activeCharacter: cached, isLoading: false });
      } else {
        set({ error: err.message, isLoading: false });
      }
    }
  },

  createCharacter: async (data) => {
    const character = await characterService.create(data);
    set((s) => ({ characters: [...s.characters, character] }));
    return character;
  },

  updateCharacter: async (id, data) => {
    const updated = await characterService.update(id, data);
    set((s) => ({
      characters: s.characters.map((c) => (c.id === id ? updated : c)),
      activeCharacter: s.activeCharacter?.id === id ? updated : s.activeCharacter,
    }));
    get().cacheCharacter(updated);
  },

  deleteCharacter: async (id) => {
    await characterService.delete(id);
    set((s) => ({
      characters: s.characters.filter((c) => c.id !== id),
      activeCharacter: s.activeCharacter?.id === id ? null : s.activeCharacter,
    }));
  },

  setActiveCharacter: (character) => set({ activeCharacter: character }),

  levelUp: async (id) => {
    const updated = await characterService.levelUp(id);
    set((s) => ({
      characters: s.characters.map((c) => (c.id === id ? updated : c)),
      activeCharacter: s.activeCharacter?.id === id ? updated : s.activeCharacter,
    }));
  },

  shortRest: async (id) => {
    const updated = await characterService.shortRest(id);
    set((s) => ({
      activeCharacter: s.activeCharacter?.id === id ? updated : s.activeCharacter,
    }));
  },

  longRest: async (id) => {
    const updated = await characterService.longRest(id);
    set((s) => ({
      activeCharacter: s.activeCharacter?.id === id ? updated : s.activeCharacter,
    }));
  },

  addItem: async (charId, item) => {
    const newItem = await characterService.addItem(charId, item);
    set((s) => {
      if (s.activeCharacter?.id !== charId) return s;
      const inventory = [...(s.activeCharacter.inventory || []), newItem];
      return { activeCharacter: { ...s.activeCharacter, inventory } };
    });
  },

  updateItem: async (charId, itemId, data) => {
    const updated = await characterService.updateItem(charId, itemId, data);
    set((s) => {
      if (s.activeCharacter?.id !== charId) return s;
      const inventory = s.activeCharacter.inventory?.map((i: any) =>
        i.id === itemId ? updated : i
      );
      return { activeCharacter: { ...s.activeCharacter, inventory } };
    });
  },

  removeItem: async (charId, itemId) => {
    await characterService.removeItem(charId, itemId);
    set((s) => {
      if (s.activeCharacter?.id !== charId) return s;
      const inventory = s.activeCharacter.inventory?.filter((i: any) => i.id !== itemId);
      return { activeCharacter: { ...s.activeCharacter, inventory } };
    });
  },

  cacheCharacter: async (character) => {
    try {
      const key = `${CHARACTER_CACHE_KEY}:${character.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(character));
    } catch {}
  },

  loadCachedCharacter: async (id) => {
    try {
      const key = `${CHARACTER_CACHE_KEY}:${id}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },
}));
