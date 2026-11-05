-- ============================================================================
-- MIGRATION: 20261105040000_integracao_asaas.sql
-- Integração de cobrança com o Asaas (boleto + PIX).
--
-- DESENHO (05/11/2026):
--   Não usamos "Assinatura" do Asaas. O AltGruas Control já sabe a data de
--   vencimento de cada ciclo (data_vencimento + ciclo_dias), então ele mesmo
--   emite a cobrança do mês e o Asaas só processa o pagamento. Isso mantém o
--   controle do ciclo dentro do app — inclusive do prazo mínimo de 12 meses —
--   e evita dois relógios brigando (o do Asaas e o do app).
--
--   Fluxo:
--     1. app cria cliente no Asaas (1x por licença) -> asaas_customer_id
--     2. app cria a cobrança do ciclo (BOLETO ou PIX) -> asaas_cobrancas
--     3. cliente paga no boleto/PIX
--     4. Asaas chama o webhook -> dá baixa no ciclo e registra o pagamento
--
-- Seguro para rodar duas vezes.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- PARTE 1 — Vínculo do cliente com o Asaas
-- ---------------------------------------------------------------------------

ALTER TABLE public.assinaturas_whitelabel
  ADD COLUMN IF NOT EXISTS asaas_customer_id TEXT;

COMMENT ON COLUMN public.assinaturas_whitelabel.asaas_customer_id IS
  'ID do cliente (cus_...) no Asaas. Criado sob demanda na primeira cobrança.';

