import { Equipamento, Obra, Evento, Documento, AlertaConfig } from '@/types/prontuario'

export const DEFAULT_ALERTA_CONFIG: AlertaConfig = {
  limiarCriticoDias: 7,
  limiarAtencaoDias: 15,
  limiarModeradoDias: 30,
  intervaloPreventivaHoras: 250,
  intervaloPreventivaMeses: 3,
}

export const INITIAL_OBRAS: Obra[] = [
  {
    id: 'obr-1',
    nome: 'Residencial Vista Verde',
    cliente: 'Mendes & Cia Engenharia',
    endereco: 'Av. das Castanheiras, 1420 - Morumbi, São Paulo - SP',
    contato: '(11) 98765-4321 - Eng. Rodrigo Mendes',
    responsavelTecnico: 'AltGruas Gestão',
    dataInicio: '2023-08-15',
  },
  {
    id: 'obr-2',
    nome: 'Torre Comercial Aurora',
    cliente: 'Prisma Incorporadora',
    endereco: 'Rua Bela Cintra, 890 - Consolação, São Paulo - SP',
    contato: '(11) 97123-9988 - Arq. Luciana Ferraz',
    responsavelTecnico: 'AltGruas Gestão',
    dataInicio: '2023-11-01',
  },
  {
    id: 'obr-3',
    nome: 'Hospital Regional Sul',
    cliente: 'Delta Construções Civis',
    endereco: 'Av. Interlagos, 3500 - Campo Grande, São Paulo - SP',
    contato: '(11) 96452-1100 - Eng. Marcos Paulo',
    responsavelTecnico: 'Fernando Albuquerque (CREA-SP 489123)',
    dataInicio: '2024-01-20',
  },
]

export const INITIAL_EQUIPAMENTOS: Equipamento[] = [
  {
    id: 'eq-1',
    numeroSerie: 'LHB-2021-089',
    fabricante: 'Liebherr',
    modelo: '110 EC-B 6',
    tipo: 'grua_torre_fixa',
    capacidadeCarga: '6.000 kg (ponta 1.400 kg)',
    alturaMaxima: '48,5 m',
    anoFabricacao: 2021,
    status: 'em_obra',
    obraId: 'obr-1',
    responsavelTecnico: 'AltGruas Gestão',
    horasUso: 1480,
    dataAquisicao: '2021-03-10',
  },
  {
    id: 'eq-2',
    numeroSerie: 'POT-2020-044',
    fabricante: 'Potain',
    modelo: 'MDT 219 J10',
    tipo: 'grua_ascensional',
    capacidadeCarga: '10.000 kg (ponta 1.900 kg)',
    alturaMaxima: '65,0 m',
    anoFabricacao: 2020,
    status: 'em_obra',
    obraId: 'obr-2',
    responsavelTecnico: 'AltGruas Gestão',
    horasUso: 2150,
    dataAquisicao: '2020-07-22',
  },
  {
    id: 'eq-3',
    numeroSerie: 'ALM-2022-112',
    fabricante: 'Alemac',
    modelo: 'AV-400 Dupla Cabine',
    tipo: 'elevador_cremalheira',
    capacidadeCarga: '2.000 kg / 24 pessoas',
    alturaMaxima: '120,0 m',
    anoFabricacao: 2022,
    status: 'em_obra',
    obraId: 'obr-1',
    responsavelTecnico: 'AltGruas Gestão',
    horasUso: 980,
    dataAquisicao: '2022-02-15',
  },
  {
    id: 'eq-4',
    numeroSerie: 'GED-2021-305',
    fabricante: 'Geda',
    modelo: '500 Z/ZP',
    tipo: 'elevador_cremalheira',
    capacidadeCarga: '850 kg / 5 pessoas',
    alturaMaxima: '80,0 m',
    anoFabricacao: 2021,
    status: 'em_manutencao',
    obraId: 'obr-3',
    responsavelTecnico: 'Fernando Albuquerque',
    horasUso: 1720,
    dataAquisicao: '2021-09-05',
  },
  {
    id: 'eq-5',
    numeroSerie: 'TER-2019-018',
    fabricante: 'Terex Comedil',
    modelo: 'CTT 161A-8',
    tipo: 'grua_torre_fixa',
    capacidadeCarga: '8.000 kg (ponta 1.600 kg)',
    alturaMaxima: '54,0 m',
    anoFabricacao: 2019,
    status: 'em_obra',
    obraId: 'obr-3',
    responsavelTecnico: 'Fernando Albuquerque',
    horasUso: 3240,
    dataAquisicao: '2019-05-18',
  },
  {
    id: 'eq-6',
    numeroSerie: 'JAS-2023-007',
    fabricante: 'Jaso',
    modelo: 'J52NS',
    tipo: 'grua_torre_fixa',
    capacidadeCarga: '5.000 kg (ponta 1.100 kg)',
    alturaMaxima: '42,0 m',
    anoFabricacao: 2023,
    status: 'parado',
    obraId: 'obr-2',
    responsavelTecnico: 'AltGruas Gestão',
    horasUso: 410,
    dataAquisicao: '2023-04-12',
  },
]

