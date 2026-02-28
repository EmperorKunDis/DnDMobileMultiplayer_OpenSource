// ============================================================
// AI Service — Wraps OpenRouter with Game Context & Logging
// ============================================================

import { PrismaClient } from "@prisma/client";
import { OpenRouterClient, parseAIJsonResponse, selectModelForPromptType, selectTemperatureForPromptType } from "../ai/openrouter.client.js";
import { buildFullNPCContext } from "../ai/context-builder.js";
import { buildNPCDialogueMessages } from "../ai/templates/npc-dialogue.js";
import { buildCombatAIMessages } from "../ai/templates/npc-combat.js";
import { buildCombatAutopilotMessages, buildRoleplayAutopilotMessages } from "../ai/templates/player-autopilot.js";
import { buildNarrationMessages } from "../ai/templates/narration.js";
import { buildEncounterGenMessages } from "../ai/templates/encounter-gen.js";
import { buildItemDescriptionMessages } from "../ai/templates/item-description.js";
import { buildSessionSummaryMessages } from "../ai/templates/session-summary.js";
import type { AIPromptType, AISettings, DEFAULT_AI_SETTINGS } from "@dnd/shared-types";

const prisma = new PrismaClient();

// Cache of OpenRouter clients per user API key
const clientCache = new Map<string, OpenRouterClient>();

function getClient(apiKey: string): OpenRouterClient {
  let client = clientCache.get(apiKey);
  if (!client) {
    client = new OpenRouterClient({
      apiKey,
      defaultModel: "anthropic/claude-sonnet-4",
      fallbackModel: "meta-llama/llama-3.1-8b-instruct",
      maxTokens: 512,
      temperature: 0.8,
      maxContextTokens: 8192,
    });
    clientCache.set(apiKey, client);
  }
  return client;
}

/**
 * Get the OpenRouter API key for a user. Falls back to server default.
 */
async function getApiKey(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { openrouterKey: true },
  });
  const key = user?.openrouterKey || process.env.OPENROUTER_DEFAULT_API_KEY;
  if (!key) throw new Error("No OpenRouter API key configured. Please set your API key in profile settings.");
  return key;
}

/**
 * Log an AI interaction to the database.
 */
async function logInteraction(params: {
  sessionId?: string;
  campaignId?: string;
  promptType: string;
  promptTokens: number;
  completionTokens: number;
  model: string;
  prompt: string;
  response: string;
  latencyMs: number;
  cost: number | null;
}) {
  await prisma.aIInteractionLog.create({ data: params });
}

// ============================================
// NPC DIALOGUE
// ============================================

