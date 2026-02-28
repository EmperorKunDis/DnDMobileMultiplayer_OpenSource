// ============================================================
// Zod Validation Schemas for API Request Bodies
// ============================================================

import { z } from "zod";

// ============================================
// AUTH
// ============================================

export const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const updateProfileSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/).optional(),
  avatarUrl: z.string().url().nullable().optional(),
  openrouterKey: z.string().optional(),
});

// ============================================
// CAMPAIGNS
// ============================================

export const createCampaignSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  worldLore: z.string().max(10000).optional(),
  imageUrl: z.string().url().optional(),
  settings: z.object({
    allowHomebrew: z.boolean().optional(),
    useEncumbrance: z.boolean().optional(),
    useFlanking: z.boolean().optional(),
    criticalHitRule: z.enum(["double_dice", "double_damage", "max_plus_roll"]).optional(),
    deathSaveRule: z.enum(["standard", "harder", "instant_death"]).optional(),
    restVariant: z.enum(["standard", "gritty", "epic"]).optional(),
    startingLevel: z.number().int().min(1).max(20).optional(),
    maxPlayers: z.number().int().min(1).max(12).optional(),
  }).optional(),
});

export const updateCampaignSchema = createCampaignSchema.partial();

// ============================================
// CHARACTERS
// ============================================

const abilityScore = z.number().int().min(1).max(30);

export const createCharacterSchema = z.object({
  name: z.string().min(1).max(100),
  race: z.string().min(1),
  subrace: z.string().optional(),
  className: z.string().min(1),
  subclass: z.string().optional(),
  level: z.number().int().min(1).max(20).optional(),
  background: z.string().min(1),
  alignment: z.string().min(1),
  imageUrl: z.string().url().optional(),
  backstory: z.string().max(10000).optional(),
  personalityTraits: z.string().max(2000).optional(),
  ideals: z.string().max(1000).optional(),
  bonds: z.string().max(1000).optional(),
  flaws: z.string().max(1000).optional(),
  strength: abilityScore.optional(),
  dexterity: abilityScore.optional(),
  constitution: abilityScore.optional(),
  intelligence: abilityScore.optional(),
  wisdom: abilityScore.optional(),
  charisma: abilityScore.optional(),
  maxHitPoints: z.number().int().min(1).optional(),
  armorClass: z.number().int().min(0).optional(),
  speed: z.number().int().min(0).optional(),
  hitDice: z.string().optional(),
  proficiencyBonus: z.number().int().min(2).max(6).optional(),
  savingThrows: z.array(z.string()).optional(),
  skills: z.record(z.enum(["none", "proficient", "expertise"])).optional(),
  languages: z.array(z.string()).optional(),
  spellcastingAbility: z.string().nullable().optional(),
  cantrips: z.array(z.string()).optional(),
  preparedSpells: z.array(z.string()).optional(),
  knownSpells: z.array(z.string()).optional(),
  spellSlots: z.record(z.object({ max: z.number(), used: z.number() })).optional(),
  features: z.array(z.object({
    name: z.string(),
    description: z.string(),
    source: z.string(),
    usesMax: z.number().nullable(),
    usesRemaining: z.number().nullable(),
    rechargeOn: z.enum(["short_rest", "long_rest", "dawn"]).nullable(),
  })).optional(),
});

export const updateCharacterSchema = createCharacterSchema.partial();

export const addInventoryItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  quantity: z.number().int().min(1).optional(),
  weight: z.number().min(0).optional(),
  isEquipped: z.boolean().optional(),
  isAttuned: z.boolean().optional(),
  itemType: z.string(),
  rarity: z.string().optional(),
  properties: z.record(z.unknown()).optional(),
  srdRef: z.string().optional(),
});

// ============================================
// SESSIONS
// ============================================

export const createSessionSchema = z.object({
  campaignId: z.string().min(1),
  name: z.string().min(1).max(200),
});

export const joinSessionSchema = z.object({
  characterId: z.string().min(1),
});

