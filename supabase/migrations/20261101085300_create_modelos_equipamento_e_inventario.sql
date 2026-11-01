-- Migração: Módulo Modelo de Equipamento, Inventário de Ferramentas/EPIs e Vínculos
-- Data: 2026-11-01
-- Idempotente conforme padrões AltGruas Control

-- 1. Tabela de Inventário Simples (Controle de saldo: ferramentas e EPIs)
CREATE TABLE IF NOT EXISTS public.inventario_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('ferramenta', 'epi')),
  unidade TEXT NOT NULL DEFAULT 'un',
  saldo_atual NUMERIC NOT NULL DEFAULT 0 CHECK (saldo_atual >= 0),
  saldo_minimo NUMERIC NOT NULL DEFAULT 0 CHECK (saldo_minimo >= 0),
  localizacao TEXT NOT NULL DEFAULT 'almoxarifado' CHECK (localizacao IN ('almoxarifado', 'obra', 'veiculo')),
  ca TEXT, -- Certificado de Aprovação (exigido/relevante para EPI)
  ativo BOOLEAN NOT NULL DEFAULT true,
  observacao TEXT DEFAULT '',
  criado_por_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventario_itens_categoria ON public.inventario_itens(categoria);
CREATE INDEX IF NOT EXISTS idx_inventario_itens_ativo ON public.inventario_itens(ativo);

-- 2. Tabela de Modelos de Equipamento
CREATE TABLE IF NOT EXISTS public.modelos_equipamento (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fabricante TEXT NOT NULL,
  modelo_comercial TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('grua_torre_fixa', 'grua_ascensional', 'elevador_cremalheira')),
  familia_geracao TEXT DEFAULT '',
  codigo_interno TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'descontinuado')),
  observacoes TEXT DEFAULT '',
  criado_por_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_modelos_equipamento_tipo ON public.modelos_equipamento(tipo);
CREATE INDEX IF NOT EXISTS idx_modelos_equipamento_fabricante ON public.modelos_equipamento(fabricante);
CREATE INDEX IF NOT EXISTS idx_modelos_equipamento_status ON public.modelos_equipamento(status);

-- 3. Tabela de Ranking de Montagem e Desmontagem (um para cada operação por modelo)
-- Operações: 'montagem' e 'desmontagem'
-- Dimensões: complexidade_tecnica (1-5), exigencia_recursos (1-5), exigencia_equipe (1-5)
-- Pesos: complexidade 40%, recursos 40%, equipe 20%
CREATE TABLE IF NOT EXISTS public.modelo_rankings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modelo_id UUID NOT NULL REFERENCES public.modelos_equipamento(id) ON DELETE CASCADE,
  operacao TEXT NOT NULL CHECK (operacao IN ('montagem', 'desmontagem')),
  dificuldade_geral INTEGER NOT NULL DEFAULT 3 CHECK (dificuldade_geral BETWEEN 1 AND 5),
  complexidade_tecnica NUMERIC NOT NULL DEFAULT 3 CHECK (complexidade_tecnica BETWEEN 1 AND 5),
  exigencia_recursos NUMERIC NOT NULL DEFAULT 3 CHECK (exigencia_recursos BETWEEN 1 AND 5),
  exigencia_equipe NUMERIC NOT NULL DEFAULT 3 CHECK (exigencia_equipe BETWEEN 1 AND 5),
  classificacao_derivada TEXT NOT NULL DEFAULT 'Média' CHECK (classificacao_derivada IN ('Baixa', 'Média', 'Alta', 'Crítica')),
  tempo_referencia_horas NUMERIC NOT NULL DEFAULT 16 CHECK (tempo_referencia_horas >= 0),
  equipe_minima INTEGER NOT NULL DEFAULT 4 CHECK (equipe_minima >= 1),
  exige_especialista BOOLEAN NOT NULL DEFAULT false,
  observacao_tecnica_interna TEXT DEFAULT '',
  versao_ranking TEXT NOT NULL DEFAULT 'v1.0',
  autor_ultima_revisao TEXT DEFAULT 'Equipe Técnica AltGruas',
  data_ultima_revisao DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_modelo_operacao UNIQUE (modelo_id, operacao)
);

