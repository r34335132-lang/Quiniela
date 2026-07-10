import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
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

import { RETO_PERFECTO_DISCLAIMER } from "@/constants/legal";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";

export default function AdminPrizesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { quinielas, rounds, surprisePrizes, retoPerfecto, addSurprisePrize, setRetoPerfecto, getActiveRound } = useApp();

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottomPad = Math.max(insets.bottom + 20, Platform.OS === "web" ? 34 : 20);
  const activeRound = getActiveRound();

  const [prizeTitle, setPrizeTitle] = useState("");
  const [prizeDesc, setPrizeDesc] = useState("");
  const [sponsor, setSponsor] = useState("");
  const [retoDesc, setRetoDesc] = useState("");
  const [retoAccumulated, setRetoAccumulated] = useState(false);

  const activeQuiniela = quinielas.find((q) => q.status === "activa");

  const handleAddPrize = async () => {
    if (!prizeTitle.trim() || !activeQuiniela) return;
    await addSurprisePrize({
      quinielaId: activeQuiniela.id,
      roundId: activeRound?.id,
      title: prizeTitle.trim(),
      description: prizeDesc.trim() || undefined,
      sponsorName: sponsor.trim() || undefined,
      isAwarded: false,
    });
    Alert.alert("Reconocimiento publicado", "El reconocimiento simbólico fue publicado para la jornada.");
    setPrizeTitle("");
    setPrizeDesc("");
    setSponsor("");
  };

  const handleRetoPerfecto = async () => {
    if (!activeQuiniela || !activeRound) return;
    await setRetoPerfecto({
      quinielaId: activeQuiniela.id,
      roundId: activeRound.id,
      isAccumulated: retoAccumulated,
      prizeDescription: retoDesc.trim() || undefined,
    });
    Alert.alert("Reto Perfecto actualizado");
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.headerBar, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Reconocimientos — Admin</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 80 }]} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic">
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>⭐ Reconocimiento de jornada</Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            Playera, balón, cena, reconocimiento de patrocinador, etc.
          </Text>
          <TextInput style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]} placeholder="Título del reconocimiento" placeholderTextColor={colors.mutedForeground} value={prizeTitle} onChangeText={setPrizeTitle} />
          <TextInput style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]} placeholder="Descripción" placeholderTextColor={colors.mutedForeground} value={prizeDesc} onChangeText={setPrizeDesc} />
          <TextInput style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]} placeholder="Patrocinador (opcional)" placeholderTextColor={colors.mutedForeground} value={sponsor} onChangeText={setSponsor} />
          <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={handleAddPrize}>
            <Text style={[styles.btnText, { color: colors.primaryForeground }]}>Publicar reconocimiento</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>🏆 Reto Perfecto</Text>
          <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>{RETO_PERFECTO_DISCLAIMER}</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]} placeholder="Descripción del reconocimiento simbólico" placeholderTextColor={colors.mutedForeground} value={retoDesc} onChangeText={setRetoDesc} />
          <TouchableOpacity
            style={[styles.toggleRow, { borderColor: colors.border }]}
            onPress={() => setRetoAccumulated(!retoAccumulated)}
          >
            <Feather name={retoAccumulated ? "check-square" : "square"} size={18} color={colors.primary} />
            <Text style={[styles.toggleText, { color: colors.text }]}>Destacar como reconocimiento de la jornada</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btn, { backgroundColor: colors.secondary }]} onPress={handleRetoPerfecto}>
            <Text style={[styles.btnText, { color: "#fff" }]}>Actualizar Reto Perfecto</Text>
          </TouchableOpacity>
        </View>

        {surprisePrizes.length > 0 && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Reconocimientos publicados</Text>
            {surprisePrizes.map((p) => (
              <View key={p.id} style={[styles.prizeRow, { borderColor: colors.border }]}>
                <Text style={[styles.prizeTitle, { color: colors.text }]}>{p.title}</Text>
                {p.sponsorName && <Text style={[styles.prizeSub, { color: colors.mutedForeground }]}>Patrocinador: {p.sponsorName}</Text>}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, gap: 14 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  scroll: { padding: 16, gap: 16 },
  section: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  sectionSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  disclaimer: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 16 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  btn: { paddingVertical: 14, borderRadius: 10, alignItems: "center", marginTop: 4 },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderBottomWidth: 1 },
  toggleText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  prizeRow: { paddingVertical: 8, borderBottomWidth: 1 },
  prizeTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  prizeSub: { fontSize: 11, fontFamily: "Inter_400Regular" },
});
