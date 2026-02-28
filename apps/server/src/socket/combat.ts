import { Server, Socket } from "socket.io";
import * as combatService from "../services/combat.service.js";

export function registerCombatHandlers(io: Server, socket: Socket) {
  // GM starts combat
  socket.on("combat:start", async (data: { encounterData: any; initiativeRolls: any[] }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      const session = await combatService.startCombat(
        sessionId,
        data.initiativeRolls.map((c) => ({
          name: c.name,
          isNPC: c.isNPC,
          dexModifier: 0,
          characterId: c.characterId,
          npcId: c.npcId,
          imageUrl: c.imageUrl,
          manualInitiative: c.initiative,
        }))
      );

      io.to(`session:${sessionId}`).emit("combat:started", {
        turnOrder: session.turnOrder,
        round: session.round,
        encounterName: data.encounterData?.name || "Combat",
      });
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });

  // GM ends combat
  socket.on("combat:end", async () => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      await combatService.endCombat(sessionId);
      io.to(`session:${sessionId}`).emit("combat:ended", { summary: "Combat ended", totalRounds: 0 });
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });

  // Advance turn
  socket.on("combat:next_turn", async () => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      const result = await combatService.nextTurn(sessionId);
      io.to(`session:${sessionId}`).emit("combat:turn_changed", {
        currentTurnIndex: result.turnIndex,
        combatantId: result.currentCombatant.id,
        combatantName: result.currentCombatant.name,
        isNPC: result.currentCombatant.isNPC,
        round: result.round,
      });
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });

  // Log a combat action
  socket.on("combat:action", async (data: any) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      const entry = await combatService.logCombatAction(sessionId, data);
      io.to(`session:${sessionId}`).emit("combat:action_resolved", { entry });
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });

  // Update HP
  socket.on("combat:update_hp", async (data: { combatantId: string; newHP: number }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    io.to(`session:${sessionId}`).emit("combat:hp_changed", {
      combatantId: data.combatantId,
      newHP: data.newHP,
      maxHP: 0, // Client should track max HP
    });
  });

  // Add combatant mid-combat
  socket.on("combat:add_combatant", async (data: any) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      await combatService.addCombatant(sessionId, {
        id: data.characterId || data.npcId || `new-${Date.now()}`,
        name: data.name,
        initiative: data.initiative,
        isNPC: data.isNPC,
        characterId: data.characterId,
        npcId: data.npcId,
        imageUrl: data.imageUrl,
      });
      // Re-broadcast updated turn order handled by state sync
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });

  // Remove combatant
  socket.on("combat:remove_combatant", async (data: { combatantId: string }) => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    try {
      await combatService.removeCombatant(sessionId, data.combatantId);
    } catch (err) {
      socket.emit("ai:error", { message: (err as Error).message });
    }
  });
}
