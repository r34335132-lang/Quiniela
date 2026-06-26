-- Quiniela Deportiva — Schema completo
-- Plataforma social de pronósticos por puntos (sin pagos in-app)

-- ─── Extensiones ─────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Enums ───────────────────────────────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('usuario', 'organizador', 'administrador');

CREATE TYPE quiniela_status AS ENUM (
  'pendiente',
  'en_revision',
  'validada',
  'deposito_confirmado',
  'activa',
  'finalizada',
  'rechazada',
  'cancelada'
);

CREATE TYPE quiniela_type AS ENUM ('general', 'privada', 'corporativa', 'amigos');

CREATE TYPE participant_status AS ENUM ('pendiente', 'confirmado', 'rechazado', 'eliminado');

CREATE TYPE match_status AS ENUM ('pending', 'live', 'finished', 'cancelled');

CREATE TYPE prediction_winner AS ENUM ('home', 'draw', 'away');

CREATE TYPE tournament_phase AS ENUM ('apertura', 'clausura', 'temporada', 'general');

CREATE TYPE mini_league_status AS ENUM ('pendiente', 'activa', 'finalizada', 'rechazada');

CREATE TYPE referral_status AS ENUM ('pendiente', 'confirmado', 'rechazado');

CREATE TYPE referral_reward_type AS ENUM ('puntos_vip', 'rifa', 'insignia', 'descuento_externo');

CREATE TYPE notification_type AS ENUM (
  'jornada_iniciada',
  'pronosticos_pendientes',
  'partido_doble_hoy',
  'gol_de_oro_publicado',
  'subiste_posicion',
  'bajaste_posicion',
  'te_rebasaron',
  'resultado_cargado',
  'puntos_actualizados',
  'insignia_ganada',
  'quiniela_disponible',
  'quiniela_aprobada',
  'participacion_confirmada'
);

CREATE TYPE admin_action AS ENUM (
  'aprobar_quiniela',
  'rechazar_quiniela',
  'validar_quiniela',
  'confirmar_deposito',
  'activar_quiniela',
  'desactivar_quiniela',
  'cargar_resultado',
  'marcar_gol_de_oro',
  'publicar_premio',
  'confirmar_participante',
  'confirmar_referido'
);

-- ─── Perfiles (extiende auth.users) ──────────────────────────────────────────
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  display_name TEXT,
  email TEXT,
  role user_role NOT NULL DEFAULT 'usuario',
  referral_code TEXT UNIQUE,
  referred_by UUID REFERENCES profiles(id),
  total_points INT NOT NULL DEFAULT 0,
  weekly_points INT NOT NULL DEFAULT 0,
  total_predictions INT NOT NULL DEFAULT 0,
  correct_predictions INT NOT NULL DEFAULT 0,
  exact_scores INT NOT NULL DEFAULT 0,
  current_streak INT NOT NULL DEFAULT 0,
  best_streak INT NOT NULL DEFAULT 0,
  worst_streak INT NOT NULL DEFAULT 0,
  push_token TEXT,
  notifications_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_referral_code ON profiles(referral_code);
CREATE INDEX idx_profiles_role ON profiles(role);

-- ─── Equipos (genéricos, sin logos oficiales) ────────────────────────────────
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  primary_color TEXT NOT NULL DEFAULT '#1a1a2e',
  secondary_color TEXT NOT NULL DEFAULT '#16213e',
  city TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Jugadores ───────────────────────────────────────────────────────────────
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position TEXT CHECK (position IN ('GK', 'DEF', 'MID', 'FWD')),
  number INT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_players_team ON players(team_id);

