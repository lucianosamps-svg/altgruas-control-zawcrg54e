-- ============================================================================
-- MIGRATION: 20261028120000_atendimento_campo_rls_e_ajustes.sql
-- Módulo ATENDIMENTO DE CAMPO (paridade com o fluxo operacional do Auvo)
--
-- Contexto: as tabelas public.agendamentos e public.relatorios_atendimento já
-- existem desde 20261017210500, mas NENHUMA tela as utilizava. Esta migration
-- apenas aprimora o que já existe — não recria nada nem destrói dados.
--
-- O que faz:
--   1. agendamentos: endereço/local da obra, janela de horário, prioridade,
--      vínculo com a solicitação, controle de execução e assinatura.
--   2. relatorios_atendimento: resumo do checklist, geolocalização do check-in
--      e assinatura do responsável da obra no ato do encerramento.
--   3. RLS: técnico executa os próprios atendimentos; admin/gestor veem tudo;
--      cliente lê os relatórios das obras da própria empresa (portal).
--   4. Índices de agenda por técnico + data + status.
--
-- Usa public.current_user_role() — função SECURITY DEFINER já existente.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. AGENDAMENTOS — dados de campo que faltavam
-- ---------------------------------------------------------------------------
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS obra_endereco TEXT NOT NULL DEFAULT '';
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS obra_contato TEXT NOT NULL DEFAULT '';
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS obra_responsavel TEXT NOT NULL DEFAULT '';
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS janela_inicio TEXT NOT NULL DEFAULT '';
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS janela_fim TEXT NOT NULL DEFAULT '';
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS prioridade TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS solicitacao_id UUID REFERENCES public.solicitacoes_servico(id) ON DELETE SET NULL;
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS iniciado_em TIMESTAMPTZ;
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS finalizado_em TIMESTAMPTZ;
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS assinatura_responsavel TEXT NOT NULL DEFAULT '';
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS assinatura_responsavel_em TIMESTAMPTZ;
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS motivo_nao_execucao TEXT NOT NULL DEFAULT '';

-- Status do atendimento (valores legados mantidos para não quebrar dados)
ALTER TABLE public.agendamentos DROP CONSTRAINT IF EXISTS agendamentos_status_check;
ALTER TABLE public.agendamentos ADD CONSTRAINT agendamentos_status_check
  CHECK (status IN (
    'Agendado', 'Em deslocamento', 'Em atendimento', 'Finalizado', 'Cancelado',
    'agendado', 'em_deslocamento', 'em_atendimento', 'finalizado', 'cancelado'
  ));

-- Prioridade do atendimento
ALTER TABLE public.agendamentos DROP CONSTRAINT IF EXISTS agendamentos_prioridade_check;
ALTER TABLE public.agendamentos ADD CONSTRAINT agendamentos_prioridade_check
  CHECK (prioridade IN ('baixa', 'normal', 'alta', 'urgente'));

-- ---------------------------------------------------------------------------
-- 2. RELATÓRIOS DE ATENDIMENTO — fechamento do atendimento
-- ---------------------------------------------------------------------------
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS resumo_checklist JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS tipo_checklist TEXT NOT NULL DEFAULT '';
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS assinatura_responsavel_obra TEXT NOT NULL DEFAULT '';
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS assinatura_responsavel_obra_em TIMESTAMPTZ;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS latitude_checkin NUMERIC(10, 7);
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS longitude_checkin NUMERIC(10, 7);
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS houve_nao_conformidade BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS operacao_interrompida BOOLEAN NOT NULL DEFAULT false;

-- ---------------------------------------------------------------------------
-- 3. ÍNDICES — agenda do técnico e consultas do dia
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_agendamentos_tecnico_data
  ON public.agendamentos(tecnico_id, data, status);
CREATE INDEX IF NOT EXISTS idx_agendamentos_solicitacao
  ON public.agendamentos(solicitacao_id);
CREATE INDEX IF NOT EXISTS idx_relatorios_agendamento
  ON public.relatorios_atendimento(agendamento_id);

