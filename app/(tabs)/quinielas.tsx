import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { QuinielaCard } from "@/components/QuinielaCard";
import { QuinielaStatusBadge } from "@/components/QuinielaStatusBadge";
import type { QuinielaCreateRequest, QuinielaType } from "@/constants/types";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const QUINIELA_TYPES: { value: QuinielaType; label: string }[] = [
  { value: "general", label: "General" },
  { value: "privada", label: "Privada" },
  { value: "corporativa", label: "Corporativa" },
  { value: "amigos", label: "Amigos" },
];

export default function QuinielasScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { matches, predictions, tournaments, rounds, getMyQuinielas, requestJoinQuiniela, createQuinielaRequest, getActiveRound } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 60, Platform.OS === "web" ? 34 + 84 : 60);

  const myQuinielas = getMyQuinielas();
  const activeRound = getActiveRound();

  const [joinModal, setJoinModal] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [joinError, setJoinError] = useState("");

  const [form, setForm] = useState({
    name: "",
    organizerName: user?.username ?? "",
    tournamentId: "",
    roundId: "",
    estimatedParticipants: "10",
    quinielaType: "amigos" as QuinielaType,
    rules: "",
    comments: "",
  });

  const availableRounds = rounds.filter((round) => round.tournamentId === form.tournamentId && !round.isClosed);

  const handleJoin = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setJoinError("");
    const result = await requestJoinQuiniela(code.trim());
    setLoading(false);
    if (result) {
      setJoinModal(false);
      setCode("");
      Alert.alert(
        "Solicitud enviada",
        "Tu participación quedó confirmada. Comparte el link de la quiniela para que otros entren.",
      );
    } else {
      setJoinError("Código inválido o quiniela no activa.");
    }
  };

  const handleCreate = async () => {
    if (!form.name.trim() || !form.organizerName.trim() || !form.tournamentId || !form.roundId) {
      Alert.alert("Faltan datos", "Selecciona una liga y una jornada creadas por el administrador.");
      return;
    }
    const tournament = tournaments.find((t) => t.id === form.tournamentId);
    const selectedRound = rounds.find((round) => round.id === form.roundId);
    if (!tournament || !selectedRound) return;
    setLoading(true);

    const request: QuinielaCreateRequest = {
      name: form.name.trim(),
      organizerName: form.organizerName.trim(),
      tournamentId: tournament.id,
      tournamentName: tournament.name,
      roundId: selectedRound.id,
      quinielaType: form.quinielaType,
      predictionMode: "simple",
      estimatedParticipants: parseInt(form.estimatedParticipants, 10) || 10,
      rules: form.rules.trim() || undefined,
      startDate: selectedRound.startDate,
      comments: form.comments.trim() || undefined,
    };

    await createQuinielaRequest(request);
    setLoading(false);
    setCreateModal(false);

    Alert.alert(
      "Solicitud enviada",
      "Tu grupo de pronósticos fue enviado para revisión. La participación se confirma dentro de la app.",
    );

    setForm({ ...form, name: "", rules: "", comments: "" });
  };

  function getQuinielaStats(quinielaId: string) {
    const myPreds = predictions.filter((p) => p.userId === user?.id && p.quinielaId === quinielaId);
    return { totalPts: myPreds.reduce((acc, p) => acc + (p.pointsEarned ?? 0), 0) };
  }

  const roundMatches = activeRound ? matches.filter((m) => m.roundId === activeRound.id) : [];
  const pendingQuinielas = myQuinielas.filter((q) => q.status === "pendiente" || q.status === "en_revision");

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.headerBar, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Mis Quinielas</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.muted, borderColor: colors.border }]} onPress={() => setJoinModal(true)}>
            <Feather name="link" size={15} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>Unirse</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primary }]} onPress={() => setCreateModal(true)}>
            <Feather name="plus" size={15} color={colors.primaryForeground} />
            <Text style={[styles.actionBtnText, { color: colors.primaryForeground }]}>Crear</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad }]} showsVerticalScrollIndicator={false}>
        <DisclaimerBanner />

        {pendingQuinielas.length > 0 && (
          <View style={[styles.pendingBanner, { backgroundColor: colors.warning + "18", borderColor: colors.warning + "44" }]}>
            <Feather name="clock" size={16} color={colors.warning} />
            <Text style={[styles.pendingText, { color: colors.text }]}>
              Tienes {pendingQuinielas.length} quiniela(s) en revisión
            </Text>
          </View>
        )}

        {myQuinielas.length === 0 ? (
          <View style={styles.emptyCenter}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="award" size={36} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Sin quinielas</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Crea una quiniela o solicita acceso con un código de invitación
            </Text>
            <TouchableOpacity style={[styles.createBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]} onPress={() => setCreateModal(true)}>
              <Text style={[styles.createBtnText, { color: colors.primaryForeground }]}>Crear quiniela</Text>
            </TouchableOpacity>
          </View>
        ) : (
          myQuinielas.map((q) => {
            const { totalPts } = getQuinielaStats(q.id);
            const participant = q.participants.find((p) => p.userId === user?.id);
            return (
              <View key={q.id}>
                <QuinielaStatusBadge quiniela={q} />
                {participant?.status === "pendiente" && (
                  <Text style={[styles.participantPending, { color: colors.warning }]}>
                    Participación pendiente de confirmación
                  </Text>
                )}
                <QuinielaCard
                  quiniela={q}
                  userPoints={totalPts}
                  matchCount={roundMatches.length}
                  onPress={() => router.push({ pathname: "/quiniela/[id]", params: { id: q.id } })}
                />
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Join modal */}
      <Modal visible={joinModal} animationType="slide" transparent>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Solicitar acceso</Text>
              <TouchableOpacity onPress={() => { setJoinModal(false); setCode(""); setJoinError(""); }}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
              Ingresa el código de invitación. Tu participación quedará pendiente de confirmación.
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]}
              placeholder="Ej: AMIGOS"
              placeholderTextColor={colors.mutedForeground}
              value={code}
              onChangeText={(t) => { setCode(t.toUpperCase()); setJoinError(""); }}
              autoCapitalize="characters"
              maxLength={10}
            />
            {!!joinError && <Text style={[styles.joinError, { color: colors.destructive }]}>{joinError}</Text>}
            <TouchableOpacity onPress={handleJoin} disabled={loading} style={[styles.modalBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}>
              {loading ? <ActivityIndicator color={colors.primaryForeground} /> :
                <Text style={[styles.modalBtnText, { color: colors.primaryForeground }]}>Solicitar acceso</Text>}
            </TouchableOpacity>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Create modal */}
      <Modal visible={createModal} animationType="slide" transparent>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={0}>
        <View style={styles.modalOverlay}>
          <KeyboardAwareScrollViewCompat
            contentContainerStyle={[styles.modalScroll, { paddingBottom: insets.bottom + 96 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bottomOffset={32}
          >
            <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Nueva quiniela</Text>
                <TouchableOpacity onPress={() => setCreateModal(false)}>
                  <Feather name="x" size={22} color={colors.mutedForeground} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
                Completa las reglas de tu grupo social. Los puntos, rankings e insignias son simbólicos.
              </Text>

              {[
                { key: "name", label: "Nombre de la quiniela", placeholder: "Ej: Liga de la Oficina" },
                { key: "organizerName", label: "Nombre del organizador", placeholder: "Tu nombre" },
                { key: "estimatedParticipants", label: "Participantes estimados", placeholder: "10", keyboard: "numeric" as const },
                { key: "rules", label: "Reglas del grupo (opcional)", placeholder: "Ej: un pronóstico por partido" },
                { key: "comments", label: "Comentarios adicionales", placeholder: "Detalles extra..." },
              ].map((field) => (
                <View key={field.key} style={styles.fieldWrap}>
                  <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{field.label}</Text>
                  <TextInput
                    style={[styles.fieldInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]}
                    placeholder={field.placeholder}
                    placeholderTextColor={colors.mutedForeground}
                    value={(form as Record<string, string>)[field.key]}
                    onChangeText={(v) => setForm({ ...form, [field.key]: v })}
                    keyboardType={field.keyboard}
                  />
                </View>
              ))}

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Liga</Text>
              <View style={styles.typeRow}>
                {tournaments.filter((tournament) => tournament.isActive).map((tournament) => (
                  <TouchableOpacity key={tournament.id} style={[styles.typeChip, { backgroundColor: form.tournamentId === tournament.id ? colors.primary : colors.muted, borderColor: form.tournamentId === tournament.id ? colors.primary : colors.border }]} onPress={() => setForm({ ...form, tournamentId: tournament.id, roundId: "" })}>
                    <Text style={{ color: form.tournamentId === tournament.id ? colors.primaryForeground : colors.text, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>{tournament.name} · {tournament.season}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {tournaments.filter((tournament) => tournament.isActive).length === 0 && <Text style={[styles.joinError, { color: colors.warning }]}>El administrador todavía no ha publicado ligas.</Text>}

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Jornada</Text>
              <View style={styles.typeRow}>
                {availableRounds.map((round) => <TouchableOpacity key={round.id} style={[styles.typeChip, { backgroundColor: form.roundId === round.id ? colors.secondary : colors.muted, borderColor: form.roundId === round.id ? colors.secondary : colors.border }]} onPress={() => setForm({ ...form, roundId: round.id })}><Text style={{ color: form.roundId === round.id ? colors.primaryForeground : colors.text, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>{round.name}</Text></TouchableOpacity>)}
              </View>
              {!!form.tournamentId && availableRounds.length === 0 && <Text style={[styles.joinError, { color: colors.warning }]}>Esta liga no tiene jornadas abiertas.</Text>}

              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>Tipo de grupo</Text>
              <View style={styles.typeRow}>
                {QUINIELA_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t.value}
                    style={[styles.typeChip, {
                      backgroundColor: form.quinielaType === t.value ? colors.primary : colors.muted,
                      borderColor: form.quinielaType === t.value ? colors.primary : colors.border,
                    }]}
                    onPress={() => setForm({ ...form, quinielaType: t.value })}
                  >
                    <Text style={{ color: form.quinielaType === t.value ? colors.primaryForeground : colors.text, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                onPress={handleCreate}
                disabled={loading || !form.name.trim() || !form.tournamentId || !form.roundId}
                style={[styles.modalBtn, { backgroundColor: colors.primary, borderRadius: colors.radius, opacity: !form.name.trim() || !form.tournamentId || !form.roundId ? 0.5 : 1, marginTop: 16 }]}
              >
                {loading ? <ActivityIndicator color={colors.primaryForeground} /> :
                  <Text style={[styles.modalBtnText, { color: colors.primaryForeground }]}>Enviar solicitud</Text>}
              </TouchableOpacity>
            </View>
          </KeyboardAwareScrollViewCompat>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  headerBar: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", marginBottom: 12 },
  headerActions: { flexDirection: "row", gap: 8 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  actionBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  scroll: { padding: 16, gap: 12 },
  pendingBanner: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1, marginTop: 8 },
  pendingText: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
  participantPending: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 4, marginLeft: 4 },
  emptyCenter: { alignItems: "center", paddingTop: 40, gap: 12, paddingHorizontal: 32 },
  emptyIcon: { width: 80, height: 80, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  createBtn: { paddingHorizontal: 24, paddingVertical: 13, marginTop: 8 },
  createBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalScroll: { flexGrow: 1, justifyContent: "flex-end" },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 24, gap: 10 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalSub: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  modalInput: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16, fontFamily: "Inter_600SemiBold", textAlign: "center", letterSpacing: 3 },
  fieldWrap: { gap: 4 },
  fieldLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  fieldInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  dateButton: { minHeight: 50, flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12 },
  dateText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", textTransform: "capitalize" },
  typeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  joinError: { fontSize: 12, fontFamily: "Inter_400Regular" },
  modalBtn: { paddingVertical: 15, alignItems: "center" },
  modalBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
