-- Migration: 20261016100000_update_roles_and_permissions.sql
-- 1. Renomeia 'tecnico' -> 'tecnico_manutencao' (Técnico Especialista em Manutenção)
-- 2. Cria o novo papel 'tecnico_diagnostico' (Técnico de Diagnóstico e Avaliação de Risco)
-- 3. Atualiza a constraint CHECK de public.profiles de forma aditiva e segura
-- 4. Atualiza os registros existentes em profiles de 'tecnico' para 'tecnico_manutencao'
-- 5. Atualiza a trigger handle_new_user e a RPC listar_usuarios_com_status
-- 6. Atualiza RLS policies:
--    - eventos INSERT/UPDATE: apenas admin, gestor, tecnico_manutencao (tecnico_diagnostico NÃO registra eventos)
--    - pop_nero SELECT: admin, gestor, tecnico_diagnostico (além de leitura geral se aplicável)
--    - profiles/obras/equipamentos/documentos/fotos: técnicos de manutenção e diagnóstico mantêm leitura operacional da frota

-- 1. Atualizar CHECK constraint da coluna papel em public.profiles
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_papel_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_papel_check
  CHECK (papel IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico', 'gestor', 'admin', 'construtora'));

-- 2. Migrar perfis existentes de 'tecnico' para 'tecnico_manutencao'
UPDATE public.profiles
SET papel = 'tecnico_manutencao', updated_at = NOW()
WHERE papel = 'tecnico';

-- Atualizar metadata de auth.users caso exista 'tecnico'
UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  COALESCE(raw_user_meta_data, '{}'::jsonb),
  '{papel}',
  '"tecnico_manutencao"'
)
WHERE raw_user_meta_data->>'papel' = 'tecnico';

-- 3. Atualizar a trigger handle_new_user para suportar ambos os papéis técnicos
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  users_count INT;
  initial_role TEXT;
  user_name TEXT;
  user_cid UUID;
BEGIN
  SELECT COUNT(*) INTO users_count FROM public.profiles;

  -- Se for o primeiríssimo usuário registrado, bootstrap como admin
  IF users_count = 0 THEN
    initial_role := 'admin';
  ELSE
    initial_role := COALESCE(NEW.raw_user_meta_data->>'papel', 'tecnico_manutencao');
    -- Normalizar papel antigo caso venha como 'tecnico'
    IF initial_role = 'tecnico' THEN
      initial_role := 'tecnico_manutencao';
    END IF;
    IF initial_role NOT IN ('tecnico_manutencao', 'tecnico_diagnostico', 'gestor', 'admin', 'construtora') THEN
      initial_role := 'tecnico_manutencao';
    END IF;
  END IF;

  user_name := COALESCE(NEW.raw_user_meta_data->>'nome', split_part(COALESCE(NEW.email, ''), '@', 1));
  IF user_name = '' THEN
    user_name := split_part(COALESCE(NEW.email, ''), '@', 1);
  END IF;

  IF NEW.raw_user_meta_data->>'construtora_id' IS NOT NULL AND NEW.raw_user_meta_data->>'construtora_id' <> '' THEN
    BEGIN
      user_cid := (NEW.raw_user_meta_data->>'construtora_id')::UUID;
    EXCEPTION WHEN OTHERS THEN
      user_cid := NULL;
    END;
  ELSE
    user_cid := NULL;
  END IF;

  INSERT INTO public.profiles (id, email, nome, papel, construtora_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    user_name,
    initial_role,
    user_cid
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    nome = CASE WHEN public.profiles.nome IS NULL OR public.profiles.nome = '' THEN EXCLUDED.nome ELSE public.profiles.nome END,
    papel = CASE WHEN public.profiles.papel IS NULL THEN EXCLUDED.papel ELSE public.profiles.papel END,
    construtora_id = COALESCE(public.profiles.construtora_id, EXCLUDED.construtora_id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Atualizar RLS de EVENTOS:
-- APENAS tecnico_manutencao (e admin/gestor) pode dar INSERT/UPDATE em eventos!
-- tecnico_diagnostico NÃO PODE registrar nem editar eventos!
DROP POLICY IF EXISTS "eventos_insert_authenticated" ON public.eventos;
CREATE POLICY "eventos_insert_authenticated" ON public.eventos
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico'));

DROP POLICY IF EXISTS "eventos_update_authenticated" ON public.eventos;
CREATE POLICY "eventos_update_authenticated" ON public.eventos
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico'));

DROP POLICY IF EXISTS "eventos_select_authenticated" ON public.eventos;
CREATE POLICY "eventos_select_authenticated" ON public.eventos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND equipamento_id IN (
        SELECT eq.id FROM public.equipamentos eq
        JOIN public.obras ob ON eq.obra_atual_id = ob.id
        WHERE ob.construtora_id = public.current_user_construtora_id()
      )
    )
  );

-- 5. Atualizar RLS de FOTOS (acompanha eventos):
DROP POLICY IF EXISTS "fotos_insert_authenticated" ON public.fotos;
CREATE POLICY "fotos_insert_authenticated" ON public.fotos
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico'));

