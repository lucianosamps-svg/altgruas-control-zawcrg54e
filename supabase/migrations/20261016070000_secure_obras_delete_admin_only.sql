-- Migração para exclusão segura de obras exclusiva para papel admin
-- 1. Garante que a FK de equipamentos para obras faça ON DELETE SET NULL
--    Assim, se uma obra for excluída diretamente, os equipamentos não são bloqueados nem excluídos,
--    permanecendo na frota com obra_atual_id = NULL e preservando todo o seu histórico (eventos, docs, fotos).
ALTER TABLE public.equipamentos
  DROP CONSTRAINT IF EXISTS equipamentos_obra_atual_id_fkey;

ALTER TABLE public.equipamentos
  ADD CONSTRAINT equipamentos_obra_atual_id_fkey
  FOREIGN KEY (obra_atual_id) REFERENCES public.obras(id) ON DELETE SET NULL;

-- 2. Reforça/Garante que a política DELETE na tabela obras seja restrita exclusivamente ao papel 'admin'
DROP POLICY IF EXISTS "obras_delete_authenticated" ON public.obras;

CREATE POLICY "obras_delete_authenticated" ON public.obras
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');
