ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS badges jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, username, email)
  VALUES (NEW.id, COALESCE(NULLIF(pg_catalog.btrim(NEW.raw_user_meta_data->>'username'), ''), pg_catalog.split_part(NEW.email, '@', 1)), NEW.email)
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id AND role = 'usuario');
ALTER TABLE public.quinielas ADD COLUMN IF NOT EXISTS group_rules text;
ALTER TABLE public.predictions ADD COLUMN IF NOT EXISTS both_teams_score boolean;
ALTER TABLE public.predictions ADD COLUMN IF NOT EXISTS first_team_to_score text CHECK (first_team_to_score IN ('home', 'away'));
ALTER TABLE public.predictions ADD COLUMN IF NOT EXISTS corners_range text;
ALTER TABLE public.predictions ADD COLUMN IF NOT EXISTS yellow_cards_range text;
ALTER TABLE public.predictions ADD COLUMN IF NOT EXISTS shots_on_target_range text;
ALTER TABLE public.predictions ADD COLUMN IF NOT EXISTS total_goals_range text;
ALTER TABLE public.predictions ADD COLUMN IF NOT EXISTS possession text CHECK (possession IN ('home', 'away', 'draw'));

CREATE TABLE IF NOT EXISTS public.symbolic_recognitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiniela_id uuid REFERENCES public.quinielas(id) ON DELETE CASCADE,
  round_id uuid REFERENCES public.rounds(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  recipient_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.symbolic_recognitions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS symbolic_recognitions_read ON public.symbolic_recognitions;
CREATE POLICY symbolic_recognitions_read ON public.symbolic_recognitions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS symbolic_recognitions_admin_write ON public.symbolic_recognitions;
CREATE POLICY symbolic_recognitions_admin_write ON public.symbolic_recognitions FOR ALL TO authenticated USING (public.is_admin(auth.uid())) WITH CHECK (public.is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.delete_my_account() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM auth.users WHERE id = auth.uid();
END;
$$;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM public;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

CREATE OR REPLACE FUNCTION public.protect_profile_fields() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    NEW.role := OLD.role;
    NEW.total_points := OLD.total_points;
    NEW.weekly_points := OLD.weekly_points;
    NEW.total_predictions := OLD.total_predictions;
    NEW.correct_predictions := OLD.correct_predictions;
    NEW.exact_scores := OLD.exact_scores;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_profile_fields_trigger ON public.profiles;
CREATE TRIGGER protect_profile_fields_trigger BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();

CREATE OR REPLACE FUNCTION public.protect_prediction_score() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    NEW.points_earned := CASE WHEN TG_OP = 'INSERT' THEN 0 ELSE OLD.points_earned END;
    NEW.is_result_correct := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.is_result_correct END;
    NEW.is_exact_score := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.is_exact_score END;
    NEW.is_calculated := CASE WHEN TG_OP = 'INSERT' THEN false ELSE OLD.is_calculated END;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_prediction_score_trigger ON public.predictions;
CREATE TRIGGER protect_prediction_score_trigger BEFORE INSERT OR UPDATE ON public.predictions FOR EACH ROW EXECUTE FUNCTION public.protect_prediction_score();

CREATE OR REPLACE FUNCTION public.recalculate_match_points(target_match_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target_match public.matches%ROWTYPE;
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN RAISE EXCEPTION 'Acceso denegado'; END IF;
  SELECT * INTO target_match FROM public.matches WHERE id = target_match_id AND status = 'finished';
  IF NOT FOUND THEN RAISE EXCEPTION 'Partido finalizado no encontrado'; END IF;
  UPDATE public.predictions p SET
    points_earned = public.calculate_prediction_points(p.winner, p.home_score, p.away_score, p.is_partido_doble, target_match.is_gol_de_oro, target_match.home_score, target_match.away_score),
    is_result_correct = p.winner = CASE WHEN target_match.home_score > target_match.away_score THEN 'home'::prediction_winner WHEN target_match.away_score > target_match.home_score THEN 'away'::prediction_winner ELSE 'draw'::prediction_winner END,
    is_exact_score = p.home_score = target_match.home_score AND p.away_score = target_match.away_score,
    is_calculated = true
  WHERE p.match_id = target_match_id;
  UPDATE public.profiles pr SET
    total_points = stats.points,
    total_predictions = stats.total,
    correct_predictions = stats.correct,
    exact_scores = stats.exact
  FROM (SELECT user_id, coalesce(sum(points_earned), 0)::int points, count(*)::int total, count(*) FILTER (WHERE is_result_correct)::int correct, count(*) FILTER (WHERE is_exact_score)::int exact FROM public.predictions WHERE is_calculated GROUP BY user_id) stats
  WHERE pr.id = stats.user_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.recalculate_match_points(uuid) TO authenticated;

UPDATE public.quinielas SET external_cost = NULL, physical_prizes = NULL, is_deposit_confirmed = false;
