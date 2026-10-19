import { supabase } from '@/lib/supabase/client'
import {
  DocumentoEmpresa,
  TecnicoPerfil,
  TecnicoCertificado,
  Contrato,
  VinculoTecnicoObra,
  AuditoriaAcesso,
  AlertaVencimentoItem,
  AcaoAuditoria,
  TipoDocumentoAuditoria,
} from '@/types/documentosContratos'

// ==========================================
// UPLOAD DE ARQUIVOS
// ==========================================
export async function uploadDocumentoContrato(
  file: File,
  pasta:
    | 'documentos_empresa'
    | 'contratos'
    | 'certificados'
    | 'fotos_tecnicos' = 'documentos_empresa',
): Promise<{ url: string; nomeArquivo: string; error: any }> {
  try {
    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
    const fileName = `${pasta}/${Date.now()}_${cleanName}`

    const { error: uploadError } = await supabase.storage
      .from('altgruas-arquivos')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: true,
      })

    if (uploadError) {
      console.warn('Erro ao enviar arquivo para o Storage:', uploadError)
      return { url: URL.createObjectURL(file), nomeArquivo: file.name, error: uploadError }
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('altgruas-arquivos').getPublicUrl(fileName)

    return { url: publicUrl, nomeArquivo: file.name, error: null }
  } catch (err) {
    console.error('Falha no upload do arquivo:', err)
    return { url: URL.createObjectURL(file), nomeArquivo: file.name, error: err }
  }
}

