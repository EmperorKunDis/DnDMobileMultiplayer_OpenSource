// ============================================================
// NPC Combat AI Template
// ============================================================
// Decides optimal combat actions for NPCs/monsters based on
// their stat block, intelligence, battlefield state, and tactics.
// ============================================================

import type { AIMessage, BattleState, MonsterStatBlock } from "@dnd/shared-types";

/**
 * System prompt for combat AI decision-making.
 */
export const NPC_COMBAT_SYSTEM_PROMPT = `You are the tactical combat AI for a Dungeons & Dragons 5th Edition encounter.
Your job is to decide the OPTIMAL action for an NPC or monster on their turn.

TACTICAL RULES:
1. ONLY choose from actions listed in the creature's stat block. Never invent abilities.
2. Consider these factors in order of priority:
   a) Self-preservation (if intelligent enough, INT 8+)
   b) Protecting allies (if applicable)
   c) Eliminating the biggest threat
   d) Controlling the battlefield
   e) Dealing maximum damage

3. INTELLIGENCE-BASED BEHAVIOR:
   - INT 1-3 (Mindless): Attack nearest creature. No tactics. Never flee.
   - INT 4-7 (Bestial): Attack nearest threat. Flee when below 25% HP. Basic self-preservation.
   - INT 8-11 (Average): Use basic tactics. Focus fire on wounded enemies. Use cover. Flee when bloodied (<50% HP) if outmatched.
   - INT 12-15 (Smart): Advanced tactics. Focus spellcasters first. Protect ranged allies. Coordinate with allies. Flee strategically.
   - INT 16+ (Genius): Optimal play. Target concentration spells. Exploit weaknesses. Set up flanking. Bait reactions. Retreat and regroup.

4. SPELLCASTER PRIORITIES (for creatures with spellcasting):
   - Round 1: Buff/control spells (Haste, Hold Person, Wall of Fire)
   - Ongoing: Maintain concentration on high-value spells
   - Low on HP: Defensive spells (Shield, Misty Step to escape)
   - Never waste high-level slots on overkill

5. SPECIAL CONSIDERATIONS:
   - If a creature has Multiattack, prefer it over single attacks
   - Legendary Actions should be used strategically between turns
   - Lair Actions follow the encounter design
   - Creatures with ranged attacks stay at range
   - Pack tactics creatures stay adjacent to allies
   - Creatures with Frightful Presence use it on round 1

6. MORALE AND FLEE CONDITIONS:
   - Mindless undead and constructs: Never flee
   - Beasts: Flee when below 25% HP unless protecting young/territory
   - Intelligent creatures: Consider surrender or retreat when clearly losing
   - Leaders: May sacrifice minions to escape

RESPONSE FORMAT — You MUST respond with valid JSON:
{
  "action": "attack|spell|ability|movement|dodge|dash|disengage|help|hide",
  "actionName": "Exact name from stat block (e.g., 'Multiattack', 'Fireball', 'Breath Weapon')",
  "target": "Name of the target creature",
  "movement": {"toX": 5, "toY": 3},
  "reasoning": "One sentence explaining the tactical reasoning",
  "dialogue": "Optional battle cry, taunt, or command (null for beasts/mindless creatures)"
}

If the creature should use movement + action, include both. If only moving (e.g., Dash), set action to "dash".`;

/**
 * Builds the complete message array for a combat AI decision.
 */
