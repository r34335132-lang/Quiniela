import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

const NOTIF_ICONS: Record<string, string> = {
  jornada_iniciada: "play",
  pronosticos_pendientes: "clock",
  partido_doble_hoy: "star",
  gol_de_oro_publicado: "zap",
  subiste_posicion: "trending-up",
  bajaste_posicion: "trending-down",
  te_rebasaron: "user-minus",
  resultado_cargado: "check-circle",
  puntos_actualizados: "refresh-cw",
  insignia_ganada: "award",
  quiniela_disponible: "plus-circle",
  quiniela_aprobada: "check",
  participacion_confirmada: "user-check",
};

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { getMyNotifications, markNotificationRead } = useApp();
  const notifications = getMyNotifications();
  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Notificaciones</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        {notifications.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="bell-off" size={32} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Sin notificaciones</Text>
          </View>
        ) : (
          notifications.map((n) => (
            <TouchableOpacity
              key={n.id}
              style={[styles.notif, {
                backgroundColor: n.isRead ? colors.card : colors.primary + "12",
                borderColor: n.isRead ? colors.border : colors.primary + "33",
              }]}
              onPress={() => markNotificationRead(n.id)}
            >
              <View style={[styles.iconWrap, { backgroundColor: colors.primary + "22" }]}>
                <Feather name={(NOTIF_ICONS[n.type] ?? "bell") as any} size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.notifTitle, { color: colors.text }]}>{n.title}</Text>
                <Text style={[styles.notifBody, { color: colors.mutedForeground }]}>{n.body}</Text>
                <Text style={[styles.notifDate, { color: colors.mutedForeground }]}>
                  {new Date(n.createdAt).toLocaleString("es-MX")}
                </Text>
              </View>
              {!n.isRead && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
            </TouchableOpacity>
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
  scroll: { padding: 16, gap: 8 },
  empty: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  notif: { flexDirection: "row", alignItems: "flex-start", gap: 12, borderRadius: 12, borderWidth: 1, padding: 14 },
  iconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  notifTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  notifBody: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2, lineHeight: 17 },
  notifDate: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 4 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
});