// ==========================================
// 1. DOCUMENTOS DA EMPRESA
// ==========================================
export async function carregarDocumentosEmpresa(): Promise<DocumentoEmpresa[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('documentos_empresa')
    .select('*')
    .order('data_vencimento', { ascending: true, nullsFirst: false })

  if (error || !data) {
    console.error('Erro ao carregar documentos da empresa:', error)
    return []
  }

  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)

  return data.map((d: any) => {
    let statusCalculado = d.status || 'ativo'
    if (d.data_vencimento) {
      const dtVenc = new Date(d.data_vencimento)
      dtVenc.setHours(0, 0, 0, 0)
      const diffDias = Math.ceil((dtVenc.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
      if (diffDias <= 0) {
        statusCalculado = 'vencido'
      } else if (diffDias <= 60 && statusCalculado !== 'arquivado') {
        statusCalculado = 'alerta'
      }
    }

    return {
      id: d.id,
      nome: d.nome,
      categoria: d.categoria,
      descricao: d.descricao || '',
      dataEmissao: d.data_emissao,
      dataVencimento: d.data_vencimento,
      arquivoUrl: d.arquivo_url,
      nomeArquivo: d.nome_arquivo || '',
      tamanho: d.tamanho || '',
      status: statusCalculado,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }
  })
}

export async function salvarDocumentoEmpresa(
  doc: Partial<DocumentoEmpresa>,
): Promise<{ data: DocumentoEmpresa | null; error: any }> {
  const client = supabase as any
  const payload: any = {
    nome: doc.nome,
    categoria: doc.categoria,
    descricao: doc.descricao || '',
    data_emissao: doc.dataEmissao,
    data_vencimento: doc.dataVencimento || null,
    arquivo_url: doc.arquivoUrl,
    nome_arquivo: doc.nomeArquivo || '',
    tamanho: doc.tamanho || '',
    status: doc.status || 'ativo',
    updated_at: new Date().toISOString(),
  }

  if (doc.id) {
    payload.id = doc.id
  }

  const { data, error } = await client.from('documentos_empresa').upsert(payload).select().single()

  if (error) {
    console.error('Erro ao salvar documento da empresa:', error)
    return { data: null, error }
  }

  return {
    data: {
      id: data.id,
      nome: data.nome,
      categoria: data.categoria,
      descricao: data.descricao || '',
      dataEmissao: data.data_emissao,
      dataVencimento: data.data_vencimento,
      arquivoUrl: data.arquivo_url,
      nomeArquivo: data.nome_arquivo,
      tamanho: data.tamanho,
      status: data.status,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    error: null,
  }
}

export async function excluirDocumentoEmpresa(id: string): Promise<boolean> {
  const client = supabase as any
  const { error } = await client.from('documentos_empresa').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir documento:', error)
    return false
  }
  return true
}

// ==========================================
// 2. PERFIS DOS TÉCNICOS & CERTIFICADOS
// ==========================================
export async function carregarTecnicosPerfis(): Promise<TecnicoPerfil[]> {
  const client = supabase as any
  const { data: tecs, error: errTec } = await client
    .from('tecnicos_perfis')
    .select('*')
    .order('nome_completo', { ascending: true })

  if (errTec || !tecs) {
    console.error('Erro ao carregar técnicos:', errTec)
    return []
  }

  const { data: certs } = await client
    .from('tecnico_certificados')
    .select('*')
    .order('data_validade', { ascending: true, nullsFirst: false })

  const certsMap = new Map<string, TecnicoCertificado[]>()
  if (certs) {
    for (const c of certs) {
      const list = certsMap.get(c.tecnico_id) || []
      list.push({
        id: c.id,
        tecnicoId: c.tecnico_id,
        curso: c.curso,
        tipoNr: c.tipo_nr || '',
        cargaHoraria: c.carga_horaria || '',
        instituicao: c.instituicao || '',
        dataEmissao: c.data_emissao,
        dataValidade: c.data_validade,
        arquivoUrl: c.arquivo_url,
        nomeArquivo: c.nome_arquivo || '',
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      })
      certsMap.set(c.tecnico_id, list)
    }
  }

  return tecs.map((t: any) => ({
    id: t.id,
    nomeCompleto: t.nome_completo,
    funcao: t.funcao,
    experienciaTempo: t.experiencia_tempo || '',
    curriculoResumido: t.curriculo_resumido || '',
    fotoUrl: t.foto_url || '',
    status: t.status || 'ativo',
    telefone: t.telefone || '',
    email: t.email || '',
    userId: t.user_id || null,
    certificados: certsMap.get(t.id) || [],
    createdAt: t.created_at,
    updatedAt: t.updated_at,
  }))
}

export async function salvarTecnicoPerfil(
  tecnico: Partial<TecnicoPerfil>,
): Promise<{ data: TecnicoPerfil | null; error: any }> {
  const client = supabase as any
  const payload: any = {
    nome_completo: tecnico.nomeCompleto,
    funcao: tecnico.funcao,
    experiencia_tempo: tecnico.experienciaTempo || '',
    curriculo_resumido: tecnico.curriculoResumido || '',
    foto_url: tecnico.fotoUrl || '',
    status: tecnico.status || 'ativo',
    telefone: tecnico.telefone || '',
    email: tecnico.email || '',
    user_id: tecnico.userId || null,
    updated_at: new Date().toISOString(),
  }

  if (tecnico.id) {
    payload.id = tecnico.id
  }

  const { data, error } = await client.from('tecnicos_perfis').upsert(payload).select().single()

  if (error) {
    console.error('Erro ao salvar técnico:', error)
    return { data: null, error }
  }

  return {
    data: {
      id: data.id,
      nomeCompleto: data.nome_completo,
      funcao: data.funcao,
      experienciaTempo: data.experiencia_tempo,
      curriculoResumido: data.curriculo_resumido,
      fotoUrl: data.foto_url,
      status: data.status,
      telefone: data.telefone,
      email: data.email,
      userId: data.user_id,
      certificados: tecnico.certificados || [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    error: null,
  }
}

export async function excluirTecnicoPerfil(id: string): Promise<boolean> {
  const client = supabase as any
  const { error } = await client.from('tecnicos_perfis').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir técnico:', error)
    return false
  }
  return true
}

export async function salvarTecnicoCertificado(
  cert: Partial<TecnicoCertificado>,
): Promise<{ data: TecnicoCertificado | null; error: any }> {
  const client = supabase as any
  const payload: any = {
    tecnico_id: cert.tecnicoId,
    curso: cert.curso,
    tipo_nr: cert.tipoNr || '',
    carga_horaria: cert.cargaHoraria || '',
    instituicao: cert.instituicao || '',
    data_emissao: cert.dataEmissao,
    data_validade: cert.dataValidade || null,
    arquivo_url: cert.arquivoUrl,
    nome_arquivo: cert.nomeArquivo || '',
    updated_at: new Date().toISOString(),
  }

  if (cert.id) {
    payload.id = cert.id
  }

  const { data, error } = await client
    .from('tecnico_certificados')
    .upsert(payload)
    .select()
    .single()

  if (error) {
    console.error('Erro ao salvar certificado:', error)
    return { data: null, error }
  }

  return {
    data: {
      id: data.id,
      tecnicoId: data.tecnico_id,
      curso: data.curso,
      tipoNr: data.tipo_nr,
      cargaHoraria: data.carga_horaria,
      instituicao: data.instituicao,
      dataEmissao: data.data_emissao,
      dataValidade: data.data_validade,
      arquivoUrl: data.arquivo_url,
      nomeArquivo: data.nome_arquivo,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    error: null,
  }
}

export async function excluirTecnicoCertificado(id: string): Promise<boolean> {
  const client = supabase as any
  const { error } = await client.from('tecnico_certificados').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir certificado:', error)
    return false
  }
  return true
}

// ==========================================
// 3. CONTRATOS & ADITIVOS
// ==========================================
export async function carregarContratos(): Promise<Contrato[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('contratos')
    .select('*, construtoras(id, nome)')
    .order('data_inicio', { ascending: false })

  if (error || !data) {
    console.error('Erro ao carregar contratos:', error)
    return []
  }

  return data.map((c: any) => ({
    id: c.id,
    construtoraId: c.construtora_id,
    construtoraNome: c.construtoras?.nome || '',
    numeroContrato: c.numero_contrato || '',
    titulo: c.titulo,
    escopoServico: c.escopo_servico || '',
    dataInicio: c.data_inicio,
    dataFim: c.data_fim,
    status: c.status || 'ativo',
    arquivoAssinadoUrl: c.arquivo_assinado_url,
    arquivoAssinadoNome: c.arquivo_assinado_nome || '',
    aditivos: Array.isArray(c.aditivos) ? c.aditivos : [],
    observacoes: c.observacoes || '',
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }))
}

export async function salvarContrato(
  contrato: Partial<Contrato>,
): Promise<{ data: Contrato | null; error: any }> {
  const client = supabase as any
  const payload: any = {
    construtora_id: contrato.construtoraId,
    numero_contrato: contrato.numeroContrato || '',
    titulo: contrato.titulo,
    escopo_servico: contrato.escopoServico || '',
    data_inicio: contrato.dataInicio,
    data_fim: contrato.dataFim || null,
    status: contrato.status || 'ativo',
    arquivo_assinado_url: contrato.arquivoAssinadoUrl,
    arquivo_assinado_nome: contrato.arquivoAssinadoNome || '',
    aditivos: contrato.aditivos || [],
    observacoes: contrato.observacoes || '',
    updated_at: new Date().toISOString(),
  }

  if (contrato.id) {
    payload.id = contrato.id
  }

  const { data, error } = await client
    .from('contratos')
    .upsert(payload)
    .select('*, construtoras(id, nome)')
    .single()

  if (error) {
    console.error('Erro ao salvar contrato:', error)
    return { data: null, error }
  }

  return {
    data: {
      id: data.id,
      construtoraId: data.construtora_id,
      construtoraNome: data.construtoras?.nome || '',
      numeroContrato: data.numero_contrato,
      titulo: data.titulo,
      escopoServico: data.escopo_servico,
      dataInicio: data.data_inicio,
      dataFim: data.data_fim,
      status: data.status,
      arquivoAssinadoUrl: data.arquivo_assinado_url,
      arquivoAssinadoNome: data.arquivo_assinado_nome,
      aditivos: Array.isArray(data.aditivos) ? data.aditivos : [],
      observacoes: data.observacoes,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    error: null,
  }
}

export async function excluirContrato(id: string): Promise<boolean> {
  const client = supabase as any
  const { error } = await client.from('contratos').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir contrato:', error)
    return false
  }
  return true
}

// ==========================================
// 4. VÍNCULOS TÉCNICOS-OBRAS/CONTRATOS
// ==========================================
export async function carregarVinculosTecnicosObras(): Promise<VinculoTecnicoObra[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('vinculos_tecnicos_obras')
    .select('*, obras(id, nome), construtoras(id, nome), tecnicos_perfis(*)')
    .order('created_at', { ascending: false })

  if (error || !data) {
    console.error('Erro ao carregar vinculos tecnicos-obras:', error)
    return []
  }

  return data.map((v: any) => ({
    id: v.id,
    tecnicoId: v.tecnico_id,
    obraId: v.obra_id,
    obraNome: v.obras?.nome || '',
    contratoId: v.contrato_id,
    construtoraId: v.construtora_id,
    construtoraNome: v.construtoras?.nome || '',
    funcaoDesignada: v.funcao_designada || '',
    dataInicio: v.data_inicio,
    dataFim: v.data_fim,
    ativo: Boolean(v.ativo),
    tecnico: v.tecnicos_perfis
      ? {
          id: v.tecnicos_perfis.id,
          nomeCompleto: v.tecnicos_perfis.nome_completo,
          funcao: v.tecnicos_perfis.funcao,
          experienciaTempo: v.tecnicos_perfis.experiencia_tempo,
          curriculoResumido: v.tecnicos_perfis.curriculo_resumido,
          fotoUrl: v.tecnicos_perfis.foto_url,
          status: v.tecnicos_perfis.status,
          telefone: v.tecnicos_perfis.telefone,
          email: v.tecnicos_perfis.email,
          userId: v.tecnicos_perfis.user_id,
          createdAt: v.tecnicos_perfis.created_at,
          updatedAt: v.tecnicos_perfis.updated_at,
        }
      : undefined,
  }))
}

export async function salvarVinculoTecnicoObra(
  vinculo: Partial<VinculoTecnicoObra>,
): Promise<{ data: VinculoTecnicoObra | null; error: any }> {
  const client = supabase as any
  const payload: any = {
    tecnico_id: vinculo.tecnicoId,
    obra_id: vinculo.obraId || null,
    contrato_id: vinculo.contratoId || null,
    construtora_id: vinculo.construtoraId || null,
    funcao_designada: vinculo.funcaoDesignada || '',
    data_inicio: vinculo.dataInicio || new Date().toISOString().split('T')[0],
    data_fim: vinculo.dataFim || null,
    ativo: vinculo.ativo ?? true,
  }

  if (vinculo.id) {
    payload.id = vinculo.id
  }

  const { data, error } = await client
    .from('vinculos_tecnicos_obras')
    .upsert(payload)
    .select('*, obras(id, nome), construtoras(id, nome)')
    .single()

  if (error) {
    console.error('Erro ao salvar vinculo tecnico:', error)
    return { data: null, error }
  }

  return {
    data: {
      id: data.id,
      tecnicoId: data.tecnico_id,
      obraId: data.obra_id,
      obraNome: data.obras?.nome || '',
      contratoId: data.contrato_id,
      construtoraId: data.construtora_id,
      construtoraNome: data.construtoras?.nome || '',
      funcaoDesignada: data.funcao_designada,
      dataInicio: data.data_inicio,
      dataFim: data.data_fim,
      ativo: Boolean(data.ativo),
    },
    error: null,
  }
}

export async function excluirVinculoTecnicoObra(id: string): Promise<boolean> {
  const client = supabase as any
  const { error } = await client.from('vinculos_tecnicos_obras').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir vinculo:', error)
    return false
  }
  return true
}

// ==========================================
// 5. AUDITORIA DE ACESSOS (VISUALIZAÇÃO / DOWNLOAD)
// ==========================================
export async function registrarAuditoriaAcesso(params: {
  usuarioId?: string | null
  usuarioNome?: string
  usuarioEmail?: string
  usuarioPapel?: string
  construtoraId?: string | null
  construtoraNome?: string
  tipoDocumento: TipoDocumentoAuditoria
  documentoId: string
  documentoNome: string
  acao: AcaoAuditoria
}): Promise<boolean> {
  try {
    const client = supabase as any
    const payload = {
      usuario_id: params.usuarioId || null,
      usuario_nome: params.usuarioNome || 'Usuário',
      usuario_email: params.usuarioEmail || '',
      usuario_papel: params.usuarioPapel || '',
      construtora_id: params.construtoraId || null,
      construtora_nome: params.construtoraNome || '',
      tipo_documento: params.tipoDocumento,
      documento_id: params.documentoId,
      documento_nome: params.documentoNome,
      acao: params.acao,
      user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      created_at: new Date().toISOString(),
    }

    const { error } = await client.from('auditoria_acessos').insert(payload)
    if (error) {
      console.warn('Falha ao registrar auditoria de documento:', error)
      return false
    }
    return true
  } catch (err) {
    console.warn('Erro ao disparar auditoria:', err)
    return false
  }
}

export async function carregarAuditoriaAcessos(filtros?: {
  construtoraId?: string
  diasAtras?: number
  tipoAcao?: AcaoAuditoria
}): Promise<AuditoriaAcesso[]> {
  const client = supabase as any
  let query = client.from('auditoria_acessos').select('*').order('created_at', { ascending: false })

  if (filtros?.construtoraId) {
    query = query.eq('construtora_id', filtros.construtoraId)
  }

  if (filtros?.tipoAcao) {
    query = query.eq('acao', filtros.tipoAcao)
  }

  if (filtros?.diasAtras) {
    const limite = new Date()
    limite.setDate(limite.getDate() - filtros.diasAtras)
    query = query.gte('created_at', limite.toISOString())
  }

  const { data, error } = await query.limit(300)

  if (error || !data) {
    console.error('Erro ao carregar auditoria de acessos:', error)
    return []
  }

  return data.map((a: any) => ({
    id: a.id,
    usuarioId: a.usuario_id,
    usuarioNome: a.usuario_nome || 'Usuário',
    usuarioEmail: a.usuario_email || '',
    usuarioPapel: a.usuario_papel || '',
    construtoraId: a.construtora_id,
    construtoraNome: a.construtora_nome || '',
    tipoDocumento: a.tipo_documento,
    documentoId: a.documento_id,
    documentoNome: a.documento_nome,
    acao: a.acao,
    ipAddress: a.ip_address || '',
    userAgent: a.user_agent || '',
    createdAt: a.created_at,
  }))
}

// ==========================================
// 6. ALERTAS AUTOMÁTICOS DE VENCIMENTO (60, 30, 7 DIAS)
// ==========================================
export function calcularAlertasVencimento(
  docs: DocumentoEmpresa[],
  tecnicos: TecnicoPerfil[],
): AlertaVencimentoItem[] {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const itens: AlertaVencimentoItem[] = []

  // Documentos da empresa
  for (const doc of docs) {
    if (!doc.dataVencimento || doc.status === 'arquivado') continue
    const dt = new Date(doc.dataVencimento)
    dt.setHours(0, 0, 0, 0)
    const diffDias = Math.ceil((dt.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDias <= 60) {
      let gravidade: AlertaVencimentoItem['gravidade'] = 'moderado'
      if (diffDias <= 0) gravidade = 'vencido'
      else if (diffDias <= 7) gravidade = 'critico'
      else if (diffDias <= 30) gravidade = 'atencao'

      itens.push({
        id: `doc-${doc.id}`,
        origem: 'documento_empresa',
        titulo: doc.nome,
        referenciaNome: 'AltGruas Equipamentos',
        categoriaOuCurso: doc.categoria,
        dataVencimento: doc.dataVencimento,
        diasParaVencer: diffDias,
        gravidade,
        arquivoUrl: doc.arquivoUrl,
      })
    }
  }

  // Certificados dos técnicos
  for (const tec of tecnicos) {
    if (tec.status === 'inativo') continue
    for (const cert of tec.certificados || []) {
      if (!cert.dataValidade) continue
      const dt = new Date(cert.dataValidade)
      dt.setHours(0, 0, 0, 0)
      const diffDias = Math.ceil((dt.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))

      if (diffDias <= 60) {
        let gravidade: AlertaVencimentoItem['gravidade'] = 'moderado'
        if (diffDias <= 0) gravidade = 'vencido'
        else if (diffDias <= 7) gravidade = 'critico'
        else if (diffDias <= 30) gravidade = 'atencao'

        itens.push({
          id: `cert-${cert.id}`,
          origem: 'certificado_tecnico',
          titulo: cert.curso,
          referenciaNome: `Técnico: ${tec.nomeCompleto}`,
          categoriaOuCurso: cert.tipoNr
            ? `${cert.tipoNr} · ${cert.cargaHoraria || ''}`
            : 'Certificado',
          dataVencimento: cert.dataValidade,
          diasParaVencer: diffDias,
          gravidade,
          arquivoUrl: cert.arquivoUrl,
        })
      }
    }
  }

  // Ordena por criticidade: vencidos primeiro, depois os menores prazos
  return itens.sort((a, b) => a.diasParaVencer - b.diasParaVencer)
}

// ==========================================
// 7. RESUMO SEMANAL PARA O ADMINISTRADOR (ÚLTIMOS 7 DIAS)
// ==========================================
export interface ResumoSemanalAcessos {
  periodoInicio: string
  periodoFim: string
  totalAcessos: number
  totalVisualizacoes: number
  totalDownloads: number
  construtorasDistintas: number
  rankingConstrutoras: {
    construtoraNome: string
    visualizacoes: number
    downloads: number
    total: number
  }[]
  documentosMaisBaixados: {
    documentoNome: string
    downloads: number
  }[]
}

export function gerarResumoSemanal(auditorias: AuditoriaAcesso[]): ResumoSemanalAcessos {
  const agora = new Date()
  const seteDiasAtras = new Date()
  seteDiasAtras.setDate(seteDiasAtras.getDate() - 7)

  const auditoriasSemana = auditorias.filter(
    (a) => new Date(a.createdAt) >= seteDiasAtras && new Date(a.createdAt) <= agora,
  )

  let totalVisualizacoes = 0
  let totalDownloads = 0
  const construtorasMap = new Map<string, { visualizacoes: number; downloads: number }>()
  const docsDownloadsMap = new Map<string, number>()

  for (const item of auditoriasSemana) {
    if (item.acao === 'visualizou') totalVisualizacoes++
    if (item.acao === 'baixou') {
      totalDownloads++
      const c = docsDownloadsMap.get(item.documentoNome) || 0
      docsDownloadsMap.set(item.documentoNome, c + 1)
    }

    const cNome = item.construtoraNome || 'Equipe Interna / Não informada'
    const atual = construtorasMap.get(cNome) || { visualizacoes: 0, downloads: 0 }
    if (item.acao === 'visualizou') atual.visualizacoes++
    if (item.acao === 'baixou') atual.downloads++
    construtorasMap.set(cNome, atual)
  }

  const rankingConstrutoras = Array.from(construtorasMap.entries())
    .map(([construtoraNome, v]) => ({
      construtoraNome,
      visualizacoes: v.visualizacoes,
      downloads: v.downloads,
      total: v.visualizacoes + v.downloads,
    }))
    .sort((a, b) => b.total - a.total)

  const documentosMaisBaixados = Array.from(docsDownloadsMap.entries())
    .map(([documentoNome, downloads]) => ({ documentoNome, downloads }))
    .sort((a, b) => b.downloads - a.downloads)

  return {
    periodoInicio: seteDiasAtras.toLocaleDateString('pt-BR'),
    periodoFim: agora.toLocaleDateString('pt-BR'),
    totalAcessos: auditoriasSemana.length,
    totalVisualizacoes,
    totalDownloads,
    construtorasDistintas: construtorasMap.size,
    rankingConstrutoras,
    documentosMaisBaixados,
  }
}
