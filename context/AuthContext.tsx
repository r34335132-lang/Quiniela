import type { Session } from "@supabase/supabase-js";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import type { User } from "@/constants/types";
import { supabase } from "@/lib/supabase";

interface AuthContextValue {
  user: User | null;
  users: User[];
  session: Session | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (username: string, email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateUser: (updated: Partial<User>) => Promise<void>;
  refreshUsers: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

export interface AuthResult { ok: boolean; message?: string; needsEmailConfirmation?: boolean }

function readableAuthError(error: unknown): string {
  const candidate = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const status = typeof candidate.status === "number" ? candidate.status : undefined;
  const code = typeof candidate.code === "string" ? candidate.code : undefined;
  const raw = typeof candidate.message === "string" ? candidate.message : String(error ?? "");
  if (status === 500 || code === "unexpected_failure" || raw.includes("unexpected_failure") || raw.includes('"status":500')) {
    return "Supabase no pudo completar el registro por un problema en el perfil automático. Aplica la migración de reparación del trigger e inténtalo nuevamente.";
  }
  if (raw === "Invalid login credentials") return "Correo o contraseña incorrectos.";
  if (raw.toLowerCase().includes("already registered") || code === "user_already_exists") return "Este correo ya está registrado en Supabase Auth.";
  return raw.length > 240 ? "Supabase rechazó la operación. Revisa los registros de Auth del proyecto." : raw;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapProfile(row: any): User {
  return {
    id: row.id,
    username: row.username,
    email: row.email ?? "",
    role: row.role,
    referralCode: row.referral_code ?? undefined,
    referredBy: row.referred_by ?? undefined,
    totalPoints: row.total_points ?? 0,
    weeklyPoints: row.weekly_points ?? 0,
    totalPredictions: row.total_predictions ?? 0,
    correctPredictions: row.correct_predictions ?? 0,
    exactScores: row.exact_scores ?? 0,
    currentStreak: row.current_streak ?? 0,
    bestStreak: row.best_streak ?? 0,
    worstStreak: row.worst_streak ?? 0,
    badges: Array.isArray(row.badges) ? row.badges : [],
    createdAt: row.created_at,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const ensureProfile = useCallback(async (authUser: Session["user"]) => {
    const { data: existing, error: readError } = await supabase.from("profiles").select("*").eq("id", authUser.id).maybeSingle();
    if (readError) throw readError;
    if (existing) return existing;
    const username = String(authUser.user_metadata?.username || authUser.email?.split("@")[0] || "usuario").trim();
    const { data, error } = await supabase.from("profiles").upsert({ id: authUser.id, username, email: authUser.email ?? null }, { onConflict: "id" }).select().single();
    if (error) throw error;
    return data;
  }, []);

  const refreshUsers = useCallback(async () => {
    const { data, error } = await supabase.from("profiles").select("*").order("total_points", { ascending: false });
    if (error) throw error;
    const mapped = (data ?? []).map(mapProfile);
    setUsers(mapped);
    setUser((current) => current ? mapped.find((item) => item.id === current.id) ?? current : current);
  }, []);

  const loadSession = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    if (!nextSession?.user) {
      setUser(null);
      setUsers([]);
      setIsLoading(false);
      return;
    }
    const data = await ensureProfile(nextSession.user);
    setUser(mapProfile(data));
    await refreshUsers();
    setIsLoading(false);
  }, [ensureProfile, refreshUsers]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => loadSession(data.session)).catch(() => setIsLoading(false));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setTimeout(() => loadSession(nextSession).catch(() => setIsLoading(false)), 0);
    });
    return () => data.subscription.unsubscribe();
  }, [loadSession]);

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) return { ok: false, message: readableAuthError(error) };
    try { await ensureProfile(data.user); } catch (profileError) {
      await supabase.auth.signOut();
      return { ok: false, message: `La cuenta existe en Auth, pero no se pudo crear su perfil: ${profileError instanceof Error ? profileError.message : "error desconocido"}` };
    }
    return { ok: true };
  }, [ensureProfile]);

  const register = useCallback(async (username: string, email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { username: username.trim() } },
    });
    if (error) return { ok: false, message: readableAuthError(error) };
    if (!data.user || data.user.identities?.length === 0) return { ok: false, message: "Este correo ya existe en Supabase Auth. Inicia sesión para reparar o crear su perfil público." };
    if (data.session) {
      try { await ensureProfile(data.user); await loadSession(data.session); }
      catch (profileError) { return { ok: false, message: `La cuenta se creó en Auth, pero falló el perfil: ${profileError instanceof Error ? profileError.message : "error desconocido"}` }; }
    }
    return { ok: true, needsEmailConfirmation: !data.session, message: !data.session ? "Cuenta creada. Revisa tu correo para confirmar y después inicia sesión." : undefined };
  }, [ensureProfile, loadSession]);

  const logout = useCallback(async () => { await supabase.auth.signOut(); }, []);

  const updateUser = useCallback(async (updates: Partial<User>) => {
    if (!user) return;
    const allowed = {
      username: updates.username,
      badges: updates.badges,
    };
    const values = Object.fromEntries(Object.entries(allowed).filter(([, value]) => value !== undefined));
    const { data, error } = await supabase.from("profiles").update(values).eq("id", user.id).select().single();
    if (error) throw error;
    setUser(mapProfile(data));
  }, [user]);

  const deleteAccount = useCallback(async () => {
    const { error } = await supabase.rpc("delete_my_account");
    if (error) throw error;
    await supabase.auth.signOut();
  }, []);

  return <AuthContext.Provider value={{ user, users, session, isLoading, login, register, logout, updateUser, refreshUsers, deleteAccount }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
