import { apiClient } from "./api.client";
import { buildQueryString } from "../utils/helpers";

export const campaignService = {
  // Campaigns
  list: () => apiClient.get<any[]>("/campaigns"),
  get: (id: string) => apiClient.get<any>(`/campaigns/${id}`),
  create: (data: { name: string; description?: string; worldLore?: string; settings?: any }) =>
    apiClient.post<any>("/campaigns", data),
  update: (id: string, data: any) => apiClient.patch<any>(`/campaigns/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/campaigns/${id}`),

  // NPCs
  listNPCs: (campaignId: string) => apiClient.get<any[]>(`/campaigns/${campaignId}/npcs`),
  createNPC: (campaignId: string, data: any) =>
    apiClient.post<any>(`/campaigns/${campaignId}/npcs`, data),
  updateNPC: (campaignId: string, npcId: string, data: any) =>
    apiClient.patch<any>(`/campaigns/${campaignId}/npcs/${npcId}`, data),
  deleteNPC: (campaignId: string, npcId: string) =>
    apiClient.delete<void>(`/campaigns/${campaignId}/npcs/${npcId}`),

  // Maps
  listMaps: (campaignId: string) => apiClient.get<any[]>(`/campaigns/${campaignId}/maps`),
  createMap: (campaignId: string, data: any) =>
    apiClient.post<any>(`/campaigns/${campaignId}/maps`, data),
  updateMap: (campaignId: string, mapId: string, data: any) =>
    apiClient.patch<any>(`/campaigns/${campaignId}/maps/${mapId}`, data),
  deleteMap: (campaignId: string, mapId: string) =>
    apiClient.delete<void>(`/campaigns/${campaignId}/maps/${mapId}`),

  // Encounters
  listEncounters: (campaignId: string) =>
    apiClient.get<any[]>(`/campaigns/${campaignId}/encounters`),
  createEncounter: (campaignId: string, data: any) =>
    apiClient.post<any>(`/campaigns/${campaignId}/encounters`, data),
  deleteEncounter: (campaignId: string, encounterId: string) =>
    apiClient.delete<void>(`/campaigns/${campaignId}/encounters/${encounterId}`),

  // Notes
  listNotes: (campaignId: string) => apiClient.get<any[]>(`/campaigns/${campaignId}/notes`),
  createNote: (campaignId: string, data: { title: string; content: string; isSecret?: boolean }) =>
    apiClient.post<any>(`/campaigns/${campaignId}/notes`, data),
  deleteNote: (campaignId: string, noteId: string) =>
    apiClient.delete<void>(`/campaigns/${campaignId}/notes/${noteId}`),
};
