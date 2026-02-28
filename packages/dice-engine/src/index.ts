// ============================================================
// D&D 5e Dice Rolling Engine
// ============================================================
// Supports all standard D&D dice notation:
//   XdY       — roll X dice with Y sides
//   XdY+M     — add modifier M
//   XdY-M     — subtract modifier M
//   XdYkh3    — keep highest 3 (e.g., 4d6kh3 for ability scores)
//   XdYkl1    — keep lowest 1 (for disadvantage variant)
//   XdYdh1    — drop highest 1
//   XdYdl1    — drop lowest 1
//   XdY!      — exploding dice (reroll and add on max)
//   XdYr1     — reroll 1s (once)
//   XdYro1    — reroll 1s (keep rerolling)
//   1d20adv   — advantage (roll 2d20, keep higher)
//   1d20dis   — disadvantage (roll 2d20, keep lower)
//   Compound: 2d6+1d4+3  — multiple dice groups with modifiers
// ============================================================

/**
 * Result of a complete dice roll operation.
 */
export interface DiceRollResult {
  /** Original notation string */
  notation: string;
  /** All individual die results (before keep/drop) */
  rolls: number[];
  /** Dice kept after keep/drop rules */
  kept: number[];
  /** Dice dropped by keep/drop rules */
  dropped: number[];
  /** Sum of all modifiers */
  modifier: number;
  /** Final total (sum of kept dice + modifier) */
  total: number;
  /** Natural 20 on a d20 roll */
  isCritical: boolean;
  /** Natural 1 on a d20 roll */
  isFumble: boolean;
  /** Rolled with advantage */
  advantage: boolean;
  /** Rolled with disadvantage */
  disadvantage: boolean;
  /** Optional label */
  label: string | null;
  /** Roll type for categorization */
  type: DiceRollType;
  /** Individual dice group breakdowns */
  groups: DiceGroupResult[];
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

/**
 * Result of a single dice group (e.g., "2d6" in "2d6+1d4+3").
 */
export interface DiceGroupResult {
  count: number;
  sides: number;
  rolls: number[];
  kept: number[];
  dropped: number[];
  subtotal: number;
}

/**
 * Parsed representation of a dice notation token.
 */
interface ParsedDiceGroup {
  count: number;
  sides: number;
  keepHighest?: number;
  keepLowest?: number;
  dropHighest?: number;
  dropLowest?: number;
  exploding: boolean;
  reroll?: number;
  rerollRecursive: boolean;
}

interface ParsedNotation {
  groups: ParsedDiceGroup[];
  modifier: number;
  advantage: boolean;
  disadvantage: boolean;
}

// ============================================
// MAIN ROLL FUNCTION
// ============================================

/**
 * Roll dice using standard D&D notation.
 *
 * @example
 * roll("1d20+5")        // Attack roll
 * roll("2d6+3")         // Damage
 * roll("4d6kh3")        // Ability score generation
 * roll("1d20", { advantage: true })  // Advantage
 * roll("8d6")           // Fireball damage
 */
export function roll(
  notation: string,
  options: {
    advantage?: boolean;
    disadvantage?: boolean;
    label?: string;
    type?: DiceRollType;
  } = {}
): DiceRollResult {
  const parsed = parseNotation(notation);

  // Override advantage/disadvantage from options
  if (options.advantage) parsed.advantage = true;
  if (options.disadvantage) parsed.disadvantage = true;

  // Handle advantage/disadvantage for d20 rolls
  if (
    (parsed.advantage || parsed.disadvantage) &&
    parsed.groups.length === 1 &&
    parsed.groups[0].sides === 20 &&
    parsed.groups[0].count === 1
  ) {
    return rollWithAdvantage(parsed, notation, options);
  }

  // Roll each dice group
  const groupResults: DiceGroupResult[] = [];
  const allRolls: number[] = [];
  const allKept: number[] = [];
  const allDropped: number[] = [];

  for (const group of parsed.groups) {
    const result = rollGroup(group);
    groupResults.push(result);
    allRolls.push(...result.rolls);
    allKept.push(...result.kept);
    allDropped.push(...result.dropped);
  }

  const keptSum = allKept.reduce((sum, n) => sum + n, 0);
  const total = keptSum + parsed.modifier;

  // Check for critical/fumble on d20 rolls
  const isD20 =
    parsed.groups.length === 1 &&
    parsed.groups[0].sides === 20 &&
    parsed.groups[0].count === 1;
  const naturalRoll = isD20 ? allKept[0] : undefined;

  return {
    notation,
    rolls: allRolls,
    kept: allKept,
    dropped: allDropped,
    modifier: parsed.modifier,
    total,
    isCritical: naturalRoll === 20,
    isFumble: naturalRoll === 1,
    advantage: parsed.advantage,
    disadvantage: parsed.disadvantage,
    label: options.label ?? null,
    type: options.type ?? "custom",
    groups: groupResults,
  };
}

/**
 * Handle advantage/disadvantage for d20 rolls.
 * Rolls 2d20 and keeps the higher (advantage) or lower (disadvantage).
 */
function rollWithAdvantage(
  parsed: ParsedNotation,
  notation: string,
  options: { label?: string; type?: DiceRollType }
): DiceRollResult {
  const roll1 = rollDie(20);
  const roll2 = rollDie(20);
  const allRolls = [roll1, roll2];

  let kept: number;
  let dropped: number;

  if (parsed.advantage) {
    kept = Math.max(roll1, roll2);
    dropped = Math.min(roll1, roll2);
  } else {
    kept = Math.min(roll1, roll2);
    dropped = Math.max(roll1, roll2);
  }

  const total = kept + parsed.modifier;

  return {
    notation,
    rolls: allRolls,
    kept: [kept],
    dropped: [dropped],
    modifier: parsed.modifier,
    total,
    isCritical: kept === 20,
    isFumble: kept === 1,
    advantage: parsed.advantage,
    disadvantage: parsed.disadvantage,
    label: options.label ?? null,
    type: options.type ?? "custom",
    groups: [
      {
        count: 2,
        sides: 20,
        rolls: allRolls,
        kept: [kept],
        dropped: [dropped],
        subtotal: kept,
      },
    ],
  };
}

// ============================================
// DICE GROUP ROLLING
// ============================================

/**
 * Roll a single dice group and apply keep/drop/reroll/exploding rules.
 */
function rollGroup(group: ParsedDiceGroup): DiceGroupResult {
  let rolls: number[] = [];

  // Roll initial dice
  for (let i = 0; i < group.count; i++) {
    let value = rollDie(group.sides);

    // Handle reroll
    if (group.reroll !== undefined) {
      if (group.rerollRecursive) {
        while (value <= group.reroll) {
          value = rollDie(group.sides);
        }
      } else if (value <= group.reroll) {
        value = rollDie(group.sides);
      }
    }

    // Handle exploding dice
    if (group.exploding) {
      let current = value;
      while (current === group.sides) {
        const extra = rollDie(group.sides);
        value += extra;
        current = extra;
      }
    }

    rolls.push(value);
  }

  // Apply keep/drop rules
  let kept = [...rolls];
  let dropped: number[] = [];

  if (group.keepHighest !== undefined) {
    const sorted = [...rolls].sort((a, b) => b - a);
    kept = sorted.slice(0, group.keepHighest);
    dropped = sorted.slice(group.keepHighest);
  } else if (group.keepLowest !== undefined) {
    const sorted = [...rolls].sort((a, b) => a - b);
    kept = sorted.slice(0, group.keepLowest);
    dropped = sorted.slice(group.keepLowest);
  } else if (group.dropHighest !== undefined) {
    const sorted = [...rolls].sort((a, b) => b - a);
    dropped = sorted.slice(0, group.dropHighest);
    kept = sorted.slice(group.dropHighest);
  } else if (group.dropLowest !== undefined) {
    const sorted = [...rolls].sort((a, b) => a - b);
    dropped = sorted.slice(0, group.dropLowest);
    kept = sorted.slice(group.dropLowest);
  }

  return {
    count: group.count,
    sides: group.sides,
    rolls,
    kept,
    dropped,
    subtotal: kept.reduce((sum, n) => sum + n, 0),
  };
}

/**
 * Roll a single die with the given number of sides.
 * Uses crypto.getRandomValues when available for better randomness.
 */
function rollDie(sides: number): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const array = new Uint32Array(1);
    crypto.getRandomValues(array);
    return (array[0] % sides) + 1;
  }
  return Math.floor(Math.random() * sides) + 1;
}

