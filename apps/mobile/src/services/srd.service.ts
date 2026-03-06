import { apiClient } from "./api.client";
import { buildQueryString, slugify } from "../utils/helpers";

export const srdService = {
  // Spells
  getSpells: (filters?: { class?: string; level?: number; school?: string }) =>
    apiClient.get<any[]>(`/srd/spells${buildQueryString(filters as any || {})}`),
  getSpell: (name: string) =>
    apiClient.get<any>(`/srd/spells/${slugify(name)}`),

  // Monsters
  getMonsters: (filters?: { cr?: string; type?: string; environment?: string }) =>
    apiClient.get<any[]>(`/srd/monsters${buildQueryString(filters as any || {})}`),
  getMonster: (name: string) =>
    apiClient.get<any>(`/srd/monsters/${slugify(name)}`),

  // Equipment
  getEquipment: (filters?: { type?: string; category?: string }) =>
    apiClient.get<any[]>(`/srd/equipment${buildQueryString(filters as any || {})}`),

  // Magic items
  getMagicItems: (filters?: { rarity?: string; type?: string }) =>
    apiClient.get<any[]>(`/srd/magic-items${buildQueryString(filters as any || {})}`),

  // Classes & Races
  getClasses: () => apiClient.get<any[]>("/srd/classes"),
  getClass: (name: string) => apiClient.get<any>(`/srd/classes/${slugify(name)}`),
  getRaces: () => apiClient.get<any[]>("/srd/races"),
  getRace: (name: string) => apiClient.get<any>(`/srd/races/${slugify(name)}`),

  // Conditions
  getConditions: () => apiClient.get<any[]>("/srd/conditions"),
};
