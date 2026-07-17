import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { buildLeaderboard } from "@/constants/ranking";
import type { AdminLog, AppNotification, LeaderboardEntry, Match, MiniLeague, Player, Prediction, Quiniela, QuinielaCreateRequest, Referral, ReferralProgramConfig, RetoPerfecto, Round, RoundPartidoDoble, SurprisePrize, Team, Tournament, TournamentPrediction } from "@/constants/types";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";

const emptyReferralConfig: ReferralProgramConfig = { isActive: false, defaultRewardType: "insignia", defaultRewardDescription: "Insignia simbólica" };
const camel = (row: any) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), value]));
const mapTeam = (r: any): Team => camel(r) as unknown as Team;
const mapPlayer = (r: any): Player => camel(r) as unknown as Player;
const mapTournament = (r: any): Tournament => camel(r) as unknown as Tournament;
const mapRound = (r: any): Round => camel(r) as unknown as Round;
const mapMatch = (r: any): Match => ({ ...camel(r), date: r.match_date, time: r.match_time } as Match);
const mapPrediction = (r: any): Prediction => camel(r) as unknown as Prediction;
const mapQuiniela = (r: any): Quiniela => ({ ...camel(r), creatorId: r.organizer_id, roundId: r.selected_round_id, predictionMode: "simple", isActive: r.status === "activa", participants: (r.quiniela_participants ?? []).map((p: any) => camel(p)) } as Quiniela);

