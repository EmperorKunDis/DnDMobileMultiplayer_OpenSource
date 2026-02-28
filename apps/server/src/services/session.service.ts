// ============================================================
// Session Service — Game Session Lifecycle Management
// ============================================================

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * Create a new game session for a campaign.
 */
export async function createSession(campaignId: string, name: string, gmId: string) {
  // Verify GM owns the campaign
  const campaign = await prisma.campaign.findFirst({
    where: { id: campaignId, gmId },
  });
  if (!campaign) throw new Error("Campaign not found or you are not the GM");

  return prisma.session.create({
    data: {
      campaignId,
      name,
      status: "PREPARING",
      gameState: {
        currentScene: "",
        location: "",
        timeOfDay: "morning",
        weather: "clear",
        ambientDescription: "",
        customData: {},
      },
    },
  });
}

/**
 * Get full session state with players and active map.
 */
export async function getSessionState(sessionId: string) {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      players: {
        include: {
          user: { select: { id: true, username: true, avatarUrl: true } },
          character: true,
        },
      },
      campaign: { select: { id: true, name: true, gmId: true } },
    },
  });
  if (!session) throw new Error("Session not found");

  let activeMap = null;
  if (session.activeMapId) {
    activeMap = await prisma.gameMap.findUnique({ where: { id: session.activeMapId } });
  }

  const recentMessages = await prisma.chatMessage.findMany({
    where: { sessionId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return { session, activeMap, recentMessages: recentMessages.reverse() };
}

/**
 * Join a session via invite code.
 */
export async function joinSession(inviteCode: string, userId: string, characterId: string) {
  const session = await prisma.session.findUnique({ where: { inviteCode } });
  if (!session) throw new Error("Invalid invite code");
  if (session.status !== "LOBBY" && session.status !== "ACTIVE") {
    throw new Error("Session is not accepting players");
  }

  // Verify character belongs to user
  const character = await prisma.character.findFirst({
    where: { id: characterId, userId },
  });
  if (!character) throw new Error("Character not found");

  // Check if already joined
  const existing = await prisma.sessionPlayer.findUnique({
    where: { sessionId_userId: { sessionId: session.id, userId } },
  });
  if (existing) {
    return prisma.sessionPlayer.update({
      where: { id: existing.id },
      data: { isConnected: true, isAIControlled: false, characterId },
      include: { character: true },
    });
  }

  return prisma.sessionPlayer.create({
    data: { sessionId: session.id, userId, characterId },
    include: { character: true },
  });
}

/**
 * Handle player disconnect — mark as AI controlled if enabled.
 */
export async function handlePlayerDisconnect(sessionId: string, userId: string, aiEnabled: boolean) {
  return prisma.sessionPlayer.updateMany({
    where: { sessionId, userId },
    data: {
      isConnected: false,
      isAIControlled: aiEnabled,
    },
  });
}

/**
 * Handle player reconnect — restore control from AI.
 */
export async function handlePlayerReconnect(sessionId: string, userId: string) {
  return prisma.sessionPlayer.updateMany({
    where: { sessionId, userId },
    data: {
      isConnected: true,
      isAIControlled: false,
    },
  });
}

/**
 * Update session status.
 */
export async function updateSessionStatus(
  sessionId: string,
  status: "PREPARING" | "LOBBY" | "ACTIVE" | "COMBAT" | "PAUSED" | "ENDED"
) {
  return prisma.session.update({
    where: { id: sessionId },
    data: { status },
  });
}

/**
 * Update game state (partial patch).
 */
export async function updateGameState(sessionId: string, patch: Record<string, unknown>) {
  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) throw new Error("Session not found");

  const currentState = (session.gameState as Record<string, unknown>) || {};
  const newState = { ...currentState, ...patch };

  return prisma.session.update({
    where: { id: sessionId },
    data: { gameState: newState },
  });
}
