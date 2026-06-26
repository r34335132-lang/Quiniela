import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { buildLeaderboard } from "@/constants/ranking";
import { calculatePoints } from "@/constants/scoring";
import { computeStreakFromPredictions } from "@/constants/streaks";
import type {
  AdminLog,
  AppNotification,
  Match,
  MiniLeague,
  Prediction,
  Quiniela,
  QuinielaCreateRequest,
  Referral,
  ReferralProgramConfig,
  RetoPerfecto,
  Round,
  RoundPartidoDoble,
  SurprisePrize,
  Team,
  Tournament,
  TournamentPrediction,
  User,
  Player,
  LeaderboardEntry,
} from "@/constants/types";
import { useAuth } from "./AuthContext";

const STORAGE = {
  teams: "@quiniela:teams",
  players: "@quiniela:players",
  tournaments: "@quiniela:tournaments",
  rounds: "@quiniela:rounds",
  matches: "@quiniela:matches",
  quinielas: "@quiniela:quinielas",
  predictions: "@quiniela:predictions",
  partidoDoble: "@quiniela:partidoDoble",
  tournamentPredictions: "@quiniela:tournamentPredictions",
  surprisePrizes: "@quiniela:surprisePrizes",
  retoPerfecto: "@quiniela:retoPerfecto",
  miniLeagues: "@quiniela:miniLeagues",
  referrals: "@quiniela:referrals",
  referralConfig: "@quiniela:referralConfig",
  notifications: "@quiniela:notifications",
  adminLogs: "@quiniela:adminLogs",
  previousRanks: "@quiniela:previousRanks",
};

