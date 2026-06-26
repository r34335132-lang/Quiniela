import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import type { Quiniela } from "@/constants/types";

interface QuinielaCardProps {
  quiniela: Quiniela;
  userPoints?: number;
  userRank?: number;
  matchCount?: number;
  onPress?: () => void;
}

export function QuinielaCard({ quiniela, userPoints = 0, userRank, matchCount = 0, onPress }: QuinielaCardProps) {
  const colors = useColors();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleIn = () => Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true, speed: 60 }).start();
  const handleOut = () => Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 40 }).start();

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, styles.wrapper]}>
      <TouchableOpacity onPress={onPress} onPressIn={handleIn} onPressOut={handleOut} activeOpacity={1}>
        <LinearGradient
          colors={[colors.secondary + "30", colors.primary + "18", colors.card]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[styles.card, { borderRadius: colors.radius + 4, borderColor: colors.border }]}
        >
          {/* Top accent line */}
          <LinearGradient
            colors={[colors.secondary, colors.primary]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.topStrip}
          />

          <View style={styles.body}>
            {/* Icon + title */}
            <View style={styles.titleRow}>
              <LinearGradient
                colors={[colors.secondary + "44", colors.primary + "33"]}
                style={[styles.iconBg, { borderRadius: 14 }]}
              >
                <Feather name="award" size={22} color={colors.secondary} />
              </LinearGradient>
              <View style={styles.titleInfo}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{quiniela.name}</Text>
                <Text style={[styles.code, { color: colors.mutedForeground }]}>
                  Código: <Text style={{ color: colors.primary, fontFamily: "Inter_700Bold" }}>{quiniela.code}</Text>
                  {"  ·  "}{quiniela.participants.filter((p) => p.status === "confirmado").length} jugadores
                </Text>
              </View>
              <View style={[styles.chevron, { backgroundColor: colors.muted }]}>
                <Feather name="chevron-right" size={16} color={colors.primary} />
              </View>
            </View>

            {/* Stats */}
            <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
              <View style={styles.stat}>
                <Text style={[styles.statVal, { color: colors.primary }]}>{userPoints}</Text>
                <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Mis pts</Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.stat}>
                <Text style={[styles.statVal, { color: colors.text }]}>
                  {userRank !== undefined ? `#${userRank}` : "—"}
                </Text>
                <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Posición</Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.stat}>
                <Text style={[styles.statVal, { color: colors.text }]}>{matchCount}</Text>
                <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Partidos</Text>
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <View style={styles.stat}>
                <Text style={[styles.statVal, { color: colors.text }]}>{quiniela.participants.filter((p) => p.status === "confirmado").length}</Text>
                <Text style={[styles.statLbl, { color: colors.mutedForeground }]}>Jugadores</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 12 },
  card: { borderWidth: 1, overflow: "hidden" },
  topStrip: { height: 3 },
  body: { padding: 16, gap: 14 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBg: { width: 46, height: 46, alignItems: "center", justifyContent: "center" },
  titleInfo: { flex: 1 },
  name: { fontSize: 16, fontFamily: "Inter_700Bold" },
  code: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  chevron: {
    width: 30, height: 30, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
  statsRow: {
    flexDirection: "row", justifyContent: "space-around",
    borderTopWidth: 1, paddingTop: 14,
  },
  stat: { flex: 1, alignItems: "center", gap: 3 },
  statVal: { fontSize: 18, fontFamily: "Inter_700Bold" },
  statLbl: { fontSize: 10, fontFamily: "Inter_400Regular" },
  divider: { width: 1, height: "100%" },
});
