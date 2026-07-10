import { router } from "expo-router";
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { LEGAL_DOCUMENT_URL } from "@/constants/legal";

export default function PrivacyScreen() {
  const colors = useColors(); const insets = useSafeAreaInsets();
  return <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 32, backgroundColor: colors.background }]}>
    <TouchableOpacity onPress={() => router.back()}><Text style={[styles.link, { color: colors.primary }]}>‹ Volver</Text></TouchableOpacity>
    <Text style={[styles.title, { color: colors.text }]}>Política de privacidad</Text>
    <TouchableOpacity onPress={() => Linking.openURL(LEGAL_DOCUMENT_URL)}><Text style={[styles.link, { color: colors.primary }]}>Consultar política y términos completos ↗</Text></TouchableOpacity>
    <Text style={[styles.body, { color: colors.mutedForeground }]}>Recopilamos el correo, nombre de usuario, pronósticos y estadísticas necesarios para operar tu cuenta y los rankings sociales. La contraseña es gestionada exclusivamente por Supabase Auth y nunca se guarda en tablas públicas ni en el almacenamiento local de la app.</Text>
    <Text style={[styles.heading, { color: colors.text }]}>Uso y seguridad</Text>
    <Text style={[styles.body, { color: colors.mutedForeground }]}>Los datos se usan para autenticarte, guardar tu participación y mostrar resultados. Las políticas de seguridad limitan la edición de datos a su propietario y reservan la gestión global a administradores.</Text>
    <Text style={[styles.heading, { color: colors.text }]}>Control de tus datos</Text>
    <Text style={[styles.body, { color: colors.mutedForeground }]}>Puedes cerrar sesión o eliminar definitivamente tu cuenta desde Perfil. La eliminación borra tu usuario de autenticación y los datos relacionados conforme a las relaciones de la base.</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({ content: { flexGrow: 1, paddingHorizontal: 20, gap: 16 }, link: { fontSize: 16 }, title: { fontSize: 26, fontFamily: "Inter_700Bold" }, heading: { fontSize: 17, fontFamily: "Inter_700Bold", marginTop: 8 }, body: { fontSize: 14, lineHeight: 22 } });
