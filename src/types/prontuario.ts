export type TipoEquipamento = 'grua_torre_fixa' | 'grua_ascensional' | 'elevador_cremalheira'

export type StatusEquipamento = 'em_obra' | 'em_manutencao' | 'parado' | 'desmobilizado'

export interface Equipamento {
  id: string
  numeroSerie: string
  fabricante: string
  modelo: string
  tipo: TipoEquipamento
  capacidadeCarga: string // ex: "6.000 kg"
  alturaMaxima: string // ex: "45 m"
  anoFabricacao: number
  status: StatusEquipamento
  obraId: string
  responsavelTecnico: string
  horasUso: number // Horímetro atual
  dataAquisicao?: string
}

export type PerfilAcessoConstrutora = 'base' | 'nero' | 'base_nero' | 'demonstracao' | 'suspenso'
export type DecisaoEncerramento = 'demonstracao' | 'suspender'
export type StatusComercial = 'ativo' | 'somente_leitura' | 'suspenso'

export interface Construtora {
  id: string
  nome: string
  cnpj?: string
  contato?: string
  email?: string
  telefone?: string
  endereco?: string
  clienteBase?: boolean
  clienteNero?: boolean
  demoAtivadoEm?: string
  perfilAcesso?: PerfilAcessoConstrutora
  decisaoEncerramento?: DecisaoEncerramento
  statusComercial?: StatusComercial
  createdAt?: string
  updatedAt?: string
}

export interface Fabricante {
  id: string
  nome: string
  createdAt?: string
  updatedAt?: string
}

export interface Obra {
  id: string
  nome: string
  cliente: string
  construtoraId?: string
  endereco: string
  contato: string
  responsavelTecnico: string
  dataInicio?: string
}

export type TipoEvento =
  | 'preventiva'
  | 'corretiva'
  | 'inspecao'
  | 'laudo'
  | 'avaria'
  | 'troca_peca'
  | 'montagem'

export interface PecaSubstituida {
  nome: string
  quantidade: number
  valorUnitario: number
}

export interface EventoFoto {
  id: string
  url: string
  legenda?: string
  dataHora: string
  latitude: number
  longitude: number
  local: string
}

export type StatusItemChecklist = 'conforme' | 'nao_conforme' | 'nao_se_aplica'

export interface ItemChecklistPreenchido {
  id: string
  categoria: string
  norma: string // ex: "NR-18.10.12" ou "NR-35.4"
  item: string
  status: StatusItemChecklist
  observacao?: string
}

export interface ChecklistResumo {
  total: number
  conformes: number
  naoConformes: number
  naoSeAplica: number
}

// 10 tipos de registro do ecossistema NeRo
export type TipoRegistroNeRo =
  | 'Checklist pré-operação'
  | 'Inspeção'
  | 'Ocorrência/anomalia'
  | 'Manutenção'
  | 'Entrega técnica'
  | 'Evento de frota'
  | 'Orientação/treinamento'
  | 'Permissão/análise'
  | 'Desvio/plano de ação'
  | 'Prontuário'

export interface PopNeRoItem {
  id: string
  numero: number
  codigo: string // ex: "POP 01"
  categoria: string // "Planejamento", "Instalação/Base", "Carga/Acessórios", "Operação/Pessoas", "Dispositivos/Ambiente", "Grua pequeno porte"
  titulo: string // Situação com potencial de acidente (Diagnóstico)
  tiposRegistro: string[] // Tipos de registros associados (conforme NeRo)
  quandoRegistrar: string // "Antes da operação", "No planejamento", etc.
  descricao?: string
  revisao?: string // ex: "Rev. 01"
  dataRevisao?: string // YYYY-MM-DD ex: "2026-01-15"
  // Conteúdo operacional completo do POP (NeRo)
  avaliacaoRisco?: string // Avaliação técnica do risco diagnosticado
  solucaoProcedimento?: string // Solução / Procedimento operacional proposto
  anexoPdfUrl?: string // URL do documento oficial em PDF
  anexoPdfNome?: string // Nome original do arquivo PDF anexado
}

export interface PopAssociado {
  numero: number
  codigo: string
  titulo: string
  categoria: string
  revisao?: string // ex: "Rev. 01"
  dataRevisao?: string // YYYY-MM-DD
}

export interface GovernancaDocumental {
  elaboradoPor?: string
  revisadoPor?: string
  validadoPor?: string
  aprovadoPor?: string
}

export interface Evento {
  id: string
  equipamentoId: string
  tipo: TipoEvento
  titulo: string
  data: string // YYYY-MM-DD
  descricao: string
  tecnico: string
  horasUso: number // Horímetro na data do evento
  custo: number
  // Campos dinâmicos
  problema?: string
  causa?: string
  solucao?: string
  providencias?: string
  pecas?: PecaSubstituida[]
  fotos?: EventoFoto[]
  checklist?: ItemChecklistPreenchido[]
  // NeRo e Governança
  popsAssociados?: PopAssociado[]
  popsVersoes?: PopAssociado[] // Rastreabilidade imutável de versão (código + revisão + data)
  tipoRegistroNeRo?: TipoRegistroNeRo | string
  elaboradoPor?: string
  revisadoPor?: string
  validadoPor?: string
  aprovadoPor?: string
  // Interrupção de Operação (NeRo)
  operacaoInterrompida?: boolean
  interrompidoPor?: string
  interrompidoPorPapel?: string
  interrompidoEm?: string
}

