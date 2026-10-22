-- Migration para corrigir vínculo dos dois equipamentos com a obra DI PADUA da TREZE INCORPORADORA
-- Problema relatado pelo usuário (Carlos Alberto):
-- Ao cadastrar os equipamentos no app, foram atribuídos à obra "Marine Barra Velha" em vez da obra "DI PADUA" da construtora "TREZE INCORPORADORA".

DO $$
DECLARE
  v_treze_id uuid;
  v_di_padua_id uuid;
BEGIN
  -- 1. Localiza a construtora TREZE INCORPORADORA (ou cria se não existir)
  SELECT id INTO v_treze_id
  FROM public.construtoras
  WHERE upper(nome) LIKE '%TREZE%'
  LIMIT 1;

  IF v_treze_id IS NULL THEN
    v_treze_id := gen_random_uuid();
    INSERT INTO public.construtoras (id, nome, cliente_base, cliente_nero, status_comercial, decisao_encerramento)
    VALUES (v_treze_id, 'TREZE INCORPORADORA', true, false, 'ativo', 'demonstracao');
  END IF;

  -- 2. Localiza a obra DI PADUA (ou cria se não existir)
  SELECT id INTO v_di_padua_id
  FROM public.obras
  WHERE upper(nome) LIKE '%PADUA%' OR upper(nome) LIKE '%PÁDUA%'
  LIMIT 1;

  IF v_di_padua_id IS NULL THEN
    v_di_padua_id := gen_random_uuid();
    INSERT INTO public.obras (
      id,
      nome,
      cliente,
      construtora_id,
      endereco,
      contato,
      responsavel_tecnico,
      responsavel,
      status
    ) VALUES (
      v_di_padua_id,
      'DI PADUA',
      'TREZE INCORPORADORA',
      v_treze_id,
      'Rua Simeão Eseramldino de Menezes, 1108 Tubarão - SC, Brasil',
      '(11) 90000-0000',
      'Carlos Alberto da Cruz',
      'Carlos Alberto da Cruz',
      'em_andamento'
    );
  ELSE
    -- Garante que a obra DI PADUA está vinculada à TREZE INCORPORADORA
    UPDATE public.obras
    SET construtora_id = v_treze_id,
        cliente = 'TREZE INCORPORADORA',
        updated_at = NOW()
    WHERE id = v_di_padua_id;
  END IF;

  -- 3. Atualiza os dois equipamentos cadastrados pelo Carlos para vinculá-los à obra DI PADUA
  -- Equipamentos: Grubras GBAS 3030 (Série OF 0229) e Soima SGT 3610 (Série VERIFICAR)
  UPDATE public.equipamentos
  SET obra_atual_id = v_di_padua_id,
      updated_at = NOW()
  WHERE upper(numero_serie) = 'OF 0229'
     OR (upper(modelo) LIKE '%GBAS 3030%' OR upper(modelo) LIKE '%SGT 3610%')
     OR id IN ('d8b8d869-5c46-4f61-a60a-0715c57d9fe5'::uuid, '8cf4b806-e016-421d-a060-b216a4f49a6c'::uuid);

END $$;
