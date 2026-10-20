-- Migration: Modulo Central de Documentos, Versionamento, Pacotes de Fechamento e Envios
-- Version: 20261020001000_central_documentos_versionamento_e_pacotes.sql

-- 1. Enriquecimento de documentos_empresa para controle de versão e sem validade
ALTER TABLE public.documentos_empresa
  ADD COLUMN IF NOT EXISTS versao INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS documento_pai_id UUID REFERENCES public.documentos_empresa(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sem_validade BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS versao_atual BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS substituido_por_id UUID REFERENCES public.documentos_empresa(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_doc_empresa_pai ON public.documentos_empresa(documento_pai_id);
CREATE INDEX IF NOT EXISTS idx_doc_empresa_versao_atual ON public.documentos_empresa(versao_atual);

-- 2. Enriquecimento de tecnico_certificados para campos normativos e bloqueio de escalação
ALTER TABLE public.tecnico_certificados
  ADD COLUMN IF NOT EXISTS obrigatorio_escalacao BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS observacao TEXT DEFAULT '';

-- 3. Enriquecimento de vinculos_tecnicos_obras para status de validação de escalação
ALTER TABLE public.vinculos_tecnicos_obras
  ADD COLUMN IF NOT EXISTS bloqueado_motivo TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS status_escalacao TEXT NOT NULL DEFAULT 'aprovado'; -- 'aprovado', 'bloqueado_vencido', 'alerta'

-- 4. Tabela de Pacotes de Fechamento de Contrato
-- Conjunto montado para envio ao cliente: docs da empresa + certificados de técnicos escalados para a obra
CREATE TABLE IF NOT EXISTS public.pacotes_fechamento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  codigo TEXT NOT NULL DEFAULT '',
  construtora_id UUID NOT NULL REFERENCES public.construtoras(id) ON DELETE CASCADE,
  contrato_id UUID REFERENCES public.contratos(id) ON DELETE SET NULL,
  obra_id UUID REFERENCES public.obras(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'rascunho', -- 'rascunho', 'pronto', 'enviado', 'arquivado'
  descricao TEXT DEFAULT '',
  documentos_empresa_ids JSONB NOT NULL DEFAULT '[]'::jsonb, -- lista de UUIDs de documentos_empresa
  tecnicos_ids JSONB NOT NULL DEFAULT '[]'::jsonb, -- lista de UUIDs de tecnicos_perfis
  certificados_ids JSONB NOT NULL DEFAULT '[]'::jsonb, -- lista de UUIDs de tecnico_certificados incluídos
  itens_manifesto JSONB NOT NULL DEFAULT '[]'::jsonb, -- snapshot com nome, categoria, versão, validade e url de cada item
  versao_pacote INTEGER NOT NULL DEFAULT 1,
  arquivo_consolidado_url TEXT DEFAULT '', -- PDF único ou pacote zip gerado
  arquivo_consolidado_nome TEXT DEFAULT '',
  criado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  criado_por_nome TEXT NOT NULL DEFAULT 'Administrador AltGruas',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pacotes_construtora ON public.pacotes_fechamento(construtora_id);
CREATE INDEX IF NOT EXISTS idx_pacotes_contrato ON public.pacotes_fechamento(contrato_id);
CREATE INDEX IF NOT EXISTS idx_pacotes_obra ON public.pacotes_fechamento(obra_id);
CREATE INDEX IF NOT EXISTS idx_pacotes_status ON public.pacotes_fechamento(status);

-- 5. Tabela de Envios / Transmissões de Pacotes ao Cliente
CREATE TABLE IF NOT EXISTS public.envios_documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pacote_id UUID REFERENCES public.pacotes_fechamento(id) ON DELETE SET NULL,
  construtora_id UUID NOT NULL REFERENCES public.construtoras(id) ON DELETE CASCADE,
  contrato_id UUID REFERENCES public.contratos(id) ON DELETE SET NULL,
  obra_id UUID REFERENCES public.obras(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL,
  canal_envio TEXT NOT NULL DEFAULT 'portal', -- 'portal', 'email_notificado', 'whatsapp_link', 'presencial'
  destinatario_nome TEXT NOT NULL DEFAULT '',
  destinatario_email TEXT NOT NULL DEFAULT '',
  versao_enviada INTEGER NOT NULL DEFAULT 1,
  resumo_itens JSONB NOT NULL DEFAULT '[]'::jsonb,
  enviado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  enviado_por_nome TEXT NOT NULL DEFAULT 'Administrador AltGruas',
  status_envio TEXT NOT NULL DEFAULT 'disponivel_portal', -- 'disponivel_portal', 'baixado_cliente', 'pendente'
  observacoes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_envios_construtora ON public.envios_documentos(construtora_id);
CREATE INDEX IF NOT EXISTS idx_envios_pacote ON public.envios_documentos(pacote_id);
CREATE INDEX IF NOT EXISTS idx_envios_created_at ON public.envios_documentos(created_at);

-- RLS POLICIES
ALTER TABLE public.pacotes_fechamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.envios_documentos ENABLE ROW LEVEL SECURITY;

-- Pacotes de Fechamento:
DROP POLICY IF EXISTS "pacotes_select" ON public.pacotes_fechamento;
CREATE POLICY "pacotes_select" ON public.pacotes_fechamento
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "pacotes_manage_admin" ON public.pacotes_fechamento;
CREATE POLICY "pacotes_manage_admin" ON public.pacotes_fechamento
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Envios de Documentos:
DROP POLICY IF EXISTS "envios_select" ON public.envios_documentos;
CREATE POLICY "envios_select" ON public.envios_documentos
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "envios_manage_admin" ON public.envios_documentos;
CREATE POLICY "envios_manage_admin" ON public.envios_documentos
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
