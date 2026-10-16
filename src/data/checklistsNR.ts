import { TipoEquipamento, StatusItemChecklist, ItemChecklistPreenchido } from '@/types/prontuario'

export interface ItemChecklistTemplate {
  id: string
  categoria: string
  norma: string
  item: string
  descricaoAjuda?: string
  obrigatorio?: boolean
}

// 1. Template para Gruas de Torre Fixas (NR-18.10 e NR-35)
export const CHECKLIST_GRUA_TORRE_FIXA: ItemChecklistTemplate[] = [
  // Categoria: Estruturas e Elementos de Fixação
  {
    id: 'gtf-est-01',
    categoria: 'Estruturas e Elementos de Fixação',
    norma: 'NR-18.10.1',
    item: 'Chumbadores, tirantes, sapatas de fundação e lastros da base sem trincas, folgas ou recalques',
    descricaoAjuda:
      'Verificar torque dos chumbadores, ausência de fissuras no concreto e integridade dos blocos de lastro.',
  },
  {
    id: 'gtf-est-02',
    categoria: 'Estruturas e Elementos de Fixação',
    norma: 'NR-18.10.2',
    item: 'Elementos da torre, lança, contra-lança e torre de giro sem empenamentos, corrosão severa ou soldas fissuradas',
    descricaoAjuda:
      'Inspecionar cordões de solda nos nós principais e ausência de deformações nas cantoneiras.',
  },
  {
    id: 'gtf-est-03',
    categoria: 'Estruturas e Elementos de Fixação',
    norma: 'NR-18.10.3',
    item: 'Pinos, contra-pinos, parafusos de alta resistência (calibrados) e travas de segurança dos módulos',
    descricaoAjuda:
      'Checar se todos os pinos possuem cupilhas e se não há parafusos frouxos ou improvisados.',
  },
  {
    id: 'gtf-est-04',
    categoria: 'Estruturas e Elementos de Fixação',
    norma: 'NR-18.10.4',
    item: 'Contra-pesos fixados, travados e identificados conforme tabela de carga do fabricante',
    descricaoAjuda:
      'Garantir que os blocos de contra-peso estão ancorados e com peso nominal correto.',
  },

  // Categoria: Cabos de Aço e Acessórios de Içamento
  {
    id: 'gtf-cab-01',
    categoria: 'Cabos e Acessórios de Içamento',
    norma: 'NR-18.10.7',
    item: 'Cabo de elevação e cabo do carrinho sem fios rompidos, dobras, corrosão ou diâmetro reduzido',
    descricaoAjuda: 'Conforme ABNT NBR ISO 4309 (critério de descarte de cabos de aço).',
  },
  {
    id: 'gtf-cab-02',
    categoria: 'Cabos e Acessórios de Içamento',
    norma: 'NR-18.10.8',
    item: 'Polias de guia e tambor de enrolamento sem desgastes anormais, com canaletas íntegras e guia-cabo funcional',
    descricaoAjuda:
      'Verificar rolamentos, ranhuras do tambor e se restam no mínimo 3 voltas mortas no tambor.',
  },
  {
    id: 'gtf-cab-03',
    categoria: 'Cabos e Acessórios de Içamento',
    norma: 'NR-18.10.9',
    item: 'Gancho de içamento com trava de segurança operante, sem abertura excessiva ou deformação',
    descricaoAjuda:
      'Girar o moitão manualmente; verificar trava acionada por mola e ausência de trincas.',
  },

  // Categoria: Dispositivos de Segurança e Fim de Curso
  {
    id: 'gtf-seg-01',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.10.12',
    item: 'Limitador de momento de carga e limitador de carga máxima (célula de carga) calibrados e atuantes',
    descricaoAjuda:
      'Deve cortar movimentos de içamento e avanço de carrinho ao atingir 100% da capacidade.',
  },
  {
    id: 'gtf-seg-02',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.10.13',
    item: 'Chaves de fim de curso operantes: subida de gancho, descida, curso do carrinho e giro (se aplicável)',
    descricaoAjuda: 'Testar corte automático antes do moitão atingir a polia da ponta de lança.',
  },
  {
    id: 'gtf-seg-03',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.10.14',
    item: 'Anemômetro instalado no ponto mais alto, com display funcional e alarme sonoro/visual regulado (72 km/h)',
    descricaoAjuda:
      'Conforme exigência expressa da NR-18 para interrupção de operação com ventos fortes.',
  },
  {
    id: 'gtf-seg-04',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.10.15',
    item: 'Sistema de veleta (catavento livre para giro desengrenado fora de operação) totalmente operacional',
    descricaoAjuda:
      'Permite que a lança se oriente pelo vento quando desativada ao final do expediente.',
  },

  // Categoria: Freios e Transmissões Mecânicas
  {
    id: 'gtf-mec-01',
    categoria: 'Freios e Redutores Mecânicos',
    norma: 'NR-18.10.16',
    item: 'Freio eletromagnético de elevação atuando com retenção total da carga sem escorregamento',
    descricaoAjuda: 'Verificar lonas, discos, bobinas eletromagnéticas e abertura suave do freio.',
  },
  {
    id: 'gtf-mec-02',
    categoria: 'Freios e Redutores Mecânicos',
    norma: 'NR-18.10.17',
    item: 'Redutores de giro, elevação e translação sem vazamento de óleo, ruídos anormais ou superaquecimento',
    descricaoAjuda:
      'Checar nível de lubrificante sintético e engrenamento pinhão-cremalheira de giro.',
  },

  // Categoria: Proteções Elétricas e Aterramento SPDA
  {
    id: 'gtf-ele-01',
    categoria: 'Proteções Elétricas e SPDA',
    norma: 'NR-18.10.18',
    item: 'Aterramento elétrico da estrutura metálica e proteção contra descargas atmosféricas (SPDA) íntegro',
    descricaoAjuda:
      'Cabo de cobre nu conectado à malha de terra com medição de continuidade ôhmica satisfatória.',
  },
  {
    id: 'gtf-ele-02',
    categoria: 'Proteções Elétricas e SPDA',
    norma: 'NR-18.10.19',
    item: 'Painel elétrico principal com DR, disjuntores identificados, botão de emergência externo e chave geral com cadeado',
    descricaoAjuda: 'Bloqueio LOTO (Lockout/Tagout) disponível e cabos sem emendas expostas.',
  },

  // Categoria: Trabalho em Altura e Acessos (NR-35)
  {
    id: 'gtf-alt-01',
    categoria: 'Trabalho em Altura e Acessos (NR-35)',
    norma: 'NR-35.4.1',
    item: 'Escadas de marinheiro com linha de vida vertical (cabo de aço inox), trava-quedas e gaiola de proteção a partir de 2m',
    descricaoAjuda:
      'Plataformas de descanso a cada 9 metros com alçapão funcional conforme NR-18 e NR-35.',
  },
  {
    id: 'gtf-alt-02',
    categoria: 'Trabalho em Altura e Acessos (NR-35)',
    norma: 'NR-35.5.2',
    item: 'Passarelas da contra-lança e lança com guarda-corpo rígido (1,20m e 0,70m), rodapé de 20cm e linha de vida contínua',
    descricaoAjuda:
      'Linha de vida horizontal para engate do talabarte duplo durante manutenção preventiva.',
  },

  // Categoria: Cabine, Sinalização e Documentação Legal
  {
    id: 'gtf-doc-01',
    categoria: 'Sinalização e Documentos no Canteiro',
    norma: 'NR-18.10.20',
    item: 'Cabine do operador com assento ergonômico, limpador de para-brisa, extintor ABC recarregado e tabela de cargas visível',
    descricaoAjuda:
      'Comunicação por rádio comunicador homologado Anatel entre operador e sinaleiro/amarrador.',
  },
  {
    id: 'gtf-doc-02',
    categoria: 'Sinalização e Documentos no Canteiro',
    norma: 'NR-18.10.21',
    item: 'Luzes de obstáculo aéreo no topo da torre e ponta de lança em pleno funcionamento noturno',
    descricaoAjuda: 'Sinalizador noturno obrigatório conforme normas do COMAR/Aeronáutica.',
  },
  {
    id: 'gtf-doc-03',
    categoria: 'Sinalização e Documentos no Canteiro',
    norma: 'NR-18.10.22',
    item: 'ART de montagem/operação, livro de inspeção e manual de operação presentes e atualizados no canteiro',
    descricaoAjuda:
      'Operador qualificado com CBO de gruísta e certificado de NR-18 e NR-35 em dia.',
  },
]

