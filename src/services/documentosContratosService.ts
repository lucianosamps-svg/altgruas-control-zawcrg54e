import { supabase } from '@/lib/supabase/client'
import {
  DocumentoEmpresa,
  TecnicoPerfil,
  TecnicoCertificado,
  Contrato,
  VinculoTecnicoObra,
  AuditoriaAcesso,
  AlertaVencimentoItem,
  PacoteFechamento,
  EnvioDocumento,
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
    | 'fotos_tecnicos'
    | 'pacotes' = 'documentos_empresa',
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
// 1. DOCUMENTOS DA EMPRESA (COM CONTROLE DE VERSÃO)
// ==========================================
export async function carregarDocumentosEmpresa(
  apenasAtuais: boolean = false,
): Promise<DocumentoEmpresa[]> {
  const client = supabase as any
  let query = client
    .from('documentos_empresa')
    .select('*')
    .order('data_vencimento', { ascending: true, nullsFirst: false })

  if (apenasAtuais) {
    query = query.eq('versao_atual', true)
  }

  const { data, error } = await query

  if (error || !data) {
    console.error('Erro ao carregar documentos da empresa:', error)
    return []
  }

  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)

  return data.map((d: any) => {
    let statusCalculado = d.status || 'ativo'
    const semVal = Boolean(d.sem_validade) || !d.data_vencimento

    if (!semVal && d.data_vencimento) {
      const dtVenc = new Date(d.data_vencimento)
      dtVenc.setHours(0, 0, 0, 0)
      const diffDias = Math.ceil((dtVenc.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))
      if (diffDias <= 0) {
        statusCalculado = 'vencido'
      } else if (diffDias <= 60 && statusCalculado !== 'arquivado') {
        statusCalculado = 'alerta'
      }
    } else if (semVal) {
      statusCalculado = 'ativo'
    }

    return {
      id: d.id,
      nome: d.nome,
      categoria: d.categoria,
      descricao: d.descricao || '',
      dataEmissao: d.data_emissao,
      dataVencimento: d.data_vencimento,
      semValidade: semVal,
      versao: d.versao || 1,
      versaoAtual: d.versao_atual ?? true,
      documentoPaiId: d.documento_pai_id || null,
      substituidoPorId: d.substituido_por_id || null,
      arquivoUrl: d.arquivo_url,
      nomeArquivo: d.nome_arquivo || '',
      tamanho: d.tamanho || '',
      status: statusCalculado,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }
  })
}

