import { apiClient } from "./api.client";

export const characterService = {
  list: () => apiClient.get<any[]>("/characters"),
  get: (id: string) => apiClient.get<any>(`/characters/${id}`),
  create: (data: any) => apiClient.post<any>("/characters", data),
  update: (id: string, data: any) => apiClient.patch<any>(`/characters/${id}`, data),
  delete: (id: string) => apiClient.delete<void>(`/characters/${id}`),

  // Level up
  levelUp: (id: string) => apiClient.post<any>(`/characters/${id}/level-up`),

  // Rest
  shortRest: (id: string) =>
    apiClient.post<any>(`/characters/${id}/rest`, { type: "short" }),
  longRest: (id: string) =>
    apiClient.post<any>(`/characters/${id}/rest`, { type: "long" }),

  // Inventory
  listInventory: (id: string) =>
    apiClient.get<any[]>(`/characters/${id}/inventory`),
  addItem: (id: string, item: any) =>
    apiClient.post<any>(`/characters/${id}/inventory`, item),
  updateItem: (id: string, itemId: string, data: any) =>
    apiClient.patch<any>(`/characters/${id}/inventory/${itemId}`, data),
  removeItem: (id: string, itemId: string) =>
    apiClient.delete<void>(`/characters/${id}/inventory/${itemId}`),
};