// Calculando datas dinamicamente para manter os alertas consistentes com o dia de execução
const now = new Date()
const formatDateOffset = (days: number): string => {
  const d = new Date(now.getTime() + days * 86400000)
  return d.toISOString().split('T')[0]
}

export const INITIAL_DOCUMENTOS: Documento[] = [
  // eq-1: Liebherr
  {
    id: 'doc-1',
    equipamentoId: 'eq-1',
    tipo: 'manual',
    nomeArquivo: 'Manual_Operacao_Liebherr_110ECB.pdf',
    dataEmissao: '2021-03-10',
    validade: '2031-03-10',
    tamanho: '14.2 MB',
    numeroRegistro: 'MN-LHB-110-BR',
  },
  {
    id: 'doc-2',
    equipamentoId: 'eq-1',
    tipo: 'certificado_ensaio',
    nomeArquivo: 'Certificado_Ensaio_NDT_Cabos_LHB.pdf',
    dataEmissao: formatDateOffset(-350),
    validade: formatDateOffset(12), // VENCE EM 12 DIAS! (Alerta Âmbar)
    tamanho: '2.8 MB',
    numeroRegistro: 'NDT-2023-8891',
  },
  {
    id: 'doc-3',
    equipamentoId: 'eq-1',
    tipo: 'art',
    nomeArquivo: 'ART_Montagem_Operacao_LHB089.pdf',
    dataEmissao: '2023-08-20',
    validade: formatDateOffset(90),
    tamanho: '840 KB',
    numeroRegistro: 'ART-SP-2023-99412',
  },
  {
    id: 'doc-4',
    equipamentoId: 'eq-1',
    tipo: 'laudo',
    nomeArquivo: 'Laudo_Eletrico_Aterramento_NR10_NR18.pdf',
    dataEmissao: formatDateOffset(-180),
    validade: formatDateOffset(185),
    tamanho: '3.4 MB',
    numeroRegistro: 'LE-2023-401',
  },

  // eq-2: Potain
  {
    id: 'doc-5',
    equipamentoId: 'eq-2',
    tipo: 'manual',
    nomeArquivo: 'Manual_Potain_MDT219_J10_PT.pdf',
    dataEmissao: '2020-07-22',
    validade: '2030-07-22',
    tamanho: '18.9 MB',
    numeroRegistro: 'MN-POT-219-01',
  },
  {
    id: 'doc-6',
    equipamentoId: 'eq-2',
    tipo: 'laudo',
    nomeArquivo: 'Laudo_Estrutural_Telescopagem_NR18.pdf',
    dataEmissao: formatDateOffset(-368),
    validade: formatDateOffset(-3), // VENCIDO HÁ 3 DIAS! (Alerta Vermelho Crítico)
    tamanho: '5.1 MB',
    numeroRegistro: 'LAU-EST-2023-094',
  },
  {
    id: 'doc-7',
    equipamentoId: 'eq-2',
    tipo: 'art',
    nomeArquivo: 'ART_Ascensao_Predial_MDT219.pdf',
    dataEmissao: formatDateOffset(-120),
    validade: formatDateOffset(60),
    tamanho: '720 KB',
    numeroRegistro: 'ART-SP-2023-77112',
  },

  // eq-3: Alemac AV-400
  {
    id: 'doc-8',
    equipamentoId: 'eq-3',
    tipo: 'manual',
    nomeArquivo: 'Manual_Tecnico_Alemac_AV400.pdf',
    dataEmissao: '2022-02-15',
    validade: '2032-02-15',
    tamanho: '9.4 MB',
    numeroRegistro: 'ALM-DOC-400',
  },
  {
    id: 'doc-9',
    equipamentoId: 'eq-3',
    tipo: 'certificado_ensaio',
    nomeArquivo: 'Teste_Freio_Queda_Emergencia_NR18.pdf',
    dataEmissao: formatDateOffset(-80),
    validade: formatDateOffset(100),
    tamanho: '1.9 MB',
    numeroRegistro: 'TFQ-2024-0012',
  },

  // eq-4: Geda 500 Z
  {
    id: 'doc-10',
    equipamentoId: 'eq-4',
    tipo: 'laudo',
    nomeArquivo: 'Inspecao_Periodica_Cremalheira_Pinhao.pdf',
    dataEmissao: formatDateOffset(-182),
    validade: formatDateOffset(-1), // VENCIDO ONTEM!
    tamanho: '3.1 MB',
    numeroRegistro: 'INSP-GED-2023-55',
  },
  {
    id: 'doc-11',
    equipamentoId: 'eq-4',
    tipo: 'manual',
    nomeArquivo: 'Geda_500Z_Operating_Instructions_BR.pdf',
    dataEmissao: '2021-09-05',
    validade: '2031-09-05',
    tamanho: '11.0 MB',
  },

  // eq-5: Terex
  {
    id: 'doc-12',
    equipamentoId: 'eq-5',
    tipo: 'art',
    nomeArquivo: 'ART_Manutencao_Mecanica_Terex.pdf',
    dataEmissao: formatDateOffset(-300),
    validade: formatDateOffset(65),
    tamanho: '650 KB',
  },
]

