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
import { copyInviteUrl, getInviteUrl } from "@/lib/invite";

export default function QuinielaDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, users } = useAuth();
  const { getQuiniela, matches, teams, predictions, rounds, getLeaderboard } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 20, Platform.OS === "web" ? 34 : 20);

  const quiniela = getQuiniela(id ?? "");

  const selectedRound = useMemo(
    () => rounds.find((round) => round.id === quiniela?.roundId),
    [rounds, quiniela?.roundId],
  );

  const roundMatches = useMemo(
    () =>
      selectedRound ? matches.filter((match) => match.roundId === selectedRound.id) : [],
    [matches, selectedRound],
  );

  const leaderboard = useMemo(() => {
    if (!quiniela) return [];
    return getLeaderboard(quiniela.id)
      .filter((e) => quiniela.participants.some((p) => p.userId === e.userId && p.status === "confirmado"))
      .map((e) => ({ userId: e.userId, username: e.username, points: e.totalPoints, predCount: e.totalPredictions, rank: e.rank, streak: e.currentStreak }));
  }, [quiniela, getLeaderboard]);

  if (!quiniela) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Quiniela no encontrada</Text>
      </View>
    );
  }

  const handleShare = async () => {
    const url = getInviteUrl(quiniela.code);
    const message = `Únete a la quiniela "${quiniela.name}" (fácil: gana / empate / pierde).\nEnlace: ${url}\nCódigo: ${quiniela.code}`;
    const copied = await copyInviteUrl(quiniela.code);
    if (copied && Platform.OS === "web") {
      Alert.alert("Enlace copiado", "Comparte el link para que entren y hagan sus predicciones.");
      return;
    }
    await Share.share({ message, url });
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
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>
              Link / código · Quiniela fácil (1 pt)
            </Text>
            <Text style={[styles.codeValue, { color: colors.primary }]} numberOfLines={1}>
              {getInviteUrl(quiniela.code)}
            </Text>
            <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>Código: {quiniela.code}</Text>
          </View>
          <TouchableOpacity onPress={handleShare}>
            <Feather name="copy" size={14} color={colors.primary} />
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Tabla de posiciones</Text>
        {leaderboard.length > 0 && (
          <View style={[styles.winnerBanner, { backgroundColor: colors.success + "18", borderColor: colors.success + "44" }]}>
            <Feather name="award" size={20} color={colors.success} />
            <Text style={[styles.winnerText, { color: colors.text }]}>Líder de la quiniela: {leaderboard.filter((entry) => entry.points === leaderboard[0].points).map((entry) => entry.username).join(", ")}</Text>
          </View>
        )}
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
          {selectedRound?.name ?? "Jornada no disponible"}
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
            const participantPredictions = predictions.filter((p) => p.matchId === match.id && p.quinielaId === quiniela.id);
            const isRevealed = match.status !== "pending";
            const actualWinner = match.status === "finished" && match.homeScore !== undefined && match.awayScore !== undefined
              ? (match.homeScore > match.awayScore ? "home" : match.awayScore > match.homeScore ? "away" : "draw")
              : undefined;
            const choiceLabel = (winner?: "home" | "away" | "draw") => winner === "home" ? home.name : winner === "away" ? away.name : winner === "draw" ? "Empate" : "Sin elección";
            return (
              <View key={match.id} style={styles.matchBlock}>
                <MatchCard match={match} homeTeam={home} awayTeam={away} prediction={pred} onPress={() => router.push({ pathname: "/match/[id]", params: { id: match.id, quinielaId: quiniela.id } })} />
                <View style={[styles.picksCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.picksHeader}><Text style={[styles.picksTitle, { color: colors.text }]}>Elecciones del grupo</Text><Text style={{ color: colors.mutedForeground }}>{participantPredictions.length}/{quiniela.participants.filter((p) => p.status === "confirmado").length}</Text></View>
                  {!isRevealed ? <Text style={[styles.pickMuted, { color: colors.mutedForeground }]}>Las elecciones se mostrarán cuando inicie el partido.</Text> : participantPredictions.map((choice) => {
                    const username = users.find((candidate) => candidate.id === choice.userId)?.username ?? "Participante";
                    const correct = actualWinner !== undefined && choice.winner === actualWinner;
                    return <View key={choice.id} style={[styles.pickRow, { borderTopColor: colors.border }]}><Text style={[styles.pickUser, { color: colors.text }]}>{username}</Text><Text style={[styles.pickChoice, { color: correct ? colors.success : colors.mutedForeground }]}>{choiceLabel(choice.winner)}</Text>{actualWinner && <Feather name={correct ? "check-circle" : "x-circle"} size={16} color={correct ? colors.success : colors.destructive} />}</View>;
                  })}
                  {actualWinner && <Text style={[styles.actualResult, { color: colors.primary }]}>Ganó: {choiceLabel(actualWinner)} · Acertaron: {participantPredictions.filter((choice) => choice.winner === actualWinner).map((choice) => users.find((candidate) => candidate.id === choice.userId)?.username ?? "Participante").join(", ") || "nadie"}</Text>}
                </View>
              </View>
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
  codeValue: { fontSize: 13, fontFamily: "Inter_600SemiBold", flex: 1 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 10 },
  winnerBanner: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 10 },
  winnerText: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  matchBlock: { marginBottom: 12 },
  picksCard: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  picksHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  picksTitle: { fontSize: 13, fontFamily: "Inter_700Bold" },
  pickMuted: { fontSize: 12 },
  pickRow: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, paddingTop: 8 },
  pickUser: { flex: 1, fontSize: 12, fontFamily: "Inter_600SemiBold" },
  pickChoice: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  actualResult: { fontSize: 12, fontFamily: "Inter_700Bold", lineHeight: 18 },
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
