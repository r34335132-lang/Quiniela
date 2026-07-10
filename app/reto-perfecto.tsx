import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RETO_PERFECTO_DISCLAIMER } from "@/constants/legal";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function RetoPerfectoScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { retoPerfecto, rounds, getActiveRound } = useApp();
  const activeRound = getActiveRound();
  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Reto Perfecto</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.hero, { backgroundColor: "#FFD70018", borderColor: "#FFD70044" }]}>
          <Text style={{ fontSize: 40 }}>🏆</Text>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Reto Perfecto</Text>
          <Text style={[styles.heroSub, { color: colors.mutedForeground }]}>
            Si aciertas todos los resultados de la jornada, ganas el Reto Perfecto.
          </Text>
        </View>

        <View style={[styles.disclaimer, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Feather name="info" size={14} color={colors.mutedForeground} />
          <Text style={[styles.disclaimerText, { color: colors.mutedForeground }]}>{RETO_PERFECTO_DISCLAIMER}</Text>
        </View>

        {activeRound && (
          <View style={[styles.roundCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.roundTitle, { color: colors.text }]}>{activeRound.name}</Text>
            {retoPerfecto.filter((r) => r.roundId === activeRound.id).map((r) => (
              <View key={r.id} style={styles.retoInfo}>
                {r.isAccumulated && (
                  <Text style={[styles.accumulated, { color: colors.warning }]}>⭐ Reconocimiento de la jornada</Text>
                )}
                {r.prizeDescription && (
                  <Text style={[styles.prizeDesc, { color: colors.mutedForeground }]}>{r.prizeDescription}</Text>
                )}
                {r.winnerUserId && (
                  <Text style={[styles.winner, { color: colors.success }]}>Ganador registrado ✓</Text>
                )}
              </View>
            ))}
            {retoPerfecto.filter((r) => r.roundId === activeRound.id).length === 0 && (
              <Text style={[styles.noReto, { color: colors.mutedForeground }]}>Sin Reto Perfecto configurado para esta jornada</Text>
            )}
          </View>
        )}

        <Text style={[styles.historyTitle, { color: colors.mutedForeground }]}>Historial</Text>
        {retoPerfecto.map((r) => {
          const round = rounds.find((rd) => rd.id === r.roundId);
          return (
            <View key={r.id} style={[styles.historyRow, { borderColor: colors.border }]}>
              <Text style={[styles.historyRound, { color: colors.text }]}>{round?.name ?? r.roundId}</Text>
              <Text style={[styles.historyStatus, { color: r.winnerUserId ? colors.success : r.isAccumulated ? colors.warning : colors.mutedForeground }]}>
                {r.winnerUserId ? "Ganado" : r.isAccumulated ? "Acumulado" : "Pendiente"}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  scroll: { padding: 16, gap: 14 },
  hero: { borderRadius: 16, borderWidth: 1, padding: 24, alignItems: "center", gap: 8 },
  heroTitle: { fontSize: 22, fontFamily: "Inter_700Bold" },
  heroSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  disclaimer: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, alignItems: "flex-start" },
  disclaimerText: { flex: 1, fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 16 },
  roundCard: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 8 },
  roundTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  retoInfo: { gap: 4 },
  accumulated: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  prizeDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  winner: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  noReto: { fontSize: 12, fontFamily: "Inter_400Regular" },
  historyTitle: { fontSize: 12, fontFamily: "Inter_700Bold", letterSpacing: 0.5, marginTop: 8 },
  historyRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1 },
  historyRound: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  historyStatus: { fontSize: 12, fontFamily: "Inter_500Medium" },
});
