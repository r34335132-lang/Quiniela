import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo, useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import type { LeaderboardEntry } from "@/constants/types";

const MEDAL_COLORS = ["#FFD700", "#C0C0C0", "#CD7F32"];
const MEDAL_ICONS = ["🥇", "🥈", "🥉"];
const PODIUM_HEIGHTS = [110, 80, 65];

function PodiumBlock({ entry, rank, isMe }: { entry: LeaderboardEntry; rank: number; isMe: boolean }) {
  const colors = useColors();
  const color = MEDAL_COLORS[rank - 1];
  const height = PODIUM_HEIGHTS[rank - 1];

  return (
    <View style={[pb.wrap, rank === 1 && pb.center]}>
      <Text style={pb.medal}>{MEDAL_ICONS[rank - 1]}</Text>
      <View style={[pb.avatarRing, { borderColor: color, backgroundColor: color + "22" }]}>
        <Text style={[pb.avatarText, { color }]}>
          {entry.username.slice(0, 2).toUpperCase()}
        </Text>
        {isMe && (
          <View style={[pb.meBadge, { backgroundColor: colors.primary }]}>
            <Text style={pb.meBadgeText}>Tú</Text>
          </View>
        )}
      </View>
      <Text style={[pb.name, { color: colors.text }]} numberOfLines={1}>{entry.username}</Text>
      <Text style={[pb.pts, { color }]}>{entry.totalPoints}</Text>
      <Text style={[pb.ptslabel, { color: colors.mutedForeground }]}>pts</Text>
      <LinearGradient
        colors={[color + "55", color + "22"]}
        style={[pb.block, { height, borderTopColor: color }]}
      >
        <Text style={[pb.rankNum, { color }]}>#{rank}</Text>
      </LinearGradient>
    </View>
  );
}

const pb = StyleSheet.create({
  wrap: { alignItems: "center", flex: 1, gap: 4 },
  center: { marginBottom: 12 },
  medal: { fontSize: 22 },
  avatarRing: {
    width: 52, height: 52, borderRadius: 26, borderWidth: 2,
    alignItems: "center", justifyContent: "center", position: "relative",
  },
  avatarText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  meBadge: {
    position: "absolute", bottom: -6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8,
  },
  meBadgeText: { fontSize: 9, fontFamily: "Inter_700Bold", color: "#000" },
  name: { fontSize: 11, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  pts: { fontSize: 18, fontFamily: "Inter_700Bold" },
  ptslabel: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: -4 },
  block: {
    width: "100%", borderTopWidth: 2, borderRadius: 4,
    alignItems: "center", justifyContent: "flex-end", paddingBottom: 8,
  },
  rankNum: { fontSize: 16, fontFamily: "Inter_700Bold" },
});

function LeaderRow({ entry, isMe, rank }: { entry: LeaderboardEntry; isMe: boolean; rank: number }) {
  const colors = useColors();
  const isTop3 = rank <= 3;
  const color = isTop3 ? MEDAL_COLORS[rank - 1] : colors.mutedForeground;
  const accuracy = entry.totalPredictions > 0
    ? Math.round((entry.correctPredictions / entry.totalPredictions) * 100)
    : 0;

  return (
    <View style={[lr.row, {
      backgroundColor: isMe ? colors.primary + "14" : colors.card,
      borderColor: isMe ? colors.primary + "55" : colors.border,
    }]}>
      {/* Rank */}
      <View style={lr.rankWrap}>
        {isTop3 ? (
          <Text style={lr.medal}>{MEDAL_ICONS[rank - 1]}</Text>
        ) : (
          <Text style={[lr.rankNum, { color: colors.mutedForeground }]}>{rank}</Text>
        )}
      </View>

      {/* Avatar */}
      <View style={[lr.avatar, { backgroundColor: color + "22", borderColor: color + "55" }]}>
        <Text style={[lr.avatarText, { color }]}>
          {entry.username.slice(0, 2).toUpperCase()}
        </Text>
      </View>

      {/* Info */}
      <View style={lr.info}>
        <View style={lr.nameRow}>
          <Text style={[lr.name, { color: colors.text }]} numberOfLines={1}>{entry.username}</Text>
          {isMe && (
            <View style={[lr.youPill, { backgroundColor: colors.primary + "33" }]}>
              <Text style={[lr.youText, { color: colors.primary }]}>Tú</Text>
            </View>
          )}
        </View>
        <View style={lr.statsRow}>
          <Text style={[lr.stat, { color: colors.mutedForeground }]}>
            {entry.correctPredictions} aciertos
          </Text>
          <Text style={[lr.statDot, { color: colors.border }]}>·</Text>
          <Text style={[lr.stat, { color: colors.mutedForeground }]}>
            {entry.exactScores ?? 0} exactos
          </Text>
          {(entry.currentStreak ?? 0) > 0 && (
            <>
              <Text style={[lr.statDot, { color: colors.border }]}>·</Text>
              <Text style={[lr.stat, { color: colors.warning }]}>🔥 {entry.currentStreak}</Text>
            </>
          )}
        </View>
      </View>

      {/* Points + change */}
      <View style={lr.pts}>
        <Text style={[lr.ptsVal, { color: isMe ? colors.primary : isTop3 ? color : colors.text }]}>
          {entry.totalPoints}
        </Text>
        <Text style={[lr.ptsLabel, { color: colors.mutedForeground }]}>pts</Text>
        {entry.change > 0 && <Text style={{ fontSize: 9, color: colors.success }}>▲</Text>}
        {entry.change < 0 && <Text style={{ fontSize: 9, color: "#FF4560" }}>▼</Text>}
        {entry.change === 0 && entry.rank <= 3 && <Text style={{ fontSize: 9, color: colors.mutedForeground }}>—</Text>}
      </View>
    </View>
  );
}

