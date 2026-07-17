// ─── Enums y estados ─────────────────────────────────────────────────────────

export type UserRole = "usuario" | "organizador" | "administrador";

export type QuinielaStatus =
  | "pendiente"
  | "en_revision"
  | "validada"
  | "activa"
  | "finalizada"
  | "rechazada"
  | "cancelada";

export type QuinielaType = "general" | "privada" | "corporativa" | "amigos";
export type PredictionMode = "simple";

export type ParticipantStatus = "pendiente" | "confirmado" | "rechazado" | "eliminado";

export type ReferralStatus = "pendiente" | "confirmado" | "rechazado";

export type ReferralRewardType = "puntos" | "insignia" | "reconocimiento";

export type MiniLeagueStatus = "pendiente" | "activa" | "finalizada" | "rechazada";

export type TournamentPhase = "apertura" | "clausura" | "temporada" | "general";

export type NotificationType =
  | "jornada_iniciada"
  | "pronosticos_pendientes"
  | "partido_doble_hoy"
  | "gol_de_oro_publicado"
  | "subiste_posicion"
  | "bajaste_posicion"
  | "te_rebasaron"
  | "resultado_cargado"
  | "puntos_actualizados"
  | "insignia_ganada"
  | "quiniela_disponible"
  | "quiniela_aprobada"
  | "participacion_confirmada";

export type CornersRange = "0-3" | "4-6" | "7-9" | "10+";
export type CardsRange = "0-2" | "3-5" | "6+";
export type ShotsRange = "0-3" | "4-7" | "8+";
export type GoalsRange = "0-1" | "2-3" | "4+";
export type PossessionPick = "home" | "away" | "draw";

// ─── Entidades base ──────────────────────────────────────────────────────────

export interface Team {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  city: string;
  logoUrl?: string;
}

export interface Player {
  id: string;
  name: string;
  teamId: string;
  position: "GK" | "DEF" | "MID" | "FWD";
  number: number;
}

export interface Tournament {
  id: string;
  name: string;
  season: string;
  phase?: TournamentPhase;
  isActive: boolean;
  startedAt?: string;
  championTeamId?: string;
  topScorerPlayerId?: string;
  generalLeaderTeamId?: string;
}

export interface Round {
  id: string;
  tournamentId: string;
  number: number;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  isClosed: boolean;
  golDeOroMatchId?: string;
  retoPerfectoAccumulated?: boolean;
  retoPerfectoDescription?: string;
}

export interface MatchScorer {
  playerId: string;
  minute: number;
  isOwnGoal?: boolean;
  isPenalty?: boolean;
}

export interface Match {
  id: string;
  roundId: string;
  tournamentId: string;
  homeTeamId: string;
  awayTeamId: string;
  date: string;
  time: string;
  venue?: string;
  status: "pending" | "live" | "finished" | "cancelled";
  homeScore?: number;
  awayScore?: number;
  isGolDeOro?: boolean;
  homeCorners?: number;
  awayCorners?: number;
  homeYellowCards?: number;
  awayYellowCards?: number;
  homeRedCards?: number;
  awayRedCards?: number;
  homeShotsOnTarget?: number;
  awayShotsOnTarget?: number;
  homeSaves?: number;
  awaySaves?: number;
  homePossession?: number;
  awayPossession?: number;
  homeFouls?: number;
  awayFouls?: number;
  homeOffsides?: number;
  awayOffsides?: number;
  homePenaltiesScored?: number;
  awayPenaltiesScored?: number;
  scorers?: MatchScorer[];
  assists?: { playerId: string; minute: number }[];
  highlightedPlayerId?: string;
}

// ─── Quiniela y participantes ────────────────────────────────────────────────

export interface QuinielaParticipant {
  userId: string;
  status: ParticipantStatus;
  confirmedAt?: string;
  joinedAt: string;
}

export interface QuinielaCreateRequest {
  name: string;
  organizerName: string;
  tournamentId: string;
  tournamentName: string;
  roundId: string;
  quinielaType: QuinielaType;
  estimatedParticipants: number;
  rules?: string;
  predictionMode: PredictionMode;
  startDate: string;
  comments?: string;
}

