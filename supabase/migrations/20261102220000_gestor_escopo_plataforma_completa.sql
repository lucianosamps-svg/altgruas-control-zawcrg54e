-- ============================================================================
-- MIGRATION: 20261102220000_gestor_escopo_plataforma_completa.sql
-- Decisão do usuário: "o gestor vê tudo o que o admin vê, só que só o que ele
-- cadastra; o admin vê tudo. O gestor tem uma plataforma dentro da plataforma".
--
-- Estende o isolamento estrito de dados por escopo de gestor:
-- (criado_por_id = auth.uid() OU vinculado a clientes/obras/equipamentos
-- cadastrados pelo próprio gestor) para as tabelas operacionais:
--   1. locacoes
--   2. solicitacoes_servico
--   3. agendamentos
--   4. relatorios_atendimento
--
-- Administrador permanece irrestrito: vê e edita absolutamente tudo de todos.
-- Técnicos de campo mantêm sua operação (agenda, atendimento, execução).
-- Clientes no portal mantêm isolamento de sua própria empresa/obras.
-- ============================================================================

-- 1) Adicionar coluna criado_por_id onde ainda não existia
ALTER TABLE public.locacoes ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.solicitacoes_servico ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_locacoes_criado_por ON public.locacoes(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_servico_criado_por ON public.solicitacoes_servico(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_agendamentos_criado_por ON public.agendamentos(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_relatorios_atendimento_criado_por ON public.relatorios_atendimento(criado_por_id);

-- ---------------------------------------------------------------------------
-- 2) LOCAÇÕES
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "locacoes_select_escopo" ON public.locacoes;
CREATE POLICY "locacoes_select_escopo" ON public.locacoes
  FOR SELECT TO authenticated
  USING (
    -- Admin vê tudo
    (public.current_user_role() = 'admin')
    OR
    -- Gestor AltGruas: vê apenas as locações criadas por ele OU
    -- vinculadas a equipamentos / clientes cadastrados por ele
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR cliente_locatario_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
        OR obra_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
      )
    )
    OR
    -- Equipe AltGruas (técnicos etc., exceto gestor que tem a regra acima)
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR
    -- Lado cliente: vê locações da sua empresa
    (
      public.is_user_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND (
        cliente_locatario_id = public.current_user_construtora_id()
        OR obra_id IN (
          SELECT o.id FROM public.obras o
          WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
             OR o.construtora_id = public.current_user_construtora_id()
             OR o.cliente_id = public.current_user_construtora_id()
        )
      )
    )
  );

DROP POLICY IF EXISTS "locacoes_manage_altgruas" ON public.locacoes;
CREATE POLICY "locacoes_manage_altgruas" ON public.locacoes
  FOR ALL TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR cliente_locatario_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_gestor_altgruas()
      AND NOT public.is_user_lado_cliente()
      AND public.is_altgruas_team()
    )
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (public.is_gestor_altgruas() AND criado_por_id = auth.uid())
    OR
    (
      NOT public.is_gestor_altgruas()
      AND NOT public.is_user_lado_cliente()
      AND public.is_altgruas_team()
    )
  );

-- ---------------------------------------------------------------------------
-- 3) SOLICITAÇÕES DE SERVIÇO
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "solicitacoes_servico_select" ON public.solicitacoes_servico;
CREATE POLICY "solicitacoes_servico_select" ON public.solicitacoes_servico
  FOR SELECT TO authenticated
  USING (
    -- Admin vê tudo
    (public.current_user_role() = 'admin')
    OR
    -- Gestor AltGruas: vê solicitações que ele criou OU vinculadas a clientes/equipamentos que ele cadastrou
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR solicitante_id = auth.uid()
        OR cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
        OR construtora_id IN (SELECT co.id FROM public.construtoras co WHERE co.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    -- Equipe técnica AltGruas (técnicos de manutenção, diagnóstico, etc.)
    (
      NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico_manutencao', 'tecnico_diagnostico', 'tecnico', 'sst')
      )
    )
    OR
    -- Perfil lado cliente: vê as solicitações de sua empresa
    (
      public.current_user_construtora_id() IS NOT NULL
      AND (
        construtora_id = public.current_user_construtora_id()
        OR cliente_id = public.current_user_construtora_id()
      )
    )
    OR
    -- Próprio solicitante
    (solicitante_id = auth.uid())
  );

