import { Platform } from "react-native";

const PENDING_KEY = "quiniela_pending_invite";

export function getInviteUrl(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (Platform.OS === "web" && typeof globalThis.location !== "undefined") {
    return `${globalThis.location.origin}/join/${normalized}`;
  }
  const webBase = (process.env.EXPO_PUBLIC_WEB_URL || "").replace(/\/+$/, "");
  if (webBase) return `${webBase}/join/${normalized}`;
  return `quiniela://join/${normalized}`;
}

export function savePendingInvite(code: string) {
  const value = code.trim().toUpperCase();
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(PENDING_KEY, value);
    return;
  }
  // SecureStore is async; for native we also keep a sync fallback via module memory
  pendingMemory = value;
  void import("expo-secure-store").then((SecureStore) =>
    SecureStore.setItemAsync(PENDING_KEY, value),
  );
}

let pendingMemory: string | null = null;

export async function readPendingInvite(): Promise<string | null> {
  if (Platform.OS === "web") {
    return globalThis.localStorage?.getItem(PENDING_KEY) ?? null;
  }
  if (pendingMemory) return pendingMemory;
  const SecureStore = await import("expo-secure-store");
  return SecureStore.getItemAsync(PENDING_KEY);
}

export async function clearPendingInvite() {
  pendingMemory = null;
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(PENDING_KEY);
    return;
  }
  const SecureStore = await import("expo-secure-store");
  await SecureStore.deleteItemAsync(PENDING_KEY);
}

export async function copyInviteUrl(code: string): Promise<boolean> {
  const url = getInviteUrl(code);
  try {
    if (Platform.OS === "web" && globalThis.navigator?.clipboard?.writeText) {
      await globalThis.navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // fall through
  }
  return false;
}
