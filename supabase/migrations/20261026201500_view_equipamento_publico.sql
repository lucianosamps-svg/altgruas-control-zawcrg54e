-- Migration: 20261026201500_view_equipamento_publico.sql
-- Ficha Técnica Pública do Equipamento para leitura via QR code (/e/{codigo})
-- Decisão do usuário: Acesso público anônimo (anon) limitado estritamente a:
-- 1. Marca (fabricante)
-- 2. Modelo
-- 3. Tipo de equipamento (grua_ascensional, grua_torre_fixa, elevador_cremalheira)
-- 4. Indicador de manutenção em dia (em_dia / atencao / pendente / sem_informacao)
-- NÃO expõe dados confidenciais: sem obras, construtoras, clientes, fotos, documentos, quebras, paradas, custos ou detalhes de manutenção.
-- As tabelas base (equipamentos, eventos, obras, documentos, fotos) permanecem fechadas para anon.

-- Função SECURITY DEFINER auxiliar para computar o status de conformidade da manutenção
-- usando a configuração padrão de alertas (alerta_configs) e os eventos/documentos vinculados.
CREATE OR REPLACE FUNCTION public.calcular_status_manutencao_equipamento(
  p_equipamento_id UUID,
  p_horas_uso NUMERIC,
  p_data_aquisicao DATE,
  p_status TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cfg RECORD;
  v_ultima_prev_data DATE;
  v_ultima_prev_horas NUMERIC;
  v_tem_dados BOOLEAN := FALSE;
  v_meses_passados NUMERIC;
  v_horas_restantes NUMERIC;
  v_tem_doc_vencido BOOLEAN := FALSE;
  v_tem_nc_aberta BOOLEAN := FALSE;
BEGIN
  -- Se o equipamento está desmobilizado ou explicitamente em manutenção
  IF p_status = 'em_manutencao' THEN
    RETURN 'em_manutencao';
  END IF;

  -- Obter configurações de alerta padrão (fallback seguro se não houver linha)
  SELECT
    COALESCE(limiar_critico_dias, 7) AS limiar_critico_dias,
    COALESCE(limiar_atencao_dias, 15) AS limiar_atencao_dias,
    COALESCE(intervalo_preventiva_horas, 250) AS intervalo_preventiva_horas,
    COALESCE(intervalo_preventiva_meses, 3) AS intervalo_preventiva_meses
  INTO v_cfg
  FROM public.alerta_configs
  WHERE id = 'default'
  LIMIT 1;

  IF NOT FOUND THEN
    v_cfg.limiar_critico_dias := 7;
    v_cfg.limiar_atencao_dias := 15;
    v_cfg.intervalo_preventiva_horas := 250;
    v_cfg.intervalo_preventiva_meses := 3;
  END IF;

  -- Buscar última manutenção preventiva realizada
  SELECT
    MAX(ev.data),
    COALESCE(MAX(ev.horas_uso), 0)
  INTO
    v_ultima_prev_data,
    v_ultima_prev_horas
  FROM public.eventos ev
  WHERE ev.equipamento_id = p_equipamento_id
    AND ev.tipo = 'preventiva';

  -- Checar se há documentos vencidos
  SELECT EXISTS (
    SELECT 1 FROM public.documentos d
    WHERE d.equipamento_id = p_equipamento_id
      AND d.validade IS NOT NULL
      AND d.validade < CURRENT_DATE
  ) INTO v_tem_doc_vencido;

  IF v_tem_doc_vencido THEN
    RETURN 'pendente';
  END IF;

  -- Checar não conformidades de checklist abertas sem regularização posterior
  SELECT EXISTS (
    SELECT 1
    FROM public.eventos ev1
    WHERE ev1.equipamento_id = p_equipamento_id
      AND ev1.checklist IS NOT NULL
      AND jsonb_typeof(ev1.checklist) = 'array'
      AND EXISTS (
        SELECT 1
        FROM jsonb_array_elements(ev1.checklist) elem
        WHERE elem->>'status' = 'nao_conforme'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.eventos ev2
        WHERE ev2.equipamento_id = p_equipamento_id
          AND ev2.id <> ev1.id
          AND ev2.data > ev1.data
          AND ev2.tipo IN ('inspecao', 'corretiva')
      )
  ) INTO v_tem_nc_aberta;

  IF v_tem_nc_aberta THEN
    RETURN 'pendente';
  END IF;

  -- Avaliação por horímetro
  IF COALESCE(p_horas_uso, 0) > 0 THEN
    v_tem_dados := TRUE;
    v_horas_restantes := (COALESCE(v_ultima_prev_horas, 0) + v_cfg.intervalo_preventiva_horas) - COALESCE(p_horas_uso, 0);
    IF v_horas_restantes <= 0 THEN
      RETURN 'pendente';
    ELSIF v_horas_restantes <= 25 THEN
      RETURN 'atencao';
    END IF;
  END IF;

  -- Avaliação por tempo/meses
  IF v_ultima_prev_data IS NOT NULL THEN
    v_tem_dados := TRUE;
    v_meses_passados := EXTRACT(DAY FROM (NOW() - v_ultima_prev_data::timestamp)) / 30.4;
    IF v_meses_passados >= v_cfg.intervalo_preventiva_meses THEN
      RETURN 'pendente';
    END IF;
  ELSIF p_data_aquisicao IS NOT NULL THEN
    v_tem_dados := TRUE;
    v_meses_passados := EXTRACT(DAY FROM (NOW() - p_data_aquisicao::timestamp)) / 30.4;
    IF v_meses_passados >= v_cfg.intervalo_preventiva_meses THEN
      RETURN 'pendente';
    END IF;
  END IF;

  -- Se temos histórico de documentos em dia e/ou equipamento em operação sem alertas vencidos
  IF EXISTS (
    SELECT 1 FROM public.documentos d
    WHERE d.equipamento_id = p_equipamento_id
      AND d.validade IS NOT NULL
      AND d.validade >= CURRENT_DATE
  ) THEN
    RETURN 'em_dia';
  END IF;

  -- Se houve dado de horímetro ou preventiva e não estourou
  IF v_tem_dados THEN
    RETURN 'em_dia';
  END IF;

  -- Sem histórico suficiente de manutenções/horímetro/documentos
  RETURN 'sem_informacao';
END;
$$;

-- View pública com security_invoker = false (comportamento padrão de view em PostgreSQL / security definer)
-- para que o role anon possa ler através dos grants da view sem necessitar de SELECT na tabela equipamentos/eventos.
CREATE OR REPLACE VIEW public.equipamento_publico_view AS
SELECT
  e.id,
  e.numero_serie AS codigo,
  e.fabricante,
  e.modelo,
  e.tipo,
  public.calcular_status_manutencao_equipamento(
    e.id,
    e.horas_uso,
    e.data_aquisicao,
    e.status
  ) AS manutencao_status
FROM public.equipamentos e;

-- Conceder SELECT na view para anon e authenticated
GRANT SELECT ON public.equipamento_publico_view TO anon, authenticated;
