export interface Team {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  city: string;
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
  isActive: boolean;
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

export type CornersRange = "0-3" | "4-6" | "7-9" | "10+";
export type CardsRange = "0-2" | "3-5" | "6+";
export type ShotsRange = "0-3" | "4-7" | "8+";
export type SavesRange = "0-2" | "3-5" | "6+";
export type GoalsRange = "0-1" | "2-3" | "4+";
export type FoulsRange = "0-8" | "9-15" | "16+";
export type OffsidesRange = "0-2" | "3-5" | "6+";
export type PossessionPick = "home" | "draw" | "away";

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
  firstScorerId?: string;
  lastScorerId?: string;
  cornersRange?: CornersRange;
  yellowCardsRange?: CardsRange;
  shotsOnTargetRange?: ShotsRange;
  savesRange?: SavesRange;
  totalGoalsRange?: GoalsRange;
  foulRange?: FoulsRange;
  offsidesRange?: OffsidesRange;
  possession?: PossessionPick;
  pointsEarned?: number;
  isCalculated?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Quiniela {
  id: string;
  name: string;
  code: string;
  creatorId: string;
  tournamentId: string;
  participants: string[];
  isActive: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  role: "user" | "admin" | "superadmin";
  totalPoints: number;
  weeklyPoints: number;
  totalPredictions: number;
  correctPredictions: number;
  badges: string[];
  createdAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  totalPoints: number;
  weeklyPoints: number;
  rank: number;
  change: number;
  totalPredictions: number;
  correctPredictions: number;
}
