import { TipoRegistroNeRo } from '@/types/prontuario'
import {
  CHECKLIST_GRUA_TORRE_FIXA,
  CHECKLIST_GRUA_ASCENSIONAL,
  CHECKLIST_ELEVADOR_CREMALHEIRA,
  ItemChecklistTemplate,
} from '@/data/checklistsNR'

export interface CampoReferenciaModelo {
  nome: string
  tipo: 'texto' | 'selecao' | 'data' | 'foto' | 'checklist' | 'assinatura' | 'numero'
  obrigatorio: boolean
  descricao: string
  exemplo?: string
}

export interface PassoOperacionalModelo {
  ordem: number
  titulo: string
  descricao: string
}

export interface ModeloRegistroNeRoInfo {
  id: string
  tipoRegistro: TipoRegistroNeRo
  titulo: string
  subtitulo: string
  normasAplicaveis: string[]
  finalidade: string
  quemExecuta: string
  quandoExecutar: string
  orientacaoTecnica: string
  passosOperacionais: PassoOperacionalModelo[]
  camposPrincipais: CampoReferenciaModelo[]
  modelosChecklistPorTipo?: {
    tipoEquipamentoLabel: string
    descricao: string
    itens: ItemChecklistTemplate[]
  }[]
  observacoesGovernanca: string
}

