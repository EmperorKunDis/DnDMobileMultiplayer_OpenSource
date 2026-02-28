// ============================================================
// Item Description Generator AI Template
// ============================================================
// Generates evocative, lore-rich descriptions for items
// the party discovers, buys, or crafts.
// ============================================================

import type { AIMessage } from "@dnd/shared-types";

/**
 * System prompt for item description generation.
 */
export const ITEM_DESCRIPTION_SYSTEM_PROMPT = `You are a D&D item describer. Generate evocative, lore-rich descriptions for items that players discover in the game.

DESCRIPTION STYLE:
1. Start with PHYSICAL APPEARANCE: material, size, color, weight, condition, distinctive markings
2. For magical items, include SUBTLE MAGICAL TELLS:
   - A faint warmth or chill when touched
   - A barely perceptible hum or vibration
   - Runes that glow faintly in dim light
   - A sense of weight that doesn't match its size
   - The faintest scent of ozone, flowers, or sulfur
3. Include HISTORY CLUES in the craftsmanship:
   - Dwarven items: geometric precision, runes, metal inlays
   - Elven items: flowing lines, leaf motifs, impossibly light
   - Orcish items: brutal, functional, bone/leather decorations
   - Ancient items: worn edges, patina, outdated style
4. Keep descriptions to 2-4 sentences for common items, 4-6 for rare+
5. The "identify hint" should describe what an Arcana or Investigation check reveals
6. The "lore connection" ties the item to the campaign world (or null if generic)

RESPONSE FORMAT — Valid JSON:
{
  "description": "The full physical description of the item",
  "identifyHint": "What an Arcana/History/Investigation check (DC 12-18) would reveal",
  "loreConnection": "How this item connects to the campaign's world and history (or null)"
}`;

/**
 * Builds messages for item description generation.
 */
export function buildItemDescriptionMessages(params: {
  itemName: string;
  itemType: string;
  rarity: string;
  properties?: Record<string, unknown>;
  campaignLore?: string;
  locationFound?: string;
  previousOwner?: string;
}): AIMessage[] {
  const messages: AIMessage[] = [];

  messages.push({
    role: "system",
    content: ITEM_DESCRIPTION_SYSTEM_PROMPT,
  });

  const contextParts: string[] = [];
  contextParts.push(`Item: ${params.itemName}`);
  contextParts.push(`Type: ${params.itemType}`);
  contextParts.push(`Rarity: ${params.rarity}`);

  if (params.properties) {
    contextParts.push(`Game Properties: ${JSON.stringify(params.properties)}`);
  }
  if (params.locationFound) {
    contextParts.push(`Found in: ${params.locationFound}`);
  }
  if (params.previousOwner) {
    contextParts.push(`Previous owner: ${params.previousOwner}`);
  }
  if (params.campaignLore) {
    contextParts.push(`\nCampaign Lore:\n${params.campaignLore}`);
  }

  contextParts.push(`\nGenerate the item description. Respond with JSON only.`);

  messages.push({
    role: "user",
    content: contextParts.join("\n"),
  });

  return messages;
}

/**
 * Builds messages for loot pile description (multiple items at once).
 */
export function buildLootDescriptionMessages(params: {
  items: Array<{ name: string; quantity: number; rarity?: string }>;
  location: string;
  context: string; // "dragon's hoard", "bandit camp", "ancient tomb"
}): AIMessage[] {
  return [
    {
      role: "system",
      content: `${ITEM_DESCRIPTION_SYSTEM_PROMPT}\n\nSPECIAL: Describe a collection of loot items as a SCENE — what the party sees when they search the area. Describe the most notable items individually and group mundane items together. 4-8 sentences total.

RESPONSE FORMAT — Valid JSON:
{
  "sceneDescription": "The narrative description of finding the loot",
  "notableItems": [
    {"name": "item name", "description": "1-2 sentence individual description"}
  ]
}`,
    },
    {
      role: "user",
      content: `Location: ${params.location}
Context: ${params.context}
Items found:
${params.items.map((i) => `- ${i.quantity}x ${i.name}${i.rarity ? ` (${i.rarity})` : ""}`).join("\n")}

Describe this loot discovery. Respond with JSON only.`,
    },
  ];
}
