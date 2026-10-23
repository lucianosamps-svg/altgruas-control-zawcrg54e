-- ============================================================================
-- MIGRATION: 20261023150000_permitir_leitura_portal_cliente.sql
-- Ajuste de RLS policies para visibilidade correta de obras, equipamentos,
-- clientes, eventos, documentos e fotos para usuários do lado cliente
-- (representante_legal, construtora e vínculos do cliente).
-- ============================================================================

-- 1. Função helper para recuperar o ID de construtora/cliente do usuário atual
-- Unificado: perfis agora usam preferencialmente cliente_id, com fallback em construtora_id
CREATE OR REPLACE FUNCTION public.current_user_construtora_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(p.cliente_id, p.construtora_id)
  FROM public.profiles p
  WHERE p.id = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.current_user_construtora_id() TO authenticated, anon;

-- 2. Função helper para verificar se o usuário é equipe interna AltGruas
CREATE OR REPLACE FUNCTION public.is_altgruas_team()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND (
        p.vinculo_tipo = 'altgruas'
        OR p.papel IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
        OR (p.papel IN ('operador', 'sinaleiro', 'sst', 'tecnico_seguranca', 'mestre_obra', 'engenheiro') AND COALESCE(p.cliente_id, p.construtora_id) IS NULL)
      )
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_altgruas_team() TO authenticated, anon;

-- 3. Atualizar policies de LEITURA (SELECT) em public.clientes
DROP POLICY IF EXISTS clientes_select_authenticated ON public.clientes;
CREATE POLICY clientes_select_authenticated ON public.clientes
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_team()
    OR (public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'))
    OR (id = public.current_user_construtora_id())
  );

-- 4. Atualizar policies de LEITURA (SELECT) em public.construtoras (tabela legada)
DROP POLICY IF EXISTS construtoras_select_authenticated ON public.construtoras;
CREATE POLICY construtoras_select_authenticated ON public.construtoras
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_team()
    OR (public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'))
    OR (id = public.current_user_construtora_id())
  );

-- 5. Atualizar policies de LEITURA (SELECT) em public.obras
DROP POLICY IF EXISTS obras_select_authenticated ON public.obras;
CREATE POLICY obras_select_authenticated ON public.obras
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_team()
    OR (public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'))
    OR (
      public.current_user_construtora_id() IS NOT NULL
      AND (
        COALESCE(cliente_id, construtora_id) = public.current_user_construtora_id()
        OR construtora_id = public.current_user_construtora_id()
        OR cliente_id = public.current_user_construtora_id()
      )
    )
  );

-- 6. Atualizar policies de LEITURA (SELECT) em public.equipamentos
DROP POLICY IF EXISTS equipamentos_select_authenticated ON public.equipamentos;
CREATE POLICY equipamentos_select_authenticated ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_team()
    OR (public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'))
    OR (
      public.current_user_construtora_id() IS NOT NULL
      AND (
        proprietario_cliente_id = public.current_user_construtora_id()
        OR
        obra_atual_id IN (
          SELECT o.id FROM public.obras o
          WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
             OR o.construtora_id = public.current_user_construtora_id()
             OR o.cliente_id = public.current_user_construtora_id()
        )
      )
    )
  );

-- 7. Atualizar policies de LEITURA (SELECT) em public.eventos
DROP POLICY IF EXISTS eventos_select_authenticated ON public.eventos;
CREATE POLICY eventos_select_authenticated ON public.eventos
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_team()
    OR (public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'))
    OR (
      public.current_user_construtora_id() IS NOT NULL
      AND
      equipamento_id IN (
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

-- 8. Atualizar policies de LEITURA (SELECT) em public.documentos
DROP POLICY IF EXISTS documentos_select_authenticated ON public.documentos;
CREATE POLICY documentos_select_authenticated ON public.documentos
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_team()
    OR (public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'))
    OR (
      public.current_user_construtora_id() IS NOT NULL
      AND
      equipamento_id IN (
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

-- 9. Atualizar policies de LEITURA (SELECT) em public.fotos
DROP POLICY IF EXISTS fotos_select_authenticated ON public.fotos;
CREATE POLICY fotos_select_authenticated ON public.fotos
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_team()
    OR (public.current_user_role() IN ('admin', 'gestor', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'))
    OR (
      public.current_user_construtora_id() IS NOT NULL
      AND
      evento_id IN (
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

-- 10. Atualizar policies de LEITURA (SELECT) em public.solicitacoes_servico
-- Permite leitura para equipe AltGruas, para a empresa vinculada ou pelo próprio solicitante
DROP POLICY IF EXISTS solicitacoes_servico_select ON public.solicitacoes_servico;
CREATE POLICY solicitacoes_servico_select ON public.solicitacoes_servico
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_team()
    OR (public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico', 'sst'))
    OR (
      public.current_user_construtora_id() IS NOT NULL
      AND (
        construtora_id = public.current_user_construtora_id()
        OR cliente_id = public.current_user_construtora_id()
      )
    )
    OR (solicitante_id = auth.uid())
  );

-- 11. Garantir que profiles com construtora_id ou cliente_id sincronizem ambos os campos
UPDATE public.profiles
SET cliente_id = COALESCE(cliente_id, construtora_id),
    construtora_id = COALESCE(construtora_id, cliente_id)
WHERE (cliente_id IS NOT NULL AND construtora_id IS NULL)
   OR (construtora_id IS NOT NULL AND cliente_id IS NULL);
