// ============================================================
// Combat Service — Initiative, Turn Order, Action Resolution
// ============================================================

import { PrismaClient } from "@prisma/client";
import { roll } from "@dnd/dice-engine";

const prisma = new PrismaClient();

interface TurnOrderEntry {
  id: string;
  name: string;
  initiative: number;
  isNPC: boolean;
  characterId?: string;
  npcId?: string;
  imageUrl?: string;
}

/**
 * Start combat — roll initiative for all combatants, set turn order.
 */
export async function startCombat(
  sessionId: string,
  combatants: Array<{
    name: string;
    isNPC: boolean;
    dexModifier: number;
    characterId?: string;
    npcId?: string;
    imageUrl?: string;
    manualInitiative?: number;
  }>
) {
  // Roll initiative for each combatant
  const turnOrder: TurnOrderEntry[] = combatants.map((c, index) => {
    const initiative = c.manualInitiative ?? roll(`1d20+${c.dexModifier}`, { type: "initiative" }).total;
    return {
      id: c.characterId || c.npcId || `combatant-${index}`,
      name: c.name,
      initiative,
      isNPC: c.isNPC,
      characterId: c.characterId,
      npcId: c.npcId,
      imageUrl: c.imageUrl,
    };
  });

  // Sort by initiative (highest first), break ties by dex
  turnOrder.sort((a, b) => b.initiative - a.initiative);

  return prisma.session.update({
    where: { id: sessionId },
    data: {
      status: "COMBAT",
      turnOrder: turnOrder as any,
      currentTurn: 0,
      round: 1,
    },
  });
}

/**
 * Advance to the next turn. Wraps around to next round.
 */
export async function nextTurn(sessionId: string) {
  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session || session.status !== "COMBAT") throw new Error("No active combat");

  const turnOrder = (session.turnOrder as TurnOrderEntry[]) || [];
  if (turnOrder.length === 0) throw new Error("No combatants");

  let nextIndex = session.currentTurn + 1;
  let round = session.round;

  if (nextIndex >= turnOrder.length) {
    nextIndex = 0;
    round += 1;
  }

  const updated = await prisma.session.update({
    where: { id: sessionId },
    data: { currentTurn: nextIndex, round },
  });

  return {
    session: updated,
    currentCombatant: turnOrder[nextIndex],
    round,
    turnIndex: nextIndex,
  };
}

/**
 * Log a combat action.
 */
export async function logCombatAction(
  sessionId: string,
  data: {
    round: number;
    turn: number;
    actorName: string;
    actorType: string;
    actionType: string;
    actionName: string;
    target?: string;
    diceRoll?: { notation: string; rolls: number[]; total: number };
    damage?: { amount: number; type: string; isCritical: boolean };
    healing?: { amount: number };
    result: string;
    aiGenerated?: boolean;
  }
) {
  return prisma.combatLogEntry.create({
    data: {
      sessionId,
      round: data.round,
      turn: data.turn,
      actorName: data.actorName,
      actorType: data.actorType,
      actionType: data.actionType,
      actionName: data.actionName,
      target: data.target || null,
      diceRoll: data.diceRoll || null,
      damage: data.damage || null,
      healing: data.healing || null,
      result: data.result,
      aiGenerated: data.aiGenerated || false,
    },
  });
}

/**
 * End combat — reset session to ACTIVE status, clear turn order.
 */
export async function endCombat(sessionId: string) {
  return prisma.session.update({
    where: { id: sessionId },
    data: {
      status: "ACTIVE",
      turnOrder: null,
      currentTurn: 0,
      round: 0,
    },
  });
}

/**
 * Add a combatant mid-combat (reinforcements).
 */
export async function addCombatant(sessionId: string, combatant: TurnOrderEntry) {
  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) throw new Error("Session not found");

  const turnOrder = (session.turnOrder as TurnOrderEntry[]) || [];
  turnOrder.push(combatant);
  turnOrder.sort((a, b) => b.initiative - a.initiative);

  return prisma.session.update({
    where: { id: sessionId },
    data: { turnOrder: turnOrder as any },
  });
}

/**
 * Remove a combatant (death, flee).
 */
export async function removeCombatant(sessionId: string, combatantId: string) {
  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) throw new Error("Session not found");

  const turnOrder = (session.turnOrder as TurnOrderEntry[]) || [];
  const filtered = turnOrder.filter((c) => c.id !== combatantId);

  let currentTurn = session.currentTurn;
  if (currentTurn >= filtered.length) {
    currentTurn = 0;
  }

  return prisma.session.update({
    where: { id: sessionId },
    data: { turnOrder: filtered as any, currentTurn },
  });
}