DROP POLICY IF EXISTS "solicitacoes_servico_update" ON public.solicitacoes_servico;
CREATE POLICY "solicitacoes_servico_update" ON public.solicitacoes_servico
  FOR UPDATE TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR solicitante_id = auth.uid()
        OR cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
        OR construtora_id IN (SELECT co.id FROM public.construtoras co WHERE co.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico_manutencao', 'tecnico')
    )
    OR
    (
      public.current_user_role() = 'construtora'
      AND status = 'recebida'
      AND (
        (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
        OR (cliente_id IS NOT NULL AND cliente_id = public.current_user_construtora_id())
      )
    )
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR solicitante_id = auth.uid()
        OR cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
        OR construtora_id IN (SELECT co.id FROM public.construtoras co WHERE co.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico_manutencao', 'tecnico')
    )
    OR
    (
      public.current_user_role() = 'construtora'
      AND (
        (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
        OR (cliente_id IS NOT NULL AND cliente_id = public.current_user_construtora_id())
      )
    )
  );

DROP POLICY IF EXISTS "solicitacoes_servico_delete" ON public.solicitacoes_servico;
CREATE POLICY "solicitacoes_servico_delete" ON public.solicitacoes_servico
  FOR DELETE TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR solicitante_id = auth.uid()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 4) AGENDAMENTOS
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "agendamentos_select_escopo" ON public.agendamentos;
CREATE POLICY "agendamentos_select_escopo" ON public.agendamentos
  FOR SELECT TO authenticated
  USING (
    -- Admin vê tudo
    (public.current_user_role() = 'admin')
    OR
    -- Gestor AltGruas: vê apenas agendamentos criados por ele OU vinculados a obras/equipamentos dele
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR obra_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    -- Equipe técnica (demais membros AltGruas que não sejam gestor)
    (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
    )
    OR
    -- Técnico responsável
    (tecnico_id = auth.uid())
    OR
    -- Perfil lado cliente
    (
      obra_id IN (
        SELECT o.id FROM public.obras o
        WHERE o.cliente_id = (SELECT p.cliente_id FROM public.profiles p WHERE p.id = auth.uid())
           OR o.construtora_id = (SELECT p.construtora_id FROM public.profiles p WHERE p.id = auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "agendamentos_update_escopo" ON public.agendamentos;
CREATE POLICY "agendamentos_update_escopo" ON public.agendamentos
  FOR UPDATE TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR obra_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico_manutencao', 'tecnico_diagnostico')
    )
    OR (tecnico_id = auth.uid())
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR obra_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico_manutencao', 'tecnico_diagnostico')
    )
    OR (tecnico_id = auth.uid())
  );

DROP POLICY IF EXISTS "agendamentos_delete_admin" ON public.agendamentos;
CREATE POLICY "agendamentos_delete_admin" ON public.agendamentos
  FOR DELETE TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND criado_por_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- 5) RELATÓRIOS DE ATENDIMENTO
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "relatorios_select_escopo" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_select_escopo" ON public.relatorios_atendimento
  FOR SELECT TO authenticated
  USING (
    -- Admin vê tudo
    (public.current_user_role() = 'admin')
    OR
    -- Gestor AltGruas: vê relatórios criados por ele OU de obras/equipamentos criados por ele
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR obra_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
        OR agendamento_id IN (SELECT a.id FROM public.agendamentos a WHERE a.criado_por_id = auth.uid())
      )
    )
    OR
    -- Equipe técnica (demais membros AltGruas que não sejam gestor)
    (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
    )
    OR
    -- Técnico autor
    (tecnico_id = auth.uid())
    OR
    -- Perfil lado cliente
    (
      obra_id IN (
        SELECT o.id FROM public.obras o
        WHERE o.cliente_id = (SELECT p.cliente_id FROM public.profiles p WHERE p.id = auth.uid())
           OR o.construtora_id = (SELECT p.construtora_id FROM public.profiles p WHERE p.id = auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "relatorios_update_escopo" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_update_escopo" ON public.relatorios_atendimento
  FOR UPDATE TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR obra_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico_manutencao', 'tecnico_diagnostico', 'engenheiro')
    )
    OR (tecnico_id = auth.uid())
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR obra_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_gestor_altgruas()
      AND public.current_user_role() IN ('tecnico_manutencao', 'tecnico_diagnostico', 'engenheiro')
    )
    OR (tecnico_id = auth.uid())
  );

DROP POLICY IF EXISTS "relatorios_delete_admin" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_delete_admin" ON public.relatorios_atendimento
  FOR DELETE TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND criado_por_id = auth.uid()
    )
  );
