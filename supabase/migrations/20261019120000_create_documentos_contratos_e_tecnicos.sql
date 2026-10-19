-- Migration: Modulo Documentos e Contratos
-- Version: 20261019120000_create_documentos_contratos_e_tecnicos.sql

-- 1. Documentos da empresa (AltGruas)
CREATE TABLE IF NOT EXISTS public.documentos_empresa (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL, -- 'CNPJ', 'Contrato Social', 'Alvará', 'Certidão Federal', 'Certidão Estadual', 'Certidão Municipal', 'Certidão FGTS', 'Certidão Trabalhista (CNDT)', 'ART', 'Apólice de Seguro', 'Licença Ambiental / Operacional', 'Certificação NR-18 / NR-35', 'Outros'
  descricao TEXT DEFAULT '',
  data_emissao DATE NOT NULL,
  data_vencimento DATE,
  arquivo_url TEXT NOT NULL,
  nome_arquivo TEXT NOT NULL DEFAULT '',
  tamanho TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ativo', -- 'ativo', 'alerta', 'vencido', 'arquivado'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_doc_empresa_categoria ON public.documentos_empresa(categoria);
CREATE INDEX IF NOT EXISTS idx_doc_empresa_vencimento ON public.documentos_empresa(data_vencimento);
CREATE INDEX IF NOT EXISTS idx_doc_empresa_status ON public.documentos_empresa(status);

-- 2. Perfis dos Técnicos da AltGruas
CREATE TABLE IF NOT EXISTS public.tecnicos_perfis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome_completo TEXT NOT NULL,
  funcao TEXT NOT NULL, -- 'sinaleiro', 'operador de grua', 'mecânico de manutenção', 'técnico de montagem', 'técnico de segurança', 'técnico de diagnóstico'
  experiencia_tempo TEXT NOT NULL DEFAULT '', -- ex: '8 anos de experiência'
  curriculo_resumido TEXT DEFAULT '',
  foto_url TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ativo', -- 'ativo', 'em_formacao', 'inativo'
  telefone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- Vinculo opcional com login do sistema
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tecnicos_status ON public.tecnicos_perfis(status);
CREATE INDEX IF NOT EXISTS idx_tecnicos_funcao ON public.tecnicos_perfis(funcao);
CREATE INDEX IF NOT EXISTS idx_tecnicos_user_id ON public.tecnicos_perfis(user_id);

-- 3. Certificados dos Técnicos
CREATE TABLE IF NOT EXISTS public.tecnico_certificados (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tecnico_id UUID NOT NULL REFERENCES public.tecnicos_perfis(id) ON DELETE CASCADE,
  curso TEXT NOT NULL, -- ex: 'NR-35 Trabalho em Altura', 'NR-11 Operação de Guindastes e Gruas', 'NR-18 Condições e Meio Ambiente na Construção'
  tipo_nr TEXT DEFAULT '', -- 'NR-11', 'NR-35', 'NR-18', 'NR-10', 'NR-12', 'Outro'
  carga_horaria TEXT DEFAULT '', -- ex: '40h', '16h'
  instituicao TEXT DEFAULT '',
  data_emissao DATE NOT NULL,
  data_validade DATE,
  arquivo_url TEXT NOT NULL,
  nome_arquivo TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certificados_tecnico ON public.tecnico_certificados(tecnico_id);
CREATE INDEX IF NOT EXISTS idx_certificados_validade ON public.tecnico_certificados(data_validade);

-- 4. Contratos por Construtora
CREATE TABLE IF NOT EXISTS public.contratos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  construtora_id UUID NOT NULL REFERENCES public.construtoras(id) ON DELETE CASCADE,
  numero_contrato TEXT NOT NULL DEFAULT '',
  titulo TEXT NOT NULL,
  escopo_servico TEXT DEFAULT '',
  data_inicio DATE NOT NULL,
  data_fim DATE,
  status TEXT NOT NULL DEFAULT 'ativo', -- 'ativo', 'encerrado', 'suspenso'
  arquivo_assinado_url TEXT NOT NULL,
  arquivo_assinado_nome TEXT NOT NULL DEFAULT '',
  aditivos JSONB NOT NULL DEFAULT '[]'::jsonb, -- lista de [{ id, titulo, data, arquivo_url, nome_arquivo }]
  observacoes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contratos_construtora ON public.contratos(construtora_id);
CREATE INDEX IF NOT EXISTS idx_contratos_status ON public.contratos(status);

-- 5. Vinculos Técnico-Obra/Contrato
CREATE TABLE IF NOT EXISTS public.vinculos_tecnicos_obras (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tecnico_id UUID NOT NULL REFERENCES public.tecnicos_perfis(id) ON DELETE CASCADE,
  obra_id UUID REFERENCES public.obras(id) ON DELETE CASCADE,
  contrato_id UUID REFERENCES public.contratos(id) ON DELETE CASCADE,
  construtora_id UUID REFERENCES public.construtoras(id) ON DELETE CASCADE,
  funcao_designada TEXT DEFAULT '',
  data_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
  data_fim DATE,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vto_tecnico ON public.vinculos_tecnicos_obras(tecnico_id);
CREATE INDEX IF NOT EXISTS idx_vto_obra ON public.vinculos_tecnicos_obras(obra_id);
CREATE INDEX IF NOT EXISTS idx_vto_construtora ON public.vinculos_tecnicos_obras(construtora_id);

-- 6. Auditoria de Acessos a Documentos (visualizações e downloads)
CREATE TABLE IF NOT EXISTS public.auditoria_acessos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  usuario_nome TEXT NOT NULL DEFAULT 'Usuário',
  usuario_email TEXT NOT NULL DEFAULT '',
  usuario_papel TEXT NOT NULL DEFAULT '',
  construtora_id UUID REFERENCES public.construtoras(id) ON DELETE SET NULL,
  construtora_nome TEXT NOT NULL DEFAULT '',
  tipo_documento TEXT NOT NULL, -- 'documento_empresa', 'contrato', 'aditivo', 'certificado_tecnico', 'perfil_tecnico'
  documento_id TEXT NOT NULL DEFAULT '',
  documento_nome TEXT NOT NULL,
  acao TEXT NOT NULL, -- 'visualizou', 'baixou'
  ip_address TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_auditoria_data ON public.auditoria_acessos(created_at);
CREATE INDEX IF NOT EXISTS idx_auditoria_construtora ON public.auditoria_acessos(construtora_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_usuario ON public.auditoria_acessos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_acao ON public.auditoria_acessos(acao);

-- RLS POLICIES

ALTER TABLE public.documentos_empresa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tecnicos_perfis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tecnico_certificados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contratos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vinculos_tecnicos_obras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditoria_acessos ENABLE ROW LEVEL SECURITY;

-- Helper policies idempotentes
-- Documentos da Empresa:
DROP POLICY IF EXISTS "doc_empresa_select" ON public.documentos_empresa;
CREATE POLICY "doc_empresa_select" ON public.documentos_empresa
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "doc_empresa_manage_admin" ON public.documentos_empresa;
CREATE POLICY "doc_empresa_manage_admin" ON public.documentos_empresa
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Perfis dos Técnicos:
DROP POLICY IF EXISTS "tecnicos_select" ON public.tecnicos_perfis;
CREATE POLICY "tecnicos_select" ON public.tecnicos_perfis
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "tecnicos_manage_admin" ON public.tecnicos_perfis;
CREATE POLICY "tecnicos_manage_admin" ON public.tecnicos_perfis
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Certificados:
DROP POLICY IF EXISTS "certificados_select" ON public.tecnico_certificados;
CREATE POLICY "certificados_select" ON public.tecnico_certificados
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "certificados_manage_admin" ON public.tecnico_certificados;
CREATE POLICY "certificados_manage_admin" ON public.tecnico_certificados
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Contratos:
DROP POLICY IF EXISTS "contratos_select" ON public.contratos;
CREATE POLICY "contratos_select" ON public.contratos
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "contratos_manage_admin" ON public.contratos;
CREATE POLICY "contratos_manage_admin" ON public.contratos
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Vínculos Técnico-Obra:
DROP POLICY IF EXISTS "vinculos_select" ON public.vinculos_tecnicos_obras;
CREATE POLICY "vinculos_select" ON public.vinculos_tecnicos_obras
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "vinculos_manage_admin" ON public.vinculos_tecnicos_obras;
CREATE POLICY "vinculos_manage_admin" ON public.vinculos_tecnicos_obras
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Auditoria:
DROP POLICY IF EXISTS "auditoria_select" ON public.auditoria_acessos;
CREATE POLICY "auditoria_select" ON public.auditoria_acessos
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "auditoria_insert" ON public.auditoria_acessos;
CREATE POLICY "auditoria_insert" ON public.auditoria_acessos
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auditoria_delete_admin" ON public.auditoria_acessos;
CREATE POLICY "auditoria_delete_admin" ON public.auditoria_acessos
  FOR DELETE TO authenticated USING (true);

-- SEED DATA DE DEMONSTRAÇÃO
DO $$
DECLARE
  c_ativa UUID;
  c_encerrada UUID;
  o_ativa UUID;
  tec_1 UUID;
  tec_2 UUID;
  doc_1 UUID;
  doc_2 UUID;
  doc_3 UUID;
  contrato_1 UUID;
  contrato_2 UUID;
  user_manutencao UUID;
BEGIN
  -- Construtora ativa existente
  SELECT id INTO c_ativa FROM public.construtoras WHERE status_comercial = 'ativo' LIMIT 1;
  IF c_ativa IS NULL THEN
    c_ativa := 'bec342db-5cc4-402a-bef5-50111c1132af'::uuid;
  END IF;

  -- Obra ativa
  SELECT id INTO o_ativa FROM public.obras WHERE construtora_id = c_ativa LIMIT 1;

  -- Se não existir construtora com contrato encerrado, cria uma construtora exemplo encerrada
  SELECT id INTO c_encerrada FROM public.construtoras WHERE nome LIKE '%ENCERRADO%' OR status_comercial = 'encerrado' LIMIT 1;
  IF c_encerrada IS NULL THEN
    c_encerrada := '22222222-2222-4222-a222-222222222222'::uuid;
    INSERT INTO public.construtoras (id, nome, cnpj, contato, email, telefone, status_comercial, cliente_base)
    VALUES (c_encerrada, 'CONSTRUTORA EXEMPLO HISTÓRICA LTDA', '12.345.678/0001-99', 'Carlos Diretor', 'carlos@historicaconstrutora.com.br', '(47) 3333-1122', 'encerrado', false)
    ON CONFLICT (id) DO UPDATE SET status_comercial = 'encerrado';
  END IF;

  -- User id do técnico de manutenção existente se houver
  SELECT id INTO user_manutencao FROM public.profiles WHERE papel = 'tecnico_manutencao' LIMIT 1;

  -- 1. Documentos da empresa AltGruas
  doc_1 := 'aaaa1111-1111-4aaa-aaaa-111111111111'::uuid;
  INSERT INTO public.documentos_empresa (id, nome, categoria, descricao, data_emissao, data_vencimento, arquivo_url, nome_arquivo, status)
  VALUES (
    doc_1,
    'Cartão CNPJ e Quadro de Sócios AltGruas',
    'CNPJ',
    'Comprovante de Inscrição e de Situação Cadastral da AltGruas Equipamentos',
    '2026-01-10'::date,
    '2027-01-10'::date,
    'https://img.usecurling.com/p/800/600?q=document+blueprint',
    'cartao_cnpj_altgruas_2026.pdf',
    'ativo'
  ) ON CONFLICT (id) DO NOTHING;

  doc_2 := 'aaaa2222-2222-4aaa-aaaa-222222222222'::uuid;
  INSERT INTO public.documentos_empresa (id, nome, categoria, descricao, data_emissao, data_vencimento, arquivo_url, nome_arquivo, status)
  VALUES (
    doc_2,
    'Certidão Negativa de Débitos Trabalhistas (CNDT)',
    'Certidão Trabalhista (CNDT)',
    'Certidão de Regularidade Trabalhista perante a Justiça do Trabalho',
    '2026-03-01'::date,
    (CURRENT_DATE + INTERVAL '25 days')::date, -- Vence em 25 dias (alerta moderado/atencao)
    'https://img.usecurling.com/p/800/600?q=certificate+official',
    'cndt_altgruas_vigente.pdf',
    'alerta'
  ) ON CONFLICT (id) DO NOTHING;

  doc_3 := 'aaaa3333-3333-4aaa-aaaa-333333333333'::uuid;
  INSERT INTO public.documentos_empresa (id, nome, categoria, descricao, data_emissao, data_vencimento, arquivo_url, nome_arquivo, status)
  VALUES (
    doc_3,
    'Apólice de Seguro de Responsabilidade Civil Operações',
    'Apólice de Seguro',
    'Cobertura de Risco de Engenharia, Içamento e Operação de Gruas',
    '2025-02-15'::date,
    '2026-02-15'::date, -- Vencido para teste visual
    'https://img.usecurling.com/p/800/600?q=insurance+contract',
    'apolice_seguro_rc_2025.pdf',
    'vencido'
  ) ON CONFLICT (id) DO NOTHING;

  -- 2. Técnicos da AltGruas
  tec_1 := 'bbbb1111-1111-4bbb-bbbb-111111111111'::uuid;
  INSERT INTO public.tecnicos_perfis (id, nome_completo, funcao, experiencia_tempo, curriculo_resumido, foto_url, status, telefone, email, user_id)
  VALUES (
    tec_1,
    'Marcos Vinicius de Souza',
    'mecânico de manutenção',
    '11 anos de experiência',
    'Especialista em manutenção preventiva e corretiva de gruas ascensionais e elevadores cremalheira de cremalheira dupla. Habilitação técnica SENAI.',
    'https://img.usecurling.com/ppl/medium?gender=male&seed=101',
    'ativo',
    '(47) 99881-2233',
    'marcos.souza@altgruas.com.br',
    user_manutencao
  ) ON CONFLICT (id) DO NOTHING;

  tec_2 := 'bbbb2222-2222-4bbb-bbbb-222222222222'::uuid;
  INSERT INTO public.tecnicos_perfis (id, nome_completo, funcao, experiencia_tempo, curriculo_resumido, foto_url, status, telefone, email)
  VALUES (
    tec_2,
    'Roberto Albuquerque Silva',
    'operador de grua',
    '7 anos de experiência',
    'Operador qualificado para gruas torre fixas e ascensionais com mais de 6.000 horas de cabine registradas. Certificado NR-11 e NR-35.',
    'https://img.usecurling.com/ppl/medium?gender=male&seed=102',
    'ativo',
    '(47) 99112-4455',
    'roberto.operador@altgruas.com.br'
  ) ON CONFLICT (id) DO NOTHING;

  -- 3. Certificados dos técnicos
  INSERT INTO public.tecnico_certificados (id, tecnico_id, curso, tipo_nr, carga_horaria, instituicao, data_emissao, data_validade, arquivo_url, nome_arquivo)
  VALUES (
    'cccc1111-1111-4ccc-cccc-111111111111'::uuid,
    tec_1,
    'NR-35 - Trabalho em Altura para Montagem Industrial',
    'NR-35',
    '16h',
    'Instituto NeRo de Segurança Operacional',
    '2025-08-10'::date,
    '2027-08-10'::date,
    'https://img.usecurling.com/p/800/600?q=certificate',
    'cert_nr35_marcos_souza.pdf'
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.tecnico_certificados (id, tecnico_id, curso, tipo_nr, carga_horaria, instituicao, data_emissao, data_validade, arquivo_url, nome_arquivo)
  VALUES (
    'cccc2222-2222-4ccc-cccc-222222222222'::uuid,
    tec_2,
    'NR-11 - Segurança na Operação de Gruas e Guindastes Torre',
    'NR-11',
    '40h',
    'Escola Técnica SENAI / NeRo',
    '2024-05-10'::date,
    (CURRENT_DATE + INTERVAL '12 days')::date, -- Vence em 12 dias
    'https://img.usecurling.com/p/800/600?q=safety+certificate',
    'cert_nr11_roberto_silva.pdf'
  ) ON CONFLICT (id) DO NOTHING;

  -- 4. Contratos
  contrato_1 := 'dddd1111-1111-4ddd-dddd-111111111111'::uuid;
  INSERT INTO public.contratos (id, construtora_id, numero_contrato, titulo, escopo_servico, data_inicio, data_fim, status, arquivo_assinado_url, arquivo_assinado_nome, aditivos)
  VALUES (
    contrato_1,
    c_ativa,
    'CT-2026/042-AG',
    'Contrato de Locação e Manutenção Preventiva de Grua Torre',
    'Locação de 01 Grua Torre Fixa modelo GT-4510 com manutenção preventiva mensal, supervisão técnica NeRo e suporte emergencial 24h.',
    '2026-01-05'::date,
    '2026-12-31'::date,
    'ativo',
    'https://img.usecurling.com/p/800/600?q=signed+contract+legal',
    'contrato_assinado_ct2026_042.pdf',
    '[{"id": "adit-1", "titulo": "1º Termo Aditivo - Elevação de Altura e Ancoragem Adicional", "data": "2026-03-10", "arquivo_url": "https://img.usecurling.com/p/800/600?q=contract+document", "nome_arquivo": "aditivo_01_elevacao_torre.pdf"}]'::jsonb
  ) ON CONFLICT (id) DO NOTHING;

  contrato_2 := 'dddd2222-2222-4ddd-dddd-222222222222'::uuid;
  INSERT INTO public.contratos (id, construtora_id, numero_contrato, titulo, escopo_servico, data_inicio, data_fim, status, arquivo_assinado_url, arquivo_assinado_nome, aditivos)
  VALUES (
    contrato_2,
    c_encerrada,
    'CT-2024/018-ENC',
    'Contrato Encerrado - Elevador de Cremalheira Obra Antiga',
    'Locação finalizada e desmobilização concluída.',
    '2024-02-01'::date,
    '2025-01-31'::date,
    'encerrado',
    'https://img.usecurling.com/p/800/600?q=archive+contract',
    'contrato_encerrado_2024_018.pdf',
    '[]'::jsonb
  ) ON CONFLICT (id) DO NOTHING;

  -- 5. Vinculo do técnico à obra/contrato
  IF o_ativa IS NOT NULL THEN
    INSERT INTO public.vinculos_tecnicos_obras (id, tecnico_id, obra_id, contrato_id, construtora_id, funcao_designada, data_inicio, ativo)
    VALUES (
      'eeee1111-1111-4eee-eeee-111111111111'::uuid,
      tec_1,
      o_ativa,
      contrato_1,
      c_ativa,
      'Responsável por Manutenções Preventivas e Corretivas',
      '2026-01-05'::date,
      true
    ) ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.vinculos_tecnicos_obras (id, tecnico_id, obra_id, contrato_id, construtora_id, funcao_designada, data_inicio, ativo)
    VALUES (
      'eeee2222-2222-4eee-eeee-222222222222'::uuid,
      tec_2,
      o_ativa,
      contrato_1,
      c_ativa,
      'Operador Principal Designado',
      '2026-01-05'::date,
      true
    ) ON CONFLICT (id) DO NOTHING;
  END IF;

  -- 6. Auditoria de acessos inicial
  INSERT INTO public.auditoria_acessos (
    id, usuario_nome, usuario_email, usuario_papel, construtora_id, construtora_nome,
    tipo_documento, documento_nome, acao, created_at
  ) VALUES
  (
    'ffff1111-1111-4fff-ffff-111111111111'::uuid,
    'Engenheiro da Construtora',
    'eng@torresani.com.br',
    'engenheiro',
    c_ativa,
    'TORRESANI LITORAL III EMPREENDIMENTOS LTDA',
    'contrato',
    'Contrato de Locação CT-2026/042-AG',
    'baixou',
    NOW() - INTERVAL '2 hours'
  ),
  (
    'ffff2222-2222-4fff-ffff-222222222222'::uuid,
    'Engenheiro da Construtora',
    'eng@torresani.com.br',
    'engenheiro',
    c_ativa,
    'TORRESANI LITORAL III EMPREENDIMENTOS LTDA',
    'documento_empresa',
    'Cartão CNPJ e Quadro de Sócios AltGruas',
    'visualizou',
    NOW() - INTERVAL '1 day'
  ) ON CONFLICT (id) DO NOTHING;

END $$;