CREATE INDEX IF NOT EXISTS idx_modelo_rankings_modelo ON public.modelo_rankings(modelo_id);

-- 4. Lista de Ferramentas do Modelo (vinculadas ao inventário)
CREATE TABLE IF NOT EXISTS public.modelo_ferramentas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modelo_id UUID NOT NULL REFERENCES public.modelos_equipamento(id) ON DELETE CASCADE,
  inventario_item_id UUID REFERENCES public.inventario_itens(id) ON DELETE RESTRICT,
  nome_ferramenta TEXT NOT NULL,
  quantidade NUMERIC NOT NULL DEFAULT 1 CHECK (quantidade > 0),
  unidade TEXT NOT NULL DEFAULT 'un',
  obrigatoria BOOLEAN NOT NULL DEFAULT true,
  finalidade TEXT DEFAULT '',
  ordem_uso INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_modelo_ferramentas_modelo ON public.modelo_ferramentas(modelo_id);
CREATE INDEX IF NOT EXISTS idx_modelo_ferramentas_item ON public.modelo_ferramentas(inventario_item_id);

-- 5. Lista de EPIs do Modelo (vinculadas ao inventário)
CREATE TABLE IF NOT EXISTS public.modelo_epis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modelo_id UUID NOT NULL REFERENCES public.modelos_equipamento(id) ON DELETE CASCADE,
  inventario_item_id UUID REFERENCES public.inventario_itens(id) ON DELETE RESTRICT,
  nome_epi TEXT NOT NULL,
  quantidade NUMERIC NOT NULL DEFAULT 1 CHECK (quantidade > 0),
  obrigatorio BOOLEAN NOT NULL DEFAULT true,
  observacao TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_modelo_epis_modelo ON public.modelo_epis(modelo_id);
CREATE INDEX IF NOT EXISTS idx_modelo_epis_item ON public.modelo_epis(inventario_item_id);

-- 6. Adicionar coluna modelo_id em public.equipamentos
ALTER TABLE public.equipamentos ADD COLUMN IF NOT EXISTS modelo_id UUID REFERENCES public.modelos_equipamento(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_equipamentos_modelo_id ON public.equipamentos(modelo_id);

-- 7. Registrar ciência dos materiais no check-in do agendamento / atendimento
-- Adicionamos coluna ciencia_materiais em agendamentos e relatorios_atendimento (opcional, jsonb)
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS ciencia_materiais JSONB DEFAULT NULL;
ALTER TABLE public.relatorios_atendimento ADD COLUMN IF NOT EXISTS ciencia_materiais JSONB DEFAULT NULL;

-- 8. Habilitar RLS em todas as novas tabelas
ALTER TABLE public.inventario_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modelos_equipamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modelo_rankings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modelo_ferramentas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modelo_epis ENABLE ROW LEVEL SECURITY;

-- Funções auxiliares para checagem de permissão
-- Os 3 perfis AltGruas que têm acesso ao módulo:
-- admin, tecnico_manutencao, tecnico_diagnostico
CREATE OR REPLACE FUNCTION public.is_modelo_gestor_tecnico()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND papel IN ('admin', 'tecnico_manutencao', 'tecnico')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_modelo_equipe_altgruas()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND papel IN ('admin', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico')
  );
$$;

-- Perfis autorizados a ver EPIs na ficha:
-- Equipe AltGruas + Engenheiro + Técnico de Segurança + Mestre de Obra
CREATE OR REPLACE FUNCTION public.can_ver_epis_modelo()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND papel IN (
        'admin', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico',
        'engenheiro', 'tecnico_seguranca', 'sst', 'mestre_obra'
      )
  );
$$;

-- RLS POLICIES: modelos_equipamento
DROP POLICY IF EXISTS "modelos_equipamento_select" ON public.modelos_equipamento;
CREATE POLICY "modelos_equipamento_select" ON public.modelos_equipamento
  FOR SELECT TO authenticated
  USING (public.is_modelo_equipe_altgruas() OR public.can_ver_epis_modelo());

