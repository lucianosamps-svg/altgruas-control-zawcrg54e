-- ============================================================================
-- MIGRATION: 20261109090000_escopo_lado_cliente_durissimo.sql
-- Correção definitiva do vazamento de dados para o papel 'representante_legal'
-- (e demais perfis lado cliente): qualquer consulta retorna SOMENTE registros
-- da construtora/cliente vinculada a ele. Sem vínculo => lista vazia.
--
-- Estratégia (blindagem em profundidade):
--   1. Novo helper preciseivo papel_atual_e_lado_cliente(): true para
--      vinculo_tipo cliente/construtora OU papel representante_legal,
--      construtora, engenheiro, tecnico_seguranca, encarregado_obra.
--      Isso GARANTE que nenhum perfil lado cliente caia na branch da
--      "equipe AltGruas" (que via tudo), mesmo se is_user_lado_cliente()
--      errar por causa de vinculo_tipo nulo.
--   2. Remove TODA policy legada de leitura (SELECT/ALL) das tabelas centrais
--      (políticas antigas permissivas fazem OR com as novas e vazam).
--   3. Recria policies canônicas *_select_escopo_v2 com escopo estrito:
--        - admin: tudo
--        - gestor AltGruas: só o que ele cadastrou / vinculados
--        - equipe AltGruas (técnicos): operação de campo
--        - lado cliente: somente linhas da própria construtora/cliente
--   4. Recria policies de escrita (manage) preservando o comportamento atual
--      de admin/gestor/equipe; lado cliente NÃO ganha escrita.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0) Garantia de colunas de autoria nas tabelas de histórico.
--    eventos/documentos/fotos NÃO tinham criado_por_id; as policies v2 do
--    gestor AltGruas escopam por essa coluna. Criadas ANTES de qualquer
--    policy (a migração é transacional — ordem importa). Nullable, sem
--    default: linhas antigas ficam NULL e continuam acessíveis via escopo
--    por equipamento/obra.
-- ---------------------------------------------------------------------------
ALTER TABLE public.eventos    ADD COLUMN IF NOT EXISTS criado_por_id uuid;
ALTER TABLE public.documentos ADD COLUMN IF NOT EXISTS criado_por_id uuid;
ALTER TABLE public.fotos      ADD COLUMN IF NOT EXISTS criado_por_id uuid;

-- ---------------------------------------------------------------------------
-- 1) Helper preciso de "perfil lado cliente"
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.papel_atual_e_lado_cliente() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND (
        p.vinculo_tipo IN ('cliente', 'construtora')
        OR p.papel IN ('representante_legal', 'construtora', 'engenheiro', 'tecnico_seguranca', 'encarregado_obra')
      )
  )
$$;

-- ---------------------------------------------------------------------------
-- 2) Limpeza: remover policies legadas de leitura (SELECT/ALL) das tabelas
--    centrais. Policies permissivas antigas fazem OR com as novas e vazam.
-- ---------------------------------------------------------------------------
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'obras', 'equipamentos', 'eventos', 'documentos', 'fotos',
        'clientes', 'solicitacoes_servico', 'locacoes', 'agendamentos'
      )
      AND cmd IN ('SELECT', 'ALL')
      AND policyname NOT LIKE '%_select_escopo_v2'
      AND policyname NOT LIKE '%_manage_escopo_v2'
      AND policyname <> 'locacoes_manage_altgruas'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
  END LOOP;
END $$;

-- ===========================================================================
-- 3) OBRAS
-- ===========================================================================
DROP POLICY IF EXISTS obras_select_escopo_v2 ON public.obras;
CREATE POLICY obras_select_escopo_v2 ON public.obras
  FOR SELECT TO authenticated
  USING (
    -- Admin AltGruas: tudo
    (public.current_user_role() = 'admin')
    OR
    -- Gestor AltGruas: só o que ele cadastrou / vinculado a clientes dele
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
      )
    )
    OR
    -- Equipe AltGruas (técnicos etc.) — NUNCA perfis lado cliente
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
    OR
    -- Lado cliente: SOMENTE obras da própria construtora/cliente
    (
      public.papel_atual_e_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND (
        COALESCE(cliente_id, construtora_id) = public.current_user_construtora_id()
        OR construtora_id = public.current_user_construtora_id()
        OR cliente_id = public.current_user_construtora_id()
      )
    )
  );

