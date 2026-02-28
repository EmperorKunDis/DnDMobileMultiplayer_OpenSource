import { Server, Socket } from "socket.io";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export function registerChatHandlers(io: Server, socket: Socket) {
  // Send a chat message
  socket.on("chat:message", async (data: { content: string; type: string; whisperTo?: string }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      const message = await prisma.chatMessage.create({
        data: {
          sessionId,
          userId: socket.data.userId,
          senderName: socket.data.username,
          type: (data.type as any) || "CHAT",
          content: data.content,
          isWhisper: !!data.whisperTo,
          whisperTo: data.whisperTo || null,
        },
      });

      if (data.whisperTo) {
        // Send only to the target player and the sender
        const targetSockets = await io.in(`session:${sessionId}`).fetchSockets();
        for (const s of targetSockets) {
          if (s.data.userId === data.whisperTo || s.data.userId === socket.data.userId) {
            s.emit("chat:new_message", { message });
          }
        }
      } else {
        io.to(`session:${sessionId}`).emit("chat:new_message", { message });
      }
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });

  // Typing indicator
  socket.on("chat:typing", (data: { isTyping: boolean }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    socket.to(`session:${sessionId}`).emit("chat:user_typing", {
      userId: socket.data.userId,
      username: socket.data.username,
      isTyping: data.isTyping,
    });
  });
}
