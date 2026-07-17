import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useApp } from "@/context/AppContext";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { clearPendingInvite, savePendingInvite } from "@/lib/invite";

export default function JoinByLinkScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { code: rawCode } = useLocalSearchParams<{ code: string }>();
  const code = (rawCode ?? "").trim().toUpperCase();
  const { user, isLoading: authLoading } = useAuth();
  const { requestJoinQuiniela, isLoading: appLoading, getMyQuinielas } = useApp();
  const started = useRef(false);

  const [status, setStatus] = useState<"idle" | "joining" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const topPad = Math.max(insets.top, Platform.OS === "web" ? 40 : 0);

  useEffect(() => {
    if (!code) {
      setStatus("error");
      setMessage("El enlace de invitación no es válido.");
      return;
    }
    if (authLoading || appLoading) return;

    if (!user) {
      savePendingInvite(code);
      setStatus("idle");
      setMessage("Inicia sesión o crea una cuenta para unirte a esta quiniela.");
      return;
    }

    if (started.current) return;
    started.current = true;

    const alreadyIn = getMyQuinielas().find(
      (q) =>
        q.code.toUpperCase() === code &&
        q.participants.some((p) => p.userId === user.id && p.status === "confirmado"),
    );
    if (alreadyIn) {
      void clearPendingInvite();
      setStatus("done");
      setMessage(`Ya eres parte de "${alreadyIn.name}".`);
      const t = setTimeout(
        () => router.replace({ pathname: "/quiniela/[id]", params: { id: alreadyIn.id } }),
        800,
      );
      return () => clearTimeout(t);
    }

    let cancelled = false;
    (async () => {
      setStatus("joining");
      setMessage("Uniéndote a la quiniela…");
      try {
        const quiniela = await requestJoinQuiniela(code);
        if (cancelled) return;
        await clearPendingInvite();
        if (!quiniela) {
          setStatus("error");
          setMessage("No encontramos una quiniela activa con ese código.");
          return;
        }
        setStatus("done");
        setMessage(`¡Listo! Entraste a "${quiniela.name}".`);
        setTimeout(() => {
          router.replace({ pathname: "/quiniela/[id]", params: { id: quiniela.id } });
        }, 700);
      } catch (error) {
        if (cancelled) return;
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "No se pudo completar la invitación.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, user, authLoading, appLoading, getMyQuinielas, requestJoinQuiniela]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: topPad + 24 }]}>
      <LinearGradient
        colors={[colors.primary + "28", colors.secondary + "12", "transparent"]}
        style={styles.glow}
      />
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primary + "22", borderColor: colors.primary + "55" }]}>
          <Feather name="link" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.text }]}>Invitación a quiniela</Text>
        <Text style={[styles.code, { color: colors.primary }]}>{code || "—"}</Text>
        <Text style={[styles.message, { color: colors.mutedForeground }]}>{message}</Text>

        {(status === "joining" || authLoading || appLoading) && (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 12 }} />
        )}

        {!user && !authLoading && (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: colors.primary }]}
            onPress={() => {
              savePendingInvite(code);
              router.push("/auth");
            }}
          >
            <Text style={[styles.btnText, { color: colors.primaryForeground }]}>Entrar / Registrarme</Text>
          </TouchableOpacity>
        )}

        {status === "error" && (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: colors.muted, borderWidth: 1, borderColor: colors.border }]}
            onPress={() => router.replace("/(tabs)/quinielas")}
          >
            <Text style={[styles.btnText, { color: colors.text }]}>Ir a Mis Quinielas</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 20, justifyContent: "center" },
  glow: { position: "absolute", top: -80, left: 0, right: 0, height: 280 },
  card: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 24,
    gap: 10,
    alignItems: "center",
    maxWidth: 440,
    width: "100%",
    alignSelf: "center",
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  code: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: 3 },
  message: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  btn: {
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    width: "100%",
    alignItems: "center",
  },
  btnText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
