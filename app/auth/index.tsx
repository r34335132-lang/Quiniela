import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { readPendingInvite } from "@/lib/invite";

export default function AuthScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");
    if (!email || !password) { setError("Completa todos los campos"); return; }
    if (mode === "register" && !username) { setError("Ingresa tu nombre de usuario"); return; }
    setLoading(true);
    try {
      if (mode === "login") {
        const result = await login(email, password);
        if (!result.ok) { setError(result.message ?? "No se pudo iniciar sesión"); return; }
      } else {
        if (password.length < 6) { setError("La contraseña debe tener al menos 6 caracteres"); return; }
        const result = await register(username, email, password);
        if (!result.ok) { setError(result.message ?? "No se pudo crear la cuenta"); return; }
        if (result.needsEmailConfirmation) { setError(result.message ?? "Revisa tu correo para confirmar la cuenta."); setMode("login"); return; }
      }
      const pending = await readPendingInvite();
      if (pending) router.replace(`/join/${pending}` as any);
      else router.replace("/(tabs)");
    } finally {
      setLoading(false);
    }
  };

  const top = Math.max(insets.top, Platform.OS === "web" ? 67 : 0);
  const bottom = Math.max(insets.bottom, Platform.OS === "web" ? 34 : 0);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.primary + "22", colors.secondary + "11", "transparent"]}
        style={[styles.glow, { top: -100 }]}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: top + 40, paddingBottom: bottom + 20 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoArea}>
            <View style={[styles.logoIcon, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "55" }]}>
              <Feather name="target" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.appTitle, { color: colors.text }]}>QuinielaDeportiva</Text>
            <Text style={[styles.appSub, { color: colors.mutedForeground }]}>
              Predicciones sociales · Sin apuestas
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.tabRow, { backgroundColor: colors.muted }]}>
              {(["login", "register"] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.tab, mode === m && { backgroundColor: colors.primary }]}
                  onPress={() => { setMode(m); setError(""); }}
                >
                  <Text style={[styles.tabText, { color: mode === m ? colors.primaryForeground : colors.mutedForeground }]}>
                    {m === "login" ? "Iniciar sesión" : "Registrarse"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {mode === "register" && (
              <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                <Feather name="user" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Nombre de usuario"
                  placeholderTextColor={colors.mutedForeground}
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                />
              </View>
            )}

            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.muted }]}>
              <Feather name="mail" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Correo electrónico"
                placeholderTextColor={colors.mutedForeground}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.muted }]}>
              <Feather name="lock" size={16} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Contraseña"
                placeholderTextColor={colors.mutedForeground}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                <Feather name={showPass ? "eye-off" : "eye"} size={16} color={colors.mutedForeground} />
              </TouchableOpacity>
            </View>

            {!!error && (
              <View style={[styles.errorBox, { backgroundColor: colors.destructive + "22" }]}>
                <Feather name="alert-circle" size={14} color={colors.destructive} />
                <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={[colors.primary, colors.secondary]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.btn, { borderRadius: colors.radius }]}
              >
                {loading ? (
                  <ActivityIndicator color={colors.primaryForeground} />
                ) : (
                  <Text style={[styles.btnText, { color: colors.primaryForeground }]}>
                    {mode === "login" ? "Entrar" : "Crear cuenta"}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  glow: { position: "absolute", left: -100, right: -100, height: 400, borderRadius: 200 },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },
  logoArea: { alignItems: "center", marginBottom: 32 },
  logoIcon: {
    width: 72, height: 72, borderRadius: 20, alignItems: "center",
    justifyContent: "center", borderWidth: 1, marginBottom: 16,
  },
  appTitle: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 6 },
  appSub: { fontSize: 13, fontFamily: "Inter_400Regular" },
  card: { borderRadius: 20, borderWidth: 1, padding: 20, gap: 14 },
  tabRow: { flexDirection: "row", borderRadius: 10, padding: 4, gap: 4 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: "center" },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  inputWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
  },
  input: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 10 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  btn: { paddingVertical: 15, alignItems: "center", justifyContent: "center" },
  btnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