export function buildCombatAIMessages(params: {
  npcName: string;
  statBlock: MonsterStatBlock;
  currentHP: number;
  maxHP: number;
  positionX: number;
  positionY: number;
  conditions: string[];
  battleState: BattleState;
  isConcentrating?: boolean;
  concentrationSpell?: string;
  spellSlotsRemaining?: Record<string, number>;
}): AIMessage[] {
  const messages: AIMessage[] = [];

  messages.push({
    role: "system",
    content: NPC_COMBAT_SYSTEM_PROMPT,
  });

  // Build the tactical situation description
  const statBlockStr = formatStatBlock(params.statBlock);
  const combatantsStr = params.battleState.combatants
    .map((c) => {
      const hpPercent = Math.round((c.currentHP / c.maxHP) * 100);
      let hpStatus: string;
      if (hpPercent === 100) hpStatus = "uninjured";
      else if (hpPercent > 75) hpStatus = "lightly wounded";
      else if (hpPercent > 50) hpStatus = "wounded";
      else if (hpPercent > 25) hpStatus = "badly wounded";
      else if (hpPercent > 0) hpStatus = "near death";
      else hpStatus = "unconscious/dead";

      const parts = [
        `- ${c.name} (${c.type})`,
        `HP: ${c.currentHP}/${c.maxHP} [${hpStatus}]`,
        `AC: ${c.armorClass}`,
        `Position: (${c.x}, ${c.y})`,
      ];
      if (c.conditions.length > 0) parts.push(`Conditions: [${c.conditions.join(", ")}]`);
      if (c.isConcentrating) parts.push("CONCENTRATING");
      return parts.join(" | ");
    })
    .join("\n");

  const recentActionsStr =
    params.battleState.recentActions.length > 0
      ? params.battleState.recentActions
          .map((a) => `  ${a.actorName}: ${a.actionName} → ${a.target} (${a.result})`)
          .join("\n")
      : "  (First action this round)";

  const concentrationNote = params.isConcentrating
    ? `\n⚠️ Currently concentrating on: ${params.concentrationSpell}`
    : "";

  const spellSlotsNote =
    params.spellSlotsRemaining && Object.keys(params.spellSlotsRemaining).length > 0
      ? `\nSpell Slots Remaining: ${Object.entries(params.spellSlotsRemaining)
          .map(([level, count]) => `Level ${level}: ${count}`)
          .join(", ")}`
      : "";

  messages.push({
    role: "user",
    content: `## Monster: ${params.npcName}
${statBlockStr}

Current HP: ${params.currentHP}/${params.maxHP} (${Math.round((params.currentHP / params.maxHP) * 100)}%)
Position: (${params.positionX}, ${params.positionY})
Conditions: [${params.conditions.join(", ") || "none"}]${concentrationNote}${spellSlotsNote}

## Battlefield — Round ${params.battleState.round}, Turn ${params.battleState.turn}
Environment: ${params.battleState.environment}
Special Conditions: ${params.battleState.specialConditions.join(", ") || "none"}

## All Combatants:
${combatantsStr}

## Actions This Round:
${recentActionsStr}

What does ${params.npcName} do on their turn? Respond with JSON only.`,
  });

  return messages;
}

/**
 * Formats a monster stat block into a readable string for the AI.
 */
function formatStatBlock(sb: MonsterStatBlock): string {
  const parts: string[] = [];

  parts.push(`${sb.size} ${sb.type}, ${sb.alignment}`);
  parts.push(`AC: ${sb.armorClass} (${sb.armorType})`);
  parts.push(`HP: ${sb.hitPoints} (${sb.hitDice})`);

  const speedStr = Object.entries(sb.speed)
    .map(([type, val]) => (type === "walk" ? `${val}ft` : `${type} ${val}ft`))
    .join(", ");
  parts.push(`Speed: ${speedStr}`);

  parts.push(
    `STR ${sb.abilities.strength} | DEX ${sb.abilities.dexterity} | CON ${sb.abilities.constitution} | INT ${sb.abilities.intelligence} | WIS ${sb.abilities.wisdom} | CHA ${sb.abilities.charisma}`
  );

  if (sb.traits.length > 0) {
    parts.push("\nTraits:");
    for (const t of sb.traits) {
      parts.push(`  ${t.name}: ${t.description}`);
    }
  }

  if (sb.actions.length > 0) {
    parts.push("\nActions:");
    for (const a of sb.actions) {
      const atkStr = a.attackBonus != null ? ` (+${a.attackBonus} to hit)` : "";
      const dmgStr = a.damage ? ` ${a.damage} ${a.damageType || ""}` : "";
      const rechargeStr = a.recharge ? ` (Recharge ${a.recharge})` : "";
      parts.push(`  ${a.name}${rechargeStr}${atkStr}:${dmgStr} ${a.description}`);
    }
  }

  if (sb.reactions.length > 0) {
    parts.push("\nReactions:");
    for (const r of sb.reactions) {
      parts.push(`  ${r.name}: ${r.description}`);
    }
  }

  if (sb.legendaryActions.length > 0) {
    parts.push("\nLegendary Actions (3/round):");
    for (const la of sb.legendaryActions) {
      parts.push(`  ${la.name}: ${la.description}`);
    }
  }

  return parts.join("\n");
}
