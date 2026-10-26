-- ============================================================================
-- MIGRATION: 20261026130000_cenario_teste_locadora.sql
-- Cenário completo de teste:
-- 1. Locadora na tabela unificada clientes: "Locadora Teste AltGruas" (tipo 'locadora')
-- 2. Equipamento com proprietário = Locadora: Elevador Cremalheira Soima SGT 3200 (TESTE-0001)
-- 3. Usuário de teste: locadora@teste.altgruas.com.br no auth.users e public.profiles
-- 4. Locação de exemplo ativa vinculando o equipamento à TREZE na obra DI PADUA
-- 5. Atualização da RLS de locacoes para permitir que a locadora proprietária também veja suas locações
-- ============================================================================

-- 1. Atualizar RLS de public.locacoes para incluir equipamentos cujo proprietário seja a empresa do usuário
DROP POLICY IF EXISTS "locacoes_select_escopo" ON public.locacoes;
CREATE POLICY "locacoes_select_escopo" ON public.locacoes
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (
          p.vinculo_tipo = 'altgruas'
          OR (
            COALESCE(p.vinculo_tipo, 'cliente') IN ('cliente', 'construtora')
            AND (
              COALESCE(p.cliente_id, p.construtora_id) = locacoes.cliente_locatario_id
              OR locacoes.equipamento_id IN (
                SELECT eq.id FROM public.equipamentos eq
                WHERE eq.proprietario_cliente_id = COALESCE(p.cliente_id, p.construtora_id)
              )
            )
          )
        )
    )
  );

DO $$
DECLARE
  v_locadora_id UUID;
  v_treze_id UUID;
  v_di_padua_obra_id UUID;
  v_equipamento_id UUID;
  v_user_id UUID;
