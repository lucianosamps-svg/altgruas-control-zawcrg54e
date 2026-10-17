-- Migration: 20261017011000_add_cotacao_comercial_to_solicitacoes.sql
-- Adiciona suporte a Cotação Comercial no módulo de solicitações
-- Permite que gestores da construtora enviem consultas comerciais de ampliação/renovação de frota.

DO $$
BEGIN
  -- 1. Atualizar CHECK constraint de tipo para incluir 'cotacao_comercial'
  ALTER TABLE public.solicitacoes_servico
    DROP CONSTRAINT IF EXISTS solicitacoes_servico_tipo_check;
  
  ALTER TABLE public.solicitacoes_servico
    ADD CONSTRAINT solicitacoes_servico_tipo_check
    CHECK (tipo IN (
      'manutencao_corretiva',
      'manutencao_preventiva',
      'ascensao',
      'montagem_desmontagem',
      'vistoria',
      'cotacao_comercial'
    ));

  -- 2. Atualizar CHECK constraint de tipo_fluxo para incluir 'cotacao_comercial'
  ALTER TABLE public.solicitacoes_servico
    DROP CONSTRAINT IF EXISTS solicitacoes_servico_tipo_fluxo_check;

  ALTER TABLE public.solicitacoes_servico
    ADD CONSTRAINT solicitacoes_servico_tipo_fluxo_check
    CHECK (tipo_fluxo IN (
      'ordem_servico',
      'orcamento',
      'cotacao_comercial'
    ));

  -- 3. Adicionar coluna opcional 'origem' e 'contato_telefone' para registrar canal e telefone de retorno
  ALTER TABLE public.solicitacoes_servico
    ADD COLUMN IF NOT EXISTS origem TEXT DEFAULT 'portal_servicos';

  ALTER TABLE public.solicitacoes_servico
    ADD COLUMN IF NOT EXISTS contato_telefone TEXT;

  -- 4. Adicionar coluna opcional 'interesse_comercial' (ex: grua_torre_fixa, grua_ascensional, elevador_cremalheira, a_definir)
  ALTER TABLE public.solicitacoes_servico
    ADD COLUMN IF NOT EXISTS interesse_comercial TEXT;
END $$;