DROP POLICY IF EXISTS obras_manage_escopo_v2 ON public.obras;
CREATE POLICY obras_manage_escopo_v2 ON public.obras
  FOR ALL TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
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
        OR criado_por_id IS NULL
        OR cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  );

-- ===========================================================================
-- 4) EQUIPAMENTOS
-- ===========================================================================
DROP POLICY IF EXISTS equipamentos_select_escopo_v2 ON public.equipamentos;
CREATE POLICY equipamentos_select_escopo_v2 ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR proprietario_cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
        OR obra_atual_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
    OR
    (
      public.papel_atual_e_lado_cliente()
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
  );

DROP POLICY IF EXISTS equipamentos_manage_escopo_v2 ON public.equipamentos;
CREATE POLICY equipamentos_manage_escopo_v2 ON public.equipamentos
  FOR ALL TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR proprietario_cliente_id IN (SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid())
        OR obra_atual_id IN (SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (criado_por_id = auth.uid() OR criado_por_id IS NULL)
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  );

-- ===========================================================================
-- 5) EVENTOS
-- ===========================================================================
DROP POLICY IF EXISTS eventos_select_escopo_v2 ON public.eventos;
CREATE POLICY eventos_select_escopo_v2 ON public.eventos
  FOR SELECT TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
    OR
    (
      public.papel_atual_e_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND equipamento_id IN (
        SELECT eq.id FROM public.equipamentos eq
        WHERE eq.proprietario_cliente_id = public.current_user_construtora_id()
           OR eq.obra_atual_id IN (
             SELECT o.id FROM public.obras o
             WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
                OR o.construtora_id = public.current_user_construtora_id()
                OR o.cliente_id = public.current_user_construtora_id()
           )
      )
    )
  );

DROP POLICY IF EXISTS eventos_manage_escopo_v2 ON public.eventos;
CREATE POLICY eventos_manage_escopo_v2 ON public.eventos
  FOR ALL TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (criado_por_id = auth.uid() OR criado_por_id IS NULL)
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  );

-- ===========================================================================
-- 6) DOCUMENTOS
-- ===========================================================================
DROP POLICY IF EXISTS documentos_select_escopo_v2 ON public.documentos;
CREATE POLICY documentos_select_escopo_v2 ON public.documentos
  FOR SELECT TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
    OR
    (
      public.papel_atual_e_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND equipamento_id IN (
        SELECT eq.id FROM public.equipamentos eq
        WHERE eq.proprietario_cliente_id = public.current_user_construtora_id()
           OR eq.obra_atual_id IN (
             SELECT o.id FROM public.obras o
             WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
                OR o.construtora_id = public.current_user_construtora_id()
                OR o.cliente_id = public.current_user_construtora_id()
           )
      )
    )
  );

DROP POLICY IF EXISTS documentos_manage_escopo_v2 ON public.documentos;
CREATE POLICY documentos_manage_escopo_v2 ON public.documentos
  FOR ALL TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid())
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (criado_por_id = auth.uid() OR criado_por_id IS NULL)
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  );

-- ===========================================================================
-- 7) FOTOS
-- ===========================================================================
-- fotos NÃO tem equipamento_id nem criado_por_id próprios: o vínculo é
-- fotos.evento_id → eventos.equipamento_id. O escopo atravessa esse caminho.
ALTER TABLE public.fotos ADD COLUMN IF NOT EXISTS criado_por_id uuid;
DROP POLICY IF EXISTS fotos_select_escopo_v2 ON public.fotos;
CREATE POLICY fotos_select_escopo_v2 ON public.fotos
  FOR SELECT TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR evento_id IN (SELECT ev.id FROM public.eventos ev WHERE ev.equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid()))
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
    OR
    (
      public.papel_atual_e_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND evento_id IN (
        SELECT ev.id FROM public.eventos ev
        WHERE ev.equipamento_id IN (
          SELECT eq.id FROM public.equipamentos eq
          WHERE eq.proprietario_cliente_id = public.current_user_construtora_id()
             OR eq.obra_atual_id IN (
               SELECT o.id FROM public.obras o
               WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
                  OR o.construtora_id = public.current_user_construtora_id()
                  OR o.cliente_id = public.current_user_construtora_id()
             )
        )
      )
    )
  );

