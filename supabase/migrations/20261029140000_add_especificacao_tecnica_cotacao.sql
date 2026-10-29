-- ============================================================================
-- MIGRATION: 20261029140000_add_especificacao_tecnica_cotacao.sql
--
-- OBJETIVO: guardar a especificação técnica da cotação comercial em coluna
-- própria, em vez de espremer lança/ponta/altura dentro do texto livre de
-- `descricao`.
--
-- CONTEXTO
-- O portal da construtora passa a oferecer o wizard de orçamento (trazido do
-- projeto "Portal de Orçamentos e Propostas"). Ele coleta dados estruturados:
--   grua:     modelo estrutural, lança, capacidade na ponta, capacidade total,
--             altura de elevação, marca/modelo do equipamento de referência
--   elevador: cabine, capacidade, torre, paradas, categoria de segurança (CAT)
--   comuns:   serviços desejados (montagem, ascensão, preventiva, corretiva),
--             opcionais, financiamento e observações
--
-- Sem esta coluna esses dados teriam de virar texto corrido, e o comercial
-- perderia a capacidade de filtrar/comparar pedidos e de pré-preencher a
-- proposta.
--
-- ESCOPO DELIBERADAMENTE MÍNIMO
-- Apenas uma coluna JSONB nova, anulável. Nada de alterar CHECKs, recriar
-- indices ou tocar em policies existentes. Cotações antigas continuam válidas
-- com a coluna nula e o app já cai no texto de `descricao`.
-- ============================================================================

ALTER TABLE public.solicitacoes_servico
  ADD COLUMN IF NOT EXISTS especificacao_tecnica JSONB;

COMMENT ON COLUMN public.solicitacoes_servico.especificacao_tecnica IS
  'Especificação técnica estruturada da cotação comercial (wizard de orçamento do portal). '
  'Formato: { equipamento: "grua"|"elevador", grua?: {...}, elevador?: {...}, '
  'servicos?: {...}, opcionais?: {...}, financiamento?: boolean, resumo?: string }. '
  'Nulo em cotações antigas criadas pelo modal simples.';

-- Índice GIN para consultas por conteúdo da especificação (ex.: filtrar
-- cotações de grua ascensional com lança >= 30 m). Parcial para não pesar em
-- linhas que não têm especificação.
CREATE INDEX IF NOT EXISTS idx_solicitacoes_especificacao_tecnica
  ON public.solicitacoes_servico USING GIN (especificacao_tecnica)
  WHERE especificacao_tecnica IS NOT NULL;

-- Registro do que passou a valer (aparece no log da migration).
DO $$
BEGIN
  RAISE NOTICE 'Cotação comercial: coluna especificacao_tecnica (JSONB) criada em solicitacoes_servico.';
END $$;
