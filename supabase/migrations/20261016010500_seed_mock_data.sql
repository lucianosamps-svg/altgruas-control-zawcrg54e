-- 20261016010500_seed_mock_data.sql
-- Seed inicial idempotente com os 6 equipamentos, 3 obras, eventos, documentos, fotos e alertas

DO $$
DECLARE
  -- UUIDs fixos para garantir consistência e idempotência
  obr1_id uuid := '00000000-0000-0000-0000-000000000001'::uuid;
  obr2_id uuid := '00000000-0000-0000-0000-000000000002'::uuid;
  obr3_id uuid := '00000000-0000-0000-0000-000000000003'::uuid;

  eq1_id uuid := '10000000-0000-0000-0000-000000000001'::uuid;
  eq2_id uuid := '10000000-0000-0000-0000-000000000002'::uuid;
  eq3_id uuid := '10000000-0000-0000-0000-000000000003'::uuid;
  eq4_id uuid := '10000000-0000-0000-0000-000000000004'::uuid;
  eq5_id uuid := '10000000-0000-0000-0000-000000000005'::uuid;
  eq6_id uuid := '10000000-0000-0000-0000-000000000006'::uuid;

  evt1_id uuid := '20000000-0000-0000-0000-000000000001'::uuid;
  evt2_id uuid := '20000000-0000-0000-0000-000000000002'::uuid;
  evt3_id uuid := '20000000-0000-0000-0000-000000000003'::uuid;
  evt4_id uuid := '20000000-0000-0000-0000-000000000004'::uuid;
  evt5_id uuid := '20000000-0000-0000-0000-000000000005'::uuid;
  evt6_id uuid := '20000000-0000-0000-0000-000000000006'::uuid;
  evt7_id uuid := '20000000-0000-0000-0000-000000000007'::uuid;
  evt8_id uuid := '20000000-0000-0000-0000-000000000008'::uuid;
  evt9_id uuid := '20000000-0000-0000-0000-000000000009'::uuid;
  evt10_id uuid := '20000000-0000-0000-0000-000000000010'::uuid;
  evt11_id uuid := '20000000-0000-0000-0000-000000000011'::uuid;
  evt12_id uuid := '20000000-0000-0000-0000-000000000012'::uuid;
  evt13_id uuid := '20000000-0000-0000-0000-000000000013'::uuid;
  evt14_id uuid := '20000000-0000-0000-0000-000000000014'::uuid;

