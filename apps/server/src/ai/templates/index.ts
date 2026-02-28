// Re-export all AI prompt templates
export {
  NPC_DIALOGUE_SYSTEM_PROMPT,
  buildNPCDialogueMessages,
  buildNPCIdentityContext,
} from "./npc-dialogue";

export {
  NPC_COMBAT_SYSTEM_PROMPT,
  buildCombatAIMessages,
} from "./npc-combat";

export {
  PLAYER_AUTOPILOT_SYSTEM_PROMPT,
  buildCombatAutopilotMessages,
  buildRoleplayAutopilotMessages,
} from "./player-autopilot";

export {
  NARRATION_SYSTEM_PROMPT,
  buildNarrationMessages,
  buildCombatNarrationMessages,
  buildPostCombatNarrationMessages,
} from "./narration";

export {
  ENCOUNTER_GEN_SYSTEM_PROMPT,
  buildEncounterGenMessages,
} from "./encounter-gen";

export {
  ITEM_DESCRIPTION_SYSTEM_PROMPT,
  buildItemDescriptionMessages,
  buildLootDescriptionMessages,
} from "./item-description";

export {
  SESSION_SUMMARY_SYSTEM_PROMPT,
  buildSessionSummaryMessages,
} from "./session-summary";
