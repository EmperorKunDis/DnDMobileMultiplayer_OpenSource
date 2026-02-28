// ============================================================
// Session Summary AI Template
// ============================================================
// Generates end-of-session narrative summaries, updates NPC
// memories, and creates cliffhangers for the next session.
// Called when the GM ends a session.
// ============================================================

import type { AIMessage } from "@dnd/shared-types";

/**
 * System prompt for session summary generation.
 */
export const SESSION_SUMMARY_SYSTEM_PROMPT = `You are a D&D campaign chronicler. At the end of each game session, you create a narrative summary that captures the key events, decisions, and emotional moments.

SUMMARY GUIDELINES:
1. Write in PAST TENSE, THIRD PERSON: "The party ventured into...", "Thorin discovered..."
2. Length: 4-8 sentences capturing the session's arc
3. Highlight:
   - Major plot developments
   - Important character moments and decisions
   - Notable combat encounters (briefly)
   - New information or revelations
   - NPC interactions that mattered
4. Tone should match the session's overall feel
5. End with the current situation and any unresolved threads

NPC MEMORY UPDATES:
For each NPC who interacted with the party, write a brief 1-2 sentence memory from that NPC's perspective. This is what the NPC remembers and will reference in future sessions.

CLIFFHANGER:
If appropriate, suggest a dramatic hook or question that creates anticipation for the next session.

RESPONSE FORMAT — Valid JSON:
{
  "summary": "4-8 sentence narrative summary of the session",
  "keyEvents": ["bullet point 1", "bullet point 2", "..."],
  "npcMemoryUpdates": [
    {"npcId": "id", "npcName": "name", "memory": "What this NPC remembers"}
  ],
  "cliffhanger": "A dramatic hook for next session (or null if the session ended at a natural stopping point)",
  "xpSuggestion": "Brief note on XP-worthy achievements"
}`;

/**
 * Builds messages for end-of-session summary.
 */
export function buildSessionSummaryMessages(params: {
  campaignName: string;
  sessionName: string;
  sessionNumber?: number;
  worldLore: string | null;
  partyMembers: Array<{
    characterName: string;
    className: string;
    playerName: string;
  }>;
  npcsInteracted: Array<{
    npcId: string;
    npcName: string;
    interactions: string;
  }>;
  keyActions: string[];
  chatHighlights: string[];
  combatEncounters: Array<{
    name: string;
    outcome: string;
    rounds: number;
  }>;
  previousSessionSummary?: string;
}): AIMessage[] {
  const messages: AIMessage[] = [];

  messages.push({
    role: "system",
    content: SESSION_SUMMARY_SYSTEM_PROMPT,
  });

  const contextParts: string[] = [];

  contextParts.push(`## Campaign: ${params.campaignName}`);
  contextParts.push(`## Session: ${params.sessionName}${params.sessionNumber ? ` (#${params.sessionNumber})` : ""}`);

  if (params.previousSessionSummary) {
    contextParts.push(`\n## Previous Session Recap:\n${params.previousSessionSummary}`);
  }

  contextParts.push(`\n## Party Members:`);
  for (const member of params.partyMembers) {
    contextParts.push(`- ${member.characterName} (${member.className}) — played by ${member.playerName}`);
  }

  if (params.keyActions.length > 0) {
    contextParts.push(`\n## Key Events & Actions (chronological):`);
    for (const action of params.keyActions) {
      contextParts.push(`- ${action}`);
    }
  }

  if (params.combatEncounters.length > 0) {
    contextParts.push(`\n## Combat Encounters:`);
    for (const combat of params.combatEncounters) {
      contextParts.push(`- ${combat.name}: ${combat.outcome} (${combat.rounds} rounds)`);
    }
  }

  if (params.chatHighlights.length > 0) {
    contextParts.push(`\n## Notable Dialogue/RP Moments:`);
    for (const highlight of params.chatHighlights) {
      contextParts.push(`- ${highlight}`);
    }
  }

  if (params.npcsInteracted.length > 0) {
    contextParts.push(`\n## NPCs Interacted With (need memory updates):`);
    for (const npc of params.npcsInteracted) {
      contextParts.push(`- ${npc.npcName} (ID: ${npc.npcId}): ${npc.interactions}`);
    }
  }

  contextParts.push(`\nGenerate the session summary. Respond with JSON only.`);

  messages.push({
    role: "user",
    content: contextParts.join("\n"),
  });

  return messages;
}
