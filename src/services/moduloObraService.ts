import { supabase } from '@/lib/supabase/client'

// ---------------------------------------------------------------- tipos

export type ReguaObra = 'laje' | 'paletes' | 'acabamento'

export const ROTULO_REGUA: Record<ReguaObra, string> = {
  laje: 'Laje',
  paletes: 'Paletes içados',
  acabamento: 'Acabamento',
}

export const DESCRICAO_REGUA: Record<ReguaObra, string> = {
  laje: 'Mede por pavimento. Cada laje é um degrau e um pulo da grua.',
  paletes: 'Mede pelos paletes de material que sobem por laje.',
  acabamento: 'Mede por ambiente ou apartamento concluído.',
}

/** Campos do módulo Obra que vivem na tabela `obras`. */
export interface ConfigObra {
  pavimentos: number | null
  passoAscensao: number
  dataDesmontagem: string | null
  kpiObra: ReguaObra
}

/** Uma ascensão da grua nesta obra: planejada (agendada) x executada (check-in). */
export interface AscensaoObra {
  id: string
  dataAgendada: string
  dataExecutada: string | null
  status: string
  tecnico: string
  /** Desvio em dias: executada − agendada. Negativo quando adiantou. */
  desvioDias: number | null
  /** Laje alcançada, calculada pelo passo da ascensão. */
  lajeAlvo: number
}

export interface ResumoObra {
  regua: ReguaObra
  pavimentos: number | null
  passoAscensao: number
  dataDesmontagem: string | null

  /** Total de ascensões previstas até o topo. */
  ascensoesPrevistas: number
  /** Ascensões com check-in (executadas de fato). */
  ascensoesExecutadas: number
  /** Ascensões agendadas e ainda não executadas. */
  ascensoesPendentes: number
  /** Última laje alcançada pela ascensão executada. */
  lajeAtual: number
  /** Lajes que já deveriam ter subido e não subiram. */
  lajesVencidas: number
  /** Lajes totais (pavimentos). */
  lajesTotais: number | null

  /** Soma dos desvios das ascensões executadas, em dias. */
  desvioAcumuladoDias: number
  /** Ritmo real em dias por ascensão. Null se menos de 2 execuções. */
  ritmoDiasPorAscensao: number | null
  /** Data projetada da última ascensão no ritmo atual. */
  projecaoUltimaAscensao: string | null
  /** Diferença em dias entre a projeção e o prazo da desmontagem. Positivo = atraso. */
  desvioProjetadoDias: number | null
  /** Dias restantes até a desmontagem (negativo se já passou). */
  diasParaDesmontagem: number | null
  /** Data da última ascensão executada. */
  ultimaAscensaoEm: string | null
  /** Dias desde a última ascensão executada. Null se nunca houve. */
  diasSemAscensao: number | null

  ascensoes: AscensaoObra[]
  /** true quando faltam execuções para projetar. */
  coletandoRitmo: boolean
  /** true quando o app não tem registro recente e não deve fingir que sabe. */
  semAtualizacao: boolean
  /** true quando a obra ainda não foi configurada para medição de prazo. */
  semConfiguracao: boolean
}

// ---------------------------------------------------------------- helpers

const DIA_MS = 24 * 60 * 60 * 1000

function hoje(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function parseData(valor: string | null | undefined): Date | null {
  if (!valor) return null
  const d = new Date(String(valor).slice(0, 10) + 'T00:00:00')
  return Number.isNaN(d.getTime()) ? null : d
}

function diffDias(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / DIA_MS)
}