// 2. Template para Gruas Ascensionais (itens adicionais para telescópio e gravatas de ancoragem)
export const CHECKLIST_GRUA_ASCENSIONAL: ItemChecklistTemplate[] = [
  ...CHECKLIST_GRUA_TORRE_FIXA.filter((i) => !i.id.startsWith('gtf-est-01')),
  {
    id: 'gas-anc-01',
    categoria: 'Estruturas e Ancoragens Prediais',
    norma: 'NR-18.10.5',
    item: 'Gravatas de ancoragem nos pavimentos, cunhas metálicas e vigas de travamento sem trincas ou folgas nas lajes',
    descricaoAjuda:
      'Verificar laudo estrutural de escoramento das lajes receptoras da carga ascensional.',
    obrigatorio: true,
  },
  {
    id: 'gas-tel-02',
    categoria: 'Sistema Hidráulico de Ascensão',
    norma: 'NR-18.10.6',
    item: 'Pistão hidráulico de ascensão, mangueiras, válvula de retenção e garras de apoio nos módulos operantes',
    descricaoAjuda:
      'Verificar ausência de vazamento de óleo na central hidráulica e integridade dos pinos de ascensão.',
    obrigatorio: true,
  },
]

// 3. Template para Elevadores de Cremalheira (NR-18.11 e NR-35)
export const CHECKLIST_ELEVADOR_CREMALHEIRA: ItemChecklistTemplate[] = [
  // Estrutura da Torre e Ancoragens
  {
    id: 'elc-est-01',
    categoria: 'Torre e Ancoragens',
    norma: 'NR-18.11.1',
    item: 'Base do elevador nivelada, chumbada em sapata de concreto com drenagem adequada e amortecedores de mola na base',
    descricaoAjuda:
      'Molas da base sem deformação permanente; recinto de proteção da base cercado com altura mínima de 2,00m.',
  },
  {
    id: 'elc-est-02',
    categoria: 'Torre e Ancoragens',
    norma: 'NR-18.11.2',
    item: 'Módulos da torre alinhados, prumados, parafusos calibrados e ancoragens (gravatas) fixadas nos pavimentos conforme projeto',
    descricaoAjuda:
      'Verificar desvio máximo de prumo (1/1000 da altura total) e aperto dos parafusos grau 8.8.',
  },
  {
    id: 'elc-cre-03',
    categoria: 'Pinhão e Cremalheira',
    norma: 'NR-18.11.3',
    item: 'Cremalheira da torre lubrificada, sem dentes quebrados ou desgaste excessivo (medição com paquímetro)',
    descricaoAjuda:
      'Folga de engrenamento entre pinhão e cremalheira dentro do limite do fabricante (0,3mm a 0,8mm).',
  },
  {
    id: 'elc-cre-04',
    categoria: 'Pinhão e Cremalheira',
    norma: 'NR-18.11.4',
    item: 'Roletes-guia da cabine ajustados, girando livremente sem folga excessiva contra a coluna tubular da torre',
    descricaoAjuda: 'Garantir retenção contra descarrilamento em ambos os lados do mastro.',
  },

  // Dispositivos Críticos de Segurança
  {
    id: 'elc-seg-01',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.11.5',
    item: 'Freio centrífugo de emergência (freio paraquedas) com laudo de teste de queda vigente e placa calibrada',
    descricaoAjuda:
      'Obrigatório teste de queda a cada 90 dias com emissão de laudo técnico por engenheiro mecânico.',
    obrigatorio: true,
  },
  {
    id: 'elc-seg-02',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.11.6',
    item: 'Chaves de fim de curso operantes: limite superior, limite inferior e limite final de emergência mecânica',
    descricaoAjuda:
      'A chave final de emergência deve cortar o contator principal se o fim de curso normal falhar.',
    obrigatorio: true,
  },
  {
    id: 'elc-seg-03',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.11.7',
    item: 'Intertravamento elétrico e mecânico de portas: cabine não parte com portas abertas (rampa e porta frontal)',
    descricaoAjuda: 'Microswitches de segurança com ruptura positiva conforme NR-12 e NR-18.',
  },
  {
    id: 'elc-seg-04',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.11.8',
    item: 'Portões dos pavimentos fechados com tranca e sensor de presença em cada andar atendido',
    descricaoAjuda:
      'Impedir acesso ao fosso e aos pavimentos quando a cabine estiver em outro nível.',
  },
  {
    id: 'elc-seg-05',
    categoria: 'Dispositivos de Segurança',
    norma: 'NR-18.11.9',
    item: 'Dispositivo limitador de carga (célula de carga) ativo impedindo subida com sobrepeso de passageiros/material',
    descricaoAjuda: 'Alarme sonoro contínuo com 100% da carga e corte do comando com 110%.',
  },

  // Freios Eletromotores e Painel Elétrico
  {
    id: 'elc-mot-01',
    categoria: 'Motoredutores e Freios',
    norma: 'NR-18.11.10',
    item: 'Motoredutores com freio eletromagnético automático atuando na falta de energia e retenção imediata',
    descricaoAjuda:
      'Alavanca de liberação manual de freio para resgate de passageiros disponível na cabine.',
  },
  {
    id: 'elc-ele-02',
    categoria: 'Instalação Elétrica e Aterramento',
    norma: 'NR-18.11.11',
    item: 'Cabo elétrico móvel de força sem esmagamento, acondicionado no cesto guia com rodízios de proteção',
    descricaoAjuda: 'Checar braço tensionador do cabo de alimentação e isolação elétrica.',
  },
  {
    id: 'elc-ele-03',
    categoria: 'Instalação Elétrica e Aterramento',
    norma: 'NR-18.11.12',
    item: 'Aterramento da torre, cabine e painel elétrico com medição de continuidade e dispositivo DR operante',
    descricaoAjuda: 'Aterramento conectado à malha geral da edificação.',
  },

  // Cabine, NR-35 e Sinalização
  {
    id: 'elc-cab-01',
    categoria: 'Cabine e Trabalho em Altura (NR-35)',
    norma: 'NR-35.4.1',
    item: 'Teto da cabine com guarda-corpo retrátil para manutenção, linha de vida e botoeira de inspeção no teto ativa',
    descricaoAjuda: 'Em modo inspeção, o comando do operador na cabine deve ser desabilitado.',
  },
  {
    id: 'elc-cab-02',
    categoria: 'Cabine e Trabalho em Altura (NR-35)',
    norma: 'NR-18.11.13',
    item: 'Iluminação interna da cabine, alarme sonoro de partida e interfone de comunicação nos pavimentos',
    descricaoAjuda: 'Comunicação bidirecional limpa entre cabine e portaria/encarregado da obra.',
  },
  {
    id: 'elc-doc-01',
    categoria: 'Documentação Legal e Sinalização',
    norma: 'NR-18.11.14',
    item: 'Placas indicativas com capacidade máxima (número de passageiros e peso em kg) e normas de segurança visíveis',
    descricaoAjuda: 'Placa indelével no interior e exterior da cabine.',
  },
  {
    id: 'elc-doc-02',
    categoria: 'Documentação Legal e Sinalização',
    norma: 'NR-18.11.15',
    item: 'Livro de registro de inspeção diária assinado pelo operador treinado e ART de manutenção vigente',
    descricaoAjuda: 'Operador com treinamento de 16 horas específico de elevador cremalheira.',
  },
]

