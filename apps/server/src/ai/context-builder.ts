// ============================================================
// AI Context Builder
// ============================================================
// Constructs optimized context windows for AI requests.
// Manages token budgets by selecting relevant information,
// summarizing old messages, and prioritizing recent events.
// ============================================================

import type {
  Campaign,
  Character,
  ChatMessage,
  GameState,
  NPC,
  SessionPlayer,
} from "@dnd/shared-types";

/**
 * Rough token estimation: ~4 characters per token (English text).
 * This is an approximation — actual tokenization depends on the model.
 */
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Trim text to fit within a token budget.
 */
function trimToTokenBudget(text: string, maxTokens: number): string {
  const estimatedChars = maxTokens * 4;
  if (text.length <= estimatedChars) return text;
  return text.slice(0, estimatedChars) + "\n... (truncated for context window)";
}

/**
 * Build world context from campaign data.
 * Included in most AI requests for world consistency.
 */
export function buildWorldContext(campaign: {
  name: string;
  worldLore: string | null;
  settings: Record<string, unknown>;
}): string {
  const parts: string[] = [];
  parts.push(`# Campaign: ${campaign.name}`);

  if (campaign.worldLore) {
    parts.push(`\n## World Lore:\n${campaign.worldLore}`);
  }

  return parts.join("\n");
}

/**
 * Build scene context from the current game state.
 */
export function buildSceneContext(gameState: GameState): string {
  const parts: string[] = [];
  parts.push(`## Current Scene:`);
  parts.push(`Location: ${gameState.location}`);
  parts.push(`Time: ${gameState.timeOfDay}`);
  if (gameState.weather) parts.push(`Weather: ${gameState.weather}`);
  if (gameState.currentScene) parts.push(`\n${gameState.currentScene}`);
  if (gameState.ambientDescription) parts.push(gameState.ambientDescription);
  return parts.join("\n");
}

/**
 * Build a summary of present player characters.
 */
export function buildPartyContext(
  players: Array<{
    character: {
      name: string;
      race: string;
      className: string;
      level: number;
      currentHitPoints: number;
      maxHitPoints: number;
      conditions: string[];
    };
    isConnected: boolean;
    isAIControlled: boolean;
  }>
): string {
  const parts: string[] = [];
  parts.push(`## Present Characters:`);

  for (const player of players) {
    const char = player.character;
    const status = !player.isConnected
      ? " [DISCONNECTED - AI controlled]"
      : "";
    const hpStatus =
      char.currentHitPoints < char.maxHitPoints
        ? ` HP: ${char.currentHitPoints}/${char.maxHitPoints}`
        : "";
    const conditions =
      char.conditions && char.conditions.length > 0
        ? ` [${char.conditions.join(", ")}]`
        : "";

    parts.push(
      `- ${char.name} (${char.race} ${char.className} lvl ${char.level})${hpStatus}${conditions}${status}`
    );
  }

  return parts.join("\n");
}

/**
 * Build conversation context from recent chat messages.
 * Limits to a specified number of messages to manage token usage.
 */
export function buildConversationContext(
  messages: Array<{
    senderName: string;
    content: string;
    type: string;
  }>,
  maxMessages: number = 20
): string {
  const relevantMessages = messages
    .filter(
      (m) =>
        m.type === "CHAT" ||
        m.type === "NPC_DIALOGUE" ||
        m.type === "ACTION" ||
        m.type === "NARRATION"
    )
    .slice(-maxMessages);

  if (relevantMessages.length === 0) return "";

  const parts: string[] = [];
  parts.push(`## Recent Conversation:`);

  for (const msg of relevantMessages) {
    const prefix =
      msg.type === "NARRATION"
        ? "[Narrator]"
        : msg.type === "ACTION"
          ? `[Action: ${msg.senderName}]`
          : msg.senderName;

    parts.push(`${prefix}: ${msg.content}`);
  }

  return parts.join("\n");
}

/**
 * Build complete AI context for NPC dialogue interactions.
 * Optimizes for token budget by prioritizing:
 * 1. NPC identity (most important)
 * 2. Current scene
 * 3. Recent conversation
 * 4. World lore (truncated if needed)
 * 5. Party composition
 */
