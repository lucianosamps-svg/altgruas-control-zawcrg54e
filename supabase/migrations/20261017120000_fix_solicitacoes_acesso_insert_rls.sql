-- Migration: 20261017120000_fix_solicitacoes_acesso_insert_rls.sql
-- Correção de política de INSERT e permissões para solicitacoes_acesso
-- Permite que usuários anônimos (anon) e autenticados (authenticated) insiram solicitações de acesso
-- Garantindo que status seja 'pendente' e que campos restritos de aprovação fiquem nulos.

-- 1. Garantir permissões de INSERT explícitas para anon e authenticated
GRANT INSERT ON TABLE public.solicitacoes_acesso TO anon, authenticated;

-- 2. Recriar política de INSERT para garantir compatibilidade total com INSERT público
DROP POLICY IF EXISTS "solicitacoes_acesso_insert_publico" ON public.solicitacoes_acesso;
CREATE POLICY "solicitacoes_acesso_insert_publico" ON public.solicitacoes_acesso
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    (status IS NULL OR status = 'pendente')
    AND motivo_recusa IS NULL
    AND aprovado_por_id IS NULL
    AND usuario_criado_id IS NULL
  );
