import { PopNeRoItem, TipoRegistroNeRo } from '@/types/prontuario'

/**
 * Matriz POP NeRo × Registro completa (56 POPs na íntegra).
 * Serve como base offline garantida e fallback caso a tabela do banco esteja indisponível.
 */
export const MATRIZ_POP_NERO_DATA: PopNeRoItem[] = (
  [
    // Planejamento (POPs 01 a 09)
    {
      id: 'pop-1',
      numero: 1,
      codigo: 'POP 01',
      categoria: 'Planejamento',
      titulo: 'Operação sem plano de carga',
      tiposRegistro: ['Checklist pré-operação', 'Permissão/análise'],
      quandoRegistrar: 'Antes da operação',
      avaliacaoRisco:
        'Içamento sem estudo de interferências, raio de operação, capacidade nominal e condições do solo gera risco crítico de tombamento da grua, colisão com estruturas e ruptura de cabos ou laços.',
      solucaoProcedimento:
        '1. Elaborar e aprovar o Plano de Carga (Rigger) com ART antes de qualquer içamento crítico.\n2. Conferir peso real da peça, raio de alcance máximo e tabela de carga do fabricante.\n3. Bloquear o início da operação no checklist pré-operação até liberação formal do responsável técnico.',
    },
    {
      id: 'pop-2',
      numero: 2,
      codigo: 'POP 02',
      categoria: 'Planejamento',
      titulo: 'Uso em desacordo com o fabricante',
      tiposRegistro: ['Prontuário (documentos)', 'Checklist pré-operação'],
      quandoRegistrar: 'Antes da operação',
    },
    {
      id: 'pop-3',
      numero: 3,
      codigo: 'POP 03',
      categoria: 'Planejamento',
      titulo: 'Equipamento inadequado à carga ou alcance',
      tiposRegistro: ['Permissão/análise', 'Checklist pré-operação'],
      quandoRegistrar: 'No planejamento',
    },
    {
      id: 'pop-4',
      numero: 4,
      codigo: 'POP 04',
      categoria: 'Planejamento',
      titulo: 'Dados da grua fora do planejamento',
      tiposRegistro: ['Permissão/análise', 'Prontuário (documentos)'],
      quandoRegistrar: 'No planejamento',
    },
    {
      id: 'pop-5',
      numero: 5,
      codigo: 'POP 05',
      categoria: 'Planejamento',
      titulo: 'Obstáculos e redes elétricas ignorados',
      tiposRegistro: ['Permissão/análise', 'Checklist pré-operação'],
      quandoRegistrar: 'No planejamento',
    },
    {
      id: 'pop-6',
      numero: 6,
      codigo: 'POP 06',
      categoria: 'Planejamento',
      titulo: 'Tarefa não rotineira sem análise ou PT',
      tiposRegistro: ['Permissão/análise', 'Orientação/treinamento (briefing)'],
      quandoRegistrar: 'Antes da tarefa',
    },
    {
      id: 'pop-7',
      numero: 7,
      codigo: 'POP 07',
      categoria: 'Planejamento',
      titulo: 'Documentação técnica indisponível',
      tiposRegistro: ['Prontuário (documentos)', 'Desvio/plano de ação'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-8',
      numero: 8,
      codigo: 'POP 08',
      categoria: 'Planejamento',
      titulo: 'Liberação sem entrega técnica',
      tiposRegistro: ['Entrega técnica'],
      quandoRegistrar: 'Após intervenção',
    },
    {
      id: 'pop-9',
      numero: 9,
      codigo: 'POP 09',
      categoria: 'Planejamento',
      titulo: 'Integridade estrutural não avaliada',
      tiposRegistro: ['Inspeção', 'Entrega técnica'],
      quandoRegistrar: 'Quando aplicável',
    },

    // Instalação/Base (POPs 10 a 18)
    {
      id: 'pop-10',
      numero: 10,
      codigo: 'POP 10',
      categoria: 'Instalação/Base',
      titulo: 'Base ou terreno sem verificação',
      tiposRegistro: ['Evento de frota (montagem)', 'Inspeção'],
      quandoRegistrar: 'Na montagem',
    },
    {
      id: 'pop-11',
      numero: 11,
      codigo: 'POP 11',
      categoria: 'Instalação/Base',
      titulo: 'Apoios mal posicionados',
      tiposRegistro: ['Evento de frota (montagem)', 'Inspeção'],
      quandoRegistrar: 'Na montagem',
    },
    {
      id: 'pop-12',
      numero: 12,
      codigo: 'POP 12',
      categoria: 'Instalação/Base',
      titulo: 'Montagem divergente do projeto',
      tiposRegistro: ['Evento de frota (montagem)', 'Entrega técnica'],
      quandoRegistrar: 'Na montagem',
    },
    {
      id: 'pop-13',
      numero: 13,
      codigo: 'POP 13',
      categoria: 'Instalação/Base',
      titulo: 'Ancoragens ou estaiamento divergentes',
      tiposRegistro: ['Evento de frota (montagem)', 'Inspeção'],
      quandoRegistrar: 'Na montagem',
    },
    {
      id: 'pop-14',
      numero: 14,
      codigo: 'POP 14',
      categoria: 'Instalação/Base',
      titulo: 'Dano, deformação ou corrosão',
      tiposRegistro: ['Ocorrência/anomalia', 'Manutenção'],
      quandoRegistrar: 'Na inspeção',
    },
    {
      id: 'pop-15',
      numero: 15,
      codigo: 'POP 15',
      categoria: 'Instalação/Base',
      titulo: 'Evento comprometedor sem avaliação',
      tiposRegistro: ['Ocorrência/anomalia', 'Entrega técnica'],
      quandoRegistrar: 'Após o evento',
    },
    {
      id: 'pop-16',
      numero: 16,
      codigo: 'POP 16',
      categoria: 'Instalação/Base',
      titulo: 'Instalação incompatível com documentos',
      tiposRegistro: ['Inspeção', 'Desvio/plano de ação'],
      quandoRegistrar: 'Na instalação',
    },
    {
      id: 'pop-17',
      numero: 17,
      codigo: 'POP 17',
      categoria: 'Instalação/Base',
      titulo: 'Telescopagem sem fixação ou quadro-guia',
      tiposRegistro: ['Evento de frota (ascensão)', 'Entrega técnica'],
      quandoRegistrar: 'Na ascensão',
    },
    {
      id: 'pop-18',
      numero: 18,
      codigo: 'POP 18',
      categoria: 'Instalação/Base',
      titulo: 'Pessoas na torre na telescopagem',
      tiposRegistro: ['Evento de frota (ascensão)', 'Orientação/treinamento (briefing)'],
      quandoRegistrar: 'Na ascensão',
    },

    // Carga/Acessórios (POPs 19 a 30)
    {
      id: 'pop-19',
      numero: 19,
      codigo: 'POP 19',
      categoria: 'Carga/Acessórios',
      titulo: 'Peso desconhecido ou sobrecarga',
      tiposRegistro: ['Checklist pré-operação'],
      quandoRegistrar: 'Antes do içamento',
    },
    {
      id: 'pop-20',
      numero: 20,
      codigo: 'POP 20',
      categoria: 'Carga/Acessórios',
      titulo: 'Carga presa ou enroscada',
      tiposRegistro: ['Checklist pré-operação', 'Ocorrência/anomalia'],
      quandoRegistrar: 'Antes do içamento',
    },
    {
      id: 'pop-21',
      numero: 21,
      codigo: 'POP 21',
      categoria: 'Carga/Acessórios',
      titulo: 'Arraste ou movimentação inclinada',
      tiposRegistro: ['Ocorrência/anomalia', 'Desvio/plano de ação'],
      quandoRegistrar: 'Durante a operação',
    },
    {
      id: 'pop-22',
      numero: 22,
      codigo: 'POP 22',
      categoria: 'Carga/Acessórios',
      titulo: 'Acessório incompatível ou danificado',
      tiposRegistro: ['Inspeção (acessórios)', 'Manutenção'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-23',
      numero: 23,
      codigo: 'POP 23',
      categoria: 'Carga/Acessórios',
      titulo: 'Acessório sem identificação',
      tiposRegistro: ['Inspeção (acessórios)', 'Prontuário (rastreabilidade)'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-24',
      numero: 24,
      codigo: 'POP 24',
      categoria: 'Carga/Acessórios',
      titulo: 'Acessórios sem inspeção prévia',
      tiposRegistro: ['Inspeção (acessórios)'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-25',
      numero: 25,
      codigo: 'POP 25',
      categoria: 'Carga/Acessórios',
      titulo: 'Trava do gancho inoperante',
      tiposRegistro: ['Inspeção', 'Manutenção'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-26',
      numero: 26,
      codigo: 'POP 26',
      categoria: 'Carga/Acessórios',
      titulo: 'Cabo com risco de escape',
      tiposRegistro: ['Inspeção', 'Manutenção'],
      quandoRegistrar: 'Na inspeção',
    },
    {
      id: 'pop-27',
      numero: 27,
      codigo: 'POP 27',
      categoria: 'Carga/Acessórios',
      titulo: 'Percurso completo não considerado',
      tiposRegistro: ['Permissão/análise', 'Checklist pré-operação'],
      quandoRegistrar: 'No planejamento',
    },
    {
      id: 'pop-28',
      numero: 28,
      codigo: 'POP 28',
      categoria: 'Carga/Acessórios',
      titulo: 'Carga suspensa sobre pessoas',
      tiposRegistro: ['Checklist pré-operação', 'Ocorrência/anomalia'],
      quandoRegistrar: 'Durante a operação',
    },
    {
      id: 'pop-29',
      numero: 29,
      codigo: 'POP 29',
      categoria: 'Carga/Acessórios',
      titulo: 'Carga oscilando sem controle',
      tiposRegistro: ['Ocorrência/anomalia'],
      quandoRegistrar: 'Durante a operação',
    },
    {
      id: 'pop-30',
      numero: 30,
      codigo: 'POP 30',
      categoria: 'Carga/Acessórios',
      titulo: 'Transporte de pessoas na carga',
      tiposRegistro: ['Ocorrência/anomalia', 'Orientação/treinamento (briefing)'],
      quandoRegistrar: 'Quando detectado',
    },

    // Operação/Pessoas (POPs 31 a 42)
    {
      id: 'pop-31',
      numero: 31,
      codigo: 'POP 31',
      categoria: 'Operação/Pessoas',
      titulo: 'Operador sem capacitação ou autorização',
      tiposRegistro: ['Orientação/treinamento', 'Prontuário (operador)'],
      quandoRegistrar: 'Antes da designação',
    },
    {
      id: 'pop-32',
      numero: 32,
      codigo: 'POP 32',
      categoria: 'Operação/Pessoas',
      titulo: 'Controle remoto sem identificação',
      tiposRegistro: ['Checklist pré-operação', 'Inspeção'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-33',
      numero: 33,
      codigo: 'POP 33',
      categoria: 'Operação/Pessoas',
      titulo: 'Controle remoto com falha',
      tiposRegistro: ['Checklist pré-operação', 'Manutenção'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-34',
      numero: 34,
      codigo: 'POP 34',
      categoria: 'Operação/Pessoas',
      titulo: 'Comunicação operador-sinaleiro falha',
      tiposRegistro: ['Checklist pré-operação', 'Orientação/treinamento (briefing)'],
      quandoRegistrar: 'Antes da operação',
    },
    {
      id: 'pop-35',
      numero: 35,
      codigo: 'POP 35',
      categoria: 'Operação/Pessoas',
      titulo: 'Carga fora do campo de visão',
      tiposRegistro: ['Permissão/análise', 'Checklist pré-operação'],
      quandoRegistrar: 'Antes e durante',
    },
    {
      id: 'pop-36',
      numero: 36,
      codigo: 'POP 36',
      categoria: 'Operação/Pessoas',
      titulo: 'Sinaleiro sob a carga',
      tiposRegistro: ['Checklist pré-operação', 'Orientação/treinamento (briefing)'],
      quandoRegistrar: 'Antes do içamento',
    },
    {
      id: 'pop-37',
      numero: 37,
      codigo: 'POP 37',
      categoria: 'Operação/Pessoas',
      titulo: 'Comandos conflitantes',
      tiposRegistro: ['Checklist pré-operação', 'Ocorrência/anomalia'],
      quandoRegistrar: 'Antes da operação',
    },
    {
      id: 'pop-38',
      numero: 38,
      codigo: 'POP 38',
      categoria: 'Operação/Pessoas',
      titulo: 'Inspeções diárias não realizadas',
      tiposRegistro: ['Checklist pré-operação'],
      quandoRegistrar: 'Diário',
    },
    {
      id: 'pop-39',
      numero: 39,
      codigo: 'POP 39',
      categoria: 'Operação/Pessoas',
      titulo: 'Alarmes e sinais anormais ignorados',
      tiposRegistro: ['Ocorrência/anomalia', 'Manutenção'],
      quandoRegistrar: 'Durante a operação',
    },
    {
      id: 'pop-40',
      numero: 40,
      codigo: 'POP 40',
      categoria: 'Operação/Pessoas',
      titulo: 'Acesso inseguro à cabine ou escadas',
      tiposRegistro: ['Inspeção', 'Ocorrência/anomalia'],
      quandoRegistrar: 'Na inspeção',
    },
    {
      id: 'pop-41',
      numero: 41,
      codigo: 'POP 41',
      categoria: 'Operação/Pessoas',
      titulo: 'Proteção contra quedas ausente',
      tiposRegistro: ['Permissão/análise', 'Inspeção'],
      quandoRegistrar: 'Antes da tarefa',
    },
    {
      id: 'pop-42',
      numero: 42,
      codigo: 'POP 42',
      categoria: 'Operação/Pessoas',
      titulo: 'Sanitário distante sem alternativa',
      tiposRegistro: ['Checklist pré-operação'],
      quandoRegistrar: 'Diário',
    },

    // Dispositivos/Ambiente (POPs 43 a 51)
    {
      id: 'pop-43',
      numero: 43,
      codigo: 'POP 43',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Limitadores ausentes ou desativados',
      tiposRegistro: ['Inspeção', 'Manutenção'],
      quandoRegistrar: 'Antes da operação',
    },
    {
      id: 'pop-44',
      numero: 44,
      codigo: 'POP 44',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Anemômetro ou instrumentos indisponíveis',
      tiposRegistro: ['Inspeção', 'Manutenção'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-45',
      numero: 45,
      codigo: 'POP 45',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Alarmes ou luz de obstáculo inoperantes',
      tiposRegistro: ['Inspeção', 'Manutenção'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-46',
      numero: 46,
      codigo: 'POP 46',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Limitadores de movimento ou giro inoperantes',
      tiposRegistro: ['Inspeção', 'Manutenção'],
      quandoRegistrar: 'Antes da operação',
    },
    {
      id: 'pop-47',
      numero: 47,
      codigo: 'POP 47',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Vento acima dos limites',
      tiposRegistro: ['Checklist pré-operação', 'Ocorrência/anomalia'],
      quandoRegistrar: 'Antes e durante',
    },
    {
      id: 'pop-48',
      numero: 48,
      codigo: 'POP 48',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Interferência entre gruas sem controle',
      tiposRegistro: ['Permissão/análise', 'Checklist pré-operação'],
      quandoRegistrar: 'No planejamento',
    },
    {
      id: 'pop-49',
      numero: 49,
      codigo: 'POP 49',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Proximidade de redes elétricas',
      tiposRegistro: ['Permissão/análise', 'Checklist pré-operação'],
      quandoRegistrar: 'No planejamento',
    },
    {
      id: 'pop-50',
      numero: 50,
      codigo: 'POP 50',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Grua parada com lança impedida',
      tiposRegistro: ['Evento de frota (parada)', 'Desvio/plano de ação'],
      quandoRegistrar: 'Ao parar o equipamento',
    },
    {
      id: 'pop-51',
      numero: 51,
      codigo: 'POP 51',
      categoria: 'Dispositivos/Ambiente',
      titulo: 'Chuva ou baixa visibilidade',
      tiposRegistro: ['Checklist pré-operação', 'Ocorrência/anomalia'],
      quandoRegistrar: 'Antes e durante',
    },

    // Grua pequeno porte (POPs 52 a 56)
    {
      id: 'pop-52',
      numero: 52,
      codigo: 'POP 52',
      categoria: 'Grua pequeno porte',
      titulo: 'Enquadramento não confirmado',
      tiposRegistro: ['Prontuário (cadastro)', 'Inspeção'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-53',
      numero: 53,
      codigo: 'POP 53',
      categoria: 'Grua pequeno porte',
      titulo: 'Botoeira ou comando com falha',
      tiposRegistro: ['Checklist pré-operação', 'Manutenção'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-54',
      numero: 54,
      codigo: 'POP 54',
      categoria: 'Grua pequeno porte',
      titulo: 'Requisitos específicos não verificados',
      tiposRegistro: ['Inspeção', 'Entrega técnica'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-55',
      numero: 55,
      codigo: 'POP 55',
      categoria: 'Grua pequeno porte',
      titulo: 'Giro inferior a 180°',
      tiposRegistro: ['Prontuário (configuração)', 'Entrega técnica'],
      quandoRegistrar: 'Antes do uso',
    },
    {
      id: 'pop-56',
      numero: 56,
      codigo: 'POP 56',
      categoria: 'Grua pequeno porte',
      titulo: 'Instalação sem fixação estrutural',
      tiposRegistro: ['Evento de frota (montagem)', 'Entrega técnica'],
      quandoRegistrar: 'Na montagem',
    },
  ] as Omit<PopNeRoItem, 'revisao' | 'dataRevisao'>[]
).map((p) => ({
  ...p,
  revisao: 'Rev. 01',
  dataRevisao: '2026-01-15',
}))
/**
 * 10 Tipos de registro do ecossistema NeRo e suas descrições operacionais.
 */
export const TIPOS_REGISTRO_NERO: {
  tipo: TipoRegistroNeRo
  descricao: string
  corBadge: string
}[] = [
  {
    tipo: 'Checklist pré-operação',
    descricao: 'Verificação antes do uso (condições diárias e operacionais)',
    corBadge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    tipo: 'Inspeção',
    descricao: 'Inspeção periódica ou de componente/acessório',
    corBadge: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  {
    tipo: 'Ocorrência/anomalia',
    descricao: 'Evento, defeito ou quase acidente no canteiro',
    corBadge: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  {
    tipo: 'Manutenção',
    descricao: 'Ordem de serviço de manutenção preventiva ou corretiva',
    corBadge: 'bg-orange-100 text-orange-800 border-orange-300',
  },
  {
    tipo: 'Entrega técnica',
    descricao: 'Liberação formal do equipamento após intervenção',
    corBadge: 'bg-teal-100 text-teal-800 border-teal-300',
  },
  {
    tipo: 'Evento de frota',
    descricao: 'Montagem, desmontagem, telescopagem ou parada da grua',
    corBadge: 'bg-purple-100 text-purple-800 border-purple-300',
  },
  {
    tipo: 'Orientação/treinamento',
    descricao: 'Briefing e capacitação de operadores e equipes',
    corBadge: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  },
  {
    tipo: 'Permissão/análise',
    descricao: 'Operação não rotineira, plano de carga ou PT',
    corBadge: 'bg-sky-100 text-sky-800 border-sky-300',
  },
  {
    tipo: 'Desvio/plano de ação',
    descricao: 'Tratamento formal de não conformidade detectada',
    corBadge: 'bg-rose-100 text-rose-800 border-rose-300',
  },
  {
    tipo: 'Prontuário',
    descricao: 'Documentos e dados técnicos do equipamento / operador',
    corBadge: 'bg-slate-100 text-slate-800 border-slate-300',
  },
]

export const CATEGORIAS_POP = [
  'Planejamento',
  'Instalação/Base',
  'Carga/Acessórios',
  'Operação/Pessoas',
  'Dispositivos/Ambiente',
  'Grua pequeno porte',
] as const

/**
 * Mapeamento adaptativo 1:1 entre os tipos internos do app (TipoEvento)
 * e os 10 tipos de registro do NeRo.
 */
export function mapearTipoEventoParaNeRo(tipoInterno: string): TipoRegistroNeRo {
  switch (tipoInterno) {
    case 'inspecao':
      return 'Inspeção'
    case 'preventiva':
    case 'corretiva':
    case 'troca_peca':
      return 'Manutenção'
    case 'avaria':
      return 'Ocorrência/anomalia'
    case 'montagem':
      return 'Evento de frota'
    case 'laudo':
      return 'Entrega técnica'
    default:
      return 'Checklist pré-operação'
  }
}

/**
 * Retorna os POPs compatíveis com um determinado tipo de registro do NeRo.
 */
export function sugerirPopsPorTipoRegistro(
  tipoRegistro: TipoRegistroNeRo | string,
  todosPops: PopNeRoItem[] = MATRIZ_POP_NERO_DATA,
): PopNeRoItem[] {
  const tipoNormalizado = tipoRegistro.toLowerCase().trim()
  return todosPops.filter((p) => {
    return p.tiposRegistro.some((tr) => {
      const trNorm = tr.toLowerCase()
      return (
        trNorm.includes(tipoNormalizado) ||
        tipoNormalizado.includes(trNorm) ||
        (tipoNormalizado.includes('checklist') && trNorm.includes('checklist')) ||
        (tipoNormalizado.includes('inspeção') && trNorm.includes('inspeção')) ||
        (tipoNormalizado.includes('manutenção') && trNorm.includes('manutenção')) ||
        (tipoNormalizado.includes('entrega') && trNorm.includes('entrega')) ||
        (tipoNormalizado.includes('frota') && trNorm.includes('frota')) ||
        (tipoNormalizado.includes('orientação') && trNorm.includes('orientação')) ||
        (tipoNormalizado.includes('permissão') && trNorm.includes('permissão')) ||
        (tipoNormalizado.includes('desvio') && trNorm.includes('desvio')) ||
        (tipoNormalizado.includes('prontuário') && trNorm.includes('prontuário'))
      )
    })
  })
}
