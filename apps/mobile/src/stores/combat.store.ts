import { create } from "zustand";
import { socketClient } from "../services/socket.client";

interface CombatantEntry {
  id: string;
  name: string;
  initiative: number;
  isNPC: boolean;
  currentHP: number;
  maxHP: number;
  armorClass: number;
  conditions: string[];
  characterId?: string;
  npcId?: string;
}

interface CombatLogEntry {
  id: string;
  round: number;
  actorName: string;
  action: string;
  targetName?: string;
  roll?: number;
  damage?: number;
  description: string;
  timestamp: string;
}

interface CombatState {
  isInCombat: boolean;
  turnOrder: CombatantEntry[];
  currentTurnIndex: number;
  currentRound: number;
  combatLog: CombatLogEntry[];
  encounterName: string;

  // GM actions (emit socket events)
  startCombat: (data: any) => void;
  endCombat: () => void;
  nextTurn: () => void;
  addCombatant: (data: any) => void;
  removeCombatant: (id: string) => void;
  updateHP: (combatantId: string, newHP: number) => void;
  logAction: (data: any) => void;

  // Socket event handlers
  handleCombatStarted: (data: any) => void;
  handleCombatEnded: (data: any) => void;
  handleTurnChanged: (data: any) => void;
  handleActionResolved: (data: any) => void;
  handleHPChanged: (data: any) => void;
  handleCombatantAdded: (data: any) => void;
  handleCombatantRemoved: (data: any) => void;

  // Helpers
  getCurrentCombatant: () => CombatantEntry | null;
  isMyTurn: (characterId: string) => boolean;
}

export const useCombatStore = create<CombatState>((set, get) => ({
  isInCombat: false,
  turnOrder: [],
  currentTurnIndex: 0,
  currentRound: 1,
  combatLog: [],
  encounterName: "",

  // GM actions — emit socket events
  startCombat: (data) => {
    socketClient.getSocket()?.emit("combat:start", data);
  },

  endCombat: () => {
    socketClient.getSocket()?.emit("combat:end", {});
  },

  nextTurn: () => {
    socketClient.getSocket()?.emit("combat:next_turn", {});
  },

  addCombatant: (data) => {
    socketClient.getSocket()?.emit("combat:add_combatant", data);
  },

  removeCombatant: (id) => {
    socketClient.getSocket()?.emit("combat:remove_combatant", { combatantId: id });
  },

  updateHP: (combatantId, newHP) => {
    socketClient.getSocket()?.emit("combat:update_hp", { combatantId, newHP });
  },

  logAction: (data) => {
    socketClient.getSocket()?.emit("combat:action", data);
  },

  // Socket event handlers
  handleCombatStarted: (data) => {
    set({
      isInCombat: true,
      turnOrder: data.turnOrder || [],
      currentTurnIndex: 0,
      currentRound: 1,
      combatLog: [],
      encounterName: data.encounterName || "Combat",
    });
  },

  handleCombatEnded: (_data) => {
    set({
      isInCombat: false,
      turnOrder: [],
      currentTurnIndex: 0,
      currentRound: 1,
    });
  },

  handleTurnChanged: (data) => {
    set({
      currentTurnIndex: data.currentTurnIndex,
      currentRound: data.round || get().currentRound,
    });
  },

  handleActionResolved: (data) => {
    set((s) => ({
      combatLog: [...s.combatLog, data.entry],
    }));
  },

  handleHPChanged: (data) => {
    set((s) => ({
      turnOrder: s.turnOrder.map((c) =>
        c.id === data.combatantId ? { ...c, currentHP: data.newHP } : c
      ),
    }));
  },

  handleCombatantAdded: (data) => {
    set((s) => ({
      turnOrder: [...s.turnOrder, data.combatant].sort(
        (a, b) => b.initiative - a.initiative
      ),
    }));
  },

  handleCombatantRemoved: (data) => {
    set((s) => {
      const newOrder = s.turnOrder.filter((c) => c.id !== data.combatantId);
      const newIndex = Math.min(s.currentTurnIndex, newOrder.length - 1);
      return { turnOrder: newOrder, currentTurnIndex: Math.max(0, newIndex) };
    });
  },

  getCurrentCombatant: () => {
    const { turnOrder, currentTurnIndex } = get();
    return turnOrder[currentTurnIndex] || null;
  },

  isMyTurn: (characterId) => {
    const current = get().getCurrentCombatant();
    return current?.characterId === characterId;
  },
}));