export function buildFullNPCContext(params: {
  campaign: { name: string; worldLore: string | null; settings: Record<string, unknown> };
  gameState: GameState;
  npc: NPC;
  players: Array<{
    character: Character;
    isConnected: boolean;
    isAIControlled: boolean;
  }>;
  recentMessages: Array<{ senderName: string; content: string; type: string }>;
  maxTokens: number;
}): string {
  const { campaign, gameState, npc, players, recentMessages, maxTokens } =
    params;

  // Priority 1: NPC identity (always included in full)
  const npcContext = buildNPCIdentitySection(npc);
  let totalTokens = estimateTokens(npcContext);

  // Priority 2: Current scene
  const sceneContext = buildSceneContext(gameState);
  totalTokens += estimateTokens(sceneContext);

  // Priority 3: Recent conversation (last 10-20 messages)
  const conversationBudget = Math.floor((maxTokens - totalTokens) * 0.4);
  const maxMsgs = Math.min(20, Math.floor(conversationBudget / 30));
  const conversationContext = buildConversationContext(
    recentMessages,
    maxMsgs
  );
  totalTokens += estimateTokens(conversationContext);

  // Priority 4: World lore (truncated to fit)
  const loreBudget = Math.floor((maxTokens - totalTokens) * 0.6);
  const worldContext = trimToTokenBudget(
    buildWorldContext(campaign),
    loreBudget
  );
  totalTokens += estimateTokens(worldContext);

  // Priority 5: Party (compact, usually small)
  const partyContext = buildPartyContext(
    players.map((p) => ({
      character: {
        name: p.character.name,
        race: p.character.race,
        className: p.character.className,
        level: p.character.level,
        currentHitPoints: p.character.currentHitPoints,
        maxHitPoints: p.character.maxHitPoints,
        conditions: (p.character.conditions as string[]) || [],
      },
      isConnected: p.isConnected,
      isAIControlled: p.isAIControlled,
    }))
  );

  return [worldContext, npcContext, sceneContext, partyContext, conversationContext]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Build NPC identity section from NPC data.
 */
function buildNPCIdentitySection(npc: NPC): string {
  const parts: string[] = [];

  parts.push(`## Your Identity: ${npc.name}`);
  parts.push(`Race: ${npc.race}`);
  if (npc.occupation) parts.push(`Occupation: ${npc.occupation}`);
  if (npc.alignment) parts.push(`Alignment: ${npc.alignment}`);
  parts.push(`\nPersonality: ${npc.personality}`);
  if (npc.motivation) parts.push(`Motivation: ${npc.motivation}`);
  if (npc.speechPattern) parts.push(`Speech Pattern: ${npc.speechPattern}`);
  if (npc.attitude) parts.push(`Default Attitude: ${npc.attitude}`);
  if (npc.knownInfo) parts.push(`\nKnown Information: ${npc.knownInfo}`);
  if (npc.secrets)
    parts.push(`\nSecrets (reveal only if earned): ${npc.secrets}`);

  if (npc.memoryLog && npc.memoryLog.length > 0) {
    parts.push(`\nMemories from previous sessions:`);
    for (const memory of npc.memoryLog.slice(-5)) {
      parts.push(`- [${memory.date}] ${memory.summary}`);
    }
  }

  if (npc.relationshipMap && Object.keys(npc.relationshipMap).length > 0) {
    parts.push(`\nRelationships:`);
    for (const [name, rel] of Object.entries(npc.relationshipMap)) {
      parts.push(`- ${name}: ${rel}`);
    }
  }

  return parts.join("\n");
}

/**
 * Summarize a batch of messages for archiving.
 * Used to compress old messages before they exceed the context window.
 * Returns a prompt that should be sent to the AI for summarization.
 */
export function buildSummarizationPrompt(
  messages: Array<{ senderName: string; content: string; type: string }>,
  campaignName: string
): string {
  const transcript = messages
    .map((m) => `${m.senderName}: ${m.content}`)
    .join("\n");

  return `Summarize the following D&D session transcript from "${campaignName}" in 3-5 bullet points.
Focus on: key decisions, information revealed, combat outcomes, and character development.
Be factual and concise.

TRANSCRIPT:
${transcript}

SUMMARY (bullet points):`;
}
