import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TeamIcon } from "@/components/TeamIcon";
import { SCORING } from "@/constants/scoring";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function ChampionPredictionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { quinielaId } = useLocalSearchParams<{ quinielaId: string }>();
  const { user } = useAuth();
  const { teams, players, tournaments, saveTournamentPrediction, getTournamentPrediction } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const tournament = tournaments.find((t) => t.isActive);
  const existing = tournament && quinielaId ? getTournamentPrediction(quinielaId, tournament.id) : undefined;
  const isLocked = !!tournament?.startedAt || existing?.isLocked;

  const [championTeamId, setChampionTeamId] = useState(existing?.championTeamId);
  const [leaderTeamId, setLeaderTeamId] = useState(existing?.generalLeaderTeamId);
  const [scorerPlayerId, setScorerPlayerId] = useState(existing?.topScorerPlayerId);

  const handleSave = async () => {
    if (!user || !quinielaId || !tournament) return;
    if (isLocked) {
      Alert.alert("Bloqueado", "Las predicciones de campeón se bloquean al iniciar el torneo.");
      return;
    }
    await saveTournamentPrediction({
      userId: user.id,
      quinielaId,
      tournamentId: tournament.id,
      championTeamId,
      generalLeaderTeamId: leaderTeamId,
      topScorerPlayerId: scorerPlayerId,
      isLocked: false,
    });
    Alert.alert("Guardado", "Tus predicciones de campeón fueron registradas.");
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Predicción de campeón</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.info, { color: colors.mutedForeground }]}>
          Antes de iniciar el torneo, elige campeón, líder general y campeón de goleo. Cada acierto otorga {SCORING.championPredictionPoints} puntos.
        </Text>

        <Text style={[styles.section, { color: colors.text }]}>Campeón del torneo</Text>
        <View style={styles.grid}>
          {teams.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.teamChip, { borderColor: championTeamId === t.id ? t.primaryColor : colors.border, backgroundColor: championTeamId === t.id ? t.primaryColor + "22" : colors.card }]}
              onPress={() => !isLocked && setChampionTeamId(t.id)}
              disabled={isLocked}
            >
              <TeamIcon team={t} size={32} />
              <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>{t.shortName}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.section, { color: colors.text }]}>Líder general</Text>
        <View style={styles.grid}>
          {teams.map((t) => (
            <TouchableOpacity
              key={`l-${t.id}`}
              style={[styles.teamChip, { borderColor: leaderTeamId === t.id ? t.primaryColor : colors.border, backgroundColor: leaderTeamId === t.id ? t.primaryColor + "22" : colors.card }]}
              onPress={() => !isLocked && setLeaderTeamId(t.id)}
              disabled={isLocked}
            >
              <TeamIcon team={t} size={32} />
              <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>{t.shortName}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.section, { color: colors.text }]}>Campeón de goleo</Text>
        {players.slice(0, 12).map((p) => {
          const team = teams.find((t) => t.id === p.teamId);
          return (
            <TouchableOpacity
              key={p.id}
              style={[styles.playerRow, { borderColor: scorerPlayerId === p.id ? colors.primary : colors.border, backgroundColor: scorerPlayerId === p.id ? colors.primary + "14" : colors.card }]}
              onPress={() => !isLocked && setScorerPlayerId(p.id)}
              disabled={isLocked}
            >
              <Text style={[styles.playerName, { color: colors.text }]}>{p.name}</Text>
              <Text style={[styles.playerTeam, { color: colors.mutedForeground }]}>{team?.shortName}</Text>
            </TouchableOpacity>
          );
        })}

        {!isLocked && (
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSave}>
            <Text style={[styles.saveText, { color: colors.primaryForeground }]}>Guardar predicciones</Text>
          </TouchableOpacity>
        )}
        {isLocked && (
          <Text style={[styles.locked, { color: colors.warning }]}>🔒 Predicciones bloqueadas — el torneo ya inició</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  scroll: { padding: 16, gap: 10 },
  info: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18, marginBottom: 8 },
  section: { fontSize: 14, fontFamily: "Inter_700Bold", marginTop: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  teamChip: { width: "22%", alignItems: "center", padding: 8, borderRadius: 10, borderWidth: 1, gap: 4 },
  teamName: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  playerRow: { flexDirection: "row", justifyContent: "space-between", padding: 12, borderRadius: 10, borderWidth: 1, marginBottom: 6 },
  playerName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  playerTeam: { fontSize: 12, fontFamily: "Inter_400Regular" },
  saveBtn: { paddingVertical: 16, borderRadius: 12, alignItems: "center", marginTop: 16 },
  saveText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  locked: { textAlign: "center", fontSize: 13, fontFamily: "Inter_600SemiBold", marginTop: 16 },
});
