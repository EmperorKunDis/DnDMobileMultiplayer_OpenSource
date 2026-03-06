import { apiClient } from "./api.client";

export const sessionService = {
  create: (campaignId: string, name: string) =>
    apiClient.post<any>("/sessions", { campaignId, name }),

  get: (id: string) => apiClient.get<any>(`/sessions/${id}`),

  // Join flow
  getByInviteCode: (inviteCode: string) =>
    apiClient.get<any>(`/sessions/join/${inviteCode}`),

  join: (inviteCode: string, characterId: string) =>
    apiClient.post<any>(`/sessions/join/${inviteCode}`, { characterId }),

  // QR code (returns PNG buffer)
  getQRCode: async (sessionId: string): Promise<string> => {
    const response = await apiClient.getRaw(`/sessions/${sessionId}/qr`);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  },

  // Status management
  updateStatus: (sessionId: string, status: string) =>
    apiClient.patch<any>(`/sessions/${sessionId}/status`, { status }),

  // Combat log
  getCombatLog: (sessionId: string) =>
    apiClient.get<any[]>(`/sessions/${sessionId}/combat-log`),
};
