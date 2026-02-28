// ============================================================
// AI Integration Types — OpenRouter API & Prompt System
// ============================================================

// ============================================
// OPENROUTER CONFIG & API
// ============================================

export interface OpenRouterConfig {
  apiKey: string;
  defaultModel: string; // "anthropic/claude-sonnet-4"
  fallbackModel: string; // "meta-llama/llama-3.1-8b-instruct"
  maxTokens: number; // default: 1024
  temperature: number; // 0.8 for creative, 0.3 for combat
  maxContextTokens: number; // 8192
}

export interface AIRequest {
  messages: AIMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  sessionId?: string;
  campaignId?: string;
  promptType: AIPromptType;
}

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type AIPromptType =
  | "npc_dialogue"
  | "npc_combat"
  | "player_autopilot"
  | "narration"
  | "encounter_gen"
  | "item_description"
  | "session_summary"
  | "npc_memory_summary";

export interface AIResponse {
  content: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  latencyMs: number;
  cost: number | null;
}

// ============================================
// AI SETTINGS (per-campaign / per-user)
// ============================================

export interface AISettings {
  model: string;
  fallbackModel: string;
  maxTokensPerRequest: number; // cap per single request (default: 512)
  maxTokensPerSession: number; // session budget (default: 50000)
  maxTokensPerMonth: number; // monthly budget (default: 500000)
  contextWindowSize: number; // how much chat history to include
  temperature: number; // creativity (0.0-1.0)

  // Feature toggles
  enableNPCDialogue: boolean;
  enableCombatAI: boolean;
  enableNarration: boolean;
  enablePlayerAutopilot: boolean;
  enableEncounterGen: boolean;
  enableItemDescriptions: boolean;

  // Cost optimization
  autoSummarizeAfterMessages: number; // summarize chat every N messages
  useCheapModelForRoutine: boolean; // use cheaper model for item desc, etc.
  cheapModel: string; // "meta-llama/llama-3.1-8b-instruct"
}

export const DEFAULT_AI_SETTINGS: AISettings = {
  model: "anthropic/claude-sonnet-4",
  fallbackModel: "meta-llama/llama-3.1-8b-instruct",
  maxTokensPerRequest: 512,
  maxTokensPerSession: 50000,
  maxTokensPerMonth: 500000,
  contextWindowSize: 20, // last 20 messages
  temperature: 0.8,
  enableNPCDialogue: true,
  enableCombatAI: true,
  enableNarration: true,
  enablePlayerAutopilot: true,
  enableEncounterGen: true,
  enableItemDescriptions: true,
  autoSummarizeAfterMessages: 50,
  useCheapModelForRoutine: true,
  cheapModel: "meta-llama/llama-3.1-8b-instruct",
};

// ============================================
// AI TOKEN USAGE TRACKING
// ============================================

export interface AIUsageStats {
  sessionTokensUsed: number;
  sessionTokensBudget: number;
  monthlyTokensUsed: number;
  monthlyTokensBudget: number;
  estimatedCostUSD: number;
  requestCount: number;
  averageLatencyMs: number;
  byPromptType: Record<AIPromptType, {
    count: number;
    tokens: number;
    avgLatencyMs: number;
  }>;
}

// ============================================
// NPC DIALOGUE REQUEST/RESPONSE
// ============================================

export interface NPCDialogueRequest {
  npcId: string;
  sessionId: string;
  playerMessage: string;
  playerCharacterId: string;
  skillCheck?: {
    type: string; // "Persuasion", "Intimidation", "Deception", "Insight"
    result: number;
    dc: number;
    success: boolean;
  };
}

export interface NPCDialogueResponse {
  npcId: string;
  dialogue: string;
  emotion: string | null; // "angry", "amused", "scared", "thoughtful"
  action: string | null; // *leans forward*, *draws sword*, etc.
  revealedInfo: boolean; // did the NPC reveal secret information
  attitudeChange: number | null; // -2 to +2 change in disposition
}

// ============================================
// COMBAT AI REQUEST/RESPONSE
// ============================================

export interface CombatAIRequest {
  npcId: string;
  sessionId: string;
  battleState: BattleState;
}

export interface BattleState {
  round: number;
  turn: number;
  combatants: BattleCombatant[];
  recentActions: RecentCombatAction[];
  environment: string;
  specialConditions: string[];
}

export interface BattleCombatant {
  id: string;
  name: string;
  type: "player" | "npc" | "monster";
  currentHP: number;
  maxHP: number;
  armorClass: number;
  x: number;
  y: number;
  conditions: string[];
  isConcentrating: boolean;
  spellSlotsRemaining?: Record<string, number>;
}

export interface RecentCombatAction {
  actorName: string;
  actionName: string;
  target: string;
  result: string;
}

export interface CombatAIResponse {
  action: "attack" | "spell" | "ability" | "movement" | "dodge" | "dash" | "disengage" | "help";
  actionName: string;
  target: string;
  movement: { toX: number; toY: number } | null;
  reasoning: string;
  dialogue: string | null; // battle cry, taunt, or null for beasts
}

// ============================================
// PLAYER AUTOPILOT REQUEST/RESPONSE
// ============================================

export interface PlayerAutopilotRequest {
  characterId: string;
  sessionId: string;
  situation: "combat" | "roleplay" | "exploration";
  battleState?: BattleState;
  recentMessages?: Array<{ sender: string; content: string }>;
}

export interface PlayerAutopilotResponse {
  action: string;
  actionName: string;
  target: string | null;
  movement: string; // "follow party", "stay", "move to cover"
  dialogue: string | null;
  reasoning: string;
}

// ============================================
// NARRATION REQUEST/RESPONSE
// ============================================

export interface NarrationRequest {
  sessionId: string;
  campaignId: string;
  scene: {
    location: string;
    timeOfDay: string;
    weather?: string;
    event: string; // what just happened or what the party sees
  };
  recentEvents: string[];
}

export interface NarrationResponse {
  text: string;
  suggestedAmbience: string | null; // "eerie", "triumphant", "tense"
}

// ============================================
// ENCOUNTER GENERATOR REQUEST/RESPONSE
// ============================================

export interface EncounterGenRequest {
  campaignId: string;
  partyLevel: number;
  partySize: number;
  environment: string;
  difficulty: "easy" | "medium" | "hard" | "deadly";
  theme?: string; // "undead", "bandits", "natural beasts", "demonic"
}

export interface EncounterGenResponse {
  name: string;
  description: string;
  environment: string;
  monsters: Array<{
    name: string; // SRD monster name
    count: number;
    tactics: string;
  }>;
  difficulty: string;
  specialConditions: string[];
  loot: Array<{
    item: string;
    quantity: number;
  }>;
  twistOrComplication: string | null;
}

// ============================================
// ITEM DESCRIPTION REQUEST/RESPONSE
// ============================================

export interface ItemDescriptionRequest {
  itemName: string;
  itemType: string;
  rarity: string;
  campaignLore?: string;
  locationFound?: string;
}

export interface ItemDescriptionResponse {
  description: string;
  identifyHint: string;
  loreConnection: string | null;
}

// ============================================
// SESSION SUMMARY (end of session AI)
// ============================================

export interface SessionSummaryRequest {
  sessionId: string;
  campaignId: string;
  actionLog: string[]; // key events that happened
  chatHighlights: string[]; // important dialogue moments
}

export interface SessionSummaryResponse {
  summary: string; // 3-5 sentence narrative summary
  keyEvents: string[]; // bullet points
  npcMemoryUpdates: Array<{
    npcId: string;
    memory: string; // what this NPC should remember
  }>;
  cliffhanger: string | null; // dramatic hook for next session
}
