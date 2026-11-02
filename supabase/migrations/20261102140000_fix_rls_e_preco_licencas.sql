-- ============================================================================
-- MIGRATION: 20261102140000_fix_rls_e_preco_licencas.sql
-- Corrige dois defeitos da migration 20261101020000_create_assinaturas_whitelabel.sql
--
-- (1) RLS: as quatro policies de cada tabela usavam USING (true) / WITH CHECK (true)
--     para TO authenticated. Na prática qualquer sessão autenticada (inclusive
--     operador de grua do lado cliente) lia e editava a receita da empresa,
--     o CNPJ e a chave PIX do admin.
-- (2) PREÇO: valor_mensal tinha DEFAULT 297.00 e o serviço forçava 297 em todos
--     os fallbacks. R$ 297 é o preço do kit da Glow Flow, não desta licença.
--     A tabela de licença confirmada em 26/10/2026 é:
--        Faixa Start      (1–5 eq)    base R$   590  + marca R$   490
--        Faixa Pro        (6–15 eq)   base R$ 1.290  + marca R$   890
--        Faixa Enterprise (16–40 eq)  base R$ 2.190  + marca R$ 1.290
--        Acima de 40 eq               sob consulta (valor negociado)
--        Setup único de implantação   R$ 2.900
--     Conferência da tabela contra o caso ServSolo (~20 eq):
--        1º ano sem marca = 2.900 + 2.190*12 = R$ 29.180  ✓
--        1º ano com marca = 2.900 + (2.190+1.290)*12 = R$ 44.660  ✓
--
-- Seguro para rodar duas vezes (IF NOT EXISTS / DROP POLICY IF EXISTS).
-- Em 02/11/2026 as duas tabelas estavam vazias: nenhuma linha a corrigir.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- PARTE 1 — PREÇO POR FAIXA
-- ---------------------------------------------------------------------------

-- 1.1 Colunas que faltavam para o preço ser calculável e auditável
ALTER TABLE public.assinaturas_whitelabel
  ADD COLUMN IF NOT EXISTS qtd_equipamentos    INTEGER,
  ADD COLUMN IF NOT EXISTS marca_propria       BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS faixa               TEXT,
  ADD COLUMN IF NOT EXISTS valor_setup         NUMERIC(10,2) NOT NULL DEFAULT 2900.00,
  ADD COLUMN IF NOT EXISTS desconto_percentual NUMERIC(5,2)  NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.assinaturas_whitelabel.qtd_equipamentos IS
  'Quantidade de equipamentos da frota licenciada. Define a faixa de preço.';
COMMENT ON COLUMN public.assinaturas_whitelabel.marca_propria IS
  'true = marca própria no portal (whitelabel). false = portal neutro (licença base).';
COMMENT ON COLUMN public.assinaturas_whitelabel.desconto_percentual IS
  'Desconto comercial negociado. O valor de tabela continua rastreável em valor_mensal_base.';

-- 1.2 Valor de tabela (sem desconto), para o valor cobrado nunca perder a origem
ALTER TABLE public.assinaturas_whitelabel
  ADD COLUMN IF NOT EXISTS valor_mensal_base NUMERIC(10,2);

-- 1.3 Funções de faixa e de valor (espelham a tabela decidida em 26/10)
CREATE OR REPLACE FUNCTION public.fn_licenca_faixa(p_qtd integer)
RETURNS text
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_qtd IS NULL OR p_qtd < 1 THEN NULL
    WHEN p_qtd <= 5  THEN 'start'
    WHEN p_qtd <= 15 THEN 'pro'
    WHEN p_qtd <= 40 THEN 'enterprise'
    ELSE 'sob_consulta'
  END;
$$;

CREATE OR REPLACE FUNCTION public.fn_licenca_valor_base(p_qtd integer)
RETURNS numeric
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE public.fn_licenca_faixa(p_qtd)
    WHEN 'start'      THEN 590::numeric
    WHEN 'pro'        THEN 1290::numeric
    WHEN 'enterprise' THEN 2190::numeric
    ELSE NULL
  END;
$$;

CREATE OR REPLACE FUNCTION public.fn_licenca_valor_marca(p_qtd integer)
RETURNS numeric
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE public.fn_licenca_faixa(p_qtd)
    WHEN 'start'      THEN 490::numeric
    WHEN 'pro'        THEN 890::numeric
    WHEN 'enterprise' THEN 1290::numeric
    ELSE NULL
  END;
