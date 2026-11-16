-- =====================================================================
-- 0.0.221 — Pós-conclusão de atendimento: alterações somente admin
-- =====================================================================
-- Regra central pedida pelo usuário: TODA alteração em atendimento/
-- relatório já concluído/finalizado pode ser feita SOMENTE pelo admin.
--
-- Hoje um técnico escalado (ou membro de equipe) pode dar UPDATE em
-- agendamentos mesmo com status 'finalizado', e um gestor AltGruas
-- pode editar relatórios de atendimentos que não criou. A camada do
-- app (AtendimentoDetalhe) já esconde as ações, mas o banco é a última
-- linha de defesa (também cobre chamadas diretas à API e a fila offline).
--
-- Cuidado herdado: NÃO referenciar colunas que podem não existir
-- (ex.: criado_por_id em relatorios_atendimento já derrubou migração
-- passada) — o schema real foi conferido: agendamentos tem criado_por_id,
-- relatorios_atendimento NÃO tem.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0) Helper: status de atendimento já concluído
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.atendimento_finalizado(status text)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT status IN ('finalizado', 'concluido', 'concluído', 'cancelado')
$$;

-- ---------------------------------------------------------------------
-- 1) agendamentos: UPDATE pós-conclusão somente admin
--    (recria as policies de técnico escalado/equipe/gestor com guarda
--     de status — técnico só mexe ANTES de finalizar/cancelar)
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS agendamentos_update_equipe_v1 ON public.agendamentos;
DROP POLICY IF EXISTS agendamentos_update_tecnico_escalado_v1 ON public.agendamentos;
DROP POLICY IF EXISTS agendamentos_update_escopo ON public.agendamentos;

CREATE POLICY agendamentos_update_escopo
  ON public.agendamentos
  FOR UPDATE
  TO authenticated
  USING (
    current_user_role() = 'admin'
    OR (is_gestor_altgruas() AND (
      agendamentos.criado_por_id = auth.uid()
      OR agendamentos.obra_id IN (
        SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid()
      )
      OR agendamentos.equipamento_id IN (
        SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid()
      )
      OR agendamentos.tecnico_id = auth.uid()
    ))
    OR (
      NOT public.atendimento_finalizado(agendamentos.status)
      AND (
        agendamentos.tecnico_id = auth.uid()
        OR auth.uid() = ANY (agendamentos.tecnicos_ids)
        OR EXISTS (
          SELECT 1 FROM public.equipe_membros em
          WHERE em.tecnico_id = auth.uid()
            AND em.equipe_id = ANY (agendamentos.equipe_ids)
        )
      )
    )
  )
  WITH CHECK (
    current_user_role() = 'admin'
    OR (is_gestor_altgruas() AND (
      agendamentos.criado_por_id = auth.uid()
      OR agendamentos.obra_id IN (
        SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid()
      )
      OR agendamentos.equipamento_id IN (
        SELECT e.id FROM public.equipamentos e WHERE e.criado_por_id = auth.uid()
      )
      OR agendamentos.tecnico_id = auth.uid()
    ))
    OR (
      NOT public.atendimento_finalizado(agendamentos.status)
      AND (
        agendamentos.tecnico_id = auth.uid()
        OR auth.uid() = ANY (agendamentos.tecnicos_ids)
        OR EXISTS (
          SELECT 1 FROM public.equipe_membros em
          WHERE em.tecnico_id = auth.uid()
            AND em.equipe_id = ANY (agendamentos.equipe_ids)
        )
      )
    )
  );

-- ---------------------------------------------------------------------
-- 2) relatorios_atendimento: UPDATE somente admin
--    (hoje gestor AltGruas pode editar relatório que não criou;
--     o relatório nasce finalizado, então UPDATE = pós-conclusão)
-- ---------------------------------------------------------------------
DROP POLICY IF EXISTS relatorios_update_escopo ON public.relatorios_atendimento;

CREATE POLICY relatorios_update_escopo
  ON public.relatorios_atendimento
  FOR UPDATE
  TO authenticated
  USING (current_user_role() = 'admin')
  WITH CHECK (current_user_role() = 'admin');

-- ---------------------------------------------------------------------
-- 3) Nota: DELETE de mídia anexada pós-conclusão
--    As mídias moram no jsonb `fotos` dos registros (coberto pelas
--    policies de UPDATE acima). Fotos órfãs no bucket `fotos` não têm
--    política de exclusão por papel — permanece como está, sem criar
--    caminho novo referenciando colunas inexistentes.
-- ---------------------------------------------------------------------
