-- ============================================================================
-- MIGRATION: 20261109180000_portal_cliente_relatorios_atendimento.sql
--
-- CORREÇÃO DE ENTREGA DE SERVIÇO (achado de 09/11/2026):
-- o cliente assinava o recebimento do atendimento na obra e não ficava com a
-- via. O relatório existia, o PDF existia, mas o cliente não tinha acesso.
--
-- Diagnóstico:
--   1. A policy de 20261028120000 filtrava apenas por obras.cliente_id.
--      Depois da unificação clientes/construtoras (20261023140000) a FK usada
--      passou a ser COALESCE(cliente_id, construtora_id) — como já faz a
--      policy de obras (obras_select_escopo_v2). Logo, obra com vínculo só em
--      construtora_id deixava o relatório invisível para o cliente.
--   2. A policy não considerava papel_atual_e_lado_cliente(), criado depois.
--
-- O que esta migration faz:
--   - recria a leitura de relatorios_atendimento com o MESMO critério de
--     escopo usado em obras (fonte única de verdade);
--   - faz o mesmo para agendamentos, para o cliente conseguir abrir o
--     atendimento que originou o relatório (endereço, contato, responsável);
--   - não altera nada do lado AltGruas: admin, gestor e equipe técnica
--     continuam exatamente como estão.
--
-- Não cria tabela, não altera coluna, não mexe em dado.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) RELATÓRIOS DE ATENDIMENTO — leitura pelo cliente
-- ---------------------------------------------------------------------------
ALTER TABLE public.relatorios_atendimento ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "relatorios_select_escopo" ON public.relatorios_atendimento;
DROP POLICY IF EXISTS "relatorios_select_escopo_v2" ON public.relatorios_atendimento;

CREATE POLICY "relatorios_select_escopo_v2" ON public.relatorios_atendimento
  FOR SELECT TO authenticated
  USING (
    -- Admin AltGruas: tudo
    public.current_user_role() = 'admin'
    OR
    -- Equipe interna (técnicos, gestor, sst): tudo o que já viam antes
    (
      NOT public.papel_atual_e_lado_cliente()
      AND (
        public.is_gestor_altgruas()
        OR public.is_altgruas_team()
        OR public.current_user_role() IN (
          'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst'
        )
      )
    )
    OR
    -- O técnico que executou vê o próprio relatório
    tecnico_id = auth.uid()
    OR
    -- Lado cliente: relatórios dos atendimentos nas obras da própria empresa
    (
      public.papel_atual_e_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND (
        obra_id IN (
          SELECT o.id FROM public.obras o
          WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
             OR o.construtora_id = public.current_user_construtora_id()
             OR o.cliente_id = public.current_user_construtora_id()
        )
        OR equipamento_id IN (
          SELECT e.id FROM public.equipamentos e
          WHERE e.proprietario_cliente_id = public.current_user_construtora_id()
        )
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 2) AGENDAMENTOS — leitura pelo cliente (para abrir o atendimento de origem)
-- ---------------------------------------------------------------------------
ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agendamentos_select_escopo" ON public.agendamentos;
DROP POLICY IF EXISTS "agendamentos_select_escopo_v2" ON public.agendamentos;

CREATE POLICY "agendamentos_select_escopo_v3" ON public.agendamentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'admin'
    OR
    (
      NOT public.papel_atual_e_lado_cliente()
      AND (
        public.is_gestor_altgruas()
        OR public.is_altgruas_team()
        OR public.current_user_role() IN (
          'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst'
        )
      )
    )
    OR
    tecnico_id = auth.uid()
    OR
    (
      public.papel_atual_e_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND obra_id IN (
        SELECT o.id FROM public.obras o
        WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
           OR o.construtora_id = public.current_user_construtora_id()
           OR o.cliente_id = public.current_user_construtora_id()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 3) ÍNDICES de apoio às consultas do portal
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_relatorios_obra_id
  ON public.relatorios_atendimento(obra_id);
CREATE INDEX IF NOT EXISTS idx_relatorios_data_obra
  ON public.relatorios_atendimento(data DESC, obra_id);
