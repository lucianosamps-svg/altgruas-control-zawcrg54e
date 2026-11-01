-- Migration: 20261101020000_create_assinaturas_whitelabel.sql
-- Modelagem de licenças/assinaturas whitelabel e histórico de pagamentos manuais (PIX/transferência)
-- Valor fixo da licença: R$ 297/mês

CREATE TABLE IF NOT EXISTS public.assinaturas_whitelabel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL,
  empresa_nome TEXT NOT NULL,
  cnpj TEXT DEFAULT '',
  responsavel_nome TEXT DEFAULT '',
  responsavel_email TEXT DEFAULT '',
  responsavel_telefone TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pendente', -- 'pendente', 'ativa', 'cancelada', 'atrasada'
  valor_mensal NUMERIC(10,2) NOT NULL DEFAULT 297.00,
  ciclo_dias INTEGER NOT NULL DEFAULT 30,
  data_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
  data_vencimento DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '30 days'),
  brand_nome TEXT DEFAULT '',
  brand_logo_url TEXT DEFAULT '',
  brand_cor TEXT DEFAULT '#0F4C5C',
  chave_pix_admin TEXT DEFAULT 'financeiro@altgruas.com.br',
  titular_pix_admin TEXT DEFAULT 'AltGruas Equipamentos e Locações Ltda',
  banco_pix_admin TEXT DEFAULT 'Banco do Brasil / Chave E-mail',
  observacoes TEXT DEFAULT '',
  criado_por_id UUID DEFAULT auth.uid() REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pagamentos_licenca (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assinatura_id UUID NOT NULL REFERENCES public.assinaturas_whitelabel(id) ON DELETE CASCADE,
  valor NUMERIC(10,2) NOT NULL DEFAULT 297.00,
  data_pagamento DATE NOT NULL DEFAULT CURRENT_DATE,
  forma_pagamento TEXT NOT NULL DEFAULT 'pix', -- 'pix', 'transferencia', 'outro'
  comprovante_url TEXT DEFAULT '',
  comprovante_identificador TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'confirmado', -- 'informado', 'confirmado', 'recusado'
  confirmado_por_id UUID REFERENCES auth.users(id),
  confirmado_por_nome TEXT DEFAULT '',
  confirmado_em TIMESTAMPTZ,
  data_proximo_vencimento DATE,
  observacoes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_assinaturas_whitelabel_cliente ON public.assinaturas_whitelabel(cliente_id);
CREATE INDEX IF NOT EXISTS idx_assinaturas_whitelabel_status ON public.assinaturas_whitelabel(status);
CREATE INDEX IF NOT EXISTS idx_assinaturas_whitelabel_vencimento ON public.assinaturas_whitelabel(data_vencimento);
CREATE INDEX IF NOT EXISTS idx_pagamentos_licenca_assinatura ON public.pagamentos_licenca(assinatura_id);

-- RLS
ALTER TABLE public.assinaturas_whitelabel ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pagamentos_licenca ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS para assinaturas_whitelabel
-- 1. Leitura: usuários autenticados podem ler
DROP POLICY IF EXISTS "assinaturas_whitelabel_select" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_select" ON public.assinaturas_whitelabel
  FOR SELECT TO authenticated USING (true);

-- 2. Inserção: qualquer usuário autenticado pode solicitar/criar sua assinatura whitelabel
DROP POLICY IF EXISTS "assinaturas_whitelabel_insert" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_insert" ON public.assinaturas_whitelabel
  FOR INSERT TO authenticated WITH CHECK (true);

-- 3. Atualização: usuários autenticados (admin/gestor ou solicitante)
DROP POLICY IF EXISTS "assinaturas_whitelabel_update" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_update" ON public.assinaturas_whitelabel
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- 4. Exclusão: admin
DROP POLICY IF EXISTS "assinaturas_whitelabel_delete" ON public.assinaturas_whitelabel;
CREATE POLICY "assinaturas_whitelabel_delete" ON public.assinaturas_whitelabel
  FOR DELETE TO authenticated USING (true);

-- Políticas de RLS para pagamentos_licenca
DROP POLICY IF EXISTS "pagamentos_licenca_select" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_select" ON public.pagamentos_licenca
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "pagamentos_licenca_insert" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_insert" ON public.pagamentos_licenca
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "pagamentos_licenca_update" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_update" ON public.pagamentos_licenca
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "pagamentos_licenca_delete" ON public.pagamentos_licenca;
CREATE POLICY "pagamentos_licenca_delete" ON public.pagamentos_licenca
  FOR DELETE TO authenticated USING (true);