export type TipoDocumento = 'manual' | 'certificado_ensaio' | 'art' | 'laudo' | 'contrato'

export interface Documento {
  id: string
  equipamentoId: string
  tipo: TipoDocumento
  nomeArquivo: string
  dataEmissao: string // YYYY-MM-DD
  validade: string // YYYY-MM-DD
  tamanho?: string
  numeroRegistro?: string
}

export type PapelUsuario =
  | 'tecnico_manutencao'
  | 'tecnico_diagnostico'
  | 'tecnico' // Compatibilidade retroativa
  | 'gestor'
  | 'admin'
  | 'construtora'
  | 'operador'
  | 'sinaleiro'
  | 'sst'

export interface PerfilUsuario {
  id: string
  email: string
  nome: string
  papel?: PapelUsuario | null
  construtoraId?: string
  construtoraNome?: string
  createdAt?: string
  updatedAt?: string
  isConfirmed?: boolean
  emailConfirmedAt?: string | null
  lastSignInAt?: string | null
  hasProfile?: boolean
}

export type TipoAlerta =
  | 'vencimento_inspecao'
  | 'vencimento_laudo'
  | 'vencimento_art'
  | 'vencimento_garantia'
  | 'vencimento_contrato'
  | 'preventiva_horas'
  | 'preventiva_meses'
  | 'nao_conformidade_nr'

export type GravidadeAlerta = 'critico' | 'atencao' | 'moderado'

export interface AlertaConfig {
  limiarCriticoDias: number // Padrão: 7
  limiarAtencaoDias: number // Padrão: 15
  limiarModeradoDias: number // Padrão: 30
  intervaloPreventivaHoras: number // Padrão: 250h
  intervaloPreventivaMeses: number // Padrão: 3 meses
}

export interface AlertaItem {
  id: string
  tipo: TipoAlerta
  titulo: string
  descricao: string
  equipamentoId: string
  equipamentoNome: string
  equipamentoSerie: string
  obraNome: string
  gravidade: GravidadeAlerta
  diasRestantes?: number // Se negativo = vencido
  horasRestantes?: number
  dataReferencia: string // Data de vencimento ou marco
  resolvido?: boolean
}

// ----------------------------------------------------
// SOLICITAÇÕES DE SERVIÇO (Portal Construtora & Gestão Interna)
// ----------------------------------------------------
export type TipoSolicitacaoServico =
  | 'manutencao_corretiva'
  | 'manutencao_preventiva'
  | 'ascensao'
  | 'montagem_desmontagem'
  | 'vistoria'
  | 'cotacao_comercial'

export type UrgenciaSolicitacao = 'baixa' | 'normal' | 'urgente'

export type StatusSolicitacao = 'recebida' | 'agendada' | 'em_execucao' | 'concluida'

export type TipoFluxoSolicitacao = 'ordem_servico' | 'orcamento' | 'cotacao_comercial'

export type PapelPretendidoAcesso = 'operador' | 'sinaleiro' | 'sst' | 'gestor'
export type StatusSolicitacaoAcesso = 'pendente' | 'aprovada' | 'recusada' | 'convertida'

export interface SolicitacaoAcesso {
  id: string
  nome: string
  email: string
  telefone: string
  empresa: string
  obra?: string
  papelPretendido: PapelPretendidoAcesso
  observacao?: string
  status: StatusSolicitacaoAcesso
  motivoRecusa?: string
  aprovadoPorId?: string
  aprovadoPorNome?: string
  usuarioCriadoId?: string
  createdAt: string
  updatedAt: string
}

export interface SolicitacaoServico {
  id: string
  construtoraId?: string
  construtoraNome?: string
  equipamentoId?: string
  equipamentoModelo?: string
  equipamentoSerie?: string
  obraNome?: string
  tipo: TipoSolicitacaoServico
  descricao: string
  fotoUrl?: string
  urgencia: UrgenciaSolicitacao
  status: StatusSolicitacao
  tipoFluxo: TipoFluxoSolicitacao
  origem?: string
  contatoTelefone?: string
  interesseComercial?: string
  respostaOrcamento?: string
  valorOrcamento?: number
  eventoId?: string
  recebidaEm: string
  agendadaEm?: string
  emExecucaoEm?: string
  concluidaEm?: string
  solicitanteId?: string
  solicitanteNome?: string
  solicitanteEmail?: string
  atualizadoPorId?: string
  atualizadoPorNome?: string
  createdAt: string
  updatedAt: string
}
