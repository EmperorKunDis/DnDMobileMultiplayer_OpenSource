// ============================================================
// Socket.IO Event Types — Client <-> Server Communication
// ============================================================

import type {
  SessionPlayer,
  Character,
  SessionStatus,
  GameState,
  GameMap,
  MapToken,
  MapMarker,
  TurnOrderEntry,
  CombatLogEntry,
  ChatMessage,
  MessageType,
  DiceRollResult,
  Condition,
  MonsterStatBlock,
} from "./index";

// ============================================
// CLIENT -> SERVER EVENTS
// ============================================

export interface ClientToServerEvents {
  // --- Session ---
  "session:join": (data: {
    sessionId: string;
    userId: string;
    characterId: string;
  }) => void;

  "session:leave": (data: { sessionId: string }) => void;

  "session:reconnect": (data: {
    sessionId: string;
    userId: string;
  }) => void;

  // --- Game State (GM only) ---
  "game:update_state": (data: {
    patch: Partial<GameState>;
  }) => void;

  "game:set_scene": (data: {
    description: string;
    mapId?: string;
    location?: string;
    timeOfDay?: string;
    weather?: string;
  }) => void;

  // --- Map & Tokens ---
  "map:switch": (data: { mapId: string }) => void;

  "map:token_move": (data: {
    tokenId: string;
    x: number;
    y: number;
  }) => void;

  "map:token_add": (data: {
    token: Omit<MapToken, "id">;
  }) => void;

  "map:token_remove": (data: { tokenId: string }) => void;

  "map:fog_reveal": (data: {
    cells: Array<[number, number]>;
  }) => void;

  "map:fog_hide": (data: {
    cells: Array<[number, number]>;
  }) => void;

  "map:marker_add": (data: {
    x: number;
    y: number;
    label: string;
    color: string;
    icon: string;
    isVisibleToPlayers: boolean;
  }) => void;

  "map:marker_remove": (data: { markerId: string }) => void;

  "map:ping": (data: {
    x: number;
    y: number;
    userId: string;
  }) => void;

  // --- Combat ---
  "combat:start": (data: {
    encounterData: {
      name: string;
      monsters: Array<{
        name: string;
        statBlock: MonsterStatBlock;
        count: number;
      }>;
    };
    initiativeRolls: TurnOrderEntry[];
  }) => void;

  "combat:end": () => void;

  "combat:next_turn": () => void;

  "combat:add_combatant": (data: {
    name: string;
    initiative: number;
    isNPC: boolean;
    statBlock?: MonsterStatBlock;
    characterId?: string;
    npcId?: string;
    imageUrl?: string;
  }) => void;

  "combat:remove_combatant": (data: {
    combatantId: string;
  }) => void;

  "combat:update_hp": (data: {
    combatantId: string;
    newHP: number;
  }) => void;

  "combat:action": (data: {
    actorId: string;
    actionType: string;
    actionName: string;
    targetId?: string;
    diceRoll?: DiceRollResult;
    damage?: { amount: number; type: string };
    healing?: { amount: number };
    description?: string;
  }) => void;

  "combat:request_ai_action": (data: {
    npcId: string;
  }) => void;

  // --- Dice ---
  "dice:roll": (data: {
    notation: string;
    type?: string;
    advantage?: boolean;
    disadvantage?: boolean;
    label?: string;
  }) => void;

  // --- Chat ---
  "chat:message": (data: {
    content: string;
    type: MessageType;
    whisperTo?: string;
  }) => void;

  "chat:typing": (data: { isTyping: boolean }) => void;

  // --- Character Updates ---
  "character:update": (data: {
    characterId: string;
    patch: Record<string, unknown>;
  }) => void;

  "character:use_spell_slot": (data: {
    characterId: string;
    level: number;
  }) => void;

  "character:use_feature": (data: {
    characterId: string;
    featureIndex: number;
  }) => void;

  "character:take_damage": (data: {
    characterId: string;
    amount: number;
    type?: string;
  }) => void;

  "character:heal": (data: {
    characterId: string;
    amount: number;
  }) => void;

  "character:add_condition": (data: {
    characterId: string;
    condition: Condition;
  }) => void;

  "character:remove_condition": (data: {
    characterId: string;
    condition: Condition;
  }) => void;
}

// ============================================
// SERVER -> CLIENT EVENTS
// ============================================

