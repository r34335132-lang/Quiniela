import type { Prediction, UserStreak } from "./types";

export function updateStreak(
  streak: UserStreak,
  isCorrect: boolean,
): UserStreak {
  let { currentStreak, bestStreak, worstStreak } = streak;

  if (isCorrect) {
    currentStreak += 1;
    if (currentStreak > bestStreak) bestStreak = currentStreak;
  } else {
    if (currentStreak > 0 && currentStreak > worstStreak) {
      worstStreak = currentStreak;
    }
    currentStreak = 0;
  }

  return { ...streak, currentStreak, bestStreak, worstStreak };
}

export function getStreakLabel(streak: number): string {
  if (streak >= 10) return `🔥 ${streak} aciertos seguidos`;
  if (streak >= 5) return `🔥 ${streak} aciertos seguidos`;
  if (streak >= 3) return `📈 Racha de ${streak}`;
  if (streak === 0) return "🧊 Sin racha activa";
  return `📈 ${streak} aciertos seguidos`;
}

export function computeStreakFromPredictions(
  predictions: Prediction[],
  matchOrder: string[],
): { current: number; best: number; worst: number } {
  const sorted = matchOrder
    .map((matchId) => predictions.find((p) => p.matchId === matchId && p.isCalculated))
    .filter(Boolean) as Prediction[];

  let current = 0;
  let best = 0;
  let worst = 0;
  let coldRun = 0;

  for (const pred of sorted) {
    if (pred.isResultCorrect) {
      current += 1;
      coldRun = 0;
      if (current > best) best = current;
    } else {
      coldRun += 1;
      if (current > worst) worst = current;
      current = 0;
    }
  }

  return { current, best, worst: Math.max(worst, coldRun) };
}
