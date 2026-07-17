ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS logo_url text;
ALTER TABLE public.quinielas ADD COLUMN IF NOT EXISTS prediction_mode text NOT NULL DEFAULT 'simple';
ALTER TABLE public.quinielas ALTER COLUMN prediction_mode SET DEFAULT 'simple';
UPDATE public.quinielas SET prediction_mode = 'simple';
ALTER TABLE public.quinielas DROP CONSTRAINT IF EXISTS quinielas_prediction_mode_check;
ALTER TABLE public.quinielas ADD CONSTRAINT quinielas_prediction_mode_check CHECK (prediction_mode = 'simple');
ALTER TABLE public.quinielas ADD COLUMN IF NOT EXISTS selected_round_id uuid REFERENCES public.rounds(id) ON DELETE RESTRICT;

-- Retira exclusivamente el contenido demo identificado por los UUID fijos del seed anterior.
UPDATE public.quinielas SET tournament_id = NULL, selected_round_id = NULL
WHERE tournament_id = '22222222-2222-2222-2222-000000000001';
DELETE FROM public.matches WHERE id::text LIKE '44444444-4444-4444-4444-%';
DELETE FROM public.rounds WHERE id::text LIKE '33333333-3333-3333-3333-%';
DELETE FROM public.players WHERE id::text LIKE '55555555-5555-5555-5555-%';
DELETE FROM public.tournaments WHERE id = '22222222-2222-2222-2222-000000000001';
DELETE FROM public.teams WHERE id::text LIKE '11111111-1111-1111-1111-%';

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('team-logos', 'team-logos', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS team_logos_public_read ON storage.objects;
CREATE POLICY team_logos_public_read ON storage.objects FOR SELECT USING (bucket_id = 'team-logos');
DROP POLICY IF EXISTS team_logos_admin_insert ON storage.objects;
CREATE POLICY team_logos_admin_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'team-logos' AND public.is_admin(auth.uid()));
DROP POLICY IF EXISTS team_logos_admin_update ON storage.objects;
CREATE POLICY team_logos_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'team-logos' AND public.is_admin(auth.uid())) WITH CHECK (bucket_id = 'team-logos' AND public.is_admin(auth.uid()));
DROP POLICY IF EXISTS team_logos_admin_delete ON storage.objects;
CREATE POLICY team_logos_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'team-logos' AND public.is_admin(auth.uid()));

DROP POLICY IF EXISTS teams_admin_write ON public.teams;
CREATE POLICY teams_admin_write ON public.teams FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.recalculate_match_points(target_match_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target_match public.matches%ROWTYPE;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'Acceso denegado'; END IF;
  SELECT * INTO target_match FROM public.matches WHERE id = target_match_id AND status = 'finished';
  IF NOT FOUND THEN RAISE EXCEPTION 'Partido finalizado no encontrado'; END IF;
  UPDATE public.predictions p SET
    points_earned = CASE WHEN q.prediction_mode = 'simple' THEN CASE WHEN p.winner = CASE WHEN target_match.home_score > target_match.away_score THEN 'home'::prediction_winner WHEN target_match.away_score > target_match.home_score THEN 'away'::prediction_winner ELSE 'draw'::prediction_winner END THEN 1 ELSE 0 END ELSE public.calculate_prediction_points(p.winner, p.home_score, p.away_score, p.is_partido_doble, target_match.is_gol_de_oro, target_match.home_score, target_match.away_score) END,
    is_result_correct = p.winner = CASE WHEN target_match.home_score > target_match.away_score THEN 'home'::prediction_winner WHEN target_match.away_score > target_match.home_score THEN 'away'::prediction_winner ELSE 'draw'::prediction_winner END,
    is_exact_score = CASE WHEN q.prediction_mode = 'simple' THEN false ELSE p.home_score = target_match.home_score AND p.away_score = target_match.away_score END,
    is_calculated = true
  FROM public.quinielas q WHERE p.match_id = target_match_id AND q.id = p.quiniela_id;
  UPDATE public.profiles pr SET
    total_points = stats.points,
    total_predictions = stats.total,
    correct_predictions = stats.correct,
    exact_scores = stats.exact
  FROM (
    SELECT user_id, coalesce(sum(points_earned), 0)::int AS points, count(*)::int AS total,
      count(*) FILTER (WHERE is_result_correct)::int AS correct,
      count(*) FILTER (WHERE is_exact_score)::int AS exact
    FROM public.predictions WHERE is_calculated GROUP BY user_id
  ) stats
  WHERE pr.id = stats.user_id;
END;
$$;
