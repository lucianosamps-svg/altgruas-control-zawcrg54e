export type CategoriaDocumentoEmpresa =
  | 'CNPJ'
  | 'Contrato Social'
  | 'Alvará'
  | 'Registro CREA Empresa'
  | 'Registro CREA Responsável Técnico'
  | 'ART (Montagem/Instalação/Ascensão)'
  | 'Contrato Engenheiro Responsável'
  | 'PCMSO'
  | 'PGR'
  | 'ASO Corporativo'
  | 'Certidão Federal'
  | 'Certidão Estadual'
  | 'Certidão Municipal'
  | 'Certidão FGTS'
  | 'Certidão Trabalhista (CNDT)'
  | 'Apólice de Seguro'
  | 'Licença Ambiental / Operacional'
  | 'Certificação NR-18 / NR-35'
  | 'Outros'

export const CATEGORIAS_DOCUMENTOS_EMPRESA: CategoriaDocumentoEmpresa[] = [
  'CNPJ',
  'Contrato Social',
  'Registro CREA Empresa',
  'Registro CREA Responsável Técnico',
  'ART (Montagem/Instalação/Ascensão)',
  'Contrato Engenheiro Responsável',
  'PCMSO',
  'PGR',
  'ASO Corporativo',
  'Alvará',
  'Certidão FGTS',
  'Certidão Trabalhista (CNDT)',
  'Certidão Federal',
  'Certidão Estadual',
  'Certidão Municipal',
  'Apólice de Seguro',
  'Licença Ambiental / Operacional',
  'Certificação NR-18 / NR-35',
  'Outros',
]

// Categorias que normalmente não expiram (ficam marcadas como "vigente")
export const CATEGORIAS_SEM_VALIDADE_PADRAO: CategoriaDocumentoEmpresa[] = [
  'CNPJ',
  'Contrato Social',
  'Contrato Engenheiro Responsável',
]

export type StatusDocumento = 'ativo' | 'alerta' | 'vencido' | 'arquivado' | 'substituido'

export interface DocumentoEmpresa {
  id: string
  nome: string
  categoria: CategoriaDocumentoEmpresa
  descricao?: string
  dataEmissao: string
  dataVencimento?: string | null
  semValidade?: boolean
  versao?: number
  versaoAtual?: boolean
  documentoPaiId?: string | null
  substituidoPorId?: string | null
  arquivoUrl: string
  nomeArquivo: string
  tamanho?: string
  status: StatusDocumento
  createdAt: string
  updatedAt: string
}

export type FuncaoTecnico =
  | 'sinaleiro'
  | 'operador de grua'
  | 'mecânico de manutenção'
  | 'técnico de montagem'
  | 'técnico de segurança'
  | 'técnico de diagnóstico'

export const FUNCOES_TECNICO: FuncaoTecnico[] = [
  'sinaleiro',
  'operador de grua',
  'mecânico de manutenção',
  'técnico de montagem',
  'técnico de segurança',
  'técnico de diagnóstico',
]

// Tipos de certificados da biblioteca dos técnicos
export const TIPOS_CERTIFICADOS_TECNICO = [
  'NR 18 - Condições e Meio Ambiente na Indústria da Construção',
  'NR 35 - Trabalho em Altura',
  'NR 10 - Segurança em Instalações e Serviços em Eletricidade',
  'NR 12 - Segurança no Trabalho em Máquinas e Equipamentos',
  'Certificado de Montador de Grua / Cremalheira',
  'ASO Individual (Atestado de Saúde Ocupacional)',
  'NR 11 - Operador de Grua Torre / Guindastes',
  'Certificado de Sinaleiro / Amarrador de Cargas',
  'Crachá de Identificação Funcional e Habilitação',
  'Outro Certificado / Qualificação',
] as const

export type StatusTecnico = 'ativo' | 'em_formacao' | 'inativo'

export interface TecnicoPerfil {
  id: string
  nomeCompleto: string
  funcao: FuncaoTecnico
  experienciaTempo: string
  curriculoResumido?: string
  fotoUrl?: string
  status: StatusTecnico
  telefone?: string
  email?: string
  userId?: string | null
  certificados?: TecnicoCertificado[]
  createdAt: string
  updatedAt: string
}

export interface TecnicoCertificado {
  id: string
  tecnicoId: string
  curso: string
  tipoNr?: string // 'NR-11', 'NR-35', 'NR-18', 'NR-10', 'NR-12', 'ASO', 'Montador', 'Crachá', 'Outro'
  cargaHoraria?: string
  instituicao?: string
  dataEmissao: string
  dataValidade?: string | null
  obrigatorioEscalacao?: boolean
  observacao?: string
  arquivoUrl: string
  nomeArquivo: string
  createdAt?: string
  updatedAt?: string
}