function isoDe(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function somarDias(d: Date, dias: number): Date {
  const r = new Date(d.getTime())
  r.setDate(r.getDate() + dias)
  return r
}

export function formatar(isoData: string | null): string {
  if (!isoData) return '—'
  const [a, m, d] = isoData.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

// ---------------------------------------------------------------- leitura

/** Configuração do módulo Obra de uma obra. */
export async function carregarConfigObra(obraId: string): Promise<ConfigObra> {
  const padrao: ConfigObra = {
    pavimentos: null,
    passoAscensao: 3,
    dataDesmontagem: null,
    kpiObra: 'laje',
  }
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('obras')
      .select('pavimentos, passo_ascensao, data_desmontagem, kpi_obra')
      .eq('id', obraId)
      .maybeSingle()

    if (error) {
      console.error('Erro ao carregar configuração da obra:', error.message)
      return padrao
    }
    if (!data) return padrao

    return {
      pavimentos: data.pavimentos ?? null,
      passoAscensao: data.passo_ascensao ?? 3,
      dataDesmontagem: data.data_desmontagem ?? null,
      kpiObra: (data.kpi_obra as ReguaObra) || 'laje',
    }
  } catch (err) {
    console.error('Falha ao carregar configuração da obra:', err)
    return padrao
  }
}

/** Ascensões registradas para uma obra, com o desvio de cada uma. */
export async function carregarAscensoesObra(
  obraId: string,
  passoAscensao = 3,
): Promise<AscensaoObra[]> {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('agendamentos')
      .select('id, data, horario, status, checkin, tecnico')
      .eq('obra_id', obraId)
      .eq('tipo_servico', 'Ascensão')
      .order('data', { ascending: true })

    if (error || !data) {
      if (error) console.error('Erro ao carregar ascensões da obra:', error.message)
      return []
    }

    const passo = Math.max(1, passoAscensao || 3)

    return (data as any[]).map((row, idx) => {
      const agendada = parseData(row.data)
      const executada = parseData(row.checkin?.em ?? null)
      return {
        id: row.id,
        dataAgendada: row.data || '',
        dataExecutada: row.checkin?.em ? String(row.checkin.em).slice(0, 10) : null,
        status: row.status || 'Agendado',
        tecnico: row.tecnico || '',
        desvioDias: agendada && executada ? diffDias(executada, agendada) : null,
        lajeAlvo: (idx + 1) * passo,
      }
    })
  } catch (err) {
    console.error('Falha ao carregar ascensões da obra:', err)
    return []
  }
}

/**
 * Grava a configuração do módulo Obra na tabela `obras`.
 * Devolve { ok, erro } para a tela conseguir avisar em vez de falhar em silêncio.
 */
export async function salvarConfigObra(
  obraId: string,
  config: Partial<ConfigObra>,
): Promise<{ ok: boolean; erro?: string }> {
  try {
    const client = supabase as any

    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (config.pavimentos !== undefined) payload.pavimentos = config.pavimentos
    if (config.passoAscensao !== undefined) payload.passo_ascensao = config.passoAscensao
    if (config.dataDesmontagem !== undefined) {
      payload.data_desmontagem = config.dataDesmontagem || null
    }
    if (config.kpiObra !== undefined) payload.kpi_obra = config.kpiObra

    const { data, error } = await client.from('obras').update(payload).eq('id', obraId).select('id')

    if (error) {
      console.error('Erro ao salvar configuração da obra:', error.message)
      return { ok: false, erro: error.message }
    }

    // RLS pode bloquear sem devolver erro: nenhuma linha volta e nada foi gravado.
    if (!data || (Array.isArray(data) && data.length === 0)) {
      return {
        ok: false,
        erro: 'A obra não foi atualizada. Verifique sua permissão sobre esta obra.',
      }
    }

    return { ok: true }
  } catch (err) {
    console.error('Falha ao salvar configuração da obra:', err)
    return { ok: false, erro: 'Falha inesperada ao salvar a configuração.' }
  }
}

// ---------------------------------------------------------------- cálculo

/**
 * Calcula o resumo de prazo da obra a partir das ascensões registradas.
 * Regra do produto: só a ascensão com check-in conta como degrau cumprido —
 * o planejado é o agendamento, o realizado é o check-in da equipe.
 */
