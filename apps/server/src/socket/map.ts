import { Server, Socket } from "socket.io";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export function registerMapHandlers(io: Server, socket: Socket) {
  // GM switches the active map
  socket.on("map:switch", async (data: { mapId: string }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      await prisma.session.update({ where: { id: sessionId }, data: { activeMapId: data.mapId } });
      const map = await prisma.gameMap.findUnique({ where: { id: data.mapId } });
      if (map) {
        io.to(`session:${sessionId}`).emit("map:switched", { map });
      }
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });

  // Move a token
  socket.on("map:token_move", async (data: { tokenId: string; x: number; y: number }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    // Broadcast to all players
    io.to(`session:${sessionId}`).emit("map:token_moved", {
      tokenId: data.tokenId,
      x: data.x,
      y: data.y,
      movedBy: socket.data.username,
    });
  });

  // Add a token (GM)
  socket.on("map:token_add", (data: { token: any }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    const token = { id: `token-${Date.now()}`, ...data.token };
    io.to(`session:${sessionId}`).emit("map:token_added", { token });
  });

  // Remove a token (GM)
  socket.on("map:token_remove", (data: { tokenId: string }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    io.to(`session:${sessionId}`).emit("map:token_removed", { tokenId: data.tokenId });
  });

  // Reveal fog of war
  socket.on("map:fog_reveal", (data: { cells: Array<[number, number]> }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    // Broadcast fog update — client-side maintains full state
    io.to(`session:${sessionId}`).emit("map:fog_updated", { revealedCells: data.cells, action: "reveal" });
  });

  // Hide fog of war
  socket.on("map:fog_hide", (data: { cells: Array<[number, number]> }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    io.to(`session:${sessionId}`).emit("map:fog_updated", { revealedCells: data.cells, action: "hide" });
  });

  // Add marker
  socket.on("map:marker_add", (data: any) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    const marker = { id: `marker-${Date.now()}`, ...data };
    io.to(`session:${sessionId}`).emit("map:marker_added", { marker });
  });

  // Remove marker
  socket.on("map:marker_remove", (data: { markerId: string }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    io.to(`session:${sessionId}`).emit("map:marker_removed", { markerId: data.markerId });
  });

  // Ping location
  socket.on("map:ping", (data: { x: number; y: number }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    io.to(`session:${sessionId}`).emit("map:pinged", {
      x: data.x,
      y: data.y,
      username: socket.data.username,
    });
  });
}
