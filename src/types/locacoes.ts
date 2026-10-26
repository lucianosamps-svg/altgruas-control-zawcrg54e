// Módulo Locadora (Control Frota) — tipos das Locações
// Spec: docs/spec-modulo-locadora.md · Migration: 20261026100000_create_locacoes_e_whitelabel.sql

export type StatusLocacao = 'ativa' | 'encerrada' | 'cancelada'

export interface Locacao {
  id: string
  equipamentoId: string
  clienteLocatarioId: string
  obraId?: string | null
  dataInicio: string // YYYY-MM-DD
  dataFimPrevista?: string | null
  dataFimReal?: string | null
  status: StatusLocacao
  responsavelTecnico?: string
  observacoes?: string
  createdAt?: string
  updatedAt?: string
  // Enriquecidos no cliente (join em memória)
  equipamentoNome?: string
  equipamentoSerie?: string
  locatarioNome?: string
  obraNome?: string | null
}

export interface NovaLocacaoPayload {
  equipamentoId: string
  clienteLocatarioId: string
  obraId?: string | null
  dataInicio: string
  dataFimPrevista?: string | null
  responsavelTecnico?: string
  observacoes?: string
}

export const STATUS_LOCACAO_LABEL: Record<StatusLocacao, string> = {
  ativa: 'Ativa',
  encerrada: 'Encerrada',
  cancelada: 'Cancelada',
}