-- ─── Torneos ─────────────────────────────────────────────────────────────────
CREATE TABLE tournaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  season TEXT NOT NULL,
  phase tournament_phase NOT NULL DEFAULT 'temporada',
  is_active BOOLEAN NOT NULL DEFAULT false,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  champion_team_id UUID REFERENCES teams(id),
  top_scorer_player_id UUID REFERENCES players(id),
  general_leader_team_id UUID REFERENCES teams(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Jornadas ────────────────────────────────────────────────────────────────
CREATE TABLE rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  number INT NOT NULL,
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT false,
  is_closed BOOLEAN NOT NULL DEFAULT false,
  gol_de_oro_match_id UUID,
  reto_perfecto_accumulated BOOLEAN NOT NULL DEFAULT false,
  reto_perfecto_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, number)
);

CREATE INDEX idx_rounds_tournament ON rounds(tournament_id);

-- ─── Partidos ────────────────────────────────────────────────────────────────
CREATE TABLE matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  home_team_id UUID NOT NULL REFERENCES teams(id),
  away_team_id UUID NOT NULL REFERENCES teams(id),
  match_date DATE NOT NULL,
  match_time TIME NOT NULL,
  venue TEXT,
  status match_status NOT NULL DEFAULT 'pending',
  home_score INT,
  away_score INT,
  is_gol_de_oro BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_matches_round ON matches(round_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_date ON matches(match_date);

ALTER TABLE rounds
  ADD CONSTRAINT fk_rounds_gol_de_oro
  FOREIGN KEY (gol_de_oro_match_id) REFERENCES matches(id) ON DELETE SET NULL;

-- ─── Quinielas ───────────────────────────────────────────────────────────────
CREATE TABLE quinielas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  organizer_id UUID NOT NULL REFERENCES profiles(id),
  organizer_name TEXT NOT NULL,
  tournament_id UUID REFERENCES tournaments(id),
  tournament_name TEXT,
  quiniela_type quiniela_type NOT NULL DEFAULT 'general',
  status quiniela_status NOT NULL DEFAULT 'pendiente',
  estimated_participants INT,
  external_cost TEXT,
  physical_prizes TEXT,
  start_date DATE,
  comments TEXT,
  is_validated BOOLEAN NOT NULL DEFAULT false,
  is_deposit_confirmed BOOLEAN NOT NULL DEFAULT false,
  admin_notes TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_quinielas_status ON quinielas(status);
CREATE INDEX idx_quinielas_organizer ON quinielas(organizer_id);
CREATE INDEX idx_quinielas_code ON quinielas(code);

-- ─── Participantes ───────────────────────────────────────────────────────────
CREATE TABLE quiniela_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiniela_id UUID NOT NULL REFERENCES quinielas(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status participant_status NOT NULL DEFAULT 'pendiente',
  confirmed_by UUID REFERENCES profiles(id),
  confirmed_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (quiniela_id, user_id)
);

CREATE INDEX idx_participants_quiniela ON quiniela_participants(quiniela_id);
CREATE INDEX idx_participants_user ON quiniela_participants(user_id);
CREATE INDEX idx_participants_status ON quiniela_participants(status);

-- ─── Pronósticos ─────────────────────────────────────────────────────────────
CREATE TABLE predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  quiniela_id UUID NOT NULL REFERENCES quinielas(id) ON DELETE CASCADE,
  winner prediction_winner,
  home_score INT,
  away_score INT,
  is_partido_doble BOOLEAN NOT NULL DEFAULT false,
  points_earned INT NOT NULL DEFAULT 0,
  is_result_correct BOOLEAN,
  is_exact_score BOOLEAN,
  is_calculated BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, match_id, quiniela_id)
);

CREATE INDEX idx_predictions_user ON predictions(user_id);
CREATE INDEX idx_predictions_match ON predictions(match_id);
CREATE INDEX idx_predictions_quiniela ON predictions(quiniela_id);

-- ─── Partido Doble por jornada ───────────────────────────────────────────────
CREATE TABLE round_partido_doble (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  quiniela_id UUID NOT NULL REFERENCES quinielas(id) ON DELETE CASCADE,
  round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, quiniela_id, round_id)
);