DROP POLICY IF EXISTS "modelos_equipamento_insert" ON public.modelos_equipamento;
CREATE POLICY "modelos_equipamento_insert" ON public.modelos_equipamento
  FOR INSERT TO authenticated
  WITH CHECK (public.is_modelo_gestor_tecnico());

DROP POLICY IF EXISTS "modelos_equipamento_update" ON public.modelos_equipamento;
CREATE POLICY "modelos_equipamento_update" ON public.modelos_equipamento
  FOR UPDATE TO authenticated
  USING (public.is_modelo_gestor_tecnico())
  WITH CHECK (public.is_modelo_gestor_tecnico());

DROP POLICY IF EXISTS "modelos_equipamento_delete" ON public.modelos_equipamento;
CREATE POLICY "modelos_equipamento_delete" ON public.modelos_equipamento
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND papel = 'admin'));

-- RLS POLICIES: modelo_rankings (Restrito estritamente à equipe AltGruas: admin, tecnico_manutencao, tecnico_diagnostico)
DROP POLICY IF EXISTS "modelo_rankings_select" ON public.modelo_rankings;
CREATE POLICY "modelo_rankings_select" ON public.modelo_rankings
  FOR SELECT TO authenticated
  USING (public.is_modelo_equipe_altgruas());

DROP POLICY IF EXISTS "modelo_rankings_insert" ON public.modelo_rankings;
CREATE POLICY "modelo_rankings_insert" ON public.modelo_rankings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_modelo_equipe_altgruas());

DROP POLICY IF EXISTS "modelo_rankings_update" ON public.modelo_rankings;
CREATE POLICY "modelo_rankings_update" ON public.modelo_rankings
  FOR UPDATE TO authenticated
  USING (public.is_modelo_equipe_altgruas())
  WITH CHECK (public.is_modelo_equipe_altgruas());

DROP POLICY IF EXISTS "modelo_rankings_delete" ON public.modelo_rankings;
CREATE POLICY "modelo_rankings_delete" ON public.modelo_rankings
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND papel = 'admin'));

-- RLS POLICIES: modelo_ferramentas (Restrito à equipe AltGruas)
DROP POLICY IF EXISTS "modelo_ferramentas_select" ON public.modelo_ferramentas;
CREATE POLICY "modelo_ferramentas_select" ON public.modelo_ferramentas
  FOR SELECT TO authenticated
  USING (public.is_modelo_equipe_altgruas());

DROP POLICY IF EXISTS "modelo_ferramentas_insert" ON public.modelo_ferramentas;
CREATE POLICY "modelo_ferramentas_insert" ON public.modelo_ferramentas
  FOR INSERT TO authenticated
  WITH CHECK (public.is_modelo_gestor_tecnico());

DROP POLICY IF EXISTS "modelo_ferramentas_update" ON public.modelo_ferramentas;
CREATE POLICY "modelo_ferramentas_update" ON public.modelo_ferramentas
  FOR UPDATE TO authenticated
  USING (public.is_modelo_gestor_tecnico())
  WITH CHECK (public.is_modelo_gestor_tecnico());

DROP POLICY IF EXISTS "modelo_ferramentas_delete" ON public.modelo_ferramentas;
CREATE POLICY "modelo_ferramentas_delete" ON public.modelo_ferramentas
  FOR DELETE TO authenticated
  USING (public.is_modelo_gestor_tecnico());

-- RLS POLICIES: modelo_epis (Leitura: AltGruas + Engenheiro + SST + Mestre)
DROP POLICY IF EXISTS "modelo_epis_select" ON public.modelo_epis;
CREATE POLICY "modelo_epis_select" ON public.modelo_epis
  FOR SELECT TO authenticated
  USING (public.can_ver_epis_modelo());

DROP POLICY IF EXISTS "modelo_epis_insert" ON public.modelo_epis;
CREATE POLICY "modelo_epis_insert" ON public.modelo_epis
  FOR INSERT TO authenticated
  WITH CHECK (public.is_modelo_gestor_tecnico());

