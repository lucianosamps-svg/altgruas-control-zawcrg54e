-- ============================================================================
-- MIGRATION: 20261023140000_unificar_clientes_construtoras.sql
-- Unificação definitiva: construtoras e clientes unificados na tabela public.clientes
-- 1. Desativa a restrição FK legada em obras.construtora_id (tornando-a opcional ou apontando para clientes)
-- 2. Garante que as 2 construtoras do cadastro legado (Torresani e TREZE) existam em clientes
-- 3. Reponta obras e perfis para os registros correspondentes em clientes (cliente_id)
-- 4. Atualiza RPC listar_usuarios_com_status para consultar public.clientes
-- ============================================================================

-- 1. Tratar restrições de chave estrangeira legadas para a tabela construtoras
-- Remove restrição de foreign key de obras -> construtoras, para permitir que obras apontem para clientes
DO $$
BEGIN
  ALTER TABLE public.obras DROP CONSTRAINT IF EXISTS obras_construtora_id_fkey;
  ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_construtora_id_fkey;
  ALTER TABLE public.contratos DROP CONSTRAINT IF EXISTS contratos_construtora_id_fkey;
  ALTER TABLE public.solicitacoes_servico DROP CONSTRAINT IF EXISTS solicitacoes_servico_construtora_id_fkey;
  ALTER TABLE public.vinculos_tecnicos_obras DROP CONSTRAINT IF EXISTS vinculos_tecnicos_obras_construtora_id_fkey;
  ALTER TABLE public.pacotes_fechamento DROP CONSTRAINT IF EXISTS pacotes_fechamento_construtora_id_fkey;
  ALTER TABLE public.envios_documentos DROP CONSTRAINT IF EXISTS envios_documentos_construtora_id_fkey;
  ALTER TABLE public.auditoria_acessos DROP CONSTRAINT IF EXISTS auditoria_acessos_construtora_id_fkey;
END $$;

DO $$
DECLARE
  v_treze_di_padua_id UUID;
  v_treze_bergamo_id  UUID;
  v_cibea_id          UUID;
  v_perego_id         UUID;
  v_heidemann_id      UUID;
  v_dacampos_id       UUID;
  v_dimas_id          UUID;
  v_torresani_id      UUID;