BEGIN
  -- 1. Empresa Locadora na tabela clientes
  SELECT id INTO v_locadora_id
  FROM public.clientes
  WHERE UPPER(razao_social) = 'LOCADORA TESTE ALTGRUAS' OR UPPER(nome_fantasia) = 'LOCADORA TESTE ALTGRUAS'
  LIMIT 1;

  IF v_locadora_id IS NULL THEN
    INSERT INTO public.clientes (
      id,
      razao_social,
      nome_fantasia,
      cnpj,
      tipo,
      representante_legal,
      email,
      telefone,
      endereco,
      cliente_base,
      cliente_nero,
      status_comercial,
      portal_brand_nome,
      portal_brand_cor
    ) VALUES (
      gen_random_uuid(),
      'Locadora Teste AltGruas',
      'Locadora Teste AltGruas',
      '00.123.456/0001-99',
      'locadora',
      'Representante Teste Locadora',
      'locadora@teste.altgruas.com.br',
      '(47) 99999-0001',
      'Av. das Nações, 1000 - Balneário Camboriú/SC',
      true,
      false,
      'ativo',
      'Locadora Teste AltGruas',
      '#F48024'
    )
    RETURNING id INTO v_locadora_id;
  ELSE
    UPDATE public.clientes
    SET tipo = 'locadora',
        portal_brand_nome = COALESCE(NULLIF(portal_brand_nome, ''), 'Locadora Teste AltGruas'),
        updated_at = NOW()
    WHERE id = v_locadora_id;
  END IF;

  -- Obter TREZE e DI PADUA
  SELECT id INTO v_treze_id
  FROM public.clientes
  WHERE UPPER(nome_fantasia) LIKE '%TREZE%' OR UPPER(razao_social) LIKE '%TREZE%'
  LIMIT 1;

  SELECT id INTO v_di_padua_obra_id
  FROM public.obras
  WHERE UPPER(nome) = 'DI PADUA' OR id = 'a167df1d-f59d-4b8e-b4f0-75c21af2b49f'::uuid
  LIMIT 1;

  -- 2. Equipamento de teste com proprietário = a locadora criada
  SELECT id INTO v_equipamento_id
  FROM public.equipamentos
  WHERE numero_serie = 'TESTE-0001'
  LIMIT 1;

  IF v_equipamento_id IS NULL THEN
    INSERT INTO public.equipamentos (
      id,
      numero_serie,
      fabricante,
      modelo,
      tipo,
      capacidade_carga,
      altura_maxima,
      capacidade_kg,
      altura_maxima_m,
      ano_fabricacao,
      status,
      obra_atual_id,
      proprietario_tipo,
      proprietario_cliente_id,
      proprietario_nome,
      responsavel_tecnico,
      horas_uso,
      localizacao_tipo,
      localizacao_detalhe
    ) VALUES (
      gen_random_uuid(),
      'TESTE-0001',
      'Soima',
      'SGT 3200',
      'elevador_cremalheira',
      '2.000 kg',
      '60 m',
      2000,
      60,
      2024,
      'em_obra',
      v_di_padua_obra_id,
      'locadora',
      v_locadora_id,
      'Locadora Teste AltGruas',
      'Eng. Luciano Sampaio',
      120,
      'obra',
      'Alocado na obra DI PADUA via Locação'
    )
    RETURNING id INTO v_equipamento_id;
  ELSE
    UPDATE public.equipamentos
    SET proprietario_tipo = 'locadora',
        proprietario_cliente_id = v_locadora_id,
        proprietario_nome = 'Locadora Teste AltGruas',
        obra_atual_id = v_di_padua_obra_id,
        status = 'em_obra',
        updated_at = NOW()
    WHERE id = v_equipamento_id;
  END IF;

  -- 3. Usuário de teste vinculado à locadora
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'locadora@teste.altgruas.com.br'
  LIMIT 1;

  IF v_user_id IS NULL THEN
    v_user_id := gen_random_uuid();
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      role,
      aud,
      confirmation_token,
      recovery_token,
      email_change_token_new,
      email_change,
      email_change_token_current,
      phone,
      phone_change,
      phone_change_token,
      reauthentication_token
    ) VALUES (
      v_user_id,
      '00000000-0000-0000-0000-000000000000',
      'locadora@teste.altgruas.com.br',
      crypt('Teste1234!', gen_salt('bf')),
      NOW(),
      NOW(),
      NOW(),
      '{"provider": "email", "providers": ["email"]}',
      jsonb_build_object(
        'nome', 'Gestor Locadora Teste',
        'papel', 'representante_legal',
        'construtora_id', v_locadora_id::text,
        'cliente_id', v_locadora_id::text
      ),
      false,
      'authenticated',
      'authenticated',
      '',
      '',
      '',
      '',
      '',
      NULL,
      '',
      '',
      ''
    );
  ELSE
    -- Atualiza senha para garantir que o login funcione imediatamente com Teste1234!
    UPDATE auth.users
    SET encrypted_password = crypt('Teste1234!', gen_salt('bf')),
        email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
        updated_at = NOW()
    WHERE id = v_user_id;
  END IF;

  -- Profiles: vincular ambos cliente_id e construtora_id (evitando bug 0.0.97)
  INSERT INTO public.profiles (
    id,
    email,
    nome,
    papel,
    cliente_id,
    construtora_id,
    vinculo_tipo,
    cargo_funcao
  ) VALUES (
    v_user_id,
    'locadora@teste.altgruas.com.br',
    'Gestor Locadora Teste',
    'representante_legal',
    v_locadora_id,
    v_locadora_id,
    'cliente',
    'Representante Legal (Locadora)'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    nome = EXCLUDED.nome,
    papel = EXCLUDED.papel,
    cliente_id = v_locadora_id,
    construtora_id = v_locadora_id,
    vinculo_tipo = 'cliente',
    cargo_funcao = 'Representante Legal (Locadora)',
    updated_at = NOW();

  -- 4. Locação de exemplo ativa
  IF NOT EXISTS (
    SELECT 1 FROM public.locacoes
    WHERE equipamento_id = v_equipamento_id AND status = 'ativa'
  ) THEN
    INSERT INTO public.locacoes (
      id,
      equipamento_id,
      cliente_locatario_id,
      obra_id,
      data_inicio,
      data_fim_prevista,
      status,
      responsavel_tecnico,
      observacoes
    ) VALUES (
      gen_random_uuid(),
      v_equipamento_id,
      v_treze_id,
      v_di_padua_obra_id,
      (CURRENT_DATE - INTERVAL '15 days')::date,
      (CURRENT_DATE + INTERVAL '180 days')::date,
      'ativa',
      'Eng. Luciano Sampaio (CREA-SC)',
      'Contrato padrão de locação com manutenção periódica inclusa. Equipamento da Locadora Teste AltGruas alocado à obra DI PADUA (TREZE).'
    );
  END IF;

END $$;
