-- Migration: 20261016150000_admin_delete_user_procedure.sql
-- Permite que apenas administradores excluam usuários com segurança,
-- garantindo a limpeza das tabelas dependentes (termos_aceites, profiles e auth.users)
-- e preservando integralmente o histórico de obras, equipamentos e eventos técnicos NeRo.

-- 1. Assegurar que as políticas de DELETE em profiles e termos_aceites permitam apenas admin
DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE TO authenticated
  USING (
    public.current_user_role() = 'admin'
  );

DROP POLICY IF EXISTS "termos_aceites_delete_admin" ON public.termos_aceites;
CREATE POLICY "termos_aceites_delete_admin" ON public.termos_aceites
  FOR DELETE TO authenticated
  USING (
    public.current_user_role() = 'admin'
  );

-- 2. Função RPC segura com SECURITY DEFINER para exclusão atômica de usuário
-- Executável APENAS por admin verificado
CREATE OR REPLACE FUNCTION public.admin_delete_user(target_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_caller_uid UUID;
  v_caller_role TEXT;
  v_target_email TEXT;
  v_target_nome TEXT;
  v_admin_count INT;
BEGIN
  v_caller_uid := auth.uid();

  -- Validar quem está chamando
  IF v_caller_uid IS NULL THEN
    RAISE EXCEPTION 'Não autorizado. Apenas administradores autenticados podem excluir usuários.';
  END IF;

  SELECT papel INTO v_caller_role
  FROM public.profiles
  WHERE id = v_caller_uid;

  IF v_caller_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Acesso negado: apenas Administradores Gerais têm autorização para excluir usuários.';
  END IF;

  -- Não permitir que o usuário exclua a si mesmo
  IF v_caller_uid = target_user_id THEN
    RAISE EXCEPTION 'Operação inválida: você não pode excluir a sua própria conta em uso.';
  END IF;

  -- Obter informações do usuário alvo
  SELECT email INTO v_target_email FROM auth.users WHERE id = target_user_id;
  SELECT nome INTO v_target_nome FROM public.profiles WHERE id = target_user_id;

  IF v_target_email IS NULL THEN
    -- Pode ser que já tenha sido removido de auth.users mas ainda exista em profiles
    SELECT email INTO v_target_email FROM public.profiles WHERE id = target_user_id;
  END IF;

  IF v_target_email IS NULL AND v_target_nome IS NULL THEN
    -- Usuário não encontrado nem em auth.users nem em profiles
    RETURN jsonb_build_object(
      'sucesso', true,
      'user_id', target_user_id,
      'mensagem', 'Usuário não localizado ou já removido previamente.'
    );
  END IF;

  -- Se o alvo for admin, checar se não é o último admin do sistema
  SELECT COUNT(*) INTO v_admin_count
  FROM public.profiles
  WHERE papel = 'admin' AND id != target_user_id;

  IF (SELECT papel FROM public.profiles WHERE id = target_user_id) = 'admin' AND v_admin_count = 0 THEN
    RAISE EXCEPTION 'Não é permitido excluir o único Administrador Geral do sistema.';
  END IF;

  -- 1. Excluir termos_aceites associados
  DELETE FROM public.termos_aceites WHERE user_id = target_user_id;

  -- 2. Excluir profiles
  DELETE FROM public.profiles WHERE id = target_user_id;

  -- 3. Excluir auth.users
  DELETE FROM auth.users WHERE id = target_user_id;

  RETURN jsonb_build_object(
    'sucesso', true,
    'user_id', target_user_id,
    'email', COALESCE(v_target_email, ''),
    'nome', COALESCE(v_target_nome, ''),
    'mensagem', 'Usuário removido com sucesso de todas as bases do sistema.'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_delete_user(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_delete_user(UUID) FROM anon;
