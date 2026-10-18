export interface ItemChecklistRastreabilidade {
  item: string
  status: 'Conforme' | 'Não conforme'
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
  fotos?: string[]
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
  fotos?: string[]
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
