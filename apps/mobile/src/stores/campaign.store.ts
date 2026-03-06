import { create } from "zustand";
import { campaignService } from "../services/campaign.service";

interface CampaignState {
  campaigns: any[];
  currentCampaign: any | null;
  npcs: any[];
  maps: any[];
  encounters: any[];
  notes: any[];
  isLoading: boolean;
  error: string | null;

  // Campaign CRUD
  fetchCampaigns: () => Promise<void>;
  fetchCampaignDetail: (id: string) => Promise<void>;
  createCampaign: (data: {
    name: string;
    description?: string;
    worldLore?: string;
    settings?: any;
  }) => Promise<any>;
  updateCampaign: (id: string, data: any) => Promise<void>;
  deleteCampaign: (id: string) => Promise<void>;

  // NPC management
  createNPC: (campaignId: string, data: any) => Promise<void>;
  updateNPC: (campaignId: string, npcId: string, data: any) => Promise<void>;
  deleteNPC: (campaignId: string, npcId: string) => Promise<void>;

  // Map management
  createMap: (campaignId: string, data: any) => Promise<void>;
  deleteMap: (campaignId: string, mapId: string) => Promise<void>;

  // Encounter management
  createEncounter: (campaignId: string, data: any) => Promise<void>;
  deleteEncounter: (campaignId: string, encounterId: string) => Promise<void>;

  // Notes
  createNote: (campaignId: string, data: any) => Promise<void>;
  deleteNote: (campaignId: string, noteId: string) => Promise<void>;

  clearCurrent: () => void;
}

export const useCampaignStore = create<CampaignState>((set, get) => ({
  campaigns: [],
  currentCampaign: null,
  npcs: [],
  maps: [],
  encounters: [],
  notes: [],
  isLoading: false,
  error: null,

  fetchCampaigns: async () => {
    set({ isLoading: true, error: null });
    try {
      const campaigns = await campaignService.list();
      set({ campaigns, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  fetchCampaignDetail: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const campaign = await campaignService.get(id);
      set({
        currentCampaign: campaign,
        npcs: campaign.npcs || [],
        maps: campaign.maps || [],
        encounters: campaign.encounters || [],
        notes: campaign.notes || [],
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  createCampaign: async (data) => {
    const campaign = await campaignService.create(data);
    set((s) => ({ campaigns: [...s.campaigns, campaign] }));
    return campaign;
  },

  updateCampaign: async (id, data) => {
    const updated = await campaignService.update(id, data);
    set((s) => ({
      campaigns: s.campaigns.map((c) => (c.id === id ? updated : c)),
      currentCampaign: s.currentCampaign?.id === id ? updated : s.currentCampaign,
    }));
  },

  deleteCampaign: async (id) => {
    await campaignService.delete(id);
    set((s) => ({
      campaigns: s.campaigns.filter((c) => c.id !== id),
      currentCampaign: s.currentCampaign?.id === id ? null : s.currentCampaign,
    }));
  },

  createNPC: async (campaignId, data) => {
    const npc = await campaignService.createNPC(campaignId, data);
    set((s) => ({ npcs: [...s.npcs, npc] }));
  },

  updateNPC: async (campaignId, npcId, data) => {
    const npc = await campaignService.updateNPC(campaignId, npcId, data);
    set((s) => ({ npcs: s.npcs.map((n) => (n.id === npcId ? npc : n)) }));
  },

  deleteNPC: async (campaignId, npcId) => {
    await campaignService.deleteNPC(campaignId, npcId);
    set((s) => ({ npcs: s.npcs.filter((n) => n.id !== npcId) }));
  },

  createMap: async (campaignId, data) => {
    const map = await campaignService.createMap(campaignId, data);
    set((s) => ({ maps: [...s.maps, map] }));
  },

  deleteMap: async (campaignId, mapId) => {
    await campaignService.deleteMap(campaignId, mapId);
    set((s) => ({ maps: s.maps.filter((m) => m.id !== mapId) }));
  },

  createEncounter: async (campaignId, data) => {
    const enc = await campaignService.createEncounter(campaignId, data);
    set((s) => ({ encounters: [...s.encounters, enc] }));
  },

  deleteEncounter: async (campaignId, encounterId) => {
    await campaignService.deleteEncounter(campaignId, encounterId);
    set((s) => ({ encounters: s.encounters.filter((e) => e.id !== encounterId) }));
  },

  createNote: async (campaignId, data) => {
    const note = await campaignService.createNote(campaignId, data);
    set((s) => ({ notes: [...s.notes, note] }));
  },

  deleteNote: async (campaignId, noteId) => {
    await campaignService.deleteNote(campaignId, noteId);
    set((s) => ({ notes: s.notes.filter((n) => n.id !== noteId) }));
  },

  clearCurrent: () =>
    set({ currentCampaign: null, npcs: [], maps: [], encounters: [], notes: [] }),
}));
