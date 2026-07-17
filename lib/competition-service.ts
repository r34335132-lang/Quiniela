import { supabase } from "@/lib/supabase";

export async function createTournament(name: string, season: string) {
  const { data, error } = await supabase.from("tournaments").insert({ name: name.trim(), season: season.trim(), phase: "temporada", is_active: true, started_at: new Date().toISOString() }).select().single();
  if (error) throw error; return data;
}

export async function createRound(input: { tournamentId: string; number: number; name: string; startDate: string; endDate: string }) {
  const { data, error } = await supabase.from("rounds").insert({ tournament_id: input.tournamentId, number: input.number, name: input.name.trim(), start_date: input.startDate, end_date: input.endDate, is_active: true, is_closed: false }).select().single();
  if (error) throw error; return data;
}

export async function createMatch(input: { tournamentId: string; roundId: string; homeTeamId: string; awayTeamId: string; date: string; time: string; venue?: string }) {
  const { data, error } = await supabase.from("matches").insert({ tournament_id: input.tournamentId, round_id: input.roundId, home_team_id: input.homeTeamId, away_team_id: input.awayTeamId, match_date: input.date, match_time: input.time, venue: input.venue?.trim() || null, status: "pending" }).select().single();
  if (error) throw error; return data;
}