BEGIN
  -- 1. Identificar ou assegurar IDs de clientes
  -- Torresani
  SELECT id INTO v_torresani_id
  FROM public.clientes
  WHERE cnpj = '17.259.127/0001-22' OR UPPER(razao_social) LIKE '%TORRESANI%'
  LIMIT 1;

  -- Se não existir em clientes, importa da tabela antiga construtoras
  IF v_torresani_id IS NULL THEN
    INSERT INTO public.clientes (
      id, razao_social, nome_fantasia, cnpj, tipo, representante_legal, email, telefone, endereco,
      cliente_base, cliente_nero, status_comercial
    )
    SELECT
      c.id,
      c.nome,
      c.nome,
      c.cnpj,
      'construtora',
      COALESCE(c.contato, 'Engenharia Torresani'),
      c.email,
      c.telefone,
      c.endereco,
      COALESCE(c.cliente_base, true),
      COALESCE(c.cliente_nero, false),
      COALESCE(c.status_comercial, 'ativo')
    FROM public.construtoras c
    WHERE c.id = 'bec342db-5cc4-402a-bef5-50111c1132af'::uuid
    ON CONFLICT (id) DO UPDATE SET
      razao_social = EXCLUDED.razao_social
    RETURNING id INTO v_torresani_id;
  END IF;

  -- Treze DI PADUA e BERGAMO
  SELECT id INTO v_treze_di_padua_id
  FROM public.clientes
  WHERE UPPER(nome_fantasia) LIKE '%DI PADUA%' OR id = '0783a3ac-23db-4038-800c-4345ec4ae758'::uuid
  LIMIT 1;

  SELECT id INTO v_treze_bergamo_id
  FROM public.clientes
  WHERE UPPER(nome_fantasia) LIKE '%BERGAMO%' OR id = 'd57defb2-4055-4b17-b678-4011ce3a65df'::uuid
  LIMIT 1;

  SELECT id INTO v_cibea_id
  FROM public.clientes
  WHERE UPPER(nome_fantasia) LIKE '%CIBEA%' OR UPPER(razao_social) LIKE '%CIBEA%' OR UPPER(razao_social) LIKE '%LA BELLE VERTE%'
  LIMIT 1;

  SELECT id INTO v_perego_id
  FROM public.clientes
  WHERE UPPER(nome_fantasia) LIKE '%PEREGO%' OR UPPER(razao_social) LIKE '%PEREGO%'
  LIMIT 1;

  SELECT id INTO v_heidemann_id
  FROM public.clientes
  WHERE UPPER(nome_fantasia) LIKE '%HEIDEMANN%' OR UPPER(razao_social) LIKE '%HEIDEMANN%'
  LIMIT 1;

  SELECT id INTO v_dacampos_id
  FROM public.clientes
  WHERE UPPER(nome_fantasia) LIKE '%DA CAMPOS%' OR UPPER(razao_social) LIKE '%DA CAMPOS%'
  LIMIT 1;

  SELECT id INTO v_dimas_id
  FROM public.clientes
  WHERE UPPER(nome_fantasia) LIKE '%DIMAS%' OR UPPER(razao_social) LIKE '%DIMAS%'
  LIMIT 1;

  -- 2. Repontar as obras para os registros reais de public.clientes
  -- MARINE - BARRA VELHA -> Torresani
  IF v_torresani_id IS NOT NULL THEN
    UPDATE public.obras
    SET cliente_id = v_torresani_id,
        construtora_id = v_torresani_id,
        cliente = 'TORRESANI LITORAL III EMPREENDIMENTOS LTDA',
        updated_at = NOW()
    WHERE UPPER(nome) LIKE '%MARINE%' OR id = '98ed09f6-b2e4-4a22-a694-51851cb96872'::uuid;
  END IF;

  -- DI PADUA -> Treze DI PADUA
  IF v_treze_di_padua_id IS NOT NULL THEN
    UPDATE public.obras
    SET cliente_id = v_treze_di_padua_id,
        construtora_id = v_treze_di_padua_id,
        cliente = 'TREZE - DI PADUA',
        updated_at = NOW()
    WHERE UPPER(nome) = 'DI PADUA' OR id = 'a167df1d-f59d-4b8e-b4f0-75c21af2b49f'::uuid;
  END IF;

  -- BERGAMO -> Treze BERGAMO
  IF v_treze_bergamo_id IS NOT NULL THEN
    UPDATE public.obras
    SET cliente_id = v_treze_bergamo_id,
        construtora_id = v_treze_bergamo_id,
        cliente = 'TREZE - BERGAMO',
        updated_at = NOW()
    WHERE UPPER(nome) = 'BERGAMO' OR id = '4ae9ba13-8d6a-49d6-9ef9-223ff83e751f'::uuid;
  END IF;

  -- DIMAS -> Dimas
  IF v_dimas_id IS NOT NULL THEN
    UPDATE public.obras
    SET cliente_id = v_dimas_id,
        construtora_id = v_dimas_id,
        cliente = 'Dimas Construtora LTDA',
        updated_at = NOW()
    WHERE UPPER(nome) = 'DIMAS' OR id = '6ea20211-62e3-45f3-990f-d05e0ae7f192'::uuid;
  END IF;

  -- LA BELLE VERTE -> CIBEA
  IF v_cibea_id IS NOT NULL THEN
    UPDATE public.obras
    SET cliente_id = v_cibea_id,
        construtora_id = v_cibea_id,
        cliente = 'CIBEA',
        updated_at = NOW()
    WHERE UPPER(nome) LIKE '%LA BELLE VERTE%' OR id = 'c42fc076-7600-4089-8a1a-09cd836fb4ea'::uuid;
  END IF;

  -- BRIANZA MARIA -> PEREGO
  IF v_perego_id IS NOT NULL THEN
    UPDATE public.obras
    SET cliente_id = v_perego_id,
        construtora_id = v_perego_id,
        cliente = 'CONSTRUTORA PEREGO LTDA',
        updated_at = NOW()
    WHERE UPPER(nome) LIKE '%BRIANZA%' OR id = '86b99671-7bba-4e15-ba40-6f146d43b033'::uuid;
  END IF;

  -- HEIDEMANN -> Heidemann
  IF v_heidemann_id IS NOT NULL THEN
    UPDATE public.obras
    SET cliente_id = v_heidemann_id,
        construtora_id = v_heidemann_id,
        cliente = 'Heidemann Construtora e Incorporadora Ltda',
        updated_at = NOW()
    WHERE UPPER(nome) = 'HEIDEMANN' OR id = 'b4e71a60-708a-416e-95c1-17b001500cff'::uuid;
  END IF;

  -- AREAIS DO LESTE -> DA CAMPOS
  IF v_dacampos_id IS NOT NULL THEN
    UPDATE public.obras
    SET cliente_id = v_dacampos_id,
        construtora_id = v_dacampos_id,
        cliente = 'DA CAMPOS ADMINISTRADORA LTDA',
        updated_at = NOW()
    WHERE UPPER(nome) LIKE '%AREAIS%' OR id = '5a1e6162-fd74-4b87-9b6b-a60b2b887657'::uuid;
  END IF;

  -- Qualquer outra obra com construtora_id mas sem cliente_id:
  UPDATE public.obras
  SET cliente_id = construtora_id
  WHERE cliente_id IS NULL AND construtora_id IS NOT NULL;

  -- Repontar profiles caso apontem para construtoras
  UPDATE public.profiles
  SET cliente_id = construtora_id
  WHERE cliente_id IS NULL AND construtora_id IS NOT NULL;

END $$;

-- 3. Atualizar a RPC listar_usuarios_com_status para consultar public.clientes preferencialmente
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
  IF v_caller_role IN ('construtora', 'representante_legal') THEN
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

  -- Para admin, gestor, técnicos, operador, sinaleiro, sst:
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

GRANT EXECUTE ON FUNCTION public.listar_usuarios_com_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.listar_usuarios_com_status() TO anon;
