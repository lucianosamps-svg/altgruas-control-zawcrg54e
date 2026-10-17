-- Migração: Política de Uso AltGruas Control v1.0 (16 de outubro de 2026)
-- Emissor: AltGruas em conjunto com a Fator 4
-- Perfis de Acesso: Cliente da Base, Cliente NeRo, Base + NeRo, Demonstração, Suspenso

-- 1. Adicionar colunas na tabela public.construtoras
ALTER TABLE public.construtoras
  ADD COLUMN IF NOT EXISTS cliente_base BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS cliente_nero BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS demo_ativado_em TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS decisao_encerramento TEXT DEFAULT 'demonstracao', -- 'demonstracao' | 'suspender'
  ADD COLUMN IF NOT EXISTS status_comercial TEXT DEFAULT 'ativo'; -- 'ativo' | 'somente_leitura' | 'suspenso'

-- Garantir que as construtoras do piloto permaneçam como cliente_base = true (padrão amigável para não travar o piloto)
UPDATE public.construtoras
SET cliente_base = COALESCE(cliente_base, true),
    cliente_nero = COALESCE(cliente_nero, false),
    demo_ativado_em = COALESCE(demo_ativado_em, created_at, NOW()),
    decisao_encerramento = COALESCE(decisao_encerramento, 'demonstracao'),
    status_comercial = COALESCE(status_comercial, 'ativo')
WHERE cliente_base IS NULL OR cliente_nero IS NULL;

-- 2. Função auxiliar para derivar perfil_acesso
CREATE OR REPLACE FUNCTION public.calcular_perfil_acesso(
  p_cliente_base BOOLEAN,
  p_cliente_nero BOOLEAN,
  p_status_comercial TEXT
) RETURNS TEXT AS $$
BEGIN
  IF p_status_comercial = 'suspenso' THEN
    RETURN 'suspenso';
  ELSIF p_cliente_base IS TRUE AND p_cliente_nero IS TRUE THEN
    RETURN 'base_nero';
  ELSIF p_cliente_base IS TRUE THEN
    RETURN 'base';
  ELSIF p_cliente_nero IS TRUE THEN
    RETURN 'nero';
  ELSE
    RETURN 'demonstracao';
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 3. Coluna gerada/derivada perfil_acesso (se não existir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'construtoras' AND column_name = 'perfil_acesso'
  ) THEN
    ALTER TABLE public.construtoras
      ADD COLUMN perfil_acesso TEXT GENERATED ALWAYS AS (
        calcular_perfil_acesso(cliente_base, cliente_nero, status_comercial)
      ) STORED;
  END IF;
END $$;

-- 4. Criar índices para consultas rápidas
CREATE INDEX IF NOT EXISTS idx_construtoras_perfil_acesso ON public.construtoras(perfil_acesso);
CREATE INDEX IF NOT EXISTS idx_construtoras_cliente_base ON public.construtoras(cliente_base);
CREATE INDEX IF NOT EXISTS idx_construtoras_cliente_nero ON public.construtoras(cliente_nero);

-- 5. Atualizar RLS: apenas admin e gestor podem atualizar construtoras
-- (Verificação de construtoras_update e construtoras_insert)
DROP POLICY IF EXISTS "construtoras_update" ON public.construtoras;
CREATE POLICY "construtoras_update" ON public.construtoras
  FOR UPDATE TO authenticated
  USING (current_user_role() = ANY (ARRAY['admin'::text, 'gestor'::text]))
  WITH CHECK (current_user_role() = ANY (ARRAY['admin'::text, 'gestor'::text]));

DROP POLICY IF EXISTS "construtoras_insert" ON public.construtoras;
CREATE POLICY "construtoras_insert" ON public.construtoras
  FOR INSERT TO authenticated
  WITH CHECK (current_user_role() = ANY (ARRAY['admin'::text, 'gestor'::text]));