DROP POLICY IF EXISTS "modelo_epis_update" ON public.modelo_epis;
CREATE POLICY "modelo_epis_update" ON public.modelo_epis
  FOR UPDATE TO authenticated
  USING (public.is_modelo_gestor_tecnico())
  WITH CHECK (public.is_modelo_gestor_tecnico());

DROP POLICY IF EXISTS "modelo_epis_delete" ON public.modelo_epis;
CREATE POLICY "modelo_epis_delete" ON public.modelo_epis
  FOR DELETE TO authenticated
  USING (public.is_modelo_gestor_tecnico());

-- RLS POLICIES: inventario_itens (Controle de saldo simples)
DROP POLICY IF EXISTS "inventario_itens_select" ON public.inventario_itens;
CREATE POLICY "inventario_itens_select" ON public.inventario_itens
  FOR SELECT TO authenticated
  USING (public.can_ver_epis_modelo());

DROP POLICY IF EXISTS "inventario_itens_insert" ON public.inventario_itens;
CREATE POLICY "inventario_itens_insert" ON public.inventario_itens
  FOR INSERT TO authenticated
  WITH CHECK (public.is_modelo_equipe_altgruas());

DROP POLICY IF EXISTS "inventario_itens_update" ON public.inventario_itens;
CREATE POLICY "inventario_itens_update" ON public.inventario_itens
  FOR UPDATE TO authenticated
  USING (public.is_modelo_equipe_altgruas())
  WITH CHECK (public.is_modelo_equipe_altgruas());

DROP POLICY IF EXISTS "inventario_itens_delete" ON public.inventario_itens;
CREATE POLICY "inventario_itens_delete" ON public.inventario_itens
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND papel = 'admin'));

-- 9. Seed Inicial de Inventário e Modelos Típicos da AltGruas (idempotente)
DO $$
DECLARE
  v_inv_torquimetro UUID := '11111111-0000-0000-0000-000000000001'::uuid;
  v_inv_dinamometrica UUID := '11111111-0000-0000-0000-000000000002'::uuid;
  v_inv_cinta UUID := '11111111-0000-0000-0000-000000000003'::uuid;
  v_inv_manilha UUID := '11111111-0000-0000-0000-000000000004'::uuid;
  v_inv_cinto UUID := '11111111-0000-0000-0000-000000000005'::uuid;
  v_inv_capacete UUID := '11111111-0000-0000-0000-000000000006'::uuid;
  v_inv_talabarte UUID := '11111111-0000-0000-0000-000000000007'::uuid;
  v_inv_luva UUID := '11111111-0000-0000-0000-000000000008'::uuid;
  v_inv_travaqueda UUID := '11111111-0000-0000-0000-000000000009'::uuid;

  v_mod_gf6020 UUID := '22222222-0000-0000-0000-000000000001'::uuid;
  v_mod_soima UUID := '22222222-0000-0000-0000-000000000002'::uuid;
  v_mod_crem UUID := '22222222-0000-0000-0000-000000000003'::uuid;
