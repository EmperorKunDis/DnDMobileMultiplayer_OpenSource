import { create } from "zustand";
import { socketClient } from "../services/socket.client";

interface ChatMessage {
  id: string;
  type: "CHAT" | "NARRATION" | "DICE_ROLL" | "SYSTEM" | "NPC_DIALOGUE" | "ACTION" | "WHISPER";
  senderName: string;
  senderId?: string;
  content: string;
  npcName?: string;
  diceResult?: any;
  whisperTo?: string;
  timestamp: string;
}

interface ChatState {
  messages: ChatMessage[];
  typingUsers: Map<string, string>; // userId -> username
  maxMessages: number;

  sendMessage: (content: string) => void;
  sendWhisper: (content: string, targetUserId: string) => void;
  setTyping: (isTyping: boolean) => void;

  // Socket event handlers
  handleNewMessage: (data: any) => void;
  handleUserTyping: (data: any) => void;

  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  typingUsers: new Map(),
  maxMessages: 500,

  sendMessage: (content) => {
    socketClient.sendChatMessage(content, "CHAT");
  },

  sendWhisper: (content, targetUserId) => {
    socketClient.sendChatMessage(content, "WHISPER", targetUserId);
  },

  setTyping: (isTyping) => {
    socketClient.setTyping(isTyping);
  },

  handleNewMessage: (data) => {
    const message: ChatMessage = {
      id: data.id || `msg_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      type: data.type || "CHAT",
      senderName: data.senderName || data.username || "Unknown",
      senderId: data.senderId || data.userId,
      content: data.content || data.message,
      npcName: data.npcName,
      diceResult: data.diceResult,
      whisperTo: data.whisperTo,
      timestamp: data.timestamp || new Date().toISOString(),
    };

    set((s) => {
      const messages = [...s.messages, message];
      // Keep last N messages
      if (messages.length > s.maxMessages) {
        return { messages: messages.slice(-s.maxMessages) };
      }
      return { messages };
    });
  },

  handleUserTyping: (data) => {
    set((s) => {
      const newTyping = new Map(s.typingUsers);
      if (data.isTyping) {
        newTyping.set(data.userId, data.username);
      } else {
        newTyping.delete(data.userId);
      }
      return { typingUsers: newTyping };
    });
  },

  clearMessages: () => set({ messages: [], typingUsers: new Map() }),
}));
