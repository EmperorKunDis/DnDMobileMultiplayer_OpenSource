// ============================================================
// D&D Mobile Multiplayer — Shared TypeScript Types
// ============================================================
// Used by both server (Node.js) and mobile (React Native) apps
// ============================================================

export * from "./socket-events";
export * from "./ai";

// ============================================
// USER & AUTH
// ============================================

export interface User {
  id: string;
  email: string;
  username: string;
  avatarUrl: string | null;
  role: UserRole;
  createdAt: string;
}

export type UserRole = "PLAYER" | "GM" | "ADMIN";

export interface AuthTokenPayload {
  userId: string;
  username: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ============================================
// CAMPAIGN
// ============================================

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  worldLore: string | null;
  gmId: string;
  imageUrl: string | null;
  settings: CampaignSettings;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignSettings {
  allowHomebrew: boolean;
  useEncumbrance: boolean;
  useFlanking: boolean;
  criticalHitRule: "double_dice" | "double_damage" | "max_plus_roll";
  deathSaveRule: "standard" | "harder" | "instant_death";
  restVariant: "standard" | "gritty" | "epic";
  startingLevel: number;
  maxPlayers: number;
}

export interface CreateCampaignRequest {
  name: string;
  description?: string;
  worldLore?: string;
  imageUrl?: string;
  settings?: Partial<CampaignSettings>;
}

// ============================================
// SESSION
// ============================================

export type SessionStatus =
  | "PREPARING"
  | "LOBBY"
  | "ACTIVE"
  | "COMBAT"
  | "PAUSED"
  | "ENDED";

export interface Session {
  id: string;
  campaignId: string;
  name: string;
  inviteCode: string;
  status: SessionStatus;
  gameState: GameState;
  turnOrder: TurnOrderEntry[] | null;
  currentTurn: number;
  round: number;
  activeMapId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GameState {
  currentScene: string;
  location: string;
  timeOfDay: string;
  weather: string;
  ambientDescription: string;
  customData: Record<string, unknown>;
}

export interface TurnOrderEntry {
  id: string;
  name: string;
  initiative: number;
  isNPC: boolean;
  characterId?: string;
  npcId?: string;
  imageUrl?: string;
}

export interface SessionPlayer {
  id: string;
  sessionId: string;
  userId: string;
  characterId: string;
  isConnected: boolean;
  isAIControlled: boolean;
  joinedAt: string;
  // Populated relations
  user?: User;
  character?: Character;
}

export interface CreateSessionRequest {
  campaignId: string;
  name: string;
}

export interface JoinSessionRequest {
  characterId: string;
}

// ============================================
// CHARACTER — Full D&D 5e Sheet
// ============================================

export interface Character {
  id: string;
  userId: string;
  name: string;
  race: string;
  subrace: string | null;
  className: DndClass;
  subclass: string | null;
  level: number;
  experiencePoints: number;
  background: string;
  alignment: Alignment;
  imageUrl: string | null;
  backstory: string | null;
  personalityTraits: string | null;
  ideals: string | null;
  bonds: string | null;
  flaws: string | null;

  // Ability Scores
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;

  // Combat
  maxHitPoints: number;
  currentHitPoints: number;
  temporaryHitPoints: number;
  armorClass: number;
  initiative: number;
  speed: number;
  hitDice: string;
  hitDiceUsed: number;
  deathSaveSuccesses: number;
  deathSaveFailures: number;

  // Proficiencies
  proficiencyBonus: number;
  savingThrows: AbilityName[];
  skills: Record<SkillName, SkillProficiency>;
  languages: string[];
  toolProficiencies: string[];
  armorProficiencies: string[];
  weaponProficiencies: string[];

  // Spellcasting
  spellcastingAbility: AbilityName | null;
  spellSaveDC: number | null;
  spellAttackBonus: number | null;
  spellSlots: Record<string, SpellSlot> | null;
  preparedSpells: string[] | null;
  knownSpells: string[] | null;
  cantrips: string[] | null;

  // Features & Conditions
  features: CharacterFeature[];
  conditions: Condition[];

  // Currency
  copperPieces: number;
  silverPieces: number;
  electrumPieces: number;
  goldPieces: number;
  platinumPieces: number;

  // Meta
  isTemplate: boolean;
  createdAt: string;
  updatedAt: string;