BEGIN
  -- Itens de Inventário
  INSERT INTO public.inventario_itens (id, nome, categoria, unidade, saldo_atual, saldo_minimo, localizacao, ca, ativo, observacao)
  VALUES
    (v_inv_torquimetro, 'Torquímetro de Estalo 1/2" 40-200Nm', 'ferramenta', 'un', 6, 2, 'almoxarifado', NULL, true, 'Calibração anual em dia'),
    (v_inv_dinamometrica, 'Chave Dinamométrica de Alta Carga 300-1000Nm', 'ferramenta', 'un', 4, 1, 'almoxarifado', NULL, true, 'Para aperto de parafusos de torre M30/M36'),
    (v_inv_cinta, 'Cinta de Içamento 5t 4m Tubular', 'ferramenta', 'un', 12, 4, 'almoxarifado', NULL, true, 'Inspeção visual antes de cada içamento'),
    (v_inv_manilha, 'Manilha Reta Grau 8 Carga 6.5t', 'ferramenta', 'un', 16, 6, 'almoxarifado', NULL, true, 'Com pino roscado de segurança'),
    (v_inv_cinto, 'Cinto Paraquedista 4 Pontos com Almofada Lombar', 'epi', 'un', 8, 3, 'almoxarifado', '36.852', true, 'Apoio NR-35 trabalho em altura'),
    (v_inv_capacete, 'Capacete de Segurança com Jugular e Catraca', 'epi', 'un', 14, 5, 'almoxarifado', '25.714', true, 'Classe B para risco elétrico'),
    (v_inv_talabarte, 'Talabarte Duplo em Y com Absorvedor de Energia', 'epi', 'un', 10, 4, 'almoxarifado', '31.289', true, 'Ganchos abertura 55mm'),
    (v_inv_luva, 'Luva de Vaqueta Mista Palma Reforçada', 'epi', 'par', 20, 8, 'almoxarifado', '42.110', true, 'Proteção mecânica montagem'),
    (v_inv_travaqueda, 'Trava-queda para Cabo de Aço 8mm', 'epi', 'un', 5, 2, 'almoxarifado', '18.441', true, 'Linha de vida vertical do mastro')
  ON CONFLICT (id) DO NOTHING;

  -- Modelos de Equipamento
  INSERT INTO public.modelos_equipamento (id, fabricante, modelo_comercial, tipo, familia_geracao, codigo_interno, status, observacoes)
  VALUES
    (v_mod_gf6020, 'GF Gruas', 'GF 6020', 'grua_torre_fixa', 'Série GF 6000', 'MOD-GF-6020', 'ativo', 'Grua de torre fixa de alta produtividade para obras verticais'),
    (v_mod_soima, 'Soima', 'SGT 3610 TL', 'grua_torre_fixa', 'Série Topless SGT', 'MOD-SOI-3610', 'ativo', 'Grua topless indicada para canteiros compactos'),
    (v_mod_crem, 'Rack', 'RACK 2000 F', 'elevador_cremalheira', 'Geração Dupla Cabine', 'MOD-RCK-2000', 'ativo', 'Elevador de cremalheira para transporte de pessoas e carga')
  ON CONFLICT (id) DO NOTHING;

  -- Ranking do Modelo GF 6020
  -- Montagem: complexidade 4, recursos 4, equipe 3 -> calculada (4*0.4 + 4*0.4 + 3*0.2 = 1.6 + 1.6 + 0.6 = 3.8 -> Alta)
  INSERT INTO public.modelo_rankings (modelo_id, operacao, dificuldade_geral, complexidade_tecnica, exigencia_recursos, exigencia_equipe, classificacao_derivada, tempo_referencia_horas, equipe_minima, exige_especialista, observacao_tecnica_interna, versao_ranking)
  VALUES
    (v_mod_gf6020, 'montagem', 4, 4, 4, 3, 'Alta', 18, 5, true, 'Exige guindaste auxiliar mínimo 70t para posicionamento da contra-lança e lança completa.', 'v1.0'),
    (v_mod_gf6020, 'desmontagem', 4, 4, 4, 3, 'Alta', 16, 5, true, 'Atenção aos contra-pesos superiores durante alívio das tirantes.', 'v1.0')
  ON CONFLICT (modelo_id, operacao) DO NOTHING;

  -- Ranking do Modelo Soima SGT 3610 TL
  -- Montagem: complexidade 3, recursos 3, equipe 3 -> 3.0 -> Média
  INSERT INTO public.modelo_rankings (modelo_id, operacao, dificuldade_geral, complexidade_tecnica, exigencia_recursos, exigencia_equipe, classificacao_derivada, tempo_referencia_horas, equipe_minima, exige_especialista, observacao_tecnica_interna, versao_ranking)
  VALUES
    (v_mod_soima, 'montagem', 3, 3, 3, 3, 'Média', 14, 4, false, 'Sistema topless simplificado para montagem modular por seções.', 'v1.0'),
    (v_mod_soima, 'desmontagem', 3, 3, 3, 3, 'Média', 12, 4, false, 'Procedimento padrão com guindauto auxiliar.', 'v1.0')
  ON CONFLICT (modelo_id, operacao) DO NOTHING;

  -- Ranking do Elevador Rack
  INSERT INTO public.modelo_rankings (modelo_id, operacao, dificuldade_geral, complexidade_tecnica, exigencia_recursos, exigencia_equipe, classificacao_derivada, tempo_referencia_horas, equipe_minima, exige_especialista, observacao_tecnica_interna, versao_ranking)
  VALUES
    (v_mod_crem, 'montagem', 3, 3, 3, 2, 'Média', 10, 3, false, 'Fixação de gravatas a cada 6 metros com prumo laser de precisão.', 'v1.0'),
    (v_mod_crem, 'desmontagem', 3, 3, 3, 2, 'Média', 8, 3, false, 'Desmontagem de módulos superiores com guincho auxiliar da própria cabine.', 'v1.0')
  ON CONFLICT (modelo_id, operacao) DO NOTHING;

  -- Ferramentas para o GF 6020
  INSERT INTO public.modelo_ferramentas (modelo_id, inventario_item_id, nome_ferramenta, quantidade, unidade, obrigatoria, finalidade, ordem_uso)
  VALUES
    (v_mod_gf6020, v_inv_dinamometrica, 'Chave Dinamométrica de Alta Carga 300-1000Nm', 1, 'un', true, 'Aperto calibrado de parafusos M30 do mastro', 1),
    (v_mod_gf6020, v_inv_torquimetro, 'Torquímetro de Estalo 1/2" 40-200Nm', 1, 'un', true, 'Conexões mecânicas secundárias e travamentos', 2),
    (v_mod_gf6020, v_inv_cinta, 'Cinta de Içamento 5t 4m Tubular', 4, 'un', true, 'Içamento e amarração dos módulos de lança', 3),
    (v_mod_gf6020, v_inv_manilha, 'Manilha Reta Grau 8 Carga 6.5t', 4, 'un', true, 'Ponto de pega seguro para os tirantes', 4)
  ON CONFLICT DO NOTHING;

  -- EPIs para o GF 6020
  INSERT INTO public.modelo_epis (modelo_id, inventario_item_id, nome_epi, quantidade, obrigatorio, observacao)
  VALUES
    (v_mod_gf6020, v_inv_cinto, 'Cinto Paraquedista 4 Pontos com Almofada Lombar', 1, true, 'Obrigatório para montagem e acesso à lança (NR-35)'),
    (v_mod_gf6020, v_inv_talabarte, 'Talabarte Duplo em Y com Absorvedor de Energia', 1, true, 'Uso contínuo em deslocamentos verticais e horizontais'),
    (v_mod_gf6020, v_inv_capacete, 'Capacete de Segurança com Jugular e Catraca', 1, true, 'Obrigatório durante toda a operação'),
    (v_mod_gf6020, v_inv_travaqueda, 'Trava-queda para Cabo de Aço 8mm', 1, true, 'Exigido na escada interna do mastro com linha de vida'),
    (v_mod_gf6020, v_inv_luva, 'Luva de Vaqueta Mista Palma Reforçada', 1, false, 'Recomendado para manuseio de cabos de aço e manilhas')
  ON CONFLICT DO NOTHING;

  -- Associar equipamentos já cadastrados sem quebrar (equipamentos existentes com fabricante GF Gruas ou Soima)
  UPDATE public.equipamentos
  SET modelo_id = v_mod_soima
  WHERE (modelo ILIKE '%3610%' OR fabricante ILIKE '%Soima%') AND modelo_id IS NULL;

  UPDATE public.equipamentos
  SET modelo_id = v_mod_gf6020
  WHERE (modelo ILIKE '%6020%' OR fabricante ILIKE '%GF%') AND modelo_id IS NULL;

  UPDATE public.equipamentos
  SET modelo_id = v_mod_crem
  WHERE (tipo = 'elevador_cremalheira' OR modelo ILIKE '%cremalheira%') AND modelo_id IS NULL;
END $$;
