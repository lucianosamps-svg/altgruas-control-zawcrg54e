export type CategoriaDocumentoEmpresa =
  | 'CNPJ'
  | 'Contrato Social'
  | 'Alvará'
  | 'Certidão Federal'
  | 'Certidão Estadual'
  | 'Certidão Municipal'
  | 'Certidão FGTS'
  | 'Certidão Trabalhista (CNDT)'
  | 'ART'
  | 'Apólice de Seguro'
  | 'Licença Ambiental / Operacional'
  | 'Certificação NR-18 / NR-35'
  | 'Outros'

export const CATEGORIAS_DOCUMENTOS_EMPRESA: CategoriaDocumentoEmpresa[] = [
  'CNPJ',
  'Contrato Social',
  'Alvará',
  'Certidão Federal',
  'Certidão Estadual',
  'Certidão Municipal',
  'Certidão FGTS',
  'Certidão Trabalhista (CNDT)',
  'ART',
  'Apólice de Seguro',
  'Licença Ambiental / Operacional',
  'Certificação NR-18 / NR-35',
  'Outros',
]

export type StatusDocumento = 'ativo' | 'alerta' | 'vencido' | 'arquivado'

export interface DocumentoEmpresa {
  id: string
  nome: string
  categoria: CategoriaDocumentoEmpresa
  descricao?: string
  dataEmissao: string
  dataVencimento?: string | null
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
  tipoNr?: string // 'NR-11', 'NR-35', 'NR-18', 'Outro'
  cargaHoraria?: string
  instituicao?: string
  dataEmissao: string
  dataValidade?: string | null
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
  tecnico?: TecnicoPerfil
}

export type TipoDocumentoAuditoria =
  | 'documento_empresa'
  | 'contrato'
  | 'aditivo'
  | 'certificado_tecnico'
  | 'perfil_tecnico'

export type AcaoAuditoria = 'visualizou' | 'baixou'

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
  referenciaNome: string // ex: nome da empresa ou do técnico
  categoriaOuCurso: string
  dataVencimento: string
  diasParaVencer: number
  gravidade: 'vencido' | 'critico' | 'atencao' | 'moderado' // vencido (<=0), critico (<=7), atencao (<=30), moderado (<=60)
  arquivoUrl?: string
}
