import type { TipoEquipamento } from '@/types/prontuario'

// ======================================================================
// INVENTÁRIO SIMPLES (Ferramentas e EPIs - Controle de Saldo)
// ======================================================================
export type CategoriaInventario = 'ferramenta' | 'epi'
export type LocalizacaoInventario = 'almoxarifado' | 'obra' | 'veiculo'

export interface InventarioItem {
  id: string
  nome: string
  categoria: CategoriaInventario
  unidade: string // ex: 'un', 'par', 'conjunto', 'metro'
  saldoAtual: number
  saldoMinimo: number
  localizacao: LocalizacaoInventario
  ca?: string // Certificado de Aprovação (obrigatório/relevante em EPIs)
  ativo: boolean
  observacao?: string
  createdAt?: string
  updatedAt?: string
}

// ======================================================================
// MODELO DE EQUIPAMENTO (Família / Camada acima do equipamento físico)
// ======================================================================
export type StatusModelo = 'ativo' | 'descontinuado'
export type OperacaoModelo = 'montagem' | 'desmontagem'
export type ClassificacaoDificuldade = 'Baixa' | 'Média' | 'Alta' | 'Crítica'

export interface ModeloRanking {
  id?: string
  modeloId?: string
  operacao: OperacaoModelo
  dificuldadeGeral: number // 1 a 5
  // 3 dimensões (1 a 5):
  complexidadeTecnica: number // peso 40%
  exigenciaRecursos: number // peso 40%
  exigenciaEquipe: number // peso 20%
  // Classificação derivada calculada pelo app:
  classificacaoDerivada: ClassificacaoDificuldade
  tempoReferenciaHoras: number
  equipeMinima: number
  exigeEspecialista: boolean
  observacaoTecnicaInterna?: string // restrito estritamente à equipe AltGruas
  versaoRanking: string // ex: 'v1.0'
  autorUltimaRevisao?: string
  dataUltimaRevisao: string // YYYY-MM-DD
}

export interface ModeloFerramentaItem {
  id?: string
  modeloId?: string
  inventarioItemId?: string
  nomeFerramenta: string
  quantidade: number
  unidade: string
  obrigatoria: boolean // true = obrigatória, false = opcional
  finalidade?: string
  ordemUso?: number
  // Dados hidratados do inventário quando carregados
  saldoDisponivel?: number
  saldoMinimo?: number
  abaixoDoMinimo?: boolean
}

export interface ModeloEpiItem {
  id?: string
  modeloId?: string
  inventarioItemId?: string
  nomeEpi: string
  quantidade: number
  obrigatorio: boolean // true = obrigatório, false = recomendado
  observacao?: string
  ca?: string
  // Dados hidratados do inventário quando carregados
  saldoDisponivel?: number
  saldoMinimo?: number
  abaixoDoMinimo?: boolean
}

export interface ModeloEquipamento {
  id: string
  fabricante: string
  modeloComercial: string // ex.: "GF 6020"
  tipo: TipoEquipamento // 'grua_torre_fixa' | 'grua_ascensional' | 'elevador_cremalheira'
  familiaGeracao?: string
  codigoInterno?: string
  status: StatusModelo // 'ativo' | 'descontinuado'
  observacoes?: string
  createdAt?: string
  updatedAt?: string
  // Dados relacionados hidratados
  equipamentosVinculadosQtd?: number // contagem automática somente-leitura
  rankings?: {
    montagem?: ModeloRanking
    desmontagem?: ModeloRanking
  }
  ferramentas?: ModeloFerramentaItem[]
  epis?: ModeloEpiItem[]
}

// ======================================================================
// REGRAS DE CÁLCULO E PESOS (REQUISITO 2 FECHADO COM O USUÁRIO)
// Complexidade técnica 40%, Exigência de recursos 40%, Exigência de equipe 20%
// ======================================================================
export const PESO_COMPLEXIDADE_TECNICA = 0.4
export const PESO_EXIGENCIA_RECURSOS = 0.4
export const PESO_EXIGENCIA_EQUIPE = 0.2

/**
 * Calcula a pontuação ponderada das 3 dimensões (escala 1.0 a 5.0)
 */
export function calcularScoreDificuldade(
  complexidadeTecnica: number,
  exigenciaRecursos: number,
  exigenciaEquipe: number,
): number {
  const c = Math.min(5, Math.max(1, Number(complexidadeTecnica) || 1))
  const r = Math.min(5, Math.max(1, Number(exigenciaRecursos) || 1))
  const e = Math.min(5, Math.max(1, Number(exigenciaEquipe) || 1))
  const score =
    c * PESO_COMPLEXIDADE_TECNICA + r * PESO_EXIGENCIA_RECURSOS + e * PESO_EXIGENCIA_EQUIPE
  return Math.round(score * 10) / 10
}

/**
 * Classificação derivada conforme a pontuação ponderada:
 * - < 2.0 -> Baixa
 * - 2.0 a 3.4 -> Média
 * - 3.5 a 4.4 -> Alta
 * - >= 4.5 -> Crítica
 */
export function calcularClassificacaoDerivada(scoreOuDimensoes: {
  complexidadeTecnica: number
  exigenciaRecursos: number
  exigenciaEquipe: number
}): ClassificacaoDificuldade {
  const score = calcularScoreDificuldade(
    scoreOuDimensoes.complexidadeTecnica,
    scoreOuDimensoes.exigenciaRecursos,
    scoreOuDimensoes.exigenciaEquipe,
  )
  if (score < 2.0) return 'Baixa'
  if (score < 3.5) return 'Média'
  if (score < 4.5) return 'Alta'
  return 'Crítica'
}

/**
 * Cores e badges para a classificação derivada
 */
export function getClassificacaoBadge(classificacao: ClassificacaoDificuldade): {
  label: string
  corBg: string
  corTexto: string
  corBorder: string
} {
  switch (classificacao) {
    case 'Baixa':
      return {
        label: 'Baixa',
        corBg: 'bg-emerald-50',
        corTexto: 'text-emerald-700',
        corBorder: 'border-emerald-300',
      }
    case 'Média':
      return {
        label: 'Média',
        corBg: 'bg-blue-50',
        corTexto: 'text-blue-700',
        corBorder: 'border-blue-300',
      }
    case 'Alta':
      return {
        label: 'Alta',
        corBg: 'bg-amber-50',
        corTexto: 'text-amber-800',
        corBorder: 'border-amber-300',
      }
    case 'Crítica':
      return {
        label: 'Crítica',
        corBg: 'bg-rose-50',
        corTexto: 'text-rose-800',
        corBorder: 'border-rose-300',
      }
    default:
      return {
        label: classificacao,
        corBg: 'bg-slate-50',
        corTexto: 'text-slate-700',
        corBorder: 'border-slate-300',
      }
  }
}

// ======================================================================
// REGISTRO DE CIÊNCIA DOS MATERIAIS NO CHECK-IN
// ======================================================================
export interface CienciaMateriaisCheckin {
  registradoEm: string // ISO timestamp
  hora: string // HH:MM
  tecnicoNome: string
  tecnicoId?: string
  latitude?: number
  longitude?: number
  totalFerramentas: number
  totalEpis: number
  itensAbaixoDoMinimoAvisados: string[]
  confirmadoPeloTecnico: boolean
}
