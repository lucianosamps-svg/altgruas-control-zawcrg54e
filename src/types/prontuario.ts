import type { EspecificacaoTecnicaCotacao } from '@/types/cotacao'

export type TipoEquipamento = 'grua_torre_fixa' | 'grua_ascensional' | 'elevador_cremalheira'

export type StatusEquipamento = 'em_obra' | 'em_manutencao' | 'parado' | 'desmobilizado'

export type TipoProprietarioEquipamento = 'altgruas' | 'construtora' | 'locadora' | 'prestadora'
export type TipoLocalizacaoEquipamento = 'obra' | 'sede'

export interface Equipamento {
  id: string
  numeroSerie: string
  fabricante: string
  modelo: string
  modeloId?: string // Vínculo com a família de equipamentos (Modelo de Equipamento)
  tipo: TipoEquipamento
  capacidadeCarga: string // ex: "6.000 kg"
  alturaMaxima: string // ex: "45 m"
  anoFabricacao: number
  status: StatusEquipamento
  obraId: string
  responsavelTecnico: string
  horasUso: number // Horímetro atual
  dataAquisicao?: string
  // V2: Proprietário e Localização separados
  proprietarioTipo?: TipoProprietarioEquipamento
  proprietarioClienteId?: string
  proprietarioNome?: string
  localizacaoTipo?: TipoLocalizacaoEquipamento
  localizacaoDetalhe?: string
}

// ----------------------------------------------------
// CLIENTE (V2: Módulo próprio - Construtora, Prestadora, Locadora)
// ----------------------------------------------------
export type TipoCliente = 'construtora' | 'prestadora_servico' | 'locadora'