$$;

-- Valor de tabela da licença: base da faixa + marca própria (se contratada)
CREATE OR REPLACE FUNCTION public.fn_licenca_valor_tabela(p_qtd integer, p_marca boolean)
RETURNS numeric
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE
    WHEN public.fn_licenca_valor_base(p_qtd) IS NULL THEN NULL
    ELSE public.fn_licenca_valor_base(p_qtd)
         + CASE WHEN COALESCE(p_marca, true) THEN public.fn_licenca_valor_marca(p_qtd) ELSE 0 END
  END;
$$;

-- Valor efetivamente cobrado: tabela menos desconto negociado
CREATE OR REPLACE FUNCTION public.fn_licenca_valor_total(
  p_qtd integer, p_marca boolean, p_desconto numeric DEFAULT 0
)
RETURNS numeric
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE
    WHEN public.fn_licenca_valor_tabela(p_qtd, p_marca) IS NULL THEN NULL
    ELSE round(
      public.fn_licenca_valor_tabela(p_qtd, p_marca)
      * (1 - COALESCE(p_desconto, 0) / 100.0), 2)
  END;
$$;

-- 1.4 Trigger: mantém faixa, valor de tabela e valor cobrado sempre coerentes
CREATE OR REPLACE FUNCTION public.trg_licenca_calcular_valor()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_tabela numeric;
BEGIN
  -- Quantidade de equipamentos é o que define o preço. Sem ela não há faixa,
  -- e um valor "no chute" é exatamente o defeito que esta migration corrige.
  IF NEW.qtd_equipamentos IS NULL OR NEW.qtd_equipamentos < 1 THEN
    RAISE EXCEPTION
      'Informe qtd_equipamentos: a faixa de preço da licença depende da frota licenciada.'
      USING ERRCODE = 'check_violation';
  END IF;

  NEW.faixa := public.fn_licenca_faixa(NEW.qtd_equipamentos);
  v_tabela := public.fn_licenca_valor_tabela(NEW.qtd_equipamentos, NEW.marca_propria);

  IF v_tabela IS NOT NULL THEN
    -- Faixa conhecida: preço vem da tabela, desconto comercial é o único ajuste
    NEW.valor_mensal_base := v_tabela;
    NEW.valor_mensal := round(v_tabela * (1 - COALESCE(NEW.desconto_percentual, 0) / 100.0), 2);
  ELSE
    -- Frota acima de 40 equipamentos: preço é negociado, exige valor informado
    IF NEW.valor_mensal IS NULL OR NEW.valor_mensal <= 0 THEN
      RAISE EXCEPTION
        'Frota acima de 40 equipamentos: informe valor_mensal negociado (licença sob consulta).'
        USING ERRCODE = 'check_violation';
    END IF;
    NEW.valor_mensal_base := COALESCE(NEW.valor_mensal_base, NEW.valor_mensal);
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_licenca_calcular_valor ON public.assinaturas_whitelabel;
CREATE TRIGGER trg_licenca_calcular_valor
  BEFORE INSERT OR UPDATE ON public.assinaturas_whitelabel
  FOR EACH ROW EXECUTE FUNCTION public.trg_licenca_calcular_valor();

-- 1.5 Tirar o DEFAULT 297: valor sem faixa tem de falhar, não cobrar errado
ALTER TABLE public.assinaturas_whitelabel ALTER COLUMN valor_mensal DROP DEFAULT;

-- 1.6 Sanidade
ALTER TABLE public.assinaturas_whitelabel
  DROP CONSTRAINT IF EXISTS assinaturas_whitelabel_valor_positivo;
ALTER TABLE public.assinaturas_whitelabel
  ADD CONSTRAINT assinaturas_whitelabel_valor_positivo CHECK (valor_mensal > 0);

ALTER TABLE public.assinaturas_whitelabel
  DROP CONSTRAINT IF EXISTS assinaturas_whitelabel_desconto_faixa;
ALTER TABLE public.assinaturas_whitelabel
  ADD CONSTRAINT assinaturas_whitelabel_desconto_faixa
  CHECK (desconto_percentual >= 0 AND desconto_percentual <= 100);

-- 1.7 Uma licença vigente por cliente (evita cobrança dupla do mesmo CNPJ)
CREATE UNIQUE INDEX IF NOT EXISTS uq_licenca_vigente_por_cliente
  ON public.assinaturas_whitelabel (cliente_id)
  WHERE status IN ('pendente', 'ativa') AND cliente_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- PARTE 2 — RLS
