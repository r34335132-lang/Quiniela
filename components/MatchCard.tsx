import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import type { Match, Prediction, Team } from "@/constants/types";
import { TeamIcon } from "./TeamIcon";

interface MatchCardProps {
  match: Match;
  homeTeam: Team;
  awayTeam: Team;
  prediction?: Prediction;
  onPress?: () => void;
  compact?: boolean;
}

export function MatchCard({ match, homeTeam, awayTeam, prediction, onPress, compact }: MatchCardProps) {
  const colors = useColors();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () =>
    Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true, speed: 60 }).start();
  const handlePressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 40 }).start();

  const isFinished = match.status === "finished";
  const isLive = match.status === "live";
  const hasPred = !!prediction;
  const pts = prediction?.pointsEarned;

  const iconSize = compact ? 38 : 52;

  const resultText = isFinished
    ? homeTeam.id === match.homeTeamId && (match.homeScore ?? 0) > (match.awayScore ?? 0)
      ? "GANÓ " + homeTeam.shortName
      : (match.awayScore ?? 0) > (match.homeScore ?? 0)
        ? "GANÓ " + awayTeam.shortName
        : "EMPATE"
    : null;

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius + 2 }]}>
          {/* Team color accent strips at top */}
          <View style={styles.accentStrip}>
            <LinearGradient
              colors={[homeTeam.primaryColor + "BB", homeTeam.primaryColor + "00"]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.accentLeft}
            />
            <LinearGradient
              colors={[awayTeam.primaryColor + "00", awayTeam.primaryColor + "BB"]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.accentRight}
            />
          </View>

          {/* Status row */}
          <View style={styles.statusRow}>
            {isLive ? (
              <View style={[styles.livePill, { backgroundColor: "#FF456022" }]}>
                <View style={[styles.liveDot]} />
                <Text style={[styles.livePillText, { color: "#FF4560" }]}>EN VIVO</Text>
              </View>
            ) : isFinished ? (
              <View style={[styles.livePill, { backgroundColor: colors.muted }]}>
                <Text style={[styles.livePillText, { color: colors.mutedForeground }]}>FINALIZADO</Text>
              </View>
            ) : (
              <View style={[styles.livePill, { backgroundColor: colors.muted }]}>
                <Text style={[styles.livePillText, { color: colors.mutedForeground }]}>PRÓXIMO</Text>
              </View>
            )}
            <Text style={[styles.dateText, { color: colors.mutedForeground }]}>
              {match.date}  {match.time}
            </Text>
          </View>

          {/* Teams + score */}
          <View style={styles.teamsRow}>
            {/* Home */}
            <View style={styles.teamCol}>
              <View style={[styles.teamIconWrap, { backgroundColor: homeTeam.primaryColor + "18", borderColor: homeTeam.primaryColor + "44" }]}>
                <TeamIcon team={homeTeam} size={iconSize} />
              </View>
              <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
                {homeTeam.shortName}
              </Text>
              {!compact && (
                <Text style={[styles.teamCity, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {homeTeam.city}
                </Text>
              )}
            </View>

            {/* Center */}
            <View style={styles.centerCol}>
              {isFinished || isLive ? (
                <View style={styles.scoreWrap}>
                  <Text style={[styles.scoreText, { color: colors.text }]}>
                    {match.homeScore ?? 0}
                  </Text>
                  <Text style={[styles.scoreSep, { color: colors.mutedForeground }]}>-</Text>
                  <Text style={[styles.scoreText, { color: colors.text }]}>
                    {match.awayScore ?? 0}
                  </Text>
                </View>
              ) : (
                <View style={[styles.vsBox, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                  <Text style={[styles.vsText, { color: colors.mutedForeground }]}>VS</Text>
                </View>
              )}
              {resultText && (
                <Text style={[styles.resultText, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {resultText}
                </Text>
              )}
            </View>

            {/* Away */}
            <View style={styles.teamCol}>
              <View style={[styles.teamIconWrap, { backgroundColor: awayTeam.primaryColor + "18", borderColor: awayTeam.primaryColor + "44" }]}>
                <TeamIcon team={awayTeam} size={iconSize} />
              </View>
              <Text style={[styles.teamName, { color: colors.text }]} numberOfLines={1}>
                {awayTeam.shortName}
              </Text>
              {!compact && (
                <Text style={[styles.teamCity, { color: colors.mutedForeground }]} numberOfLines={1}>
                  {awayTeam.city}
                </Text>
              )}
            </View>
          </View>

          {/* Prediction strip */}
          {hasPred && (
            <LinearGradient
              colors={[colors.primary + "18", colors.secondary + "12"]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={[styles.predStrip, { borderTopColor: colors.border }]}
            >
              <View style={styles.predLeft}>
                <Feather name="target" size={13} color={colors.primary} />
                <Text style={[styles.predLabel, { color: colors.mutedForeground }]}>Tu pronóstico</Text>
                <View style={[styles.predScorePill, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "44" }]}>
                  <Text style={[styles.predScoreText, { color: colors.primary }]}>
                    {prediction.homeScore ?? "?"} - {prediction.awayScore ?? "?"}
                  </Text>
                </View>
              </View>
              {pts !== undefined && pts !== null && (
                <View style={[styles.ptsBadge, { backgroundColor: pts > 0 ? "#00E67622" : colors.muted }]}>
                  <Text style={[styles.ptsText, { color: pts > 0 ? "#00E676" : colors.mutedForeground }]}>
                    {pts > 0 ? "+" : ""}{pts} pts
                  </Text>
                </View>
              )}
              {!prediction.isCalculated && (
                <View style={[styles.ptsBadge, { backgroundColor: colors.warning + "22" }]}>
                  <Text style={[styles.ptsText, { color: colors.warning }]}>Pendiente</Text>
                </View>
              )}
            </LinearGradient>
          )}

          {/* Tap hint */}
          {!hasPred && !isFinished && !isLive && (
            <View style={[styles.tapHint, { borderTopColor: colors.border }]}>
              <Text style={[styles.tapHintText, { color: colors.primary }]}>Toca para pronosticar →</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  card: { borderWidth: 1, overflow: "hidden" },
  accentStrip: { height: 3, flexDirection: "row" },
  accentLeft: { flex: 1 },
  accentRight: { flex: 1 },
  statusRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4,
  },
  livePill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FF4560" },
  livePillText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5 },
  dateText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  teamsRow: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 14, paddingVertical: 16,
  },
  teamCol: { flex: 1, alignItems: "center", gap: 7 },
  teamIconWrap: { borderRadius: 18, borderWidth: 1.5, padding: 6 },
  teamName: { fontSize: 12, fontFamily: "Inter_700Bold", textAlign: "center" },
  teamCity: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center" },
  centerCol: { width: 90, alignItems: "center", gap: 6 },
  scoreWrap: { flexDirection: "row", alignItems: "center", gap: 4 },
  scoreText: { fontSize: 30, fontFamily: "Inter_700Bold" },
  scoreSep: { fontSize: 22, fontFamily: "Inter_400Regular" },
  vsBox: {
    width: 52, height: 36, borderRadius: 12, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  vsText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  resultText: { fontSize: 9, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5, textAlign: "center" },
  predStrip: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1,
  },
  predLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  predLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  predScorePill: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1,
  },
  predScoreText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  ptsBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  ptsText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  tapHint: {
    paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: 1, alignItems: "center",
  },
  tapHintText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