DROP POLICY IF EXISTS "fotos_update_authenticated" ON public.fotos;
CREATE POLICY "fotos_update_authenticated" ON public.fotos
  FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico'))
  WITH CHECK (public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico'));

DROP POLICY IF EXISTS "fotos_select_authenticated" ON public.fotos;
CREATE POLICY "fotos_select_authenticated" ON public.fotos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND evento_id IN (
        SELECT ev.id FROM public.eventos ev
        JOIN public.equipamentos eq ON ev.equipamento_id = eq.id
        JOIN public.obras ob ON eq.obra_atual_id = ob.id
        WHERE ob.construtora_id = public.current_user_construtora_id()
      )
    )
  );

-- 6. Atualizar RLS de PROFILES (leitura por usuários autenticados internos):
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR id = auth.uid()
  );

-- 7. Atualizar RLS de OBRAS e EQUIPAMENTOS e DOCUMENTOS para leitura operacional de ambos os técnicos:
DROP POLICY IF EXISTS "obras_select_authenticated" ON public.obras;
CREATE POLICY "obras_select_authenticated" ON public.obras
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND construtora_id IS NOT NULL
      AND construtora_id = public.current_user_construtora_id()
    )
  );

DROP POLICY IF EXISTS "equipamentos_select_authenticated" ON public.equipamentos;
CREATE POLICY "equipamentos_select_authenticated" ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND obra_atual_id IS NOT NULL
      AND obra_atual_id IN (
        SELECT o.id FROM public.obras o
        WHERE o.construtora_id = public.current_user_construtora_id()
      )
    )
  );

DROP POLICY IF EXISTS "documentos_select_authenticated" ON public.documentos;
CREATE POLICY "documentos_select_authenticated" ON public.documentos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND equipamento_id IN (
        SELECT eq.id FROM public.equipamentos eq
        JOIN public.obras ob ON eq.obra_atual_id = ob.id
        WHERE ob.construtora_id = public.current_user_construtora_id()
      )
    )
  );

DROP POLICY IF EXISTS "construtoras_select" ON public.construtoras;
CREATE POLICY "construtoras_select" ON public.construtoras
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND id = public.current_user_construtora_id()
    )
  );

-- 8. Atualizar RLS de POP_NERO:
-- Leitura de POP_NERO: permitida para admin, gestor, tecnico_diagnostico.
-- (tecnico_manutencao e construtora não acessam a matriz POP diretamente)
DROP POLICY IF EXISTS "pop_nero_select_authenticated" ON public.pop_nero;
CREATE POLICY "pop_nero_select_authenticated" ON public.pop_nero
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_diagnostico')
  );

-- 9. Atualizar RPC listar_usuarios_com_status para refletir novos papéis
CREATE OR REPLACE FUNCTION public.listar_usuarios_com_status()
RETURNS TABLE (
  id UUID,
  email TEXT,
  nome TEXT,
  papel TEXT,
  construtora_id UUID,
  construtora_nome TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  email_confirmed_at TIMESTAMPTZ,
  last_sign_in_at TIMESTAMPTZ,
  is_confirmed BOOLEAN
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID;
  v_caller_role TEXT;
BEGIN
  v_uid := auth.uid();

  IF v_uid IS NOT NULL THEN
    SELECT p.papel INTO v_caller_role
    FROM public.profiles p
    WHERE p.id = v_uid;
  ELSE
    v_caller_role := 'admin';
  END IF;

  -- Se papel for construtora, só vê o próprio registro
  IF v_caller_role = 'construtora' THEN
    RETURN QUERY
    SELECT
      p.id,
      p.email,
      p.nome,
      p.papel,
      p.construtora_id,
      c.nome AS construtora_nome,
      p.created_at,
      p.updated_at,
      u.email_confirmed_at,
      u.last_sign_in_at,
      (u.email_confirmed_at IS NOT NULL) AS is_confirmed
    FROM public.profiles p
    LEFT JOIN auth.users u ON p.id = u.id
    LEFT JOIN public.construtoras c ON p.construtora_id = c.id
    WHERE p.id = v_uid;
    RETURN;
  END IF;

  -- Admin, gestor ou técnicos:
  RETURN QUERY
  SELECT
    p.id,
    p.email,
    p.nome,
    p.papel,
    p.construtora_id,
    c.nome AS construtora_nome,
    p.created_at,
    p.updated_at,
    CASE
      WHEN v_caller_role IN ('admin', 'gestor') THEN u.email_confirmed_at
      ELSE NULL
    END AS email_confirmed_at,
    CASE
      WHEN v_caller_role IN ('admin', 'gestor') THEN u.last_sign_in_at
      ELSE NULL
    END AS last_sign_in_at,
    CASE
      WHEN v_caller_role IN ('admin', 'gestor') THEN (u.email_confirmed_at IS NOT NULL)
      ELSE NULL
    END AS is_confirmed
  FROM public.profiles p
  LEFT JOIN auth.users u ON p.id = u.id
  LEFT JOIN public.construtoras c ON p.construtora_id = c.id
  ORDER BY p.created_at ASC;
END;
$$;