-- ─── Predicciones de campeón ─────────────────────────────────────────────────
CREATE TABLE tournament_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  quiniela_id UUID NOT NULL REFERENCES quinielas(id) ON DELETE CASCADE,
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  champion_team_id UUID REFERENCES teams(id),
  general_leader_team_id UUID REFERENCES teams(id),
  top_scorer_player_id UUID REFERENCES players(id),
  is_locked BOOLEAN NOT NULL DEFAULT false,
  champion_points INT NOT NULL DEFAULT 0,
  leader_points INT NOT NULL DEFAULT 0,
  scorer_points INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, quiniela_id, tournament_id)
);

-- ─── Ranking snapshots (movimiento de posición) ──────────────────────────────
CREATE TABLE ranking_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiniela_id UUID NOT NULL REFERENCES quinielas(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  round_id UUID REFERENCES rounds(id),
  rank INT NOT NULL,
  total_points INT NOT NULL DEFAULT 0,
  correct_predictions INT NOT NULL DEFAULT 0,
  exact_scores INT NOT NULL DEFAULT 0,
  current_streak INT NOT NULL DEFAULT 0,
  rank_change INT NOT NULL DEFAULT 0,
  snapshot_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ranking_quiniela ON ranking_snapshots(quiniela_id, snapshot_at DESC);

-- ─── Rachas ──────────────────────────────────────────────────────────────────
CREATE TABLE user_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  quiniela_id UUID NOT NULL REFERENCES quinielas(id) ON DELETE CASCADE,
  current_streak INT NOT NULL DEFAULT 0,
  best_streak INT NOT NULL DEFAULT 0,
  worst_streak INT NOT NULL DEFAULT 0,
  last_result BOOLEAN,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, quiniela_id)
);

-- ─── Premios sorpresa ────────────────────────────────────────────────────────
CREATE TABLE surprise_prizes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiniela_id UUID REFERENCES quinielas(id) ON DELETE CASCADE,
  round_id UUID REFERENCES rounds(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  sponsor_name TEXT,
  winner_user_id UUID REFERENCES profiles(id),
  is_awarded BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Reto Perfecto ───────────────────────────────────────────────────────────
CREATE TABLE reto_perfecto (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiniela_id UUID NOT NULL REFERENCES quinielas(id) ON DELETE CASCADE,
  round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  winner_user_id UUID REFERENCES profiles(id),
  is_accumulated BOOLEAN NOT NULL DEFAULT false,
  prize_description TEXT,
  validated_by UUID REFERENCES profiles(id),
  validated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (quiniela_id, round_id)
);

-- ─── Mini ligas ──────────────────────────────────────────────────────────────
CREATE TABLE mini_leagues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  creator_id UUID NOT NULL REFERENCES profiles(id),
  quiniela_id UUID REFERENCES quinielas(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'amigos',
  status mini_league_status NOT NULL DEFAULT 'pendiente',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE mini_league_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mini_league_id UUID NOT NULL REFERENCES mini_leagues(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (mini_league_id, user_id)
);

-- ─── Referidos ───────────────────────────────────────────────────────────────
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  referred_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status referral_status NOT NULL DEFAULT 'pendiente',
  reward_type referral_reward_type,
  reward_description TEXT,
  confirmed_by UUID REFERENCES profiles(id),
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (referred_user_id)
);

CREATE TABLE referral_program_config (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  is_active BOOLEAN NOT NULL DEFAULT true,
  default_reward_type referral_reward_type DEFAULT 'insignia',
  default_reward_description TEXT DEFAULT 'Insignia de referidor',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO referral_program_config (id) VALUES (1);

-- ─── Logros e insignias ──────────────────────────────────────────────────────
CREATE TABLE badge_definitions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'award',
  points_required INT DEFAULT 0
);

CREATE TABLE user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  badge_id TEXT NOT NULL REFERENCES badge_definitions(id),
  quiniela_id UUID REFERENCES quinielas(id),
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_id, quiniela_id)
);

