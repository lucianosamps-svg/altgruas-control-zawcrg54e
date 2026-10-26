-- ============================================================================
-- MIGRATION: 20261026100000_create_locacoes_e_whitelabel.sql
-- Módulo Locadora (Control Frota): entidade LOCACAO + white-label no portal
-- Spec: docs/spec-modulo-locadora.md
-- Regras: 1 locação ATIVA por equipamento (unique parcial); RLS com escopo
-- por locatária; white-label = colunas portal_brand_* em clientes.
-- ============================================================================

-- 1. TABELA LOCACOES
CREATE TABLE IF NOT EXISTS public.locacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipamento_id UUID NOT NULL REFERENCES public.equipamentos(id) ON DELETE CASCADE,
  cliente_locatario_id UUID NOT NULL REFERENCES public.clientes(id) ON DELETE RESTRICT,
  obra_id UUID REFERENCES public.obras(id) ON DELETE SET NULL,
  data_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
  data_fim_prevista DATE,
  data_fim_real DATE,
  status TEXT NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa', 'encerrada', 'cancelada')),
  responsavel_tecnico TEXT DEFAULT '',
  observacoes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT locacoes_datas_check CHECK (
    (data_fim_prevista IS NULL OR data_fim_prevista >= data_inicio)
    AND (data_fim_real IS NULL OR data_fim_real >= data_inicio)
  )
);

-- Regra central: no máximo 1 locação ATIVA por equipamento
CREATE UNIQUE INDEX IF NOT EXISTS uq_locacao_ativa_por_equipamento
  ON public.locacoes(equipamento_id) WHERE status = 'ativa';

CREATE INDEX IF NOT EXISTS idx_locacoes_equipamento ON public.locacoes(equipamento_id);
CREATE INDEX IF NOT EXISTS idx_locacoes_cliente ON public.locacoes(cliente_locatario_id);
CREATE INDEX IF NOT EXISTS idx_locacoes_obra ON public.locacoes(obra_id);
CREATE INDEX IF NOT EXISTS idx_locacoes_status ON public.locacoes(status);

DROP TRIGGER IF EXISTS set_locacoes_updated_at ON public.locacoes;
CREATE TRIGGER set_locacoes_updated_at
  BEFORE UPDATE ON public.locacoes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 2. RLS — escopo: AltGruas vê tudo; cliente (locatária) vê só as locações dele
ALTER TABLE public.locacoes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "locacoes_select_escopo" ON public.locacoes;
CREATE POLICY "locacoes_select_escopo" ON public.locacoes
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (
          p.vinculo_tipo = 'altgruas'
          OR (p.vinculo_tipo = 'cliente' AND p.cliente_id = locacoes.cliente_locatario_id)
        )
    )
  );

DROP POLICY IF EXISTS "locacoes_manage_altgruas" ON public.locacoes;
CREATE POLICY "locacoes_manage_altgruas" ON public.locacoes
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.vinculo_tipo = 'altgruas'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.vinculo_tipo = 'altgruas'
    )
  );

-- 3. WHITE-LABEL no portal (colunas em clientes; vazio = portal neutro)
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS portal_brand_nome TEXT DEFAULT '';
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS portal_brand_logo_url TEXT DEFAULT '';
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS portal_brand_cor TEXT DEFAULT '';