-- Migration: Criar tabela de perfis de usuário com papéis, bootstrap trigger e RLS restrito
-- 20261016020000_create_profiles_and_secure_rls.sql

-- 1. Tabela profiles vinculada ao auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  nome TEXT NOT NULL DEFAULT '',
  papel TEXT NOT NULL DEFAULT 'tecnico' CHECK (papel IN ('tecnico', 'gestor', 'admin', 'construtora')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_papel ON public.profiles(papel);

-- 2. Trigger para atualizar updated_at em profiles
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3. Função e Trigger para criar perfil automaticamente no cadastro
-- Se não houver nenhum usuário na tabela profiles (bootstrap), o primeiro criado torna-se 'admin'.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  users_count INT;
  initial_role TEXT;
  user_name TEXT;
BEGIN
  SELECT COUNT(*) INTO users_count FROM public.profiles;
  
  -- Se for o primeiríssimo usuário registrado, bootstrap como admin
  IF users_count = 0 THEN
    initial_role := 'admin';
  ELSE
    initial_role := COALESCE(NEW.raw_user_meta_data->>'papel', 'tecnico');
    IF initial_role NOT IN ('tecnico', 'gestor', 'admin', 'construtora') THEN
      initial_role := 'tecnico';
    END IF;
  END IF;

  user_name := COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1));
  IF user_name = '' THEN
    user_name := split_part(NEW.email, '@', 1);
  END IF;

  INSERT INTO public.profiles (id, email, nome, papel)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    user_name,
    initial_role
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    nome = CASE WHEN public.profiles.nome = '' THEN EXCLUDED.nome ELSE public.profiles.nome END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 4. Função auxiliar para verificar papel do usuário atual com SECURITY DEFINER (para evitar recursão no RLS)
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
DECLARE
  v_role TEXT;
BEGIN
  SELECT papel INTO v_role FROM public.profiles WHERE id = auth.uid();
  RETURN COALESCE(v_role, 'anon');
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- 5. Função RPC para verificar se existe algum usuário cadastrado (bootstrap check sem vazar dados)
CREATE OR REPLACE FUNCTION public.has_any_user()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM public.profiles LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Habilitar RLS em profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (
    id = auth.uid() OR public.current_user_role() IN ('admin', 'gestor')
  )
  WITH CHECK (
    id = auth.uid() OR public.current_user_role() IN ('admin', 'gestor')
  );

DROP POLICY IF EXISTS "profiles_insert_admin_or_bootstrap" ON public.profiles;
CREATE POLICY "profiles_insert_admin_or_bootstrap" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor') OR NOT public.has_any_user() OR id = auth.uid()
  );

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE TO authenticated
  USING (
    public.current_user_role() = 'admin'
  );

-- 7. REFORÇAR RLS EM TODAS AS TABELAS EXISTENTES (Remover {anon} e exigir {authenticated})
-- Tabelas: equipamentos, obras, eventos, documentos, fotos, alerta_configs

-- EQUIPAMENTOS
ALTER TABLE public.equipamentos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "permitir_todos_select_equipamentos" ON public.equipamentos;
DROP POLICY IF EXISTS "permitir_todos_insert_equipamentos" ON public.equipamentos;
DROP POLICY IF EXISTS "permitir_todos_update_equipamentos" ON public.equipamentos;
DROP POLICY IF EXISTS "permitir_todos_delete_equipamentos" ON public.equipamentos;

CREATE POLICY "equipamentos_select_authenticated" ON public.equipamentos
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "equipamentos_insert_authenticated" ON public.equipamentos
  FOR INSERT TO authenticated WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));
CREATE POLICY "equipamentos_update_authenticated" ON public.equipamentos
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "equipamentos_delete_authenticated" ON public.equipamentos
  FOR DELETE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor'));