interface AppContextValue {
  teams: Team[];
  players: Player[];
  tournaments: Tournament[];
  rounds: Round[];
  matches: Match[];
  quinielas: Quiniela[];
  predictions: Prediction[];
  partidoDobles: RoundPartidoDoble[];
  tournamentPredictions: TournamentPrediction[];
  surprisePrizes: SurprisePrize[];
  retoPerfecto: RetoPerfecto[];
  miniLeagues: MiniLeague[];
  referrals: Referral[];
  referralConfig: ReferralProgramConfig;
  notifications: AppNotification[];
  adminLogs: AdminLog[];
  isLoading: boolean;
  getTeam: (id: string) => Team | undefined;
  getMatch: (id: string) => Match | undefined;
  getRound: (id: string) => Round | undefined;
  getQuiniela: (id: string) => Quiniela | undefined;
  getPrediction: (matchId: string, quinielaId: string) => Prediction | undefined;
  getUserPredictions: (quinielaId: string) => Prediction[];
  getMyQuinielas: () => Quiniela[];
  getActiveQuinielas: () => Quiniela[];
  requestJoinQuiniela: (code: string) => Promise<Quiniela | null>;
  createQuinielaRequest: (request: QuinielaCreateRequest) => Promise<Quiniela>;
  savePrediction: (prediction: Omit<Prediction, "id" | "createdAt" | "updatedAt">) => Promise<void>;
  setPartidoDoble: (quinielaId: string, roundId: string, matchId: string) => Promise<boolean>;
  getPartidoDoble: (quinielaId: string, roundId: string) => RoundPartidoDoble | undefined;
  saveTournamentPrediction: (pred: Omit<TournamentPrediction, "id" | "createdAt">) => Promise<void>;
  getTournamentPrediction: (quinielaId: string, tournamentId: string) => TournamentPrediction | undefined;
  updateMatchResult: (matchId: string, updates: Partial<Match>) => Promise<void>;
  recalculatePoints: (matchId: string) => Promise<void>;
  setGolDeOro: (roundId: string, matchId: string) => Promise<void>;
  getLeaderboard: (quinielaId?: string) => LeaderboardEntry[];
  approveQuiniela: (quinielaId: string) => Promise<void>;
  rejectQuiniela: (quinielaId: string, notes?: string) => Promise<void>;
  validateQuiniela: (quinielaId: string) => Promise<void>;
  confirmDeposit: (quinielaId: string) => Promise<void>;
  activateQuiniela: (quinielaId: string) => Promise<void>;
  deactivateQuiniela: (quinielaId: string) => Promise<void>;
  updateQuinielaNotes: (quinielaId: string, notes: string) => Promise<void>;
  confirmParticipant: (quinielaId: string, userId: string) => Promise<void>;
  rejectParticipant: (quinielaId: string, userId: string) => Promise<void>;
  addSurprisePrize: (prize: Omit<SurprisePrize, "id" | "createdAt">) => Promise<void>;
  setRetoPerfecto: (entry: Omit<RetoPerfecto, "id" | "createdAt">) => Promise<void>;
  createMiniLeague: (name: string, category: string, quinielaId?: string) => Promise<MiniLeague>;
  joinMiniLeague: (code: string) => Promise<MiniLeague | null>;
  confirmReferral: (referralId: string, rewardType?: string, rewardDescription?: string) => Promise<void>;
  addNotification: (notif: Omit<AppNotification, "id" | "createdAt" | "isRead">) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  getMyNotifications: () => AppNotification[];
  refresh: () => Promise<void>;
  getActiveRound: () => Round | undefined;
  isRoundLocked: (roundId: string) => boolean;
  isMatchLocked: (match: Match) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEFAULT_REFERRAL_CONFIG: ReferralProgramConfig = {
  isActive: true,
  defaultRewardType: "insignia",
  defaultRewardDescription: "Insignia de referidor",
};

async function persist<T>(key: string, data: T, setter: (v: T) => void) {
  await AsyncStorage.setItem(key, JSON.stringify(data));
  setter(data);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user, users, updateUser } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [quinielas, setQuinielas] = useState<Quiniela[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [partidoDobles, setPartidoDobles] = useState<RoundPartidoDoble[]>([]);
  const [tournamentPredictions, setTournamentPredictions] = useState<TournamentPrediction[]>([]);
  const [surprisePrizes, setSurprisePrizes] = useState<SurprisePrize[]>([]);
  const [retoPerfecto, setRetoPerfectoState] = useState<RetoPerfecto[]>([]);
  const [miniLeagues, setMiniLeagues] = useState<MiniLeague[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [referralConfig, setReferralConfig] = useState<ReferralProgramConfig>(DEFAULT_REFERRAL_CONFIG);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [adminLogs, setAdminLogs] = useState<AdminLog[]>([]);
  const [previousRanks, setPreviousRanks] = useState<Map<string, number>>(new Map());
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    const keys = Object.values(STORAGE);
    const results = await Promise.all(keys.map((k) => AsyncStorage.getItem(k)));
    const parse = <T,>(i: number, fallback: T): T => {
      const raw = results[i];
      return raw ? JSON.parse(raw) : fallback;
    };
    setTeams(parse(0, []));
    setPlayers(parse(1, []));
    setTournaments(parse(2, []));
    setRounds(parse(3, []));
    setMatches(parse(4, []));
    setQuinielas(parse(5, []));
    setPredictions(parse(6, []));
    setPartidoDobles(parse(7, []));
    setTournamentPredictions(parse(8, []));
    setSurprisePrizes(parse(9, []));
    setRetoPerfectoState(parse(10, []));
    setMiniLeagues(parse(11, []));
    setReferrals(parse(12, []));
    setReferralConfig(parse(13, DEFAULT_REFERRAL_CONFIG));
    setNotifications(parse(14, []));
    setAdminLogs(parse(15, []));
    const ranksRaw = results[16];
    if (ranksRaw) {
      const obj = JSON.parse(ranksRaw) as Record<string, number>;
      setPreviousRanks(new Map(Object.entries(obj)));
    }
    setIsLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const logAdmin = useCallback(async (action: string, entityType: string, entityId: string, details?: Record<string, unknown>) => {
    if (!user) return;
    const log: AdminLog = {
      id: `log${Date.now()}`,
      adminId: user.id,
      action,
      entityType,
      entityId,
      details,
      createdAt: new Date().toISOString(),
    };
    const updated = [...adminLogs, log];
    await persist(STORAGE.adminLogs, updated, setAdminLogs);
  }, [user, adminLogs]);

  const getTeam = useCallback((id: string) => teams.find((t) => t.id === id), [teams]);
  const getMatch = useCallback((id: string) => matches.find((m) => m.id === id), [matches]);
  const getRound = useCallback((id: string) => rounds.find((r) => r.id === id), [rounds]);
  const getQuiniela = useCallback((id: string) => quinielas.find((q) => q.id === id), [quinielas]);
  const getActiveRound = useCallback(() => rounds.find((r) => r.isActive), [rounds]);

  const isMatchLocked = useCallback((match: Match) =>
    match.status === "live" || match.status === "finished" || match.status === "cancelled",
  []);

  const isRoundLocked = useCallback((roundId: string) => {
    const roundMatches = matches.filter((m) => m.roundId === roundId);
    return roundMatches.some((m) => m.status === "live" || m.status === "finished");
  }, [matches]);

  const getPrediction = useCallback(
    (matchId: string, quinielaId: string) =>
      predictions.find((p) => p.matchId === matchId && p.quinielaId === quinielaId && p.userId === user?.id),
    [predictions, user?.id],
  );

  const getUserPredictions = useCallback(
    (quinielaId: string) => predictions.filter((p) => p.userId === user?.id && p.quinielaId === quinielaId),
    [predictions, user?.id],
  );

  const getMyQuinielas = useCallback(
    () => quinielas.filter((q) =>
      user && q.participants.some((p) => p.userId === user.id && p.status !== "eliminado"),
    ),
    [quinielas, user],
  );

  const getActiveQuinielas = useCallback(
    () => quinielas.filter((q) => q.status === "activa"),
    [quinielas],
  );

  const getPartidoDoble = useCallback(
    (quinielaId: string, roundId: string) =>
      partidoDobles.find((pd) => pd.userId === user?.id && pd.quinielaId === quinielaId && pd.roundId === roundId),
    [partidoDobles, user?.id],
  );

  const getTournamentPrediction = useCallback(
    (quinielaId: string, tournamentId: string) =>
      tournamentPredictions.find((tp) => tp.userId === user?.id && tp.quinielaId === quinielaId && tp.tournamentId === tournamentId),
    [tournamentPredictions, user?.id],
  );

  const getLeaderboard = useCallback(
    (quinielaId?: string) => buildLeaderboard(users, predictions, quinielaId, previousRanks),
    [users, predictions, previousRanks],
  );

  const getMyNotifications = useCallback(
    () => notifications.filter((n) => n.userId === user?.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [notifications, user?.id],
  );

  const addNotification = useCallback(async (notif: Omit<AppNotification, "id" | "createdAt" | "isRead">) => {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif${Date.now()}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    await persist(STORAGE.notifications, [...notifications, newNotif], setNotifications);
  }, [notifications]);

  const markNotificationRead = useCallback(async (id: string) => {
    const updated = notifications.map((n) => n.id === id ? { ...n, isRead: true } : n);
    await persist(STORAGE.notifications, updated, setNotifications);
  }, [notifications]);

  const requestJoinQuiniela = useCallback(async (code: string): Promise<Quiniela | null> => {
    if (!user) return null;
    const found = quinielas.find((q) => q.code.toUpperCase() === code.toUpperCase() && q.status === "activa");
    if (!found) return null;
    if (found.participants.some((p) => p.userId === user.id)) return found;
    const updated = quinielas.map((q) =>
      q.id === found.id
        ? { ...q, participants: [...q.participants, { userId: user.id, status: "pendiente" as const, joinedAt: new Date().toISOString() }] }
        : q,
    );
    await persist(STORAGE.quinielas, updated, setQuinielas);
    return found;
  }, [quinielas, user]);

  const createQuinielaRequest = useCallback(async (request: QuinielaCreateRequest): Promise<Quiniela> => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newQ: Quiniela = {
      id: `q${Date.now()}`,
      name: request.name,
      code,
      creatorId: user?.id ?? "unknown",
      organizerName: request.organizerName,
      tournamentId: request.tournamentId,
      tournamentName: request.tournamentName,
      quinielaType: request.quinielaType,
      status: "pendiente",
      estimatedParticipants: request.estimatedParticipants,
      externalCost: request.externalCost,
      physicalPrizes: request.physicalPrizes,
      startDate: request.startDate,
      comments: request.comments,
      isValidated: false,
      isDepositConfirmed: false,
      participants: user ? [{ userId: user.id, status: "confirmado", joinedAt: new Date().toISOString(), confirmedAt: new Date().toISOString() }] : [],
      isActive: false,
      createdAt: new Date().toISOString(),
    };
    await persist(STORAGE.quinielas, [...quinielas, newQ], setQuinielas);
    return newQ;
  }, [quinielas, user]);

  const savePrediction = useCallback(async (pred: Omit<Prediction, "id" | "createdAt" | "updatedAt">) => {
    if (!user) return;
    const match = matches.find((m) => m.id === pred.matchId);
    if (match && isMatchLocked(match)) return;

    const pd = partidoDobles.find((p) => p.userId === user.id && p.quinielaId === pred.quinielaId && p.matchId === pred.matchId);
    const isPartidoDoble = !!pd;

    const existing = predictions.find(
      (p) => p.matchId === pred.matchId && p.quinielaId === pred.quinielaId && p.userId === user.id,
    );
    const now = new Date().toISOString();
    const fullPred = { ...pred, isPartidoDoble };
    let updated: Prediction[];
    if (existing) {
      updated = predictions.map((p) => p.id === existing.id ? { ...existing, ...fullPred, updatedAt: now } : p);
    } else {
      updated = [...predictions, { ...fullPred, id: `pred${Date.now()}`, createdAt: now, updatedAt: now }];
      const badges = user.badges.includes("first_prediction") ? user.badges : [...user.badges, "first_prediction"];
      await updateUser({ totalPredictions: user.totalPredictions + 1, badges });
    }
    await persist(STORAGE.predictions, updated, setPredictions);
  }, [predictions, user, updateUser, matches, isMatchLocked, partidoDobles]);

  const setPartidoDoble = useCallback(async (quinielaId: string, roundId: string, matchId: string): Promise<boolean> => {
    if (!user) return false;
    if (isRoundLocked(roundId)) return false;
    const existing = partidoDobles.find((pd) => pd.userId === user.id && pd.quinielaId === quinielaId && pd.roundId === roundId);
    const entry: RoundPartidoDoble = {
      id: existing?.id ?? `pd${Date.now()}`,
      userId: user.id,
      quinielaId,
      roundId,
      matchId,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    const updated = existing
      ? partidoDobles.map((pd) => pd.id === existing.id ? entry : pd)
      : [...partidoDobles, entry];
    await persist(STORAGE.partidoDoble, updated, setPartidoDobles);
    return true;
  }, [user, partidoDobles, isRoundLocked]);

  const saveTournamentPrediction = useCallback(async (pred: Omit<TournamentPrediction, "id" | "createdAt">) => {
    if (!user) return;
    const tournament = tournaments.find((t) => t.id === pred.tournamentId);
    if (tournament?.startedAt) return;
    const existing = tournamentPredictions.find(
      (tp) => tp.userId === user.id && tp.quinielaId === pred.quinielaId && tp.tournamentId === pred.tournamentId,
    );
    const entry: TournamentPrediction = {
      ...pred,
      id: existing?.id ?? `tp${Date.now()}`,
      userId: user.id,
      isLocked: !!tournament?.startedAt,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    const updated = existing
      ? tournamentPredictions.map((tp) => tp.id === existing.id ? entry : tp)
      : [...tournamentPredictions, entry];
    await persist(STORAGE.tournamentPredictions, updated, setTournamentPredictions);
  }, [user, tournaments, tournamentPredictions]);

  const updateMatchResult = useCallback(async (matchId: string, updates: Partial<Match>) => {
    const updated = matches.map((m) => m.id === matchId ? { ...m, ...updates } : m);
    await persist(STORAGE.matches, updated, setMatches);
  }, [matches]);

  const recalculatePoints = useCallback(async (matchId: string) => {
    const match = matches.find((m) => m.id === matchId);
    if (!match) return;

    const updated = predictions.map((p) => {
      if (p.matchId !== matchId) return p;
      const pd = partidoDobles.find((d) => d.userId === p.userId && d.matchId === matchId && d.quinielaId === p.quinielaId);
      const result = calculatePoints(p, match, { isPartidoDoble: !!pd, isGolDeOro: match.isGolDeOro });
      return { ...p, pointsEarned: result.points, isResultCorrect: result.isResultCorrect, isExactScore: result.isExactScore, isCalculated: true, isPartidoDoble: !!pd };
    });
    await persist(STORAGE.predictions, updated, setPredictions);

    const lb = buildLeaderboard(users, updated);
    const rankMap: Record<string, number> = {};
    lb.forEach((e) => { rankMap[e.userId] = e.rank; });
    await AsyncStorage.setItem(STORAGE.previousRanks, JSON.stringify(rankMap));
    setPreviousRanks(new Map(Object.entries(rankMap)));
  }, [matches, predictions, partidoDobles, users]);

  const setGolDeOro = useCallback(async (roundId: string, matchId: string) => {
    const updatedMatches = matches.map((m) =>
      m.roundId === roundId ? { ...m, isGolDeOro: m.id === matchId } : m,
    );
    const updatedRounds = rounds.map((r) =>
      r.id === roundId ? { ...r, golDeOroMatchId: matchId } : r,
    );
    await persist(STORAGE.matches, updatedMatches, setMatches);
    await persist(STORAGE.rounds, updatedRounds, setRounds);
    await logAdmin("marcar_gol_de_oro", "round", roundId, { matchId });
  }, [matches, rounds, logAdmin]);

  const updateQuiniela = useCallback(async (quinielaId: string, patch: Partial<Quiniela>) => {
    const updated = quinielas.map((q) => q.id === quinielaId ? { ...q, ...patch } : q);
    await persist(STORAGE.quinielas, updated, setQuinielas);
  }, [quinielas]);

  const approveQuiniela = useCallback(async (quinielaId: string) => {
    await updateQuiniela(quinielaId, { status: "en_revision" });
    await logAdmin("aprobar_quiniela", "quiniela", quinielaId);
  }, [updateQuiniela, logAdmin]);

  const rejectQuiniela = useCallback(async (quinielaId: string, notes?: string) => {
    await updateQuiniela(quinielaId, { status: "rechazada", adminNotes: notes });
    await logAdmin("rechazar_quiniela", "quiniela", quinielaId, { notes });
  }, [updateQuiniela, logAdmin]);

  const validateQuiniela = useCallback(async (quinielaId: string) => {
    await updateQuiniela(quinielaId, { isValidated: true, status: "validada" });
    await logAdmin("validar_quiniela", "quiniela", quinielaId);
  }, [updateQuiniela, logAdmin]);

  const confirmDeposit = useCallback(async (quinielaId: string) => {
    await updateQuiniela(quinielaId, { isDepositConfirmed: true, status: "deposito_confirmado" });
    await logAdmin("confirmar_deposito", "quiniela", quinielaId);
  }, [updateQuiniela, logAdmin]);

  const activateQuiniela = useCallback(async (quinielaId: string) => {
    await updateQuiniela(quinielaId, { status: "activa", isActive: true });
    await logAdmin("activar_quiniela", "quiniela", quinielaId);
    const q = quinielas.find((x) => x.id === quinielaId);
    if (q) {
      await addNotification({
        userId: q.creatorId,
        type: "quiniela_aprobada",
        title: "Quiniela aprobada",
        body: `Tu quiniela "${q.name}" fue activada.`,
      });
    }
  }, [updateQuiniela, logAdmin, quinielas, addNotification]);

  const deactivateQuiniela = useCallback(async (quinielaId: string) => {
    await updateQuiniela(quinielaId, { status: "cancelada", isActive: false });
    await logAdmin("desactivar_quiniela", "quiniela", quinielaId);
  }, [updateQuiniela, logAdmin]);

  const updateQuinielaNotes = useCallback(async (quinielaId: string, notes: string) => {
    await updateQuiniela(quinielaId, { adminNotes: notes });
  }, [updateQuiniela]);

  const confirmParticipant = useCallback(async (quinielaId: string, userId: string) => {
    const updated = quinielas.map((q) =>
      q.id === quinielaId
        ? {
            ...q,
            participants: q.participants.map((p) =>
              p.userId === userId ? { ...p, status: "confirmado" as const, confirmedAt: new Date().toISOString() } : p,
            ),
          }
        : q,
    );
    await persist(STORAGE.quinielas, updated, setQuinielas);
    await addNotification({
      userId,
      type: "participacion_confirmada",
      title: "Participación confirmada",
      body: "Tu solicitud de participación fue confirmada.",
    });
    await logAdmin("confirmar_participante", "participant", userId, { quinielaId });
  }, [quinielas, addNotification, logAdmin]);

  const rejectParticipant = useCallback(async (quinielaId: string, userId: string) => {
    const updated = quinielas.map((q) =>
      q.id === quinielaId
        ? { ...q, participants: q.participants.map((p) => p.userId === userId ? { ...p, status: "rechazado" as const } : p) }
        : q,
    );
    await persist(STORAGE.quinielas, updated, setQuinielas);
  }, [quinielas]);

  const addSurprisePrize = useCallback(async (prize: Omit<SurprisePrize, "id" | "createdAt">) => {
    const entry: SurprisePrize = { ...prize, id: `sp${Date.now()}`, createdAt: new Date().toISOString() };
    await persist(STORAGE.surprisePrizes, [...surprisePrizes, entry], setSurprisePrizes);
    await logAdmin("publicar_premio", "surprise_prize", entry.id);
  }, [surprisePrizes, logAdmin]);

  const setRetoPerfecto = useCallback(async (entry: Omit<RetoPerfecto, "id" | "createdAt">) => {
    const existing = retoPerfecto.find((r) => r.quinielaId === entry.quinielaId && r.roundId === entry.roundId);
    const newEntry: RetoPerfecto = {
      ...entry,
      id: existing?.id ?? `rp${Date.now()}`,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    const updated = existing
      ? retoPerfecto.map((r) => r.id === existing.id ? newEntry : r)
      : [...retoPerfecto, newEntry];
    await persist(STORAGE.retoPerfecto, updated, setRetoPerfectoState);
  }, [retoPerfecto]);

  const createMiniLeague = useCallback(async (name: string, category: string, quinielaId?: string): Promise<MiniLeague> => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const league: MiniLeague = {
      id: `ml${Date.now()}`,
      name,
      code,
      creatorId: user?.id ?? "unknown",
      quinielaId,
      category,
      status: "pendiente",
      members: user ? [user.id] : [],
      createdAt: new Date().toISOString(),
    };
    await persist(STORAGE.miniLeagues, [...miniLeagues, league], setMiniLeagues);
    return league;
  }, [miniLeagues, user]);

  const joinMiniLeague = useCallback(async (code: string): Promise<MiniLeague | null> => {
    if (!user) return null;
    const found = miniLeagues.find((ml) => ml.code.toUpperCase() === code.toUpperCase());
    if (!found || found.members.includes(user.id)) return found ?? null;
    const updated = miniLeagues.map((ml) =>
      ml.id === found.id ? { ...ml, members: [...ml.members, user.id] } : ml,
    );
    await persist(STORAGE.miniLeagues, updated, setMiniLeagues);
    return found;
  }, [miniLeagues, user]);

  const confirmReferral = useCallback(async (referralId: string, rewardType?: string, rewardDescription?: string) => {
    const updated = referrals.map((r) =>
      r.id === referralId
        ? { ...r, status: "confirmado" as const, rewardType: (rewardType ?? r.rewardType) as Referral["rewardType"], rewardDescription: rewardDescription ?? r.rewardDescription, confirmedAt: new Date().toISOString() }
        : r,
    );
    await persist(STORAGE.referrals, updated, setReferrals);
    await logAdmin("confirmar_referido", "referral", referralId);
  }, [referrals, logAdmin]);

  return (
    <AppContext.Provider value={{
      teams, players, tournaments, rounds, matches, quinielas, predictions,
      partidoDobles, tournamentPredictions, surprisePrizes, retoPerfecto: retoPerfecto,
      miniLeagues, referrals, referralConfig, notifications, adminLogs, isLoading,
      getTeam, getMatch, getRound, getQuiniela, getPrediction, getUserPredictions,
      getMyQuinielas, getActiveQuinielas, requestJoinQuiniela, createQuinielaRequest,
      savePrediction, setPartidoDoble, getPartidoDoble, saveTournamentPrediction,
      getTournamentPrediction, updateMatchResult, recalculatePoints, setGolDeOro,
      getLeaderboard, approveQuiniela, rejectQuiniela, validateQuiniela, confirmDeposit,
      activateQuiniela, deactivateQuiniela, updateQuinielaNotes, confirmParticipant,
      rejectParticipant, addSurprisePrize, setRetoPerfecto, createMiniLeague, joinMiniLeague,
      confirmReferral, addNotification, markNotificationRead, getMyNotifications,
      refresh, getActiveRound, isRoundLocked, isMatchLocked,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be inside AppProvider");
  return ctx;
}
