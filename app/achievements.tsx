import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BADGES } from "@/constants/scoring";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function AchievementsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);

  const earned = Object.values(BADGES).filter((b) => user?.badges.includes(b.id));
  const locked = Object.values(BADGES).filter((b) => !user?.badges.includes(b.id));

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Logros e insignias</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={[styles.count, { color: colors.primary }]}>{earned.length}/{Object.keys(BADGES).length} desbloqueadas</Text>

        <Text style={[styles.section, { color: colors.text }]}>Desbloqueadas</Text>
        {earned.map((b) => (
          <View key={b.id} style={[styles.badge, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "55" }]}>
            <Feather name={b.icon as any} size={24} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.badgeName, { color: colors.text }]}>{b.name}</Text>
              <Text style={[styles.badgeDesc, { color: colors.mutedForeground }]}>{b.description}</Text>
            </View>
          </View>
        ))}

        <Text style={[styles.section, { color: colors.text, marginTop: 16 }]}>Por desbloquear</Text>
        {locked.map((b) => (
          <View key={b.id} style={[styles.badge, { backgroundColor: colors.card, borderColor: colors.border, opacity: 0.6 }]}>
            <Feather name="lock" size={24} color={colors.mutedForeground} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.badgeName, { color: colors.mutedForeground }]}>{b.name}</Text>
              <Text style={[styles.badgeDesc, { color: colors.mutedForeground }]}>{b.description}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  scroll: { padding: 16 },
  count: { fontSize: 14, fontFamily: "Inter_700Bold", textAlign: "center", marginBottom: 16 },
  section: { fontSize: 14, fontFamily: "Inter_700Bold", marginBottom: 10 },
  badge: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 8 },
  badgeName: { fontSize: 14, fontFamily: "Inter_700Bold" },
  badgeDesc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
});
