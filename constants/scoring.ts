import type { Match, Prediction } from "./types";

function getCornersRange(total: number): string {
  if (total <= 3) return "0-3";
  if (total <= 6) return "4-6";
  if (total <= 9) return "7-9";
  return "10+";
}

function getCardsRange(total: number): string {
  if (total <= 2) return "0-2";
  if (total <= 5) return "3-5";
  return "6+";
}

function getShotsRange(total: number): string {
  if (total <= 3) return "0-3";
  if (total <= 7) return "4-7";
  return "8+";
}

function getSavesRange(total: number): string {
  if (total <= 2) return "0-2";
  if (total <= 5) return "3-5";
  return "6+";
}

function getGoalsRange(total: number): string {
  if (total <= 1) return "0-1";
  if (total <= 3) return "2-3";
  return "4+";
}

function getFoulsRange(total: number): string {
  if (total <= 8) return "0-8";
  if (total <= 15) return "9-15";
  return "16+";
}

function getOffsidesRange(total: number): string {
  if (total <= 2) return "0-2";
  if (total <= 5) return "3-5";
  return "6+";
}

export function calculatePoints(prediction: Prediction, match: Match): number {
  if (
    match.status !== "finished" ||
    match.homeScore === undefined ||
    match.awayScore === undefined
  ) {
    return 0;
  }

  let points = 0;
  const rH = match.homeScore;
  const rA = match.awayScore;
  const pH = prediction.homeScore ?? 0;
  const pA = prediction.awayScore ?? 0;

  const realWinner = rH > rA ? "home" : rA > rH ? "away" : "draw";
  const predWinner = pH > pA ? "home" : pA > pH ? "away" : "draw";

  if (pH === rH && pA === rA) points += 5;
  if (predWinner === realWinner) points += 3;
  if (Math.abs(pH - pA) === Math.abs(rH - rA)) points += 2;
  if (pH + pA === rH + rA) points += 2;
  if (pH === rH) points += 1;
  if (pA === rA) points += 1;

  const realBoth = rH > 0 && rA > 0;
  if (prediction.bothTeamsScore !== undefined && prediction.bothTeamsScore === realBoth) points += 1;

  if (prediction.firstTeamToScore && match.scorers && match.scorers.length > 0) {
    const firstScorer = match.scorers[0];
    const firstTeam = match.homeTeamId === firstScorer.playerId ? "home" : "away";
    if (prediction.firstTeamToScore === firstTeam) points += 1;
  }

  if (match.homeCorners !== undefined && match.awayCorners !== undefined) {
    const totalCorners = match.homeCorners + match.awayCorners;
    if (prediction.cornersRange === getCornersRange(totalCorners)) points += 1;
  }

  if (match.homeYellowCards !== undefined && match.awayYellowCards !== undefined) {
    const totalYellow = match.homeYellowCards + match.awayYellowCards;
    if (prediction.yellowCardsRange === getCardsRange(totalYellow)) points += 1;
  }

  if (match.homeShotsOnTarget !== undefined && match.awayShotsOnTarget !== undefined) {
    const totalShots = match.homeShotsOnTarget + match.awayShotsOnTarget;
    if (prediction.shotsOnTargetRange === getShotsRange(totalShots)) points += 1;
  }

  if (match.homeSaves !== undefined && match.awaySaves !== undefined) {
    const totalSaves = match.homeSaves + match.awaySaves;
    if (prediction.savesRange === getSavesRange(totalSaves)) points += 1;
  }

  if (prediction.totalGoalsRange === getGoalsRange(rH + rA)) points += 1;

  if (match.homeFouls !== undefined && match.awayFouls !== undefined) {
    const totalFouls = match.homeFouls + match.awayFouls;
    if (prediction.foulRange === getFoulsRange(totalFouls)) points += 1;
  }

  if (match.homeOffsides !== undefined && match.awayOffsides !== undefined) {
    const totalOffsides = match.homeOffsides + match.awayOffsides;
    if (prediction.offsidesRange === getOffsidesRange(totalOffsides)) points += 1;
  }

  if (match.homePossession !== undefined && prediction.possession) {
    const homePoss = match.homePossession;
    const realPoss = homePoss > 55 ? "home" : homePoss < 45 ? "away" : "draw";
    if (prediction.possession === realPoss) points += 1;
  }

  return points;
}

export const BADGES = {
  first_prediction: { id: "first_prediction", name: "Primer Pronóstico", icon: "star" },
  streak_3: { id: "streak_3", name: "Racha de 3", icon: "zap" },
  streak_5: { id: "streak_5", name: "Racha de 5", icon: "award" },
  top_10: { id: "top_10", name: "Top 10", icon: "trending-up" },
  top_3: { id: "top_3", name: "Podio", icon: "award" },
  perfect_week: { id: "perfect_week", name: "Semana Perfecta", icon: "check-circle" },
};
