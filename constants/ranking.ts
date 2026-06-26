import type { LeaderboardEntry, Prediction, User } from "./types";

export function buildLeaderboard(
  users: User[],
  predictions: Prediction[],
  quinielaId?: string,
  previousRanks?: Map<string, number>,
): LeaderboardEntry[] {
  const filtered = quinielaId
    ? predictions.filter((p) => p.quinielaId === quinielaId)
    : predictions;

  const userStats = new Map<string, {
    totalPoints: number;
    correctPredictions: number;
    exactScores: number;
    totalPredictions: number;
  }>();

  for (const pred of filtered) {
    const stats = userStats.get(pred.userId) ?? {
      totalPoints: 0,
      correctPredictions: 0,
      exactScores: 0,
      totalPredictions: 0,
    };
    stats.totalPoints += pred.pointsEarned ?? 0;
    stats.totalPredictions += 1;
    if (pred.isResultCorrect) stats.correctPredictions += 1;
    if (pred.isExactScore) stats.exactScores += 1;
    userStats.set(pred.userId, stats);
  }

  const entries: LeaderboardEntry[] = users
    .filter((u) => userStats.has(u.id) || !quinielaId)
    .map((u) => {
      const stats = userStats.get(u.id);
      return {
        userId: u.id,
        username: u.username,
        totalPoints: stats?.totalPoints ?? u.totalPoints,
        weeklyPoints: u.weeklyPoints,
        rank: 0,
        change: 0,
        totalPredictions: stats?.totalPredictions ?? u.totalPredictions,
        correctPredictions: stats?.correctPredictions ?? u.correctPredictions,
        exactScores: stats?.exactScores ?? u.exactScores ?? 0,
        currentStreak: u.currentStreak,
        bestStreak: u.bestStreak,
      };
    })
    .sort((a, b) => b.totalPoints - a.totalPoints);

  return entries.map((e, i) => {
    const rank = i + 1;
    const prevRank = previousRanks?.get(e.userId);
    const change = prevRank !== undefined ? prevRank - rank : 0;
    return { ...e, rank, change };
  });
}

export function getRankMovementText(entry: LeaderboardEntry, previousRank?: number): string | null {
  if (previousRank === undefined) return null;
  if (entry.rank < previousRank) return `Subiste al ${entry.rank}.º lugar`;
  if (entry.rank > previousRank) return `Bajaste al ${entry.rank}.º lugar`;
  return "Te mantuviste en tu posición";
}

export function getOvertakeText(
  myEntry: LeaderboardEntry,
  otherEntry: LeaderboardEntry,
): string | null {
  if (otherEntry.change > 0 && myEntry.change < 0 && otherEntry.rank < myEntry.rank) {
    return `Te rebasó ${otherEntry.username}`;
  }
  return null;
}