DROP POLICY IF EXISTS fotos_manage_escopo_v2 ON public.fotos;
CREATE POLICY fotos_manage_escopo_v2 ON public.fotos
  FOR ALL TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR evento_id IN (SELECT ev.id FROM public.eventos ev WHERE ev.equipamento_id IN (SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid()))
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (criado_por_id = auth.uid() OR criado_por_id IS NULL)
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  );

-- ===========================================================================
-- 8) CLIENTES (construtoras/clientes cadastrados)
-- ===========================================================================
DROP POLICY IF EXISTS clientes_select_escopo_v2 ON public.clientes;
CREATE POLICY clientes_select_escopo_v2 ON public.clientes
  FOR SELECT TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND criado_por_id = auth.uid()
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
    OR
    (
      public.papel_atual_e_lado_cliente()
      AND id = public.current_user_construtora_id()
    )
  );

DROP POLICY IF EXISTS clientes_manage_escopo_v2 ON public.clientes;
CREATE POLICY clientes_manage_escopo_v2 ON public.clientes
  FOR ALL TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND criado_por_id = auth.uid()
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  )
  WITH CHECK (
    (public.current_user_role() = 'admin')
    OR
    (
      public.is_gestor_altgruas()
      AND (criado_por_id = auth.uid() OR criado_por_id IS NULL)
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
  );

-- ===========================================================================
-- 9) SOLICITAÇÕES DE SERVIÇO (só leitura; escrita mantém policies existentes)
-- ===========================================================================
DROP POLICY IF EXISTS solicitacoes_servico_select_escopo_v2 ON public.solicitacoes_servico;
CREATE POLICY solicitacoes_servico_select_escopo_v2 ON public.solicitacoes_servico
  FOR SELECT TO authenticated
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
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
    OR
    (
      public.papel_atual_e_lado_cliente()
      AND (
        (
          public.current_user_construtora_id() IS NOT NULL
          AND (
            construtora_id = public.current_user_construtora_id()
            OR cliente_id = public.current_user_construtora_id()
          )
        )
        OR solicitante_id = auth.uid()
      )
    )
  );

-- ===========================================================================
-- 10) LOCAÇÕES
-- ===========================================================================
DROP POLICY IF EXISTS locacoes_select_escopo_v2 ON public.locacoes;
CREATE POLICY locacoes_select_escopo_v2 ON public.locacoes
  FOR SELECT TO authenticated
  USING (
    (public.current_user_role() = 'admin')
    OR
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
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst')
      )
    )
    OR
    (
      public.papel_atual_e_lado_cliente()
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

-- Recria a policy de gestão de locações (era FOR ALL, recriada idêntica em escopo)
DROP POLICY IF EXISTS locacoes_manage_altgruas ON public.locacoes;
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
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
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
      AND NOT public.papel_atual_e_lado_cliente()
      AND public.is_altgruas_team()
    )
  );

-- ===========================================================================
-- 11) AGENDAMENTOS
-- ===========================================================================
DROP POLICY IF EXISTS agendamentos_select_escopo_v2 ON public.agendamentos;
CREATE POLICY agendamentos_select_escopo_v2 ON public.agendamentos
  FOR SELECT TO authenticated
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
    -- Técnico vê a própria agenda
    (
      public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      AND (
        tecnico_id = auth.uid()
        OR criado_por_id = auth.uid()
      )
    )
    OR
    (
      NOT public.is_user_lado_cliente()
      AND NOT public.papel_atual_e_lado_cliente()
      AND NOT public.is_gestor_altgruas()
      AND public.is_altgruas_team()
    )
    OR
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
          SELECT eq.id FROM public.equipamentos eq
          WHERE eq.proprietario_cliente_id = public.current_user_construtora_id()
        )
      )
    )
  );