-- OBRAS
ALTER TABLE public.obras ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "permitir_todos_select_obras" ON public.obras;
DROP POLICY IF EXISTS "permitir_todos_insert_obras" ON public.obras;
DROP POLICY IF EXISTS "permitir_todos_update_obras" ON public.obras;
DROP POLICY IF EXISTS "permitir_todos_delete_obras" ON public.obras;

CREATE POLICY "obras_select_authenticated" ON public.obras
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "obras_insert_authenticated" ON public.obras
  FOR INSERT TO authenticated WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));
CREATE POLICY "obras_update_authenticated" ON public.obras
  FOR UPDATE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor')) WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));
CREATE POLICY "obras_delete_authenticated" ON public.obras
  FOR DELETE TO authenticated USING (public.current_user_role() = 'admin');

-- EVENTOS (técnico pode criar, ler e atualizar)
ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "permitir_todos_select_eventos" ON public.eventos;
DROP POLICY IF EXISTS "permitir_todos_insert_eventos" ON public.eventos;
DROP POLICY IF EXISTS "permitir_todos_update_eventos" ON public.eventos;
DROP POLICY IF EXISTS "permitir_todos_delete_eventos" ON public.eventos;

CREATE POLICY "eventos_select_authenticated" ON public.eventos
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "eventos_insert_authenticated" ON public.eventos
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "eventos_update_authenticated" ON public.eventos
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "eventos_delete_authenticated" ON public.eventos
  FOR DELETE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor'));

-- DOCUMENTOS
ALTER TABLE public.documentos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "permitir_todos_select_documentos" ON public.documentos;
DROP POLICY IF EXISTS "permitir_todos_insert_documentos" ON public.documentos;
DROP POLICY IF EXISTS "permitir_todos_update_documentos" ON public.documentos;
DROP POLICY IF EXISTS "permitir_todos_delete_documentos" ON public.documentos;

CREATE POLICY "documentos_select_authenticated" ON public.documentos
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "documentos_insert_authenticated" ON public.documentos
  FOR INSERT TO authenticated WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));
CREATE POLICY "documentos_update_authenticated" ON public.documentos
  FOR UPDATE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor')) WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));
CREATE POLICY "documentos_delete_authenticated" ON public.documentos
  FOR DELETE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor'));

-- FOTOS (técnico pode criar e ler)
ALTER TABLE public.fotos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "permitir_todos_select_fotos" ON public.fotos;
DROP POLICY IF EXISTS "permitir_todos_insert_fotos" ON public.fotos;
DROP POLICY IF EXISTS "permitir_todos_update_fotos" ON public.fotos;
DROP POLICY IF EXISTS "permitir_todos_delete_fotos" ON public.fotos;

CREATE POLICY "fotos_select_authenticated" ON public.fotos
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "fotos_insert_authenticated" ON public.fotos
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "fotos_update_authenticated" ON public.fotos
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "fotos_delete_authenticated" ON public.fotos
  FOR DELETE TO authenticated USING (public.current_user_role() IN ('admin', 'gestor'));

-- ALERTA_CONFIGS
ALTER TABLE public.alerta_configs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "permitir_todos_select_alerta_configs" ON public.alerta_configs;
DROP POLICY IF EXISTS "permitir_todos_insert_alerta_configs" ON public.alerta_configs;
DROP POLICY IF EXISTS "permitir_todos_update_alerta_configs" ON public.alerta_configs;
DROP POLICY IF EXISTS "permitir_todos_delete_alerta_configs" ON public.alerta_configs;

CREATE POLICY "alerta_configs_select_authenticated" ON public.alerta_configs
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "alerta_configs_insert_authenticated" ON public.alerta_configs
  FOR INSERT TO authenticated WITH CHECK (public.current_user_role() IN ('admin', 'gestor'));
CREATE POLICY "alerta_configs_update_authenticated" ON public.alerta_configs
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "alerta_configs_delete_authenticated" ON public.alerta_configs
  FOR DELETE TO authenticated USING (public.current_user_role() = 'admin');
