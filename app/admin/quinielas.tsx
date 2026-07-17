import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { QuinielaStatusBadge } from "@/components/QuinielaStatusBadge";
import { PARTICIPANT_STATUS_LABELS } from "@/constants/scoring";
import type { Quiniela, QuinielaStatus } from "@/constants/types";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { copyInviteUrl, getInviteUrl } from "@/lib/invite";

const TABS: { key: QuinielaStatus | "all"; label: string }[] = [
  { key: "pendiente", label: "Pendientes" },
  { key: "activa", label: "Activas" },
  { key: "finalizada", label: "Finalizadas" },
  { key: "rechazada", label: "Rechazadas" },
];

export default function AdminQuinielasScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { users } = useAuth();
  const {
    quinielas,
    validateQuiniela,
    activateQuiniela,
    deactivateQuiniela,
    rejectQuiniela,
    updateQuinielaNotes,
    confirmParticipant,
    rejectParticipant,
  } = useApp();

  const [tab, setTab] = useState<QuinielaStatus>("pendiente");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 20, Platform.OS === "web" ? 34 : 20);

  const filtered = useMemo(
    () => quinielas.filter((q) => q.status === tab),
    [quinielas, tab],
  );

  const getUsername = (id: string) => users.find((u) => u.id === id)?.username ?? id;

  const handleActivate = (q: Quiniela) => {
    if (!q.isValidated) {
      Alert.alert("Falta validación", "Debes validar las reglas del grupo antes de activarlo.");
      return;
    }
    Alert.alert("Activar quiniela", `¿Activar "${q.name}"?`, [
      { text: "Cancelar", style: "cancel" },
      { text: "Activar", onPress: () => activateQuiniela(q.id) },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.headerBar, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Quinielas — Admin</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.tabScroll, { borderBottomColor: colors.border }]}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
            onPress={() => t.key !== "all" && setTab(t.key)}
          >
            <Text style={[styles.tabText, { color: tab === t.key ? colors.primary : colors.mutedForeground }]}>
              {t.label} ({quinielas.filter((q) => q.status === t.key).length})
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 80 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic">
        {filtered.length === 0 ? (
          <Text style={[styles.empty, { color: colors.mutedForeground }]}>No hay quinielas en este estado</Text>
        ) : (
          filtered.map((q) => (
            <View key={q.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <TouchableOpacity onPress={() => setExpandedId(expandedId === q.id ? null : q.id)}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.cardTitle, { color: colors.text }]}>{q.name}</Text>
                    <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>
                      {q.organizerName} · {q.tournamentName} · Fácil 1X2
                    </Text>
                    <TouchableOpacity
                      style={styles.inviteRow}
                      onPress={async () => {
                        const ok = await copyInviteUrl(q.code);
                        Alert.alert(ok ? "Link copiado" : "Link de invitación", getInviteUrl(q.code));
                      }}
                    >
                      <Feather name="link" size={12} color={colors.primary} />
                      <Text style={[styles.inviteText, { color: colors.primary }]} numberOfLines={1}>
                        {getInviteUrl(q.code)}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Feather name={expandedId === q.id ? "chevron-up" : "chevron-down"} size={18} color={colors.mutedForeground} />
                </View>
                <QuinielaStatusBadge quiniela={q} />
              </TouchableOpacity>

              {expandedId === q.id && (
                <View style={styles.expanded}>
                  {q.rules && (
                    <Text style={[styles.detail, { color: colors.mutedForeground }]}>Reglas: {q.rules}</Text>
                  )}
                  {q.comments && (
                    <Text style={[styles.detail, { color: colors.mutedForeground }]}>Comentarios: {q.comments}</Text>
                  )}

                  <View style={styles.actionRow}>
                    <ActionBtn label="Validar" icon="check" color="#00E676" active={q.isValidated} onPress={() => validateQuiniela(q.id)} />
                    <ActionBtn label="Activar" icon="play" color={colors.primary} onPress={() => handleActivate(q)} />
                    <ActionBtn label="Rechazar" icon="x" color="#FF4560" onPress={() => rejectQuiniela(q.id, notes[q.id])} />
                    <ActionBtn label="Desactivar" icon="pause" color={colors.warning} onPress={() => deactivateQuiniela(q.id)} />
                  </View>

                  <Text style={[styles.notesLabel, { color: colors.mutedForeground }]}>Notas internas</Text>
                  <TextInput
                    style={[styles.notesInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]}
                    placeholder="Notas para administración..."
                    placeholderTextColor={colors.mutedForeground}
                    value={notes[q.id] ?? q.adminNotes ?? ""}
                    onChangeText={(v) => setNotes({ ...notes, [q.id]: v })}
                    onBlur={() => updateQuinielaNotes(q.id, notes[q.id] ?? "")}
                    multiline
                  />

                  <Text style={[styles.participantsTitle, { color: colors.text }]}>
                    Participantes ({q.participants.length})
                  </Text>
                  {q.participants.map((p) => (
                    <View key={p.userId} style={[styles.participantRow, { borderColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.participantName, { color: colors.text }]}>{getUsername(p.userId)}</Text>
                        <Text style={[styles.participantStatus, { color: colors.mutedForeground }]}>
                          {PARTICIPANT_STATUS_LABELS[p.status]}
                        </Text>
                      </View>
                      {p.status === "pendiente" && (
                        <View style={styles.participantActions}>
                          <TouchableOpacity onPress={() => confirmParticipant(q.id, p.userId)} style={[styles.miniBtn, { backgroundColor: colors.success + "22" }]}>
                            <Feather name="check" size={14} color={colors.success} />
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => rejectParticipant(q.id, p.userId)} style={[styles.miniBtn, { backgroundColor: colors.destructive + "22" }]}>
                            <Feather name="x" size={14} color={colors.destructive} />
                          </TouchableOpacity>
                        </View>
                      )}
                      {p.status === "confirmado" && (
                        <Feather name="check-circle" size={16} color={colors.success} />
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function ActionBtn({ label, icon, color, active, onPress }: {
  label: string; icon: string; color: string; active?: boolean; onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[ab.btn, { backgroundColor: active ? color + "33" : color + "15", borderColor: color + "55" }]}
      onPress={onPress}
    >
      <Feather name={icon as any} size={14} color={color} />
      <Text style={[ab.text, { color }]}>{label}</Text>
      {active && <Feather name="check" size={10} color={color} />}
    </TouchableOpacity>
  );
}

const ab = StyleSheet.create({
  btn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  text: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, gap: 14 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  tabScroll: { borderBottomWidth: 1, maxHeight: 44 },
  tab: { paddingHorizontal: 16, paddingVertical: 12 },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  scroll: { padding: 16 },
  empty: { textAlign: "center", paddingTop: 40, fontSize: 14, fontFamily: "Inter_400Regular" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 10, gap: 8 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },
  cardSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  inviteRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  inviteText: { flex: 1, fontSize: 11, fontFamily: "Inter_600SemiBold" },
  expanded: { marginTop: 12, gap: 10 },
  detail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  notesLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", marginTop: 4 },
  notesInput: { borderWidth: 1, borderRadius: 10, padding: 10, fontSize: 12, fontFamily: "Inter_400Regular", minHeight: 60 },
  participantsTitle: { fontSize: 13, fontFamily: "Inter_700Bold", marginTop: 8 },
  participantRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1 },
  participantName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  participantStatus: { fontSize: 11, fontFamily: "Inter_400Regular" },
  participantActions: { flexDirection: "row", gap: 6 },
  miniBtn: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
});
