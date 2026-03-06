import { useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { useCharacterStore } from "../../src/stores/character.store";
import { colors, spacing, fontSize, borderRadius, commonStyles } from "../../src/utils/theme";
import { formatAbilityScore, formatHP } from "../../src/utils/helpers";

export default function CharactersScreen() {
  const { characters, isLoading, fetchCharacters } = useCharacterStore();

  useEffect(() => {
    fetchCharacters();
  }, []);

  const renderCharacter = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/character/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>{item.level}</Text>
        </View>
        <View style={styles.nameBlock}>
          <Text style={styles.charName}>{item.name}</Text>
          <Text style={styles.charInfo}>
            {item.race} {item.className}
            {item.subclass ? ` (${item.subclass})` : ""}
          </Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>HP</Text>
          <Text style={styles.statValue}>
            {formatHP(item.currentHP, item.maxHP, item.tempHP)}
          </Text>
        </View>
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>AC</Text>
          <Text style={styles.statValue}>{item.armorClass}</Text>
        </View>
        <View style={styles.statBlock}>
          <Text style={styles.statLabel}>Speed</Text>
          <Text style={styles.statValue}>{item.speed} ft</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={commonStyles.screen}>
      <FlatList
        data={characters}
        keyExtractor={(item) => item.id}
        renderItem={renderCharacter}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={fetchCharacters}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No characters yet</Text>
              <Text style={styles.emptyHint}>
                Create your first character to join a game
              </Text>
            </View>
          ) : null
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/character/create" as any)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.md, gap: spacing.md },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: spacing.sm },
  levelBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.md,
  },
  levelText: { color: colors.textInverse, fontSize: fontSize.lg, fontWeight: "bold" },
  nameBlock: { flex: 1 },
  charName: { fontSize: fontSize.xl, fontWeight: "bold", color: colors.text },
  charInfo: { fontSize: fontSize.md, color: colors.textSecondary },
  statsRow: { flexDirection: "row", justifyContent: "space-around" },
  statBlock: { alignItems: "center" },
  statLabel: { fontSize: fontSize.xs, color: colors.textMuted, textTransform: "uppercase" },
  statValue: { fontSize: fontSize.lg, color: colors.text, fontWeight: "600" },
  empty: { alignItems: "center", marginTop: 100 },
  emptyText: { color: colors.textSecondary, fontSize: fontSize.xl, fontWeight: "bold" },
  emptyHint: { color: colors.textMuted, fontSize: fontSize.md, marginTop: spacing.sm },
  fab: {
    position: "absolute",
    bottom: spacing.lg,
    right: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.5,
    shadowRadius: 5,
  },
  fabText: { fontSize: 28, color: colors.textInverse, fontWeight: "bold", lineHeight: 30 },
});
