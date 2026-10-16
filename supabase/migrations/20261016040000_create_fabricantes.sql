-- Migration: 20261016040000_create_fabricantes.sql
-- Cadastro de fabricantes de equipamentos com RLS e povoamento inicial

CREATE TABLE IF NOT EXISTS public.fabricantes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger para updated_at em fabricantes
DROP TRIGGER IF EXISTS set_fabricantes_updated_at ON public.fabricantes;
CREATE TRIGGER set_fabricantes_updated_at
  BEFORE UPDATE ON public.fabricantes
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- RLS: escrita para admin/gestor; leitura para authenticated
ALTER TABLE public.fabricantes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "fabricantes_select_authenticated" ON public.fabricantes;
CREATE POLICY "fabricantes_select_authenticated" ON public.fabricantes
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "fabricantes_insert_manage" ON public.fabricantes;
CREATE POLICY "fabricantes_insert_manage" ON public.fabricantes
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "fabricantes_update_manage" ON public.fabricantes;
CREATE POLICY "fabricantes_update_manage" ON public.fabricantes
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));

DROP POLICY IF EXISTS "fabricantes_delete_manage" ON public.fabricantes;
CREATE POLICY "fabricantes_delete_manage" ON public.fabricantes
  FOR DELETE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor'));

-- Seed inicial de fabricantes conhecidos do mercado de gruas e elevadores de cremalheira
-- e extração de quaisquer fabricantes já existentes na tabela equipamentos
INSERT INTO public.fabricantes (nome)
VALUES 
  ('Potain'),
  ('Liebherr'),
  ('Alemac'),
  ('Geda'),
  ('Terex Comedil'),
  ('Jaso'),
  ('Comansa'),
  ('Zoomlion'),
  ('Sany')
ON CONFLICT (nome) DO NOTHING;

-- Extrair valores distintos de equipamentos se houver
INSERT INTO public.fabricantes (nome)
SELECT DISTINCT TRIM(fabricante)
FROM public.equipamentos
WHERE fabricante IS NOT NULL AND TRIM(fabricante) <> ''
ON CONFLICT (nome) DO NOTHING;
