import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

const CATEGORIES = ["Familia", "Oficina", "Amigos", "Equipo", "Empresa"];

export default function MiniLeaguesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { miniLeagues, createMiniLeague, joinMiniLeague, getLeaderboard } = useApp();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Amigos");
  const [joinCode, setJoinCode] = useState("");

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const myLeagues = miniLeagues.filter((ml) => ml.members.includes(user?.id ?? ""));

  const handleCreate = async () => {
    if (!name.trim()) return;
    const league = await createMiniLeague(name.trim(), category);
    Alert.alert("Mini liga creada", `Código de invitación: ${league.code}\n\nQueda pendiente de validación si es privada.`);
    setName("");
  };

  const handleJoin = async () => {
    const result = await joinMiniLeague(joinCode.trim());
    if (result) Alert.alert("¡Unido!", `Te uniste a "${result.name}"`);
    else Alert.alert("Error", "Código inválido");
    setJoinCode("");
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Mini ligas</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic">
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Crear mini liga</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]} placeholder="Nombre" placeholderTextColor={colors.mutedForeground} value={name} onChangeText={setName} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {CATEGORIES.map((c) => (
              <TouchableOpacity key={c} style={[styles.chip, { backgroundColor: category === c ? colors.primary : colors.muted }]} onPress={() => setCategory(c)}>
                <Text style={{ color: category === c ? colors.primaryForeground : colors.text, fontSize: 12, fontFamily: "Inter_600SemiBold" }}>{c}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={handleCreate}>
            <Text style={[styles.btnText, { color: colors.primaryForeground }]}>Crear</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Unirse con código</Text>
          <TextInput style={[styles.input, { backgroundColor: colors.muted, borderColor: colors.border, color: colors.text }]} placeholder="Código" placeholderTextColor={colors.mutedForeground} value={joinCode} onChangeText={(t) => setJoinCode(t.toUpperCase())} autoCapitalize="characters" />
          <TouchableOpacity style={[styles.btn, { backgroundColor: colors.secondary }]} onPress={handleJoin}>
            <Text style={[styles.btnText, { color: "#fff" }]}>Unirse</Text>
          </TouchableOpacity>
        </View>

        {myLeagues.map((ml) => (
          <View key={ml.id} style={[styles.leagueCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.leagueName, { color: colors.text }]}>{ml.name}</Text>
            <Text style={[styles.leagueSub, { color: colors.mutedForeground }]}>{ml.category} · Código: {ml.code} · {ml.members.length} miembros</Text>
            <Text style={[styles.leagueStatus, { color: ml.status === "activa" ? colors.success : colors.warning }]}>{ml.status}</Text>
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
  scroll: { padding: 16, gap: 12 },
  section: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  chipScroll: { flexGrow: 0 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, marginRight: 8 },
  btn: { paddingVertical: 12, borderRadius: 10, alignItems: "center" },
  btnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  leagueCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 4 },
  leagueName: { fontSize: 15, fontFamily: "Inter_700Bold" },
  leagueSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  leagueStatus: { fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
});
