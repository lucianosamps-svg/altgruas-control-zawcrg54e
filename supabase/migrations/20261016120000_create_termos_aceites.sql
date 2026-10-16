-- Migration: Criar tabela de termos_aceites com controle de versão e auditoria
-- Permite persistir o aceite do fluxo obrigatório de Termos de Uso & Confidencialidade

CREATE TABLE IF NOT EXISTS public.termos_aceites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  versao_termos TEXT NOT NULL,
  aceito_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT,
  CONSTRAINT termos_aceites_user_versao_unique UNIQUE(user_id, versao_termos)
);

-- Índices para buscas rápidas por usuário e versão
CREATE INDEX IF NOT EXISTS idx_termos_aceites_user_id ON public.termos_aceites(user_id);
CREATE INDEX IF NOT EXISTS idx_termos_aceites_versao ON public.termos_aceites(versao_termos);

-- Habilitar Row Level Security (RLS)
ALTER TABLE public.termos_aceites ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS:
-- 1. Usuário pode consultar o seu próprio aceite; Admin pode consultar todos
DROP POLICY IF EXISTS "termos_aceites_select" ON public.termos_aceites;
CREATE POLICY "termos_aceites_select" ON public.termos_aceites
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR
    public.current_user_role() = 'admin'
  );

-- 2. Usuário autenticado pode inserir seu próprio registro de aceite
DROP POLICY IF EXISTS "termos_aceites_insert" ON public.termos_aceites;
CREATE POLICY "termos_aceites_insert" ON public.termos_aceites
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
  );

-- 3. Proibido UPDATE (aceites são imutáveis e auditáveis por natureza)
-- 4. Somente admin pode deletar (em caso estrito de expurgo LGPD se necessário)
DROP POLICY IF EXISTS "termos_aceites_delete_admin" ON public.termos_aceites;
CREATE POLICY "termos_aceites_delete_admin" ON public.termos_aceites
  FOR DELETE TO authenticated
  USING (
    public.current_user_role() = 'admin'
  );