// ============================================
// NOTATION PARSER
// ============================================

/**
 * Parse a dice notation string into a structured representation.
 *
 * Supported formats:
 * - "2d6"          → 2 six-sided dice
 * - "2d6+3"        → 2d6 plus 3
 * - "4d6kh3"       → 4d6 keep highest 3
 * - "2d6kl1"       → 2d6 keep lowest 1
 * - "2d6dh1"       → 2d6 drop highest 1
 * - "2d6dl1"       → 2d6 drop lowest 1
 * - "2d6!"         → 2d6 exploding
 * - "2d6r1"        → 2d6 reroll 1s (once)
 * - "2d6ro1"       → 2d6 reroll 1s (recursive)
 * - "1d20adv"      → advantage
 * - "1d20dis"      → disadvantage
 * - "2d6+1d4+3"    → compound notation
 */
function parseNotation(notation: string): ParsedNotation {
  const cleaned = notation.toLowerCase().replace(/\s/g, "");

  let advantage = false;
  let disadvantage = false;
  let workingNotation = cleaned;

  // Check for advantage/disadvantage suffix
  if (workingNotation.endsWith("adv")) {
    advantage = true;
    workingNotation = workingNotation.slice(0, -3);
  } else if (workingNotation.endsWith("dis")) {
    disadvantage = true;
    workingNotation = workingNotation.slice(0, -3);
  }

  // Split by + and - while preserving the sign
  const tokens = splitNotation(workingNotation);

  const groups: ParsedDiceGroup[] = [];
  let modifier = 0;

  for (const token of tokens) {
    const { value: tokenValue, sign } = token;

    // Check if this is a dice expression (contains 'd')
    if (tokenValue.includes("d")) {
      const group = parseDiceGroup(tokenValue);
      groups.push(group);
    } else {
      // It's a flat modifier
      const num = parseInt(tokenValue, 10);
      if (!isNaN(num)) {
        modifier += sign * num;
      }
    }
  }

  if (groups.length === 0) {
    throw new Error(`Invalid dice notation: "${notation}" — no dice groups found`);
  }

  return { groups, modifier, advantage, disadvantage };
}

