import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, router, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useRef } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { AppProvider } from "@/context/AppContext";
import { readPendingInvite } from "@/lib/invite";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const handledInvite = useRef(false);

  useEffect(() => {
    if (isLoading) return;

    const root = String(segments[0] ?? "");
    const inAuth = root === "auth";
    const inJoin = root === "join";

    if (!user) {
      handledInvite.current = false;
      if (!inAuth && !inJoin) router.replace("/auth");
      return;
    }

    if (inJoin) return;

    if (inAuth || !handledInvite.current) {
      handledInvite.current = true;
      void readPendingInvite().then((code) => {
        if (code) router.replace(`/join/${code}` as any);
        else if (inAuth) router.replace("/(tabs)");
      });
      return;
    }

    if (inAuth) router.replace("/(tabs)");
  }, [user, isLoading, segments]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="auth/index" />
      <Stack.Screen name="join/[code]" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="match/[id]" options={{ presentation: "card", headerShown: false }} />
      <Stack.Screen name="quiniela/[id]" options={{ presentation: "card", headerShown: false }} />
      <Stack.Screen name="admin/index" options={{ presentation: "card", headerShown: false }} />
      <Stack.Screen name="admin/match-result" options={{ presentation: "card", headerShown: false }} />
      <Stack.Screen name="admin/teams" options={{ presentation: "card", headerShown: false }} />
      <Stack.Screen name="admin/competitions" options={{ presentation: "card", headerShown: false }} />
      <Stack.Screen name="admin/quinielas" options={{ presentation: "card", headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <AuthProvider>
                <AppProvider>
                  <RootLayoutNav />
                </AppProvider>
              </AuthProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
