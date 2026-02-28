import { Server, Socket } from "socket.io";
import * as sessionService from "../services/session.service.js";

export function registerGameHandlers(io: Server, socket: Socket) {
  // GM updates game state
  socket.on("game:update_state", async (data: { patch: Record<string, unknown> }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      await sessionService.updateGameState(sessionId, data.patch);
      socket.to(`session:${sessionId}`).emit("game:state_updated", { patch: data.patch });
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });

  // GM sets a new scene
  socket.on("game:set_scene", async (data: { description: string; mapId?: string; location?: string; timeOfDay?: string; weather?: string }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      const patch: Record<string, unknown> = { currentScene: data.description };
      if (data.location) patch.location = data.location;
      if (data.timeOfDay) patch.timeOfDay = data.timeOfDay;
      if (data.weather) patch.weather = data.weather;

      await sessionService.updateGameState(sessionId, patch);

      io.to(`session:${sessionId}`).emit("game:scene_set", data);
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });
}