// Salva documento corporativo — se for nova versão de doc existente, arquiva versão anterior
export async function salvarDocumentoEmpresa(
  doc: Partial<DocumentoEmpresa>,
  substituirDocumentoId?: string,
): Promise<{ data: DocumentoEmpresa | null; error: any }> {
  const client = supabase as any

  // Se estiver substituindo um documento anterior (criação de nova versão):
  if (substituirDocumentoId) {
    const { data: anterior } = await client
      .from('documentos_empresa')
      .select('*')
      .eq('id', substituirDocumentoId)
      .single()

    const novaVersao = (anterior?.versao || 1) + 1
    const paiId = anterior?.documento_pai_id || anterior?.id

    const payloadNovo: any = {
      nome: doc.nome || anterior?.nome,
      categoria: doc.categoria || anterior?.categoria,
      descricao: doc.descricao ?? anterior?.descricao ?? '',
      data_emissao: doc.dataEmissao,
      data_vencimento: doc.semValidade ? null : doc.dataVencimento || null,
      sem_validade: Boolean(doc.semValidade),
      versao: novaVersao,
      versao_atual: true,
      documento_pai_id: paiId,
      arquivo_url: doc.arquivoUrl,
      nome_arquivo: doc.nomeArquivo || '',
      tamanho: doc.tamanho || '',
      status: doc.status || 'ativo',
      updated_at: new Date().toISOString(),
    }

    const { data: novoCriado, error: errNovo } = await client
      .from('documentos_empresa')
      .insert(payloadNovo)
      .select()
      .single()

    if (errNovo || !novoCriado) {
      console.error('Erro ao criar nova versão do documento:', errNovo)
      return { data: null, error: errNovo }
    }

    // Marca versão anterior como substituída/não atual
    await client
      .from('documentos_empresa')
      .update({
        versao_atual: false,
        status: 'substituido',
        substituido_por_id: novoCriado.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', substituirDocumentoId)

    return {
      data: {
        id: novoCriado.id,
        nome: novoCriado.nome,
        categoria: novoCriado.categoria,
        descricao: novoCriado.descricao || '',
        dataEmissao: novoCriado.data_emissao,
        dataVencimento: novoCriado.data_vencimento,
        semValidade: Boolean(novoCriado.sem_validade),
        versao: novoCriado.versao,
        versaoAtual: novoCriado.versao_atual,
        documentoPaiId: novoCriado.documento_pai_id,
        substituidoPorId: novoCriado.substituido_por_id,
        arquivoUrl: novoCriado.arquivo_url,
        nomeArquivo: novoCriado.nome_arquivo,
        tamanho: novoCriado.tamanho,
        status: novoCriado.status,
        createdAt: novoCriado.created_at,
        updatedAt: novoCriado.updated_at,
      },
      error: null,
    }
  }

  // Criação ou edição simples
  const payload: any = {
    nome: doc.nome,
    categoria: doc.categoria,
    descricao: doc.descricao || '',
    data_emissao: doc.dataEmissao,
    data_vencimento: doc.semValidade ? null : doc.dataVencimento || null,
    sem_validade: Boolean(doc.semValidade),
    versao: doc.versao || 1,
    versao_atual: doc.versaoAtual ?? true,
    documento_pai_id: doc.documentoPaiId || null,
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
      semValidade: Boolean(data.sem_validade),
      versao: data.versao || 1,
      versaoAtual: data.versao_atual ?? true,
      documentoPaiId: data.documento_pai_id,
      substituidoPorId: data.substituido_por_id,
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
        obrigatorioEscalacao: c.obrigatorio_escalacao ?? true,
        observacao: c.observacao || '',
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
    obrigatorio_escalacao: cert.obrigatorioEscalacao ?? true,
    observacao: cert.observacao || '',
    arquivo_url: cert.arquivoUrl,
    nome_arquivo: cert.nomeArquivo || '',
    updated_at: new Date().toISOString(),
  }

  if (cert.id && !cert.id.startsWith('cert-')) {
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
      obrigatorioEscalacao: data.obrigatorio_escalacao,
      observacao: data.observacao,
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
// 4. VÍNCULOS TÉCNICOS-OBRAS/CONTRATOS & REGRA DE ESCALAÇÃO
// ==========================================
export function validarEscalacaoTecnico(tecnico?: TecnicoPerfil): {
  apto: boolean
  motivoBloqueio?: string
  certificadosVencidos: string[]
} {
  if (!tecnico)
    return { apto: false, motivoBloqueio: 'Técnico não encontrado', certificadosVencidos: [] }

  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)

  const vencidos: string[] = []
  for (const cert of tecnico.certificados || []) {
    if (!cert.dataValidade) continue
    const dtVal = new Date(cert.dataValidade)
    dtVal.setHours(0, 0, 0, 0)
    if (dtVal.getTime() < hoje.getTime()) {
      vencidos.push(`${cert.curso} (venceu em ${dtVal.toLocaleDateString('pt-BR')})`)
    }
  }

  if (vencidos.length > 0) {
    return {
      apto: false,
      motivoBloqueio: `Certificado(s) obrigatório(s) vencido(s): ${vencidos.join('; ')}`,
      certificadosVencidos: vencidos,
    }
  }

  return { apto: true, certificadosVencidos: [] }
}

export async function carregarVinculosTecnicosObras(): Promise<VinculoTecnicoObra[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('vinculos_tecnicos_obras')
    .select(
      '*, obras(id, nome), construtoras(id, nome), tecnicos_perfis(*, tecnico_certificados(*))',
    )
    .order('created_at', { ascending: false })

  if (error || !data) {
    console.error('Erro ao carregar vinculos tecnicos-obras:', error)
    return []
  }

  return data.map((v: any) => {
    const rawTec = v.tecnicos_perfis
    let tecPerfil: TecnicoPerfil | undefined

    if (rawTec) {
      tecPerfil = {
        id: rawTec.id,
        nomeCompleto: rawTec.nome_completo,
        funcao: rawTec.funcao,
        experienciaTempo: rawTec.experiencia_tempo,
        curriculoResumido: rawTec.curriculo_resumido,
        fotoUrl: rawTec.foto_url,
        status: rawTec.status,
        telefone: rawTec.telefone,
        email: rawTec.email,
        userId: rawTec.user_id,
        certificados: (rawTec.tecnico_certificados || []).map((c: any) => ({
          id: c.id,
          tecnicoId: c.tecnico_id,
          curso: c.curso,
          tipoNr: c.tipo_nr,
          cargaHoraria: c.carga_horaria,
          instituicao: c.instituicao,
          dataEmissao: c.data_emissao,
          dataValidade: c.data_validade,
          obrigatorioEscalacao: c.obrigatorio_escalacao,
          arquivoUrl: c.arquivo_url,
          nomeArquivo: c.nome_arquivo,
        })),
        createdAt: rawTec.created_at,
        updatedAt: rawTec.updated_at,
      }
    }

    const validacao = validarEscalacaoTecnico(tecPerfil)
    const statusEscalacaoCalculado = !validacao.apto
      ? 'bloqueado_vencido'
      : v.status_escalacao || 'aprovado'

    return {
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
      statusEscalacao: statusEscalacaoCalculado,
      bloqueadoMotivo: validacao.motivoBloqueio || v.bloqueado_motivo || '',
      tecnico: tecPerfil,
    }
  })
}

export async function salvarVinculoTecnicoObra(
  vinculo: Partial<VinculoTecnicoObra>,
  tecnicoReferencia?: TecnicoPerfil,
): Promise<{ data: VinculoTecnicoObra | null; error: any }> {
  const client = supabase as any

  let statusEscalacao = vinculo.statusEscalacao || 'aprovado'
  let bloqueadoMotivo = vinculo.bloqueadoMotivo || ''

  if (tecnicoReferencia) {
    const validacao = validarEscalacaoTecnico(tecnicoReferencia)
    if (!validacao.apto) {
      statusEscalacao = 'bloqueado_vencido'
      bloqueadoMotivo = validacao.motivoBloqueio || 'Certificado vencido'
    }
  }

  const payload: any = {
    tecnico_id: vinculo.tecnicoId,
    obra_id: vinculo.obraId || null,
    contrato_id: vinculo.contratoId || null,
    construtora_id: vinculo.construtoraId || null,
    funcao_designada: vinculo.funcaoDesignada || '',
    data_inicio: vinculo.dataInicio || new Date().toISOString().split('T')[0],
    data_fim: vinculo.dataFim || null,
    ativo: vinculo.ativo ?? true,
    status_escalacao: statusEscalacao,
    bloqueado_motivo: bloqueadoMotivo,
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
      statusEscalacao: data.status_escalacao || 'aprovado',
      bloqueadoMotivo: data.bloqueado_motivo || '',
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
// 5. PACOTES DE FECHAMENTO DE CONTRATO
// ==========================================
export async function carregarPacotesFechamento(
  construtoraId?: string,
): Promise<PacoteFechamento[]> {
  const client = supabase as any
  let query = client
    .from('pacotes_fechamento')
    .select('*, construtoras(id, nome), contratos(id, numero_contrato), obras(id, nome)')
    .order('created_at', { ascending: false })

  if (construtoraId) {
    query = query.eq('construtora_id', construtoraId)
  }

  const { data, error } = await query

  if (error || !data) {
    console.error('Erro ao carregar pacotes de fechamento:', error)
    return []
  }

  return data.map((p: any) => ({
    id: p.id,
    titulo: p.titulo,
    codigo: p.codigo || '',
    construtoraId: p.construtora_id,
    construtoraNome: p.construtoras?.nome || '',
    contratoId: p.contrato_id,
    contratoNumero: p.contratos?.numero_contrato || '',
    obraId: p.obra_id,
    obraNome: p.obras?.nome || '',
    status: p.status || 'pronto',
    descricao: p.descricao || '',
    documentosEmpresaIds: Array.isArray(p.documentos_empresa_ids) ? p.documentos_empresa_ids : [],
    tecnicosIds: Array.isArray(p.tecnicos_ids) ? p.tecnicos_ids : [],
    certificadosIds: Array.isArray(p.certificados_ids) ? p.certificados_ids : [],
    itensManifesto: Array.isArray(p.itens_manifesto) ? p.itens_manifesto : [],
    versaoPacote: p.versao_pacote || 1,
    arquivoConsolidadoUrl: p.arquivo_consolidado_url || '',
    arquivoConsolidadoNome: p.arquivo_consolidado_nome || '',
    criadoPorId: p.criado_por_id,
    criadoPorNome: p.criado_por_nome || 'Administrador AltGruas',
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  }))
}

export async function salvarPacoteFechamento(
  pacote: Partial<PacoteFechamento>,
): Promise<{ data: PacoteFechamento | null; error: any }> {
  const client = supabase as any
  const payload: any = {
    titulo: pacote.titulo,
    codigo: pacote.codigo || `PAC-${Date.now().toString().slice(-6)}`,
    construtora_id: pacote.construtoraId,
    contrato_id: pacote.contratoId || null,
    obra_id: pacote.obraId || null,
    status: pacote.status || 'pronto',
    descricao: pacote.descricao || '',
    documentos_empresa_ids: pacote.documentosEmpresaIds || [],
    tecnicos_ids: pacote.tecnicosIds || [],
    certificados_ids: pacote.certificadosIds || [],
    itens_manifesto: pacote.itensManifesto || [],
    versao_pacote: pacote.versaoPacote || 1,
    arquivo_consolidado_url: pacote.arquivoConsolidadoUrl || '',
    arquivo_consolidado_nome: pacote.arquivoConsolidadoNome || '',
    criado_por_id: pacote.criadoPorId || null,
    criado_por_nome: pacote.criadoPorNome || 'Administrador AltGruas',
    updated_at: new Date().toISOString(),
  }

  if (pacote.id) {
    payload.id = pacote.id
  }

  const { data, error } = await client
    .from('pacotes_fechamento')
    .upsert(payload)
    .select('*, construtoras(id, nome), contratos(id, numero_contrato), obras(id, nome)')
    .single()

  if (error) {
    console.error('Erro ao salvar pacote de fechamento:', error)
    return { data: null, error }
  }

  return {
    data: {
      id: data.id,
      titulo: data.titulo,
      codigo: data.codigo,
      construtoraId: data.construtora_id,
      construtoraNome: data.construtoras?.nome || '',
      contratoId: data.contrato_id,
      contratoNumero: data.contratos?.numero_contrato || '',
      obraId: data.obra_id,
      obraNome: data.obras?.nome || '',
      status: data.status,
      descricao: data.descricao,
      documentosEmpresaIds: Array.isArray(data.documentos_empresa_ids)
        ? data.documentos_empresa_ids
        : [],
      tecnicosIds: Array.isArray(data.tecnicos_ids) ? data.tecnicos_ids : [],
      certificadosIds: Array.isArray(data.certificados_ids) ? data.certificados_ids : [],
      itensManifesto: Array.isArray(data.itens_manifesto) ? data.itens_manifesto : [],
      versaoPacote: data.versao_pacote,
      arquivoConsolidadoUrl: data.arquivo_consolidado_url,
      arquivoConsolidadoNome: data.arquivo_consolidado_nome,
      criadoPorId: data.criado_por_id,
      criadoPorNome: data.criado_por_nome,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    },
    error: null,
  }
}

export async function excluirPacoteFechamento(id: string): Promise<boolean> {
  const client = supabase as any
  const { error } = await client.from('pacotes_fechamento').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir pacote:', error)
    return false
  }
  return true
}

// ==========================================
// 6. HISTÓRICO DE ENVIOS DE DOCUMENTOS / PACOTES
// ==========================================
export async function carregarEnviosDocumentos(construtoraId?: string): Promise<EnvioDocumento[]> {
  const client = supabase as any
  let query = client
    .from('envios_documentos')
    .select('*, construtoras(id, nome), pacotes_fechamento(id, titulo), obras(id, nome)')
    .order('created_at', { ascending: false })

  if (construtoraId) {
    query = query.eq('construtora_id', construtoraId)
  }

  const { data, error } = await query

  if (error || !data) {
    console.error('Erro ao carregar histórico de envios:', error)
    return []
  }

  return data.map((e: any) => ({
    id: e.id,
    pacoteId: e.pacote_id,
    pacoteTitulo: e.pacotes_fechamento?.titulo || '',
    construtoraId: e.construtora_id,
    construtoraNome: e.construtoras?.nome || '',
    contratoId: e.contrato_id,
    obraId: e.obra_id,
    obraNome: e.obras?.nome || '',
    titulo: e.titulo,
    canalEnvio: e.canal_envio || 'portal',
    destinatarioNome: e.destinatario_nome || '',
    destinatarioEmail: e.destinatario_email || '',
    versaoEnviada: e.versao_enviada || 1,
    resumoItens: Array.isArray(e.resumo_itens) ? e.resumo_itens : [],
    enviadoPorId: e.enviado_por_id,
    enviadoPorNome: e.enviado_por_nome || 'Administrador AltGruas',
    statusEnvio: e.status_envio || 'disponivel_portal',
    observacoes: e.observacoes || '',
    createdAt: e.created_at,
  }))
}

export async function registrarEnvioDocumento(
  envio: Partial<EnvioDocumento>,
): Promise<{ data: EnvioDocumento | null; error: any }> {
  const client = supabase as any
  const payload: any = {
    pacote_id: envio.pacoteId || null,
    construtora_id: envio.construtoraId,
    contrato_id: envio.contratoId || null,
    obra_id: envio.obraId || null,
    titulo: envio.titulo || 'Transmissão de Pacote de Documentos',
    canal_envio: envio.canalEnvio || 'portal',
    destinatario_nome: envio.destinatarioNome || 'Gestor da Construtora',
    destinatario_email: envio.destinatarioEmail || '',
    versao_enviada: envio.versaoEnviada || 1,
    resumo_itens: envio.resumoItens || [],
    enviado_por_id: envio.enviadoPorId || null,
    enviado_por_nome: envio.enviadoPorNome || 'Administrador AltGruas',
    status_envio: envio.statusEnvio || 'disponivel_portal',
    observacoes: envio.observacoes || '',
    created_at: new Date().toISOString(),
  }

  const { data, error } = await client
    .from('envios_documentos')
    .insert(payload)
    .select('*, construtoras(id, nome), pacotes_fechamento(id, titulo), obras(id, nome)')
    .single()

  if (error) {
    console.error('Erro ao registrar envio:', error)
    return { data: null, error }
  }

  // Atualiza status do pacote para 'enviado'
  if (envio.pacoteId) {
    await client
      .from('pacotes_fechamento')
      .update({ status: 'enviado', updated_at: new Date().toISOString() })
      .eq('id', envio.pacoteId)
  }

  return {
    data: {
      id: data.id,
      pacoteId: data.pacote_id,
      pacoteTitulo: data.pacotes_fechamento?.titulo || '',
      construtoraId: data.construtora_id,
      construtoraNome: data.construtoras?.nome || '',
      contratoId: data.contrato_id,
      obraId: data.obra_id,
      obraNome: data.obras?.nome || '',
      titulo: data.titulo,
      canalEnvio: data.canal_envio,
      destinatarioNome: data.destinatario_nome,
      destinatarioEmail: data.destinatario_email,
      versaoEnviada: data.versao_enviada,
      resumoItens: Array.isArray(data.resumo_itens) ? data.resumo_itens : [],
      enviadoPorId: data.enviado_por_id,
      enviadoPorNome: data.enviado_por_nome,
      statusEnvio: data.status_envio,
      observacoes: data.observacoes,
      createdAt: data.created_at,
    },
    error: null,
  }
}

// ==========================================
// 7. AUDITORIA DE ACESSOS (VISUALIZAÇÃO / DOWNLOAD / ENVIO)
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
// 8. ALERTAS AUTOMÁTICOS DE VENCIMENTO (COM DESTAQUE VISUAL)
// ==========================================
export function calcularAlertasVencimento(
  docs: DocumentoEmpresa[],
  tecnicos: TecnicoPerfil[],
): AlertaVencimentoItem[] {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const itens: AlertaVencimentoItem[] = []

  // Documentos corporativos da AltGruas (só versões atuais)
  for (const doc of docs) {
    if (
      doc.semValidade ||
      !doc.dataVencimento ||
      doc.status === 'arquivado' ||
      doc.status === 'substituido' ||
      doc.versaoAtual === false
    ) {
      continue
    }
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
        versao: doc.versao,
      })
    }
  }

  // Certificados dos técnicos habilitados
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
            : 'Certificado / Habilitação',
          dataVencimento: cert.dataValidade,
          diasParaVencer: diffDias,
          gravidade,
          arquivoUrl: cert.arquivoUrl,
        })
      }
    }
  }

  return itens.sort((a, b) => a.diasParaVencer - b.diasParaVencer)
}

// ==========================================
// 9. RESUMO SEMANAL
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
    if (item.acao === 'baixou' || item.acao === 'gerou_pacote') {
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
