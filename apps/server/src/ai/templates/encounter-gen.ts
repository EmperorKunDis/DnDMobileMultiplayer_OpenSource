// ============================================================
// Encounter Generator AI Template
// ============================================================
// Generates balanced, thematic combat encounters based on
// party composition, environment, and desired difficulty.
// Uses SRD monster names for compatibility with the data layer.
// ============================================================

import type { AIMessage } from "@dnd/shared-types";

/**
 * System prompt for encounter generation.
 */
export const ENCOUNTER_GEN_SYSTEM_PROMPT = `You are a D&D 5th Edition encounter designer.
Generate a complete, balanced combat encounter based on the party composition and environment.

DESIGN PRINCIPLES:
1. Only use monsters from the D&D 5e SRD (System Reference Document). Common SRD monsters include:
   - Beasts: Wolf, Bear, Giant Spider, Giant Rat, Swarm of Rats, Crocodile, Hawk, Poisonous Snake
   - Undead: Skeleton, Zombie, Ghoul, Shadow, Wight, Wraith, Vampire Spawn, Mummy
   - Humanoids: Bandit, Bandit Captain, Berserker, Cultist, Cult Fanatic, Guard, Knight, Mage, Assassin, Thug, Spy, Veteran
   - Fiends: Imp, Quasit, Hell Hound, Nightmare
   - Dragons: Wyrmling (any color), Young (any color), Adult (any color)
   - Aberrations: Gibbering Mouther
   - Monstrosities: Basilisk, Cockatrice, Mimic, Owlbear, Phase Spider, Worg
   - Giants: Ogre, Hill Giant, Stone Giant, Troll
   - Elementals: Fire Elemental, Water Elemental, Air Elemental, Earth Elemental
   - Oozes: Black Pudding, Gelatinous Cube, Gray Ooze, Ochre Jelly
   - Plants: Shambling Mound, Treant

2. BALANCE using CR guidelines:
   - Easy: Total monster XP = 0.5x party XP threshold
   - Medium: Total monster XP = 1x party XP threshold
   - Hard: Total monster XP = 1.5x party XP threshold
   - Deadly: Total monster XP = 2x+ party XP threshold
   - Apply encounter multiplier for multiple monsters (2 monsters: x1.5, 3-6: x2, 7-10: x2.5)

3. Create INTERESTING tactical scenarios:
   - Mix melee and ranged enemies
   - Include terrain features that affect combat
   - Consider multi-phase encounters (reinforcements, transformations)
   - Use environmental hazards (lava, collapsing ceiling, flooding)

4. Make every encounter NARRATIVELY interesting:
   - Give the encounter a name and setup story
   - Include a potential twist or complication
   - Provide tactical notes for how monsters behave
   - Include thematic loot that fits the encounter

RESPONSE FORMAT — Valid JSON:
{
  "name": "Short, evocative encounter name",
  "description": "2-3 sentence narrative setup that the GM can read to players",
  "environment": "Detailed terrain description for the battle map",
  "monsters": [
    {
      "name": "Exact SRD monster name",
      "count": 2,
      "tactics": "Brief note on how they fight"
    }
  ],
  "difficulty": "easy|medium|hard|deadly",
  "specialConditions": ["terrain feature 1", "environmental hazard"],
  "loot": [
    {"item": "Item name", "quantity": 1}
  ],
  "twistOrComplication": "Optional mid-combat twist or null"
}`;

/**
 * Builds messages for encounter generation.
 */
export function buildEncounterGenMessages(params: {
  campaignLore?: string;
  partyLevel: number;
  partySize: number;
  partyComposition?: Array<{
    name: string;
    className: string;
    level: number;
  }>;
  environment: string;
  difficulty: "easy" | "medium" | "hard" | "deadly";
  theme?: string;
  recentEncounters?: string[];
}): AIMessage[] {
  const messages: AIMessage[] = [];

  messages.push({
    role: "system",
    content: ENCOUNTER_GEN_SYSTEM_PROMPT,
  });

  const contextParts: string[] = [];

  contextParts.push(`## Party Information:`);
  contextParts.push(`Party Size: ${params.partySize} players`);
  contextParts.push(`Average Level: ${params.partyLevel}`);
  contextParts.push(`Desired Difficulty: ${params.difficulty.toUpperCase()}`);

  if (params.partyComposition) {
    contextParts.push(`\nParty Composition:`);
    for (const pc of params.partyComposition) {
      contextParts.push(`- ${pc.name}: Level ${pc.level} ${pc.className}`);
    }
  }

  contextParts.push(`\n## Environment: ${params.environment}`);

  if (params.theme) {
    contextParts.push(`Theme/Monster Type: ${params.theme}`);
  }

  if (params.campaignLore) {
    contextParts.push(`\n## Campaign Context:\n${params.campaignLore}`);
  }

  if (params.recentEncounters && params.recentEncounters.length > 0) {
    contextParts.push(`\n## Recent Encounters (avoid repeating):`);
    for (const enc of params.recentEncounters) {
      contextParts.push(`- ${enc}`);
    }
  }

  contextParts.push(
    `\nGenerate a ${params.difficulty} encounter for ${params.partySize} level-${params.partyLevel} characters in a ${params.environment} setting.${params.theme ? ` Theme: ${params.theme}.` : ""} Respond with JSON only.`
  );

  messages.push({
    role: "user",
    content: contextParts.join("\n"),
  });

  return messages;
}
