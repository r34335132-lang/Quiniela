import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

import { QuinielaCard } from "@/components/QuinielaCard";
import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function QuinielasScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { matches, predictions, tournaments, getMyQuinielas, joinQuiniela, createQuiniela, getActiveRound } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 60, Platform.OS === "web" ? 34 + 84 : 60);

  const myQuinielas = getMyQuinielas();
  const activeRound = getActiveRound();

  const [joinModal, setJoinModal] = useState(false);
  const [createModal, setCreateModal] = useState(false);
  const [code, setCode] = useState("");
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(false);
  const [joinError, setJoinError] = useState("");

  const handleJoin = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setJoinError("");
    const result = await joinQuiniela(code.trim());
    setLoading(false);
    if (result) {
      setJoinModal(false);
      setCode("");
      Alert.alert("¡Listo!", `Te uniste a "${result.name}"`);
    } else {
      setJoinError("Código inválido. Verifica e intenta de nuevo.");
    }
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setLoading(true);
    const activeTournament = tournaments.find((t) => t.isActive);
    const q = await createQuiniela(newName.trim(), activeTournament?.id ?? "tr1");
    setLoading(false);
    setCreateModal(false);
    setNewName("");
    Alert.alert("¡Quiniela creada!", `Código para invitar: ${q.code}`);
  };

  function getQuinielaStats(quinielaId: string) {
    const myPreds = predictions.filter((p) => p.userId === user?.id && p.quinielaId === quinielaId);
    const totalPts = myPreds.reduce((acc, p) => acc + (p.pointsEarned ?? 0), 0);
    return { totalPts };
  }

  const roundMatches = activeRound ? matches.filter((m) => m.roundId === activeRound.id) : [];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.headerBar, { paddingTop: topPad + 16, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Mis Quinielas</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
            onPress={() => setJoinModal(true)}
          >
            <Feather name="link" size={15} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>Unirse</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
            onPress={() => setCreateModal(true)}
          >
            <Feather name="plus" size={15} color={colors.primaryForeground} />
            <Text style={[styles.actionBtnText, { color: colors.primaryForeground }]}>Crear</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        {myQuinielas.length === 0 ? (
          <View style={styles.emptyCenter}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="award" size={36} color={colors.mutedForeground} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Sin quinielas</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Crea una nueva quiniela o únete con el código de un amigo
            </Text>
            <TouchableOpacity
              style={[styles.createBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
              onPress={() => setCreateModal(true)}
            >
              <Text style={[styles.createBtnText, { color: colors.primaryForeground }]}>Crear quiniela</Text>
            </TouchableOpacity>
          </View>
        ) : (
          myQuinielas.map((q) => {
            const { totalPts } = getQuinielaStats(q.id);
            return (
              <QuinielaCard
                key={q.id}
                quiniela={q}
                userPoints={totalPts}
                matchCount={roundMatches.length}
                onPress={() => router.push({ pathname: "/quiniela/[id]", params: { id: q.id } })}
              />
            );
          })
        )}
      </ScrollView>

      <Modal visible={joinModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Unirse a quiniela</Text>
              <TouchableOpacity onPress={() => { setJoinModal(false); setCode(""); setJoinError(""); }}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
              Ingresa el código que te compartió el creador de la quiniela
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
            {!!joinError && (
              <Text style={[styles.joinError, { color: colors.destructive }]}>{joinError}</Text>
            )}
            <TouchableOpacity
              onPress={handleJoin}
              disabled={loading}
              style={[styles.modalBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
            >
              {loading ? <ActivityIndicator color={colors.primaryForeground} /> :
                <Text style={[styles.modalBtnText, { color: colors.primaryForeground }]}>Unirse</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={createModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Nueva quiniela</Text>
              <TouchableOpacity onPress={() => { setCreateModal(false); setNewName(""); }}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalSub, { color: colors.mutedForeground }]}>
              Dale un nombre a tu quiniela. Se generará un código único para invitar amigos.
            </Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]}
              placeholder="Nombre de la quiniela"
              placeholderTextColor={colors.mutedForeground}
              value={newName}
              onChangeText={setNewName}
              maxLength={40}
            />
            <TouchableOpacity
              onPress={handleCreate}
              disabled={loading || !newName.trim()}
              style={[styles.modalBtn, { backgroundColor: colors.primary, borderRadius: colors.radius, opacity: !newName.trim() ? 0.5 : 1 }]}
            >
              {loading ? <ActivityIndicator color={colors.primaryForeground} /> :
                <Text style={[styles.modalBtnText, { color: colors.primaryForeground }]}>Crear</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBar: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 24, fontFamily: "Inter_700Bold", marginBottom: 12 },
  headerActions: { flexDirection: "row", gap: 8 },
  actionBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, borderWidth: 1,
  },
  actionBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  scroll: { padding: 16 },
  emptyCenter: { alignItems: "center", paddingTop: 60, gap: 12, paddingHorizontal: 32 },
  emptyIcon: { width: 80, height: 80, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, marginBottom: 8 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  createBtn: { paddingHorizontal: 24, paddingVertical: 13, marginTop: 8 },
  createBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, padding: 24, gap: 14 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  modalSub: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  modalInput: {
    borderWidth: 1, borderRadius: 12, padding: 14,
    fontSize: 16, fontFamily: "Inter_600SemiBold", textAlign: "center", letterSpacing: 3,
  },
  joinError: { fontSize: 12, fontFamily: "Inter_400Regular" },
  modalBtn: { paddingVertical: 15, alignItems: "center" },
  modalBtnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