interface AppContextValue {
  teams: Team[]; players: Player[]; tournaments: Tournament[]; rounds: Round[]; matches: Match[]; quinielas: Quiniela[]; predictions: Prediction[];
  partidoDobles: RoundPartidoDoble[]; tournamentPredictions: TournamentPrediction[]; surprisePrizes: SurprisePrize[]; retoPerfecto: RetoPerfecto[];
  miniLeagues: MiniLeague[]; referrals: Referral[]; referralConfig: ReferralProgramConfig; notifications: AppNotification[]; adminLogs: AdminLog[]; isLoading: boolean;
  getTeam: (id: string) => Team | undefined; getMatch: (id: string) => Match | undefined; getRound: (id: string) => Round | undefined; getQuiniela: (id: string) => Quiniela | undefined;
  getPrediction: (matchId: string, quinielaId: string) => Prediction | undefined; getUserPredictions: (quinielaId: string) => Prediction[]; getMyQuinielas: () => Quiniela[]; getActiveQuinielas: () => Quiniela[];
  requestJoinQuiniela: (code: string) => Promise<Quiniela | null>; createQuinielaRequest: (request: QuinielaCreateRequest) => Promise<Quiniela>;
  savePrediction: (prediction: Omit<Prediction, "id" | "createdAt" | "updatedAt">) => Promise<void>; setPartidoDoble: (quinielaId: string, roundId: string, matchId: string) => Promise<boolean>;
  getPartidoDoble: (quinielaId: string, roundId: string) => RoundPartidoDoble | undefined; saveTournamentPrediction: (pred: Omit<TournamentPrediction, "id" | "createdAt">) => Promise<void>;
  getTournamentPrediction: (quinielaId: string, tournamentId: string) => TournamentPrediction | undefined; updateMatchResult: (matchId: string, updates: Partial<Match>) => Promise<void>;
  recalculatePoints: (matchId: string) => Promise<void>; setGolDeOro: (roundId: string, matchId: string) => Promise<void>; getLeaderboard: (quinielaId?: string) => LeaderboardEntry[];
  approveQuiniela: (id: string) => Promise<void>; rejectQuiniela: (id: string, notes?: string) => Promise<void>; validateQuiniela: (id: string) => Promise<void>;
  activateQuiniela: (id: string) => Promise<void>; deactivateQuiniela: (id: string) => Promise<void>; updateQuinielaNotes: (id: string, notes: string) => Promise<void>;
  confirmParticipant: (qid: string, uid: string) => Promise<void>; rejectParticipant: (qid: string, uid: string) => Promise<void>;
  addSurprisePrize: (value: Omit<SurprisePrize, "id" | "createdAt">) => Promise<void>; setRetoPerfecto: (value: Omit<RetoPerfecto, "id" | "createdAt">) => Promise<void>;
  createMiniLeague: (name: string, category: string, qid?: string) => Promise<MiniLeague>; joinMiniLeague: (code: string) => Promise<MiniLeague | null>;
  confirmReferral: (id: string, rewardType?: string, rewardDescription?: string) => Promise<void>; addNotification: (value: Omit<AppNotification, "id" | "createdAt" | "isRead">) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>; getMyNotifications: () => AppNotification[]; refresh: () => Promise<void>; getActiveRound: () => Round | undefined;
  isRoundLocked: (id: string) => boolean; isMatchLocked: (match: Match) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user, users, refreshUsers } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]); const [players, setPlayers] = useState<Player[]>([]); const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [rounds, setRounds] = useState<Round[]>([]); const [matches, setMatches] = useState<Match[]>([]); const [quinielas, setQuinielas] = useState<Quiniela[]>([]); const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [partidoDobles, setPartidoDobles] = useState<RoundPartidoDoble[]>([]); const [tournamentPredictions, setTournamentPredictions] = useState<TournamentPrediction[]>([]);
  const [surprisePrizes, setSurprisePrizes] = useState<SurprisePrize[]>([]); const [retoPerfecto, setRetoPerfectoState] = useState<RetoPerfecto[]>([]); const [miniLeagues, setMiniLeagues] = useState<MiniLeague[]>([]);
  const [referrals] = useState<Referral[]>([]); const [notifications, setNotifications] = useState<AppNotification[]>([]); const [adminLogs] = useState<AdminLog[]>([]); const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) { setIsLoading(false); return; }
    setIsLoading(true);
    const [teamR, playerR, tournamentR, roundR, matchR, quinielaR, predictionR, doubleR, tournamentPredictionR, symbolicR, challengeR, leagueR, notificationR] = await Promise.all([
      supabase.from("teams").select("*").order("name"), supabase.from("players").select("*").order("name"), supabase.from("tournaments").select("*").order("created_at", { ascending: false }),
      supabase.from("rounds").select("*").order("number"), supabase.from("matches").select("*").order("match_date"), supabase.from("quinielas").select("*, quiniela_participants(*)").order("created_at", { ascending: false }),
      supabase.from("predictions").select("*"), supabase.from("round_partido_doble").select("*"), supabase.from("tournament_predictions").select("*"),
      supabase.from("symbolic_recognitions").select("*"), supabase.from("reto_perfecto").select("*"), supabase.from("mini_leagues").select("*"), supabase.from("notifications").select("*").eq("user_id", user.id),
    ]);
    const critical = [teamR, tournamentR, matchR, quinielaR, predictionR].find((r) => r.error);
    if (critical?.error) throw critical.error;
    setTeams((teamR.data ?? []).map(mapTeam)); setPlayers((playerR.data ?? []).map(mapPlayer)); setTournaments((tournamentR.data ?? []).map(mapTournament)); setRounds((roundR.data ?? []).map(mapRound));
    setMatches((matchR.data ?? []).map(mapMatch)); setQuinielas((quinielaR.data ?? []).map(mapQuiniela)); setPredictions((predictionR.data ?? []).map(mapPrediction));
    setPartidoDobles((doubleR.data ?? []).map(camel) as unknown as RoundPartidoDoble[]); setTournamentPredictions((tournamentPredictionR.data ?? []).map(camel) as unknown as TournamentPrediction[]);
    setSurprisePrizes((symbolicR.data ?? []).map(camel) as unknown as SurprisePrize[]); setRetoPerfectoState((challengeR.data ?? []).map(camel) as unknown as RetoPerfecto[]); setMiniLeagues((leagueR.data ?? []).map(camel) as unknown as MiniLeague[]); setNotifications((notificationR.data ?? []).map(camel) as unknown as AppNotification[]);
    setIsLoading(false);
  }, [user]);

  useEffect(() => { refresh().catch(() => setIsLoading(false)); }, [refresh]);
  const updateQ = useCallback(async (id: string, values: Record<string, unknown>) => { const { error } = await supabase.from("quinielas").update(values).eq("id", id); if (error) throw error; await refresh(); }, [refresh]);
  const getTeam = useCallback((id: string) => teams.find((v) => v.id === id), [teams]); const getMatch = useCallback((id: string) => matches.find((v) => v.id === id), [matches]); const getRound = useCallback((id: string) => rounds.find((v) => v.id === id), [rounds]); const getQuiniela = useCallback((id: string) => quinielas.find((v) => v.id === id), [quinielas]);
  const isMatchLocked = useCallback((m: Match) => ["live", "finished", "cancelled"].includes(m.status), []); const isRoundLocked = useCallback((id: string) => matches.some((m) => m.roundId === id && isMatchLocked(m)), [matches, isMatchLocked]);
  const getPrediction = useCallback((matchId: string, qid: string) => predictions.find((p) => p.userId === user?.id && p.matchId === matchId && p.quinielaId === qid), [predictions, user]);
  const getUserPredictions = useCallback((qid: string) => predictions.filter((p) => p.userId === user?.id && p.quinielaId === qid), [predictions, user]);
  const getMyQuinielas = useCallback(() => quinielas.filter((q) => q.creatorId === user?.id || q.participants.some((p) => p.userId === user?.id && p.status !== "eliminado")), [quinielas, user]);
  const getActiveQuinielas = useCallback(() => quinielas.filter((q) => q.status === "activa"), [quinielas]);
  const getPartidoDoble = useCallback((qid: string, rid: string) => partidoDobles.find((p) => p.userId === user?.id && p.quinielaId === qid && p.roundId === rid), [partidoDobles, user]);
  const getTournamentPrediction = useCallback((qid: string, tid: string) => tournamentPredictions.find((p) => p.userId === user?.id && p.quinielaId === qid && p.tournamentId === tid), [tournamentPredictions, user]);
  const getLeaderboard = useCallback((qid?: string) => buildLeaderboard(users, predictions, qid, new Map()), [users, predictions]);
  const getMyNotifications = useCallback(() => notifications.filter((n) => n.userId === user?.id), [notifications, user]);

  const requestJoinQuiniela = useCallback(async (code: string) => {
    if (!user) return null;
    const found = quinielas.find((q) => q.code.toUpperCase() === code.trim().toUpperCase() && q.status === "activa");
    if (!found) return null;
    const existing = found.participants.find((p) => p.userId === user.id);
    if (existing?.status === "confirmado") return found;
    const { error } = await supabase.from("quiniela_participants").upsert({
      quiniela_id: found.id,
      user_id: user.id,
      status: "confirmado",
      confirmed_at: new Date().toISOString(),
    }, { onConflict: "quiniela_id,user_id" });
    if (error) throw error;
    await refresh();
    return found;
  }, [quinielas, user, refresh]);
  const createQuinielaRequest = useCallback(async (r: QuinielaCreateRequest) => { if (!user) throw new Error("Sesión requerida"); if (!r.tournamentId || !r.roundId) throw new Error("Selecciona una liga y una jornada"); const code = Math.random().toString(36).slice(2, 8).toUpperCase(); const { data, error } = await supabase.from("quinielas").insert({ name: r.name, code, organizer_id: user.id, organizer_name: r.organizerName, tournament_id: r.tournamentId, selected_round_id: r.roundId, tournament_name: r.tournamentName, quiniela_type: r.quinielaType, prediction_mode: "simple", estimated_participants: r.estimatedParticipants, group_rules: r.rules, start_date: r.startDate || null, comments: r.comments }).select().single(); if (error) throw error; await supabase.from("quiniela_participants").insert({ quiniela_id: data.id, user_id: user.id, status: "confirmado", confirmed_at: new Date().toISOString() }); await refresh(); return mapQuiniela({ ...data, quiniela_participants: [] }); }, [user, refresh]);
  const savePrediction = useCallback(async (p: Omit<Prediction, "id" | "createdAt" | "updatedAt">) => { if (!user) return; const match = matches.find((m) => m.id === p.matchId); if (match && isMatchLocked(match)) throw new Error("Este partido ya está cerrado"); const { error } = await supabase.from("predictions").upsert({ user_id: user.id, match_id: p.matchId, quiniela_id: p.quinielaId, winner: p.winner, home_score: p.homeScore, away_score: p.awayScore, is_partido_doble: p.isPartidoDoble ?? false, both_teams_score: p.bothTeamsScore, first_team_to_score: p.firstTeamToScore, corners_range: p.cornersRange, yellow_cards_range: p.yellowCardsRange, shots_on_target_range: p.shotsOnTargetRange, total_goals_range: p.totalGoalsRange, possession: p.possession }, { onConflict: "user_id,match_id,quiniela_id" }); if (error) throw error; await refresh(); }, [user, matches, isMatchLocked, refresh]);
  const setPartidoDoble = useCallback(async (qid: string, rid: string, mid: string) => { if (!user) return false; const { error } = await supabase.from("round_partido_doble").upsert({ user_id: user.id, quiniela_id: qid, round_id: rid, match_id: mid }, { onConflict: "user_id,quiniela_id,round_id" }); if (error) return false; await refresh(); return true; }, [user, refresh]);
  const saveTournamentPrediction = useCallback(async (p: Omit<TournamentPrediction, "id" | "createdAt">) => { if (!user) return; const { error } = await supabase.from("tournament_predictions").upsert({ user_id: user.id, quiniela_id: p.quinielaId, tournament_id: p.tournamentId, champion_team_id: p.championTeamId, general_leader_team_id: p.generalLeaderTeamId, top_scorer_player_id: p.topScorerPlayerId }, { onConflict: "user_id,quiniela_id,tournament_id" }); if (error) throw error; await refresh(); }, [user, refresh]);
  const updateMatchResult = useCallback(async (id: string, u: Partial<Match>) => { const { error } = await supabase.from("matches").update({ home_score: u.homeScore, away_score: u.awayScore, status: u.status }).eq("id", id); if (error) throw error; await refresh(); }, [refresh]);
  const recalculatePoints = useCallback(async (id: string) => { const { error } = await supabase.rpc("recalculate_match_points", { target_match_id: id }); if (error) throw error; await Promise.all([refresh(), refreshUsers()]); }, [refresh, refreshUsers]);
  const setGolDeOro = useCallback(async (rid: string, mid: string) => { const { error } = await supabase.from("rounds").update({ gol_de_oro_match_id: mid }).eq("id", rid); if (error) throw error; await refresh(); }, [refresh]);
  const participantStatus = useCallback(async (qid: string, uid: string, status: string) => { const { error } = await supabase.from("quiniela_participants").update({ status, confirmed_at: status === "confirmado" ? new Date().toISOString() : null, confirmed_by: user?.id }).eq("quiniela_id", qid).eq("user_id", uid); if (error) throw error; await refresh(); }, [user, refresh]);
  const addSurprisePrize = useCallback(async (v: Omit<SurprisePrize, "id" | "createdAt">) => { const { error } = await supabase.from("symbolic_recognitions").insert({ quiniela_id: v.quinielaId, round_id: v.roundId, title: v.title, description: v.description, recipient_user_id: v.winnerUserId, created_by: user?.id }); if (error) throw error; await refresh(); }, [user, refresh]);
  const setRetoPerfecto = useCallback(async (v: Omit<RetoPerfecto, "id" | "createdAt">) => { const { error } = await supabase.from("reto_perfecto").insert({ quiniela_id: v.quinielaId, round_id: v.roundId, winner_user_id: v.winnerUserId, is_accumulated: false, prize_description: v.prizeDescription }); if (error) throw error; await refresh(); }, [refresh]);
  const createMiniLeague = useCallback(async (name: string, category: string, qid?: string) => { if (!user) throw new Error("Sesión requerida"); const code = Math.random().toString(36).slice(2, 8).toUpperCase(); const { data, error } = await supabase.from("mini_leagues").insert({ name, code, creator_id: user.id, category, quiniela_id: qid }).select().single(); if (error) throw error; await refresh(); return camel(data) as unknown as MiniLeague; }, [user, refresh]);
  const joinMiniLeague = useCallback(async (code: string) => { const found = miniLeagues.find((l) => l.code === code.toUpperCase()); return found ?? null; }, [miniLeagues]);
  const addNotification = useCallback(async (v: Omit<AppNotification, "id" | "createdAt" | "isRead">) => { const { error } = await supabase.from("notifications").insert({ user_id: v.userId, type: v.type, title: v.title, body: v.body }); if (error) throw error; await refresh(); }, [refresh]);
  const markNotificationRead = useCallback(async (id: string) => { await supabase.from("notifications").update({ is_read: true }).eq("id", id); await refresh(); }, [refresh]);
  const confirmReferral = useCallback(async () => {}, []);

  const value = useMemo<AppContextValue>(() => ({ teams, players, tournaments, rounds, matches, quinielas, predictions, partidoDobles, tournamentPredictions, surprisePrizes, retoPerfecto, miniLeagues, referrals, referralConfig: emptyReferralConfig, notifications, adminLogs, isLoading, getTeam, getMatch, getRound, getQuiniela, getPrediction, getUserPredictions, getMyQuinielas, getActiveQuinielas, requestJoinQuiniela, createQuinielaRequest, savePrediction, setPartidoDoble, getPartidoDoble, saveTournamentPrediction, getTournamentPrediction, updateMatchResult, recalculatePoints, setGolDeOro, getLeaderboard, approveQuiniela: (id) => updateQ(id, { status: "activa", is_validated: true }), rejectQuiniela: (id, notes) => updateQ(id, { status: "rechazada", admin_notes: notes }), validateQuiniela: (id) => updateQ(id, { is_validated: true, status: "validada" }), activateQuiniela: (id) => updateQ(id, { status: "activa" }), deactivateQuiniela: (id) => updateQ(id, { status: "cancelada" }), updateQuinielaNotes: (id, notes) => updateQ(id, { admin_notes: notes }), confirmParticipant: (q, u) => participantStatus(q, u, "confirmado"), rejectParticipant: (q, u) => participantStatus(q, u, "rechazado"), addSurprisePrize, setRetoPerfecto, createMiniLeague, joinMiniLeague, confirmReferral, addNotification, markNotificationRead, getMyNotifications, refresh, getActiveRound: () => rounds.find((r) => r.isActive), isRoundLocked, isMatchLocked }), [teams, players, tournaments, rounds, matches, quinielas, predictions, partidoDobles, tournamentPredictions, surprisePrizes, retoPerfecto, miniLeagues, referrals, notifications, adminLogs, isLoading, getTeam, getMatch, getRound, getQuiniela, getPrediction, getUserPredictions, getMyQuinielas, getActiveQuinielas, requestJoinQuiniela, createQuinielaRequest, savePrediction, setPartidoDoble, getPartidoDoble, saveTournamentPrediction, getTournamentPrediction, updateMatchResult, recalculatePoints, setGolDeOro, getLeaderboard, updateQ, participantStatus, addSurprisePrize, setRetoPerfecto, createMiniLeague, joinMiniLeague, confirmReferral, addNotification, markNotificationRead, getMyNotifications, refresh, isRoundLocked, isMatchLocked]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() { const ctx = useContext(AppContext); if (!ctx) throw new Error("useApp must be inside AppProvider"); return ctx; }
