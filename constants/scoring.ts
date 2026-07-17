import type { Match, Prediction } from "./types";

/** Quiniela fácil: 1 punto por acertar local / empate / visitante. */
export const SCORING = {
  resultPoints: 1,
  exactScoreBonus: 0,
  partidoDobleMultiplier: 1,
  golDeOroMultiplier: 1,
  maxMultiplier: 1,
  championPredictionPoints: 5,
} as const;

function getWinner(home: number, away: number): "home" | "away" | "draw" {
  if (home > away) return "home";
  if (away > home) return "away";
  return "draw";
}

export interface ScoringOptions {
  isPartidoDoble?: boolean;
  isGolDeOro?: boolean;
}

export interface ScoringResult {
  points: number;
  isResultCorrect: boolean;
  isExactScore: boolean;
}

export function calculatePoints(
  prediction: Prediction,
  match: Match,
  _options: ScoringOptions = {},
): ScoringResult {
  if (
    match.status !== "finished" ||
    match.homeScore === undefined ||
    match.awayScore === undefined
  ) {
    return { points: 0, isResultCorrect: false, isExactScore: false };
  }

  const realWinner = getWinner(match.homeScore, match.awayScore);
  const predWinner =
    prediction.winner ??
    getWinner(prediction.homeScore ?? 0, prediction.awayScore ?? 0);
  const isResultCorrect = predWinner === realWinner;

  return {
    points: isResultCorrect ? SCORING.resultPoints : 0,
    isResultCorrect,
    isExactScore: false,
  };
}

export const BADGES: Record<string, { id: string; name: string; description: string; icon: string }> = {
  first_prediction: {
    id: "first_prediction",
    name: "Primer Pronóstico",
    description: "Realizaste tu primer pronóstico",
    icon: "star",
  },
  round_winner: {
    id: "round_winner",
    name: "Líder de Jornada",
    description: "Ganaste una jornada",
    icon: "trending-up",
  },
  streak_10: {
    id: "streak_10",
    name: "Racha de 10",
    description: "10 aciertos consecutivos",
    icon: "zap",
  },
  rounds_won_3: {
    id: "rounds_won_3",
    name: "3 Jornadas Ganadas",
    description: "Ganaste 3 jornadas",
    icon: "award",
  },
  tournament_champion: {
    id: "tournament_champion",
    name: "Campeón del Torneo",
    description: "Ganaste el torneo",
    icon: "award",
  },
  best_streak: {
    id: "best_streak",
    name: "Mejor Racha",
    description: "Alcanzaste la mejor racha del torneo",
    icon: "flame",
  },
  reto_perfecto: {
    id: "reto_perfecto",
    name: "Reto Perfecto",
    description: "Aciertas todos los resultados de una jornada",
    icon: "check-circle",
  },
  founding_member: {
    id: "founding_member",
    name: "Participante Fundador",
    description: "Miembro fundador de una quiniela",
    icon: "users",
  },
  top_referrer: {
    id: "top_referrer",
    name: "Referidor Destacado",
    description: "Referiste participantes confirmados",
    icon: "share-2",
  },
};

export const QUINIELA_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pendiente: { label: "Pendiente", color: "#8899BB" },
  en_revision: { label: "En revisión", color: "#FFB020" },
  validada: { label: "Validada", color: "#00C4FF" },
  activa: { label: "Activa", color: "#00E676" },
  finalizada: { label: "Finalizada", color: "#8899BB" },
  rechazada: { label: "Rechazada", color: "#FF4560" },
  cancelada: { label: "Cancelada", color: "#8899BB" },
};

export const PARTICIPANT_STATUS_LABELS: Record<string, string> = {
  pendiente: "Pendiente de confirmación",
  confirmado: "Confirmado",
  rechazado: "Rechazado",
  eliminado: "Eliminado",
};