export const INITIAL_EVENTOS: Evento[] = [
  // Eventos eq-1 (Liebherr)
  {
    id: 'evt-1',
    equipamentoId: 'eq-1',
    tipo: 'montagem',
    titulo: 'Montagem inicial da grua no canteiro',
    data: formatDateOffset(-280),
    descricao:
      'Montagem completa da base chumbada, 3 seções de mastro e lança de 50m com auxílio de guindaste rodoviário 120t.',
    tecnico: 'AltGruas Gestão',
    horasUso: 100,
    custo: 18500,
    providencias: 'Testes de carga com 6t a 15m e 1,4t na ponta homologados.',
    fotos: [
      {
        id: 'foto-1',
        url: 'https://img.usecurling.com/p/600/400?q=crane%20construction&dpr=1',
        legenda: 'Içamento da contra-lança e posicionamento dos contrapesos',
        dataHora: `${formatDateOffset(-280)} 10:45`,
        latitude: -23.6012,
        longitude: -46.7214,
        local: 'Residencial Vista Verde - Canteiro Central',
      },
      {
        id: 'foto-2',
        url: 'https://img.usecurling.com/p/600/400?q=tower%20crane%20assembly&dpr=1',
        legenda: 'Checagem de torque dos parafusos de união do mastro',
        dataHora: `${formatDateOffset(-280)} 15:20`,
        latitude: -23.6012,
        longitude: -46.7214,
        local: 'Residencial Vista Verde - Base Torre',
      },
    ],
  },
  {
    id: 'evt-2',
    equipamentoId: 'eq-1',
    tipo: 'preventiva',
    titulo: 'Manutenção preventiva — 500h',
    data: formatDateOffset(-190),
    descricao:
      'Revisão periódica de 500 horas de operação. Lubrificação geral da coroa de giro e troca de óleo do redutor.',
    tecnico: 'AltGruas Gestão',
    horasUso: 500,
    custo: 2400,
    pecas: [
      { nome: 'Óleo Sintético ISO VG 220 (20L)', quantidade: 1, valorUnitario: 850 },
      { nome: 'Graxa EP-2 Especial de Lítio (Balde 18kg)', quantidade: 1, valorUnitario: 650 },
      { nome: 'Kit de filtros respiradores', quantidade: 2, valorUnitario: 450 },
    ],
    fotos: [
      {
        id: 'foto-3',
        url: 'https://img.usecurling.com/p/600/400?q=industrial%20gears%20grease&dpr=1',
        legenda: 'Engraxamento dos dentes da coroa de giro',
        dataHora: `${formatDateOffset(-190)} 09:30`,
        latitude: -23.6012,
        longitude: -46.7214,
        local: 'Residencial Vista Verde - Coroa de Giro',
      },
    ],
  },
  {
    id: 'evt-3',
    equipamentoId: 'eq-1',
    tipo: 'preventiva',
    titulo: 'Manutenção preventiva — 1000h',
    data: formatDateOffset(-95),
    descricao:
      'Revisão de 1000 horas. Ajuste dos freios eletromagnéticos de giro e elevação, medição de desgaste de discos.',
    tecnico: 'AltGruas Gestão',
    horasUso: 1000,
    custo: 3800,
    pecas: [
      { nome: 'Pastilhas de freio de elevação', quantidade: 4, valorUnitario: 420 },
      { nome: 'Fluido e graxa de alta temperatura', quantidade: 2, valorUnitario: 350 },
    ],
  },
  {
    id: 'evt-4',
    equipamentoId: 'eq-1',
    tipo: 'inspecao',
    titulo: 'Inspeção não destrutiva (NDT) de cabos de aço',
    data: formatDateOffset(-35),
    descricao:
      'Inspeção magneto-indutiva nos cabos de elevação e translação do carrinho. Encontrada conformidade conforme ISO 4309.',
    tecnico: 'AltGruas Gestão',
    horasUso: 1320,
    custo: 4200,
  },
  {
    id: 'evt-5',
    equipamentoId: 'eq-1',
    tipo: 'preventiva',
    titulo: 'Manutenção preventiva programada — 1500h',
    data: formatDateOffset(-2),
    descricao:
      'Horímetro atual em 1480h (a 20h da meta de 1500h). Verificação preventiva dos fins de curso e anemômetro.',
    tecnico: 'AltGruas Gestão',
    horasUso: 1480,
    custo: 1200,
    fotos: [
      {
        id: 'foto-4',
        url: 'https://img.usecurling.com/p/600/400?q=anemometer%20crane&dpr=1',
        legenda: 'Calibração do sensor do anemômetro na ponta da torre',
        dataHora: `${formatDateOffset(-2)} 11:15`,
        latitude: -23.6012,
        longitude: -46.7214,
        local: 'Residencial Vista Verde - Topo da Torre',
      },
    ],
  },

  // Eventos eq-2 (Potain MDT 219)
  {
    id: 'evt-6',
    equipamentoId: 'eq-2',
    tipo: 'montagem',
    titulo: 'Telescopagem e ascensão hidráulica predial (Trecho 2)',
    data: formatDateOffset(-150),
    descricao:
      'Adição de 3 elementos de mastro com gaiola de ascensão para acompanhar a evolução do 18º para o 26º pavimento.',
    tecnico: 'AltGruas Gestão',
    horasUso: 1650,
    custo: 14500,
    fotos: [
      {
        id: 'foto-5',
        url: 'https://img.usecurling.com/p/600/400?q=tower%20crane%20skyscraper&dpr=1',
        legenda: 'Gaiola de ascensão operando no vão livre',
        dataHora: `${formatDateOffset(-150)} 14:00`,
        latitude: -23.5539,
        longitude: -46.6612,
        local: 'Torre Comercial Aurora - Laje do 22º Pavimento',
      },
    ],
  },
  {
    id: 'evt-7',
    equipamentoId: 'eq-2',
    tipo: 'avaria',
    titulo: 'Avaria no inversor de frequência de elevação',
    data: formatDateOffset(-45),
    descricao:
      'Disparo de sobrecorrente intermitente no inversor ATV71 Schneider sob cargas superiores a 4 toneladas.',
    tecnico: 'AltGruas Gestão',
    horasUso: 1980,
    custo: 8600,
    problema: 'Código de falha OCF (sobrecorrente) ao iniciar içamento em velocidade 2.',
    causa: 'Módulo IGBT com fuga térmica e termistores descalibrados por poeira condutiva.',
    solucao:
      'Substituição da placa de potência do inversor, limpeza com ar comprimido seco e reaperto do barramento CC.',
    providencias:
      'Vedação do painel elétrico com borracha neoprene nova e troca do filtro de exaustão.',
    pecas: [
      { nome: 'Módulo de Potência IGBT 150A 1200V', quantidade: 1, valorUnitario: 6800 },
      { nome: 'Kit Ventilação Forçada Painel', quantidade: 2, valorUnitario: 450 },
    ],
    fotos: [
      {
        id: 'foto-6',
        url: 'https://img.usecurling.com/p/600/400?q=electrical%20cabinet%20inverter&dpr=1',
        legenda: 'Painel elétrico principal com placa substituída',
        dataHora: `${formatDateOffset(-45)} 16:30`,
        latitude: -23.5539,
        longitude: -46.6612,
        local: 'Torre Comercial Aurora - Cabine Elétrica da Grua',
      },
    ],
  },
  {
    id: 'evt-8',
    equipamentoId: 'eq-2',
    tipo: 'troca_peca',
    titulo: 'Substituição do cabo de tração do carrinho de lança',
    data: formatDateOffset(-20),
    descricao:
      'Identificado rompimento de 4 arames em um passo no cabo de 10mm do trole durante ronda de rotina.',
    tecnico: 'AltGruas Gestão',
    horasUso: 2110,
    custo: 3400,
    pecas: [
      {
        nome: 'Cabo de Aço Galvanizado 10mm 6x36 WS Alma de Aço (140m)',
        quantidade: 1,
        valorUnitario: 2600,
      },
      { nome: 'Grampos pesados tipo Crosby 3/8"', quantidade: 6, valorUnitario: 50 },
    ],
  },

  // Eventos eq-3 (Alemac AV-400)
  {
    id: 'evt-9',
    equipamentoId: 'eq-3',
    tipo: 'inspecao',
    titulo: 'Teste dinâmico de freio de emergência tipo paraquedas',
    data: formatDateOffset(-80),
    descricao:
      'Ensaio de queda livre acionado com carga nominal de 2.000 kg. Travamento instantâneo a 1,8m de curso, dentro da norma NR-18.',
    tecnico: 'AltGruas Gestão',
    horasUso: 720,
    custo: 2800,
    fotos: [
      {
        id: 'foto-7',
        url: 'https://img.usecurling.com/p/600/400?q=construction%20hoist%20elevator&dpr=1',
        legenda: 'Dispositivo limitador de velocidade e freio de segurança acionado no teste',
        dataHora: `${formatDateOffset(-80)} 10:00`,
        latitude: -23.6012,
        longitude: -46.7214,
        local: 'Residencial Vista Verde - Torre B',
      },
    ],
  },
  {
    id: 'evt-10',
    equipamentoId: 'eq-3',
    tipo: 'preventiva',
    titulo: 'Lubrificação de cremalheira e guias da torre',
    data: formatDateOffset(-15),
    descricao:
      'Aplicação de lubrificante adesivo de alta pressão em toda extensão da cremalheira (90 metros instalados).',
    tecnico: 'AltGruas Gestão',
    horasUso: 940,
    custo: 1100,
    pecas: [
      {
        nome: 'Graxa Grafitada Adesiva para Cremalheira (Balde 20kg)',
        quantidade: 1,
        valorUnitario: 750,
      },
    ],
  },

  // Eventos eq-4 (Geda 500 Z)
  {
    id: 'evt-11',
    equipamentoId: 'eq-4',
    tipo: 'corretiva',
    titulo: 'Ruído excessivo e vibração no motoredutor de tração',
    data: formatDateOffset(-10),
    descricao:
      'Equipamento paralisado preventivamente para análise de folga axial no eixo do pinhão de ataque.',
    tecnico: 'Fernando Albuquerque',
    horasUso: 1720,
    custo: 5200,
    problema: 'Vibração severa durante a subida com carga acima de 500kg.',
    causa:
      'Desgaste acentuado dos rolamentos cônicos do redutor por deficiência de vedação do retentor.',
    solucao:
      'Desmontagem da unidade motriz no canteiro, envio para bancada da AltGruas para usinagem e troca do conjunto de rolamentos.',
    providencias:
      'Equipamento mantido em status "Em manutenção" até conclusão dos testes de bancada.',
    pecas: [
      { nome: 'Jogo de rolamentos de rolos cônicos SKF', quantidade: 2, valorUnitario: 980 },
      { nome: 'Retentor duplo lábio Viton', quantidade: 2, valorUnitario: 220 },
      { nome: 'Pinhão de tração módulo 6 usinado', quantidade: 1, valorUnitario: 2100 },
    ],
  },

  // Eventos eq-5 (Terex)
  {
    id: 'evt-12',
    equipamentoId: 'eq-5',
    tipo: 'preventiva',
    titulo: 'Revisão geral de 3000 horas',
    data: formatDateOffset(-110),
    descricao:
      'Checagem estrutural completa por ultrassom nos pinos de articulação da torre e lança.',
    tecnico: 'Fernando Albuquerque',
    horasUso: 3000,
    custo: 7800,
  },
  {
    id: 'evt-13',
    equipamentoId: 'eq-5',
    tipo: 'laudo',
    titulo: 'Emissão de Laudo Técnico Periódico NR-18 / NR-35',
    data: formatDateOffset(-75),
    descricao:
      'Inspeção anual com emissão de parecer favorável à operação continuada da grua Terex.',
    tecnico: 'Fernando Albuquerque',
    horasUso: 3120,
    custo: 3500,
  },

  // Eventos eq-6 (Jaso)
  {
    id: 'evt-14',
    equipamentoId: 'eq-6',
    tipo: 'montagem',
    titulo: 'Desmobilização e estocagem temporária',
    data: formatDateOffset(-60),
    descricao:
      'Desmontagem da grua após conclusão da fase de estrutura da Torre Aurora. Módulos guardados no pátio anexo aguardando liberação de novo contrato.',
    tecnico: 'AltGruas Gestão',
    horasUso: 410,
    custo: 12000,
  },
]
