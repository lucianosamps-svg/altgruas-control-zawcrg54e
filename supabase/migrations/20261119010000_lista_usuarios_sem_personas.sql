-- ============================================================================
-- 20261119010000_lista_usuarios_sem_personas.sql
--
-- CORREÇÃO (19/11/2026, pedido do Samps): as contas de simulação de perfil
-- apareciam na lista de Usuários do app como se fossem pessoas reais.
--
-- Causa: `listar_usuarios_com_status()` não filtrava `is_persona`.
-- As personas PRECISAM existir (o seletor de perfil depende delas), então
-- apagá-las não é a solução — a solução é escondê-las.
--
-- Regra: `is_persona = true` nunca aparece em lista de usuários, para nenhum
-- perfil. Elas existem só para o seletor de perfil do administrador.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.listar_usuarios_com_status()
 RETURNS TABLE(
   id uuid,
   email text,
   nome text,
   papel text,
   construtora_id uuid,
   construtora_nome text,
   created_at timestamp with time zone,
   updated_at timestamp with time zone,
   email_confirmed_at timestamp with time zone,
   last_sign_in_at timestamp with time zone,
   is_confirmed boolean
 )
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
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

  -- Perfil cliente restrito: vê apenas o próprio registro.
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
    WHERE u.id = v_uid
      AND COALESCE(p.is_persona, false) = false;
    RETURN;
  END IF;

  -- Gestor AltGruas: apenas o que ele cadastrou (e ele mesmo).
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
    WHERE (p.id = v_uid OR p.criado_por_id = v_uid)
      AND COALESCE(p.is_persona, false) = false
    ORDER BY u.created_at ASC;
    RETURN;
  END IF;

  -- Admin e demais perfis globais: todos os usuários REAIS.
  -- As contas de simulação ficam fora: não são usuários do sistema.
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
  WHERE COALESCE(p.is_persona, false) = false
  ORDER BY u.created_at ASC;
END;
$function$;
