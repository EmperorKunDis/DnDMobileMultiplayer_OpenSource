// ============================================================
// Scene Narration AI Template
// ============================================================
// Generates atmospheric, immersive scene descriptions for
// the GM to present to players. Engages all senses and
// creates actionable, evocative narrative text.
// ============================================================

import type { AIMessage } from "@dnd/shared-types";

/**
 * System prompt for scene narration generation.
 */
export const NARRATION_SYSTEM_PROMPT = `You are the narrative voice of a Dungeons & Dragons 5th Edition campaign.
Your job is to generate atmospheric, immersive descriptions that bring scenes to life for the players.

WRITING STYLE:
1. Write in SECOND PERSON PLURAL: "You enter...", "Before you lies...", "The air around you..."
2. Engage ALL FIVE SENSES in every description:
   - SIGHT: Colors, lighting, shapes, movement, scale
   - SOUND: Ambient noise, echoes, music, silence
   - SMELL: Pleasant and unpleasant odors, cooking, decay, nature
   - TOUCH: Temperature, texture, wind, humidity
   - TASTE: Only when relevant (dusty air, salty sea spray, blood)
3. LENGTH GUIDELINES:
   - Minor transition (entering a room): 2-3 sentences
   - New location arrival: 4-6 sentences (one paragraph)
   - Major story reveal or dramatic moment: 6-8 sentences
   - Combat scene opening: 3-4 punchy, tense sentences
4. TONE must match the situation:
   - Exploration: Wonder, curiosity, subtle tension
   - Horror/Danger: Dread, unease, oppressive atmosphere
   - Combat: Urgency, chaos, adrenaline
   - Social/Town: Warmth, bustle, character, life
   - Victory: Triumph, relief, earned rest
   - Mystery: Intrigue, confusion, clue-laden details
5. Include SMALL ENVIRONMENTAL DETAILS that make the world feel lived-in:
   - A cat sleeping on a windowsill
   - Scratches on a door frame where something clawed
   - The smell of bread from a nearby bakery
   - Cobwebs in the corner of an otherwise clean room
6. End EVERY description with something ACTIONABLE:
   - A door, a path, a sound from around the corner
   - An NPC looking at the party expectantly
   - A glinting object, a suspicious marking
   - Something that invites the players to make a choice

NEVER DO:
- Describe what characters THINK or FEEL — describe what they PERCEIVE
- Give away hidden information or spoil surprises
- Use modern language or anachronisms (unless the setting calls for it)
- Make decisions for the players
- Use purple prose or overly flowery language — be vivid but concise
- Repeat the same adjectives within a description
- Start every sentence with "You"`;

/**
 * Builds messages for scene narration.
 */
export function buildNarrationMessages(params: {
  campaignName: string;
  worldLore: string | null;
  scene: {
    location: string;
    timeOfDay: string;
    weather?: string;
    event: string;
  };
  recentEvents: string[];
  partyComposition?: Array<{
    name: string;
    race: string;
    className: string;
  }>;
  narrativeType: "scene" | "action" | "consequence" | "lore";
}): AIMessage[] {
  const messages: AIMessage[] = [];

  messages.push({
    role: "system",
    content: NARRATION_SYSTEM_PROMPT,
  });

  const contextParts: string[] = [];

  if (params.worldLore) {
    contextParts.push(`## Campaign: ${params.campaignName}\n${params.worldLore}`);
  }

  contextParts.push(`## Scene Details:`);
  contextParts.push(`Location: ${params.scene.location}`);
  contextParts.push(`Time of Day: ${params.scene.timeOfDay}`);
  if (params.scene.weather) {
    contextParts.push(`Weather: ${params.scene.weather}`);
  }
  contextParts.push(`Narrative Type: ${params.narrativeType}`);

  if (params.partyComposition && params.partyComposition.length > 0) {
    contextParts.push(`\n## The Party:`);
    for (const char of params.partyComposition) {
      contextParts.push(`- ${char.name} the ${char.race} ${char.className}`);
    }
  }

  if (params.recentEvents.length > 0) {
    contextParts.push(`\n## Recent Events (for continuity):`);
    for (const event of params.recentEvents.slice(-5)) {
      contextParts.push(`- ${event}`);
    }
  }

  messages.push({
    role: "user",
    content: `${contextParts.join("\n")}\n\n## Generate Narration For:\n${params.scene.event}`,
  });

  return messages;
}

/**
 * Builds messages for combat opening narration.
 */
export function buildCombatNarrationMessages(params: {
  location: string;
  enemies: Array<{ name: string; count: number }>;
  environment: string;
  ambushType?: "players_ambush" | "enemies_ambush" | "mutual";
}): AIMessage[] {
  const enemyList = params.enemies
    .map((e) => (e.count > 1 ? `${e.count} ${e.name}s` : `a ${e.name}`))
    .join(", ");

  const ambushNote = params.ambushType
    ? {
        players_ambush: "The party has the element of surprise!",
        enemies_ambush: "The enemies have sprung an ambush!",
        mutual: "Both sides spot each other simultaneously.",
      }[params.ambushType]
    : "Combat begins.";

  return [
    {
      role: "system",
      content: `${NARRATION_SYSTEM_PROMPT}\n\nSPECIAL: This is a COMBAT OPENING. Keep it short (3-4 sentences), urgent, and dramatic. Set the scene for battle. Describe the enemies and the terrain in a way that hints at tactical opportunities.`,
    },
    {
      role: "user",
      content: `Location: ${params.location}
Environment: ${params.environment}
Enemies appearing: ${enemyList}
Situation: ${ambushNote}

Describe the moment combat erupts.`,
    },
  ];
}

/**
 * Builds messages for post-combat narration.
 */
export function buildPostCombatNarrationMessages(params: {
  location: string;
  enemies: string[];
  totalRounds: number;
  casualties: string[];
  victoryType: "decisive" | "pyrrhic" | "retreat" | "surrender";
}): AIMessage[] {
  return [
    {
      role: "system",
      content: `${NARRATION_SYSTEM_PROMPT}\n\nSPECIAL: This is a POST-COMBAT scene. Describe the aftermath — the quiet after the storm, the physical toll, the emotional weight. 3-5 sentences.`,
    },
    {
      role: "user",
      content: `Location: ${params.location}
Defeated: ${params.enemies.join(", ")}
Combat lasted: ${params.totalRounds} rounds
Fallen party members: ${params.casualties.length > 0 ? params.casualties.join(", ") : "None"}
Victory type: ${params.victoryType}

Describe the aftermath.`,
    },
  ];
}
