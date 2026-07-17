-- Permite que los miembros de una quiniela vean a todos los participantes
-- (antes RLS solo dejaba ver tu propia fila → "1 jugador").

CREATE OR REPLACE FUNCTION public.is_member_of(uid uuid, qid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.quiniela_participants
    WHERE quiniela_id = qid
      AND user_id = uid
      AND status IN ('confirmado', 'pendiente')
  );
$$;

DROP POLICY IF EXISTS participants_select ON public.quiniela_participants;
CREATE POLICY participants_select ON public.quiniela_participants
FOR SELECT
USING (
  user_id = auth.uid()
  OR public.is_admin(auth.uid())
  OR public.is_organizer_of(auth.uid(), quiniela_id)
  OR public.is_member_of(auth.uid(), quiniela_id)
);