  // Relations
  inventory?: InventoryItem[];
}

export type DndClass =
  | "Barbarian"
  | "Bard"
  | "Cleric"
  | "Druid"
  | "Fighter"
  | "Monk"
  | "Paladin"
  | "Ranger"
  | "Rogue"
  | "Sorcerer"
  | "Warlock"
  | "Wizard";

export type Alignment =
  | "Lawful Good"
  | "Neutral Good"
  | "Chaotic Good"
  | "Lawful Neutral"
  | "True Neutral"
  | "Chaotic Neutral"
  | "Lawful Evil"
  | "Neutral Evil"
  | "Chaotic Evil";

export type AbilityName =
  | "strength"
  | "dexterity"
  | "constitution"
  | "intelligence"
  | "wisdom"
  | "charisma";

export type SkillName =
  | "acrobatics"
  | "animal_handling"
  | "arcana"
  | "athletics"
  | "deception"
  | "history"
  | "insight"
  | "intimidation"
  | "investigation"
  | "medicine"
  | "nature"
  | "perception"
  | "performance"
  | "persuasion"
  | "religion"
  | "sleight_of_hand"
  | "stealth"
  | "survival";

export type SkillProficiency = "none" | "proficient" | "expertise";

export type Condition =
  | "blinded"
  | "charmed"
  | "deafened"
  | "exhaustion"
  | "frightened"
  | "grappled"
  | "incapacitated"
  | "invisible"
  | "paralyzed"
  | "petrified"
  | "poisoned"
  | "prone"
  | "restrained"
  | "stunned"
  | "unconscious";

export interface SpellSlot {
  max: number;
  used: number;
}

export interface CharacterFeature {
  name: string;
  description: string;
  source: string; // "Fighter", "Background: Sage", "Feat: Alert"
  usesMax: number | null; // null = passive/unlimited
  usesRemaining: number | null;
  rechargeOn: "short_rest" | "long_rest" | "dawn" | null;
}

// ============================================
// INVENTORY ITEMS
// ============================================

export interface InventoryItem {
  id: string;
  characterId: string;
  name: string;
  description: string | null;
  quantity: number;
  weight: number;
  isEquipped: boolean;
  isAttuned: boolean;
  itemType: ItemType;
  rarity: ItemRarity | null;
  properties: ItemProperties | null;
  srdRef: string | null;
}

export type ItemType =
  | "weapon"
  | "armor"
  | "shield"
  | "potion"
  | "scroll"
  | "wand"
  | "rod"
  | "staff"
  | "ring"
  | "wondrous"
  | "mundane"
  | "ammunition"
  | "tool";

export type ItemRarity =
  | "common"
  | "uncommon"
  | "rare"
  | "very_rare"
  | "legendary"
  | "artifact";

export interface ItemProperties {
  damage?: string; // "1d8"
  damageType?: string; // "slashing", "fire", etc.
  range?: string; // "5ft", "30/120ft"
  versatile?: string; // "1d10"
  finesse?: boolean;
  light?: boolean;
  heavy?: boolean;
  twoHanded?: boolean;
  thrown?: boolean;
  loading?: boolean;
  reach?: boolean;
  special?: string;
  armorClassBonus?: number;
  stealthDisadvantage?: boolean;
  strengthRequirement?: number;
  charges?: number;
  chargesMax?: number;
  recharge?: string; // "dawn", "1d4+1 at dawn"
  attunement?: boolean;
  attunementRequirement?: string; // "spellcaster", "paladin"
}

// ============================================
// NPC
// ============================================

export interface NPC {
  id: string;
  campaignId: string;
  name: string;
  race: string;
  occupation: string | null;
  alignment: string | null;
  description: string | null;
  imageUrl: string | null;
  personality: string;
  motivation: string | null;
  secrets: string | null;
  knownInfo: string | null;
  speechPattern: string | null;
  attitude: NPCAttitude | null;
  isHostile: boolean;
  statBlock: MonsterStatBlock | null;
  currentHP: number | null;
  maxHP: number | null;
  armorClass: number | null;
  challengeRating: string | null;
  aiPromptOverride: string | null;
  memoryLog: NPCMemoryEntry[] | null;
  relationshipMap: Record<string, string> | null;
  createdAt: string;
  updatedAt: string;
}

export type NPCAttitude =
  | "friendly"
  | "hostile"
  | "neutral"
  | "suspicious"
  | "fearful"
  | "reverent"
  | "dismissive";

export interface NPCMemoryEntry {
  sessionId: string;
  date: string;
  summary: string;
}

export interface MonsterStatBlock {
  name: string;
  size: string;
  type: string;
  alignment: string;
  armorClass: number;
  armorType: string;
  hitPoints: number;
  hitDice: string;
  speed: Record<string, number>; // {walk: 30, fly: 60, swim: 30}
  abilities: Record<AbilityName, number>;
  savingThrows: Record<string, number>;
  skills: Record<string, number>;
  damageResistances: string[];
  damageImmunities: string[];
  conditionImmunities: string[];
  senses: Record<string, number | string>; // {darkvision: 60, passive_perception: 14}
  languages: string[];
  challengeRating: string;
  experiencePoints: number;
  traits: MonsterAction[];
  actions: MonsterAction[];
  reactions: MonsterAction[];
  legendaryActions: MonsterAction[];
}

export interface MonsterAction {
  name: string;
  description: string;
  attackBonus?: number;
  damage?: string;
  damageType?: string;
  saveDC?: number;
  saveAbility?: string;
  recharge?: string; // "5-6", "6"
}

// ============================================
// MAP & TOKENS
// ============================================

export interface GameMap {
  id: string;
  campaignId: string;
  name: string;
  imageUrl: string;
  width: number;
  height: number;
  gridSize: number;
  gridType: "square" | "hex";
  fogOfWar: boolean[][] | null;
  tokens: MapToken[] | null;
  markers: MapMarker[] | null;
  walls: Wall[] | null;
  lighting: LightSource[] | null;
  arMarkerRef: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MapToken {
  id: string;
  type: "player" | "npc" | "monster" | "object";
  characterId?: string;
  npcId?: string;
  name: string;
  x: number;
  y: number;
  size: TokenSize;
  imageUrl: string;
  conditions: Condition[];
  isVisible: boolean; // GM can hide tokens from players
  elevation: number; // feet above/below ground
}

export type TokenSize =
  | "tiny" // 2.5ft
  | "small" // 5ft
  | "medium" // 5ft
  | "large" // 10ft
  | "huge" // 15ft
  | "gargantuan"; // 20ft+

export interface MapMarker {
  id: string;
  x: number;
  y: number;
  label: string;
  color: string;
  icon: string;
  isVisibleToPlayers: boolean;
}

export interface Wall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  blocksMovement: boolean;
  blocksLight: boolean;
}

export interface LightSource {
  x: number;
  y: number;
  brightRadius: number; // feet
  dimRadius: number; // feet
  color: string;
}

// ============================================
// ENCOUNTER & COMBAT
// ============================================

export interface Encounter {
  id: string;
  campaignId: string;
  name: string;
  description: string | null;
  difficulty: EncounterDifficulty | null;
  monsters: EncounterMonster[];
  loot: LootItem[] | null;
  environment: string | null;
  triggers: EncounterTrigger[] | null;
  isActive: boolean;
  mapId: string | null;
  createdAt: string;
}

export type EncounterDifficulty = "easy" | "medium" | "hard" | "deadly";

export interface EncounterMonster {
  srdId: string;
  name: string;
  count: number;
  customHP?: number;
  notes?: string;
  tactics?: string;
}

export interface LootItem {
  itemName: string;
  quantity: number;
  rarity?: ItemRarity;
  description?: string;
}

export interface EncounterTrigger {
  condition: string;
  description: string;
}

export interface CombatLogEntry {
  id: string;
  sessionId: string;
  round: number;
  turn: number;
  actorName: string;
  actorType: "player" | "npc" | "monster" | "environment";
  actionType: ActionType;
  actionName: string;
  target: string | null;
  diceRoll: DiceRollResult | null;
  damage: DamageResult | null;
  healing: HealingResult | null;
  result: string;
  aiGenerated: boolean;
  createdAt: string;
}

export type ActionType =
  | "attack"
  | "spell"
  | "movement"
  | "ability"
  | "item"
  | "reaction"
  | "bonus_action"
  | "dodge"
  | "dash"
  | "disengage"
  | "help"
  | "hide"
  | "ready"
  | "use_object";

export interface DamageResult {
  amount: number;
  type: string; // "slashing", "fire", "psychic", etc.
  isCritical: boolean;
}

export interface HealingResult {
  amount: number;
}

// ============================================
// DICE ROLLING
// ============================================

export interface DiceRollRequest {
  notation: string; // "2d6+3", "1d20", "4d6kh3"
  advantage?: boolean;
  disadvantage?: boolean;
  label?: string; // "Attack with Longsword"
  type?: DiceRollType;
}

export type DiceRollType =
  | "attack"
  | "damage"
  | "save"
  | "check"
  | "initiative"
  | "hit_dice"
  | "death_save"
  | "custom";

export interface DiceRollResult {
  notation: string;
  rolls: number[];
  kept: number[];
  dropped: number[];
  modifier: number;
  total: number;
  isCritical: boolean; // natural 20
  isFumble: boolean; // natural 1
  advantage: boolean;
  disadvantage: boolean;
  label: string | null;
  type: DiceRollType;
}

// ============================================
// CHAT
// ============================================

export type MessageType =
  | "CHAT"
  | "NARRATION"
  | "DICE_ROLL"
  | "SYSTEM"
  | "NPC_DIALOGUE"
  | "ACTION"
  | "WHISPER";

export interface ChatMessage {
  id: string;
  sessionId: string;
  userId: string | null;
  senderName: string;
  type: MessageType;
  content: string;
  isWhisper: boolean;
  whisperTo: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

// ============================================
// CAMPAIGN NOTES
// ============================================

export interface CampaignNote {
  id: string;
  campaignId: string;
  title: string;
  content: string;
  category: NoteCategory | null;
  isSecret: boolean;
  createdAt: string;
  updatedAt: string;
}

export type NoteCategory =
  | "plot"
  | "npc"
  | "location"
  | "item"
  | "quest"
  | "lore";

// ============================================
// API RESPONSE WRAPPERS
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}
