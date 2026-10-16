-- Migration: 20261016110000_add_extra_roles_and_interrupted_by.sql
-- Projeto NeRo - Governança: Papéis extras (operador, sinaleiro, sst) e campo "interrompido por"

-- 1. Expandir constraint CHECK de public.profiles.papel de forma aditiva e segura
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_papel_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_papel_check
  CHECK (papel IN (
    'tecnico',
    'tecnico_manutencao',
    'tecnico_diagnostico',
    'gestor',
    'admin',
    'construtora',
    'operador',
    'sinaleiro',
    'sst'
  ));

-- 2. Adicionar campos de interrupção de operação na tabela public.eventos (exigência NeRo)
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS operacao_interrompida BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS interrompido_por TEXT;
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS interrompido_por_papel TEXT;
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS interrompido_em TIMESTAMPTZ;

-- 3. Atualizar a trigger handle_new_user para aceitar todos os novos papéis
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
    IF initial_role NOT IN (
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'gestor',
      'admin',
      'construtora',
      'operador',
      'sinaleiro',
      'sst'
    ) THEN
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

-- 4. Atualizar a RPC listar_usuarios_com_status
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

  -- Admin, gestor, técnicos, operador, sinaleiro, sst:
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

-- 5. Atualizar RLS de PROFILES
-- Usuários internos (inclusive operador, sinaleiro e sst) podem ler perfis para atribuição/reconhecimento em canteiro
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
    OR id = auth.uid()
  );

-- 6. Atualizar RLS de EVENTOS:
-- Quem pode INSERIR eventos no banco:
-- admin, gestor, tecnico_manutencao, operador, sinaleiro, sst
-- NOTA DE ARQUITETURA NERO:
-- As restrições granulares de tipo de evento (ex: operador/sinaleiro só Checklist pré-operação e Ocorrência/avaria;
-- SST só Ocorrência/avaria e Desvio/plano de ação; Manutenção exclusiva de técnico_manutencao/gestor/admin)
-- são validadas de forma estrita na camada de aplicação (ModalRegistroEvento e fila offline), mantendo
-- a integridade de dados e flexibilidade de schemas.
-- Os novos papéis NÃO possuem permissão de inserção em equipamentos, obras, construtoras, documentos ou pop_nero.
DROP POLICY IF EXISTS "eventos_insert_authenticated" ON public.eventos;
CREATE POLICY "eventos_insert_authenticated" ON public.eventos
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
  );

DROP POLICY IF EXISTS "eventos_update_authenticated" ON public.eventos;
CREATE POLICY "eventos_update_authenticated" ON public.eventos
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
  )
  WITH CHECK (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
  );

DROP POLICY IF EXISTS "eventos_select_authenticated" ON public.eventos;
CREATE POLICY "eventos_select_authenticated" ON public.eventos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
    OR (
      public.current_user_role() = 'construtora'
      AND equipamento_id IN (
        SELECT eq.id FROM public.equipamentos eq
        JOIN public.obras ob ON eq.obra_atual_id = ob.id
        WHERE ob.construtora_id = public.current_user_construtora_id()
      )
    )
  );

-- 7. Atualizar RLS de FOTOS (acompanha eventos):
DROP POLICY IF EXISTS "fotos_insert_authenticated" ON public.fotos;
CREATE POLICY "fotos_insert_authenticated" ON public.fotos
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
  );

DROP POLICY IF EXISTS "fotos_update_authenticated" ON public.fotos;
CREATE POLICY "fotos_update_authenticated" ON public.fotos
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
  )
  WITH CHECK (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
  );

DROP POLICY IF EXISTS "fotos_select_authenticated" ON public.fotos;
CREATE POLICY "fotos_select_authenticated" ON public.fotos
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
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

-- 8. Atualizar RLS de POP_NERO:
-- Regra NeRo: SST audita a segurança do trabalho, portanto PODE visualizar a Matriz POP NeRo.
-- (admin, gestor, tecnico_diagnostico e sst)
-- Operador, sinaleiro e construtora NÃO acessam diretamente a Matriz POP.
DROP POLICY IF EXISTS "pop_nero_select_authenticated" ON public.pop_nero;
CREATE POLICY "pop_nero_select_authenticated" ON public.pop_nero
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_diagnostico', 'sst')
  );

-- 9. Leitura operacional da frota (obras, equipamentos, documentos, construtoras)
-- Operador, sinaleiro e SST precisam ler os equipamentos e obras para registrar suas inspeções/ocorrências.
DROP POLICY IF EXISTS "obras_select_authenticated" ON public.obras;
CREATE POLICY "obras_select_authenticated" ON public.obras
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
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
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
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
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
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
    public.current_user_role() IN (
      'admin',
      'gestor',
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'tecnico',
      'operador',
      'sinaleiro',
      'sst'
    )
    OR (
      public.current_user_role() = 'construtora'
      AND id = public.current_user_construtora_id()
    )
  );
