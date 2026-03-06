export const API_BASE_URL = __DEV__
  ? "http://localhost:3001/api"
  : "https://api.dnd-multiplayer.app/api";

export const SOCKET_URL = __DEV__
  ? "http://localhost:3001"
  : "https://ws.dnd-multiplayer.app";

export const TOKEN_STORAGE_KEY = "dnd_auth_token";
export const USER_STORAGE_KEY = "dnd_user";
export const CHARACTER_CACHE_KEY = "dnd_character_cache";
export const SRD_CACHE_KEY = "dnd_srd_cache";

export const SOCKET_RECONNECT_ATTEMPTS = 10;
export const SOCKET_RECONNECT_DELAY = 1000;

export const DISCONNECT_TIMEOUT_MS = 30_000;

export const ABILITY_NAMES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const;

export const SKILL_ABILITY_MAP: Record<string, string> = {
  Acrobatics: "dexterity",
  "Animal Handling": "wisdom",
  Arcana: "intelligence",
  Athletics: "strength",
  Deception: "charisma",
  History: "intelligence",
  Insight: "wisdom",
  Intimidation: "charisma",
  Investigation: "intelligence",
  Medicine: "wisdom",
  Nature: "intelligence",
  Perception: "wisdom",
  Performance: "charisma",
  Persuasion: "charisma",
  Religion: "intelligence",
  "Sleight of Hand": "dexterity",
  Stealth: "dexterity",
  Survival: "wisdom",
};

export const DICE_COLORS = {
  d4: "#e74c3c",
  d6: "#3498db",
  d8: "#2ecc71",
  d10: "#9b59b6",
  d12: "#f39c12",
  d20: "#e67e22",
  d100: "#1abc9c",
};
