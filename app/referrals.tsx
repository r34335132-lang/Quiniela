import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Platform, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function ReferralsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { referrals, referralConfig } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const myReferrals = referrals.filter((r) => r.referrerId === user?.id);

  const handleShare = () => {
    if (!user?.referralCode) return;
    Share.share({
      message: `¡Únete a Quiniela Deportiva! Usa mi código de referido: ${user.referralCode}. Sin pagos dentro de la app — solo pronósticos y diversión.`,
    });
  };

  if (!referralConfig.isActive) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background, paddingTop: topPad + 60, alignItems: "center" }]}>
        <Text style={{ color: colors.mutedForeground }}>Programa de referidos no activo</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={{ color: colors.primary }}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Referidos</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.codeBox, { backgroundColor: colors.primary + "18", borderColor: colors.primary + "44" }]}>
          <Text style={[styles.codeLabel, { color: colors.mutedForeground }]}>Tu código</Text>
          <Text style={[styles.code, { color: colors.primary }]}>{user?.referralCode}</Text>
          <TouchableOpacity style={[styles.shareBtn, { backgroundColor: colors.primary }]} onPress={handleShare}>
            <Feather name="share-2" size={16} color={colors.primaryForeground} />
            <Text style={[styles.shareText, { color: colors.primaryForeground }]}>Invitar amigos</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.info, { color: colors.mutedForeground }]}>
          Cuando un referido se confirma manualmente, puedes recibir puntos VIP, participación en rifa, insignia o descuento administrado fuera de la app. No se maneja dinero dentro de la app.
        </Text>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Mis referidos ({myReferrals.length})</Text>
        {myReferrals.length === 0 ? (
          <Text style={[styles.empty, { color: colors.mutedForeground }]}>Aún no tienes referidos confirmados</Text>
        ) : (
          myReferrals.map((r) => (
            <View key={r.id} style={[styles.refRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.refName, { color: colors.text }]}>{r.referredUsername ?? r.referredUserId}</Text>
              <Text style={[styles.refStatus, { color: r.status === "confirmado" ? colors.success : colors.warning }]}>{r.status}</Text>
              {r.rewardDescription && <Text style={[styles.refReward, { color: colors.mutedForeground }]}>{r.rewardDescription}</Text>}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  scroll: { padding: 16, gap: 12 },
  codeBox: { borderRadius: 16, borderWidth: 1, padding: 24, alignItems: "center", gap: 8 },
  codeLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  code: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: 3 },
  shareBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10, marginTop: 8 },
  shareText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  info: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", marginTop: 8 },
  empty: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", paddingVertical: 20 },
  refRow: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 4 },
  refName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  refStatus: { fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
  refReward: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