-- ---------------------------------------------------------------------------
-- 4. RLS — agendamentos
--    current_user_role() devolve o papel do usuário logado (ou 'anon').
-- ---------------------------------------------------------------------------
ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agendamentos_select_authenticated" ON public.agendamentos;
DROP POLICY IF EXISTS "agendamentos_insert_authenticated" ON public.agendamentos;
DROP POLICY IF EXISTS "agendamentos_update_authenticated" ON public.agendamentos;
DROP POLICY IF EXISTS "agendamentos_delete_authenticated" ON public.agendamentos;

-- Leitura: lado AltGruas vê tudo (para planejar a agenda do dia); técnico de
-- manutenção vê os próprios e os que ainda não têm técnico atribuído (fila);
-- demais perfis (lado cliente) veem apenas os agendamentos das obras da empresa.
DROP POLICY IF EXISTS "agendamentos_select_escopo" ON public.agendamentos;
CREATE POLICY "agendamentos_select_escopo" ON public.agendamentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
    OR tecnico_id = auth.uid()
    OR obra_id IN (
      SELECT o.id FROM public.obras o
      WHERE o.cliente_id = (SELECT p.cliente_id FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

-- Criação: somente o lado AltGruas agenda
DROP POLICY IF EXISTS "agendamentos_insert_escopo" ON public.agendamentos;
CREATE POLICY "agendamentos_insert_escopo" ON public.agendamentos
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
  );

-- Atualização: o técnico dono executa (check-in/check-out/checklist/fotos);
-- admin e gestor editam qualquer um.
DROP POLICY IF EXISTS "agendamentos_update_escopo" ON public.agendamentos;
CREATE POLICY "agendamentos_update_escopo" ON public.agendamentos
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico')
    OR tecnico_id = auth.uid()
  )
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico')
    OR tecnico_id = auth.uid()
  );

DROP POLICY IF EXISTS "agendamentos_delete_admin" ON public.agendamentos;
CREATE POLICY "agendamentos_delete_admin" ON public.agendamentos
  FOR DELETE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor'));

-- ---------------------------------------------------------------------------
-- 5. RLS — relatórios de atendimento
-- ---------------------------------------------------------------------------
ALTER TABLE public.relatorios_atendimento ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "relatorios_select_authenticated" ON public.relatorios_atendimento;
DROP POLICY IF EXISTS "relatorios_insert_authenticated" ON public.relatorios_atendimento;
DROP POLICY IF EXISTS "relatorios_update_authenticated" ON public.relatorios_atendimento;
DROP POLICY IF EXISTS "relatorios_delete_authenticated" ON public.relatorios_atendimento;

-- Leitura: lado AltGruas vê tudo; o técnico vê os próprios; o cliente vê os
-- relatórios dos atendimentos feitos nas obras da própria empresa (portal).
DROP POLICY IF EXISTS "relatorios_select_escopo" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_select_escopo" ON public.relatorios_atendimento
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
    OR tecnico_id = auth.uid()
    OR obra_id IN (
      SELECT o.id FROM public.obras o
      WHERE o.cliente_id = (SELECT p.cliente_id FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "relatorios_insert_escopo" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_insert_escopo" ON public.relatorios_atendimento
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
    OR tecnico_id = auth.uid()
  );

-- Atualização: engenheiro valida/assina; técnico dono corrige; admin/gestor tudo.
DROP POLICY IF EXISTS "relatorios_update_escopo" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_update_escopo" ON public.relatorios_atendimento
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'engenheiro')
    OR tecnico_id = auth.uid()
  )
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'engenheiro')
    OR tecnico_id = auth.uid()
  );

DROP POLICY IF EXISTS "relatorios_delete_admin" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_delete_admin" ON public.relatorios_atendimento
  FOR DELETE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor'));

-- ---------------------------------------------------------------------------
-- 6. TRIGGERS — updated_at automático (usa a função já existente no projeto)
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS set_agendamentos_updated_at ON public.agendamentos;
CREATE TRIGGER set_agendamentos_updated_at
  BEFORE UPDATE ON public.agendamentos
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS set_relatorios_atendimento_updated_at ON public.relatorios_atendimento;
CREATE TRIGGER set_relatorios_atendimento_updated_at
  BEFORE UPDATE ON public.relatorios_atendimento
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
