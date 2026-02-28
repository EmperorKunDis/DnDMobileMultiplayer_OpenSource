// ============================================================
// Character Service — D&D 5e Character Business Logic
// ============================================================

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Proficiency bonus by level (D&D 5e)
const PROFICIENCY_BY_LEVEL: Record<number, number> = {
  1: 2, 2: 2, 3: 2, 4: 2,
  5: 3, 6: 3, 7: 3, 8: 3,
  9: 4, 10: 4, 11: 4, 12: 4,
  13: 5, 14: 5, 15: 5, 16: 5,
  17: 6, 18: 6, 19: 6, 20: 6,
};

// Hit dice by class
const HIT_DICE_BY_CLASS: Record<string, string> = {
  Barbarian: "d12", Fighter: "d10", Paladin: "d10", Ranger: "d10",
  Bard: "d8", Cleric: "d8", Druid: "d8", Monk: "d8", Rogue: "d8", Warlock: "d8",
  Sorcerer: "d6", Wizard: "d6",
};

/**
 * Level up a character — increment level, update proficiency bonus, add HP.
 */
export async function levelUp(characterId: string, userId: string) {
  const character = await prisma.character.findFirst({
    where: { id: characterId, userId },
  });
  if (!character) throw new Error("Character not found");
  if (character.level >= 20) throw new Error("Character is already max level");

  const newLevel = character.level + 1;
  const profBonus = PROFICIENCY_BY_LEVEL[newLevel] || 2;
  const hitDie = HIT_DICE_BY_CLASS[character.className] || "d8";
  const hitDieSides = parseInt(hitDie.slice(1), 10);
  const conMod = Math.floor((character.constitution - 10) / 2);
  const hpGain = Math.max(1, Math.ceil(hitDieSides / 2) + 1 + conMod);

  return prisma.character.update({
    where: { id: characterId },
    data: {
      level: newLevel,
      proficiencyBonus: profBonus,
      maxHitPoints: character.maxHitPoints + hpGain,
      currentHitPoints: character.currentHitPoints + hpGain,
      hitDice: `${newLevel}${hitDie}`,
    },
  });
}

/**
 * Short rest — restore hit dice (up to half max), reset short-rest features.
 */
export async function shortRest(characterId: string, userId: string) {
  const character = await prisma.character.findFirst({
    where: { id: characterId, userId },
  });
  if (!character) throw new Error("Character not found");

  const maxHitDice = character.level;
  const halfMax = Math.max(1, Math.floor(maxHitDice / 2));
  const restoredDice = Math.min(character.hitDiceUsed, halfMax);

  const features = (character.features as any[]) || [];
  const updatedFeatures = features.map((f: any) => {
    if (f.rechargeOn === "short_rest" && f.usesMax != null) {
      return { ...f, usesRemaining: f.usesMax };
    }
    return f;
  });

  return prisma.character.update({
    where: { id: characterId },
    data: {
      hitDiceUsed: character.hitDiceUsed - restoredDice,
      features: updatedFeatures,
    },
  });
}

/**
 * Long rest — restore all HP, spell slots, hit dice, long-rest features.
 */
export async function longRest(characterId: string, userId: string) {
  const character = await prisma.character.findFirst({
    where: { id: characterId, userId },
  });
  if (!character) throw new Error("Character not found");

  const spellSlots = (character.spellSlots as Record<string, any>) || {};
  const restoredSlots: Record<string, any> = {};
  for (const [level, slot] of Object.entries(spellSlots)) {
    restoredSlots[level] = { max: slot.max, used: 0 };
  }

  const features = (character.features as any[]) || [];
  const updatedFeatures = features.map((f: any) => {
    if ((f.rechargeOn === "long_rest" || f.rechargeOn === "short_rest" || f.rechargeOn === "dawn") && f.usesMax != null) {
      return { ...f, usesRemaining: f.usesMax };
    }
    return f;
  });

  return prisma.character.update({
    where: { id: characterId },
    data: {
      currentHitPoints: character.maxHitPoints,
      temporaryHitPoints: 0,
      hitDiceUsed: 0,
      spellSlots: restoredSlots,
      features: updatedFeatures,
      deathSaveSuccesses: 0,
      deathSaveFailures: 0,
      conditions: [],
    },
  });
}

/**
 * Apply damage to a character. Handles temp HP absorption.
 */
export async function takeDamage(characterId: string, amount: number) {
  const character = await prisma.character.findUnique({ where: { id: characterId } });
  if (!character) throw new Error("Character not found");

  let remaining = amount;
  let tempHP = character.temporaryHitPoints;
  let currentHP = character.currentHitPoints;

  // Temp HP absorbs damage first
  if (tempHP > 0) {
    if (tempHP >= remaining) {
      tempHP -= remaining;
      remaining = 0;
    } else {
      remaining -= tempHP;
      tempHP = 0;
    }
  }

  currentHP = Math.max(0, currentHP - remaining);

  const conditions = (character.conditions as string[]) || [];
  const updatedConditions = currentHP === 0 && !conditions.includes("unconscious")
    ? [...conditions, "unconscious"]
    : conditions;

  return prisma.character.update({
    where: { id: characterId },
    data: {
      currentHitPoints: currentHP,
      temporaryHitPoints: tempHP,
      conditions: updatedConditions,
    },
  });
}

/**
 * Heal a character.
 */
export async function heal(characterId: string, amount: number) {
  const character = await prisma.character.findUnique({ where: { id: characterId } });
  if (!character) throw new Error("Character not found");

  const newHP = Math.min(character.maxHitPoints, character.currentHitPoints + amount);

  const conditions = (character.conditions as string[]) || [];
  const updatedConditions = newHP > 0
    ? conditions.filter((c: string) => c !== "unconscious")
    : conditions;

  return prisma.character.update({
    where: { id: characterId },
    data: {
      currentHitPoints: newHP,
      conditions: updatedConditions,
      deathSaveSuccesses: newHP > 0 ? 0 : character.deathSaveSuccesses,
      deathSaveFailures: newHP > 0 ? 0 : character.deathSaveFailures,
    },
  });
}