/**
 * Split notation into tokens with their signs.
 */
function splitNotation(
  notation: string
): Array<{ value: string; sign: number }> {
  const tokens: Array<{ value: string; sign: number }> = [];
  let current = "";
  let sign = 1;

  for (let i = 0; i < notation.length; i++) {
    const ch = notation[i];
    if (ch === "+" || ch === "-") {
      if (current.length > 0) {
        tokens.push({ value: current, sign });
        current = "";
      }
      sign = ch === "+" ? 1 : -1;
    } else {
      current += ch;
    }
  }

  if (current.length > 0) {
    tokens.push({ value: current, sign });
  }

  return tokens;
}

/**
 * Parse a single dice group like "4d6kh3" or "2d6!" or "1d8r1".
 */
function parseDiceGroup(token: string): ParsedDiceGroup {
  // Match: {count}d{sides}{modifiers}
  const match = token.match(
    /^(\d+)?d(\d+)((?:kh|kl|dh|dl)\d+)?(!)?(?:ro?(\d+))?$/
  );

  if (!match) {
    throw new Error(`Invalid dice group: "${token}"`);
  }

  const count = match[1] ? parseInt(match[1], 10) : 1;
  const sides = parseInt(match[2], 10);
  const keepDrop = match[3] || "";
  const exploding = !!match[4];
  const rerollValue = match[5] ? parseInt(match[5], 10) : undefined;
  const rerollRecursive = token.includes("ro") && rerollValue !== undefined;

  const group: ParsedDiceGroup = {
    count,
    sides,
    exploding,
    reroll: rerollValue,
    rerollRecursive,
  };

  // Parse keep/drop
  if (keepDrop) {
    const kdMatch = keepDrop.match(/^(kh|kl|dh|dl)(\d+)$/);
    if (kdMatch) {
      const n = parseInt(kdMatch[2], 10);
      switch (kdMatch[1]) {
        case "kh":
          group.keepHighest = n;
          break;
        case "kl":
          group.keepLowest = n;
          break;
        case "dh":
          group.dropHighest = n;
          break;
        case "dl":
          group.dropLowest = n;
          break;
      }
    }
  }

  return group;
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Roll a standard ability score: 4d6, drop lowest.
 */
export function rollAbilityScore(): DiceRollResult {
  return roll("4d6kh3", { type: "custom", label: "Ability Score" });
}

/**
 * Roll a full set of 6 ability scores.
 */
export function rollAbilityScores(): DiceRollResult[] {
  return Array.from({ length: 6 }, () => rollAbilityScore());
}

/**
 * Roll initiative for a character.
 */
export function rollInitiative(dexModifier: number): DiceRollResult {
  return roll(`1d20+${dexModifier}`, {
    type: "initiative",
    label: "Initiative",
  });
}

/**
 * Roll a death saving throw.
 */
export function rollDeathSave(): DiceRollResult {
  return roll("1d20", { type: "death_save", label: "Death Save" });
}

/**
 * Roll hit dice for healing during a short rest.
 */
export function rollHitDice(
  hitDie: string,
  constitutionModifier: number
): DiceRollResult {
  const mod = constitutionModifier >= 0 ? `+${constitutionModifier}` : `${constitutionModifier}`;
  return roll(`1${hitDie}${mod}`, {
    type: "hit_dice",
    label: "Hit Dice (Short Rest)",
  });
}

/**
 * Calculate the modifier for an ability score.
 */
export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/**
 * Calculate proficiency bonus for a given level.
 */
export function proficiencyBonus(level: number): number {
  return Math.ceil(level / 4) + 1;
}
