-- ============================================================================
-- MIGRATION: 20261031040000_perfil_gestor_altgruas_e_isolamento.sql
-- Objetivo: Criar perfil de Gestor no lado AltGruas com isolamento estrito
-- (visualiza apenas o que cadastrar: clientes/construtoras/locadoras/parceiros,
-- obras, equipamentos e usuários/técnicos criados por ele).
-- ============================================================================

-- 1. Adicionar coluna criado_por_id nas tabelas principais com default auth.uid()
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.construtoras ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.obras ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.equipamentos ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_clientes_criado_por ON public.clientes(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_construtoras_criado_por ON public.construtoras(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_obras_criado_por ON public.obras(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_equipamentos_criado_por ON public.equipamentos(criado_por_id);
CREATE INDEX IF NOT EXISTS idx_profiles_criado_por ON public.profiles(criado_por_id);

-- 2. Helper para checar se o usuário atual é gestor da AltGruas
CREATE OR REPLACE FUNCTION public.is_gestor_altgruas()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.papel = 'gestor'
      AND (p.vinculo_tipo = 'altgruas' OR p.vinculo_tipo IS NULL OR p.cliente_id IS NULL)
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_gestor_altgruas() TO authenticated, anon;

-- 3. Atualizar policies de LEITURA (SELECT) em public.clientes
DROP POLICY IF EXISTS clientes_select_authenticated ON public.clientes;
CREATE POLICY clientes_select_authenticated ON public.clientes
  FOR SELECT TO authenticated
  USING (
    -- Gestor AltGruas: vê estritamente o que ele cadastrou
    (
      public.is_gestor_altgruas()
      AND criado_por_id = auth.uid()
    )
    OR
    -- Admin vê tudo
    (
      public.current_user_role() = 'admin'
    )
    OR
    -- Demais membros da equipe AltGruas (técnicos etc., exceto gestor)
    (
      NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR
    -- Lado cliente: vê a sua própria empresa
    (
      id = public.current_user_construtora_id()
    )
  );

-- 4. Atualizar policies de LEITURA (SELECT) em public.construtoras (legada)
DROP POLICY IF EXISTS construtoras_select_authenticated ON public.construtoras;
DROP POLICY IF EXISTS construtoras_select ON public.construtoras;
CREATE POLICY construtoras_select_authenticated ON public.construtoras
  FOR SELECT TO authenticated
  USING (
    (
      public.is_gestor_altgruas()
      AND criado_por_id = auth.uid()
    )
    OR
    (
      public.current_user_role() = 'admin'
    )
    OR
    (
      NOT public.is_gestor_altgruas()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR
    (
      id = public.current_user_construtora_id()
    )
  );

-- 5. Atualizar policies de LEITURA (SELECT) em public.obras
DROP POLICY IF EXISTS obras_select_authenticated ON public.obras;
CREATE POLICY obras_select_authenticated ON public.obras
  FOR SELECT TO authenticated
  USING (
    -- Gestor AltGruas: vê estritamente obras que ele cadastrou OU vinculadas aos clientes que ele cadastrou
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR cliente_id IN (
          SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid()
        )
      )
    )
    OR
    -- Admin vê tudo
    (
      public.current_user_role() = 'admin'
    )
    OR
    -- Equipe AltGruas técnica
    (
      NOT public.is_gestor_altgruas()
      AND NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR
    -- Perfil lado cliente
    (
      public.is_user_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND (
        COALESCE(cliente_id, construtora_id) = public.current_user_construtora_id()
        OR construtora_id = public.current_user_construtora_id()
        OR cliente_id = public.current_user_construtora_id()
      )
    )
  );

-- 6. Atualizar policies de LEITURA (SELECT) em public.equipamentos
DROP POLICY IF EXISTS equipamentos_select_authenticated ON public.equipamentos;
CREATE POLICY equipamentos_select_authenticated ON public.equipamentos
  FOR SELECT TO authenticated
  USING (
    -- Gestor AltGruas: vê estritamente equipamentos que ele cadastrou OU de proprietários/clientes que ele cadastrou
    (
      public.is_gestor_altgruas()
      AND (
        criado_por_id = auth.uid()
        OR proprietario_cliente_id IN (
          SELECT c.id FROM public.clientes c WHERE c.criado_por_id = auth.uid()
        )
        OR obra_atual_id IN (
          SELECT o.id FROM public.obras o WHERE o.criado_por_id = auth.uid()
        )
      )
    )
    OR
    -- Admin vê tudo
    (
      public.current_user_role() = 'admin'
    )
    OR
    -- Equipe AltGruas técnica
    (
      NOT public.is_gestor_altgruas()
      AND NOT public.is_user_lado_cliente()
      AND (
        public.is_altgruas_team()
        OR public.current_user_role() IN ('tecnico', 'tecnico_manutencao', 'tecnico_diagnostico')
      )
    )
    OR
    -- Lado cliente
    (
      public.is_user_lado_cliente()
      AND public.current_user_construtora_id() IS NOT NULL
      AND (
        proprietario_cliente_id = public.current_user_construtora_id()
        OR obra_atual_id IN (
          SELECT o.id FROM public.obras o
          WHERE COALESCE(o.cliente_id, o.construtora_id) = public.current_user_construtora_id()
             OR o.construtora_id = public.current_user_construtora_id()
             OR o.cliente_id = public.current_user_construtora_id()
        )
      )
    )
    OR
    (
      public.current_user_construtora_id() IS NOT NULL
      AND proprietario_cliente_id = public.current_user_construtora_id()
    )
  );

-- 7. Atualizar policies de LEITURA (SELECT) em public.profiles
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    -- Gestor AltGruas: só enxerga a si mesmo e os usuários/técnicos que ele criou
    (
      public.is_gestor_altgruas()
      AND (
        id = auth.uid()
        OR criado_por_id = auth.uid()
      )
    )
    OR
    -- Demais papéis autorizados
    (
      NOT public.is_gestor_altgruas()
      AND (
        public.current_user_role() IN (
          'admin',
          'tecnico_manutencao',
          'tecnico_diagnostico',
          'tecnico',
          'operador',
          'sinaleiro',
          'sst'
        )
        OR id = auth.uid()
      )
    )
  );

-- 8. Blindagem RLS em profiles_insert_admin_or_bootstrap:
-- Gestor SÓ pode criar técnicos de manutenção e técnicos de diagnóstico (NUNCA admin ou gestor)
DROP POLICY IF EXISTS profiles_insert_admin_or_bootstrap ON public.profiles;
CREATE POLICY profiles_insert_admin_or_bootstrap ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    -- Bootstrap ou auto-cadastro inicial
    (NOT has_any_user())
    OR (id = auth.uid())
    -- Admin pode criar qualquer papel
    OR (public.current_user_role() = 'admin')
    -- Gestor SÓ pode cadastrar se o novo papel for técnico de manutenção ou técnico de diagnóstico
    OR (
      public.is_gestor_altgruas()
      AND papel IN ('tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
    )
  );

-- 9. Atualizar RPC listar_usuarios_com_status() para suportar o isolamento do Gestor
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
  v_is_gestor BOOLEAN;
BEGIN
  v_uid := auth.uid();

  IF v_uid IS NOT NULL THEN
    SELECT p.papel INTO v_caller_role
    FROM public.profiles p
    WHERE p.id = v_uid;

    v_is_gestor := public.is_gestor_altgruas();
  ELSE
    v_caller_role := 'admin';
    v_is_gestor := false;
  END IF;

  -- Se for perfil cliente restrito (construtora/representante legal de cliente), só vê seu próprio registro
  IF v_caller_role IN ('construtora') OR (v_caller_role = 'representante_legal' AND NOT v_is_gestor) THEN
    RETURN QUERY
    SELECT
      u.id,
      COALESCE(p.email, u.email::TEXT) AS email,
      COALESCE(NULLIF(p.nome, ''), NULLIF(u.raw_user_meta_data->>'nome', ''), split_part(COALESCE(u.email::TEXT, ''), '@', 1)) AS nome,
      p.papel,
      COALESCE(p.cliente_id, p.construtora_id) AS construtora_id,
      COALESCE(cli.nome_fantasia, cli.razao_social, c.nome) AS construtora_nome,
      u.created_at,
      p.updated_at,
      u.email_confirmed_at,
      u.last_sign_in_at,
      (u.email_confirmed_at IS NOT NULL) AS is_confirmed
    FROM auth.users u
    JOIN public.profiles p ON p.id = u.id
    LEFT JOIN public.clientes cli ON cli.id = COALESCE(p.cliente_id, p.construtora_id)
    LEFT JOIN public.construtoras c ON c.id = COALESCE(p.construtora_id, p.cliente_id)
    WHERE u.id = v_uid;
    RETURN;
  END IF;

  -- Se o chamador for Gestor AltGruas: VÊ APENAS os usuários que ele cadastrou (e ele mesmo)
  IF v_is_gestor THEN
    RETURN QUERY
    SELECT
      u.id,
      COALESCE(p.email, u.email::TEXT) AS email,
      COALESCE(NULLIF(p.nome, ''), NULLIF(u.raw_user_meta_data->>'nome', ''), split_part(COALESCE(u.email::TEXT, ''), '@', 1)) AS nome,
      p.papel,
      COALESCE(p.cliente_id, p.construtora_id) AS construtora_id,
      COALESCE(cli.nome_fantasia, cli.razao_social, c.nome) AS construtora_nome,
      u.created_at,
      p.updated_at,
      u.email_confirmed_at,
      u.last_sign_in_at,
      (u.email_confirmed_at IS NOT NULL) AS is_confirmed
    FROM auth.users u
    JOIN public.profiles p ON u.id = p.id
    LEFT JOIN public.clientes cli ON cli.id = COALESCE(p.cliente_id, p.construtora_id)
    LEFT JOIN public.construtoras c ON c.id = COALESCE(p.construtora_id, p.cliente_id)
    WHERE p.id = v_uid OR p.criado_por_id = v_uid
    ORDER BY u.created_at ASC;
    RETURN;
  END IF;

  -- Para admin e demais perfis globais:
  RETURN QUERY
  SELECT
    u.id,
    COALESCE(p.email, u.email::TEXT) AS email,
    COALESCE(NULLIF(p.nome, ''), NULLIF(u.raw_user_meta_data->>'nome', ''), split_part(COALESCE(u.email::TEXT, ''), '@', 1)) AS nome,
    p.papel,
    COALESCE(p.cliente_id, p.construtora_id) AS construtora_id,
    COALESCE(cli.nome_fantasia, cli.razao_social, c.nome) AS construtora_nome,
    u.created_at,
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
  FROM auth.users u
  LEFT JOIN public.profiles p ON u.id = p.id
  LEFT JOIN public.clientes cli ON cli.id = COALESCE(p.cliente_id, p.construtora_id)
  LEFT JOIN public.construtoras c ON c.id = COALESCE(p.construtora_id, p.cliente_id)
  ORDER BY u.created_at ASC;
END;
$$;
