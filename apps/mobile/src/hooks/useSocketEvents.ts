import { useEffect } from "react";
import { socketClient } from "../services/socket.client";
import { useSessionStore } from "../stores/session.store";
import { useCombatStore } from "../stores/combat.store";
import { useChatStore } from "../stores/chat.store";
import { useMapStore } from "../stores/map.store";

/**
 * Wires all Socket.IO server-to-client events to their respective Zustand stores.
 * Must be activated when entering a session and cleaned up on exit.
 */
export function useSocketEvents() {
  useEffect(() => {
    const socket = socketClient.getSocket();
    if (!socket) return;

    // Session events → session store
    const sessionStore = useSessionStore.getState();
    socket.on("session:state_sync" as any, sessionStore.handleStateSync);
    socket.on("session:player_joined" as any, sessionStore.handlePlayerJoined);
    socket.on("session:player_left" as any, sessionStore.handlePlayerLeft);
    socket.on("session:player_disconnected" as any, sessionStore.handlePlayerDisconnected);
    socket.on("session:player_reconnected" as any, sessionStore.handlePlayerReconnected);
    socket.on("session:status_changed" as any, sessionStore.handleStatusChanged);
    socket.on("game:state_updated" as any, sessionStore.handleStateUpdated);
    socket.on("game:scene_set" as any, sessionStore.handleSceneSet);

    // Combat events → combat store
    const combatStore = useCombatStore.getState();
    socket.on("combat:started" as any, combatStore.handleCombatStarted);
    socket.on("combat:ended" as any, combatStore.handleCombatEnded);
    socket.on("combat:turn_changed" as any, combatStore.handleTurnChanged);
    socket.on("combat:action_resolved" as any, combatStore.handleActionResolved);
    socket.on("combat:hp_changed" as any, combatStore.handleHPChanged);
    socket.on("combat:combatant_added" as any, combatStore.handleCombatantAdded);
    socket.on("combat:combatant_removed" as any, combatStore.handleCombatantRemoved);

    // Chat events → chat store
    const chatStore = useChatStore.getState();
    socket.on("chat:new_message" as any, chatStore.handleNewMessage);
    socket.on("chat:user_typing" as any, chatStore.handleUserTyping);

    // Map events → map store
    const mapStore = useMapStore.getState();
    socket.on("map:switched" as any, mapStore.handleMapSwitched);
    socket.on("map:token_moved" as any, mapStore.handleTokenMoved);
    socket.on("map:token_added" as any, mapStore.handleTokenAdded);
    socket.on("map:token_removed" as any, mapStore.handleTokenRemoved);
    socket.on("map:fog_updated" as any, mapStore.handleFogUpdated);
    socket.on("map:marker_added" as any, mapStore.handleMarkerAdded);
    socket.on("map:marker_removed" as any, mapStore.handleMarkerRemoved);
    socket.on("map:pinged" as any, mapStore.handlePinged);

    // AI events → chat store (NPC dialogue appears as chat)
    socket.on("ai:npc_dialogue" as any, (data: any) => {
      chatStore.handleNewMessage({
        type: "NPC_DIALOGUE",
        senderName: data.npcName,
        content: data.dialogue || data.content,
        npcName: data.npcName,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on("ai:narration" as any, (data: any) => {
      chatStore.handleNewMessage({
        type: "NARRATION",
        senderName: "Narrator",
        content: data.narration || data.content,
        timestamp: new Date().toISOString(),
      });
    });

    // Dice events → chat store
    socket.on("dice:result" as any, (data: any) => {
      chatStore.handleNewMessage({
        type: "DICE_ROLL",
        senderName: data.username || "Unknown",
        content: `${data.label || data.notation}: ${data.total}`,
        diceResult: data,
        timestamp: new Date().toISOString(),
      });
    });

    return () => {
      socket.removeAllListeners();
    };
  }, []);
}
