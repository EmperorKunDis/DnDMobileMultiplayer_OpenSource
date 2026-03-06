import { useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { router } from "expo-router";
import { useCampaignStore } from "../../src/stores/campaign.store";
import { useAuthStore } from "../../src/stores/auth.store";
import { colors, spacing, fontSize, borderRadius, commonStyles } from "../../src/utils/theme";
import { truncate } from "../../src/utils/helpers";

export default function CampaignsScreen() {
  const { campaigns, isLoading, fetchCampaigns } = useCampaignStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const renderCampaign = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/campaign/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{item.name}</Text>
        {item.gameMasterId === user?.id && (
          <View style={styles.gmBadge}>
            <Text style={styles.gmBadgeText}>GM</Text>
          </View>
        )}
      </View>
      {item.description && (
        <Text style={styles.cardDesc}>{truncate(item.description, 100)}</Text>
      )}
      <View style={styles.cardFooter}>
        <Text style={styles.cardMeta}>
          {item._count?.sessions || 0} sessions
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={commonStyles.screen}>
      <FlatList
        data={campaigns}
        keyExtractor={(item) => item.id}
        renderItem={renderCampaign}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={fetchCampaigns}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No campaigns yet</Text>
              <Text style={styles.emptyHint}>
                Create your first campaign to get started
              </Text>
            </View>
          ) : null
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => router.push("/campaign/create" as any)}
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
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  cardTitle: { fontSize: fontSize.xl, fontWeight: "bold", color: colors.text, flex: 1 },
  gmBadge: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  gmBadgeText: { color: colors.textInverse, fontSize: fontSize.xs, fontWeight: "bold" },
  cardDesc: { color: colors.textSecondary, fontSize: fontSize.md, marginBottom: spacing.sm },
  cardFooter: { flexDirection: "row", justifyContent: "space-between" },
  cardMeta: { color: colors.textMuted, fontSize: fontSize.sm },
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