export interface Quiniela {
  id: string;
  name: string;
  code: string;
  creatorId: string;
  organizerName: string;
  tournamentId: string;
  tournamentName?: string;
  roundId: string;
  quinielaType: QuinielaType;
  status: QuinielaStatus;
  estimatedParticipants?: number;
  rules?: string;
  predictionMode: PredictionMode;
  startDate?: string;
  comments?: string;
  isValidated: boolean;
  adminNotes?: string;
  participants: QuinielaParticipant[];
  isActive: boolean;
  createdAt: string;
}

// ─── Pronósticos ─────────────────────────────────────────────────────────────

export interface Prediction {
  id: string;
  userId: string;
  matchId: string;
  quinielaId: string;
  winner?: "home" | "away" | "draw";
  homeScore?: number;
  awayScore?: number;
  bothTeamsScore?: boolean;
  firstTeamToScore?: "home" | "away";
  cornersRange?: CornersRange;
  yellowCardsRange?: CardsRange;
  shotsOnTargetRange?: ShotsRange;
  totalGoalsRange?: GoalsRange;
  possession?: PossessionPick;
  isPartidoDoble?: boolean;
  pointsEarned?: number;
  isResultCorrect?: boolean;
  isExactScore?: boolean;
  isCalculated?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoundPartidoDoble {
  id: string;
  userId: string;
  quinielaId: string;
  roundId: string;
  matchId: string;
  createdAt: string;
}

export interface TournamentPrediction {
  id: string;
  userId: string;
  quinielaId: string;
  tournamentId: string;
  championTeamId?: string;
  generalLeaderTeamId?: string;
  topScorerPlayerId?: string;
  isLocked: boolean;
  championPoints?: number;
  leaderPoints?: number;
  scorerPoints?: number;
  createdAt: string;
}

// ─── Usuario ─────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  referralCode?: string;
  referredBy?: string;
  totalPoints: number;
  weeklyPoints: number;
  totalPredictions: number;
  correctPredictions: number;
  exactScores: number;
  currentStreak: number;
  bestStreak: number;
  worstStreak: number;
  badges: string[];
  createdAt: string;
}

// ─── Ranking y rachas ────────────────────────────────────────────────────────

export interface LeaderboardEntry {
  userId: string;
  username: string;
  totalPoints: number;
  weeklyPoints: number;
  rank: number;
  change: number;
  totalPredictions: number;
  correctPredictions: number;
  exactScores: number;
  currentStreak: number;
  bestStreak: number;
}

export interface UserStreak {
  userId: string;
  quinielaId: string;
  currentStreak: number;
  bestStreak: number;
  worstStreak: number;
}

// ─── Reconocimientos simbólicos y retos ──────────────────────────────────────

export interface SurprisePrize {
  id: string;
  quinielaId?: string;
  roundId?: string;
  title: string;
  description?: string;
  sponsorName?: string;
  winnerUserId?: string;
  isAwarded: boolean;
  createdAt: string;
}

export interface RetoPerfecto {
  id: string;
  quinielaId: string;
  roundId: string;
  winnerUserId?: string;
  isAccumulated: boolean;
  prizeDescription?: string;
  validatedAt?: string;
  createdAt: string;
}

// ─── Mini ligas ──────────────────────────────────────────────────────────────

export interface MiniLeague {
  id: string;
  name: string;
  code: string;
  creatorId: string;
  quinielaId?: string;
  category: string;
  status: MiniLeagueStatus;
  members: string[];
  createdAt: string;
}

// ─── Referidos ───────────────────────────────────────────────────────────────

export interface Referral {
  id: string;
  referrerId: string;
  referredUserId: string;
  referredUsername?: string;
  status: ReferralStatus;
  rewardType?: ReferralRewardType;
  rewardDescription?: string;
  confirmedAt?: string;
  createdAt: string;
}

export interface ReferralProgramConfig {
  isActive: boolean;
  defaultRewardType: ReferralRewardType;
  defaultRewardDescription: string;
}

// ─── Notificaciones ──────────────────────────────────────────────────────────

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

// ─── Logros ──────────────────────────────────────────────────────────────────

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
}

// ─── Estadísticas ────────────────────────────────────────────────────────────

export interface HistoricalStats {
  userId: string;
  username: string;
  phase: TournamentPhase;
  totalPoints: number;
  roundsWon: number;
  championships: number;
  correctPredictions: number;
  exactScores: number;
  bestStreak: number;
  accuracyPct: number;
}

export interface AdminLog {
  id: string;
  adminId: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
  createdAt: string;
}
