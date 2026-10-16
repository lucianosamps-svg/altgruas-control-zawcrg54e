-- 20261016140000_listar_todos_usuarios_e_contas_sem_perfil.sql
-- Atualiza a RPC listar_usuarios_com_status() para partir de auth.users (LEFT JOIN profiles)
-- garantindo que contas criadas sem perfil em public.profiles também apareçam na lista do Admin/Gestor.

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

  -- Se o papel for construtora, só vê o próprio registro
  IF v_caller_role = 'construtora' THEN
    RETURN QUERY
    SELECT
      u.id,
      COALESCE(p.email, u.email::TEXT) AS email,
      COALESCE(NULLIF(p.nome, ''), NULLIF(u.raw_user_meta_data->>'nome', ''), split_part(COALESCE(u.email::TEXT, ''), '@', 1)) AS nome,
      p.papel,
      p.construtora_id,
      c.nome AS construtora_nome,
      u.created_at,
      p.updated_at,
      u.email_confirmed_at,
      u.last_sign_in_at,
      (u.email_confirmed_at IS NOT NULL) AS is_confirmed
    FROM auth.users u
    JOIN public.profiles p ON p.id = u.id
    LEFT JOIN public.construtoras c ON p.construtora_id = c.id
    WHERE u.id = v_uid;
    RETURN;
  END IF;

  -- Para admin, gestor, técnicos, operador, sinaleiro, sst:
  -- Parte de auth.users via LEFT JOIN profiles para que contas sem perfil
  -- apareçam com papel = NULL para administradores/gestores definirem.
  RETURN QUERY
  SELECT
    u.id,
    COALESCE(p.email, u.email::TEXT) AS email,
    COALESCE(NULLIF(p.nome, ''), NULLIF(u.raw_user_meta_data->>'nome', ''), split_part(COALESCE(u.email::TEXT, ''), '@', 1)) AS nome,
    p.papel,
    p.construtora_id,
    c.nome AS construtora_nome,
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
  LEFT JOIN public.construtoras c ON p.construtora_id = c.id
  ORDER BY u.created_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.listar_usuarios_com_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.listar_usuarios_com_status() TO anon;
