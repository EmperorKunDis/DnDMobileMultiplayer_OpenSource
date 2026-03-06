import { abilityModifier, proficiencyBonus } from "@dnd/dice-engine";
import type { DiceRollResult } from "@dnd/shared-types";

export { abilityModifier, proficiencyBonus };

export function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function formatAbilityScore(score: number): string {
  const mod = abilityModifier(score);
  return `${score} (${formatModifier(mod)})`;
}

export function formatDiceResult(result: DiceRollResult): string {
  const parts: string[] = [`${result.notation}:`];
  if (result.rolls && result.rolls.length > 0) {
    parts.push(`[${result.rolls.join(", ")}]`);
  }
  if (result.modifier && result.modifier !== 0) {
    parts.push(result.modifier > 0 ? `+${result.modifier}` : `${result.modifier}`);
  }
  parts.push(`= ${result.total}`);
  return parts.join(" ");
}

export function formatCurrency(currency: {
  cp?: number;
  sp?: number;
  ep?: number;
  gp?: number;
  pp?: number;
}): string {
  const parts: string[] = [];
  if (currency.pp && currency.pp > 0) parts.push(`${currency.pp} pp`);
  if (currency.gp && currency.gp > 0) parts.push(`${currency.gp} gp`);
  if (currency.ep && currency.ep > 0) parts.push(`${currency.ep} ep`);
  if (currency.sp && currency.sp > 0) parts.push(`${currency.sp} sp`);
  if (currency.cp && currency.cp > 0) parts.push(`${currency.cp} cp`);
  return parts.length > 0 ? parts.join(", ") : "0 gp";
}

export function formatHP(current: number, max: number, temp?: number): string {
  let str = `${current}/${max}`;
  if (temp && temp > 0) str += ` (+${temp} temp)`;
  return str;
}

export function calculateSkillBonus(
  abilityScore: number,
  level: number,
  proficiency: "none" | "proficient" | "expertise"
): number {
  const mod = abilityModifier(abilityScore);
  const prof = proficiencyBonus(level);
  switch (proficiency) {
    case "proficient":
      return mod + prof;
    case "expertise":
      return mod + prof * 2;
    default:
      return mod;
  }
}

export function slugify(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined>
): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== ""
  );
  if (entries.length === 0) return "";
  return "?" + entries.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&");
}

export function getConditionColor(condition: string): string {
  const conditionColors: Record<string, string> = {
    Blinded: "#7f8c8d",
    Charmed: "#e91e9c",
    Deafened: "#95a5a6",
    Frightened: "#8e44ad",
    Grappled: "#d35400",
    Incapacitated: "#c0392b",
    Invisible: "#bdc3c7",
    Paralyzed: "#e74c3c",
    Petrified: "#7f8c8d",
    Poisoned: "#27ae60",
    Prone: "#f39c12",
    Restrained: "#d35400",
    Stunned: "#f1c40f",
    Unconscious: "#2c3e50",
  };
  return conditionColors[condition] || "#95a5a6";
}

export function challengeRatingToNumber(cr: string): number {
  if (cr === "0") return 0;
  if (cr === "1/8") return 0.125;
  if (cr === "1/4") return 0.25;
  if (cr === "1/2") return 0.5;
  return parseFloat(cr) || 0;
}

export function generateInviteUrl(inviteCode: string): string {
  return `dnd-multiplayer://join/${inviteCode}`;
}