export interface Cliente {
  id: string
  razaoSocial: string
  nomeFantasia?: string
  cnpj?: string
  tipo: TipoCliente
  representanteLegal: string
  email?: string
  telefone?: string
  endereco?: string
  clienteBase?: boolean
  clienteNero?: boolean
  statusComercial?: StatusComercial
  createdAt?: string
  updatedAt?: string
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
  /** Gestores (parceiros comerciais de região) da carteira — gestão pelo lugar da obra. */
  gestoresIds?: string[]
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

/** Régua de medição do prazo da obra (módulo Obra). */
export type ReguaObra = 'laje' | 'paletes' | 'acabamento'

export interface Obra {
  id: string
  nome: string
  cliente: string // Razão social do cliente construtora
  clienteId?: string // FK para clientes
  construtoraId?: string // Legado compatível
  endereco: string
  contato: string
  responsavelTecnico: string
  responsavel?: string
  status?: string // 'em_andamento' | 'concluida' | 'planejamento'
  dataInicio?: string
  // Módulo Obra — acompanhamento de prazo
  pavimentos?: number | null
  passoAscensao?: number
  dataDesmontagem?: string | null
  kpiObra?: ReguaObra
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
  // Mídia em vídeo (opcional): quando presente, quem renderiza usa <video>.
  tipoMidia?: 'foto' | 'video'
  nomeArquivo?: string
  tamanhoBytes?: number
  duracaoSegundos?: number
  // Mídia anexada DEPOIS da conclusão do atendimento (sem refazer o relatório).
  anexadoDepois?: boolean
  anexadoPorNome?: string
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
  revisao?: string
  dataRevisao?: string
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

// ----------------------------------------------------
// PERFIS V2 (9 perfis: 3 AltGruas + 6 Lado Cliente)
// ----------------------------------------------------
export type PerfilUsuarioId =
  | 'admin' // 1. Administrador (AltGruas)
  | 'tecnico_manutencao' // 2. Técnico especialista de manutenção (AltGruas)
  | 'tecnico_diagnostico' // 3. Técnico de diagnóstico e avaliação de risco (AltGruas)
  | 'representante_legal' // 4. Representante legal (Cliente)
  | 'engenheiro' // 5. Engenheiro (Cliente)
  | 'tecnico_seguranca' // 6. Técnico de segurança do trabalho (Cliente)
  | 'mestre_obra' // 7. Mestre de obra (Cliente)
  | 'operador' // 8. Operador de equipamento (Cliente)
  | 'sinaleiro' // 9. Sinaleiro (Cliente)
  // Legados para retrocompatibilidade
  | 'gestor'
  | 'construtora'
  | 'sst'
  | 'tecnico'

export type PapelUsuario = PerfilUsuarioId

export const PAPEIS_LADO_CLIENTE: readonly PerfilUsuarioId[] = [
  'representante_legal',
  'engenheiro',
  'tecnico_seguranca',
  'mestre_obra',
  'operador',
  'sinaleiro',
  'construtora',
  'sst',
] as const

export function isPapelLadoCliente(papel?: string | null): boolean {
  if (!papel) return false
  return (PAPEIS_LADO_CLIENTE as readonly string[]).includes(papel)
}

export interface OpcaoPapelUsuario {
  valor: PapelUsuario
  label: string
  labelCurto: string
  descricao: string
  lado: 'altgruas' | 'cliente'
  apenasAdmin?: boolean
}

export const OPCOES_PAPEIS_SISTEMA: readonly OpcaoPapelUsuario[] = [
  // LADO ALTGRUAS
  {
    valor: 'admin',
    label: '1. Administrador (Acesso global total AltGruas)',
    labelCurto: '1. Administrador',
    descricao: 'Acesso global total AltGruas',
    lado: 'altgruas',
    apenasAdmin: true,
  },
  {
    valor: 'gestor',
    label: '2. Gestor (Lado AltGruas: cadastra empresas, técnicos e visualiza o que cadastrar)',
    labelCurto: '2. Gestor',
    descricao: 'Lado AltGruas: cadastra empresas, técnicos e visualiza o que cadastrar',
    lado: 'altgruas',
    apenasAdmin: true,
  },
  {
    valor: 'tecnico_manutencao',
    label: '3. Técnico especialista de manutenção (Executa serviços em campo e check-in/out)',
    labelCurto: '3. Técnico especialista de manutenção',
    descricao: 'Executa serviços em campo e check-in/out',
    lado: 'altgruas',
    apenasAdmin: false,
  },
  {
    valor: 'tecnico_diagnostico',
    label: '4. Técnico de diagnóstico e avaliação de risco (Avalia risco e Matriz POP NeRo)',
    labelCurto: '4. Técnico de diagnóstico e avaliação de risco',
    descricao: 'Avalia risco e Matriz POP NeRo',
    lado: 'altgruas',
    apenasAdmin: false,
  },
  // LADO CLIENTE
  {
    valor: 'representante_legal',
    label: '4. Representante legal (Dono da conta cliente no app, aprova solicitações)',
    labelCurto: '4. Representante legal',
    descricao: 'Dono da conta cliente no app, aprova solicitações',
    lado: 'cliente',
    apenasAdmin: true,
  },
  {
    valor: 'engenheiro',
    label: '5. Engenheiro (Valida e assina documentos, relatórios e laudos)',
    labelCurto: '5. Engenheiro',
    descricao: 'Valida e assina documentos, relatórios e laudos',
    lado: 'cliente',
    apenasAdmin: true,
  },
  {
    valor: 'tecnico_seguranca',
    label: '6. Técnico de segurança do trabalho (Acompanha SST e desvios)',
    labelCurto: '6. Técnico de segurança do trabalho',
    descricao: 'Acompanha SST e desvios',
    lado: 'cliente',
    apenasAdmin: true,
  },
  {
    valor: 'mestre_obra',
    label: '7. Mestre de obra (Recebe técnico na obra e assina relatórios)',
    labelCurto: '7. Mestre de obra',
    descricao: 'Recebe técnico na obra e assina relatórios',
    lado: 'cliente',
    apenasAdmin: true,
  },
  {
    valor: 'operador',
    label: '8. Operador de equipamento (Checklist diário pré-operação e horímetro)',
    labelCurto: '8. Operador de equipamento',
    descricao: 'Checklist diário pré-operação e horímetro',
    lado: 'cliente',
    apenasAdmin: true,
  },
  {
    valor: 'sinaleiro',
    label: '9. Sinaleiro (Sinalização e comunicação na operação)',
    labelCurto: '9. Sinaleiro',
    descricao: 'Sinalização e comunicação na operação',
    lado: 'cliente',
    apenasAdmin: true,
  },
] as const

export function obterLabelPapelOuCargo(papel?: string | null): string {
  if (!papel) return ''
  switch (papel) {
    case 'admin':
      return 'Administrador'
    case 'gestor':
      return 'Gestor'
    case 'tecnico_manutencao':
    case 'tecnico':
      return 'Técnico especialista de manutenção'
    case 'tecnico_diagnostico':
      return 'Técnico de diagnóstico e avaliação de risco'
    case 'representante_legal':
    case 'construtora':
      return 'Representante legal'
    // 'gestor' já rotulado acima
    case 'engenheiro':
      return 'Engenheiro'
    case 'tecnico_seguranca':
    case 'sst':
      return 'Técnico de segurança do trabalho'
    case 'mestre_obra':
      return 'Mestre de obra'
    case 'operador':
      return 'Operador de equipamento'
    case 'sinaleiro':
      return 'Sinaleiro'
    default:
      return papel
  }
}

export interface PerfilUsuario {
  id: string
  email: string
  nome: string
  papel?: PerfilUsuarioId | null
  clienteId?: string
  clienteNome?: string
  vinculoTipo?: 'altgruas' | 'cliente'
  obraDesignadaId?: string
  cargoFuncao?: string
  construtoraId?: string // retrocompatível
  construtoraNome?: string // retrocompatível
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

export type CategoriaSolicitacao = 'cotacao' | 'atendimento' | 'servico'

export type StatusSolicitacao =
  | 'criada'
  | 'em_analise'
  | 'aprovada'
  | 'rejeitada'
  // retrocompatível
  | 'recebida'
  | 'agendada'
  | 'em_execucao'
  | 'concluida'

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
  clienteId?: string
  clienteNome?: string
  construtoraId?: string // legado
  construtoraNome?: string // legado
  categoria?: CategoriaSolicitacao
  equipamentoId?: string
  equipamentoModelo?: string
  equipamentoSerie?: string
  obraId?: string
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
  /**
   * Especificação técnica estruturada da cotação comercial (wizard de
   * orçamento). Nula em cotações antigas criadas pelo modal simples e em
   * solicitações de serviço comuns.
   */
  especificacaoTecnica?: EspecificacaoTecnicaCotacao
  respostaOrcamento?: string
  valorOrcamento?: number
  justificativaDecisao?: string
  aprovadoPorId?: string
  aprovadoPorNome?: string
  eventoId?: string
  recebidaEm: string
  agendadaEm?: string
  emExecucaoEm?: string
  concluidaEm?: string
  solicitanteId?: string
  empresaSolicitante?: string
  cargoSolicitante?: string
  solicitanteNome?: string
  solicitanteEmail?: string
  atualizadoPorId?: string
  atualizadoPorNome?: string
  createdAt: string
  updatedAt: string
}