/**
 * Retorna o checklist de template correspondente ao tipo de equipamento
 */
export function getChecklistTemplatePorTipo(tipo: TipoEquipamento): ItemChecklistTemplate[] {
  switch (tipo) {
    case 'elevador_cremalheira':
      return CHECKLIST_ELEVADOR_CREMALHEIRA
    case 'grua_ascensional':
      return CHECKLIST_GRUA_ASCENSIONAL
    case 'grua_torre_fixa':
    default:
      return CHECKLIST_GRUA_TORRE_FIXA
  }
}

/**
 * Converte o template em itens preenchidos iniciais (todos como 'conforme' ou neutros)
 */
export function instanciarChecklistInicial(
  tipo: TipoEquipamento,
  statusPadrao: StatusItemChecklist = 'conforme',
): ItemChecklistPreenchido[] {
  const template = getChecklistTemplatePorTipo(tipo)
  return template.map((item) => ({
    id: item.id,
    categoria: item.categoria,
    norma: item.norma,
    item: item.item,
    status: statusPadrao,
    observacao: '',
  }))
}

/**
 * Calcula o resumo quantitativo de um checklist preenchido
 */
export function calcularResumoChecklist(items?: ItemChecklistPreenchido[]) {
  if (!items || items.length === 0) {
    return {
      total: 0,
      conformes: 0,
      naoConformes: 0,
      naoSeAplica: 0,
      percentualConforme: 100,
    }
  }

  const total = items.length
  const conformes = items.filter((i) => i.status === 'conforme').length
  const naoConformes = items.filter((i) => i.status === 'nao_conforme').length
  const naoSeAplica = items.filter((i) => i.status === 'nao_se_aplica').length
  const itensAvaliados = total - naoSeAplica
  const percentualConforme =
    itensAvaliados > 0 ? Math.round((conformes / itensAvaliados) * 100) : 100

  return {
    total,
    conformes,
    naoConformes,
    naoSeAplica,
    percentualConforme,
  }
}
