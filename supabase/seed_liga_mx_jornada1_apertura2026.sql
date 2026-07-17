-- Liga MX Apertura 2026 · Jornada 1 (16-18 jul)
-- Pégalo en Supabase → SQL Editor → Run
-- Idempotente: puedes volver a ejecutarlo sin duplicar (usa UUIDs fijos).

BEGIN;

-- ─── Equipos (18) ────────────────────────────────────────────────────────────
INSERT INTO public.teams (id, name, short_name, primary_color, secondary_color, city, is_active)
VALUES
  ('a1000000-0000-4000-8000-000000000001', 'Club América',        'AME', '#FFD700', '#000080', 'Ciudad de México', true),
  ('a1000000-0000-4000-8000-000000000002', 'Guadalajara',         'CHI', '#E31C23', '#FFFFFF', 'Guadalajara', true),
  ('a1000000-0000-4000-8000-000000000003', 'Cruz Azul',           'CAZ', '#0033A0', '#FFFFFF', 'Ciudad de México', true),
  ('a1000000-0000-4000-8000-000000000004', 'Tigres UANL',         'TIG', '#F7B500', '#003366', 'San Nicolás de los Garza', true),
  ('a1000000-0000-4000-8000-000000000005', 'Monterrey',           'MTY', '#003DA5', '#FFFFFF', 'Monterrey', true),
  ('a1000000-0000-4000-8000-000000000006', 'Toluca',              'TOL', '#E31C23', '#FFFFFF', 'Toluca', true),
  ('a1000000-0000-4000-8000-000000000007', 'Pumas UNAM',          'PUM', '#002554', '#C4A35A', 'Ciudad de México', true),
  ('a1000000-0000-4000-8000-000000000008', 'Santos Laguna',       'SAN', '#78BE20', '#FFFFFF', 'Torreón', true),
  ('a1000000-0000-4000-8000-000000000009', 'Pachuca',             'PAC', '#003DA5', '#FFFFFF', 'Pachuca', true),
  ('a1000000-0000-4000-8000-000000000010', 'Atlas',               'ATL', '#E31C23', '#000000', 'Guadalajara', true),
  ('a1000000-0000-4000-8000-000000000011', 'León',                'LEO', '#007A33', '#FFFFFF', 'León', true),
  ('a1000000-0000-4000-8000-000000000012', 'Necaxa',              'NEC', '#E31C23', '#FFFFFF', 'Aguascalientes', true),
  ('a1000000-0000-4000-8000-000000000013', 'Puebla',              'PUE', '#003DA5', '#FFFFFF', 'Puebla', true),
  ('a1000000-0000-4000-8000-000000000014', 'Querétaro',           'QUE', '#003DA5', '#000000', 'Querétaro', true),
  ('a1000000-0000-4000-8000-000000000015', 'Atlético de San Luis','ASL', '#E31C23', '#003DA5', 'San Luis Potosí', true),
  ('a1000000-0000-4000-8000-000000000016', 'FC Juárez',           'JUA', '#78BE20', '#000000', 'Ciudad Juárez', true),
  ('a1000000-0000-4000-8000-000000000017', 'Tijuana',             'TIJ', '#E31C23', '#000000', 'Tijuana', true),
  ('a1000000-0000-4000-8000-000000000018', 'Atlante',             'ANT', '#003DA5', '#8B0000', 'Ciudad de México', true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  short_name = EXCLUDED.short_name,
  primary_color = EXCLUDED.primary_color,
  secondary_color = EXCLUDED.secondary_color,
  city = EXCLUDED.city,
  is_active = true;

-- ─── Torneo ──────────────────────────────────────────────────────────────────
INSERT INTO public.tournaments (id, name, season, phase, is_active, started_at)
VALUES (
  'b2000000-0000-4000-8000-000000000001',
  'Liga MX',
  'Apertura 2026',
  'apertura',
  true,
  '2026-07-16T00:00:00Z'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  season = EXCLUDED.season,
  phase = EXCLUDED.phase,
  is_active = true,
  started_at = EXCLUDED.started_at;

-- ─── Jornada 1 ───────────────────────────────────────────────────────────────
-- Si ya existía otra Jornada 1 de este torneo, la reemplaza (y sus partidos).
DELETE FROM public.matches
WHERE round_id IN (
  SELECT id FROM public.rounds
  WHERE tournament_id = 'b2000000-0000-4000-8000-000000000001' AND number = 1
);
DELETE FROM public.rounds
WHERE tournament_id = 'b2000000-0000-4000-8000-000000000001' AND number = 1;

INSERT INTO public.rounds (
  id, tournament_id, number, name, start_date, end_date, is_active, is_closed
)
VALUES (
  'c3000000-0000-4000-8000-000000000001',
  'b2000000-0000-4000-8000-000000000001',
  1,
  'Jornada 1',
  '2026-07-16',
  '2026-07-18',
  true,
  false
);

-- ─── Partidos Jornada 1 ──────────────────────────────────────────────────────
-- Horarios en hora del centro de México (como TIME local de la app)

INSERT INTO public.matches (
  id, round_id, tournament_id, home_team_id, away_team_id,
  match_date, match_time, venue, status
)
VALUES
  -- Jueves 16 jul
  (
    'd4000000-0000-4000-8000-000000000001',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000012', -- Necaxa
    'a1000000-0000-4000-8000-000000000018', -- Atlante
    '2026-07-16', '19:00', 'Estadio Victoria', 'pending'
  ),
  (
    'd4000000-0000-4000-8000-000000000002',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000017', -- Tijuana
    'a1000000-0000-4000-8000-000000000004', -- Tigres
    '2026-07-16', '21:00', 'Estadio Caliente', 'pending'
  ),

  -- Viernes 17 jul
  (
    'd4000000-0000-4000-8000-000000000003',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000015', -- Atlético de San Luis
    'a1000000-0000-4000-8000-000000000003', -- Cruz Azul
    '2026-07-17', '19:00', 'Estadio Libertad Financiera', 'pending'
  ),
  (
    'd4000000-0000-4000-8000-000000000004',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000011', -- León
    'a1000000-0000-4000-8000-000000000010', -- Atlas
    '2026-07-17', '19:00', 'Nou Camp', 'pending'
  ),
  (
    'd4000000-0000-4000-8000-000000000005',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000016', -- FC Juárez
    'a1000000-0000-4000-8000-000000000013', -- Puebla
    '2026-07-17', '21:00', 'Olímpico Benito Juárez', 'pending'
  ),

  -- Sábado 18 jul
  (
    'd4000000-0000-4000-8000-000000000006',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000007', -- Pumas
    'a1000000-0000-4000-8000-000000000009', -- Pachuca
    '2026-07-18', '17:00', 'Olímpico Universitario', 'pending'
  ),
  (
    'd4000000-0000-4000-8000-000000000007',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000005', -- Monterrey
    'a1000000-0000-4000-8000-000000000008', -- Santos Laguna
    '2026-07-18', '19:00', 'Estadio BBVA', 'pending'
  ),
  (
    'd4000000-0000-4000-8000-000000000008',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000002', -- Chivas
    'a1000000-0000-4000-8000-000000000006', -- Toluca
    '2026-07-18', '19:00', 'Estadio Akron', 'pending'
  ),
  (
    'd4000000-0000-4000-8000-000000000009',
    'c3000000-0000-4000-8000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'a1000000-0000-4000-8000-000000000014', -- Querétaro
    'a1000000-0000-4000-8000-000000000001', -- América
    '2026-07-18', '21:00', 'La Corregidora', 'pending'
  );

COMMIT;

-- Verificación rápida:
-- SELECT t.short_name AS local, t2.short_name AS visita, m.match_date, m.match_time, m.venue
-- FROM matches m
-- JOIN teams t ON t.id = m.home_team_id
-- JOIN teams t2 ON t2.id = m.away_team_id
-- WHERE m.round_id = 'c3000000-0000-4000-8000-000000000001'
-- ORDER BY m.match_date, m.match_time;