INSERT INTO badge_definitions (id, name, description, icon) VALUES
  ('first_prediction', 'Primer Pronóstico', 'Realizaste tu primer pronóstico', 'star'),
  ('round_winner', 'Líder de Jornada', 'Ganaste una jornada', 'trending-up'),
  ('streak_10', 'Racha de 10', '10 aciertos consecutivos', 'zap'),
  ('rounds_won_3', '3 Jornadas Ganadas', 'Ganaste 3 jornadas', 'award'),
  ('tournament_champion', 'Campeón del Torneo', 'Ganaste el torneo', 'award'),
  ('best_streak', 'Mejor Racha', 'Alcanzaste la mejor racha del torneo', 'flame'),
  ('exact_score', 'Marcador Exacto', 'Acierto de marcador exacto', 'target'),
  ('reto_perfecto', 'Reto Perfecto', 'Aciertas todos los resultados de una jornada', 'check-circle'),
  ('founding_member', 'Participante Fundador', 'Miembro fundador de una quiniela', 'users'),
  ('top_referrer', 'Referidor Destacado', 'Referiste participantes confirmados', 'share-2');

-- ─── Notificaciones ──────────────────────────────────────────────────────────
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);

-- ─── Logs administrativos ────────────────────────────────────────────────────
CREATE TABLE admin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES profiles(id),
  action admin_action NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_admin_logs_admin ON admin_logs(admin_id, created_at DESC);

-- ─── Estadísticas históricas ─────────────────────────────────────────────────
CREATE TABLE historical_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  quiniela_id UUID REFERENCES quinielas(id),
  tournament_id UUID REFERENCES tournaments(id),
  phase tournament_phase NOT NULL DEFAULT 'general',
  total_points INT NOT NULL DEFAULT 0,
  rounds_won INT NOT NULL DEFAULT 0,
  championships INT NOT NULL DEFAULT 0,
  correct_predictions INT NOT NULL DEFAULT 0,
  exact_scores INT NOT NULL DEFAULT 0,
  best_streak INT NOT NULL DEFAULT 0,
  accuracy_pct NUMERIC(5,2) DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_historical_user ON historical_stats(user_id, phase);

-- ─── Configuración global ────────────────────────────────────────────────────
CREATE TABLE app_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO app_config (key, value) VALUES
  ('whatsapp_admin_number', '"524424096826"'),
  ('disclaimer', '"Esta aplicación es independiente y no está afiliada, patrocinada ni respaldada por ninguna liga, club o marca deportiva oficial."'),
  ('referrals_enabled', 'true'),
  ('scoring', '{"result_points": 1, "exact_score_bonus": 3, "partido_doble_multiplier": 2, "gol_de_oro_multiplier": 2, "max_multiplier": 2, "champion_prediction_points": 5}');