export const MODELOS_REGISTRO_NERO: Record<string, ModeloRegistroNeRoInfo> = {
  'checklist-pre-operacao': {
    id: 'checklist-pre-operacao',
    tipoRegistro: 'Checklist pré-operação',
    titulo: 'Modelo de Referência — Checklist Pré-Operação Diário',
    subtitulo:
      'Verificação operacional e visual obrigatória antes do início de qualquer ciclo de trabalho',
    normasAplicaveis: [
      'NR-18.10 (Gruas)',
      'NR-18.11 (Elevadores)',
      'NR-35 (Trabalho em Altura)',
      'ABNT NBR ISO 4309',
    ],
    finalidade:
      'Garantir a verificação sistemática dos dispositivos de segurança, freios, cabos de aço, estruturas e limites operacionais antes que o equipamento entre em carga, servindo como apoio à rastreabilidade preventiva do canteiro.',
    quemExecuta: 'Operador qualificado / habilitado, sinaleiro-amarrador com supervisão técnica',
    quandoExecutar:
      'Diariamente antes do início de cada turno de trabalho ou após qualquer interrupção prolongada',
    orientacaoTecnica:
      'Caso qualquer item crítico (fim de curso, freio, célula de carga, trava do gancho ou anemômetro) apresente não-conformidade, a operação não deve ser iniciada. O apontamento gera rastreabilidade imediata para a gestão técnica.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Inspeção Visual da Base e Estrutura',
        descricao:
          'Verificar chumbadores, lastros, folgas, deformações aparentes e aterramento SPDA.',
      },
      {
        ordem: 2,
        titulo: 'Verificação dos Mecanismos e Cabos',
        descricao:
          'Examinar cabo de elevação e translação, guias, roletes, lubrificação e ganchos com travas operantes.',
      },
      {
        ordem: 3,
        titulo: 'Teste dos Dispositivos de Segurança sem Carga',
        descricao:
          'Acionar limites de fim de curso superior/inferior, carrinho, giro e corte de emergência.',
      },
      {
        ordem: 4,
        titulo: 'Conferência de Instrumentos e Condições Climáticas',
        descricao:
          'Consultar anemômetro (limite operacional conforme manual), iluminação noturna e rádio de comunicação.',
      },
      {
        ordem: 5,
        titulo: 'Formalização e Registro de Anomalias',
        descricao:
          'Registrar observações no diário técnico, assinando o termo de verificação pré-operacional.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Identificação do Equipamento e Horímetro',
        tipo: 'numero',
        obrigatorio: true,
        descricao: 'Número de série, fabricante, modelo e horímetro de início do turno',
        exemplo: 'Grua Torre Fixa Nº 004 — Horímetro 1.240h',
      },
      {
        nome: 'Itens Normativos NR-18 / NR-35',
        tipo: 'checklist',
        obrigatorio: true,
        descricao:
          'Avaliação de cada item como Conforme, Não Conforme ou N/A com observação técnica',
      },
      {
        nome: 'Condições Climáticas e Velocidade do Vento',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Leitura do anemômetro em km/h e condição de visibilidade na torre',
        exemplo: 'Vento 18 km/h, céu limpo, visibilidade ampla',
      },
      {
        nome: 'Responsável pela Verificação',
        tipo: 'assinatura',
        obrigatorio: true,
        descricao: 'Nome e identificação do operador responsável pelo checklist diário',
      },
    ],
    modelosChecklistPorTipo: [
      {
        tipoEquipamentoLabel: 'Grua de Torre Fixa',
        descricao:
          'Checklist completo com 17 itens normativos agrupados por 6 categorias técnicas (NR-18.10 e NR-35)',
        itens: CHECKLIST_GRUA_TORRE_FIXA,
      },
      {
        tipoEquipamentoLabel: 'Grua Ascensional',
        descricao:
          'Itens de torre fixa acrescidos de gravatas estruturais nas lajes e pistão hidráulico de telescopagem',
        itens: CHECKLIST_GRUA_ASCENSIONAL,
      },
      {
        tipoEquipamentoLabel: 'Elevador de Cremalheira',
        descricao:
          'Checklist de 17 itens normativos cobrindo freio paraquedas, portas intertravadas, pinhão e cremalheira (NR-18.11)',
        itens: CHECKLIST_ELEVADOR_CREMALHEIRA,
      },
    ],
    observacoesGovernanca:
      'Registros de checklist devem ser mantidos à disposição da fiscalização do trabalho e do responsável técnico da obra, integrando a ficha histórica do equipamento.',
  },

  inspecao: {
    id: 'inspecao',
    tipoRegistro: 'Inspeção',
    titulo: 'Modelo de Referência — Inspeção Periódica / Componente',
    subtitulo: 'Exame técnico detalhado de integridade mecânica, elétrica e estrutural',
    normasAplicaveis: ['NR-18.10.1', 'NR-18.10.7', 'NR-12', 'ABNT NBR 14768', 'ABNT NBR ISO 4309'],
    finalidade:
      'Realizar avaliação técnica periódica (semanal, mensal ou trimestral) do estado de conservação de componentes críticos: cabos de aço, polias, redutores, pinos mestres, chumbadores e sistemas elétricos.',
    quemExecuta:
      'Técnico Especialista em Manutenção, Engenheiro Mecânico ou Inspetor de Equipamentos de Guindar',
    quandoExecutar:
      'Conforme plano de manutenção preventiva ou após eventos atípicos (sobrecarga, tempestade, colisão)',
    orientacaoTecnica:
      'Medições dimensionais (desgaste de cabos, folga de dentes na cremalheira, espessura residual de lonas de freio) devem ser registradas quantitativamente com instrumentos calibrados.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Planejamento e Liberação de Acesso Seguro',
        descricao:
          'Isolar raio de giro, aplicar Lockout/Tagout (LOTO) no quadro elétrico e ancorar linha de vida.',
      },
      {
        ordem: 2,
        titulo: 'Inspeção Dimensional e Estrutural',
        descricao:
          'Medir diâmetro do cabo de aço, avaliar desgaste de canaletas e testar torque de parafusos calibrados.',
      },
      {
        ordem: 3,
        titulo: 'Exame dos Circuitos de Controle e Travamento',
        descricao:
          'Conferir relés térmicos, botões de emergência, chaves fim de curso e anemômetro.',
      },
      {
        ordem: 4,
        titulo: 'Emissão do Parecer Técnico de Inspeção',
        descricao:
          'Classificar itens como Aprovado, Observação Monitorada ou Intervenção Necessária.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Componente / Subsistema Inspecionado',
        tipo: 'texto',
        obrigatorio: true,
        descricao:
          'Parte específica da máquina avaliada (ex: moitão, redutor de giro, freio eletromotor)',
      },
      {
        nome: 'Critério Normativo e Medições Físicas',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Valores medidos versus limites de descarte do fabricante',
      },
      {
        nome: 'Evidências Fotográficas do Estado Físico',
        tipo: 'foto',
        obrigatorio: false,
        descricao:
          'Fotos de pontos de corrosão, desgaste de dentes ou trincas para acompanhamento histórico',
      },
      {
        nome: 'Parecer do Responsável Técnico',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Conclusão técnica da inspeção com recomendações de prazo para reavaliação',
      },
    ],
    modelosChecklistPorTipo: [
      {
        tipoEquipamentoLabel: 'Itens Normativos de Inspeção em Gruas',
        descricao:
          'Matriz de verificação periódica de componentes estruturais, cabos e dispositivos',
        itens: CHECKLIST_GRUA_TORRE_FIXA,
      },
      {
        tipoEquipamentoLabel: 'Itens Normativos de Inspeção em Cremalheira',
        descricao: 'Matriz periódica de inspeção de freio paraquedas, roletes e ancoragens',
        itens: CHECKLIST_ELEVADOR_CREMALHEIRA,
      },
    ],
    observacoesGovernanca:
      'Laudos de inspeção estrutural e ensaios não-destrutivos (líquido penetrante, partículas magnéticas) devem ser anexados à ficha técnica do equipamento com ART correspondente.',
  },

  'ocorrencia-anomalia': {
    id: 'ocorrencia-anomalia',
    tipoRegistro: 'Ocorrência/anomalia',
    titulo: 'Modelo de Referência — Ocorrência / Anomalia / Quase-Acidente',
    subtitulo:
      'Comunicação imediata de desvio, defeito operacional ou situação de risco imprevista',
    normasAplicaveis: ['NR-18.10', 'NR-01 (GRO/PGR)', 'NR-35', 'Protocolo NeRo de Prevenção'],
    finalidade:
      'Registrar anomalias mecânicas, quase-acidentes, interferências com redes elétricas, rajadas de vento acima do limite ou interrupções forçadas de operação para análise de causa-raiz e bloqueio imediato do risco.',
    quemExecuta:
      'Operador, Sinaleiro, Técnico de Manutenção, Técnico de Diagnóstico, SST ou Gestor da Obra',
    quandoExecutar:
      'Imediatamente após a constatação de qualquer comportamento anormal do equipamento ou canteiro',
    orientacaoTecnica:
      'Quando a anomalia envolver risco à vida ou à estabilidade estrutural, a operação DEVE ser paralisada preventivamente. O registro documental resguarda a equipe e documenta a determinação técnica de parada.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Paralisação Preventiva e Comunicação Verbal',
        descricao:
          'Cessar movimentos, posicionar lança em catavento/veleta se aplicável e avisar a coordenação.',
      },
      {
        ordem: 2,
        titulo: 'Isolamento Físico da Área de Influência',
        descricao:
          'Delimitar o perímetro abaixo do equipamento para evitar circulação de pessoas não autorizadas.',
      },
      {
        ordem: 3,
        titulo: 'Preenchimento do Registro de Anomalia',
        descricao:
          'Descrever sintoma exato, horário, velocidade de vento e condições no instante do evento.',
      },
      {
        ordem: 4,
        titulo: 'Determinação do Responsável pela Interrupção',
        descricao:
          'Identificar formalmente quem determinou a paralisação e quais as providências emergenciais adotadas.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Descrição Clara da Anomalia / Quase-Acidente',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Relato circunstanciado do fato ocorrido no canteiro',
        exemplo:
          'Lança oscilou bruscamente sob rajada de vento estimada em 65 km/h com alarme sonoro atuado.',
      },
      {
        nome: 'Operação Interrompida? (Sim / Não)',
        tipo: 'selecao',
        obrigatorio: true,
        descricao: 'Indicação se o equipamento foi desligado/bloqueado preventivamente',
      },
      {
        nome: 'Responsável e Papel pela Interrupção',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Nome e função de quem determinou a paralisação dos trabalhos',
      },
      {
        nome: 'Providências Imediatas Adotadas',
        tipo: 'texto',
        obrigatorio: true,
        descricao:
          'Ações de contingência (isolamento de raio de giro, trava elétrica LOTO, aviso ao engenheiro)',
      },
    ],
    observacoesGovernanca:
      'Ocorrências registradas alimentam o Programa de Gerenciamento de Riscos (PGR) da construtora e a matriz de lições aprendidas AltGruas.',
  },

  manutencao: {
    id: 'manutencao',
    tipoRegistro: 'Manutenção',
    titulo: 'Modelo de Referência — Ordem de Serviço de Manutenção',
    subtitulo: 'Execução de manutenção preventiva, corretiva ou substituição de componentes',
    normasAplicaveis: ['NR-18.10.16', 'NR-12', 'Manuais Técnicos do Fabricante'],
    finalidade:
      'Documentar intervenções técnicas de substituição de peças, regulagens de freio, lubrificação de engrenagens, reparo de painéis elétricos e alinhamento mecânico, mantendo o histórico de vida útil da máquina.',
    quemExecuta: 'Técnico Especialista em Manutenção AltGruas / Engenheiro Mecânico credenciado',
    quandoExecutar:
      'Preventivamente a cada intervalo de horímetro (250h, 500h, 1000h) ou corretivamente sob demanda',
    orientacaoTecnica:
      'A substituição de cabos de aço, pinos estruturais ou motoredutores exige registro detalhado do número de lote, certificado do fabricante e teste de validação sob carga controlada.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Abertura da Ordem de Serviço e Bloqueio de Energia',
        descricao:
          'Aplicar cadeado e etiqueta LOTO no painel principal; isolar a área de trabalho.',
      },
      {
        ordem: 2,
        titulo: 'Diagnóstico da Falha e Desmontagem Controlada',
        descricao: 'Investigar causa-raiz mecânica/elétrica antes de substituir componentes.',
      },
      {
        ordem: 3,
        titulo: 'Substituição e Aplicação de Peças Originais',
        descricao:
          'Instalar itens com especificações nominais idênticas às aprovadas pelo fabricante.',
      },
      {
        ordem: 4,
        titulo: 'Testes Funcionais e Ajustes Operacionais',
        descricao:
          'Testar freios, engrenamento, correntes de motor e dispositivos de fim de curso.',
      },
      {
        ordem: 5,
        titulo: 'Fechamento da O.S. e Devolução para Operação',
        descricao:
          'Assinar termo de liberação mecânica indicando horímetro final e custos de insumos.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Tipo de Manutenção',
        tipo: 'selecao',
        obrigatorio: true,
        descricao:
          'Preventiva periódica, corretiva emergencial ou substituição de peças de desgaste',
      },
      {
        nome: 'Horímetro Atual do Equipamento',
        tipo: 'numero',
        obrigatorio: true,
        descricao: 'Horímetro exato no início da intervenção',
      },
      {
        nome: 'Relação de Peças Substituídas',
        tipo: 'texto',
        obrigatorio: false,
        descricao:
          'Descrição, código do item, quantidade e valor para controle de custos de manutenção',
      },
      {
        nome: 'Diagnóstico de Causa e Solução Aplicada',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Origem do desgaste/falha e procedimento técnico executado para saná-lo',
      },
    ],
    observacoesGovernanca:
      'A manutenção é atribuição do Técnico Especialista em Manutenção. Técnicos de Diagnóstico e Avaliação de Risco atuam na auditoria, não na execução física.',
  },

  'entrega-tecnica': {
    id: 'entrega-tecnica',
    tipoRegistro: 'Entrega técnica',
    titulo: 'Modelo de Referência — Termo de Entrega Técnica e Liberação',
    subtitulo: 'Liberação formal do equipamento após montagem, ascensão ou grande intervenção',
    normasAplicaveis: ['NR-18.10.1', 'NR-18.10.3', 'NR-18.11.5', 'Resolução CONFEA 1.025 (ART)'],
    finalidade:
      'Formalizar a entrega do equipamento apto a operar, com verificação de prumo, ancoragens, testes de carga, calibração de células de carga e treinamento operacional do cliente.',
    quemExecuta: 'Engenheiro Mecânico Responsável Técnico AltGruas e Gestor de Canteiro',
    quandoExecutar:
      'Após conclusão de montagem inicial, telescopagem/ascensão, troca de cabos de aço ou reforma estrutural',
    orientacaoTecnica:
      'O app atua como apoio à rastreabilidade e organização de controles; a liberação definitiva e a autorização de uso dependem de profissional legalmente habilitado com ART recolhida.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Conferência de Projeto de Montagem / Ancoragem',
        descricao:
          'Validar memória de cálculo de fundações, gravatas prediais e prumo com teodolito/nível óptico.',
      },
      {
        ordem: 2,
        titulo: 'Ensaio de Carga Estática e Dinâmica',
        descricao:
          'Aplicar sobrecarga controlada (10% a 25% conforme fabricante) para validar freios e célula.',
      },
      {
        ordem: 3,
        titulo: 'Teste de Queda do Elevador (se aplicável)',
        descricao:
          'Disparo controlado do freio centrífugo de emergência (laudo com validade de 90 dias).',
      },
      {
        ordem: 4,
        titulo: 'Treinamento de Passagem e Assinatura do Termo',
        descricao:
          'Entrega de chave, manual, checklist diário e colheita de assinaturas das partes envolvidas.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Número da ART (Anotação de Responsabilidade Técnica)',
        tipo: 'texto',
        obrigatorio: true,
        descricao:
          'Registro formal perante o CREA da responsabilidade mecânica de montagem/liberação',
      },
      {
        nome: 'Altura Livre / Comprimento de Lança Homologados',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Configuração física liberada para operação nesta fase da obra',
      },
      {
        nome: 'Laudo de Teste de Carga Anexo',
        tipo: 'foto',
        obrigatorio: true,
        descricao: 'Documento assinado com os pesos de teste aplicados e tempo de sustentação',
      },
      {
        nome: 'Responsável Técnico e Engenheiro da Obra',
        tipo: 'assinatura',
        obrigatorio: true,
        descricao: 'Assinaturas conjuntas liberando o início dos içamentos',
      },
    ],
    observacoesGovernanca:
      'Nenhum equipamento deve ser operado pela construtora sem o respectivo termo de entrega técnica devidamente formalizado e arquivado na ficha técnica.',
  },

  'evento-de-frota': {
    id: 'evento-de-frota',
    tipoRegistro: 'Evento de frota',
    titulo: 'Modelo de Referência — Evento de Frota (Montagem / Ascensão / Parada)',
    subtitulo: 'Movimentações estruturais de grande porte no ciclo de vida da máquina',
    normasAplicaveis: ['NR-18.10.2', 'NR-18.10.5', 'NR-35'],
    finalidade:
      'Registrar marcos operacionais do equipamento: chegada na obra, montagem inicial de base, ascensões periódicas (telescopagem), desmontagem e paradas de longo período.',
    quemExecuta: 'Equipe de Montagem AltGruas liderada por Encarregado Técnico e Rigger',
    quandoExecutar:
      'A cada etapa de evolução da altura da edificação ou desmobilização do canteiro',
    orientacaoTecnica:
      'Durante a telescopagem e montagem de módulos de torre, o acesso à torre é restrito estritamente aos montadores capacitados em NR-35. Todas as ferramentas manuais devem possuir amarração antiqueda.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Briefing de Segurança e Análise Preliminar de Risco',
        descricao:
          'Alinhamento dos papéis, vento máximo admissível para montagem e isolamento de trânsito.',
      },
      {
        ordem: 2,
        titulo: 'Fixação e Nivelamento da Estrutura',
        descricao:
          'Aperto calibrado de parafusos 8.8 / 10.9 e colocação de cupilhas de segurança em pinos.',
      },
      {
        ordem: 3,
        titulo: 'Operação da Gaiola / Pistão de Ascensão',
        descricao: 'Introdução sequencial de módulos com verificação contínua das garras de apoio.',
      },
      {
        ordem: 4,
        titulo: 'Fixação das Gravatas Estruturais nos Pavimentos',
        descricao:
          'Ajuste de esticadores e cunhas nas lajes receptoras conforme projeto do calculista.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Tipo de Evento Estrutural',
        tipo: 'selecao',
        obrigatorio: true,
        descricao: 'Montagem inicial, ascensão (telescopagem), desmontagem parcial ou total',
      },
      {
        nome: 'Altura Anterior versus Nova Altura Sob Gancho',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Evolução métrica da torre após a intervenção',
      },
      {
        nome: 'Nº do Pavimento de Ancoragem Atual',
        tipo: 'numero',
        obrigatorio: false,
        descricao: 'Andar do edifício onde a gravata/ancoragem foi instalada',
      },
      {
        nome: 'Equipe de Montagem Envolvida',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Relação nominal dos técnicos participantes da manobra estrutural',
      },
    ],
    observacoesGovernanca:
      'Eventos de frota alteram dados dinâmicos da ficha técnica (altura total, número de amarrações e histórico da máquina).',
  },

  'orientacao-treinamento': {
    id: 'orientacao-treinamento',
    tipoRegistro: 'Orientação/treinamento',
    titulo: 'Modelo de Referência — Orientação e Treinamento (Briefing)',
    subtitulo:
      'Registro de instruções técnicas, alinhamentos diários de segurança e DDS operacional',
    normasAplicaveis: ['NR-18.10.1', 'NR-01.7', 'NR-35.3'],
    finalidade:
      'Comprovar a capacitação, briefings de içamento e alinhamento de procedimentos entre operador, sinaleiro-amarrador e equipe de canteiro, assegurando comunicação clara por rádio e sinais gestuais padronizados.',
    quemExecuta:
      'Instrutor Técnico AltGruas, Engenheiro de Segurança, Gestor de SST ou Encarregado',
    quandoExecutar:
      'Na admissão/início de operação de um operador, antes de manobras não-rotineiras ou reciclagem periódica',
    orientacaoTecnica:
      'Garantir que a comunicação por rádio seja privativa no canal da grua e que os sinais manuais sigam a tabela da ABNT NBR 11436.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Definição do Tema Técnico / Procedimental',
        descricao:
          'Ex: amarrar cargas especiais, limite de vento, uso de rádio e pontos cegos da obra.',
      },
      {
        ordem: 2,
        titulo: 'Apresentação do Procedimento Operacional Padrão (POP)',
        descricao:
          'Discutir o POP NeRo correspondente à atividade prevista e os riscos associados.',
      },
      {
        ordem: 3,
        titulo: 'Alinhamento dos Papéis de Emergência',
        descricao:
          'Orientar protocolo em caso de pane elétrica, vento súbito ou perda de visão da carga.',
      },
      {
        ordem: 4,
        titulo: 'Lista de Presença e Assinatura dos Participantes',
        descricao: 'Formalizar a lista com CPF, função e assinatura de cada colaborador orientado.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Tema Abordado / Conteúdo Programático',
        tipo: 'texto',
        obrigatorio: true,
        descricao:
          'Descrição dos assuntos instruídos (ex: Procedimento para içamento de caçamba de concreto)',
      },
      {
        nome: 'Carga Horária e Data da Sessão',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Duração do briefing ou treinamento ministrado',
      },
      {
        nome: 'Relação de Participantes (Nomes e Funções)',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Operadores, sinaleiros, encarregados e ajudantes orientados',
      },
      {
        nome: 'POP NeRo Vinculado ao Alinhamento',
        tipo: 'texto',
        obrigatorio: false,
        descricao: 'Código do procedimento operacional trabalhado no treinamento',
      },
    ],
    observacoesGovernanca:
      'Comprovantes de orientação técnica integram o dossiê de capacitação obrigatório exigido por auditorias de SST e fiscalizações trabalhistas.',
  },

  'permissao-analise': {
    id: 'permissao-analise',
    tipoRegistro: 'Permissão/análise',
    titulo: 'Modelo de Referência — Permissão de Trabalho (PT) e Plano de Carga',
    subtitulo: 'Liberação formal para operações críticas, não-rotineiras e içamentos especiais',
    normasAplicaveis: ['NR-18.10.1', 'NR-35.4.3', 'ABNT NBR 14768'],
    finalidade:
      'Avaliar antecipadamente os riscos de içamentos críticos (cargas no limite da tabela, peças indivisíveis volumosas, proximidade de redes elétricas, tandem de duas gruas ou operação às cegas) mediante plano de rigging.',
    quemExecuta: 'Rigger credenciado, Engenheiro Mecânico / Civil e Responsável de SST da obra',
    quandoExecutar:
      'Antes de qualquer movimentação de carga que exceda parâmetros rotineiros do canteiro',
    orientacaoTecnica:
      'O Plano de Carga deve detalhar o peso exato da peça com acessórios, raio de içamento inicial e final, percentual de capacidade nominal utilizada e folga livre dos obstáculos circundantes.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Elaboração e Assinatura do Plano de Rigging / Carga',
        descricao:
          'Calcular capacidades, ângulos das lingas de cabo de aço e esforço nas sapatas/base.',
      },
      {
        ordem: 2,
        titulo: 'Inspeção Especial de Acessórios de Içamento',
        descricao:
          'Conferir cintas tubulares, manilhas e balancins com identificação de capacidade legível.',
      },
      {
        ordem: 3,
        titulo: 'Emissão da Permissão de Trabalho (PT)',
        descricao:
          'Preenchimento do formulário com validade por turno e liberação do SST e da produção.',
      },
      {
        ordem: 4,
        titulo: 'Içamento Assistido com Rádio Exclusivo',
        descricao:
          'Execução sob comando único do sinaleiro líder e supervisão do engenheiro de campo.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Número da Permissão de Trabalho (PT)',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Identificador único da liberação diária/por ciclo',
      },
      {
        nome: 'Peso Real da Carga e Raio Máximo de Alcance',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Ex: Peça pré-moldada 4.200 kg a 28 metros de raio (utilização 82% da tabela)',
      },
      {
        nome: 'Condições Especiais de Interrupção',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Limite máximo de vento para o içamento e interferências isoladas',
      },
      {
        nome: 'Assinaturas de Liberação (Engenheiro, SST e Operador)',
        tipo: 'assinatura',
        obrigatorio: true,
        descricao: 'Validação tríplice formal de segurança antes do içamento',
      },
    ],
    observacoesGovernanca:
      'Içamentos de alto risco sem Plano de Carga formal violam a NR-18 e ensejam embargo imediato por risco grave e iminente.',
  },

  'desvio-plano-de-acao': {
    id: 'desvio-plano-de-acao',
    tipoRegistro: 'Desvio/plano de ação',
    titulo: 'Modelo de Referência — Registro de Desvio e Plano de Ação 5W2H',
    subtitulo: 'Tratamento estruturado de não-conformidade técnica ou operacional',
    normasAplicaveis: [
      'NR-01 (GRO/PGR)',
      'NR-18',
      'ISO 45001',
      'Protocolo NeRo de Melhoria Contínua',
    ],
    finalidade:
      'Registrar não-conformidades detectadas em auditorias, inspeções ou checklists e estabelecer plano de ação corretivo com responsáveis, prazos de solução e evidências de encerramento.',
    quemExecuta:
      'Técnico de diagnóstico e avaliação de risco, Representante legal, Administrador ou Técnico de segurança do trabalho',
    quandoExecutar:
      'Sempre que uma inspeção ou checklist apontar item não-conforme com prazo de adequação',
    orientacaoTecnica:
      'O fechamento do plano de ação deve conter evidência fotográfica ou documental atestando que a condição insegura foi plenamente mitigada.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Identificação e Caracterização do Desvio',
        descricao:
          'Descrever a não-conformidade citando o item normativo ou procedimento POP descumprido.',
      },
      {
        ordem: 2,
        titulo: 'Classificação de Severidade e Risco',
        descricao:
          'Definir criticidade (baixa, média, alta ou crítica) e se há necessidade de paralisação.',
      },
      {
        ordem: 3,
        titulo: 'Elaboração das Ações Corretivas e Preventivas (5W2H)',
        descricao: 'O que será feito, quem executará, qual o prazo limite e recurso necessário.',
      },
      {
        ordem: 4,
        titulo: 'Acompanhamento e Encerramento Formal',
        descricao:
          'Validação pelo auditor / técnico de diagnóstico da eficácia da medida corretiva adotada.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Descrição do Desvio / Não Conformidade',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Situação encontrada em desacordo com as diretrizes do fabricante ou NR-18',
      },
      {
        nome: 'Ação Corretiva Exigida',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Medida técnica necessária para restabelecer a conformidade do equipamento',
      },
      {
        nome: 'Responsável Designado e Prazo Limite',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Nome de quem resolverá a pendência e data fatal para entrega',
      },
      {
        nome: 'Status e Comprovação de Encerramento',
        tipo: 'selecao',
        obrigatorio: true,
        descricao: 'Pendente, Em Andamento, Concluído ou Validado pelo Diagnóstico NeRo',
      },
    ],
    observacoesGovernanca:
      'Técnicos de Diagnóstico e Avaliação de Risco possuem papel essencial nesta modalidade, auditando os desvios e recomendando as ações mitigadoras cabíveis.',
  },

  prontuario: {
    id: 'prontuario',
    tipoRegistro: 'Prontuário',
    titulo: 'Modelo de Referência — Ficha Técnica e Dossiê Documental',
    subtitulo: 'Documentação legal permanente, laudos, manuais e histórico cadastral da máquina',
    normasAplicaveis: ['NR-18.10.1', 'NR-18.10.22', 'NR-12', 'Portaria MTP 4.219'],
    finalidade:
      'Centralizar todos os documentos técnicos obrigatórios da máquina e do operador: manual em português, laudos estruturais, certificados de ensaio de cabos de aço, diagrama elétrico, notas fiscais e ARTs vigentes.',
    quemExecuta: 'Administrador AltGruas, Representante legal e Engenheiro',
    quandoExecutar:
      'Na aquisição do ativo, mobilização na obra, renovação anual de laudos ou contratação de operador',
    orientacaoTecnica:
      'Nota terminológica de projeto: no AltGruas Control a ficha do equipamento substitui o antigo termo "prontuário". Todos os anexos devem ser armazenados em formato digital acessível e auditável.',
    passosOperacionais: [
      {
        ordem: 1,
        titulo: 'Cadastro Cadastral das Especificações do Fabricante',
        descricao:
          'Lança máxima, contra-lança, carga de ponta, carga máxima, velocidade de içamento e potência.',
      },
      {
        ordem: 2,
        titulo: 'Upload de Documentos Obrigatórios em PDF',
        descricao:
          'Manual de operação, catálogo de peças, diagrama elétrico e diagrama de forças de fundação.',
      },
      {
        ordem: 3,
        titulo: 'Controle de Vencimento de Laudos e ARTs',
        descricao:
          'Monitorar prazos de validade do laudo estrutural, aterramento SPDA e teste de freio paraquedas.',
      },
      {
        ordem: 4,
        titulo: 'Dossiê do Operador / Qualificação',
        descricao:
          'Certificados NR-18, NR-35, CSO, ASO de aptidão para trabalho em altura e CBO de operador.',
      },
    ],
    camposPrincipais: [
      {
        nome: 'Documento / Tipo de Anexo Técnico',
        tipo: 'selecao',
        obrigatorio: true,
        descricao:
          'Manual, laudo pericial, ART, certificado de calibração ou comprovante de aterramento',
      },
      {
        nome: 'Data de Emissão e Vigência / Validade',
        tipo: 'data',
        obrigatorio: true,
        descricao: 'Controle de vencimento para evitar operação com documento vencido na obra',
      },
      {
        nome: 'Arquivo PDF Oficial Vinculado',
        tipo: 'foto',
        obrigatorio: true,
        descricao: 'Cópia digitalizada do documento assinado pelo responsável técnico',
      },
      {
        nome: 'Registro Profissional do Responsável (CREA/CFT)',
        tipo: 'texto',
        obrigatorio: true,
        descricao: 'Identificação do profissional habilitado emissor do laudo',
      },
    ],
    observacoesGovernanca:
      'A ficha técnica digital do equipamento deve ser apresentada à fiscalização do Ministério do Trabalho quando solicitada no canteiro de obras.',
  },
}

