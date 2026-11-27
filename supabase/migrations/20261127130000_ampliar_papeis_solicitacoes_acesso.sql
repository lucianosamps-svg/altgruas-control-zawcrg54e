-- Migration: 20261127130000_ampliar_papeis_solicitacoes_acesso.sql
-- BUG: todo pedido de acesso feito por perfis do lado cliente (representante_legal,
-- engenheiro, tecnico_seguranca, mestre_obra, tecnico_manutencao, tecnico_diagnostico)
-- era REJEITADO pelo CHECK de papel_pretendido, que só aceitava os papéis antigos
-- (operador, sinaleiro, sst, gestor). O INSERT falhava no banco e o pedido nunca
-- chegava à fila de acessos do admin.
-- Correção: ampliar o CHECK para todos os perfis que o formulário público oferece.

ALTER TABLE public.solicitacoes_acesso
  DROP CONSTRAINT IF EXISTS solicitacoes_acesso_papel_pretendido_check;

ALTER TABLE public.solicitacoes_acesso
  ADD CONSTRAINT solicitacoes_acesso_papel_pretendido_check
  CHECK (papel_pretendido = ANY (ARRAY[
    'operador'::text,
    'sinaleiro'::text,
    'sst'::text,
    'gestor'::text,
    'representante_legal'::text,
    'engenheiro'::text,
    'tecnico_seguranca'::text,
    'mestre_obra'::text,
    'tecnico_manutencao'::text,
    'tecnico_diagnostico'::text
  ]));

-- Garantia de permissão de INSERT público (reafirmada da 20261017120000)
GRANT INSERT ON TABLE public.solicitacoes_acesso TO anon, authenticated;
