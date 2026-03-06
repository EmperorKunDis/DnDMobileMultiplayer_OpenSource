import { io, Socket } from "socket.io-client";
import {
  SOCKET_URL,
  SOCKET_RECONNECT_ATTEMPTS,
  SOCKET_RECONNECT_DELAY,
} from "../utils/constants";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from "@dnd/shared-types/src/socket-events";

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

type ConnectionState = "disconnected" | "connecting" | "connected";

class SocketClient {
  private socket: TypedSocket | null = null;
  private connectionState: ConnectionState = "disconnected";
  private stateListeners: Set<(state: ConnectionState) => void> = new Set();

  connect(token: string): TypedSocket {
    if (this.socket?.connected) return this.socket;

    this.setConnectionState("connecting");

    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ["websocket"],
      reconnection: true,
      reconnectionDelay: SOCKET_RECONNECT_DELAY,
      reconnectionAttempts: SOCKET_RECONNECT_ATTEMPTS,
      timeout: 10_000,
    }) as TypedSocket;

    this.socket.on("connect", () => {
      this.setConnectionState("connected");
    });

    this.socket.on("disconnect", () => {
      this.setConnectionState("disconnected");
    });

    this.socket.on("connect_error", (error) => {
      console.warn("[Socket] Connection error:", error.message);
      this.setConnectionState("disconnected");
    });

    return this.socket;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.setConnectionState("disconnected");
  }

  getSocket(): TypedSocket | null {
    return this.socket;
  }

  isConnected(): boolean {
    return this.connectionState === "connected";
  }

  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  onConnectionStateChange(listener: (state: ConnectionState) => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  // Emit helpers
  joinSession(sessionId: string, characterId: string): void {
    this.socket?.emit("session:join", { sessionId, characterId });
  }

  leaveSession(sessionId: string): void {
    this.socket?.emit("session:leave", { sessionId });
  }

  sendChatMessage(content: string, type?: string, whisperTo?: string): void {
    this.socket?.emit("chat:message", { content, type, whisperTo } as any);
  }

  setTyping(isTyping: boolean): void {
    this.socket?.emit("chat:typing", { isTyping } as any);
  }

  rollDice(notation: string, label?: string, type?: string): void {
    this.socket?.emit("dice:roll", { notation, label, type } as any);
  }

  moveToken(tokenId: string, x: number, y: number): void {
    this.socket?.emit("map:token_move", { tokenId, x, y } as any);
  }

  ping(x: number, y: number): void {
    this.socket?.emit("map:ping", { x, y } as any);
  }

  private setConnectionState(state: ConnectionState): void {
    this.connectionState = state;
    this.stateListeners.forEach((listener) => listener(state));
  }
}

export const socketClient = new SocketClient();
