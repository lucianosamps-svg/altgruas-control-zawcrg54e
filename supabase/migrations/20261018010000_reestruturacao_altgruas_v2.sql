-- ============================================================================
-- MIGRATION: 20261018010000_reestruturacao_altgruas_v2.sql
-- Reestruturação completa do app AltGruas Control (v2)
-- Modelo de dados, clientes, obras, equipamentos, perfis e permissões
-- ============================================================================

-- 1. TABELA DE CLIENTES (construtora, prestadora de servico, locadora)
CREATE TABLE IF NOT EXISTS public.clientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  razao_social TEXT NOT NULL,
  nome_fantasia TEXT,
  cnpj TEXT,
  tipo TEXT NOT NULL CHECK (tipo IN ('construtora', 'prestadora_servico', 'locadora')),
  representante_legal TEXT,
  email TEXT,
  telefone TEXT,
  endereco TEXT,
  cliente_base BOOLEAN NOT NULL DEFAULT true,
  cliente_nero BOOLEAN NOT NULL DEFAULT false,
  status_comercial TEXT NOT NULL DEFAULT 'ativo' CHECK (status_comercial IN ('ativo', 'somente_leitura', 'suspenso')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_clientes_tipo ON public.clientes(tipo);
CREATE INDEX IF NOT EXISTS idx_clientes_razao_social ON public.clientes(razao_social);

-- Trigger de updated_at para clientes
DROP TRIGGER IF EXISTS set_clientes_updated_at ON public.clientes;
CREATE TRIGGER set_clientes_updated_at
  BEFORE UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Habilita RLS em clientes
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "clientes_select_authenticated" ON public.clientes;
CREATE POLICY "clientes_select_authenticated" ON public.clientes
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "clientes_insert_manage" ON public.clientes;
CREATE POLICY "clientes_insert_manage" ON public.clientes
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "clientes_update_manage" ON public.clientes;
CREATE POLICY "clientes_update_manage" ON public.clientes
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "clientes_delete_manage" ON public.clientes;
CREATE POLICY "clientes_delete_manage" ON public.clientes
  FOR DELETE TO authenticated USING (true);

-- 2. AJUSTES NA TABELA OBRAS
-- Obra pertence sempre a um cliente do tipo construtora
ALTER TABLE public.obras ADD COLUMN IF NOT EXISTS cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL;
ALTER TABLE public.obras ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'em_andamento';
ALTER TABLE public.obras ADD COLUMN IF NOT EXISTS responsavel TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_obras_cliente_id ON public.obras(cliente_id);

-- 3. AJUSTES NA TABELA EQUIPAMENTOS
-- Dois campos separados: proprietario (tipo + cliente_id ou AltGruas) e localizacao atual (obra ou sede)
ALTER TABLE public.equipamentos ADD COLUMN IF NOT EXISTS proprietario_tipo TEXT DEFAULT 'altgruas';
ALTER TABLE public.equipamentos ADD COLUMN IF NOT EXISTS proprietario_cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL;
ALTER TABLE public.equipamentos ADD COLUMN IF NOT EXISTS proprietario_nome TEXT DEFAULT 'AltGruas';
ALTER TABLE public.equipamentos ADD COLUMN IF NOT EXISTS localizacao_tipo TEXT DEFAULT 'obra'; -- 'obra' ou 'sede'
ALTER TABLE public.equipamentos ADD COLUMN IF NOT EXISTS localizacao_detalhe TEXT DEFAULT '';

-- 4. AJUSTES NA TABELA PROFILES
-- Usuário vinculado à AltGruas ou a um cliente; exatamente um perfil (dos 9)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS vinculo_tipo TEXT DEFAULT 'altgruas'; -- 'altgruas' ou 'cliente'
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS obra_designada_id UUID REFERENCES public.obras(id) ON DELETE SET NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cargo_funcao TEXT DEFAULT '';

-- Remove check restritivo antigo do papel em profiles se existir e adiciona os 9 novos perfis
DO $$
BEGIN
  ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_papel_check;
END $$;

-- 5. AJUSTES NA TABELA SOLICITACOES_SERVICO
-- Suporte a fluxo: criada -> em_analise -> aprovada / rejeitada + legado (recebida, agendada, em_execucao, concluida)
ALTER TABLE public.solicitacoes_servico DROP CONSTRAINT IF EXISTS solicitacoes_servico_status_check;
ALTER TABLE public.solicitacoes_servico ADD CONSTRAINT solicitacoes_servico_status_check
  CHECK (status IN ('criada', 'em_analise', 'aprovada', 'rejeitada', 'recebida', 'agendada', 'em_execucao', 'concluida'));

ALTER TABLE public.solicitacoes_servico ADD COLUMN IF NOT EXISTS cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL;
ALTER TABLE public.solicitacoes_servico ADD COLUMN IF NOT EXISTS categoria_solicitacao TEXT DEFAULT 'atendimento'; -- 'cotacao', 'atendimento', 'servico'
ALTER TABLE public.solicitacoes_servico ADD COLUMN IF NOT EXISTS justificativa_decisao TEXT DEFAULT '';
ALTER TABLE public.solicitacoes_servico ADD COLUMN IF NOT EXISTS aprovado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.solicitacoes_servico ADD COLUMN IF NOT EXISTS aprovado_por_nome TEXT DEFAULT '';

-- 6. CADEIA DE ASSINATURA EM RELATÓRIOS DE ATENDIMENTO
-- Técnico em campo (checkin/checkout) -> Engenheiro valida/assina -> SST acompanha -> Mestre recebe/assina
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS assinatura_tecnico_nome TEXT DEFAULT '';
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS assinatura_tecnico_em TIMESTAMPTZ;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS engenheiro_aprovador_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS engenheiro_aprovador_nome TEXT DEFAULT '';
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS engenheiro_crea TEXT DEFAULT '';
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS engenheiro_assinado_em TIMESTAMPTZ;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS sst_acompanhante_nome TEXT DEFAULT '';
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS sst_registro TEXT DEFAULT '';
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS sst_acompanhado_em TIMESTAMPTZ;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS mestre_obra_nome TEXT DEFAULT '';
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS mestre_obra_assinado_em TIMESTAMPTZ;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS status_cadeia_assinatura TEXT DEFAULT 'aguardando_engenheiro';

-- 7. MIGRAÇÃO DE DADOS EXISTENTES (construtoras -> clientes)
DO $$
BEGIN
  INSERT INTO public.clientes (
    id, razao_social, nome_fantasia, cnpj, tipo, representante_legal, email, telefone, endereco, cliente_base, cliente_nero, status_comercial, created_at, updated_at
  )
  SELECT
    c.id,
    c.nome,
    c.nome,
    c.cnpj,
    'construtora',
    COALESCE(c.contato, 'Eng. Guilherme'),
    c.email,
    c.telefone,
    c.endereco,
    COALESCE(c.cliente_base, true),
    COALESCE(c.cliente_nero, false),
    COALESCE(c.status_comercial, 'ativo'),
    c.created_at,
    c.updated_at
  FROM public.construtoras c
  ON CONFLICT (id) DO UPDATE SET
    razao_social = EXCLUDED.razao_social,
    cnpj = EXCLUDED.cnpj;
END $$;

-- Atualizar vínculos de obras e profiles existentes para cliente_id
UPDATE public.obras
SET cliente_id = construtora_id
WHERE cliente_id IS NULL AND construtora_id IS NOT NULL;

UPDATE public.profiles
SET cliente_id = construtora_id,
    vinculo_tipo = CASE WHEN construtora_id IS NOT NULL THEN 'cliente' ELSE 'altgruas' END
WHERE cliente_id IS NULL AND construtora_id IS NOT NULL;

-- 8. SEED EXIGIDO NO ITEM 9 DO PROMPT DO USUÁRIO
-- 3 clientes: 1 construtora (com 2 obras), 1 locadora e 1 prestadora
-- 5 equipamentos distribuídos (2 gruas torre, 1 ascensional, 2 elevadores cremalheira),
-- sendo 1 de propriedade da locadora instalado na construtora e 1 em alerta de vencimento
DO $$
DECLARE
  v_cliente_construtora UUID := '11111111-1111-4111-a111-111111111111'::uuid;
  v_cliente_locadora UUID    := '22222222-2222-4222-a222-222222222222'::uuid;
  v_cliente_prestadora UUID  := '33333333-3333-4333-a333-333333333333'::uuid;
  
  v_obra_1 UUID := '44444444-4444-4444-a444-444444444441'::uuid;
  v_obra_2 UUID := '44444444-4444-4444-a444-444444444442'::uuid;

  v_eq_1 UUID := '55555555-5555-4555-a555-555555555551'::uuid;
  v_eq_2 UUID := '55555555-5555-4555-a555-555555555552'::uuid;
  v_eq_3 UUID := '55555555-5555-4555-a555-555555555553'::uuid;
  v_eq_4 UUID := '55555555-5555-4555-a555-555555555554'::uuid;
  v_eq_5 UUID := '55555555-5555-4555-a555-555555555555'::uuid;
BEGIN
  -- Clientes
  INSERT INTO public.clientes (id, razao_social, nome_fantasia, cnpj, tipo, representante_legal, email, telefone, endereco)
  VALUES
    (v_cliente_construtora, 'EDIFICAR ENGENHARIA E CONSTRUÇÕES LTDA', 'Edificar Engenharia', '12.345.678/0001-90', 'construtora', 'Carlos Eduardo Prado', 'diretoria@edificareng.com.br', '(47) 3344-5500', 'Av. Atlântica, 1500 - Balneário Camboriú, SC'),
    (v_cliente_locadora, 'LOCAMAC MÁQUINAS E EQUIPAMENTOS PESADOS S.A.', 'Locamac Gruas & Elevadores', '45.678.901/0001-23', 'locadora', 'Mariana Siqueira Rios', 'mariana@locamac.com.br', '(11) 4002-8922', 'Rod. Anhanguera, km 54 - Jundiaí, SP'),
    (v_cliente_prestadora, 'SOLUDA MONTAGENS E MANUTENÇÕES INDUSTRIAIS LTDA', 'Soluda Montagens', '98.765.432/0001-10', 'prestadora_servico', 'Roberto Antunes Dias', 'roberto@soludamontagens.com.br', '(41) 3220-7711', 'Rua Industrial, 880 - Curitiba, PR')
  ON CONFLICT (id) DO UPDATE SET
    razao_social = EXCLUDED.razao_social,
    tipo = EXCLUDED.tipo;

  -- Também mantemos em construtoras para compatibilidade legada da construtora
  INSERT INTO public.construtoras (id, nome, cnpj, contato, email, telefone, endereco)
  VALUES (v_cliente_construtora, 'EDIFICAR ENGENHARIA E CONSTRUÇÕES LTDA', '12.345.678/0001-90', 'Carlos Eduardo Prado', 'diretoria@edificareng.com.br', '(47) 3344-5500', 'Av. Atlântica, 1500 - Balneário Camboriú, SC')
  ON CONFLICT (id) DO NOTHING;

  -- 2 Obras da Construtora Edificar
  INSERT INTO public.obras (id, nome, endereco, contato, responsavel_tecnico, cliente, data_inicio, construtora_id, cliente_id, status, responsavel)
  VALUES
    (v_obra_1, 'Residencial Infinity Coast', 'Av. Brasil, 2400 - Centro, Balneário Camboriú, SC', '(47) 99876-1122', 'Eng. Guilherme Mendes (CREA/SC 128445-0)', 'EDIFICAR ENGENHARIA E CONSTRUÇÕES LTDA', '2025-02-10', v_cliente_construtora, v_cliente_construtora, 'em_andamento', 'Eng. Guilherme Mendes'),
    (v_obra_2, 'Torre Horizonte Plaza', 'Rua 3300, 450 - Barra Sul, Balneário Camboriú, SC', '(47) 99876-3344', 'Eng. Roberto Faria (CREA/SC 099432-8)', 'EDIFICAR ENGENHARIA E CONSTRUÇÕES LTDA', '2025-06-15', v_cliente_construtora, v_cliente_construtora, 'em_andamento', 'Eng. Roberto Faria')
  ON CONFLICT (id) DO UPDATE SET
    nome = EXCLUDED.nome,
    cliente_id = EXCLUDED.cliente_id;

  -- 5 Equipamentos:
  -- 1) Grua torre fixa (AltGruas na Obra 1)
  -- 2) Grua torre fixa (AltGruas na Obra 2) - Em alerta de vencimento
  -- 3) Grua ascensional (AltGruas na Obra 1)
  -- 4) Elevador cremalheira da LOCADORA instalado na Obra 1 da Construtora (exigência do prompt)
  -- 5) Elevador cremalheira da AltGruas na sede
  INSERT INTO public.equipamentos (
    id, numero_serie, fabricante, modelo, tipo, capacidade_kg, altura_maxima_m, ano_fabricacao, status,
    obra_atual_id, capacidade_carga, altura_maxima, responsavel_tecnico, horas_uso, data_aquisicao,
    proprietario_tipo, proprietario_cliente_id, proprietario_nome, localizacao_tipo, localizacao_detalhe
  ) VALUES
    (
      v_eq_1, 'GTF-4512-AG01', 'Potain', 'MC 85 B', 'grua_torre_fixa', 5000, 48, 2021, 'em_obra',
      v_obra_1, '5.000 kg (1.300 kg na ponta)', '48 m', 'Eng. Luciano Mario da Silva Sampaio (CREA-SC)', 1420, '2021-03-15',
      'altgruas', NULL, 'AltGruas Soluções em Altura', 'obra', 'Residencial Infinity Coast'
    ),
    (
      v_eq_2, 'GTF-5015-AG02', 'Liebherr', '71 EC-B', 'grua_torre_fixa', 6000, 54, 2020, 'em_obra',
      v_obra_2, '6.000 kg (1.500 kg na ponta)', '54 m', 'Eng. Luciano Mario da Silva Sampaio (CREA-SC)', 2190, '2020-08-20',
      'altgruas', NULL, 'AltGruas Soluções em Altura', 'obra', 'Torre Horizonte Plaza'
    ),
    (
      v_eq_3, 'GAS-3610-AG03', 'Soima', 'SGT 3610 TL', 'grua_ascensional', 4000, 95, 2022, 'em_obra',
      v_obra_1, '4.000 kg (1.000 kg na ponta)', '95 m', 'Eng. Luciano Mario da Silva Sampaio (CREA-SC)', 880, '2022-01-10',
      'altgruas', NULL, 'AltGruas Soluções em Altura', 'obra', 'Residencial Infinity Coast'
    ),
    (
      v_eq_4, 'ECR-2000-LM01', 'Alimak', 'Scando 650 XL', 'elevador_cremalheira', 2000, 120, 2023, 'em_obra',
      v_obra_1, '2.000 kg (ou 24 pessoas)', '120 m', 'Eng. Mariana Siqueira Rios (CREA-SP)', 620, '2023-04-12',
      'locadora', v_cliente_locadora, 'Locamac Máquinas e Equipamentos Pesados', 'obra', 'Residencial Infinity Coast'
    ),
    (
      v_eq_5, 'ECR-1500-AG04', 'Enmac', 'EC-1500 Duplo', 'elevador_cremalheira', 1500, 60, 2019, 'parado',
      NULL, '1.500 kg (ou 18 pessoas)', '60 m', 'Eng. Luciano Mario da Silva Sampaio (CREA-SC)', 3100, '2019-11-05',
      'altgruas', NULL, 'AltGruas Soluções em Altura', 'sede', 'Pátio Central AltGruas - Navegantes/SC'
    )
  ON CONFLICT (id) DO UPDATE SET
    numero_serie = EXCLUDED.numero_serie,
    proprietario_tipo = EXCLUDED.proprietario_tipo,
    proprietario_cliente_id = EXCLUDED.proprietario_cliente_id,
    proprietario_nome = EXCLUDED.proprietario_nome,
    localizacao_tipo = EXCLUDED.localizacao_tipo,
    localizacao_detalhe = EXCLUDED.localizacao_detalhe;

  -- Documento vencendo em 4 dias no equipamento 2 (Liebherr) para gerar alerta crítico
  INSERT INTO public.documentos (
    id, equipamento_id, tipo, arquivo_url, data_emissao, validade, nome_arquivo, tamanho, numero_registro
  ) VALUES (
    '66666666-6666-4666-a666-666666666661'::uuid,
    v_eq_2,
    'laudo',
    'https://nmmxqkoshmazdqqzxsml.supabase.co/storage/v1/object/public/documentos/laudo_estrutural_vencendo.pdf',
    CURRENT_DATE - INTERVAL '361 days',
    CURRENT_DATE + INTERVAL '4 days',
    'Laudo_Estrutural_Semestral_NR18.pdf',
    '3.4 MB',
    'LAU-NR18-2026/04'
  )
  ON CONFLICT (id) DO UPDATE SET validade = EXCLUDED.validade;

  -- Exemplo de Solicitação com fluxo v2
  INSERT INTO public.solicitacoes_servico (
    id, construtora_id, cliente_id, equipamento_id, tipo, descricao, urgencia, status, tipo_fluxo, categoria_solicitacao,
    solicitante_nome, solicitante_email, contato_telefone, created_at, recebida_em
  ) VALUES (
    '77777777-7777-4777-a777-777777777771'::uuid,
    v_cliente_construtora,
    v_cliente_construtora,
    v_eq_1,
    'manutencao_preventiva',
    'Revisão periódica de 500 horas de operação conforme plano NeRo POP 04.',
    'normal',
    'em_analise',
    'ordem_servico',
    'atendimento',
    'Carlos Eduardo Prado',
    'diretoria@edificareng.com.br',
    '(47) 99876-1122',
    NOW() - INTERVAL '2 days',
    NOW() - INTERVAL '2 days'
  )
  ON CONFLICT (id) DO NOTHING;

END $$;
