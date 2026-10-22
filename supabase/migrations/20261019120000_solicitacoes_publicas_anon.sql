-- Migration: 20261019120000_solicitacoes_publicas_anon.sql
-- Permite que usuários públicos/anônimos (anon) enviem solicitações de serviço/orçamento
-- diretamente pela página pública do app ou pelo snippet externo, sem login e sem criar conta.
-- Regra de acesso: INSERT-only para o papel anon na tabela solicitacoes_servico (RLS ativa).
-- Anon NÃO pode ler, atualizar nem excluir nada.

ALTER TABLE public.solicitacoes_servico
  ADD COLUMN IF NOT EXISTS empresa_solicitante TEXT,
  ADD COLUMN IF NOT EXISTS cargo_solicitante TEXT;

CREATE INDEX IF NOT EXISTS idx_solicitacoes_empresa_solicitante
  ON public.solicitacoes_servico(empresa_solicitante);

-- Remover política anterior se existir
DROP POLICY IF EXISTS "solicitacoes_servico_insert_anon" ON public.solicitacoes_servico;

-- Criar política INSERT-only estrita para o papel anon
CREATE POLICY "solicitacoes_servico_insert_anon" ON public.solicitacoes_servico
  FOR INSERT TO anon
  WITH CHECK (
    status IN ('recebida', 'criada')
    AND tipo_fluxo IN ('orcamento', 'cotacao_comercial')
    AND solicitante_id IS NULL
    AND evento_id IS NULL
    AND resposta_orcamento IS NULL
    AND valor_orcamento IS NULL
    AND aprovado_por_id IS NULL
    AND atualizado_por_id IS NULL
  );
