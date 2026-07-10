import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React from "react";
import {
  Alert,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { BADGES } from "@/constants/scoring";
import { LEGAL_DOCUMENT_URL } from "@/constants/legal";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout, deleteAccount } = useAuth();
  const { predictions } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 60, Platform.OS === "web" ? 34 + 84 : 60);

  const myPreds = predictions.filter((p) => p.userId === user?.id);
  const calculated = myPreds.filter((p) => p.isCalculated);
  const accuracy =
    calculated.length > 0
      ? Math.round(
          (calculated.filter((p) => (p.pointsEarned ?? 0) > 0).length / calculated.length) * 100,
        )
      : 0;

  const handleLogout = () => {
    Alert.alert("Cerrar sesión", "¿Estás seguro?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Salir", style: "destructive", onPress: () => logout() },
    ]);
  };

  const handleDeleteAccount = () => Alert.alert("Eliminar mi cuenta", "Esta acción es permanente y eliminará tus datos asociados.", [
    { text: "Cancelar", style: "cancel" },
    { text: "Eliminar definitivamente", style: "destructive", onPress: () => deleteAccount().catch(() => Alert.alert("No se pudo eliminar", "Inténtalo nuevamente.")) },
  ]);

  const badgeList = Object.values(BADGES);

  const initials = user?.username.slice(0, 2).toUpperCase() ?? "U";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topPad + 16, paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
      >
        <LinearGradient
          colors={[colors.primary + "22", colors.secondary + "11", "transparent"]}
          style={styles.headerGlow}
        />

        <View style={styles.avatarSection}>
          <LinearGradient
            colors={[colors.primary, colors.secondary]}
            style={[styles.avatarCircle, { borderRadius: 40 }]}
          >
            <Text style={styles.avatarInitials}>{initials}</Text>
          </LinearGradient>
          <Text style={[styles.username, { color: colors.text }]}>{user?.username}</Text>
          <Text style={[styles.email, { color: colors.mutedForeground }]}>{user?.email}</Text>
          {user?.role === "administrador" && (
            <View style={[styles.roleBadge, { backgroundColor: colors.warning + "22" }]}>
              <Feather name="shield" size={12} color={colors.warning} />
              <Text style={[styles.roleText, { color: colors.warning }]}>Administrador</Text>
            </View>
          )}
        </View>

        <View style={styles.statsGrid}>
          {[
            { label: "Puntos totales", value: user?.totalPoints ?? 0, color: colors.primary },
            { label: "Esta semana", value: user?.weeklyPoints ?? 0, color: colors.secondary },
            { label: "Pronósticos", value: user?.totalPredictions ?? 0, color: colors.text },
            { label: "Precisión", value: `${accuracy}%`, color: colors.success },
          ].map((stat) => (
            <View
              key={stat.label}
              style={[styles.statBox, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{stat.label}</Text>
            </View>
          ))}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Explorar</Text>
        <View style={styles.linkGrid}>
          {[
            { route: "/stats", icon: "bar-chart-2", label: "Estadísticas", color: colors.primary },
            { route: "/mini-leagues", icon: "users", label: "Mini ligas", color: colors.secondary },
            { route: "/achievements", icon: "award", label: "Logros", color: colors.warning },
            { route: "/referrals", icon: "share-2", label: "Referidos", color: colors.success },
            { route: "/reto-perfecto", icon: "target", label: "Reto Perfecto", color: "#FFD700" },
            { route: "/notifications", icon: "bell", label: "Notificaciones", color: colors.live ?? "#FF4560" },
          ].map((item) => (
            <TouchableOpacity
              key={item.route}
              style={[styles.linkBox, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push(item.route as any)}
            >
              <Feather name={item.icon as any} size={20} color={item.color} />
              <Text style={[styles.linkLabel, { color: colors.text }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {user?.referralCode && (
          <View style={[styles.referralBox, { backgroundColor: colors.primary + "14", borderColor: colors.primary + "44" }]}>
            <Text style={[styles.referralLabel, { color: colors.mutedForeground }]}>Tu código de referido</Text>
            <Text style={[styles.referralCode, { color: colors.primary }]}>{user.referralCode}</Text>
          </View>
        )}

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Insignias</Text>
        <View style={styles.badgeGrid}>
          {badgeList.map((badge) => {
            const earned = user?.badges.includes(badge.id) ?? false;
            return (
              <View
                key={badge.id}
                style={[
                  styles.badgeBox,
                  {
                    backgroundColor: earned ? colors.primary + "18" : colors.card,
                    borderColor: earned ? colors.primary + "55" : colors.border,
                  },
                ]}
              >
                <Feather
                  name={badge.icon as any}
                  size={22}
                  color={earned ? colors.primary : colors.mutedForeground}
                />
                <Text style={[styles.badgeName, { color: earned ? colors.text : colors.mutedForeground }]}>
                  {badge.name}
                </Text>
              </View>
            );
          })}
        </View>

        {user?.role === "administrador" && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Administración</Text>
            <TouchableOpacity
              style={[styles.adminBtn, { backgroundColor: colors.warning + "18", borderColor: colors.warning + "44" }]}
              onPress={() => router.push("/admin/index" as any)}
            >
              <Feather name="settings" size={20} color={colors.warning} />
              <View style={styles.adminBtnInfo}>
                <Text style={[styles.adminBtnTitle, { color: colors.text }]}>Panel de administrador</Text>
                <Text style={[styles.adminBtnSub, { color: colors.mutedForeground }]}>
                  Gestionar partidos, resultados y jornadas
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          </>
        )}

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Pronósticos recientes</Text>
        {myPreds.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Aún no has hecho pronósticos
            </Text>
          </View>
        ) : (
          myPreds.slice(-5).reverse().map((p) => (
            <View key={p.id} style={[styles.historyRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.historyInfo}>
                <Text style={[styles.historyPred, { color: colors.text }]}>
                  {p.homeScore ?? "?"} - {p.awayScore ?? "?"}
                </Text>
                <Text style={[styles.historyDate, { color: colors.mutedForeground }]}>
                  {new Date(p.createdAt).toLocaleDateString("es-MX")}
                </Text>
              </View>
              {p.isCalculated && (
                <View style={[styles.ptsBadge, { backgroundColor: (p.pointsEarned ?? 0) > 0 ? colors.successDim : colors.muted }]}>
                  <Text style={[styles.ptsText, { color: (p.pointsEarned ?? 0) > 0 ? colors.success : colors.mutedForeground }]}>
                    +{p.pointsEarned ?? 0} pts
                  </Text>
                </View>
              )}
            </View>
          ))
        )}

        <View style={[styles.legalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.legalText, { color: colors.mutedForeground }]}>
            Esta aplicación es una plataforma independiente de quinielas deportivas y predicciones sociales.
            No está afiliada, patrocinada ni respaldada por la Liga MX, sus clubes, jugadores, marcas deportivas
            u organizaciones oficiales. Los nombres de equipos se utilizan únicamente con fines descriptivos.
            Todos los elementos gráficos son diseños originales creados específicamente para esta plataforma.
          </Text>
        </View>

        <View style={styles.legalLinks}>
          <TouchableOpacity onPress={() => Linking.openURL(LEGAL_DOCUMENT_URL)}><Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>Términos, privacidad y aviso legal</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/legal" as any)}><Text style={{ color: colors.primary }}>Reglas y aviso legal</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/privacy" as any)}><Text style={{ color: colors.primary }}>Política de privacidad</Text></TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: colors.destructive + "55" }]}
          onPress={handleLogout}
        >
          <Feather name="log-out" size={18} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive }]}>Cerrar sesión</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.logoutBtn, { borderColor: colors.destructive + "55" }]} onPress={handleDeleteAccount}>
          <Feather name="trash-2" size={18} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive }]}>Eliminar mi cuenta</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16 },
  headerGlow: { position: "absolute", top: 0, left: -100, right: -100, height: 300 },
  avatarSection: { alignItems: "center", marginBottom: 28, gap: 8 },
  avatarCircle: { width: 80, height: 80, alignItems: "center", justifyContent: "center" },
  avatarInitials: { fontSize: 28, fontFamily: "Inter_700Bold", color: "#fff" },
  username: { fontSize: 22, fontFamily: "Inter_700Bold" },
  email: { fontSize: 13, fontFamily: "Inter_400Regular" },
  roleBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginTop: 4 },
  roleText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 24 },
  statBox: { flex: 1, minWidth: "45%", borderRadius: 14, borderWidth: 1, padding: 16, alignItems: "center", gap: 4 },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", textAlign: "center" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 12 },
  linkGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 24 },
  linkBox: { width: "30%", borderRadius: 12, borderWidth: 1, padding: 14, alignItems: "center", gap: 6 },
  linkLabel: { fontSize: 10, fontFamily: "Inter_500Medium", textAlign: "center" },
  referralBox: { borderRadius: 12, borderWidth: 1, padding: 14, alignItems: "center", marginBottom: 24, gap: 4 },
  referralLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  referralCode: { fontSize: 20, fontFamily: "Inter_700Bold", letterSpacing: 2 },
  badgeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 24 },
  badgeBox: { width: "30%", borderRadius: 12, borderWidth: 1, padding: 14, alignItems: "center", gap: 6 },
  badgeName: { fontSize: 10, fontFamily: "Inter_500Medium", textAlign: "center" },
  adminBtn: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 24,
  },
  adminBtnInfo: { flex: 1 },
  adminBtnTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  adminBtnSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  emptyBox: { borderRadius: 14, borderWidth: 1, padding: 24, alignItems: "center", marginBottom: 16 },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  historyRow: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 10, borderWidth: 1, padding: 12, marginBottom: 8,
  },
  historyInfo: { flex: 1 },
  historyPred: { fontSize: 15, fontFamily: "Inter_700Bold" },
  historyDate: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  ptsBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  ptsText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  legalBox: { borderRadius: 12, borderWidth: 1, padding: 14, marginBottom: 16, marginTop: 8 },
  legalText: { fontSize: 10, fontFamily: "Inter_400Regular", lineHeight: 16, textAlign: "center" },
  legalLinks: { gap: 12, alignItems: "center", marginBottom: 18 },
  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, borderWidth: 1, borderRadius: 14, paddingVertical: 14, marginBottom: 8,
  },
  logoutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
