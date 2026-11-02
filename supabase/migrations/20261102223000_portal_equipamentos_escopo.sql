-- ============================================================================
-- MIGRATION: 20261102223000_portal_equipamentos_escopo.sql
-- Objetivo: Reforçar o escopo de visão de equipamentos para perfis do lado cliente
-- (representante_legal, engenheiro e demais papéis cliente).
--
-- Regras de Negócio:
-- 1. Administrador (current_user_role() = 'admin') continua vendo todos os equipamentos.
-- 2. Gestor AltGruas (is_gestor_altgruas() = true) continua com seu escopo próprio.
-- 3. Equipe técnica AltGruas (is_altgruas_team() = true) vê equipamentos conforme regra interna.
-- 4. Papéis do lado cliente (is_user_lado_cliente() = true):
--    SELECT permitido APENAS quando o equipamento pertence à construtora/cliente do usuário
--    (proprietario_cliente_id = current_user_construtora_id() OU alocado em obra onde
--     cliente_id ou construtora_id = current_user_construtora_id()).
-- ============================================================================

DROP POLICY IF EXISTS equipamentos_select_authenticated ON public.equipamentos;

CREATE POLICY equipamentos_select_authenticated ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    -- 1. Admin vê tudo
    (
      public.current_user_role() = 'admin'
    )
    OR
    -- 2. Gestor AltGruas: vê estritamente o que cadastrou ou de clientes/obras que cadastrou
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR proprietario_cliente_id IN (
          SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid()
        )
        OR obra_atual_id IN (
          SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid()
        )
      )
    )
    OR
    -- 3. Equipe técnica AltGruas (não gestor e não usuário cliente)
    (
      NOT public.is_gestor_altgruas()
      AND NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR
    -- 4. Perfis do Portal / Lado Cliente (representante_legal, engenheiro, etc.):
    -- Apenas equipamentos cuja construtora (proprietária ou da obra onde está alocado) seja a do usuário
    (
      public.is_user_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND (
        proprietario_cliente_id = public.current_user_construtora_id()
        OR obra_atual_id IN (
          SELECT o.id FROM public.obras o
          WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
             OR o.construtora_id = public.current_user_construtora_id()
             OR o.cliente_id = public.current_user_construtora_id()
        )
      )
    )
    OR
    -- 5. Fallback para usuário autenticado com vínculo de construtora mas sem flag específica
    (
      public.current_user_construtora_id() IS NOT NULL
      AND (
        proprietario_cliente_id = public.current_user_construtora_id()
        OR obra_atual_id IN (
          SELECT o.id FROM public.obras o
          WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
             OR o.construtora_id = public.current_user_construtora_id()
             OR o.cliente_id = public.current_user_construtora_id()
        )
      )
    )
  );