-- ─── Funciones auxiliares ──────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION is_admin(uid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = uid AND role = 'administrador'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_organizer_of(uid UUID, qid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM quinielas WHERE id = qid AND organizer_id = uid
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION is_confirmed_participant(uid UUID, qid UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM quiniela_participants
    WHERE quiniela_id = qid AND user_id = uid AND status = 'confirmado'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Calcular puntos de un pronóstico
CREATE OR REPLACE FUNCTION calculate_prediction_points(
  p_winner prediction_winner,
  p_home_score INT,
  p_away_score INT,
  p_is_partido_doble BOOLEAN,
  p_is_gol_de_oro BOOLEAN,
  m_home_score INT,
  m_away_score INT
)
RETURNS INT AS $$
DECLARE
  real_winner prediction_winner;
  pred_winner prediction_winner;
  base_points INT := 0;
  multiplier NUMERIC := 1;
  scoring JSONB;
BEGIN
  SELECT value INTO scoring FROM app_config WHERE key = 'scoring';

  real_winner := CASE
    WHEN m_home_score > m_away_score THEN 'home'::prediction_winner
    WHEN m_away_score > m_home_score THEN 'away'::prediction_winner
    ELSE 'draw'::prediction_winner
  END;

  pred_winner := CASE
    WHEN p_home_score > p_away_score THEN 'home'::prediction_winner
    WHEN p_away_score > p_home_score THEN 'away'::prediction_winner
    ELSE 'draw'::prediction_winner
  END;

  IF pred_winner = real_winner THEN
    base_points := (scoring->>'result_points')::INT;

    IF p_home_score = m_home_score AND p_away_score = m_away_score THEN
      base_points := base_points + (scoring->>'exact_score_bonus')::INT;
    END IF;

    IF p_is_partido_doble THEN
      multiplier := multiplier * (scoring->>'partido_doble_multiplier')::NUMERIC;
    END IF;

    IF p_is_gol_de_oro THEN
      multiplier := multiplier * (scoring->>'gol_de_oro_multiplier')::NUMERIC;
    END IF;

    IF multiplier > (scoring->>'max_multiplier')::NUMERIC THEN
      multiplier := (scoring->>'max_multiplier')::NUMERIC;
    END IF;

    RETURN FLOOR(base_points * multiplier);
  END IF;

  RETURN 0;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger: actualizar updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER quinielas_updated_at BEFORE UPDATE ON quinielas
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER predictions_updated_at BEFORE UPDATE ON predictions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER matches_updated_at BEFORE UPDATE ON matches
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Trigger: crear perfil al registrarse
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, username, email, referral_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    NEW.email,
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─── Row Level Security ────────────────────────────────────────────────────────

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE quinielas ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiniela_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE round_partido_doble ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournament_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE mini_leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE mini_league_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE surprise_prizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reto_perfecto ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE ranking_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_streaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE historical_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE badge_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_program_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_config ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY profiles_select ON profiles FOR SELECT USING (true);
CREATE POLICY profiles_update_own ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY profiles_admin_all ON profiles FOR ALL USING (is_admin(auth.uid()));

-- Teams, players, tournaments, rounds, matches (lectura pública)
CREATE POLICY teams_read ON teams FOR SELECT USING (true);
CREATE POLICY players_read ON players FOR SELECT USING (true);
CREATE POLICY tournaments_read ON tournaments FOR SELECT USING (true);
CREATE POLICY rounds_read ON rounds FOR SELECT USING (true);
CREATE POLICY matches_read ON matches FOR SELECT USING (true);
CREATE POLICY matches_admin_write ON matches FOR ALL USING (is_admin(auth.uid()));

-- Quinielas
CREATE POLICY quinielas_select ON quinielas FOR SELECT USING (
  status IN ('activa', 'finalizada')
  OR organizer_id = auth.uid()
  OR is_admin(auth.uid())
  OR EXISTS (
    SELECT 1 FROM quiniela_participants qp
    WHERE qp.quiniela_id = quinielas.id AND qp.user_id = auth.uid()
  )
);

CREATE POLICY quinielas_insert ON quinielas FOR INSERT WITH CHECK (organizer_id = auth.uid());
CREATE POLICY quinielas_update_organizer ON quinielas FOR UPDATE USING (
  organizer_id = auth.uid() OR is_admin(auth.uid())
);
CREATE POLICY quinielas_admin ON quinielas FOR ALL USING (is_admin(auth.uid()));

-- Participantes
CREATE POLICY participants_select ON quiniela_participants FOR SELECT USING (
  user_id = auth.uid()
  OR is_admin(auth.uid())
  OR is_organizer_of(auth.uid(), quiniela_id)
);

CREATE POLICY participants_insert ON quiniela_participants FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY participants_update ON quiniela_participants FOR UPDATE USING (
  is_admin(auth.uid()) OR is_organizer_of(auth.uid(), quiniela_id)
);

-- Pronósticos
CREATE POLICY predictions_select ON predictions FOR SELECT USING (
  user_id = auth.uid()
  OR is_admin(auth.uid())
  OR is_confirmed_participant(auth.uid(), quiniela_id)
);

CREATE POLICY predictions_insert ON predictions FOR INSERT WITH CHECK (
  user_id = auth.uid()
  AND is_confirmed_participant(auth.uid(), quiniela_id)
);

CREATE POLICY predictions_update ON predictions FOR UPDATE USING (user_id = auth.uid());

-- Partido doble
CREATE POLICY partido_doble_select ON round_partido_doble FOR SELECT USING (true);
CREATE POLICY partido_doble_insert ON round_partido_doble FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY partido_doble_update ON round_partido_doble FOR UPDATE USING (user_id = auth.uid());

-- Notificaciones
CREATE POLICY notifications_own ON notifications FOR ALL USING (user_id = auth.uid());

-- Mini ligas
CREATE POLICY mini_leagues_read ON mini_leagues FOR SELECT USING (true);
CREATE POLICY mini_leagues_create ON mini_leagues FOR INSERT WITH CHECK (creator_id = auth.uid());
CREATE POLICY mini_leagues_admin ON mini_leagues FOR ALL USING (is_admin(auth.uid()));

CREATE POLICY mini_league_members_read ON mini_league_members FOR SELECT USING (true);
CREATE POLICY mini_league_members_join ON mini_league_members FOR INSERT WITH CHECK (user_id = auth.uid());

-- Referidos
CREATE POLICY referrals_select ON referrals FOR SELECT USING (
  referrer_id = auth.uid() OR referred_user_id = auth.uid() OR is_admin(auth.uid())
);
CREATE POLICY referrals_admin ON referrals FOR ALL USING (is_admin(auth.uid()));

-- Badges
CREATE POLICY badges_read ON badge_definitions FOR SELECT USING (true);
CREATE POLICY user_badges_read ON user_badges FOR SELECT USING (true);
CREATE POLICY user_badges_admin ON user_badges FOR ALL USING (is_admin(auth.uid()));

-- Admin logs (solo admin)
CREATE POLICY admin_logs_admin ON admin_logs FOR ALL USING (is_admin(auth.uid()));

-- Premios, reto perfecto
CREATE POLICY surprise_prizes_read ON surprise_prizes FOR SELECT USING (true);
CREATE POLICY surprise_prizes_admin ON surprise_prizes FOR ALL USING (is_admin(auth.uid()));
CREATE POLICY reto_perfecto_read ON reto_perfecto FOR SELECT USING (true);
CREATE POLICY reto_perfecto_admin ON reto_perfecto FOR ALL USING (is_admin(auth.uid()));

-- Config
CREATE POLICY app_config_read ON app_config FOR SELECT USING (true);
CREATE POLICY app_config_admin ON app_config FOR ALL USING (is_admin(auth.uid()));
CREATE POLICY referral_config_read ON referral_program_config FOR SELECT USING (true);
CREATE POLICY referral_config_admin ON referral_program_config FOR ALL USING (is_admin(auth.uid()));

-- Ranking y stats
CREATE POLICY ranking_read ON ranking_snapshots FOR SELECT USING (true);
CREATE POLICY ranking_admin ON ranking_snapshots FOR ALL USING (is_admin(auth.uid()));
CREATE POLICY streaks_read ON user_streaks FOR SELECT USING (true);
CREATE POLICY streaks_own ON user_streaks FOR ALL USING (user_id = auth.uid() OR is_admin(auth.uid()));
CREATE POLICY historical_read ON historical_stats FOR SELECT USING (true);

-- Tournament predictions
CREATE POLICY tournament_pred_select ON tournament_predictions FOR SELECT USING (
  user_id = auth.uid() OR is_confirmed_participant(auth.uid(), quiniela_id)
);
CREATE POLICY tournament_pred_insert ON tournament_predictions FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY tournament_pred_update ON tournament_predictions FOR UPDATE USING (user_id = auth.uid());

-- Rounds admin write
CREATE POLICY rounds_admin ON rounds FOR ALL USING (is_admin(auth.uid()));
CREATE POLICY tournaments_admin ON tournaments FOR ALL USING (is_admin(auth.uid()));