const lr = StyleSheet.create({
  row: {
    flexDirection: "row", alignItems: "center", borderRadius: 16,
    borderWidth: 1, padding: 12, marginBottom: 8, gap: 10,
  },
  rankWrap: { width: 30, alignItems: "center" },
  medal: { fontSize: 18 },
  rankNum: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  avatar: {
    width: 38, height: 38, borderRadius: 12, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  info: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  name: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  youPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  youText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  statsRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  stat: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statDot: { fontSize: 11 },
  pts: { alignItems: "center", gap: 1 },
  ptsVal: { fontSize: 20, fontFamily: "Inter_700Bold" },
  ptsLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
});

export default function RankingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, users } = useAuth();
  const { getLeaderboard } = useApp();
  const [tab, setTab] = useState<"general" | "weekly">("general");

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 60, Platform.OS === "web" ? 34 + 84 : 60);

  const leaderboard: LeaderboardEntry[] = useMemo(() => {
    const lb = getLeaderboard();
    return lb
      .sort((a, b) => tab === "general" ? b.totalPoints - a.totalPoints : b.weeklyPoints - a.weeklyPoints)
      .map((e, i) => ({ ...e, rank: i + 1 }));
  }, [getLeaderboard, tab, users]);

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);
  const myEntry = leaderboard.find((e) => e.userId === user?.id);

  // Podium order: 2nd, 1st, 3rd
  const podiumOrder = [top3[1], top3[0], top3[2]];
  const podiumRanks = [2, 1, 3];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={["#FFD70015", "transparent"]}
        style={[styles.headerGlow, { height: topPad + 320 }]}
      />

      <View style={[styles.headerBar, { paddingTop: topPad + 16, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Ranking</Text>
        <View style={[styles.tabRow, { backgroundColor: colors.muted }]}>
          {([
            { key: "general", label: "General" },
            { key: "weekly", label: "Semanal" },
          ] as const).map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabBtn, tab === t.key && { backgroundColor: colors.primary }]}
              onPress={() => setTab(t.key)}
            >
              <Text style={[styles.tabBtnText, { color: tab === t.key ? colors.primaryForeground : colors.mutedForeground }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Podium ── */}
        <View style={[styles.podiumWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.podiumTitle, { color: colors.mutedForeground }]}>🏆 TOP 3</Text>
          <View style={styles.podiumRow}>
            {podiumOrder.map((entry, i) => {
              if (!entry) return <View key={i} style={{ flex: 1 }} />;
              return (
                <PodiumBlock
                  key={entry.userId}
                  entry={{ ...entry, totalPoints: tab === "general" ? entry.totalPoints : entry.weeklyPoints }}
                  rank={podiumRanks[i]}
                  isMe={entry.userId === user?.id}
                />
              );
            })}
          </View>
        </View>

        {/* ── My position banner ── */}
        {myEntry && myEntry.rank > 3 && (
          <LinearGradient
            colors={[colors.primary + "22", colors.secondary + "11"]}
            style={[styles.myBanner, { borderColor: colors.primary + "44" }]}
          >
            <Feather name="user" size={16} color={colors.primary} />
            <Text style={[styles.myBannerText, { color: colors.text }]}>
              Tu posición: <Text style={{ color: colors.primary, fontFamily: "Inter_700Bold" }}>#{myEntry.rank}</Text>
              {"  "}
              <Text style={{ color: colors.mutedForeground }}>
                {tab === "general" ? myEntry.totalPoints : myEntry.weeklyPoints} pts
              </Text>
            </Text>
            <View style={[styles.myRankPill, { backgroundColor: colors.primary + "33" }]}>
              <Text style={[styles.myRankPillText, { color: colors.primary }]}>#{myEntry.rank}</Text>
            </View>
          </LinearGradient>
        )}

        {/* ── Rest of table ── */}
        <Text style={[styles.tableTitle, { color: colors.mutedForeground }]}>
          {rest.length > 0 ? `Posiciones 4–${leaderboard.length}` : "Sólo hay 3 jugadores"}
        </Text>
        {rest.map((entry) => (
          <LeaderRow
            key={entry.userId}
            entry={entry}
            rank={entry.rank}
            isMe={entry.userId === user?.id}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerGlow: { position: "absolute", top: 0, left: 0, right: 0 },
  headerBar: {
    paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1,
    backgroundColor: "transparent",
  },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 12 },
  tabRow: { flexDirection: "row", borderRadius: 20, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 16, alignItems: "center" },
  tabBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  scroll: { padding: 16 },
  podiumWrap: { borderRadius: 20, borderWidth: 1, padding: 20, marginBottom: 14 },
  podiumTitle: { fontSize: 12, fontFamily: "Inter_700Bold", letterSpacing: 1, textAlign: "center", marginBottom: 16 },
  podiumRow: { flexDirection: "row", alignItems: "flex-end", height: 220, gap: 8 },
  myBanner: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 14,
  },
  myBannerText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  myRankPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  myRankPillText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  tableTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 10, letterSpacing: 0.5 },
});
