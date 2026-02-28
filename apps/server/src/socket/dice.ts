import { Server, Socket } from "socket.io";
import { roll } from "@dnd/dice-engine";

export function registerDiceHandlers(io: Server, socket: Socket) {
  socket.on("dice:roll", (data: {
    notation: string;
    type?: string;
    advantage?: boolean;
    disadvantage?: boolean;
    label?: string;
  }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      const result = roll(data.notation, {
        advantage: data.advantage,
        disadvantage: data.disadvantage,
        label: data.label,
        type: data.type as any,
      });

      // Broadcast to all session players
      io.to(`session:${sessionId}`).emit("dice:result", {
        userId: socket.data.userId,
        username: socket.data.username,
        ...result,
      });
    } catch (err) {
      socket.emit("ai:error", { message: `Invalid dice notation: ${data.notation}` });
    }
  });
}
