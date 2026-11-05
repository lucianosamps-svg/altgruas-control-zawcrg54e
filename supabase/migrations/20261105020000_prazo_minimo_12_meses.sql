-- ============================================================================
-- MIGRATION: 20261105020000_prazo_minimo_12_meses.sql
-- Vigência mínima de 12 meses na licença AltGruas Control.
--
-- DECISÃO DO SAMPS (05/11/2026):
--   O pagamento é mensal e pode ser feito por BOLETO ou PIX (não é cartão),
--   mas o CONTRATO tem prazo mínimo de 12 meses.
--   Saída antes do fim: SEM MULTA, com aviso prévio de 30 dias e sem devolução
--   do setup de implantação.
--
-- Por que está no banco e não só no texto: sem a coluna, o painel do admin
-- cancela a licença de qualquer cliente no 2º mês com um clique e não fica
-- registro de que havia prazo. O contrato precisa ser consultável.
--
-- Seguro para rodar duas vezes.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- PARTE 1 — Vigência na licença
-- ---------------------------------------------------------------------------

ALTER TABLE public.assinaturas_whitelabel
  ADD COLUMN IF NOT EXISTS prazo_minimo_meses  INTEGER NOT NULL DEFAULT 12,
  ADD COLUMN IF NOT EXISTS data_fim_minimo     DATE,
  ADD COLUMN IF NOT EXISTS aviso_previo_dias   INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS multa_rescisao_percentual NUMERIC(5,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS setup_devolvivel    BOOLEAN NOT NULL DEFAULT false;

COMMENT ON COLUMN public.assinaturas_whitelabel.prazo_minimo_meses IS
  'Prazo mínimo de contrato em meses (12 por decisão de 05/11/2026). Não confundir com ciclo_dias, que é a periodicidade da cobrança (mensal).';
COMMENT ON COLUMN public.assinaturas_whitelabel.data_fim_minimo IS
  'Fim do período mínimo contratado: data_inicio + prazo_minimo_meses. Calculado pelo trigger.';
COMMENT ON COLUMN public.assinaturas_whitelabel.aviso_previo_dias IS
  'Dias de aviso prévio exigidos para rescisão antecipada sem multa (30).';
COMMENT ON COLUMN public.assinaturas_whitelabel.multa_rescisao_percentual IS
  'Percentual de multa sobre as mensalidades restantes. 0 = sem multa (decisão de 05/11/2026).';
COMMENT ON COLUMN public.assinaturas_whitelabel.setup_devolvivel IS
  'false = setup de implantação não é devolvido em rescisão antecipada (decisão de 05/11/2026).';

-- ---------------------------------------------------------------------------
-- PARTE 2 — Cálculo da data-limite
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.fn_licenca_data_fim_minimo(
  p_inicio date, p_meses integer
)
RETURNS date
LANGUAGE sql IMMUTABLE
AS $$
  SELECT (p_inicio + (GREATEST(COALESCE(p_meses, 12), 1) || ' months')::interval)::date;
$$;

-- Estende o trigger de cálculo já existente (não cria um segundo trigger:
-- dois BEFORE triggers na mesma tabela disputam a ordem de execução).
CREATE OR REPLACE FUNCTION public.trg_licenca_calcular_valor()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_tabela numeric;
BEGIN
  IF NEW.qtd_equipamentos IS NULL OR NEW.qtd_equipamentos < 1 THEN
    RAISE EXCEPTION
      'Informe qtd_equipamentos: a faixa de preço da licença depende da frota licenciada.'
      USING ERRCODE = 'check_violation';
  END IF;

  NEW.faixa := public.fn_licenca_faixa(NEW.qtd_equipamentos);
  v_tabela := public.fn_licenca_valor_tabela(NEW.qtd_equipamentos, NEW.marca_propria);

  IF v_tabela IS NOT NULL THEN
    NEW.valor_mensal_base := v_tabela;
    NEW.valor_mensal := round(v_tabela * (1 - COALESCE(NEW.desconto_percentual, 0) / 100.0), 2);
  ELSE
    IF NEW.valor_mensal IS NULL OR NEW.valor_mensal <= 0 THEN
      RAISE EXCEPTION
        'Frota acima de 40 equipamentos: informe valor_mensal negociado (licença sob consulta).'
        USING ERRCODE = 'check_violation';
    END IF;
    NEW.valor_mensal_base := COALESCE(NEW.valor_mensal_base, NEW.valor_mensal);
  END IF;

  -- Vigência mínima: sempre recalculada a partir da data de início
  IF NEW.prazo_minimo_meses IS NULL OR NEW.prazo_minimo_meses < 1 THEN
    NEW.prazo_minimo_meses := 12;
  END IF;
  NEW.data_fim_minimo := public.fn_licenca_data_fim_minimo(
    COALESCE(NEW.data_inicio, CURRENT_DATE), NEW.prazo_minimo_meses
  );

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- PARTE 3 — Preencher as licenças que já existem
-- ---------------------------------------------------------------------------

UPDATE public.assinaturas_whitelabel
   SET data_fim_minimo = public.fn_licenca_data_fim_minimo(
         COALESCE(data_inicio, CURRENT_DATE), COALESCE(prazo_minimo_meses, 12)
       )
 WHERE data_fim_minimo IS NULL;

-- ---------------------------------------------------------------------------
-- PARTE 4 — Rescisão antecipada com aviso prévio
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.registrar_rescisao_antecipada(
  p_assinatura_id uuid,
  p_motivo text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_row public.assinaturas_whitelabel;
  v_hoje date := CURRENT_DATE;
  v_meses_restantes integer;
  v_dentro_do_prazo boolean;
  v_efetivo date;
BEGIN
  IF NOT public.is_altgruas_billing() THEN
    RAISE EXCEPTION 'Somente a equipe de cobrança da AltGruas pode registrar rescisão.'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO v_row FROM public.assinaturas_whitelabel WHERE id = p_assinatura_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Licença não encontrada.' USING ERRCODE = 'no_data_found';
  END IF;

  v_dentro_do_prazo := v_row.data_fim_minimo IS NOT NULL AND v_hoje < v_row.data_fim_minimo;

  -- Meses cheios que faltam até o fim do prazo mínimo (arredonda para cima)
  v_meses_restantes := CASE
    WHEN NOT v_dentro_do_prazo THEN 0
    ELSE CEIL(
      EXTRACT(EPOCH FROM (v_row.data_fim_minimo - v_hoje)) / 86400.0 / 30.0
    )::integer
  END;

  -- Rescisão só vale depois do aviso prévio; o acesso segue ativo até lá
  v_efetivo := v_hoje + COALESCE(v_row.aviso_previo_dias, 30);

  UPDATE public.assinaturas_whitelabel
     SET status = 'cancelada',
         observacoes = CONCAT_WS(
           ' | ',
           NULLIF(observacoes, ''),
           'Rescisão solicitada em ' || to_char(v_hoje, 'DD/MM/YYYY')
             || ' — aviso prévio de ' || COALESCE(v_row.aviso_previo_dias, 30)
             || ' dias (efetiva em ' || to_char(v_efetivo, 'DD/MM/YYYY') || ')',
           NULLIF(p_motivo, '')
         ),
         updated_at = now()
   WHERE id = p_assinatura_id;

  RETURN jsonb_build_object(
    'assinatura_id',           p_assinatura_id,
    'dentro_do_prazo_minimo',  v_dentro_do_prazo,
    'meses_restantes',         v_meses_restantes,
    'multa_percentual',        COALESCE(v_row.multa_rescisao_percentual, 0),
    'multa_valor',             round(
                                 COALESCE(v_row.valor_mensal, 0) * v_meses_restantes
                                 * COALESCE(v_row.multa_rescisao_percentual, 0) / 100.0, 2),
    'setup_devolvido',         COALESCE(v_row.setup_devolvivel, false),
    'aviso_previo_dias',       COALESCE(v_row.aviso_previo_dias, 30),
    'data_efetiva_encerramento', v_efetivo
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.registrar_rescisao_antecipada(uuid, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- PARTE 5 — Conferência
-- ---------------------------------------------------------------------------
--   select empresa_nome, data_inicio, prazo_minimo_meses, data_fim_minimo,
--          aviso_previo_dias, multa_rescisao_percentual, setup_devolvivel
--     from public.assinaturas_whitelabel
--    order by data_inicio desc;