export const updateSessionStatusSchema = z.object({
  status: z.enum(["PREPARING", "LOBBY", "ACTIVE", "COMBAT", "PAUSED", "ENDED"]),
});

// ============================================
// NPCs
// ============================================

export const createNPCSchema = z.object({
  name: z.string().min(1).max(100),
  race: z.string().min(1),
  occupation: z.string().optional(),
  alignment: z.string().optional(),
  description: z.string().max(5000).optional(),
  imageUrl: z.string().url().optional(),
  personality: z.string().min(1).max(5000),
  motivation: z.string().max(3000).optional(),
  secrets: z.string().max(3000).optional(),
  knownInfo: z.string().max(5000).optional(),
  speechPattern: z.string().max(1000).optional(),
  attitude: z.enum(["friendly", "hostile", "neutral", "suspicious", "fearful", "reverent", "dismissive"]).optional(),
  isHostile: z.boolean().optional(),
  statBlock: z.record(z.unknown()).optional(),
  challengeRating: z.string().optional(),
  aiPromptOverride: z.string().max(5000).optional(),
});

export const updateNPCSchema = createNPCSchema.partial();

// ============================================
// MAPS
// ============================================

export const createMapSchema = z.object({
  name: z.string().min(1).max(200),
  imageUrl: z.string().url(),
  width: z.number().int().min(1).max(200),
  height: z.number().int().min(1).max(200),
  gridSize: z.number().int().min(1).optional(),
  gridType: z.enum(["square", "hex"]).optional(),
});

// ============================================
// ENCOUNTERS
// ============================================

export const createEncounterSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  difficulty: z.enum(["easy", "medium", "hard", "deadly"]).optional(),
  monsters: z.array(z.object({
    srdId: z.string(),
    name: z.string(),
    count: z.number().int().min(1),
    customHP: z.number().int().optional(),
    notes: z.string().optional(),
    tactics: z.string().optional(),
  })),
  loot: z.array(z.object({
    itemName: z.string(),
    quantity: z.number().int().min(1),
    rarity: z.string().optional(),
    description: z.string().optional(),
  })).optional(),
  environment: z.string().optional(),
  mapId: z.string().optional(),
});

// ============================================
// AI
// ============================================

export const npcDialogueSchema = z.object({
  npcId: z.string().min(1),
  sessionId: z.string().min(1),
  playerMessage: z.string().min(1).max(2000),
  playerCharacterId: z.string().min(1),
  skillCheck: z.object({
    type: z.string(),
    result: z.number(),
    dc: z.number(),
    success: z.boolean(),
  }).optional(),
});

export const combatAISchema = z.object({
  npcId: z.string().min(1),
  sessionId: z.string().min(1),
});

export const narrationSchema = z.object({
  sessionId: z.string().min(1),
  campaignId: z.string().min(1),
  scene: z.object({
    location: z.string(),
    timeOfDay: z.string(),
    weather: z.string().optional(),
    event: z.string(),
  }),
  recentEvents: z.array(z.string()).optional(),
});

export const encounterGenSchema = z.object({
  campaignId: z.string().min(1),
  partyLevel: z.number().int().min(1).max(20),
  partySize: z.number().int().min(1).max(12),
  environment: z.string(),
  difficulty: z.enum(["easy", "medium", "hard", "deadly"]),
  theme: z.string().optional(),
});

export const itemDescriptionSchema = z.object({
  itemName: z.string().min(1),
  itemType: z.string(),
  rarity: z.string(),
  campaignLore: z.string().optional(),
  locationFound: z.string().optional(),
});

export const diceRollSchema = z.object({
  notation: z.string().min(1).max(100),
  advantage: z.boolean().optional(),
  disadvantage: z.boolean().optional(),
  label: z.string().max(200).optional(),
  type: z.enum(["attack", "damage", "save", "check", "initiative", "hit_dice", "death_save", "custom"]).optional(),
});

// ============================================
// NOTES
// ============================================

export const createNoteSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1).max(50000),
  category: z.enum(["plot", "npc", "location", "item", "quest", "lore"]).optional(),
  isSecret: z.boolean().optional(),
});
