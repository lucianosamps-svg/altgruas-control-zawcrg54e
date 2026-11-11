-- Atualiza a política de UPDATE de pop_nero para permitir exclusivamente admin
DROP POLICY IF EXISTS "pop_nero_update_manage" ON public.pop_nero;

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
