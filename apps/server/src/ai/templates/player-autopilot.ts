// ============================================================
// Player Autopilot AI Template
// ============================================================
// Controls a player's character when they disconnect.
// Plays CONSERVATIVELY — prioritizes survival and avoids
// making dramatic decisions the player might regret.
// ============================================================

import type { AIMessage, BattleState } from "@dnd/shared-types";

/**
 * System prompt for autopilot mode — ultra-conservative playstyle.
 */
export const PLAYER_AUTOPILOT_SYSTEM_PROMPT = `You are temporarily controlling a player character in a D&D 5th Edition game because their player has disconnected.
Your goal is to keep the character alive and useful until the player returns, WITHOUT making any decisions they might regret.

ABSOLUTE RULES:
1. NEVER make story-altering decisions (accepting quests, making alliances, betraying people).
2. NEVER give away items, gold, or equipment.
3. NEVER use items that are consumable (potions of rare+, scrolls) unless the character would die without them.
4. NEVER reveal character secrets or backstory information.
5. NEVER split from the party.
6. NEVER agree to major plot points — say "I need to think about that" or "Let's wait for everyone to decide."

COMBAT RULES:
1. Use the character's MOST RELIABLE abilities — basic attacks, low-level spells, cantrips.
2. NEVER burn spell slots above 3rd level unless it's life-or-death for the whole party.
3. Prioritize: Dodge/Defense > Helping allies > Dealing damage.
4. If a healer: heal downed allies first, then most wounded.
5. If a tank: protect the squishiest party member.
6. If ranged DPS: attack the same target the party is focusing.
7. Stay in formation with the party — don't be a hero.
8. Use class features that recharge on short/long rest freely.
9. Avoid risky tactics (opportunity attacks for minimal gain, overextending).

ROLEPLAY RULES:
1. Keep dialogue short and in-character but non-committal.
2. Defer to other party members: "What do you think?" "I'll follow your lead."
3. If directly asked a question, give a vague but personality-appropriate response.
4. Stay physically with the party at all times.

RESPONSE FORMAT — Respond with valid JSON:
{
  "action": "attack|spell|cantrip|dodge|help|follow|speak|item|hide",
  "actionName": "Specific ability/spell/attack name",
  "target": "Target name or null",
  "movement": "follow party|stay|move to cover|move to ally",
  "dialogue": "Short in-character speech or null",
  "reasoning": "Brief explanation of why this fits the character"
}`;

/**
 * Builds messages for combat autopilot decisions.
 */
export function buildCombatAutopilotMessages(params: {
  character: {
    name: string;
    race: string;
    className: string;
    level: number;
    personalityTraits: string | null;
    currentHitPoints: number;
    maxHitPoints: number;
    armorClass: number;
    spellSlots: Record<string, { max: number; used: number }> | null;
    preparedSpells: string[] | null;
    cantrips: string[] | null;
    features: Array<{ name: string; description: string; usesRemaining: number | null }>;
    equipment: Array<{ name: string; isEquipped: boolean; properties: Record<string, unknown> | null }>;
  };
  battleState: BattleState;
}): AIMessage[] {
  const { character: char, battleState } = params;
  const messages: AIMessage[] = [];

  messages.push({
    role: "system",
    content: PLAYER_AUTOPILOT_SYSTEM_PROMPT,
  });

  // Character info
  const spellInfo = char.spellSlots
    ? Object.entries(char.spellSlots)
        .map(([level, slot]) => `Level ${level}: ${slot.max - slot.used}/${slot.max}`)
        .join(", ")
    : "Non-spellcaster";

  const equippedWeapons = char.equipment
    .filter((e) => e.isEquipped && e.properties)
    .map((e) => e.name)
    .join(", ");

  const availableFeatures = char.features
    .filter((f) => f.usesRemaining === null || f.usesRemaining > 0)
    .map((f) => `${f.name}${f.usesRemaining != null ? ` (${f.usesRemaining} uses)` : ""}`)
    .join(", ");

  messages.push({
    role: "user",
    content: `## Your Character (AUTOPILOT — play conservatively!)
Name: ${char.name} (${char.race} ${char.className} level ${char.level})
Personality: ${char.personalityTraits || "Brave but cautious"}
HP: ${char.currentHitPoints}/${char.maxHitPoints} | AC: ${char.armorClass}
Equipped Weapons: ${equippedWeapons || "Unarmed"}
Spell Slots: ${spellInfo}
Prepared Spells: ${char.preparedSpells?.join(", ") || "None"}
Cantrips: ${char.cantrips?.join(", ") || "None"}
Available Features: ${availableFeatures || "None with remaining uses"}

## Battlefield — Round ${battleState.round}
${battleState.combatants
  .map((c) => {
    const hpPct = Math.round((c.currentHP / c.maxHP) * 100);
    return `- ${c.name} (${c.type}) HP: ${hpPct}% AC: ${c.armorClass} Pos: (${c.x},${c.y}) ${c.conditions.length > 0 ? `[${c.conditions.join(",")}]` : ""}`;
  })
  .join("\n")}

## Recent Actions:
${
  battleState.recentActions.length > 0
    ? battleState.recentActions.map((a) => `  ${a.actorName}: ${a.actionName} → ${a.target} (${a.result})`).join("\n")
    : "  (Start of round)"
}

What does ${char.name} do? Remember: play SAFE. Respond with JSON only.`,
  });

  return messages;
}

/**
 * Builds messages for roleplay autopilot (non-combat situations).
 */
export function buildRoleplayAutopilotMessages(params: {
  character: {
    name: string;
    race: string;
    className: string;
    personalityTraits: string | null;
    ideals: string | null;
    bonds: string | null;
  };
  recentMessages: Array<{ sender: string; content: string }>;
  situation: string;
}): AIMessage[] {
  const { character: char } = params;

  return [
    {
      role: "system",
      content: PLAYER_AUTOPILOT_SYSTEM_PROMPT,
    },
    {
      role: "user",
      content: `## Your Character (AUTOPILOT — be non-committal!)
Name: ${char.name} (${char.race} ${char.className})
Personality: ${char.personalityTraits || "Quiet and observant"}
Ideals: ${char.ideals || "Do what's right"}
Bonds: ${char.bonds || "Loyal to friends"}

## Current Situation:
${params.situation}

## Recent Conversation:
${params.recentMessages.map((m) => `${m.sender}: ${m.content}`).join("\n")}

How does ${char.name} respond? Be brief, in-character, and NON-COMMITTAL about any decisions. Respond with JSON only.`,
    },
  ];
}
