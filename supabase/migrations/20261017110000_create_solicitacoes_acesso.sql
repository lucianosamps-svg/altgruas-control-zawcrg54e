-- Migration: 20261017110000_create_solicitacoes_acesso.sql
-- Tabela de Solicitações de Acesso ao App AltGruas Control
-- Permite formulário público (anon) na tela de Login para solicitar acesso,
-- com aprovação/conversão exclusiva por admin/gestor interno da AltGruas.
-- NUNCA cria usuário automaticamente.

CREATE TABLE IF NOT EXISTS public.solicitacoes_acesso (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL CHECK (char_length(trim(nome)) >= 2),
  email TEXT NOT NULL CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  telefone TEXT NOT NULL CHECK (char_length(trim(telefone)) >= 8),
  empresa TEXT NOT NULL CHECK (char_length(trim(empresa)) >= 2),
  obra TEXT,
  papel_pretendido TEXT NOT NULL CHECK (papel_pretendido IN ('operador', 'sinaleiro', 'sst', 'gestor')),
  observacao TEXT,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovada', 'recusada', 'convertida')),
  motivo_recusa TEXT,
  aprovado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  aprovado_por_nome TEXT,
  usuario_criado_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_solicitacoes_acesso_status ON public.solicitacoes_acesso(status);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_acesso_email ON public.solicitacoes_acesso(email);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_acesso_created_at ON public.solicitacoes_acesso(created_at DESC);

-- Trigger de updated_at
DROP TRIGGER IF EXISTS trg_solicitacoes_acesso_updated_at ON public.solicitacoes_acesso;
CREATE TRIGGER trg_solicitacoes_acesso_updated_at
  BEFORE UPDATE ON public.solicitacoes_acesso
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Habilitar RLS
ALTER TABLE public.solicitacoes_acesso ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
-- 1) INSERT: Público (anon) e Autenticado podem criar solicitações
--    Garante que só é inserido com status inicial 'pendente' e sem campos restritos preenchidos
DROP POLICY IF EXISTS "solicitacoes_acesso_insert_publico" ON public.solicitacoes_acesso;
CREATE POLICY "solicitacoes_acesso_insert_publico" ON public.solicitacoes_acesso
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'pendente'
    AND motivo_recusa IS NULL
    AND aprovado_por_id IS NULL
    AND usuario_criado_id IS NULL
  );

-- 2) SELECT: Apenas administração e gestão interna da AltGruas (admin e gestor)
DROP POLICY IF EXISTS "solicitacoes_acesso_select_admin" ON public.solicitacoes_acesso;
CREATE POLICY "solicitacoes_acesso_select_admin" ON public.solicitacoes_acesso
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor')
  );

-- 3) UPDATE: Apenas administração e gestão interna da AltGruas (admin e gestor)
DROP POLICY IF EXISTS "solicitacoes_acesso_update_admin" ON public.solicitacoes_acesso;
CREATE POLICY "solicitacoes_acesso_update_admin" ON public.solicitacoes_acesso
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor')
  )
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor')
  );

-- 4) DELETE: Apenas admin geral
DROP POLICY IF EXISTS "solicitacoes_acesso_delete_admin" ON public.solicitacoes_acesso;
CREATE POLICY "solicitacoes_acesso_delete_admin" ON public.solicitacoes_acesso
  FOR DELETE TO authenticated
  USING (
    public.current_user_role() = 'admin'
  );
