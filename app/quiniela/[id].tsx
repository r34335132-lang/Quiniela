import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MatchCard } from "@/components/MatchCard";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function QuinielaDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, users } = useAuth();
  const { getQuiniela, matches, teams, predictions, rounds } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 20, Platform.OS === "web" ? 34 : 20);

  const quiniela = getQuiniela(id ?? "");

  const activeRound = useMemo(
    () => rounds.find((r) => r.isActive),
    [rounds],
  );

  const roundMatches = useMemo(
    () =>
      activeRound ? matches.filter((m) => m.roundId === activeRound.id) : [],
    [matches, activeRound],
  );

  const leaderboard = useMemo(() => {
    if (!quiniela) return [];
    return quiniela.participants
      .map((uid) => {
        const u = users.find((usr) => usr.id === uid);
        const preds = predictions.filter(
          (p) => p.userId === uid && p.quinielaId === quiniela.id,
        );
        const pts = preds.reduce((acc, p) => acc + (p.pointsEarned ?? 0), 0);
        return { userId: uid, username: u?.username ?? "Jugador", points: pts, predCount: preds.length };
      })
      .sort((a, b) => b.points - a.points)
      .map((e, i) => ({ ...e, rank: i + 1 }));
  }, [quiniela, users, predictions]);

  if (!quiniela) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Quiniela no encontrada</Text>
      </View>
    );
  }

  const handleShare = () => {
    Share.share({ message: `Únete a mi quiniela "${quiniela.name}". Código: ${quiniela.code}` });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 8,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
            {quiniela.name}
          </Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            {quiniela.participants.length} participantes
          </Text>
        </View>
        <TouchableOpacity
          onPress={handleShare}
          style={[styles.shareBtn, { backgroundColor: colors.muted }]}
        >
          <Feather name="share-2" size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.codeBanner,
            { backgroundColor: colors.primary + "18", borderColor: colors.primary + "44" },
          ]}
        >
          <Feather name="link" size={16} color={colors.primary} />
          <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>Código de invitación:</Text>
          <Text style={[styles.codeValue, { color: colors.primary }]}>{quiniela.code}</Text>
          <TouchableOpacity onPress={handleShare}>
            <Feather name="copy" size={14} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Tabla de posiciones</Text>
        {leaderboard.map((entry) => (
          <View
            key={entry.userId}
            style={[
              styles.lbRow,
              {
                backgroundColor: entry.userId === user?.id ? colors.primary + "18" : colors.card,
                borderColor: entry.userId === user?.id ? colors.primary + "44" : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.lbRank,
                {
                  color:
                    entry.rank === 1
                      ? "#FFD700"
                      : entry.rank === 2
                        ? "#C0C0C0"
                        : entry.rank === 3
                          ? "#CD7F32"
                          : colors.mutedForeground,
                },
              ]}
            >
              #{entry.rank}
            </Text>
            <Text style={[styles.lbName, { color: colors.text }]} numberOfLines={1}>
              {entry.username}
              {entry.userId === user?.id ? "  (Tú)" : ""}
            </Text>
            <Text style={[styles.lbPred, { color: colors.mutedForeground }]}>
              {entry.predCount} pron.
            </Text>
            <Text style={[styles.lbPts, { color: entry.userId === user?.id ? colors.primary : colors.text }]}>
              {entry.points} pts
            </Text>
          </View>
        ))}

        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 16 }]}>
          {activeRound?.name ?? "Partidos"}
        </Text>
        {roundMatches.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="calendar" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No hay partidos en esta jornada
            </Text>
          </View>
        ) : (
          roundMatches.map((match) => {
            const home = teams.find((t) => t.id === match.homeTeamId);
            const away = teams.find((t) => t.id === match.awayTeamId);
            if (!home || !away) return null;
            const pred = predictions.find(
              (p) =>
                p.matchId === match.id &&
                p.quinielaId === quiniela.id &&
                p.userId === user?.id,
            );
            return (
              <MatchCard
                key={match.id}
                match={match}
                homeTeam={home}
                awayTeam={away}
                prediction={pred}
                onPress={() =>
                  router.push({
                    pathname: "/match/[id]",
                    params: { id: match.id, quinielaId: quiniela.id },
                  })
                }
              />
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  shareBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  scroll: { padding: 16 },
  codeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 20,
  },
  codeLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  codeValue: { fontSize: 18, fontFamily: "Inter_700Bold", letterSpacing: 2, flex: 1 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 10 },
  lbRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  lbRank: { fontSize: 15, fontFamily: "Inter_700Bold", width: 36, textAlign: "center" },
  lbName: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  lbPred: { fontSize: 11, fontFamily: "Inter_400Regular" },
  lbPts: { fontSize: 17, fontFamily: "Inter_700Bold", minWidth: 50, textAlign: "right" },
  emptyBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 32,
    alignItems: "center",
    gap: 10,
  },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
