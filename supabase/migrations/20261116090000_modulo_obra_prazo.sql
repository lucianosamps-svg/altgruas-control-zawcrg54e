// Migration: módulo Obra — régua de prazo na tabela `obras`.
// Histórico do schema: registrar os campos aqui mantém o rastro do módulo.
//
// Colunas adicionadas (16/11/2026):
//   pavimentos        integer  — total de lajes da torre
//   passo_ascensao    integer  — lajes por ascensão (default 3)
//   data_desmontagem  date     — prazo contratado da grua (contagem regressiva)
//   kpi_obra          text     — régua escolhida: laje | paletes | acabamento
//
// Aplicada em 16/11/2026 no Supabase nmmxqkoshmazdqqzxsml via MCP.

ALTER TABLE public.obras
  ADD COLUMN IF NOT EXISTS pavimentos integer,
  ADD COLUMN IF NOT EXISTS passo_ascensao integer DEFAULT 3,
  ADD COLUMN IF NOT EXISTS data_desmontagem date,
  ADD COLUMN IF NOT EXISTS kpi_obra text DEFAULT 'laje';

COMMENT ON COLUMN public.obras.pavimentos IS 'Total de pavimentos (lajes) previstos na torre.';
COMMENT ON COLUMN public.obras.passo_ascensao IS 'Quantas lajes sobem por ascensão da grua (2 ou 3 no método usual).';
COMMENT ON COLUMN public.obras.data_desmontagem IS 'Data contratada de desmontagem da grua: alimenta a contagem regressiva.';
COMMENT ON COLUMN public.obras.kpi_obra IS 'Régua escolhida pelo construtor: laje | paletes | acabamento.';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'obras_pavimentos_positivo') THEN
    ALTER TABLE public.obras ADD CONSTRAINT obras_pavimentos_positivo
      CHECK (pavimentos IS NULL OR pavimentos > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'obras_passo_ascensao_valido') THEN
    ALTER TABLE public.obras ADD CONSTRAINT obras_passo_ascensao_valido
      CHECK (passo_ascensao IS NULL OR passo_ascensao BETWEEN 1 AND 10);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'obras_kpi_obra_valido') THEN
    ALTER TABLE public.obras ADD CONSTRAINT obras_kpi_obra_valido
      CHECK (kpi_obra IS NULL OR kpi_obra IN ('laje','paletes','acabamento'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_agendamentos_obra_tipo_data
  ON public.agendamentos (obra_id, tipo_servico, data);
