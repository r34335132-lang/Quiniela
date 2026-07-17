import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TeamIcon } from "@/components/TeamIcon";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import type { Match } from "@/constants/types";

const STATUS_CONFIG = {
  pending: { label: "Pendiente", color: "#8899BB" },
  live: { label: "En vivo", color: "#FF4560" },
  finished: { label: "Finalizado", color: "#00E676" },
  cancelled: { label: "Cancelado", color: "#8899BB" },
};

export default function AdminScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { rounds, matches, teams, getActiveRound, setGolDeOro } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 20, Platform.OS === "web" ? 34 : 20);

  const activeRound = getActiveRound();

  const roundMatches = useMemo(
    () => (activeRound ? matches.filter((m) => m.roundId === activeRound.id) : []),
    [matches, activeRound],
  );

  const allRoundsMatches = useMemo(
    () => rounds.map((r) => ({ round: r, matches: matches.filter((m) => m.roundId === r.id) })),
    [rounds, matches],
  );

  function getTeam(id: string) {
    return teams.find((t) => t.id === id);
  }

  const pendingCount = roundMatches.filter((m) => m.status === "pending").length;
  const liveCount = roundMatches.filter((m) => m.status === "live").length;
  const finishedCount = roundMatches.filter((m) => m.status === "finished").length;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerBar,
          { paddingTop: topPad + 8, backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Panel de Administrador</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.adminNav}>
          <TouchableOpacity
            style={[styles.adminNavBtn, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "44" }]}
            onPress={() => router.push("/admin/competitions" as any)}
          >
            <Feather name="calendar" size={18} color={colors.primary} />
            <Text style={[styles.adminNavText, { color: colors.primary }]}>Ligas, jornadas y partidos</Text>
            <Feather name="chevron-right" size={16} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.adminNavBtn, { backgroundColor: colors.success + "18", borderColor: colors.success + "44" }]}
            onPress={() => router.push("/admin/teams" as any)}
          >
            <Feather name="shield" size={18} color={colors.success} />
            <Text style={[styles.adminNavText, { color: colors.success }]}>Equipos y logos</Text>
            <Feather name="chevron-right" size={16} color={colors.success} />
          </TouchableOpacity>
          <View style={[styles.modeHint, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="info" size={16} color={colors.primary} />
            <Text style={[styles.modeHintText, { color: colors.mutedForeground }]}>
              Las quinielas son modo fácil: gana / empate / pierde (1 punto por acierto). Al cargar el marcador final se suman los puntos del ranking.
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.adminNavBtn, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}
            onPress={() => router.push("/admin/quinielas")}
          >
            <Feather name="award" size={18} color={colors.primary} />
            <Text style={[styles.adminNavText, { color: colors.primary }]}>Gestionar quinielas</Text>
            <Feather name="chevron-right" size={16} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.adminNavBtn, { backgroundColor: colors.secondary + "18", borderColor: colors.secondary + "44" }]}
            onPress={() => router.push("/admin/prizes")}
          >
            <Feather name="gift" size={18} color={colors.secondary} />
            <Text style={[styles.adminNavText, { color: colors.secondary }]}>Reconocimientos y Reto Perfecto</Text>
            <Feather name="chevron-right" size={16} color={colors.secondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          {[
            { label: "Pendientes", value: pendingCount, color: colors.warning },
            { label: "En vivo", value: liveCount, color: colors.live },
            { label: "Finalizados", value: finishedCount, color: colors.success },
          ].map((s) => (
            <View
              key={s.label}
              style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {allRoundsMatches.map(({ round, matches: rMatches }) => (
          <View key={round.id}>
            <View style={styles.roundHeader}>
              <Text style={[styles.roundTitle, { color: colors.text }]}>{round.name}</Text>
              <View
                style={[
                  styles.roundStatus,
                  {
                    backgroundColor: round.isActive
                      ? colors.success + "22"
                      : colors.muted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.roundStatusText,
                    { color: round.isActive ? colors.success : colors.mutedForeground },
                  ]}
                >
                  {round.isClosed ? "Cerrada" : round.isActive ? "Activa" : "Inactiva"}
                </Text>
              </View>
            </View>

            {rMatches.map((match) => {
              const home = getTeam(match.homeTeamId);
              const away = getTeam(match.awayTeamId);
              if (!home || !away) return null;
              const sc = STATUS_CONFIG[match.status];
              return (
                <View
                  key={match.id}
                  style={[styles.matchRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={styles.matchTeams}>
                    <View style={styles.teamMini}>
                      <TeamIcon team={home} size={28} />
                      <Text style={[styles.teamMiniName, { color: colors.text }]} numberOfLines={1}>
                        {home.shortName}
                      </Text>
                    </View>
                    <View style={styles.matchScore}>
                      {match.status === "finished" ? (
                        <Text style={[styles.scoreText, { color: colors.text }]}>
                          {match.homeScore} - {match.awayScore}
                        </Text>
                      ) : (
                        <Text style={[styles.scoreText, { color: colors.mutedForeground }]}>vs</Text>
                      )}
                      <Text style={[styles.matchDate, { color: colors.mutedForeground }]}>
                        {match.date} {match.time}
                      </Text>
                    </View>
                    <View style={[styles.teamMini, styles.teamMiniRight]}>
                      <TeamIcon team={away} size={28} />
                      <Text style={[styles.teamMiniName, { color: colors.text }]} numberOfLines={1}>
                        {away.shortName}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.matchActions}>
                    <View style={[styles.statusPill, { backgroundColor: sc.color + "22" }]}>
                      <Text style={[styles.statusPillText, { color: sc.color }]}>{sc.label}</Text>
                    </View>
                    {match.isGolDeOro && (
                      <View style={[styles.golDeOroBadge, { backgroundColor: "#FFD70022" }]}>
                        <Text style={{ fontSize: 10, color: "#FFD700", fontFamily: "Inter_700Bold" }}>⭐ Gol de Oro</Text>
                      </View>
                    )}
                    <TouchableOpacity
                      style={[styles.editBtn, { backgroundColor: "#FFD70022", borderColor: "#FFD70044" }]}
                      onPress={() => setGolDeOro(round.id, match.id)}
                    >
                      <Feather name="star" size={14} color="#FFD700" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.editBtn, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}
                      onPress={() =>
                        router.push({
                          pathname: "/admin/match-result",
                          params: { matchId: match.id },
                        })
                      }
                    >
                      <Feather name="edit-2" size={14} color={colors.primary} />
                      <Text style={[styles.editBtnText, { color: colors.primary }]}>Editar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 14,
  },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  scroll: { padding: 16 },
  adminNav: { gap: 8, marginBottom: 16 },
  adminNavBtn: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderRadius: 12, borderWidth: 1, padding: 14,
  },
  adminNavText: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  modeHint: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  modeHintText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  golDeOroBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statBox: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 14, alignItems: "center", gap: 4 },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  roundHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    marginTop: 8,
  },
  roundTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  roundStatus: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  roundStatusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  matchRow: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  matchTeams: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  teamMini: { flex: 1, alignItems: "center", gap: 4 },
  teamMiniRight: { alignItems: "center" },
  teamMiniName: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  matchScore: { width: 80, alignItems: "center", gap: 2 },
  scoreText: { fontSize: 18, fontFamily: "Inter_700Bold" },
  matchDate: { fontSize: 10, fontFamily: "Inter_400Regular" },
  matchActions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusPillText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  editBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
