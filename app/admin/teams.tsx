import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { TeamIcon } from "@/components/TeamIcon";
import type { Team } from "@/constants/types";
import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { saveTeam } from "@/lib/team-service";

const emptyForm = { id: undefined as string | undefined, name: "", shortName: "", city: "", primaryColor: "#00C4FF", secondaryColor: "#FFFFFF", logoUri: undefined as string | undefined, logoMimeType: undefined as string | undefined };

export default function AdminTeamsScreen() {
  const colors = useColors(); const insets = useSafeAreaInsets(); const { teams, refresh } = useApp();
  const [form, setForm] = useState(emptyForm); const [saving, setSaving] = useState(false);
  const edit = (team: Team) => setForm({ id: team.id, name: team.name, shortName: team.shortName, city: team.city ?? "", primaryColor: team.primaryColor, secondaryColor: team.secondaryColor, logoUri: team.logoUrl, logoMimeType: undefined });
  const pickLogo = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert("Permiso necesario", "Permite acceso a tus fotos para seleccionar el logo.");
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    if ((asset.fileSize ?? 0) > 2 * 1024 * 1024) return Alert.alert("Logo demasiado grande", "Selecciona una imagen menor de 2 MB.");
    setForm((current) => ({ ...current, logoUri: asset.uri, logoMimeType: asset.mimeType ?? "image/jpeg" }));
  };
  const submit = async () => {
    if (!form.name.trim() || !form.shortName.trim()) return Alert.alert("Faltan datos", "Escribe el nombre y abreviatura del equipo.");
    setSaving(true);
    try { await saveTeam(form); await refresh(); setForm(emptyForm); Alert.alert("Equipo guardado", "El nombre y logo ya están disponibles en las quinielas."); }
    catch (error) { Alert.alert("No se pudo guardar", error instanceof Error ? error.message : "Error desconocido"); }
    finally { setSaving(false); }
  };
  return <KeyboardAvoidingView style={[styles.root, { backgroundColor: colors.background }]} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <KeyboardAwareScrollViewCompat contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 80 }]} bottomOffset={32}>
      <View style={styles.header}><TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity><Text style={[styles.title, { color: colors.text }]}>Equipos y logos</Text></View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={{ color: colors.mutedForeground, fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 4 }}>
          Sube el logo del equipo (JPG, PNG o WebP, máx. 2 MB). En web puedes elegir el archivo desde tu computadora.
        </Text>
        <TouchableOpacity style={[styles.logoPicker, { borderColor: colors.border, backgroundColor: colors.muted }]} onPress={pickLogo}>
          {form.logoUri ? <Image source={form.logoUri} style={styles.logo} contentFit="contain" /> : <><Feather name="image" size={28} color={colors.primary} /><Text style={{ color: colors.primary }}>Seleccionar logo</Text></>}
        </TouchableOpacity>
        {[{ key: "name", label: "Nombre completo", placeholder: "Ej: Halcones FC" }, { key: "shortName", label: "Abreviatura", placeholder: "HAL" }, { key: "city", label: "Ciudad", placeholder: "Ciudad" }].map((field) => <View key={field.key} style={styles.field}><Text style={[styles.label, { color: colors.mutedForeground }]}>{field.label}</Text><TextInput style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.muted }]} value={form[field.key as "name" | "shortName" | "city"]} onChangeText={(value) => setForm((current) => ({ ...current, [field.key]: value }))} placeholder={field.placeholder} placeholderTextColor={colors.mutedForeground} /></View>)}
        <TouchableOpacity style={[styles.save, { backgroundColor: colors.primary }]} onPress={submit} disabled={saving}>{saving ? <ActivityIndicator color={colors.primaryForeground} /> : <Text style={[styles.saveText, { color: colors.primaryForeground }]}>{form.id ? "Actualizar equipo" : "Crear equipo"}</Text>}</TouchableOpacity>
      </View>
      <Text style={[styles.subtitle, { color: colors.text }]}>Equipos registrados</Text>
      {teams.map((team) => <TouchableOpacity key={team.id} style={[styles.teamRow, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => edit(team)}><TeamIcon team={team} size={46} /><View style={{ flex: 1 }}><Text style={[styles.teamName, { color: colors.text }]}>{team.name}</Text><Text style={{ color: colors.mutedForeground }}>{team.shortName}{team.city ? ` · ${team.city}` : ""}</Text></View><Feather name="edit-2" size={18} color={colors.primary} /></TouchableOpacity>)}
    </KeyboardAwareScrollViewCompat>
  </KeyboardAvoidingView>;
}
const styles = StyleSheet.create({ root: { flex: 1 }, content: { paddingHorizontal: 16, gap: 12 }, header: { flexDirection: "row", alignItems: "center", gap: 14 }, title: { fontSize: 20, fontFamily: "Inter_700Bold" }, card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 }, logoPicker: { height: 120, borderWidth: 1, borderStyle: "dashed", borderRadius: 14, alignItems: "center", justifyContent: "center", gap: 8, overflow: "hidden" }, logo: { width: 100, height: 100 }, field: { gap: 5 }, label: { fontSize: 12, fontFamily: "Inter_600SemiBold" }, input: { borderWidth: 1, borderRadius: 10, padding: 12 }, save: { borderRadius: 12, padding: 15, alignItems: "center" }, saveText: { fontFamily: "Inter_700Bold" }, subtitle: { fontSize: 17, fontFamily: "Inter_700Bold", marginTop: 8 }, teamRow: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 14, padding: 12 }, teamName: { fontSize: 15, fontFamily: "Inter_600SemiBold" } });