export interface ServerToClientEvents {
  // --- Session ---
  "session:player_joined": (data: {
    player: SessionPlayer;
    character: Character;
  }) => void;

  "session:player_left": (data: {
    userId: string;
    characterName: string;
  }) => void;

  "session:player_reconnected": (data: {
    userId: string;
    characterName: string;
  }) => void;

  "session:player_disconnected": (data: {
    userId: string;
    characterName: string;
    aiTakeover: boolean;
  }) => void;

  "session:status_changed": (data: {
    status: SessionStatus;
  }) => void;

  "session:state_sync": (data: {
    session: Session;
    players: Array<SessionPlayer & { character: Character }>;
    activeMap: GameMap | null;
    recentMessages: ChatMessage[];
  }) => void;

  // --- Game State ---
  "game:state_updated": (data: {
    patch: Partial<GameState>;
  }) => void;

  "game:scene_set": (data: {
    description: string;
    mapId?: string;
    location?: string;
    timeOfDay?: string;
    weather?: string;
  }) => void;

  "game:notification": (data: {
    type: "info" | "warning" | "success" | "error";
    message: string;
    targetUserId?: string;
  }) => void;

  // --- Map & Tokens ---
  "map:switched": (data: { map: GameMap }) => void;

  "map:token_moved": (data: {
    tokenId: string;
    x: number;
    y: number;
    movedBy: string;
  }) => void;

  "map:token_added": (data: { token: MapToken }) => void;

  "map:token_removed": (data: { tokenId: string }) => void;

  "map:fog_updated": (data: {
    fogOfWar: boolean[][];
  }) => void;

  "map:marker_added": (data: { marker: MapMarker }) => void;

  "map:marker_removed": (data: { markerId: string }) => void;

  "map:pinged": (data: {
    x: number;
    y: number;
    username: string;
  }) => void;

  // --- Combat ---
  "combat:started": (data: {
    turnOrder: TurnOrderEntry[];
    round: number;
    encounterName: string;
  }) => void;

  "combat:ended": (data: {
    summary: string;
    totalRounds: number;
  }) => void;

  "combat:turn_changed": (data: {
    currentTurnIndex: number;
    combatantId: string;
    combatantName: string;
    isNPC: boolean;
    round: number;
  }) => void;

  "combat:action_resolved": (data: {
    entry: CombatLogEntry;
  }) => void;

  "combat:hp_changed": (data: {
    combatantId: string;
    newHP: number;
    maxHP: number;
  }) => void;

  "combat:condition_applied": (data: {
    combatantId: string;
    condition: Condition;
  }) => void;

  "combat:condition_removed": (data: {
    combatantId: string;
    condition: Condition;
  }) => void;

  "combat:ai_action": (data: {
    npcId: string;
    action: CombatLogEntry;
  }) => void;

  // --- Dice ---
  "dice:result": (data: {
    userId: string;
    username: string;
  } & DiceRollResult) => void;

  // --- Chat ---
  "chat:new_message": (data: {
    message: ChatMessage;
  }) => void;

  "chat:user_typing": (data: {
    userId: string;
    username: string;
    isTyping: boolean;
  }) => void;

  // --- AI ---
  "ai:npc_speaking": (data: {
    npcId: string;
    npcName: string;
    isGenerating: boolean;
  }) => void;

  "ai:npc_dialogue": (data: {
    npcId: string;
    npcName: string;
    dialogue: string;
    emotion?: string;
  }) => void;

  "ai:narration": (data: {
    text: string;
    type: "scene" | "action" | "consequence" | "lore";
  }) => void;

  "ai:player_action": (data: {
    characterId: string;
    characterName: string;
    action: string;
    reasoning: string;
  }) => void;

  "ai:error": (data: {
    message: string;
    code?: string;
  }) => void;

  // --- Character ---
  "character:updated": (data: {
    characterId: string;
    patch: Record<string, unknown>;
    updatedBy: string;
  }) => void;
}

// ============================================
// INTER-SERVER EVENTS (for Socket.IO adapter)
// ============================================

export interface InterServerEvents {
  ping: () => void;
}

// ============================================
// SOCKET DATA (attached to each connection)
// ============================================

export interface SocketData {
  userId: string;
  username: string;
  sessionId: string | null;
  characterId: string | null;
  role: "PLAYER" | "GM" | "ADMIN";
}

// Re-export Session type for socket-events usage
import type { Session } from "./index";
export type { Session };