export type StatusContrato = 'ativo' | 'encerrado' | 'suspenso'

export interface AditivoContrato {
  id: string
  titulo: string
  data: string
  arquivoUrl: string
  nomeArquivo: string
}

export interface Contrato {
  id: string
  construtoraId: string
  construtoraNome?: string
  numeroContrato: string
  titulo: string
  escopoServico?: string
  dataInicio: string
  dataFim?: string | null
  status: StatusContrato
  arquivoAssinadoUrl: string
  arquivoAssinadoNome: string
  aditivos: AditivoContrato[]
  observacoes?: string
  createdAt: string
  updatedAt: string
}

export type StatusEscalacao = 'aprovado' | 'bloqueado_vencido' | 'alerta'

export interface VinculoTecnicoObra {
  id: string
  tecnicoId: string
  obraId?: string | null
  obraNome?: string
  contratoId?: string | null
  construtoraId?: string | null
  construtoraNome?: string
  funcaoDesignada?: string
  dataInicio: string
  dataFim?: string | null
  ativo: boolean
  statusEscalacao?: StatusEscalacao
  bloqueadoMotivo?: string
  tecnico?: TecnicoPerfil
}

// ==========================================
// PACOTES DE FECHAMENTO DE CONTRATO
// ==========================================
export interface ItemManifestoPacote {
  tipo: 'documento_empresa' | 'certificado_tecnico' | 'contrato'
  id: string
  titulo: string
  categoriaOuCurso: string
  referencia: string // 'AltGruas' ou nome do técnico
  dataValidade?: string | null
  versao?: number
  arquivoUrl: string
  nomeArquivo: string
}

export type StatusPacote = 'rascunho' | 'pronto' | 'enviado' | 'arquivado'

export interface PacoteFechamento {
  id: string
  titulo: string
  codigo: string
  construtoraId: string
  construtoraNome?: string
  contratoId?: string | null
  contratoNumero?: string
  obraId?: string | null
  obraNome?: string
  status: StatusPacote
  descricao?: string
  documentosEmpresaIds: string[]
  tecnicosIds: string[]
  certificadosIds: string[]
  itensManifesto: ItemManifestoPacote[]
  versaoPacote: number
  arquivoConsolidadoUrl?: string
  arquivoConsolidadoNome?: string
  criadoPorId?: string | null
  criadoPorNome?: string
  createdAt: string
  updatedAt: string
}

// ==========================================
// HISTÓRICO DE ENVIOS DE DOCUMENTOS / PACOTES
// ==========================================
export type CanalEnvio = 'portal' | 'email_notificado' | 'whatsapp_link' | 'presencial'
export type StatusEnvio = 'disponivel_portal' | 'baixado_cliente' | 'pendente'

export interface EnvioDocumento {
  id: string
  pacoteId?: string | null
  pacoteTitulo?: string
  construtoraId: string
  construtoraNome?: string
  contratoId?: string | null
  obraId?: string | null
  obraNome?: string
  titulo: string
  canalEnvio: CanalEnvio
  destinatarioNome: string
  destinatarioEmail: string
  versaoEnviada: number
  resumoItens: {
    nome: string
    tipo: string
    versao: number
    validade?: string | null
  }[]
  enviadoPorId?: string | null
  enviadoPorNome: string
  statusEnvio: StatusEnvio
  observacoes?: string
  createdAt: string
}

export type TipoDocumentoAuditoria =
  | 'documento_empresa'
  | 'contrato'
  | 'aditivo'
  | 'certificado_tecnico'
  | 'perfil_tecnico'
  | 'pacote_fechamento'
  | 'dossie_consolidado'

export type AcaoAuditoria = 'visualizou' | 'baixou' | 'enviou' | 'gerou_pacote'

export interface AuditoriaAcesso {
  id: string
  usuarioId?: string | null
  usuarioNome: string
  usuarioEmail: string
  usuarioPapel: string
  construtoraId?: string | null
  construtoraNome: string
  tipoDocumento: TipoDocumentoAuditoria
  documentoId: string
  documentoNome: string
  acao: AcaoAuditoria
  ipAddress?: string
  userAgent?: string
  createdAt: string
}

export interface AlertaVencimentoItem {
  id: string
  origem: 'documento_empresa' | 'certificado_tecnico'
  titulo: string
  referenciaNome: string // ex: 'AltGruas' ou 'Técnico: Marcos'
  categoriaOuCurso: string
  dataVencimento: string
  diasParaVencer: number
  gravidade: 'vencido' | 'critico' | 'atencao' | 'moderado'
  arquivoUrl?: string
  versao?: number
}