/**
 * Mapeia qualquer variação de string do tipo de registro NeRo para o identificador correspondente
 */
export function normalizarTipoRegistroSlug(tipoRegistro: string): string {
  const t = tipoRegistro.toLowerCase().trim()
  if (t.includes('checklist')) return 'checklist-pre-operacao'
  if (t.includes('inspeção') || t.includes('inspecao')) return 'inspecao'
  if (t.includes('ocorrência') || t.includes('ocorrencia') || t.includes('anomalia'))
    return 'ocorrencia-anomalia'
  if (t.includes('manutenção') || t.includes('manutencao')) return 'manutencao'
  if (t.includes('entrega')) return 'entrega-tecnica'
  if (t.includes('frota')) return 'evento-de-frota'
  if (t.includes('orientação') || t.includes('orientacao') || t.includes('treinamento'))
    return 'orientacao-treinamento'
  if (
    t.includes('permissão') ||
    t.includes('permissao') ||
    t.includes('análise') ||
    t.includes('analise')
  )
    return 'permissao-analise'
  if (t.includes('desvio') || t.includes('plano')) return 'desvio-plano-de-acao'
  if (t.includes('prontuário') || t.includes('prontuario')) return 'prontuario'
  return 'checklist-pre-operacao'
}

/**
 * Retorna o modelo completo a partir do nome ou slug do tipo de registro
 */
export function obterModeloRegistro(tipoOuSlug: string): ModeloRegistroNeRoInfo {
  const slug = normalizarTipoRegistroSlug(tipoOuSlug)
  return MODELOS_REGISTRO_NERO[slug] || MODELOS_REGISTRO_NERO['checklist-pre-operacao']
}
