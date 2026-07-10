import { router } from "expo-router";
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { LEGAL_DOCUMENT_URL } from "@/constants/legal";

export default function LegalScreen() {
  const colors = useColors(); const insets = useSafeAreaInsets();
  return <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 32, backgroundColor: colors.background }]}>
    <TouchableOpacity onPress={() => router.back()}><Text style={[styles.link, { color: colors.primary }]}>‹ Volver</Text></TouchableOpacity>
    <Text style={[styles.title, { color: colors.text }]}>Reglas y aviso legal</Text>
    <TouchableOpacity onPress={() => Linking.openURL(LEGAL_DOCUMENT_URL)}><Text style={[styles.link, { color: colors.primary }]}>Consultar documento completo de términos y privacidad ↗</Text></TouchableOpacity>
    <Text style={[styles.body, { color: colors.mutedForeground }]}>Esta app es una plataforma social de pronósticos deportivos. No acepta apuestas, no procesa pagos, no administra depósitos y no entrega premios monetarios. Los puntos, rankings e insignias son simbólicos.</Text>
    <Text style={[styles.heading, { color: colors.text }]}>Reglas básicas</Text>
    <Text style={[styles.body, { color: colors.mutedForeground }]}>Cada grupo define sus reglas de participación. Los pronósticos deben registrarse antes de que cierre el partido. El ranking se calcula únicamente con puntos simbólicos. Está prohibido usar la plataforma para organizar apuestas o cobros.</Text>
    <Text style={[styles.heading, { color: colors.text }]}>Contenido deportivo</Text>
    <Text style={[styles.body, { color: colors.mutedForeground }]}>La app es independiente y no está afiliada, patrocinada ni respaldada por ligas, clubes u organizaciones deportivas oficiales.</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({ content: { flexGrow: 1, paddingHorizontal: 20, gap: 16 }, link: { fontSize: 16 }, title: { fontSize: 26, fontFamily: "Inter_700Bold" }, heading: { fontSize: 17, fontFamily: "Inter_700Bold", marginTop: 8 }, body: { fontSize: 14, lineHeight: 22 } });