BEGIN
  -- 1. SEED OBRAS
  INSERT INTO public.obras (id, nome, cliente, endereco, contato, responsavel_tecnico, data_inicio)
  VALUES
    (obr1_id, 'Residencial Vista Verde', 'Mendes & Cia Engenharia', 'Av. das Castanheiras, 1420 - Morumbi, São Paulo - SP', '(11) 98765-4321 - Eng. Rodrigo Mendes', 'Carlos Mota (CREA-SP 506987)', '2023-08-15'),
    (obr2_id, 'Torre Comercial Aurora', 'Prisma Incorporadora', 'Rua Bela Cintra, 890 - Consolação, São Paulo - SP', '(11) 97123-9988 - Arq. Luciana Ferraz', 'Carlos Mota (CREA-SP 506987)', '2023-11-01'),
    (obr3_id, 'Hospital Regional Sul', 'Delta Construções Civis', 'Av. Interlagos, 3500 - Campo Grande, São Paulo - SP', '(11) 96452-1100 - Eng. Marcos Paulo', 'Fernando Albuquerque (CREA-SP 489123)', '2024-01-20')
  ON CONFLICT (id) DO UPDATE SET
    nome = EXCLUDED.nome,
    cliente = EXCLUDED.cliente,
    endereco = EXCLUDED.endereco,
    contato = EXCLUDED.contato,
    responsavel_tecnico = EXCLUDED.responsavel_tecnico,
    data_inicio = EXCLUDED.data_inicio;

  -- 2. SEED EQUIPAMENTOS
  INSERT INTO public.equipamentos (id, numero_serie, fabricante, modelo, tipo, capacidade_kg, capacidade_carga, altura_maxima_m, altura_maxima, ano_fabricacao, status, obra_atual_id, responsavel_tecnico, horas_uso, data_aquisicao)
  VALUES
    (eq1_id, 'LHB-2021-089', 'Liebherr', '110 EC-B 6', 'grua_torre_fixa', 6000, '6.000 kg (ponta 1.400 kg)', 48.5, '48,5 m', 2021, 'em_obra', obr1_id, 'Carlos Mota', 1480, '2021-03-10'),
    (eq2_id, 'POT-2020-044', 'Potain', 'MDT 219 J10', 'grua_ascensional', 10000, '10.000 kg (ponta 1.900 kg)', 65.0, '65,0 m', 2020, 'em_obra', obr2_id, 'Carlos Mota', 2150, '2020-07-22'),
    (eq3_id, 'ALM-2022-112', 'Alemac', 'AV-400 Dupla Cabine', 'elevador_cremalheira', 2000, '2.000 kg / 24 pessoas', 120.0, '120,0 m', 2022, 'em_obra', obr1_id, 'Carlos Mota', 980, '2022-02-15'),
    (eq4_id, 'GED-2021-305', 'Geda', '500 Z/ZP', 'elevador_cremalheira', 850, '850 kg / 5 pessoas', 80.0, '80,0 m', 2021, 'em_manutencao', obr3_id, 'Fernando Albuquerque', 1720, '2021-09-05'),
    (eq5_id, 'TER-2019-018', 'Terex Comedil', 'CTT 161A-8', 'grua_torre_fixa', 8000, '8.000 kg (ponta 1.600 kg)', 54.0, '54,0 m', 2019, 'em_obra', obr3_id, 'Fernando Albuquerque', 3240, '2019-05-18'),
    (eq6_id, 'JAS-2023-007', 'Jaso', 'J52NS', 'grua_torre_fixa', 5000, '5.000 kg (ponta 1.100 kg)', 42.0, '42,0 m', 2023, 'parado', obr2_id, 'Carlos Mota', 410, '2023-04-12')
  ON CONFLICT (id) DO UPDATE SET
    numero_serie = EXCLUDED.numero_serie,
    fabricante = EXCLUDED.fabricante,
    modelo = EXCLUDED.modelo,
    tipo = EXCLUDED.tipo,
    capacidade_carga = EXCLUDED.capacidade_carga,
    altura_maxima = EXCLUDED.altura_maxima,
    ano_fabricacao = EXCLUDED.ano_fabricacao,
    status = EXCLUDED.status,
    obra_atual_id = EXCLUDED.obra_atual_id,
    responsavel_tecnico = EXCLUDED.responsavel_tecnico,
    horas_uso = EXCLUDED.horas_uso,
    data_aquisicao = EXCLUDED.data_aquisicao;

  -- 3. SEED DOCUMENTOS
  INSERT INTO public.documentos (id, equipamento_id, tipo, nome_arquivo, data_emissao, validade, tamanho, numero_registro, arquivo_url)
  VALUES
    ('30000000-0000-0000-0000-000000000001'::uuid, eq1_id, 'manual', 'Manual_Operacao_Liebherr_110ECB.pdf', '2021-03-10', '2031-03-10', '14.2 MB', 'MN-LHB-110-BR', 'Manual_Operacao_Liebherr_110ECB.pdf'),
    ('30000000-0000-0000-0000-000000000002'::uuid, eq1_id, 'certificado_ensaio', 'Certificado_Ensaio_NDT_Cabos_LHB.pdf', CURRENT_DATE - INTERVAL '350 days', CURRENT_DATE + INTERVAL '12 days', '2.8 MB', 'NDT-2023-8891', 'Certificado_Ensaio_NDT_Cabos_LHB.pdf'),
    ('30000000-0000-0000-0000-000000000003'::uuid, eq1_id, 'art', 'ART_Montagem_Operacao_LHB089.pdf', '2023-08-20', CURRENT_DATE + INTERVAL '90 days', '840 KB', 'ART-SP-2023-99412', 'ART_Montagem_Operacao_LHB089.pdf'),
    ('30000000-0000-0000-0000-000000000004'::uuid, eq1_id, 'laudo', 'Laudo_Eletrico_Aterramento_NR10_NR18.pdf', CURRENT_DATE - INTERVAL '180 days', CURRENT_DATE + INTERVAL '185 days', '3.4 MB', 'LE-2023-401', 'Laudo_Eletrico_Aterramento_NR10_NR18.pdf'),

    ('30000000-0000-0000-0000-000000000005'::uuid, eq2_id, 'manual', 'Manual_Potain_MDT219_J10_PT.pdf', '2020-07-22', '2030-07-22', '18.9 MB', 'MN-POT-219-01', 'Manual_Potain_MDT219_J10_PT.pdf'),
    ('30000000-0000-0000-0000-000000000006'::uuid, eq2_id, 'laudo', 'Laudo_Estrutural_Telescopagem_NR18.pdf', CURRENT_DATE - INTERVAL '368 days', CURRENT_DATE - INTERVAL '3 days', '5.1 MB', 'LAU-EST-2023-094', 'Laudo_Estrutural_Telescopagem_NR18.pdf'),
    ('30000000-0000-0000-0000-000000000007'::uuid, eq2_id, 'art', 'ART_Ascensao_Predial_MDT219.pdf', CURRENT_DATE - INTERVAL '120 days', CURRENT_DATE + INTERVAL '60 days', '720 KB', 'ART-SP-2023-77112', 'ART_Ascensao_Predial_MDT219.pdf'),

    ('30000000-0000-0000-0000-000000000008'::uuid, eq3_id, 'manual', 'Manual_Tecnico_Alemac_AV400.pdf', '2022-02-15', '2032-02-15', '9.4 MB', 'ALM-DOC-400', 'Manual_Tecnico_Alemac_AV400.pdf'),
    ('30000000-0000-0000-0000-000000000009'::uuid, eq3_id, 'certificado_ensaio', 'Teste_Freio_Queda_Emergencia_NR18.pdf', CURRENT_DATE - INTERVAL '80 days', CURRENT_DATE + INTERVAL '100 days', '1.9 MB', 'TFQ-2024-0012', 'Teste_Freio_Queda_Emergencia_NR18.pdf'),

    ('30000000-0000-0000-0000-000000000010'::uuid, eq4_id, 'laudo', 'Inspecao_Periodica_Cremalheira_Pinhao.pdf', CURRENT_DATE - INTERVAL '182 days', CURRENT_DATE - INTERVAL '1 day', '3.1 MB', 'INSP-GED-2023-55', 'Inspecao_Periodica_Cremalheira_Pinhao.pdf'),
    ('30000000-0000-0000-0000-000000000011'::uuid, eq4_id, 'manual', 'Geda_500Z_Operating_Instructions_BR.pdf', '2021-09-05', '2031-09-05', '11.0 MB', NULL, 'Geda_500Z_Operating_Instructions_BR.pdf'),

    ('30000000-0000-0000-0000-000000000012'::uuid, eq5_id, 'art', 'ART_Manutencao_Mecanica_Terex.pdf', CURRENT_DATE - INTERVAL '300 days', CURRENT_DATE + INTERVAL '65 days', '650 KB', NULL, 'ART_Manutencao_Mecanica_Terex.pdf')
  ON CONFLICT (id) DO UPDATE SET
    equipamento_id = EXCLUDED.equipamento_id,
    tipo = EXCLUDED.tipo,
    nome_arquivo = EXCLUDED.nome_arquivo,
    data_emissao = EXCLUDED.data_emissao,
    validade = EXCLUDED.validade,
    tamanho = EXCLUDED.tamanho,
    numero_registro = EXCLUDED.numero_registro;

  -- 4. SEED EVENTOS
  INSERT INTO public.eventos (id, equipamento_id, tipo, titulo, data, descricao, tecnico, horas_uso, custo, problema, causa, solucao, providencias, pecas)
  VALUES
    (evt1_id, eq1_id, 'montagem', 'Montagem inicial da grua no canteiro', CURRENT_DATE - INTERVAL '280 days',
     'Montagem completa da base chumbada, 3 seções de mastro e lança de 50m com auxílio de guindaste rodoviário 120t.',
     'Carlos Mota', 100, 18500, NULL, NULL, NULL, 'Testes de carga com 6t a 15m e 1,4t na ponta homologados.', '[]'::jsonb),

    (evt2_id, eq1_id, 'preventiva', 'Manutenção preventiva — 500h', CURRENT_DATE - INTERVAL '190 days',
     'Revisão periódica de 500 horas de operação. Lubrificação geral da coroa de giro e troca de óleo do redutor.',
     'Carlos Mota', 500, 2400, NULL, NULL, NULL, NULL,
     '[{"nome":"Óleo Sintético ISO VG 220 (20L)","quantidade":1,"valorUnitario":850},{"nome":"Graxa EP-2 Especial de Lítio (Balde 18kg)","quantidade":1,"valorUnitario":650},{"nome":"Kit de filtros respiradores","quantidade":2,"valorUnitario":450}]'::jsonb),

    (evt3_id, eq1_id, 'preventiva', 'Manutenção preventiva — 1000h', CURRENT_DATE - INTERVAL '95 days',
     'Revisão de 1000 horas. Ajuste dos freios eletromagnéticos de giro e elevação, medição de desgaste de discos.',
     'Carlos Mota', 1000, 3800, NULL, NULL, NULL, NULL,
     '[{"nome":"Pastilhas de freio de elevação","quantidade":4,"valorUnitario":420},{"nome":"Fluido e graxa de alta temperatura","quantidade":2,"valorUnitario":350}]'::jsonb),

    (evt4_id, eq1_id, 'inspecao', 'Inspeção não destrutiva (NDT) de cabos de aço', CURRENT_DATE - INTERVAL '35 days',
     'Inspeção magneto-indutiva nos cabos de elevação e translação do carrinho. Encontrada conformidade conforme ISO 4309.',
     'Carlos Mota', 1320, 4200, NULL, NULL, NULL, NULL, '[]'::jsonb),

    (evt5_id, eq1_id, 'preventiva', 'Manutenção preventiva programada — 1500h', CURRENT_DATE - INTERVAL '2 days',
     'Horímetro atual em 1480h (a 20h da meta de 1500h). Verificação preventiva dos fins de curso e anemômetro.',
     'Carlos Mota', 1480, 1200, NULL, NULL, NULL, NULL, '[]'::jsonb),

    (evt6_id, eq2_id, 'montagem', 'Telescopagem e ascensão hidráulica predial (Trecho 2)', CURRENT_DATE - INTERVAL '150 days',
     'Adição de 3 elementos de mastro com gaiola de ascensão para acompanhar a evolução do 18º para o 26º pavimento.',
     'Carlos Mota', 1650, 14500, NULL, NULL, NULL, NULL, '[]'::jsonb),

    (evt7_id, eq2_id, 'avaria', 'Avaria no inversor de frequência de elevação', CURRENT_DATE - INTERVAL '45 days',
     'Disparo de sobrecorrente intermitente no inversor ATV71 Schneider sob cargas superiores a 4 toneladas.',
     'Carlos Mota', 1980, 8600,
     'Código de falha OCF (sobrecorrente) ao iniciar içamento em velocidade 2.',
     'Módulo IGBT com fuga térmica e termistores descalibrados por poeira condutiva.',
     'Substituição da placa de potência do inversor, limpeza com ar comprimido seco e reaperto do barramento CC.',
     'Vedação do painel elétrico com borracha neoprene nova e troca do filtro de exaustão.',
     '[{"nome":"Módulo de Potência IGBT 150A 1200V","quantidade":1,"valorUnitario":6800},{"nome":"Kit Ventilação Forçada Painel","quantidade":2,"valorUnitario":450}]'::jsonb),

    (evt8_id, eq2_id, 'troca_peca', 'Substituição do cabo de tração do carrinho de lança', CURRENT_DATE - INTERVAL '20 days',
     'Identificado rompimento de 4 arames em um passo no cabo de 10mm do trole durante ronda de rotina.',
     'Carlos Mota', 2110, 3400, NULL, NULL, NULL, NULL,
     '[{"nome":"Cabo de Aço Galvanizado 10mm 6x36 WS Alma de Aço (140m)","quantidade":1,"valorUnitario":2600},{"nome":"Grampos pesados tipo Crosby 3/8\"","quantidade":6,"valorUnitario":50}]'::jsonb),

    (evt9_id, eq3_id, 'inspecao', 'Teste dinâmico de freio de emergência tipo paraquedas', CURRENT_DATE - INTERVAL '80 days',
     'Ensaio de queda livre acionado com carga nominal de 2.000 kg. Travamento instantâneo a 1,8m de curso, dentro da norma NR-18.',
     'Carlos Mota', 720, 2800, NULL, NULL, NULL, NULL, '[]'::jsonb),

    (evt10_id, eq3_id, 'preventiva', 'Lubrificação de cremalheira e guias da torre', CURRENT_DATE - INTERVAL '15 days',
     'Aplicação de lubrificante adesivo de alta pressão em toda extensão da cremalheira (90 metros instalados).',
     'Carlos Mota', 940, 1100, NULL, NULL, NULL, NULL,
     '[{"nome":"Graxa Grafitada Adesiva para Cremalheira (Balde 20kg)","quantidade":1,"valorUnitario":750}]'::jsonb),

    (evt11_id, eq4_id, 'corretiva', 'Ruído excessivo e vibração no motoredutor de tração', CURRENT_DATE - INTERVAL '10 days',
     'Equipamento paralisado preventivamente para análise de folga axial no eixo do pinhão de ataque.',
     'Fernando Albuquerque', 1720, 5200,
     'Vibração severa durante a subida com carga acima de 500kg.',
     'Desgaste acentuado dos rolamentos cônicos do redutor por deficiência de vedação do retentor.',
     'Desmontagem da unidade motriz no canteiro, envio para bancada da AltGruas para usinagem e troca do conjunto de rolamentos.',
     'Equipamento mantido em status \"Em manutenção\" até conclusão dos testes de bancada.',
     '[{"nome":"Jogo de rolamentos de rolos cônicos SKF","quantidade":2,"valorUnitario":980},{"nome":"Retentor duplo lábio Viton","quantidade":2,"valorUnitario":220},{"nome":"Pinhão de tração módulo 6 usinado","quantidade":1,"valorUnitario":2100}]'::jsonb),

    (evt12_id, eq5_id, 'preventiva', 'Revisão geral de 3000 horas', CURRENT_DATE - INTERVAL '110 days',
     'Checagem estrutural completa por ultrassom nos pinos de articulação da torre e lança.',
     'Fernando Albuquerque', 3000, 7800, NULL, NULL, NULL, NULL, '[]'::jsonb),

    (evt13_id, eq5_id, 'laudo', 'Emissão de Laudo Técnico Periódico NR-18 / NR-35', CURRENT_DATE - INTERVAL '75 days',
     'Inspeção anual com emissão de parecer favorável à operação continuada da grua Terex.',
     'Fernando Albuquerque', 3120, 3500, NULL, NULL, NULL, NULL, '[]'::jsonb),

    (evt14_id, eq6_id, 'montagem', 'Desmobilização e estocagem temporária', CURRENT_DATE - INTERVAL '60 days',
     'Desmontagem da grua após conclusão da fase de estrutura da Torre Aurora. Módulos guardados no pátio anexo aguardando liberação de novo contrato.',
     'Carlos Mota', 410, 12000, NULL, NULL, NULL, NULL, '[]'::jsonb)
  ON CONFLICT (id) DO UPDATE SET
    equipamento_id = EXCLUDED.equipamento_id,
    tipo = EXCLUDED.tipo,
    titulo = EXCLUDED.titulo,
    data = EXCLUDED.data,
    descricao = EXCLUDED.descricao,
    tecnico = EXCLUDED.tecnico,
    horas_uso = EXCLUDED.horas_uso,
    custo = EXCLUDED.custo,
    problema = EXCLUDED.problema,
    causa = EXCLUDED.causa,
    solucao = EXCLUDED.solucao,
    providencias = EXCLUDED.providencias,
    pecas = EXCLUDED.pecas;

  -- 5. SEED FOTOS
  INSERT INTO public.fotos (id, evento_id, arquivo_url, data_hora, latitude, longitude, local, legenda)
  VALUES
    ('40000000-0000-0000-0000-000000000001'::uuid, evt1_id, 'https://img.usecurling.com/p/600/400?q=crane%20construction&dpr=1',
     (CURRENT_DATE - INTERVAL '280 days')::timestamptz + INTERVAL '10 hours 45 mins', -23.6012, -46.7214, 'Residencial Vista Verde - Canteiro Central', 'Içamento da contra-lança e posicionamento dos contrapesos'),

    ('40000000-0000-0000-0000-000000000002'::uuid, evt1_id, 'https://img.usecurling.com/p/600/400?q=tower%20crane%20assembly&dpr=1',
     (CURRENT_DATE - INTERVAL '280 days')::timestamptz + INTERVAL '15 hours 20 mins', -23.6012, -46.7214, 'Residencial Vista Verde - Base Torre', 'Checagem de torque dos parafusos de união do mastro'),

    ('40000000-0000-0000-0000-000000000003'::uuid, evt2_id, 'https://img.usecurling.com/p/600/400?q=industrial%20gears%20grease&dpr=1',
     (CURRENT_DATE - INTERVAL '190 days')::timestamptz + INTERVAL '9 hours 30 mins', -23.6012, -46.7214, 'Residencial Vista Verde - Coroa de Giro', 'Engraxamento dos dentes da coroa de giro'),

    ('40000000-0000-0000-0000-000000000004'::uuid, evt5_id, 'https://img.usecurling.com/p/600/400?q=anemometer%20crane&dpr=1',
     (CURRENT_DATE - INTERVAL '2 days')::timestamptz + INTERVAL '11 hours 15 mins', -23.6012, -46.7214, 'Residencial Vista Verde - Topo da Torre', 'Calibração do sensor do anemômetro na ponta da torre'),

    ('40000000-0000-0000-0000-000000000005'::uuid, evt6_id, 'https://img.usecurling.com/p/600/400?q=tower%20crane%20skyscraper&dpr=1',
     (CURRENT_DATE - INTERVAL '150 days')::timestamptz + INTERVAL '14 hours', -23.5539, -46.6612, 'Torre Comercial Aurora - Laje do 22º Pavimento', 'Gaiola de ascensão operando no vão livre'),

    ('40000000-0000-0000-0000-000000000006'::uuid, evt7_id, 'https://img.usecurling.com/p/600/400?q=electrical%20cabinet%20inverter&dpr=1',
     (CURRENT_DATE - INTERVAL '45 days')::timestamptz + INTERVAL '16 hours 30 mins', -23.5539, -46.6612, 'Torre Comercial Aurora - Cabine Elétrica da Grua', 'Painel elétrico principal com placa substituída'),

    ('40000000-0000-0000-0000-000000000007'::uuid, evt9_id, 'https://img.usecurling.com/p/600/400?q=construction%20hoist%20elevator&dpr=1',
     (CURRENT_DATE - INTERVAL '80 days')::timestamptz + INTERVAL '10 hours', -23.6012, -46.7214, 'Residencial Vista Verde - Torre B', 'Dispositivo limitador de velocidade e freio de segurança acionado no teste')
  ON CONFLICT (id) DO UPDATE SET
    evento_id = EXCLUDED.evento_id,
    arquivo_url = EXCLUDED.arquivo_url,
    data_hora = EXCLUDED.data_hora,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    local = EXCLUDED.local,
    legenda = EXCLUDED.legenda;

END $$;
