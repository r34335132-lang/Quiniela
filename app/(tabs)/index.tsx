import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useMemo, useRef } from "react";
import {
  Animated,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MatchCard } from "@/components/MatchCard";
import { QuinielaCard } from "@/components/QuinielaCard";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

function StatPulse({ value, label, color, accent }: { value: string | number; label: string; color: string; accent?: boolean }) {
  const colors = useColors();
  return accent ? (
    <LinearGradient
      colors={[color, color + "BB"]}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[styles.statCard, styles.statCardAccent]}
    >
      <Text style={[styles.statValue, { color: "#fff" }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: "rgba(255,255,255,0.75)" }]}>{label}</Text>
    </LinearGradient>
  ) : (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { matches, teams, quinielas, predictions, getMyQuinielas, getActiveRound, refresh, isLoading } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 60, Platform.OS === "web" ? 34 + 84 : 60);

  const myQuinielas = useMemo(() => getMyQuinielas(), [getMyQuinielas, quinielas]);
  const activeRound = useMemo(() => getActiveRound(), [getActiveRound]);

  const activeMatches = useMemo(() =>
    activeRound
      ? matches.filter((m) => m.roundId === activeRound.id).sort((a, b) => {
          const order = { live: 0, pending: 1, finished: 2, cancelled: 3 };
          return order[a.status] - order[b.status];
        })
      : [],
    [matches, activeRound],
  );

  const recentFinished = useMemo(
    () => matches.filter((m) => m.status === "finished").slice(-3).reverse(),
    [matches],
  );

  const getTeam = (id: string) => teams.find((t) => t.id === id);

  const myPreds = predictions.filter((p) => p.userId === user?.id);
  const totalPoints = user?.totalPoints ?? 0;
  const weeklyPoints = user?.weeklyPoints ?? 0;
  const accuracy = myPreds.filter((p) => p.isCalculated).length > 0
    ? Math.round((myPreds.filter((p) => p.isCalculated && (p.pointsEarned ?? 0) > 0).length / myPreds.filter((p) => p.isCalculated).length) * 100)
    : 0;

  const liveCount = activeMatches.filter((m) => m.status === "live").length;
  const pendingCount = activeMatches.filter((m) => m.status === "pending").length;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* Full-bleed gradient hero */}
      <LinearGradient
        colors={[colors.primary + "28", colors.secondary + "14", "transparent"]}
        style={[styles.heroGlow, { height: topPad + 260 }]}
      />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPad + 16, paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={colors.primary} />
        }
      >
        {/* ── Header ── */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.greeting, { color: colors.mutedForeground }]}>Hola,</Text>
            <Text style={[styles.userName, { color: colors.text }]}>{user?.username ?? "Jugador"} 👋</Text>
          </View>
          <TouchableOpacity style={[styles.notifBtn, { backgroundColor: colors.card + "CC", borderColor: colors.border }]}>
            <Feather name="bell" size={19} color={colors.mutedForeground} />
            {liveCount > 0 && (
              <View style={[styles.notifDot, { backgroundColor: "#FF4560" }]}>
                <Text style={styles.notifDotText}>{liveCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* ── Stats row ── */}
        <View style={styles.statsRow}>
          <StatPulse value={totalPoints} label="Puntos totales" color={colors.primary} accent />
          <StatPulse value={weeklyPoints} label="Esta semana" color={colors.secondary} />
          <StatPulse value={`${accuracy}%`} label="Precisión" color={colors.success} />
        </View>

        {/* ── Live alert banner ── */}
        {liveCount > 0 && (
          <LinearGradient
            colors={["#FF456022", "#FF456008"]}
            style={[styles.liveBanner, { borderColor: "#FF456044" }]}
          >
            <View style={styles.liveBannerLeft}>
              <View style={styles.liveBannerDot} />
              <Text style={[styles.liveBannerText, { color: "#FF4560" }]}>
                {liveCount} partido{liveCount > 1 ? "s" : ""} EN VIVO ahora
              </Text>
            </View>
            <Feather name="chevron-right" size={16} color="#FF4560" />
          </LinearGradient>
        )}

        {/* ── Active round matches ── */}
        {activeRound && (
          <>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>{activeRound.name}</Text>
                <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
                  {pendingCount} pendientes · {liveCount} en vivo
                </Text>
              </View>
              <View style={[styles.roundBadge, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
                <Text style={[styles.roundBadgeText, { color: colors.primary }]}>ACTIVA</Text>
              </View>
            </View>

            {activeMatches.length === 0 ? (
              <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="calendar" size={28} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No hay partidos en esta jornada</Text>
              </View>
            ) : (
              activeMatches.map((match) => {
                const home = getTeam(match.homeTeamId);
                const away = getTeam(match.awayTeamId);
                if (!home || !away) return null;
                const pred = myQuinielas[0]
                  ? predictions.find((p) => p.matchId === match.id && p.quinielaId === myQuinielas[0].id && p.userId === user?.id)
                  : undefined;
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
                        params: { id: match.id, quinielaId: myQuinielas[0]?.id ?? "" },
                      })
                    }
                  />
                );
              })
            )}
          </>
        )}

        {/* ── My quinielas ── */}
        {myQuinielas.length > 0 && (
          <>
            <View style={[styles.sectionHeader, { marginTop: 8 }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Mis quinielas</Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/quinielas")}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>Ver todas →</Text>
              </TouchableOpacity>
            </View>
            {myQuinielas.map((q) => {
              const myQ = predictions.filter((p) => p.userId === user?.id && p.quinielaId === q.id);
              const totalPts = myQ.reduce((acc, p) => acc + (p.pointsEarned ?? 0), 0);
              const roundMatches = matches.filter((m) => m.roundId === activeRound?.id);
              return (
                <QuinielaCard
                  key={q.id}
                  quiniela={q}
                  userPoints={totalPts}
                  matchCount={roundMatches.length}
                  onPress={() => router.push({ pathname: "/quiniela/[id]", params: { id: q.id } })}
                />
              );
            })}
          </>
        )}

        {/* ── No quiniela CTA ── */}
        {myQuinielas.length === 0 && (
          <LinearGradient
            colors={[colors.primary + "22", colors.secondary + "11"]}
            style={[styles.ctaCard, { borderColor: colors.primary + "44" }]}
          >
            <Feather name="award" size={32} color={colors.primary} />
            <Text style={[styles.ctaTitle, { color: colors.text }]}>¡Únete a tu primera quiniela!</Text>
            <Text style={[styles.ctaSub, { color: colors.mutedForeground }]}>
              Compite con amigos y gana puntos con tus predicciones
            </Text>
            <TouchableOpacity
              style={[styles.ctaBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/(tabs)/quinielas")}
            >
              <Text style={[styles.ctaBtnText, { color: colors.primaryForeground }]}>Ver quinielas</Text>
            </TouchableOpacity>
          </LinearGradient>
        )}

        {/* ── Recent results ── */}
        {recentFinished.length > 0 && (
          <>
            <View style={[styles.sectionHeader, { marginTop: 8 }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Resultados recientes</Text>
            </View>
            {recentFinished.map((match) => {
              const home = getTeam(match.homeTeamId);
              const away = getTeam(match.awayTeamId);
              if (!home || !away) return null;
              const pred = myQuinielas[0]
                ? predictions.find((p) => p.matchId === match.id && p.quinielaId === myQuinielas[0].id && p.userId === user?.id)
                : undefined;
              return (
                <MatchCard
                  key={match.id}
                  match={match}
                  homeTeam={home}
                  awayTeam={away}
                  prediction={pred}
                  compact
                  onPress={() =>
                    router.push({
                      pathname: "/match/[id]",
                      params: { id: match.id, quinielaId: myQuinielas[0]?.id ?? "" },
                    })
                  }
                />
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  heroGlow: { position: "absolute", top: 0, left: 0, right: 0 },
  scroll: { paddingHorizontal: 16 },
  headerRow: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", marginBottom: 20,
  },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  userName: { fontSize: 24, fontFamily: "Inter_700Bold" },
  notifBtn: {
    width: 42, height: 42, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, position: "relative",
  },
  notifDot: {
    position: "absolute", top: -4, right: -4,
    width: 18, height: 18, borderRadius: 9,
    alignItems: "center", justifyContent: "center",
  },
  notifDotText: { fontSize: 10, fontFamily: "Inter_700Bold", color: "#fff" },
  statsRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  statCard: {
    flex: 1, borderRadius: 16, padding: 14,
    alignItems: "center", gap: 4,
  },
  statCardAccent: {},
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center" },
  liveBanner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11,
    marginBottom: 16,
  },
  liveBannerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  liveBannerDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#FF4560" },
  liveBannerText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  sectionHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  sectionSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  seeAll: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  roundBadge: {
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20, borderWidth: 1,
  },
  roundBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  emptyCard: {
    borderRadius: 16, borderWidth: 1, padding: 32,
    alignItems: "center", gap: 10, marginBottom: 12,
  },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  ctaCard: {
    borderRadius: 20, borderWidth: 1, padding: 28,
    alignItems: "center", gap: 10, marginBottom: 16,
  },
  ctaTitle: { fontSize: 17, fontFamily: "Inter_700Bold", textAlign: "center" },
  ctaSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  ctaBtn: { paddingHorizontal: 24, paddingVertical: 13, borderRadius: 20, marginTop: 4 },
  ctaBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
});