export async function generateNPCDialogue(params: {
  userId: string;
  npcId: string;
  sessionId: string;
  playerMessage: string;
  playerCharacterId: string;
  skillCheck?: { type: string; result: number; dc: number; success: boolean };
}) {
  const apiKey = await getApiKey(params.userId);
  const client = getClient(apiKey);

  const npc = await prisma.nPC.findUnique({ where: { id: params.npcId } });
  if (!npc) throw new Error("NPC not found");

  const session = await prisma.session.findUnique({
    where: { id: params.sessionId },
    include: {
      campaign: true,
      players: { include: { character: true } },
    },
  });
  if (!session) throw new Error("Session not found");

  const recentMessages = await prisma.chatMessage.findMany({
    where: { sessionId: params.sessionId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const playerChar = session.players.find((p) => p.characterId === params.playerCharacterId)?.character;

  const messages = buildNPCDialogueMessages({
    npc: npc as any,
    campaignName: session.campaign.name,
    worldLore: session.campaign.worldLore,
    currentScene: (session.gameState as any)?.currentScene || "",
    presentCharacters: session.players.map((p) => ({
      name: p.character.name,
      race: p.character.race,
      className: p.character.className,
      level: p.character.level,
    })),
    recentMessages: recentMessages.reverse().map((m) => ({
      senderName: m.senderName,
      content: m.content,
    })),
    playerMessage: params.playerMessage,
    playerCharacterName: playerChar?.name || "Unknown",
    skillCheck: params.skillCheck,
  });

  const response = await client.chat({
    messages,
    promptType: "npc_dialogue",
    temperature: selectTemperatureForPromptType("npc_dialogue"),
    sessionId: params.sessionId,
  });

  await logInteraction({
    sessionId: params.sessionId,
    campaignId: session.campaignId,
    promptType: "npc_dialogue",
    promptTokens: response.promptTokens,
    completionTokens: response.completionTokens,
    model: response.model,
    prompt: params.playerMessage,
    response: response.content,
    latencyMs: response.latencyMs,
    cost: response.cost,
  });

  // Save as chat message
  await prisma.chatMessage.create({
    data: {
      sessionId: params.sessionId,
      senderName: npc.name,
      type: "NPC_DIALOGUE",
      content: response.content,
      metadata: { npcId: npc.id },
    },
  });

  return { npcId: npc.id, npcName: npc.name, dialogue: response.content };
}

// ============================================
// NARRATION
// ============================================

export async function generateNarration(params: {
  userId: string;
  sessionId: string;
  campaignId: string;
  scene: { location: string; timeOfDay: string; weather?: string; event: string };
  recentEvents?: string[];
}) {
  const apiKey = await getApiKey(params.userId);
  const client = getClient(apiKey);

  const campaign = await prisma.campaign.findUnique({ where: { id: params.campaignId } });
  if (!campaign) throw new Error("Campaign not found");

  const messages = buildNarrationMessages({
    campaignName: campaign.name,
    worldLore: campaign.worldLore,
    scene: params.scene,
    recentEvents: params.recentEvents || [],
    narrativeType: "scene",
  });

  const response = await client.chat({
    messages,
    promptType: "narration",
    temperature: selectTemperatureForPromptType("narration"),
    sessionId: params.sessionId,
  });

  await logInteraction({
    sessionId: params.sessionId,
    campaignId: params.campaignId,
    promptType: "narration",
    promptTokens: response.promptTokens,
    completionTokens: response.completionTokens,
    model: response.model,
    prompt: params.scene.event,
    response: response.content,
    latencyMs: response.latencyMs,
    cost: response.cost,
  });

  // Save as narration message
  await prisma.chatMessage.create({
    data: {
      sessionId: params.sessionId,
      senderName: "Narrator",
      type: "NARRATION",
      content: response.content,
    },
  });

  return { text: response.content };
}

// ============================================
// ENCOUNTER GENERATION
// ============================================

export async function generateEncounter(params: {
  userId: string;
  campaignId: string;
  partyLevel: number;
  partySize: number;
  environment: string;
  difficulty: "easy" | "medium" | "hard" | "deadly";
  theme?: string;
}) {
  const apiKey = await getApiKey(params.userId);
  const client = getClient(apiKey);

  const messages = buildEncounterGenMessages({
    partyLevel: params.partyLevel,
    partySize: params.partySize,
    environment: params.environment,
    difficulty: params.difficulty,
    theme: params.theme,
  });

  const response = await client.chat({
    messages,
    promptType: "encounter_gen",
    temperature: selectTemperatureForPromptType("encounter_gen"),
  });

  await logInteraction({
    campaignId: params.campaignId,
    promptType: "encounter_gen",
    promptTokens: response.promptTokens,
    completionTokens: response.completionTokens,
    model: response.model,
    prompt: `${params.difficulty} encounter in ${params.environment}`,
    response: response.content,
    latencyMs: response.latencyMs,
    cost: response.cost,
  });

  return parseAIJsonResponse(response.content);
}

// ============================================
// ITEM DESCRIPTION
// ============================================

export async function generateItemDescription(params: {
  userId: string;
  itemName: string;
  itemType: string;
  rarity: string;
  campaignLore?: string;
  locationFound?: string;
}) {
  const apiKey = await getApiKey(params.userId);
  const client = getClient(apiKey);

  const messages = buildItemDescriptionMessages({
    itemName: params.itemName,
    itemType: params.itemType,
    rarity: params.rarity,
    campaignLore: params.campaignLore,
    locationFound: params.locationFound,
  });

  const response = await client.chat({
    messages,
    promptType: "item_description",
    temperature: selectTemperatureForPromptType("item_description"),
    model: "meta-llama/llama-3.1-8b-instruct", // cheap model for routine
  });

  await logInteraction({
    promptType: "item_description",
    promptTokens: response.promptTokens,
    completionTokens: response.completionTokens,
    model: response.model,
    prompt: params.itemName,
    response: response.content,
    latencyMs: response.latencyMs,
    cost: response.cost,
  });

  return parseAIJsonResponse(response.content);
}

// ============================================
// AI USAGE STATS
// ============================================

export async function getUsageStats(userId: string) {
  const logs = await prisma.aIInteractionLog.findMany({
    where: { sessionId: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 1000,
  });

  const totalTokens = logs.reduce((sum, l) => sum + l.promptTokens + l.completionTokens, 0);
  const totalCost = logs.reduce((sum, l) => sum + (l.cost || 0), 0);
  const avgLatency = logs.length > 0
    ? logs.reduce((sum, l) => sum + l.latencyMs, 0) / logs.length
    : 0;

  return {
    totalRequests: logs.length,
    totalTokens,
    estimatedCostUSD: Math.round(totalCost * 10000) / 10000,
    averageLatencyMs: Math.round(avgLatency),
  };
}
