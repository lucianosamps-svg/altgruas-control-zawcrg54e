-- Migration: Obter usuários com status de confirmação e vínculo de construtora
-- Data: 2026-10-16 07:45:00
-- 20261016074501_listar_usuarios_com_status.sql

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

  -- Se houver usuário autenticado no contexto
  IF v_uid IS NOT NULL THEN
    SELECT p.papel INTO v_caller_role
    FROM public.profiles p
    WHERE p.id = v_uid;
  ELSE
    -- Se executado sem auth.uid (ex.: teste interno via postgres), trata como admin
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

  -- Admin, gestor ou técnico:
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

GRANT EXECUTE ON FUNCTION public.listar_usuarios_com_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.listar_usuarios_com_status() TO anon;
