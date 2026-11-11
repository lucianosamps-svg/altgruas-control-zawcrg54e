-- Bloqueia a consulta e atualização da tabela pop_nero para todos os papéis exceto admin
-- Somente administradores da AltGruas (current_user_role() = 'admin') podem ler ou modificar POPs NeRo

DROP POLICY IF EXISTS "pop_nero_select_authenticated" ON public.pop_nero;
DROP POLICY IF EXISTS "pop_nero_update_manage" ON public.pop_nero;

CREATE POLICY "pop_nero_select_admin" ON public.pop_nero
  FOR SELECT
  TO authenticated
  USING (
    public.current_user_role() = 'admin'
  );

CREATE POLICY "pop_nero_update_admin" ON public.pop_nero
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.papel = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.papel = 'admin'
    )
  );
