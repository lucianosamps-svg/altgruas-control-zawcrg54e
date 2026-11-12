-- ============================================================================
-- MIGRATION: 20261112130000_gestor_ve_somente_o_que_cadastrar.sql
--
-- Regra do dono do produto (Samps, 12/11): "os cadastros que existem no app são
-- todos da AltGruas. O gestor não tem de ver nada — só o que ele cadastrar."
--
-- Estado encontrado: a maioria das tabelas JÁ limita o gestor a
-- (criado_por_id = auth.uid()) ou à carteira dele. Duas fugiam:
--   - agendamentos  (agendamentos_select_escopo_v3)
--   - relatorios_atendimento (relatorios_select_escopo_v2)
-- Ambas tinham o ramo
--   (NOT papel_atual_e_lado_cliente()) AND (is_gestor_altgruas() OR is_altgruas_team() ...)
-- que devolvia TODOS os registros da AltGruas ao gestor.
--
-- Aqui as duas passam a ter escopo de carteira, igual às demais. E o papel
-- 'gestor' sai de is_altgruas_team(), para que nenhuma policy nova volte a
-- herdar acesso total com base na equipe interna.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) O gestor NÃO é equipe interna (defesa em profundidade)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_altgruas_team()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.papel IN (
        'admin', 'tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'
      )
      AND COALESCE(p.vinculo_tipo, 'altgruas') = 'altgruas'
  );
$function$;

-- ---------------------------------------------------------------------------
-- 2) AGENDAMENTOS: gestor vê o que criou, o que é dele como técnico e o que é
--    da carteira dele. Nada do resto da AltGruas.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "agendamentos_select_escopo_v3" ON public.agendamentos;
CREATE POLICY "agendamentos_select_escopo_v3" ON public.agendamentos
  FOR SELECT TO authenticated
  USING (
    current_user_role() = 'admin'
    OR (
      is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR tecnico_id = auth.uid()
        OR obra_id IN (
          SELECT o.id FROM public.obras o
          WHERE o.criado_por_id = auth.uid()
             OR COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
        )
        OR equipamento_id IN (
          SELECT e.id FROM public.equipamentos e
          WHERE e.criado_por_id = auth.uid()
             OR e.proprietario_cliente_id IN (SELECT public.gestor_carteira_ids())
        )
      )
    )
    OR (
      NOT is_user_lado_cliente()
      AND NOT papel_atual_e_lado_cliente()
      AND NOT is_gestor_altgruas()
      AND (
        is_altgruas_team()
        OR current_user_role() = ANY (
          ARRAY['tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst']
        )
      )
    )
    OR tecnico_id = auth.uid()
    OR (
      papel_atual_e_lado_cliente()
      AND current_user_construtora_id() IS NOT NULL
      AND obra_id IN (
        SELECT o.id FROM public.obras o
        WHERE COALESCE(o.cliente_id, o.construtora_id) = current_user_construtora_id()
           OR o.construtora_id = current_user_construtora_id()
           OR o.cliente_id = current_user_construtora_id()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- 3) RELATÓRIOS DE ATENDIMENTO: mesmo escopo de carteira
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "relatorios_select_escopo_v2" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_select_escopo_v2" ON public.relatorios_atendimento
  FOR SELECT TO authenticated
  USING (
    current_user_role() = 'admin'
    OR (
      is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR tecnico_id = auth.uid()
        OR obra_id IN (
          SELECT o.id FROM public.obras o
          WHERE o.criado_por_id = auth.uid()
             OR COALESCE(o.cliente_id, o.construtora_id) IN (SELECT public.gestor_carteira_ids())
        )
        OR equipamento_id IN (
          SELECT e.id FROM public.equipamentos e
          WHERE e.criado_por_id = auth.uid()
             OR e.proprietario_cliente_id IN (SELECT public.gestor_carteira_ids())
        )
      )
    )
    OR (
      NOT papel_atual_e_lado_cliente()
      AND NOT is_gestor_altgruas()
      AND (
        is_altgruas_team()
        OR current_user_role() = ANY (
          ARRAY['tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'sst']
        )
      )
    )
    OR tecnico_id = auth.uid()
    OR (
      papel_atual_e_lado_cliente()
      AND current_user_construtora_id() IS NOT NULL
      AND (
        obra_id IN (
          SELECT o.id FROM public.obras o
          WHERE COALESCE(o.cliente_id, o.construtora_id) = current_user_construtora_id()
             OR o.construtora_id = current_user_construtora_id()
             OR o.cliente_id = current_user_construtora_id()
        )
        OR equipamento_id IN (
          SELECT e.id FROM public.equipamentos e
          WHERE e.proprietario_cliente_id = current_user_construtora_id()
        )
      )
    )
  );
