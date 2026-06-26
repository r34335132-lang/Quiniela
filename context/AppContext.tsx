import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { calculatePoints } from "@/constants/scoring";
import type { Match, Prediction, Quiniela, Round, Team, Tournament, Player } from "@/constants/types";
import { useAuth } from "./AuthContext";

interface AppContextValue {
  teams: Team[];
  players: Player[];
  tournaments: Tournament[];
  rounds: Round[];
  matches: Match[];
  quinielas: Quiniela[];
  predictions: Prediction[];
  isLoading: boolean;
  getTeam: (id: string) => Team | undefined;
  getMatch: (id: string) => Match | undefined;
  getRound: (id: string) => Round | undefined;
  getQuiniela: (id: string) => Quiniela | undefined;
  getPrediction: (matchId: string, quinielaId: string) => Prediction | undefined;
  getUserPredictions: (quinielaId: string) => Prediction[];
  joinQuiniela: (code: string) => Promise<Quiniela | null>;
  createQuiniela: (name: string, tournamentId: string) => Promise<Quiniela>;
  savePrediction: (prediction: Omit<Prediction, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  updateMatchResult: (matchId: string, updates: Partial<Match>) => Promise<void>;
  recalculatePoints: (matchId: string) => Promise<void>;
  refresh: () => Promise<void>;
  getActiveRound: () => Round | undefined;
  getMyQuinielas: () => Quiniela[];
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user, updateUser } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [quinielas, setQuinielas] = useState<Quiniela[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [t, pl, tr, r, m, q, p] = await Promise.all([
      AsyncStorage.getItem("@quiniela:teams"),
      AsyncStorage.getItem("@quiniela:players"),
      AsyncStorage.getItem("@quiniela:tournaments"),
      AsyncStorage.getItem("@quiniela:rounds"),
      AsyncStorage.getItem("@quiniela:matches"),
      AsyncStorage.getItem("@quiniela:quinielas"),
      AsyncStorage.getItem("@quiniela:predictions"),
    ]);
    if (t) setTeams(JSON.parse(t));
    if (pl) setPlayers(JSON.parse(pl));
    if (tr) setTournaments(JSON.parse(tr));
    if (r) setRounds(JSON.parse(r));
    if (m) setMatches(JSON.parse(m));
    if (q) setQuinielas(JSON.parse(q));
    if (p) setPredictions(JSON.parse(p));
    setIsLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getTeam = useCallback((id: string) => teams.find((t) => t.id === id), [teams]);
  const getMatch = useCallback((id: string) => matches.find((m) => m.id === id), [matches]);
  const getRound = useCallback((id: string) => rounds.find((r) => r.id === id), [rounds]);
  const getQuiniela = useCallback((id: string) => quinielas.find((q) => q.id === id), [quinielas]);
  const getActiveRound = useCallback(() => rounds.find((r) => r.isActive), [rounds]);

  const getPrediction = useCallback(
    (matchId: string, quinielaId: string) =>
      predictions.find(
        (p) => p.matchId === matchId && p.quinielaId === quinielaId && p.userId === user?.id,
      ),
    [predictions, user?.id],
  );

  const getUserPredictions = useCallback(
    (quinielaId: string) =>
      predictions.filter((p) => p.userId === user?.id && p.quinielaId === quinielaId),
    [predictions, user?.id],
  );

  const getMyQuinielas = useCallback(
    () => quinielas.filter((q) => user && q.participants.includes(user.id)),
    [quinielas, user],
  );

  const joinQuiniela = useCallback(
    async (code: string): Promise<Quiniela | null> => {
      if (!user) return null;
      const found = quinielas.find((q) => q.code.toUpperCase() === code.toUpperCase());
      if (!found) return null;
      if (found.participants.includes(user.id)) return found;
      const updated = quinielas.map((q) =>
        q.id === found.id ? { ...q, participants: [...q.participants, user.id] } : q,
      );
      await AsyncStorage.setItem("@quiniela:quinielas", JSON.stringify(updated));
      setQuinielas(updated);
      return found;
    },
    [quinielas, user],
  );

  const createQuiniela = useCallback(
    async (name: string, tournamentId: string): Promise<Quiniela> => {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      const newQ: Quiniela = {
        id: `q${Date.now()}`,
        name,
        code,
        creatorId: user?.id ?? "unknown",
        tournamentId,
        participants: user ? [user.id] : [],
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      const updated = [...quinielas, newQ];
      await AsyncStorage.setItem("@quiniela:quinielas", JSON.stringify(updated));
      setQuinielas(updated);
      return newQ;
    },
    [quinielas, user],
  );

  const savePrediction = useCallback(
    async (pred: Omit<Prediction, "id" | "createdAt" | "updatedAt">) => {
      if (!user) return;
      const existing = predictions.find(
        (p) => p.matchId === pred.matchId && p.quinielaId === pred.quinielaId && p.userId === user.id,
      );
      const now = new Date().toISOString();
      let updated: Prediction[];
      if (existing) {
        updated = predictions.map((p) =>
          p.id === existing.id ? { ...existing, ...pred, updatedAt: now } : p,
        );
      } else {
        const newPred: Prediction = {
          ...pred,
          id: `pred${Date.now()}`,
          createdAt: now,
          updatedAt: now,
        };
        updated = [...predictions, newPred];
        if (user.totalPredictions === 0) {
          await updateUser({ totalPredictions: 1, badges: ["first_prediction"] });
        } else {
          await updateUser({ totalPredictions: user.totalPredictions + 1 });
        }
      }
      await AsyncStorage.setItem("@quiniela:predictions", JSON.stringify(updated));
      setPredictions(updated);
    },
    [predictions, user, updateUser],
  );

  const updateMatchResult = useCallback(
    async (matchId: string, updates: Partial<Match>) => {
      const updated = matches.map((m) => (m.id === matchId ? { ...m, ...updates } : m));
      await AsyncStorage.setItem("@quiniela:matches", JSON.stringify(updated));
      setMatches(updated);
    },
    [matches],
  );

  const recalculatePoints = useCallback(
    async (matchId: string) => {
      const match = matches.find((m) => m.id === matchId);
      if (!match) return;
      const updated = predictions.map((p) => {
        if (p.matchId !== matchId) return p;
        const pts = calculatePoints(p, match);
        return { ...p, pointsEarned: pts, isCalculated: true };
      });
      await AsyncStorage.setItem("@quiniela:predictions", JSON.stringify(updated));
      setPredictions(updated);
    },
    [matches, predictions],
  );

  return (
    <AppContext.Provider
      value={{
        teams, players, tournaments, rounds, matches, quinielas, predictions, isLoading,
        getTeam, getMatch, getRound, getQuiniela, getPrediction, getUserPredictions,
        joinQuiniela, createQuiniela, savePrediction, updateMatchResult, recalculatePoints,
        refresh, getActiveRound, getMyQuinielas,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be inside AppProvider");
  return ctx;
}
