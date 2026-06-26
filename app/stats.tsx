import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getStreakLabel } from "@/constants/streaks";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function StatsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { users } = useAuth();
  const { predictions, getLeaderboard } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);

  const stats = useMemo(() => {
    const lb = getLeaderboard();
    const calculated = predictions.filter((p) => p.isCalculated);

    const mostExact = [...users].sort((a, b) => (b.exactScores ?? 0) - (a.exactScores ?? 0))[0];
    const bestStreak = [...users].sort((a, b) => b.bestStreak - a.bestStreak)[0];
    const bestAccuracy = [...users]
      .map((u) => {
        const preds = calculated.filter((p) => p.userId === u.id);
        const acc = preds.length ? (preds.filter((p) => p.isResultCorrect).length / preds.length) * 100 : 0;
        return { ...u, acc };
      })
      .sort((a, b) => b.acc - a.acc)[0];
    const champion = lb[0];

    return { mostExact, bestStreak, bestAccuracy, champion };
  }, [users, predictions, getLeaderboard]);

  const cards = [
    { icon: "target", label: "Más marcadores exactos", value: stats.mostExact?.username ?? "—", sub: `${stats.mostExact?.exactScores ?? 0} exactos`, color: "#FFD700" },
    { icon: "zap", label: "Mejor racha", value: stats.bestStreak?.username ?? "—", sub: getStreakLabel(stats.bestStreak?.bestStreak ?? 0), color: colors.warning },
    { icon: "percent", label: "Mayor % aciertos", value: stats.bestAccuracy?.username ?? "—", sub: `${Math.round(stats.bestAccuracy?.acc ?? 0)}%`, color: colors.success },
    { icon: "award", label: "Campeón actual", value: stats.champion?.username ?? "—", sub: `${stats.champion?.totalPoints ?? 0} pts`, color: colors.primary },
    { icon: "trending-up", label: "Más puntos históricos", value: stats.champion?.username ?? "—", sub: "Ranking general", color: colors.secondary },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Estadísticas</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        {cards.map((c) => (
          <View key={c.label} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.iconWrap, { backgroundColor: c.color + "22" }]}>
              <Feather name={c.icon as any} size={20} color={c.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>{c.label}</Text>
              <Text style={[styles.cardValue, { color: colors.text }]}>{c.value}</Text>
              <Text style={[styles.cardSub, { color: c.color }]}>{c.sub}</Text>
            </View>
          </View>
        ))}
        <Text style={[styles.phaseTitle, { color: colors.mutedForeground }]}>Histórico por fase</Text>
        {(["apertura", "clausura", "temporada", "general"] as const).map((phase) => (
          <View key={phase} style={[styles.phaseRow, { borderColor: colors.border }]}>
            <Text style={[styles.phaseName, { color: colors.text }]}>{phase.charAt(0).toUpperCase() + phase.slice(1)}</Text>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  scroll: { padding: 16, gap: 10 },
  card: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 14, borderWidth: 1, padding: 16 },
  iconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  cardValue: { fontSize: 16, fontFamily: "Inter_700Bold", marginTop: 2 },
  cardSub: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  phaseTitle: { fontSize: 12, fontFamily: "Inter_700Bold", marginTop: 16, marginBottom: 8, letterSpacing: 0.5 },
  phaseRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1 },
  phaseName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
