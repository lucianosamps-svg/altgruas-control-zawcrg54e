// Módulo ATENDIMENTO DE CAMPO — tipos
// Fluxo operacional (paridade com Auvo): agenda do técnico → check-in na obra →
// checklist → fotos → observações → finalizar → relatório com horas de entrada/saída.
import type { ItemChecklistPreenchido, EventoFoto } from '@/types/prontuario'

export type StatusAgendamento =
  | 'Agendado'
  | 'Em deslocamento'
  | 'Em atendimento'
  | 'Finalizado'
  | 'Cancelado'

export type PrioridadeAgendamento = 'baixa' | 'normal' | 'alta' | 'urgente'

export interface CheckinInfo {
  hora: string // HH:MM
  em: string // ISO completo
  latitude?: number
  longitude?: number
  local?: string
  observacao?: string
}

export interface CheckoutInfo {
  hora: string
  em: string
  latitude?: number
  longitude?: number
}

export interface Agendamento {
  id: string
  codigo: string
  data: string // YYYY-MM-DD
  horario: string // HH:MM
  janelaInicio?: string
  janelaFim?: string
  tipoServico: string
  equipamentoId?: string | null
  equipamentoCodigo: string
  obraId?: string | null
  obraNome: string
  // Dados que o técnico precisa para chegar e se identificar na obra
  obraEndereco: string
  obraContato: string
  obraResponsavel: string
  tecnico: string
  tecnicoId: string | null
  tecnicosIds?: string[]
  tecnicosNomes?: string[]
  equipeIds?: string[]
  status: StatusAgendamento
  prioridade: PrioridadeAgendamento
  solicitacaoId?: string | null
  observacoesIniciais: string
  // Execução
  checkin?: CheckinInfo | null
  checkout?: CheckoutInfo | null
  checklist: ItemChecklistPreenchido[]
  fotos: EventoFoto[]
  relatorioId?: string | null
  assinaturaResponsavel?: string
  assinaturaResponsavelEm?: string | null
  motivoNaoExecucao?: string
  iniciadoEm?: string | null
  finalizadoEm?: string | null
  criadoOffline?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface ResumoChecklist {
  total: number
  conformes: number
  naoConformes: number
  naoSeAplica: number
  percentualConforme: number
}

export interface RelatorioAtendimento {
  id: string
  agendamentoId?: string | null
  equipamentoId?: string | null
  equipamentoCodigo: string
  tipoServico: string
  obraId?: string | null
  obraNome: string
  tecnico: string
  tecnicoId?: string | null
  data: string
  checkinHora: string
  checkoutHora: string
  duracao: string
  localizacao: string
  checklist: ItemChecklistPreenchido[]
  resumoChecklist?: ResumoChecklist | null
  tipoChecklist?: string
  fotos: EventoFoto[]
  qtdFotos: number
  observacoes: string
  responsavelObra: string
  houveNaoConformidade?: boolean
  operacaoInterrompida?: boolean
  assinaturaResponsavelObra?: string
  assinaturaResponsavelObraEm?: string | null
  latitudeCheckin?: number | null
  longitudeCheckin?: number | null
  criadoOffline?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface NovoAgendamentoPayload {
  data: string
  horario: string
  tipoServico: string
  equipamentoId?: string | null
  equipamentoCodigo?: string
  obraId?: string | null
  obraNome?: string
  obraEndereco?: string
  obraContato?: string
  obraResponsavel?: string
  tecnico: string
  tecnicoId?: string | null
  /** Técnicos escalados (além do principal) — seleção múltipla no agendamento */
  tecnicosIds?: string[]
  tecnicosNomes?: string[]
  /** Equipes escaladas na tarefa */
  equipeIds?: string[]
  prioridade?: PrioridadeAgendamento
  solicitacaoId?: string | null
  observacoesIniciais?: string
}

export interface FinalizarAtendimentoPayload {
  agendamentoId: string
  checklist: ItemChecklistPreenchido[]
  fotos: EventoFoto[]
  observacoes: string
  responsavelObra: string
  assinaturaResponsavelObra?: string
  houveNaoConformidade?: boolean
  operacaoInterrompida?: boolean
  resumoChecklist: ResumoChecklist
  tipoChecklist?: string
}

export const STATUS_AGENDAMENTO_LABEL: Record<StatusAgendamento, string> = {
  Agendado: 'Agendado',
  'Em deslocamento': 'Em deslocamento',
  'Em atendimento': 'Em atendimento',
  Finalizado: 'Finalizado',
  Cancelado: 'Cancelado',
}

export const PRIORIDADE_LABEL: Record<PrioridadeAgendamento, string> = {
  baixa: 'Baixa',
  normal: 'Normal',
  alta: 'Alta',
  urgente: 'Urgente',
}

export const TIPOS_SERVICO_CAMPO = [
  'Manutenção preventiva',
  'Manutenção corretiva',
  'Inspeção / vistoria',
  'Montagem',
  'Desmontagem',
  'Ascensão',
  'Entrega técnica',
  'Emergência',
] as const

/** Duração legível entre dois horários HH:MM (ex.: "2h 15min") */
export function calcularDuracao(checkinHora: string, checkoutHora: string): string {
  const parse = (h: string) => {
    const [hh, mm] = (h || '00:00').split(':').map((v) => parseInt(v, 10) || 0)
    return hh * 60 + mm
  }
  const diff = parse(checkoutHora) - parse(checkinHora)
  if (Number.isNaN(diff) || diff <= 0) return '—'
  const horas = Math.floor(diff / 60)
  const minutos = diff % 60
  if (horas === 0) return `${minutos}min`
  if (minutos === 0) return `${horas}h`
  return `${horas}h ${minutos}min`
}

/** Hora atual no formato HH:MM */
export function horaAgora(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** Data de hoje no formato YYYY-MM-DD (fuso local) */
export function dataHoje(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Formata YYYY-MM-DD para DD/MM/AAAA */
export function formatarData(iso: string): string {
  if (!iso) return '—'
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}
