import type { EventoFoto } from '@/types/prontuario'

export interface ItemChecklistRastreabilidade {
  item: string
  status: 'Conforme' | 'Não conforme'
}

/**
 * Normaliza o jsonb `fotos` para EventoFoto (objeto com url do bucket).
 * Registros antigos gravados como string (base64 ou URL solta) continuam visíveis.
 */
export function normalizarFotos(valor: unknown): EventoFoto[] {
  if (!Array.isArray(valor)) return []
  return valor
    .map((item, i): EventoFoto | null => {
      if (typeof item === 'string') {
        return {
          id: `legado-${i}`,
          url: item,
          dataHora: '',
          latitude: 0,
          longitude: 0,
          local: '',
          tipoMidia: 'foto',
        }
      }
      if (item && typeof item === 'object' && typeof (item as any).url === 'string') {
        return item as EventoFoto
      }
      return null
    })
    .filter((f): f is EventoFoto => f !== null)
}

export interface CheckinInfo {
  data: string
  hora: string
  local: string
  timestamp?: number
}

export interface CheckoutInfo {
  data: string
  hora: string
  duracao: string
  observacoes: string
  responsavelObra: string
}

export type StatusAgendamento =
  | 'Agendado'
  | 'Em rota'
  | 'Em execução'
  | 'Concluído'
  | 'Pendente de sincronização'

export interface AgendamentoServico {
  id: string
  codigo: string
  data: string // YYYY-MM-DD
  horario: string
  tipoServico: string
  equipamentoId?: string
  equipamentoCodigo: string
  obraId?: string
  obraNome: string
  tecnico: string
  tecnicoId?: string
  status: StatusAgendamento
  observacoesIniciais?: string
  checkin?: CheckinInfo | null
  checkout?: CheckoutInfo | null
  checklist?: ItemChecklistRastreabilidade[]
  fotos?: EventoFoto[]
  relatorioId?: string | null
  criadoOffline?: boolean
  createdAt?: string
  updatedAt?: string
}

export type StatusCadeiaAssinatura =
  | 'aguardando_engenheiro'
  | 'aguardando_mestre'
  | 'concluido'
  | 'com_ressalvas'

export interface RelatorioAtendimento {
  id: string // ex: REL-2026-0001
  agendamentoId?: string
  equipamentoId?: string
  equipamentoCodigo: string
  tipoServico: string
  obraId?: string
  obraNome: string
  tecnico: string
  tecnicoId?: string
  data: string // YYYY-MM-DD
  checkinHora: string
  checkoutHora: string
  duracao: string
  localizacao: string
  checklist: ItemChecklistRastreabilidade[]
  fotos?: EventoFoto[]
  qtdFotos: number
  observacoes: string
  responsavelObra: string
  criadoOffline: boolean
  createdAt?: string
  updatedAt?: string
  // Cadeia de Assinatura NR-18/35 (Item 7)
  assinaturaTecnicoNome?: string
  assinaturaTecnicoEm?: string
  engenheiroAprovadorId?: string
  engenheiroAprovadorNome?: string
  engenheiroCrea?: string
  engenheiroAssinadoEm?: string
  sstAcompanhanteNome?: string
  sstRegistro?: string
  sstAcompanhadoEm?: string
  mestreObraNome?: string
  mestreObraAssinadoEm?: string
  statusCadeiaAssinatura?: StatusCadeiaAssinatura
}

export const ITENS_CHECKLIST_PADRAO = [
  'Verificação de cabos',
  'Limitador de carga',
  'Freios',
  'Gancho e trava',
  'Aterramento',
  'Dispositivos de segurança',
  'Estrutura e ancoragens',
  'Comandos e parada de emergência',
] as const

export const TIPOS_SERVICO_AGENDA = [
  'Manutenção preventiva',
  'Manutenção corretiva',
  'Montagem',
  'Desmontagem',
  'Ascensão',
  'Inspeção',
] as const

export const TECNICOS_PADRAO = ['Everson', 'Beto', 'Carlos Eduardo', 'Luiz'] as const
