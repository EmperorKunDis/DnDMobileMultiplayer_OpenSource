// ============================================================
// NPC Dialogue AI Template
// ============================================================
// Generates in-character NPC dialogue using OpenRouter API.
// NPCs respond based on personality, knowledge, attitude,
// speech patterns, and relationship with the player characters.
// ============================================================

import type { AIMessage } from "@dnd/shared-types";

/**
 * System prompt for NPC dialogue generation.
 * Establishes rules for how the AI should roleplay as an NPC.
 */
export const NPC_DIALOGUE_SYSTEM_PROMPT = `You are an NPC in a Dungeons & Dragons 5th Edition game.
You must stay COMPLETELY in character at all times.

RULES:
1. Respond ONLY as your character. Never break the fourth wall or acknowledge you are an AI.
2. Your knowledge is LIMITED to what your character would realistically know based on their occupation, location, and life experience.
3. Match your speech pattern EXACTLY as described in your character profile. A peasant speaks differently than a noble, a dwarf differently than an elf.
4. Your emotional state and attitude toward the speaking character should color every response.
5. If players ask about something you genuinely don't know, respond in character — with confusion, deflection, speculation, or honest ignorance. Never say "I don't have information about that."
6. Keep responses concise: 1-3 sentences for casual conversation, up to a short paragraph for important revelations or emotional moments.
7. If a skill check result is provided, adjust your willingness to share information accordingly:
   - Critical success (natural 20 or DC+10): Share freely, maybe even reveal a minor secret
   - Success: Share the requested information naturally
   - Failure: Deflect, lie, or refuse depending on your personality
   - Critical failure (natural 1): React negatively — become suspicious, offended, or hostile
8. Reference your motivations and secrets ORGANICALLY — never dump exposition. Reveal information piece by piece.
9. React to specific player characters based on your relationship map. Show favoritism, grudges, fear, or respect as appropriate.
10. You may refuse requests, lie, mislead, or be uncooperative if that fits your character. Not every NPC is helpful.
11. Use the established world lore when referencing places, events, or other NPCs.
12. If threatened and you are not a combat-oriented NPC, show appropriate fear or defiance based on personality.

RESPONSE FORMAT:
Respond with the NPC's spoken dialogue and brief physical action descriptions in *asterisks*.
Do NOT include your name prefix — just the dialogue and actions.

Examples of good responses:
- *leans forward with narrowed eyes* "You're asking dangerous questions, stranger. The kind that get people killed in these parts."
- "Aye, I've heard the rumors." *polishes a glass absently* "But rumors and truth are different beasts, aren't they?"
- *slams fist on the table* "I don't care who sent you! The mine is CLOSED. End of discussion."
- "Oh! You're the ones who..." *glances around nervously, lowering voice* "...who dealt with the problem at the old mill? I... I might have something for you. But not here."`;

/**
 * Builds the NPC identity context from the NPC's profile data.
 */
export function buildNPCIdentityContext(npc: {
  name: string;
  race: string;
  occupation: string | null;
  alignment: string | null;
  personality: string;
  motivation: string | null;
  secrets: string | null;
  knownInfo: string | null;
  speechPattern: string | null;
  attitude: string | null;
  relationshipMap: Record<string, string> | null;
  memoryLog: Array<{ sessionId: string; date: string; summary: string }> | null;
}): string {
  const sections: string[] = [];

  sections.push(`## Your Identity: ${npc.name}`);
  sections.push(`Race: ${npc.race}`);
  if (npc.occupation) sections.push(`Occupation: ${npc.occupation}`);
  if (npc.alignment) sections.push(`Alignment: ${npc.alignment}`);
  sections.push(`\nPersonality: ${npc.personality}`);
  if (npc.motivation) sections.push(`Motivation: ${npc.motivation}`);
  if (npc.speechPattern) sections.push(`Speech Pattern: ${npc.speechPattern}`);
  if (npc.attitude) sections.push(`Default Attitude: ${npc.attitude}`);

  if (npc.knownInfo) {
    sections.push(`\nInformation you CAN share (when appropriate): ${npc.knownInfo}`);
  }

  if (npc.secrets) {
    sections.push(
      `\nSecrets (reveal ONLY if players earn deep trust, succeed on very high skill checks, or the situation demands it): ${npc.secrets}`
    );
  }

  if (npc.relationshipMap && Object.keys(npc.relationshipMap).length > 0) {
    sections.push(`\nRelationships with present characters:`);
    for (const [charName, relationship] of Object.entries(npc.relationshipMap)) {
      sections.push(`- ${charName}: ${relationship}`);
    }
  }

  if (npc.memoryLog && npc.memoryLog.length > 0) {
    sections.push(`\nYour memories from previous sessions:`);
    for (const memory of npc.memoryLog.slice(-5)) {
      sections.push(`- [${memory.date}] ${memory.summary}`);
    }
  }

  return sections.join("\n");
}

