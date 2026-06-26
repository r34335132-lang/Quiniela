import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

type MatchStatus = Match["status"];
const STATUSES: { value: MatchStatus; label: string }[] = [
  { value: "pending", label: "Pendiente" },
  { value: "live", label: "En vivo" },
  { value: "finished", label: "Finalizado" },
  { value: "cancelled", label: "Cancelado" },
];

function NumericInput({
  value, onChange, label,
}: {
  value: number | undefined;
  onChange: (v: number) => void;
  label: string;
}) {
  const colors = useColors();
  const val = value ?? 0;
  return (
    <View style={ni.wrap}>
      <Text style={[ni.label, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={ni.row}>
        <TouchableOpacity
          style={[ni.btn, { backgroundColor: colors.muted, borderColor: colors.border }]}
          onPress={() => onChange(Math.max(0, val - 1))}
        >
          <Feather name="minus" size={14} color={colors.text} />
        </TouchableOpacity>
        <View style={[ni.display, { backgroundColor: colors.cardElevated }]}>
          <Text style={[ni.num, { color: colors.text }]}>{val}</Text>
        </View>
        <TouchableOpacity
          style={[ni.btn, { backgroundColor: colors.muted, borderColor: colors.border }]}
          onPress={() => onChange(val + 1)}
        >
          <Feather name="plus" size={14} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const ni = StyleSheet.create({
  wrap: { alignItems: "center", gap: 6 },
  label: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  btn: { width: 32, height: 32, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  display: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  num: { fontSize: 18, fontFamily: "Inter_700Bold" },
});

export default function MatchResultScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { getMatch, getTeam, updateMatchResult, recalculatePoints } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 20, Platform.OS === "web" ? 34 : 20);

  const match = getMatch(matchId ?? "");
  const homeTeam = match ? getTeam(match.homeTeamId) : undefined;
  const awayTeam = match ? getTeam(match.awayTeamId) : undefined;

  const [status, setStatus] = useState<MatchStatus>(match?.status ?? "pending");
  const [homeScore, setHomeScore] = useState<number>(match?.homeScore ?? 0);
  const [awayScore, setAwayScore] = useState<number>(match?.awayScore ?? 0);
  const [homeCorners, setHomeCorners] = useState<number>(match?.homeCorners ?? 0);
  const [awayCorners, setAwayCorners] = useState<number>(match?.awayCorners ?? 0);
  const [homeYellow, setHomeYellow] = useState<number>(match?.homeYellowCards ?? 0);
  const [awayYellow, setAwayYellow] = useState<number>(match?.awayYellowCards ?? 0);
  const [homeRed, setHomeRed] = useState<number>(match?.homeRedCards ?? 0);
  const [awayRed, setAwayRed] = useState<number>(match?.awayRedCards ?? 0);
  const [homeShots, setHomeShots] = useState<number>(match?.homeShotsOnTarget ?? 0);
  const [awayShots, setAwayShots] = useState<number>(match?.awayShotsOnTarget ?? 0);
  const [homePoss, setHomePoss] = useState<number>(match?.homePossession ?? 50);
  const [homeFouls, setHomeFouls] = useState<number>(match?.homeFouls ?? 0);
  const [awayFouls, setAwayFouls] = useState<number>(match?.awayFouls ?? 0);
  const [homeOffsides, setHomeOffsides] = useState<number>(match?.homeOffsides ?? 0);
  const [awayOffsides, setAwayOffsides] = useState<number>(match?.awayOffsides ?? 0);
  const [saving, setSaving] = useState(false);

  if (!match || !homeTeam || !awayTeam) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop: topPad }]}>
        <TouchableOpacity onPress={() => router.back()} style={{ padding: 16 }}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={{ color: colors.text, textAlign: "center" }}>Partido no encontrado</Text>
      </View>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    const updates: Partial<Match> = {
      status,
      homeScore,
      awayScore,
      homeCorners,
      awayCorners,
      homeYellowCards: homeYellow,
      awayYellowCards: awayYellow,
      homeRedCards: homeRed,
      awayRedCards: awayRed,
      homeShotsOnTarget: homeShots,
      awayShotsOnTarget: awayShots,
      homePossession: homePoss,
      awayPossession: 100 - homePoss,
      homeFouls,
      awayFouls,
      homeOffsides,
      awayOffsides,
    };
    await updateMatchResult(match.id, updates);
    if (status === "finished") {
      await recalculatePoints(match.id);
    }
    setSaving(false);
    Alert.alert("Guardado", "El resultado ha sido actualizado y los puntos recalculados.", [
      { text: "OK", onPress: () => router.back() },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerBar,
          { paddingTop: topPad + 8, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Capturar resultado</Text>
      </View>

      <View
        style={[
          styles.matchBanner,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <View style={styles.teamCol}>
          <TeamIcon team={homeTeam} size={44} />
          <Text style={[styles.teamName, { color: colors.text }]}>{homeTeam.name}</Text>
        </View>
        <Text style={[styles.vs, { color: colors.mutedForeground }]}>
          {match.date} {match.time}
        </Text>
        <View style={styles.teamCol}>
          <TeamIcon team={awayTeam} size={44} />
          <Text style={[styles.teamName, { color: colors.text }]}>{awayTeam.name}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Estado del partido</Text>
        <View style={styles.statusRow}>
          {STATUSES.map((s) => (
            <TouchableOpacity
              key={s.value}
              onPress={() => setStatus(s.value)}
              style={[
                styles.statusBtn,
                {
                  backgroundColor: status === s.value ? colors.primary : colors.muted,
                  borderColor: status === s.value ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBtnText,
                  { color: status === s.value ? colors.primaryForeground : colors.mutedForeground },
                ]}
              >
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Marcador</Text>
        <View style={styles.scoreRow}>
          <NumericInput value={homeScore} onChange={setHomeScore} label={homeTeam.shortName} />
          <Text style={[styles.scoreSep, { color: colors.mutedForeground }]}>-</Text>
          <NumericInput value={awayScore} onChange={setAwayScore} label={awayTeam.shortName} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Corners</Text>
        <View style={styles.statsGrid}>
          <NumericInput value={homeCorners} onChange={setHomeCorners} label={homeTeam.shortName} />
          <NumericInput value={awayCorners} onChange={setAwayCorners} label={awayTeam.shortName} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Tarjetas amarillas</Text>
        <View style={styles.statsGrid}>
          <NumericInput value={homeYellow} onChange={setHomeYellow} label={homeTeam.shortName} />
          <NumericInput value={awayYellow} onChange={setAwayYellow} label={awayTeam.shortName} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Tarjetas rojas</Text>
        <View style={styles.statsGrid}>
          <NumericInput value={homeRed} onChange={setHomeRed} label={homeTeam.shortName} />
          <NumericInput value={awayRed} onChange={setAwayRed} label={awayTeam.shortName} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Tiros a puerta</Text>
        <View style={styles.statsGrid}>
          <NumericInput value={homeShots} onChange={setHomeShots} label={homeTeam.shortName} />
          <NumericInput value={awayShots} onChange={setAwayShots} label={awayTeam.shortName} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Faltas cometidas</Text>
        <View style={styles.statsGrid}>
          <NumericInput value={homeFouls} onChange={setHomeFouls} label={homeTeam.shortName} />
          <NumericInput value={awayFouls} onChange={setAwayFouls} label={awayTeam.shortName} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Fueras de lugar</Text>
        <View style={styles.statsGrid}>
          <NumericInput value={homeOffsides} onChange={setHomeOffsides} label={homeTeam.shortName} />
          <NumericInput value={awayOffsides} onChange={setAwayOffsides} label={awayTeam.shortName} />
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Posesión local: {homePoss}%
        </Text>
        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={[styles.possBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
            onPress={() => setHomePoss(Math.max(0, homePoss - 5))}
          >
            <Feather name="minus" size={16} color={colors.text} />
          </TouchableOpacity>
          <View style={[styles.possBar, { backgroundColor: colors.muted }]}>
            <View
              style={[
                styles.possBarFill,
                { backgroundColor: colors.primary, width: `${homePoss}%` as any },
              ]}
            />
          </View>
          <TouchableOpacity
            style={[styles.possBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
            onPress={() => setHomePoss(Math.min(100, homePoss + 5))}
          >
            <Feather name="plus" size={16} color={colors.text} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom + 10, Platform.OS === "web" ? 34 : 10),
          },
        ]}
      >
        <TouchableOpacity onPress={handleSave} disabled={saving} activeOpacity={0.85}>
          <LinearGradient
            colors={[colors.primary, colors.secondary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.saveBtn, { borderRadius: colors.radius }]}
          >
            {saving ? (
              <ActivityIndicator color={colors.primaryForeground} />
            ) : (
              <Text style={[styles.saveBtnText, { color: colors.primaryForeground }]}>
                Guardar resultado y recalcular puntos
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 14,
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  matchBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  teamCol: { flex: 1, alignItems: "center", gap: 6 },
  teamName: { fontSize: 12, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  vs: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center", width: 90 },
  scroll: { paddingHorizontal: 16, paddingTop: 16 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", marginBottom: 12, marginTop: 8 },
  statusRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  statusBtn: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  statusBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  scoreRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24, marginBottom: 8 },
  scoreSep: { fontSize: 24, fontFamily: "Inter_700Bold" },
  statsGrid: { flexDirection: "row", justifyContent: "center", gap: 40, marginBottom: 8 },
  possBtn: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  possBar: { flex: 1, height: 36, borderRadius: 10, overflow: "hidden", justifyContent: "center" },
  possBarFill: { height: "100%", borderRadius: 10 },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
  saveBtn: { paddingVertical: 16, alignItems: "center" },
  saveBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
});