-- ---------------------------------------------------------------------------

-- 2.1 Quem pode mexer em cobrança: admin ou gestor AltGruas (não técnico, não cliente)
CREATE OR REPLACE FUNCTION public.is_altgruas_billing()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.current_user_role() = 'admin' OR public.is_gestor_altgruas();
$$;

GRANT EXECUTE ON FUNCTION public.is_altgruas_billing() TO authenticated, anon;

-- 2.2 A licença pertence ao cliente do usuário logado?
CREATE OR REPLACE FUNCTION public.licenca_do_usuario(p_assinatura_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.assinaturas_whitelabel a
    WHERE a.id = p_assinatura_id
      AND a.cliente_id IS NOT NULL
      AND a.cliente_id = public.current_user_construtora_id()
  );
$$;

GRANT EXECUTE ON FUNCTION public.licenca_do_usuario(uuid) TO authenticated;

-- 2.3 ASSINATURAS
ALTER TABLE public.assinaturas_whitelabel ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "assinaturas_whitelabel_select" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_select" ON public.assinaturas_whitelabel
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_billing()
    OR (cliente_id IS NOT NULL AND cliente_id = public.current_user_construtora_id())
  );

DROP POLICY IF EXISTS "assinaturas_whitelabel_insert" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_insert" ON public.assinaturas_whitelabel
  FOR INSERT TO authenticated
  WITH CHECK (
    -- Equipe de cobrança: cria com qualquer status e desconto
    public.is_altgruas_billing()
    OR (
      -- O próprio cliente contrata: nasce pendente, sem desconto, vinculado a ele
      cliente_id IS NOT NULL
      AND cliente_id = public.current_user_construtora_id()
      AND criado_por_id = auth.uid()
      AND status = 'pendente'
      AND COALESCE(desconto_percentual, 0) = 0
    )
  );

-- Cliente NÃO altera a própria licença (preço, status, marca) — só a equipe de cobrança
DROP POLICY IF EXISTS "assinaturas_whitelabel_update" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_update" ON public.assinaturas_whitelabel
  FOR UPDATE TO authenticated
  USING (public.is_altgruas_billing())
  WITH CHECK (public.is_altgruas_billing());

DROP POLICY IF EXISTS "assinaturas_whitelabel_delete" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_delete" ON public.assinaturas_whitelabel
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- 2.4 PAGAMENTOS
ALTER TABLE public.pagamentos_licenca ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pagamentos_licenca_select" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_select" ON public.pagamentos_licenca
  FOR SELECT TO authenticated
  USING (
    public.is_altgruas_billing()
    OR public.licenca_do_usuario(assinatura_id)
  );

-- Cliente só INFORMA comprovante. Quem confirma é a equipe de cobrança.
DROP POLICY IF EXISTS "pagamentos_licenca_insert" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_insert" ON public.pagamentos_licenca
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_altgruas_billing()
    OR (
      public.licenca_do_usuario(assinatura_id)
      AND status = 'informado'
      AND confirmado_por_id IS NULL
      AND confirmado_em IS NULL
      AND valor > 0
    )
  );

DROP POLICY IF EXISTS "pagamentos_licenca_update" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_update" ON public.pagamentos_licenca
  FOR UPDATE TO authenticated
  USING (public.is_altgruas_billing())
  WITH CHECK (public.is_altgruas_billing());

DROP POLICY IF EXISTS "pagamentos_licenca_delete" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_delete" ON public.pagamentos_licenca
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- PARTE 3 — CONFERÊNCIA
-- ---------------------------------------------------------------------------
-- Rode depois de aplicar para provar que fechou:
--
--   -- nenhuma policy pode ter qual = 'true' nas duas tabelas
--   select tablename, policyname, cmd, qual, with_check
--   from pg_policies
--   where schemaname='public'
--     and tablename in ('assinaturas_whitelabel','pagamentos_licenca')
--   order by tablename, cmd;
--
--   -- preço de tabela por faixa (deve bater com a tabela de 26/10)
--   select q, public.fn_licenca_faixa(q) as faixa,
--          public.fn_licenca_valor_base(q)  as base,
--          public.fn_licenca_valor_marca(q) as marca,
--          public.fn_licenca_valor_tabela(q, true) as com_marca,
--          public.fn_licenca_valor_tabela(q, false) as sem_marca
--   from (values (3),(5),(6),(15),(16),(40),(41)) t(q);