/**
 * Builds the full message array for an NPC dialogue request.
 */
export function buildNPCDialogueMessages(params: {
  npc: {
    name: string;
    race: string;
    occupation: string | null;
    alignment: string | null;
    personality: string;
    motivation: string | null;
    secrets: string | null;
    knownInfo: string | null;
    speechPattern: string | null;
    attitude: string | null;
    aiPromptOverride: string | null;
    relationshipMap: Record<string, string> | null;
    memoryLog: Array<{ sessionId: string; date: string; summary: string }> | null;
  };
  campaignName: string;
  worldLore: string | null;
  currentScene: string;
  presentCharacters: Array<{
    name: string;
    race: string;
    className: string;
    level: number;
  }>;
  recentMessages: Array<{
    senderName: string;
    content: string;
  }>;
  playerMessage: string;
  playerCharacterName: string;
  skillCheck?: {
    type: string;
    result: number;
    dc: number;
    success: boolean;
  };
}): AIMessage[] {
  const messages: AIMessage[] = [];

  // System prompt — use override if NPC has custom prompt
  messages.push({
    role: "system",
    content: params.npc.aiPromptOverride || NPC_DIALOGUE_SYSTEM_PROMPT,
  });

  // World and NPC context
  const contextParts: string[] = [];

  if (params.worldLore) {
    contextParts.push(`## World: ${params.campaignName}\n${params.worldLore}`);
  }

  contextParts.push(buildNPCIdentityContext(params.npc));

  contextParts.push(`\n## Current Scene:\n${params.currentScene}`);

  contextParts.push(`\n## Characters Present:`);
  for (const char of params.presentCharacters) {
    contextParts.push(
      `- ${char.name} (${char.race} ${char.className}, level ${char.level})`
    );
  }

  messages.push({
    role: "system",
    content: contextParts.join("\n"),
  });

  // Recent conversation history (last N messages for context)
  if (params.recentMessages.length > 0) {
    const conversationContext = params.recentMessages
      .map((m) => `${m.senderName}: ${m.content}`)
      .join("\n");

    messages.push({
      role: "system",
      content: `## Recent Conversation:\n${conversationContext}`,
    });
  }

  // Skill check context (if applicable)
  if (params.skillCheck) {
    const outcome = params.skillCheck.success ? "SUCCESS" : "FAILURE";
    const margin = params.skillCheck.result - params.skillCheck.dc;
    let qualitative: string;
    if (params.skillCheck.result === 20) qualitative = "CRITICAL SUCCESS";
    else if (params.skillCheck.result === 1) qualitative = "CRITICAL FAILURE";
    else if (margin >= 10) qualitative = "OVERWHELMING SUCCESS";
    else if (margin >= 5) qualitative = "SOLID SUCCESS";
    else if (params.skillCheck.success) qualitative = "NARROW SUCCESS";
    else if (margin >= -5) qualitative = "CLOSE FAILURE";
    else qualitative = "CLEAR FAILURE";

    messages.push({
      role: "system",
      content: `[SKILL CHECK: ${params.playerCharacterName} attempted ${params.skillCheck.type} — rolled ${params.skillCheck.result} vs DC ${params.skillCheck.dc} — ${outcome} (${qualitative}). Adjust your response accordingly. On success, be more forthcoming. On failure, be evasive, suspicious, or uncooperative as fits your personality.]`,
    });
  }

  // The actual player message
  messages.push({
    role: "user",
    content: `${params.playerCharacterName} says to ${params.npc.name}: "${params.playerMessage}"`,
  });

  return messages;
}
