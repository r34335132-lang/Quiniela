import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { EMPTY_STORAGE } from "@/constants/emptyStorage";
import type { User } from "@/constants/types";

const STORAGE_KEYS = {
  currentUser: "@quiniela:currentUser",
  users: "@quiniela:users",
  initialized: "@quiniela:initialized_v2",
};

interface AuthContextValue {
  user: User | null;
  users: User[];
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (username: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (updated: Partial<User>) => Promise<void>;
  refreshUsers: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const initializeData = useCallback(async () => {
    const initialized = await AsyncStorage.getItem(STORAGE_KEYS.initialized);
    if (!initialized) {
      await AsyncStorage.setItem("@quiniela:teams", JSON.stringify(EMPTY_STORAGE.teams));
      await AsyncStorage.setItem("@quiniela:players", JSON.stringify(EMPTY_STORAGE.players));
      await AsyncStorage.setItem("@quiniela:tournaments", JSON.stringify(EMPTY_STORAGE.tournaments));
      await AsyncStorage.setItem("@quiniela:rounds", JSON.stringify(EMPTY_STORAGE.rounds));
      await AsyncStorage.setItem("@quiniela:matches", JSON.stringify(EMPTY_STORAGE.matches));
      await AsyncStorage.setItem("@quiniela:quinielas", JSON.stringify(EMPTY_STORAGE.quinielas));
      await AsyncStorage.setItem(STORAGE_KEYS.users, JSON.stringify(EMPTY_STORAGE.users));
      await AsyncStorage.setItem("@quiniela:predictions", JSON.stringify(EMPTY_STORAGE.predictions));
      await AsyncStorage.setItem("@quiniela:partidoDoble", JSON.stringify(EMPTY_STORAGE.partidoDoble));
      await AsyncStorage.setItem("@quiniela:tournamentPredictions", JSON.stringify(EMPTY_STORAGE.tournamentPredictions));
      await AsyncStorage.setItem("@quiniela:surprisePrizes", JSON.stringify(EMPTY_STORAGE.surprisePrizes));
      await AsyncStorage.setItem("@quiniela:retoPerfecto", JSON.stringify(EMPTY_STORAGE.retoPerfecto));
      await AsyncStorage.setItem("@quiniela:miniLeagues", JSON.stringify(EMPTY_STORAGE.miniLeagues));
      await AsyncStorage.setItem("@quiniela:referrals", JSON.stringify(EMPTY_STORAGE.referrals));
      await AsyncStorage.setItem("@quiniela:notifications", JSON.stringify(EMPTY_STORAGE.notifications));
      await AsyncStorage.setItem("@quiniela:adminLogs", JSON.stringify(EMPTY_STORAGE.adminLogs));
      await AsyncStorage.setItem(STORAGE_KEYS.initialized, "true");
    }
  }, []);

  const refreshUsers = useCallback(async () => {
    const stored = await AsyncStorage.getItem(STORAGE_KEYS.users);
    if (stored) setUsers(JSON.parse(stored));
  }, []);

  useEffect(() => {
    const boot = async () => {
      try {
        await initializeData();
        await refreshUsers();
        const stored = await AsyncStorage.getItem(STORAGE_KEYS.currentUser);
        if (stored) {
          const parsed: User = JSON.parse(stored);
          const allStored = await AsyncStorage.getItem(STORAGE_KEYS.users);
          const allUsers: User[] = allStored ? JSON.parse(allStored) : [];
          const fresh = allUsers.find((u) => u.id === parsed.id);
          setUser(fresh ?? parsed);
        }
      } finally {
        setIsLoading(false);
      }
    };
    boot();
  }, [initializeData, refreshUsers]);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const stored = await AsyncStorage.getItem(STORAGE_KEYS.users);
    const allUsers: User[] = stored ? JSON.parse(stored) : [];
    const found = allUsers.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password,
    );
    if (!found) return false;
    await AsyncStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(found));
    setUser(found);
    setUsers(allUsers);
    return true;
  }, []);

  const register = useCallback(
    async (username: string, email: string, password: string): Promise<boolean> => {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.users);
      const allUsers: User[] = stored ? JSON.parse(stored) : [];
      if (allUsers.find((u) => u.email.toLowerCase() === email.toLowerCase())) return false;
      const newUser: User = {
        id: `u${Date.now()}`,
        username,
        email,
        password,
        role: "usuario",
        referralCode: Math.random().toString(36).substring(2, 10).toUpperCase(),
        totalPoints: 0,
        weeklyPoints: 0,
        totalPredictions: 0,
        correctPredictions: 0,
        exactScores: 0,
        currentStreak: 0,
        bestStreak: 0,
        worstStreak: 0,
        badges: [],
        createdAt: new Date().toISOString(),
      };
      const updated = [...allUsers, newUser];
      await AsyncStorage.setItem(STORAGE_KEYS.users, JSON.stringify(updated));
      await AsyncStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(newUser));
      setUsers(updated);
      setUser(newUser);
      return true;
    },
    [],
  );

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.currentUser);
    setUser(null);
  }, []);

  const updateUser = useCallback(
    async (updates: Partial<User>) => {
      if (!user) return;
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.users);
      const allUsers: User[] = stored ? JSON.parse(stored) : [];
      const updated = allUsers.map((u) => (u.id === user.id ? { ...u, ...updates } : u));
      const updatedUser = { ...user, ...updates };
      await AsyncStorage.setItem(STORAGE_KEYS.users, JSON.stringify(updated));
      await AsyncStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(updatedUser));
      setUsers(updated);
      setUser(updatedUser);
    },
    [user],
  );

  return (
    <AuthContext.Provider value={{ user, users, isLoading, login, register, logout, updateUser, refreshUsers }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
