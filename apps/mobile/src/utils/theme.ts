import { StyleSheet } from "react-native";

export const colors = {
  // Primary palette — dark fantasy
  background: "#0f0f1a",
  surface: "#1a1a2e",
  surfaceLight: "#252542",
  card: "#16213e",

  // Accent
  primary: "#c9a84c", // gold
  primaryDark: "#a08030",
  secondary: "#4a6fa5",
  accent: "#e94560",

  // Text
  text: "#eaeaea",
  textSecondary: "#9a9ab0",
  textMuted: "#6a6a80",
  textInverse: "#0f0f1a",

  // Status
  success: "#2ecc71",
  warning: "#f39c12",
  danger: "#e74c3c",
  info: "#3498db",

  // Combat
  playerGreen: "#27ae60",
  hostileRed: "#c0392b",
  neutralYellow: "#f1c40f",
  allyBlue: "#2980b9",

  // Chat message types
  narration: "#c9a84c",
  whisper: "#9b59b6",
  system: "#7f8c8d",
  npcDialogue: "#e67e22",
  diceRoll: "#1abc9c",

  // Misc
  border: "#2a2a4a",
  overlay: "rgba(0, 0, 0, 0.7)",
  transparent: "transparent",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const fontSize = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
  title: 28,
  hero: 36,
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  round: 9999,
};

export const shadows = StyleSheet.create({
  small: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  medium: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  large: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
});

export const commonStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenPadded: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