CREATE UNIQUE INDEX IF NOT EXISTS uq_assinatura_asaas_customer
  ON public.assinaturas_whitelabel (asaas_customer_id)
  WHERE asaas_customer_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- PARTE 2 — Cobranças emitidas
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.asaas_cobrancas (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assinatura_id    UUID NOT NULL REFERENCES public.assinaturas_whitelabel(id) ON DELETE CASCADE,
  asaas_payment_id TEXT NOT NULL UNIQUE,
  billing_type     TEXT NOT NULL,                 -- 'BOLETO' | 'PIX'
  valor            NUMERIC(10,2) NOT NULL,
  due_date         DATE NOT NULL,
  status           TEXT NOT NULL DEFAULT 'PENDING',
  -- 'PENDING' | 'RECEIVED' | 'CONFIRMED' | 'OVERDUE' | 'REFUNDED' | 'DELETED'
  invoice_url      TEXT DEFAULT '',
  bank_slip_url    TEXT DEFAULT '',
  pix_payload      TEXT DEFAULT '',
  pix_qr_code      TEXT DEFAULT '',
  ciclo_referencia DATE,                          -- data_vencimento que esta cobrança quita
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_asaas_cobrancas_assinatura
  ON public.asaas_cobrancas (assinatura_id);
CREATE INDEX IF NOT EXISTS idx_asaas_cobrancas_status
  ON public.asaas_cobrancas (status);

COMMENT ON COLUMN public.asaas_cobrancas.ciclo_referencia IS
  'Qual vencimento de ciclo esta cobrança quita. Evita quitar o mesmo mês duas vezes.';

-- Uma cobrança aberta por ciclo e por licença
CREATE UNIQUE INDEX IF NOT EXISTS uq_asaas_cobranca_aberta_por_ciclo
  ON public.asaas_cobrancas (assinatura_id, ciclo_referencia)
  WHERE status IN ('PENDING', 'OVERDUE');

-- ---------------------------------------------------------------------------
-- PARTE 3 — Eventos recebidos (idempotência)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.asaas_eventos (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  asaas_event_id TEXT NOT NULL UNIQUE,   -- campo "id" do payload
  event_type     TEXT NOT NULL,
  asaas_payment_id TEXT,
  payload        JSONB NOT NULL,
  processado     BOOLEAN NOT NULL DEFAULT false,
  resultado      TEXT DEFAULT '',
  recebido_em    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_asaas_eventos_payment
  ON public.asaas_eventos (asaas_payment_id);

COMMENT ON TABLE public.asaas_eventos IS
  'Todo evento recebido do Asaas, com o id do evento como chave única. O Asaas reenvia eventos: sem esta tabela o ciclo seria quitado duas vezes.';

-- ---------------------------------------------------------------------------
-- PARTE 4 — Baixa de pagamento vinda do gateway
-- ---------------------------------------------------------------------------

-- Registra o pagamento recebido e avança o ciclo. Idempotente: se a cobrança
-- já estiver RECEIVED, não faz nada.
CREATE OR REPLACE FUNCTION public.baixar_pagamento_asaas(
  p_asaas_payment_id text,
  p_valor            numeric,
  p_pago_em          date,
  p_billing_type     text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_cob   public.asaas_cobrancas;
  v_ass   public.assinaturas_whitelabel;
  v_dias  integer;
  v_novo  date;
BEGIN
  SELECT * INTO v_cob
    FROM public.asaas_cobrancas
   WHERE asaas_payment_id = p_asaas_payment_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'motivo', 'cobranca_nao_encontrada');
  END IF;

  -- Já processada: não quita de novo
  IF v_cob.status IN ('RECEIVED', 'CONFIRMED') THEN
    RETURN jsonb_build_object(
      'ok', true, 'ja_processado', true, 'assinatura_id', v_cob.assinatura_id
    );
  END IF;

  SELECT * INTO v_ass FROM public.assinaturas_whitelabel WHERE id = v_cob.assinatura_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'motivo', 'assinatura_nao_encontrada');
  END IF;

  v_dias := COALESCE(v_ass.ciclo_dias, 30);

  -- Próximo vencimento: a partir do ciclo que esta cobrança quita
  v_novo := (COALESCE(v_cob.ciclo_referencia, v_ass.data_vencimento)
             + (v_dias || ' days')::interval)::date;

  UPDATE public.asaas_cobrancas
     SET status = 'RECEIVED', updated_at = now()
   WHERE id = v_cob.id;

  UPDATE public.assinaturas_whitelabel
     SET status = 'ativa',
         data_vencimento = v_novo,
         updated_at = now()
   WHERE id = v_ass.id;

  INSERT INTO public.pagamentos_licenca (
    assinatura_id, valor, data_pagamento, forma_pagamento, status,
    confirmado_por_nome, confirmado_em, data_proximo_vencimento, observacoes
  ) VALUES (
    v_ass.id,
    COALESCE(p_valor, v_cob.valor),
    COALESCE(p_pago_em, CURRENT_DATE),
    CASE WHEN upper(COALESCE(p_billing_type, 'PIX')) = 'BOLETO' THEN 'outro' ELSE 'pix' END,
    'confirmado',
    'Asaas (automático)',
    now(),
    v_novo,
    'Baixa automática via webhook Asaas — cobrança ' || p_asaas_payment_id
  );

  RETURN jsonb_build_object(
    'ok', true,
    'ja_processado', false,
    'assinatura_id', v_ass.id,
    'proximo_vencimento', v_novo
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.baixar_pagamento_asaas(text, numeric, date, text)
  TO authenticated, anon, service_role;

-- ---------------------------------------------------------------------------
-- PARTE 5 — RLS
-- ---------------------------------------------------------------------------

ALTER TABLE public.asaas_cobrancas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asaas_eventos   ENABLE ROW LEVEL SECURITY;

-- Cobrança: a equipe de cobrança vê tudo; o cliente vê a da própria licença
DROP POLICY IF EXISTS "asaas_cobrancas_select" ON public.asaas_cobrancas;
CREATE POLICY "asaas_cobrancas_select" ON public.asaas_cobrancas
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_billing()
    OR EXISTS (
      SELECT 1 FROM public.assinaturas_whitelabel a
       WHERE a.id = asaas_cobrancas.assinatura_id
         AND a.cliente_id IS NOT NULL
         AND a.cliente_id = public.current_user_construtora_id()
    )
  );

-- Escrita só pela equipe de cobrança (o webhook usa service_role)
DROP POLICY IF EXISTS "asaas_cobrancas_insert" ON public.asaas_cobrancas;
CREATE POLICY "asaas_cobrancas_insert" ON public.asaas_cobrancas
  FOR INSERT TO authenticated WITH CHECK (public.is_altgruas_billing());

DROP POLICY IF EXISTS "asaas_cobrancas_update" ON public.asaas_cobrancas;
CREATE POLICY "asaas_cobrancas_update" ON public.asaas_cobrancas
  FOR UPDATE TO authenticated
  USING (public.is_altgruas_billing())
  WITH CHECK (public.is_altgruas_billing());

-- Eventos: só a equipe de cobrança lê; ninguém escreve pelo app (service_role)
DROP POLICY IF EXISTS "asaas_eventos_select" ON public.asaas_eventos;
CREATE POLICY "asaas_eventos_select" ON public.asaas_eventos
  FOR SELECT TO authenticated USING (public.is_altgruas_billing());

REVOKE ALL ON public.asaas_eventos FROM anon, authenticated;
GRANT SELECT ON public.asaas_eventos TO authenticated;

-- ---------------------------------------------------------------------------
-- PARTE 6 — Conferência
-- ---------------------------------------------------------------------------
--   select column_name from information_schema.columns
--    where table_schema='public' and table_name in
--          ('asaas_cobrancas','asaas_eventos','assinaturas_whitelabel')
--    order by table_name, ordinal_position;
