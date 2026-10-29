-- Migration: 20261029140000_isolar_acesso_perfis_lado_cliente.sql
-- Objetivo: Garantir isolamento estrito de acesso para perfis do lado cliente (representante_legal,
-- engenheiro, mestre_obra, operador, sinaleiro, tecnico_seguranca, construtora, gestor-cliente).
--
-- Regras de Negócio:
-- 1. Usuários cliente (is_user_lado_cliente() = true) SÓ devem enxergar:
--    - Obras vinculadas à sua construtora/cliente (construtora_id / cliente_id)
--    - Equipamentos alocados nessas obras OU pertencentes à sua empresa
--    - Eventos, documentos e fotos vinculados a esses equipamentos
-- 2. Membros da equipe AltGruas (admin, tecnicos AltGruas, etc.) mantêm visão irrestrita.
-- 3. Locadoras veem seus próprios equipamentos (proprietario_cliente_id) e locações.

-- 1. Helper: identificar se o usuário logado pertence ao lado cliente
CREATE OR REPLACE FUNCTION public.is_user_lado_cliente()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND (
        p.vinculo_tipo IN ('cliente', 'construtora')
        OR (
          p.papel IN (
            'representante_legal',
            'engenheiro',
            'tecnico_seguranca',
            'mestre_obra',
            'operador',
            'sinaleiro',
            'construtora',
            'sst'
          )
          AND COALESCE(p.cliente_id, p.construtora_id) IS NOT NULL
        )
      )
  );
$$;

-- 2. Atualizar política de LEITURA (SELECT) em public.obras
DROP POLICY IF EXISTS obras_select_authenticated ON public.obras;
CREATE POLICY obras_select_authenticated ON public.obras
  FOR SELECT TO authenticated
  USING (
    -- Se for equipe AltGruas ou papel admin/tecnico interno sem vínculo com construtora
    (
      NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    -- Se for perfil lado cliente, restringe estritamente às obras da sua construtora/cliente
    OR (
      public.is_user_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND (
        COALESCE(cliente_id, construtora_id) = public.current_user_construtora_id()
        OR construtora_id = public.current_user_construtora_id()
        OR cliente_id = public.current_user_construtora_id()
      )
    )
  );

-- 3. Atualizar política de LEITURA (SELECT) em public.equipamentos
DROP POLICY IF EXISTS equipamentos_select_authenticated ON public.equipamentos;
CREATE POLICY equipamentos_select_authenticated ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    -- Equipe AltGruas / admins / técnicos veem tudo
    (
      NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
        OR (
          public.current_user_role() NOT IN (
            'representante_legal',
            'engenheiro',
            'tecnico_seguranca',
            'mestre_obra',
            'operador',
            'sinaleiro',
            'construtora',
            'sst'
          )
          AND public.current_user_construtora_id() IS NULL
        )
      )
    )
    -- Perfil lado cliente: APENAS equipamentos alocados em obras da sua construtora OU de sua propriedade
    OR (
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
    -- Locadora ou terceiro com proprietario_cliente_id preenchido
    OR (
      public.current_user_construtora_id() IS NOT NULL
      AND proprietario_cliente_id = public.current_user_construtora_id()
    )
  );

-- 4. Atualizar política de LEITURA (SELECT) em public.documentos
DROP POLICY IF EXISTS documentos_select_authenticated ON public.documentos;
DROP POLICY IF EXISTS "documentos_select_authenticated" ON public.documentos;
CREATE POLICY documentos_select_authenticated ON public.documentos
  FOR SELECT TO authenticated
  USING (
    (
      NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR (
      public.is_user_lado_cliente()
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

-- 5. Atualizar política de LEITURA (SELECT) em public.eventos
DROP POLICY IF EXISTS eventos_select_authenticated ON public.eventos;
DROP POLICY IF EXISTS "eventos_select_authenticated" ON public.eventos;
CREATE POLICY eventos_select_authenticated ON public.eventos
  FOR SELECT TO authenticated
  USING (
    (
      NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR (
      public.is_user_lado_cliente()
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

-- 6. Atualizar política de LEITURA (SELECT) em public.fotos
DROP POLICY IF EXISTS fotos_select_authenticated ON public.fotos;
DROP POLICY IF EXISTS "fotos_select_authenticated" ON public.fotos;
CREATE POLICY fotos_select_authenticated ON public.fotos
  FOR SELECT TO authenticated
  USING (
    (
      NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR (
      public.is_user_lado_cliente()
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

-- 7. Atualizar política de LEITURA (SELECT) em public.locacoes
DROP POLICY IF EXISTS locacoes_select_escopo ON public.locacoes;
CREATE POLICY locacoes_select_escopo ON public.locacoes
  FOR SELECT TO authenticated
  USING (
    (
      NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR (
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