export function calcularResumoObra(config: ConfigObra, ascensoes: AscensaoObra[]): ResumoObra {
  const passo = Math.max(1, config.passoAscensao || 3)
  const pavimentos = config.pavimentos ?? null
  const regua: ReguaObra = config.kpiObra || 'laje'
  const semConfiguracao = pavimentos == null && !config.dataDesmontagem

  const executadas = ascensoes.filter((a) => !!a.dataExecutada)
  const pendentes = ascensoes.filter((a) => !a.dataExecutada)

  const ascensoesPrevistas = pavimentos != null ? Math.ceil(pavimentos / passo) : ascensoes.length

  const lajeAtual = executadas.length * passo
  const lajesTotais = pavimentos

  const h = hoje()
  const ascensoesVencidas = pendentes.filter((a) => {
    const ag = parseData(a.dataAgendada)
    return ag ? ag.getTime() < h.getTime() : false
  }).length
  const lajesVencidas = ascensoesVencidas * passo

  const desvioAcumuladoDias = executadas.reduce((soma, a) => soma + (a.desvioDias ?? 0), 0)

  // Ritmo real: média de dias entre execuções consecutivas.
  let ritmoDiasPorAscensao: number | null = null
  if (executadas.length >= 2) {
    const datas = executadas
      .map((a) => parseData(a.dataExecutada))
      .filter((d): d is Date => !!d)
      .sort((a, b) => a.getTime() - b.getTime())
    if (datas.length >= 2) {
      const intervaloTotal = diffDias(datas[datas.length - 1], datas[0])
      if (intervaloTotal > 0) {
        ritmoDiasPorAscensao = intervaloTotal / (datas.length - 1)
      }
    }
  }

  const ultimaAscensaoEm = executadas.length
    ? executadas[executadas.length - 1].dataExecutada
    : null
  const diasSemAscensao = ultimaAscensaoEm ? diffDias(h, parseData(ultimaAscensaoEm) as Date) : null

  // Projeção: quantas ascensões faltam, no ritmo atual, a partir da última execução.
  let projecaoUltimaAscensao: string | null = null
  let desvioProjetadoDias: number | null = null

  const faltam = Math.max(0, ascensoesPrevistas - executadas.length)
  const base = ultimaAscensaoEm ? parseData(ultimaAscensaoEm) : null

  if (base && ritmoDiasPorAscensao != null && faltam > 0) {
    projecaoUltimaAscensao = isoDe(somarDias(base, Math.round(ritmoDiasPorAscensao * faltam)))
  } else if (base && faltam === 0) {
    projecaoUltimaAscensao = ultimaAscensaoEm
  }

  const desmontagem = parseData(config.dataDesmontagem)
  if (projecaoUltimaAscensao && desmontagem) {
    desvioProjetadoDias = diffDias(parseData(projecaoUltimaAscensao) as Date, desmontagem)
  }
  const diasParaDesmontagem = desmontagem ? diffDias(desmontagem, h) : null

  return {
    regua,
    pavimentos,
    passoAscensao: passo,
    dataDesmontagem: config.dataDesmontagem ?? null,
    ascensoesPrevistas,
    ascensoesExecutadas: executadas.length,
    ascensoesPendentes: pendentes.length,
    lajeAtual,
    lajesVencidas,
    lajesTotais,
    desvioAcumuladoDias,
    ritmoDiasPorAscensao,
    projecaoUltimaAscensao,
    desvioProjetadoDias,
    diasParaDesmontagem,
    ultimaAscensaoEm,
    diasSemAscensao,
    ascensoes,
    coletandoRitmo: ritmoDiasPorAscensao == null,
    semAtualizacao: diasSemAscensao == null || diasSemAscensao > 21,
    semConfiguracao,
  }
}

/** Farol do prazo: nível e rótulo a partir do desvio projetado. */
export function farolPrazo(r: ResumoObra): {
  nivel: 'ok' | 'atencao' | 'critico' | 'indefinido'
  rotulo: string
} {
  if (r.semConfiguracao) return { nivel: 'indefinido', rotulo: 'Configurar obra' }
  if (r.desvioProjetadoDias == null) return { nivel: 'indefinido', rotulo: 'Coletando dados' }
  if (r.desvioProjetadoDias <= 0) return { nivel: 'ok', rotulo: 'No prazo' }
  if (r.desvioProjetadoDias <= 7) return { nivel: 'atencao', rotulo: 'Atenção' }
  return { nivel: 'critico', rotulo: 'Em atraso' }
}

/** Frase-resumo que aparece no topo do painel da obra. */
export function fraseResumo(r: ResumoObra): string {
  if (r.semConfiguracao) {
    return 'Configure pavimentos e a data da desmontagem para o app medir o prazo desta obra.'
  }
  if (r.semAtualizacao) {
    return r.ultimaAscensaoEm
      ? `Sem ascensão registrada desde ${formatar(r.ultimaAscensaoEm)}.`
      : 'Nenhuma ascensão executada ainda nesta obra.'
  }
  if (r.desvioProjetadoDias == null) {
    return 'Ritmo em coleta: são necessárias duas ascensões executadas para projetar o término.'
  }
  const d = Math.abs(r.desvioProjetadoDias)
  if (r.desvioProjetadoDias > 0) {
    return `No ritmo atual, a obra entrega ${d} dia${d > 1 ? 's' : ''} depois do prazo da desmontagem.`
  }
  if (r.desvioProjetadoDias < 0) {
    return `No ritmo atual, a obra entrega ${d} dia${d > 1 ? 's' : ''} antes do prazo da desmontagem.`
  }
  return 'No ritmo atual, a obra entrega exatamente no prazo da desmontagem.'
}
