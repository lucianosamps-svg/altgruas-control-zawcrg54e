-- Migração: 20261016080000_secure_construtoras_delete_admin_only.sql
-- Exclusão de construtora exclusiva para papel 'admin' com preservação de integridade referencial

-- 1. Garantir que as chaves estrangeiras em obras e profiles usem ON DELETE SET NULL de forma idempotente
DO $$
BEGIN
  -- obras -> construtoras
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'obras_construtora_id_fkey'
      AND conrelid = 'public.obras'::regclass
  ) THEN
    ALTER TABLE public.obras DROP CONSTRAINT obras_construtora_id_fkey;
  END IF;

  ALTER TABLE public.obras
    ADD CONSTRAINT obras_construtora_id_fkey
    FOREIGN KEY (construtora_id) REFERENCES public.construtoras(id) ON DELETE SET NULL;

  -- profiles -> construtoras
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_construtora_id_fkey'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles DROP CONSTRAINT profiles_construtora_id_fkey;
  END IF;

  ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_construtora_id_fkey
    FOREIGN KEY (construtora_id) REFERENCES public.construtoras(id) ON DELETE SET NULL;
END $$;

-- 2. Garantir índices para desempenho nas FKs
CREATE INDEX IF NOT EXISTS idx_obras_construtora_id ON public.obras(construtora_id);
CREATE INDEX IF NOT EXISTS idx_profiles_construtora_id ON public.profiles(construtora_id);

-- 3. Reforçar política RLS de DELETE exclusiva para papel admin na tabela construtoras
DROP POLICY IF EXISTS "construtoras_delete" ON public.construtoras;

CREATE POLICY "construtoras_delete" ON public.construtoras
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');
