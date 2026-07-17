import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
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
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import type { CornersRange, CardsRange, ShotsRange, GoalsRange, PossessionPick } from "@/constants/types";

// ─── Animated score selector ──────────────────────────────────────────────────
function ScoreStepper({
  value, onChange, teamColor, disabled,
}: {
  value: number; onChange: (v: number) => void; teamColor: string; disabled?: boolean;
}) {
  const colors = useColors();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const pulse = () => {
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 1.18, useNativeDriver: true, speed: 40 }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 30 }),
    ]).start();
  };

  const inc = () => { if (!disabled) { pulse(); onChange(Math.min(20, value + 1)); } };
  const dec = () => { if (!disabled) onChange(Math.max(0, value - 1)); };

  return (
    <View style={ss.stepWrap}>
      <TouchableOpacity onPress={inc} style={[ss.stepBtn, { borderColor: teamColor + "66" }]} activeOpacity={0.7}>
        <LinearGradient colors={[teamColor + "44", teamColor + "18"]} style={ss.stepBtnInner}>
          <Feather name="chevron-up" size={22} color={teamColor} />
        </LinearGradient>
      </TouchableOpacity>
      <Animated.View style={[ss.scoreBubble, { borderColor: teamColor + "55", transform: [{ scale: scaleAnim }] }]}>
        <LinearGradient colors={[teamColor + "22", teamColor + "08"]} style={ss.scoreBubbleInner}>
          <Text style={[ss.scoreNum, { color: disabled ? colors.mutedForeground : colors.text }]}>{value}</Text>
        </LinearGradient>
      </Animated.View>
      <TouchableOpacity onPress={dec} style={[ss.stepBtn, { borderColor: teamColor + "33" }]} activeOpacity={0.7}>
        <View style={ss.stepBtnInner}>
          <Feather name="chevron-down" size={22} color={disabled ? colors.mutedForeground : colors.mutedForeground} />
        </View>
      </TouchableOpacity>
    </View>
  );
}

