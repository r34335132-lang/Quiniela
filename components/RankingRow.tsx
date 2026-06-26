import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import type { LeaderboardEntry } from "@/constants/types";

interface RankingRowProps {
  entry: LeaderboardEntry;
  isCurrentUser?: boolean;
}

const MEDALS = ["#FFD700", "#C0C0C0", "#CD7F32"];

export function RankingRow({ entry, isCurrentUser }: RankingRowProps) {
  const colors = useColors();
  const isTop3 = entry.rank <= 3;
  const medalColor = MEDALS[entry.rank - 1];
  const accuracy =
    entry.totalPredictions > 0
      ? Math.round((entry.correctPredictions / entry.totalPredictions) * 100)
      : 0;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isCurrentUser ? colors.primary + "18" : colors.card,
          borderRadius: colors.radius,
          borderColor: isCurrentUser ? colors.primary + "55" : colors.border,
        },
      ]}
    >
      <View style={styles.rankBadge}>
        {isTop3 ? (
          <Text style={[styles.medal, { color: medalColor }]}>#{entry.rank}</Text>
        ) : (
          <Text style={[styles.rankNum, { color: colors.mutedForeground }]}>{entry.rank}</Text>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={[styles.username, { color: colors.text }]} numberOfLines={1}>
            {entry.username}
          </Text>
          {isCurrentUser && (
            <View style={[styles.youBadge, { backgroundColor: colors.primary + "33" }]}>
              <Text style={[styles.youText, { color: colors.primary }]}>Tú</Text>
            </View>
          )}
        </View>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          {entry.totalPredictions} pronósticos · {accuracy}% aciertos
        </Text>
      </View>

      <View style={styles.points}>
        <Text style={[styles.pointsValue, { color: isCurrentUser ? colors.primary : colors.text }]}>
          {entry.totalPoints}
        </Text>
        <Text style={[styles.pointsLabel, { color: colors.mutedForeground }]}>pts</Text>
        {entry.change > 0 && (
          <Feather name="trending-up" size={12} color={colors.success} />
        )}
        {entry.change < 0 && (
          <Feather name="trending-down" size={12} color={colors.destructive} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    gap: 12,
  },
  rankBadge: { width: 36, alignItems: "center" },
  medal: { fontSize: 16, fontFamily: "Inter_700Bold" },
  rankNum: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  info: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  username: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  youBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  youText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  sub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  points: { alignItems: "center", gap: 2 },
  pointsValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  pointsLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
});
