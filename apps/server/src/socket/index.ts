// ============================================================
// Socket.IO Server Initialization
// ============================================================

import { Server as HTTPServer } from "http";
import { Server } from "socket.io";
import { verifyToken } from "../middleware/auth.js";
import { registerGameHandlers } from "./game.js";
import { registerCombatHandlers } from "./combat.js";
import { registerChatHandlers } from "./chat.js";
import { registerMapHandlers } from "./map.js";
import { registerDiceHandlers } from "./dice.js";
import * as sessionService from "../services/session.service.js";

export function initializeSocketIO(httpServer: HTTPServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || "*",
      methods: ["GET", "POST"],
    },
    pingTimeout: 30000,
    pingInterval: 10000,
  });

  // Authentication middleware — verify JWT on connection
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication required"));
    }
    try {
      const payload = verifyToken(token);
      socket.data.userId = payload.userId;
      socket.data.username = payload.username;
      socket.data.role = payload.role;
      socket.data.sessionId = null;
      socket.data.characterId = null;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.data.username} (${socket.id})`);

    // Session join
    socket.on("session:join", async (data: { sessionId: string; userId: string; characterId: string }) => {
      try {
        socket.data.sessionId = data.sessionId;
        socket.data.characterId = data.characterId;
        socket.join(`session:${data.sessionId}`);

        // Get full state for the joining player
        const state = await sessionService.getSessionState(data.sessionId);

        socket.emit("session:state_sync", {
          session: state.session,
          players: state.session.players,
          activeMap: state.activeMap,
          recentMessages: state.recentMessages,
        });

        // Notify others
        socket.to(`session:${data.sessionId}`).emit("session:player_joined", {
          player: { userId: data.userId, characterId: data.characterId },
          character: state.session.players.find((p: any) => p.userId === data.userId)?.character,
        });
      } catch (err) {
        socket.emit("ai:error", { message: (err as Error).message });
      }
    });

    // Session leave
    socket.on("session:leave", (data: { sessionId: string }) => {
      socket.leave(`session:${data.sessionId}`);
      socket.to(`session:${data.sessionId}`).emit("session:player_left", {
        userId: socket.data.userId,
        characterName: socket.data.username,
      });
      socket.data.sessionId = null;
      socket.data.characterId = null;
    });

    // Disconnect handling
    socket.on("disconnect", async () => {
      console.log(`Socket disconnected: ${socket.data.username} (${socket.id})`);
      const sessionId = socket.data.sessionId;
      if (sessionId) {
        try {
          await sessionService.handlePlayerDisconnect(sessionId, socket.data.userId, true);
          io.to(`session:${sessionId}`).emit("session:player_disconnected", {
            userId: socket.data.userId,
            characterName: socket.data.username,
            aiTakeover: true,
          });
        } catch (err) {
          console.error("Disconnect handler error:", err);
        }
      }
    });

    // Reconnect
    socket.on("session:reconnect", async (data: { sessionId: string; userId: string }) => {
      try {
        socket.data.sessionId = data.sessionId;
        socket.join(`session:${data.sessionId}`);
        await sessionService.handlePlayerReconnect(data.sessionId, data.userId);

        const state = await sessionService.getSessionState(data.sessionId);
        socket.emit("session:state_sync", {
          session: state.session,
          players: state.session.players,
          activeMap: state.activeMap,
          recentMessages: state.recentMessages,
        });

        socket.to(`session:${data.sessionId}`).emit("session:player_reconnected", {
          userId: data.userId,
          characterName: socket.data.username,
        });
      } catch (err) {
        socket.emit("ai:error", { message: (err as Error).message });
      }
    });

    // Register module-specific handlers
    registerGameHandlers(io, socket);
    registerCombatHandlers(io, socket);
    registerChatHandlers(io, socket);
    registerMapHandlers(io, socket);
    registerDiceHandlers(io, socket);
  });

  return io;
}