// ─── Big toggle card ──────────────────────────────────────────────────────────
function ToggleCard({
  label, sublabel, icon, selected, onPress, color, disabled,
}: {
  label: string; sublabel?: string; icon: string; selected: boolean;
  onPress: () => void; color: string; disabled?: boolean;
}) {
  const colors = useColors();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handle = () => {
    if (disabled) return;
    Animated.sequence([
      Animated.spring(scaleAnim, { toValue: 0.95, useNativeDriver: true, speed: 60 }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 40 }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }], flex: 1 }}>
      <TouchableOpacity onPress={handle} activeOpacity={0.85} style={{ flex: 1 }}>
        {selected ? (
          <LinearGradient
            colors={[color + "EE", color + "99"]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[tc.card, tc.selected]}
          >
            <Feather name={icon as any} size={22} color="#fff" />
            <Text style={[tc.label, { color: "#fff" }]}>{label}</Text>
            {sublabel && <Text style={[tc.sublabel, { color: "rgba(255,255,255,0.75)" }]}>{sublabel}</Text>}
            <View style={tc.checkMark}>
              <Feather name="check" size={11} color="#fff" />
            </View>
          </LinearGradient>
        ) : (
          <View style={[tc.card, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Feather name={icon as any} size={22} color={colors.mutedForeground} />
            <Text style={[tc.label, { color: colors.mutedForeground }]}>{label}</Text>
            {sublabel && <Text style={[tc.sublabel, { color: colors.mutedForeground + "AA" }]}>{sublabel}</Text>}
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Range chip row ───────────────────────────────────────────────────────────
function RangeChips<T extends string>({
  label, icon, options, value, onChange, color, disabled,
}: {
  label: string; icon: string; options: T[]; value?: T;
  onChange: (v: T) => void; color: string; disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={rc.wrap}>
      <View style={rc.header}>
        <Feather name={icon as any} size={14} color={color} />
        <Text style={[rc.title, { color: colors.text }]}>{label}</Text>
      </View>
      <View style={rc.chips}>
        {options.map((opt) => {
          const sel = value === opt;
          return (
            <TouchableOpacity
              key={opt}
              onPress={() => !disabled && onChange(opt)}
              activeOpacity={0.8}
              style={{ flex: 1 }}
            >
              {sel ? (
                <LinearGradient
                  colors={[color, color + "BB"]}
                  style={rc.chip}
                >
                  <Text style={[rc.chipText, { color: "#fff" }]}>{opt}</Text>
                </LinearGradient>
              ) : (
                <View style={[rc.chip, { backgroundColor: colors.muted, borderWidth: 1, borderColor: colors.border }]}>
                  <Text style={[rc.chipText, { color: colors.mutedForeground }]}>{opt}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Prediction summary breakdown ────────────────────────────────────────────
function PredictionSummary({
  homeTeamName, awayTeamName, homeScore, awayScore, bothScore, firstTeam,
  cornersRange, yellowCards, shots, goals, possession, isLocked, pointsEarned,
}: {
  homeTeamName: string; awayTeamName: string; homeScore: number; awayScore: number;
  bothScore?: boolean; firstTeam?: "home" | "away"; cornersRange?: string;
  yellowCards?: string; shots?: string; goals?: string; possession?: string;
  isLocked?: boolean; pointsEarned?: number;
}) {
  const colors = useColors();
  const winner = homeScore > awayScore ? homeTeamName : awayScore > homeScore ? awayTeamName : "Empate";
  const winnerColor = homeScore > awayScore ? "#00C4FF" : awayScore > homeScore ? "#7B61FF" : colors.warning;

  const rows = [
    { icon: "target", label: "Ganador predicho", value: winner, color: winnerColor },
    { icon: "users", label: "Ambos anotan", value: bothScore === true ? "Sí" : bothScore === false ? "No" : "—", color: colors.success },
    { icon: "zap", label: "1er en anotar", value: firstTeam === "home" ? homeTeamName : firstTeam === "away" ? awayTeamName : "—", color: colors.warning },
    { icon: "refresh-cw", label: "Corners", value: cornersRange ?? "—", color: "#FF6B6B" },
    { icon: "square", label: "Tarjetas amarillas", value: yellowCards ?? "—", color: colors.warning },
    { icon: "crosshair", label: "Tiros a puerta", value: shots ?? "—", color: colors.secondary },
    { icon: "trending-up", label: "Total de goles", value: goals ?? "—", color: colors.success },
    { icon: "pie-chart", label: "Posesión", value: possession === "home" ? homeTeamName : possession === "away" ? awayTeamName : possession === "draw" ? "Igualada" : "—", color: colors.primary },
  ];

  return (
    <View style={[ps.card, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
      <View style={ps.header}>
        <LinearGradient colors={[colors.primary + "33", colors.secondary + "22"]} style={ps.headerGrad}>
          <View style={ps.scoreDisplay}>
            <Text style={[ps.scoreHome, { color: colors.primary }]}>{homeScore}</Text>
            <Text style={[ps.scoreSep, { color: colors.mutedForeground }]}> - </Text>
            <Text style={[ps.scoreAway, { color: colors.secondary }]}>{awayScore}</Text>
          </View>
          <Text style={[ps.markerLabel, { color: colors.mutedForeground }]}>Tu marcador predicho</Text>
          {isLocked && pointsEarned !== undefined && (
            <View style={[ps.ptsBadge, { backgroundColor: pointsEarned > 0 ? colors.success + "33" : colors.muted }]}>
              <Text style={[ps.ptsText, { color: pointsEarned > 0 ? colors.success : colors.mutedForeground }]}>
                {pointsEarned > 0 ? "+" : ""}{pointsEarned} puntos ganados
              </Text>
            </View>
          )}
        </LinearGradient>
      </View>
      <View style={ps.rows}>
        {rows.map((row) => (
          <View key={row.label} style={[ps.row, { borderBottomColor: colors.border }]}>
            <Feather name={row.icon as any} size={13} color={row.color} />
            <Text style={[ps.rowLabel, { color: colors.mutedForeground }]}>{row.label}</Text>
            <Text style={[ps.rowValue, { color: row.value === "—" ? colors.mutedForeground : colors.text }]}>
              {row.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function MatchDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id, quinielaId } = useLocalSearchParams<{ id: string; quinielaId: string }>();
  const { user } = useAuth();
  const { getMatch, getTeam, getQuiniela, getPrediction, savePrediction, recalculatePoints, setPartidoDoble, getPartidoDoble, getRound, isRoundLocked } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 20, Platform.OS === "web" ? 34 : 20);

  const match = getMatch(id ?? "");
  const homeTeam = match ? getTeam(match.homeTeamId) : undefined;
  const awayTeam = match ? getTeam(match.awayTeamId) : undefined;
  const existing = match && quinielaId ? getPrediction(match.id, quinielaId) : undefined;
  const quiniela = quinielaId ? getQuiniela(quinielaId) : undefined;
  const isSimple = true;

  const isLocked = match?.status === "live" || match?.status === "finished" || match?.status === "cancelled";

  const [homeScore, setHomeScore] = useState(existing?.homeScore ?? 1);
  const [awayScore, setAwayScore] = useState(existing?.awayScore ?? 1);
  const [bothScore, setBothScore] = useState<boolean | undefined>(existing?.bothTeamsScore);
  const [firstTeam, setFirstTeam] = useState<"home" | "away" | undefined>(existing?.firstTeamToScore);
  const [cornersRange, setCornersRange] = useState<CornersRange | undefined>(existing?.cornersRange);
  const [yellowCards, setYellowCards] = useState<CardsRange | undefined>(existing?.yellowCardsRange);
  const [shots, setShots] = useState<ShotsRange | undefined>(existing?.shotsOnTargetRange);
  const [goals, setGoals] = useState<GoalsRange | undefined>(existing?.totalGoalsRange);
  const [winnerPick, setWinnerPick] = useState<"home" | "away" | "draw" | undefined>(
    existing?.winner ?? (existing?.homeScore !== undefined && existing?.awayScore !== undefined
      ? (existing.homeScore > existing.awayScore ? "home" : existing.awayScore > existing.homeScore ? "away" : "draw")
      : undefined),
  );
  const [useExactScore, setUseExactScore] = useState(!!existing?.homeScore);
  const [possession, setPossession] = useState<PossessionPick | undefined>(existing?.possession);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"predict" | "summary" | "challenges">("predict");

  useEffect(() => {
    if (existing) {
      setHomeScore(existing.homeScore ?? 1);
      setAwayScore(existing.awayScore ?? 1);
      setBothScore(existing.bothTeamsScore);
      setFirstTeam(existing.firstTeamToScore);
      setCornersRange(existing.cornersRange);
      setYellowCards(existing.yellowCardsRange);
      setShots(existing.shotsOnTargetRange);
      setGoals(existing.totalGoalsRange);
      setPossession(existing.possession);
    }
  }, []);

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
    if (!user || !quinielaId) return;
    const winner: "home" | "away" | "draw" = isSimple
      ? (winnerPick ?? "draw")
      : homeScore > awayScore ? "home" : awayScore > homeScore ? "away" : "draw";
    const savedHomeScore = isSimple ? (winner === "home" ? 1 : 0) : homeScore;
    const savedAwayScore = isSimple ? (winner === "away" ? 1 : 0) : awayScore;
    setSaving(true);
    await savePrediction({
      userId: user.id,
      matchId: match.id,
      quinielaId,
      winner,
      homeScore: savedHomeScore,
      awayScore: savedAwayScore,
      bothTeamsScore: bothScore,
      firstTeamToScore: firstTeam,
      cornersRange,
      yellowCardsRange: yellowCards,
      shotsOnTargetRange: shots,
      totalGoalsRange: goals,
      possession,
    });
    if (match.status === "finished") await recalculatePoints(match.id);
    setSaving(false);
    setActiveTab("summary");
    Alert.alert("¡Pronóstico guardado! 🎯", "Tu predicción ha sido registrada.");
  };

  const status = match.status;
  const statusConfig = {
    pending: { label: "PRÓXIMO", color: colors.mutedForeground, dot: false },
    live: { label: "● EN VIVO", color: "#FF4560", dot: true },
    finished: { label: "FINALIZADO", color: colors.mutedForeground, dot: false },
    cancelled: { label: "CANCELADO", color: colors.mutedForeground, dot: false },
  };
  const sc = statusConfig[status];

  const tabBtnStyle = (t: string) => [
    styles.tabPill,
    activeTab === t && { backgroundColor: colors.primary },
  ];
  const tabTextStyle = (t: string) => [
    styles.tabPillText,
    { color: activeTab === t ? colors.primaryForeground : colors.mutedForeground },
  ];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>

      {/* ── Full-bleed header with team colors ── */}
      <View style={[styles.heroBanner, { paddingTop: topPad }]}>
        {/* Left team color bleed */}
        <LinearGradient
          colors={[homeTeam.primaryColor + "88", "transparent"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.heroColorLeft}
        />
        {/* Right team color bleed */}
        <LinearGradient
          colors={["transparent", awayTeam.primaryColor + "88"]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.heroColorRight}
        />

        <View style={styles.heroNav}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backCircle}>
            <Feather name="arrow-left" size={20} color="#fff" />
          </TouchableOpacity>
          <View style={[styles.statusPill, { backgroundColor: sc.dot ? "#FF456022" : colors.muted }]}>
            <Text style={[styles.statusPillText, { color: sc.color }]}>{sc.label}</Text>
          </View>
          <Text style={[styles.heroDate, { color: colors.mutedForeground }]}>
            {match.date} {match.time}
          </Text>
        </View>

        <View style={styles.teamsRow}>
          {/* Home team */}
          <View style={styles.heroTeam}>
            <TeamIcon team={homeTeam} size={68} />
            <Text style={styles.heroTeamName}>{homeTeam.name}</Text>
            <Text style={[styles.heroCity, { color: colors.mutedForeground }]}>{homeTeam.city}</Text>
          </View>

          {/* Center score / VS */}
          <View style={styles.heroCenter}>
            {status === "finished" ? (
              <View style={[styles.finalScoreBox, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
                <Text style={styles.finalScoreText}>{match.homeScore} - {match.awayScore}</Text>
                <Text style={[styles.finalScoreLabel, { color: colors.mutedForeground }]}>Resultado</Text>
              </View>
            ) : (
              <View style={styles.vsCircle}>
                <Text style={styles.vsText}>VS</Text>
              </View>
            )}
          </View>

          {/* Away team */}
          <View style={[styles.heroTeam, styles.heroTeamRight]}>
            <TeamIcon team={awayTeam} size={68} />
            <Text style={styles.heroTeamName}>{awayTeam.name}</Text>
            <Text style={[styles.heroCity, { color: colors.mutedForeground }]}>{awayTeam.city}</Text>
          </View>
        </View>

        {isLocked && (
          <View style={[styles.lockedBar, { backgroundColor: "#FF456022" }]}>
            <Feather name="lock" size={12} color="#FF4560" />
            <Text style={[styles.lockedText, { color: "#FF4560" }]}>Pronósticos cerrados — partido iniciado</Text>
          </View>
        )}
      </View>

      {/* ── Tabs ── */}
      <View style={[styles.tabsBar, { borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        {([
          { key: "predict", label: "Pronosticar" },
          { key: "challenges", label: "Retos" },
          { key: "summary", label: "Mi voto" },
        ] as const).filter((t) => !isSimple || t.key !== "challenges").map((t) => (
          <TouchableOpacity key={t.key} style={tabBtnStyle(t.key)} onPress={() => setActiveTab(t.key)}>
            <Text style={tabTextStyle(t.key)}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 100 }]}
        showsVerticalScrollIndicator={false}
      >

        {/* ── PREDICT tab ── */}
        {activeTab === "predict" && (
          <>
            {isSimple ? (
              <View style={[styles.scoreSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>¿QUIÉN GANA?</Text>
                <Text style={[styles.simpleHelp, { color: colors.mutedForeground }]}>Elige solamente un resultado para este partido.</Text>
                <View style={styles.simpleChoices}>
                  {([
                    { value: "home", label: `Gana ${homeTeam.shortName}`, icon: "home", color: homeTeam.primaryColor },
                    { value: "draw", label: "Empate", icon: "minus", color: colors.warning },
                    { value: "away", label: `Gana ${awayTeam.shortName}`, icon: "navigation", color: awayTeam.primaryColor },
                  ] as const).map((choice) => (
                    <TouchableOpacity key={choice.value} disabled={isLocked || !quinielaId} onPress={() => setWinnerPick(choice.value)} style={[styles.simpleChoice, { borderColor: winnerPick === choice.value ? choice.color : colors.border, backgroundColor: winnerPick === choice.value ? choice.color + "22" : colors.muted }]}>
                      <Feather name={choice.icon} size={20} color={choice.color} />
                      <Text style={[styles.simpleChoiceText, { color: winnerPick === choice.value ? choice.color : colors.text }]}>{choice.label}</Text>
                      {winnerPick === choice.value && <Feather name="check-circle" size={18} color={choice.color} />}
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={[styles.pointsInfoCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}><Text style={[styles.pointsInfoTitle, { color: colors.text }]}>1 punto por acertar el resultado</Text></View>
              </View>
            ) : <>
            <View style={[styles.scoreSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
                ELIGE TU MARCADOR
              </Text>
              <View style={styles.scorePickers}>
                <View style={styles.pickerTeam}>
                  <View style={[styles.pickerTeamTag, { backgroundColor: homeTeam.primaryColor + "22" }]}>
                    <Text style={[styles.pickerTeamTagText, { color: homeTeam.primaryColor }]}>
                      {homeTeam.shortName}
                    </Text>
                  </View>
                  <ScoreStepper
                    value={homeScore}
                    onChange={setHomeScore}
                    teamColor={homeTeam.primaryColor}
                    disabled={isLocked || !quinielaId}
                  />
                </View>

                <View style={styles.scoreDivider}>
                  <Text style={[styles.scoreDividerText, { color: colors.mutedForeground }]}>:</Text>
                  {homeScore > awayScore && (
                    <View style={[styles.resultBadge, { backgroundColor: homeTeam.primaryColor + "33" }]}>
                      <Text style={[styles.resultBadgeText, { color: homeTeam.primaryColor }]}>
                        {homeTeam.shortName} GANA
                      </Text>
                    </View>
                  )}
                  {awayScore > homeScore && (
                    <View style={[styles.resultBadge, { backgroundColor: awayTeam.primaryColor + "33" }]}>
                      <Text style={[styles.resultBadgeText, { color: awayTeam.primaryColor }]}>
                        {awayTeam.shortName} GANA
                      </Text>
                    </View>
                  )}
                  {homeScore === awayScore && (
                    <View style={[styles.resultBadge, { backgroundColor: colors.warning + "33" }]}>
                      <Text style={[styles.resultBadgeText, { color: colors.warning }]}>EMPATE</Text>
                    </View>
                  )}
                </View>

                <View style={styles.pickerTeam}>
                  <View style={[styles.pickerTeamTag, { backgroundColor: awayTeam.primaryColor + "22" }]}>
                    <Text style={[styles.pickerTeamTagText, { color: awayTeam.primaryColor }]}>
                      {awayTeam.shortName}
                    </Text>
                  </View>
                  <ScoreStepper
                    value={awayScore}
                    onChange={setAwayScore}
                    teamColor={awayTeam.primaryColor}
                    disabled={isLocked || !quinielaId}
                  />
                </View>
              </View>
            </View>

            {/* ── Both teams score ── */}
            <Text style={[styles.sectionLabel2, { color: colors.mutedForeground }]}>
              ¿AMBOS EQUIPOS ANOTAN?
            </Text>
            <View style={styles.toggleRow}>
              <ToggleCard
                label="Sí anotan" sublabel="Los dos marcan"
                icon="check-circle"
                selected={bothScore === true}
                onPress={() => setBothScore(true)}
                color={colors.success}
                disabled={isLocked || !quinielaId}
              />
              <ToggleCard
                label="No, sólo uno" sublabel="Portero a cero"
                icon="shield"
                selected={bothScore === false}
                onPress={() => setBothScore(false)}
                color="#FF4560"
                disabled={isLocked || !quinielaId}
              />
            </View>

            {/* ── First to score ── */}
            <Text style={[styles.sectionLabel2, { color: colors.mutedForeground }]}>
              ¿QUIÉN ANOTA PRIMERO?
            </Text>
            <View style={styles.toggleRow}>
              <ToggleCard
                label={homeTeam.shortName} sublabel="Equipo local"
                icon="home"
                selected={firstTeam === "home"}
                onPress={() => setFirstTeam(firstTeam === "home" ? undefined : "home")}
                color={homeTeam.primaryColor}
                disabled={isLocked || !quinielaId}
              />
              <ToggleCard
                label={awayTeam.shortName} sublabel="Equipo visitante"
                icon="navigation"
                selected={firstTeam === "away"}
                onPress={() => setFirstTeam(firstTeam === "away" ? undefined : "away")}
                color={awayTeam.primaryColor}
                disabled={isLocked || !quinielaId}
              />
            </View>

            {/* ── Points info ── */}
            <View style={[styles.pointsInfoCard, { backgroundColor: colors.cardElevated, borderColor: colors.border }]}>
              <Text style={[styles.pointsInfoTitle, { color: colors.text }]}>⚡ Sistema de puntos</Text>
              <View style={styles.pointsGrid}>
                {[
                  { label: "Resultado correcto", pts: "1 pt", color: colors.primary },
                  { label: "Marcador exacto", pts: "+3 pts extra", color: "#FFD700" },
                  { label: "Partido Doble ⭐", pts: "x2 (máx)", color: colors.secondary },
                  { label: "Gol de Oro", pts: "x2 (máx)", color: "#FFD700" },
                ].map((p) => (
                  <View key={p.label} style={styles.pointsRow}>
                    <View style={[styles.ptsTag, { backgroundColor: p.color + "22" }]}>
                      <Text style={[styles.ptsTagText, { color: p.color }]}>{p.pts}</Text>
                    </View>
                    <Text style={[styles.ptsLabel, { color: colors.mutedForeground }]}>{p.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {quinielaId && match && !isLocked && (
              <TouchableOpacity
                style={[styles.partidoDobleBtn, {
                  backgroundColor: getPartidoDoble(quinielaId, match.roundId)?.matchId === match.id
                    ? colors.warning + "33" : colors.muted,
                  borderColor: getPartidoDoble(quinielaId, match.roundId)?.matchId === match.id
                    ? colors.warning : colors.border,
                }]}
                onPress={async () => {
                  const ok = await setPartidoDoble(quinielaId, match.roundId, match.id);
                  if (!ok) Alert.alert("Bloqueado", "El Partido Doble se cierra cuando inicia la jornada.");
                  else Alert.alert("⭐ Partido Doble", "Este partido vale doble si aciertas.");
                }}
                disabled={isRoundLocked(match.roundId)}
              >
                <Text style={{ fontSize: 16 }}>⭐</Text>
                <Text style={[styles.partidoDobleText, { color: colors.text }]}>
                  {getPartidoDoble(quinielaId, match.roundId)?.matchId === match.id
                    ? "Partido Doble seleccionado"
                    : "Elegir como Partido Doble"}
                </Text>
              </TouchableOpacity>
            )}
            </>}
          </>
        )}

        {/* ── CHALLENGES tab ── */}
        {activeTab === "challenges" && (
          <>
            <View style={[styles.challengesBanner, { backgroundColor: colors.secondary + "18", borderColor: colors.secondary + "44" }]}>
              <Feather name="zap" size={16} color={colors.secondary} />
              <Text style={[styles.challengesBannerText, { color: colors.secondary }]}>
                Cada reto acertado vale 1 punto extra
              </Text>
            </View>

            <RangeChips
              label="Corners totales en el partido"
              icon="refresh-cw"
              options={["0-3", "4-6", "7-9", "10+"] as CornersRange[]}
              value={cornersRange}
              onChange={setCornersRange}
              color="#FF6B6B"
              disabled={isLocked || !quinielaId}
            />
            <RangeChips
              label="Tarjetas amarillas"
              icon="square"
              options={["0-2", "3-5", "6+"] as CardsRange[]}
              value={yellowCards}
              onChange={setYellowCards}
              color={colors.warning}
              disabled={isLocked || !quinielaId}
            />
            <RangeChips
              label="Tiros a puerta (total)"
              icon="crosshair"
              options={["0-3", "4-7", "8+"] as ShotsRange[]}
              value={shots}
              onChange={setShots}
              color={colors.secondary}
              disabled={isLocked || !quinielaId}
            />
            <RangeChips
              label="Total de goles en el partido"
              icon="trending-up"
              options={["0-1", "2-3", "4+"] as GoalsRange[]}
              value={goals}
              onChange={setGoals}
              color={colors.success}
              disabled={isLocked || !quinielaId}
            />

            <Text style={[styles.sectionLabel2, { color: colors.mutedForeground }]}>POSESIÓN DOMINANTE</Text>
            <View style={styles.toggleRow}>
              <ToggleCard
                label={homeTeam.shortName} sublabel="Local domina"
                icon="home"
                selected={possession === "home"}
                onPress={() => setPossession(possession === "home" ? undefined : "home")}
                color={homeTeam.primaryColor}
                disabled={isLocked || !quinielaId}
              />
              <ToggleCard
                label="Igualada" sublabel="50/50 aprox."
                icon="minus"
                selected={possession === "draw"}
                onPress={() => setPossession(possession === "draw" ? undefined : "draw")}
                color={colors.warning}
                disabled={isLocked || !quinielaId}
              />
              <ToggleCard
                label={awayTeam.shortName} sublabel="Visitante domina"
                icon="navigation"
                selected={possession === "away"}
                onPress={() => setPossession(possession === "away" ? undefined : "away")}
                color={awayTeam.primaryColor}
                disabled={isLocked || !quinielaId}
              />
            </View>
          </>
        )}

        {/* ── SUMMARY tab ── */}
        {activeTab === "summary" && (
          <>
            {existing || (homeScore > 0 || awayScore > 0) ? (
              <PredictionSummary
                homeTeamName={homeTeam.name}
                awayTeamName={awayTeam.name}
                homeScore={homeScore}
                awayScore={awayScore}
                bothScore={bothScore}
                firstTeam={firstTeam}
                cornersRange={cornersRange}
                yellowCards={yellowCards}
                shots={shots}
                goals={goals}
                possession={possession}
                isLocked={isLocked}
                pointsEarned={existing?.pointsEarned}
              />
            ) : (
              <View style={[styles.emptyVote, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="edit-3" size={32} color={colors.mutedForeground} />
                <Text style={[styles.emptyVoteTitle, { color: colors.text }]}>Sin pronóstico aún</Text>
                <Text style={[styles.emptyVoteSub, { color: colors.mutedForeground }]}>
                  Ve a la pestaña "Pronosticar" y registra tu marcador
                </Text>
                <TouchableOpacity
                  style={[styles.goBtn, { backgroundColor: colors.primary }]}
                  onPress={() => setActiveTab("predict")}
                >
                  <Text style={[styles.goBtnText, { color: colors.primaryForeground }]}>Ir a pronosticar</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* ── Save button ── */}
      {!isLocked && !!quinielaId && activeTab !== "summary" && (
        <View style={[styles.footer, { borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom + 10, Platform.OS === "web" ? 34 : 10) }]}>
          <TouchableOpacity onPress={handleSave} disabled={saving} activeOpacity={0.85}>
            <LinearGradient
              colors={[colors.primary, colors.secondary]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={[styles.saveBtn, { borderRadius: colors.radius }]}
            >
              {saving ? (
                <ActivityIndicator color={colors.primaryForeground} />
              ) : (
                <View style={styles.saveBtnInner}>
                  <Feather name="check-circle" size={18} color={colors.primaryForeground} />
                  <Text style={[styles.saveBtnText, { color: colors.primaryForeground }]}>
                    {existing ? "Actualizar pronóstico" : "Guardar pronóstico"}
                  </Text>
                </View>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ─── Score stepper styles ─────────────────────────────────────────────────────
const ss = StyleSheet.create({
  stepWrap: { alignItems: "center", gap: 6 },
  stepBtn: { width: 48, height: 36, borderRadius: 12, borderWidth: 1.5, overflow: "hidden" },
  stepBtnInner: { flex: 1, alignItems: "center", justifyContent: "center" },
  scoreBubble: { width: 80, height: 80, borderRadius: 24, borderWidth: 2, overflow: "hidden" },
  scoreBubbleInner: { flex: 1, alignItems: "center", justifyContent: "center" },
  scoreNum: { fontSize: 38, fontFamily: "Inter_700Bold" },
});

// ─── Toggle card styles ───────────────────────────────────────────────────────
const tc = StyleSheet.create({
  card: {
    borderRadius: 16, borderWidth: 1.5, paddingVertical: 16, paddingHorizontal: 10,
    alignItems: "center", gap: 6, position: "relative",
  },
  selected: { borderWidth: 0 },
  label: { fontSize: 13, fontFamily: "Inter_700Bold", textAlign: "center" },
  sublabel: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center" },
  checkMark: {
    position: "absolute", top: 6, right: 6,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: "rgba(255,255,255,0.3)",
    alignItems: "center", justifyContent: "center",
  },
});

// ─── Range chip styles ────────────────────────────────────────────────────────
const rc = StyleSheet.create({
  wrap: { marginBottom: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  title: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  chips: { flexDirection: "row", gap: 8 },
  chip: { borderRadius: 12, paddingVertical: 11, alignItems: "center", justifyContent: "center" },
  chipText: { fontSize: 13, fontFamily: "Inter_700Bold" },
});

// ─── Prediction summary styles ────────────────────────────────────────────────
const ps = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1, overflow: "hidden", marginBottom: 16 },
  header: { overflow: "hidden" },
  headerGrad: { padding: 24, alignItems: "center", gap: 6 },
  scoreDisplay: { flexDirection: "row", alignItems: "center" },
  scoreHome: { fontSize: 52, fontFamily: "Inter_700Bold" },
  scoreAway: { fontSize: 52, fontFamily: "Inter_700Bold" },
  scoreSep: { fontSize: 36, fontFamily: "Inter_700Bold" },
  markerLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: -4 },
  ptsBadge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, marginTop: 4 },
  ptsText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  rows: { paddingHorizontal: 16, paddingVertical: 8 },
  row: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: 11, borderBottomWidth: 1,
  },
  rowLabel: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  rowValue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});

// ─── Main styles ──────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1 },
  heroBanner: {
    backgroundColor: "#0A1020",
    paddingBottom: 16,
  },
  heroColorLeft: { position: "absolute", top: 0, left: 0, bottom: 0, width: "50%", zIndex: 0 },
  heroColorRight: { position: "absolute", top: 0, right: 0, bottom: 0, width: "50%", zIndex: 0 },
  heroNav: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 16,
    paddingTop: 8, paddingBottom: 12, zIndex: 1, gap: 10,
  },
  backCircle: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center", justifyContent: "center",
  },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusPillText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  heroDate: { flex: 1, fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "right" },
  teamsRow: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 12,
    paddingBottom: 8, zIndex: 1,
  },
  heroTeam: { flex: 1, alignItems: "center", gap: 6 },
  heroTeamRight: { alignItems: "center" },
  heroTeamName: { fontSize: 13, fontFamily: "Inter_700Bold", color: "#fff", textAlign: "center" },
  heroCity: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center" },
  heroCenter: { width: 80, alignItems: "center" },
  finalScoreBox: {
    alignItems: "center", paddingHorizontal: 8, paddingVertical: 10,
    borderRadius: 16, borderWidth: 1,
  },
  finalScoreText: { fontSize: 24, fontFamily: "Inter_700Bold", color: "#fff" },
  finalScoreLabel: { fontSize: 9, fontFamily: "Inter_400Regular", marginTop: 2 },
  vsCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "rgba(255,255,255,0.2)",
  },
  vsText: { fontSize: 14, fontFamily: "Inter_700Bold", color: "rgba(255,255,255,0.7)" },
  lockedBar: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 16, paddingVertical: 8, marginHorizontal: 12,
    borderRadius: 10,
  },
  lockedText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  tabsBar: {
    flexDirection: "row", gap: 6, paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tabPill: {
    flex: 1, paddingVertical: 9, borderRadius: 20,
    alignItems: "center", backgroundColor: "transparent",
  },
  tabPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  scroll: { paddingHorizontal: 16, paddingTop: 16 },
  scoreSection: {
    borderRadius: 20, borderWidth: 1, padding: 20, marginBottom: 20,
    alignItems: "center", gap: 16,
  },
  simpleHelp: { fontSize: 13, textAlign: "center" },
  simpleChoices: { width: "100%", gap: 10 },
  simpleChoice: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16 },
  simpleChoiceText: { flex: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 1 },
  sectionLabel2: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 1, marginBottom: 10 },
  scorePickers: { flexDirection: "row", alignItems: "center", width: "100%", gap: 4 },
  pickerTeam: { flex: 1, alignItems: "center", gap: 8 },
  pickerTeamTag: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  pickerTeamTagText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  scoreDivider: { alignItems: "center", width: 70, gap: 6 },
  scoreDividerText: { fontSize: 32, fontFamily: "Inter_700Bold" },
  resultBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  resultBadgeText: { fontSize: 9, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  toggleRow: { flexDirection: "row", gap: 10, marginBottom: 18 },
  pointsInfoCard: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 8 },
  pointsInfoTitle: { fontSize: 13, fontFamily: "Inter_700Bold", marginBottom: 12 },
  pointsGrid: { gap: 8 },
  pointsRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  ptsTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, minWidth: 60, alignItems: "center" },
  ptsTagText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  ptsLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  partidoDobleBtn: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 16,
  },
  partidoDobleText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  challengesBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderRadius: 12, borderWidth: 1, padding: 12, marginBottom: 18,
  },
  challengesBannerText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  emptyVote: { borderRadius: 20, borderWidth: 1, padding: 36, alignItems: "center", gap: 12 },
  emptyVoteTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  emptyVoteSub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  goBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 20, marginTop: 4 },
  goBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1 },
  saveBtn: { paddingVertical: 17, alignItems: "center" },
  saveBtnInner: { flexDirection: "row", alignItems: "center", gap: 10 },
  saveBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
