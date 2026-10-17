-- Migração: Ajuste de permissões de RLS para perfis Operador e Sinaleiro
-- Regra de negócio AltGruas:
-- 1. Operador e Sinaleiro NÃO acessam matriz POP nem POPs NeRo (pop_nero)
-- 2. Operador e Sinaleiro NÃO acessam o painel de solicitações (solicitacoes_servico SELECT bloqueado)
-- 3. Operador e Sinaleiro PODEM abrir/criar solicitações de serviço (solicitacoes_servico INSERT liberado)

-- ============================================================================
-- 1. Tabela pop_nero (SELECT restrito, bloqueando operador e sinaleiro)
-- ============================================================================
DROP POLICY IF EXISTS "pop_nero_select_authenticated" ON public.pop_nero;
DROP POLICY IF EXISTS "pop_nero_select" ON public.pop_nero;

CREATE POLICY "pop_nero_select_authenticated" ON public.pop_nero
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_diagnostico', 'sst')
    AND NOT (public.current_user_role() IN ('operador', 'sinaleiro'))
  );

-- ============================================================================
-- 2. Tabela solicitacoes_servico (SELECT restrito: apenas equipe interna autorizada e construtora dona)
-- Operador e sinaleiro ficam EXCLUÍDOS da visualização do painel de solicitações.
-- ============================================================================
DROP POLICY IF EXISTS "solicitacoes_servico_select" ON public.solicitacoes_servico;

CREATE POLICY "solicitacoes_servico_select" ON public.solicitacoes_servico
  FOR SELECT TO authenticated
  USING (
    (
      public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico', 'sst')
    )
    OR (
      public.current_user_role() = 'construtora'
      AND (
        (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
        OR solicitante_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- 3. Tabela solicitacoes_servico (INSERT: operador e sinaleiro PODEM criar solicitações)
-- ============================================================================
DROP POLICY IF EXISTS "solicitacoes_servico_insert" ON public.solicitacoes_servico;

CREATE POLICY "solicitacoes_servico_insert" ON public.solicitacoes_servico
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'tecnico',
      'construtora',
      'operador',
      'sinaleiro',
      'sst'
    )
  );
