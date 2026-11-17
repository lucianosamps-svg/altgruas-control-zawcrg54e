import { supabase } from '@/lib/supabase/client'
import {
  Equipamento,
  Obra,
  Evento,
  Documento,
  EventoFoto,
  PecaSubstituida,
  AlertaConfig,
  Construtora,
  Fabricante,
} from '@/types/prontuario'

// ----------------------------------------------------
// FABRICANTES (Gestão da Frota)
// ----------------------------------------------------
export async function carregarFabricantes(): Promise<Fabricante[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('fabricantes')
    .select('*')
    .order('nome', { ascending: true })

  if (error || !data) {
    console.error('Erro ao carregar fabricantes:', error)
    return []
  }

  return data.map((f: any) => ({
    id: f.id,
    nome: f.nome,
    createdAt: f.created_at,
    updatedAt: f.updated_at,
  }))
}

export async function salvarFabricante(fabricante: {
  id?: string
  nome: string
}): Promise<Fabricante | null> {
  const client = supabase as any
  const payload: any = {
    nome: fabricante.nome.trim(),
    updated_at: new Date().toISOString(),
  }
  if (fabricante.id) {
    payload.id = fabricante.id
  }

  const { data, error } = await client.from('fabricantes').upsert(payload).select('*').single()

  if (error) {
    console.error('Erro ao salvar fabricante no Supabase:', error)
    return null
  }

  return {
    id: data.id,
    nome: data.nome,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

export async function excluirFabricante(id: string): Promise<boolean> {
  const client = supabase as any
  const { error } = await client.from('fabricantes').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir fabricante:', error)
    return false
  }
  return true
}

// ----------------------------------------------------
// CONSTRUTORAS (Fase 3 - Portal da Construtora)
// ----------------------------------------------------
export async function carregarConstrutoras(): Promise<Construtora[]> {
  const client = supabase as any
  // Unificação: lê exclusivamente de public.clientes filtrando por construtora ou todos os clientes aptos
  // Unificação: lê exclusivamente de public.clientes filtrando por construtora ou todos os clientes aptos
  const { data, error } = await client
    .from('clientes')
    .select('*')
    .order('nome_fantasia', { ascending: true })

  if (error || !data) {
    console.error('Erro ao carregar construtoras de clientes:', error)
    return []
  }

  // Mapear empresas e ordenar pelo nome de exibição (nome fantasia / razão social)
  const lista = data.map((c: any) => {
    const nomeExibicao = (c.nome_fantasia || c.razao_social || 'Construtora sem nome').trim()
    return {
      id: c.id,
      nome: nomeExibicao,
      cnpj: c.cnpj || undefined,
      contato: c.representante_legal || undefined,
      email: c.email || undefined,
      telefone: c.telefone || undefined,
      endereco: c.endereco || undefined,
      clienteBase: c.cliente_base !== undefined ? Boolean(c.cliente_base) : true,
      clienteNero: c.cliente_nero !== undefined ? Boolean(c.cliente_nero) : false,
      demoAtivadoEm: c.created_at,
      perfilAcesso:
        c.cliente_base && c.cliente_nero
          ? 'base_nero'
          : c.cliente_base
            ? 'base'
            : c.cliente_nero
              ? 'nero'
              : 'demonstracao',
      decisaoEncerramento: 'demonstracao',
      statusComercial: c.status_comercial || 'ativo',
      gestoresIds: Array.isArray(c.gestores_ids)
        ? c.gestores_ids
        : c.gestor_parceiro_id
          ? [c.gestor_parceiro_id]
          : [],
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }
  })

  // Elimina duplicatas visíveis por ID e ordena alfabeticamente pelo nome de exibição
  const mapaUnico = new Map<string, Construtora>()
  lista.forEach((item: Construtora) => {
    if (!mapaUnico.has(item.id)) {
      mapaUnico.set(item.id, item)
    }
  })

  return Array.from(mapaUnico.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
}

export async function salvarConstrutora(construtora: {
  id?: string
  nome: string
  cnpj?: string
  contato?: string
  email?: string
  telefone?: string
  endereco?: string
  clienteBase?: boolean
  clienteNero?: boolean
  demoAtivadoEm?: string
  decisaoEncerramento?: 'demonstracao' | 'suspender'
  statusComercial?: 'ativo' | 'somente_leitura' | 'suspenso'
  /** Gestores responsáveis pela carteira — gestão segue o lugar da obra, não o CNPJ. */
  gestoresIds?: string[]
}): Promise<Construtora | null> {
  const client = supabase as any
  const { data: sessionData } = await supabase.auth.getSession()
  const currentUserId = sessionData?.session?.user?.id || null

  const payload: any = {
    razao_social: construtora.nome,
    nome_fantasia: construtora.nome,
    cnpj: construtora.cnpj || null,
    representante_legal: construtora.contato || '',
    email: construtora.email || null,
    telefone: construtora.telefone || null,
    endereco: construtora.endereco || null,
    tipo: 'construtora',
    updated_at: new Date().toISOString(),
  }
  if (!construtora.id && currentUserId) {
    payload.criado_por_id = currentUserId
  }
  if (construtora.clienteBase !== undefined) {
    payload.cliente_base = construtora.clienteBase
  }
  if (construtora.clienteNero !== undefined) {
    payload.cliente_nero = construtora.clienteNero
  }
  if (construtora.statusComercial !== undefined) {
    payload.status_comercial = construtora.statusComercial
  }
  if (construtora.gestoresIds !== undefined) {
    payload.gestores_ids = Array.from(new Set((construtora.gestoresIds || []).filter(Boolean)))
  }

  if (construtora.id) {
    payload.id = construtora.id
  }

  const { data, error } = await client.from('clientes').upsert(payload).select('*').single()

  if (error) {
    console.error('Erro ao salvar cliente/construtora no Supabase:', error)
    return null
  }

  const nomeExibicao = data.nome_fantasia || data.razao_social || construtora.nome
  return {
    id: data.id,
    nome: nomeExibicao,
    cnpj: data.cnpj || undefined,
    contato: data.representante_legal || undefined,
    email: data.email || undefined,
    telefone: data.telefone || undefined,
    endereco: data.endereco || undefined,
    clienteBase: data.cliente_base !== undefined ? Boolean(data.cliente_base) : true,
    clienteNero: data.cliente_nero !== undefined ? Boolean(data.cliente_nero) : false,
    demoAtivadoEm: data.created_at,
    perfilAcesso:
      data.cliente_base && data.cliente_nero
        ? 'base_nero'
        : data.cliente_base
          ? 'base'
          : data.cliente_nero
            ? 'nero'
            : 'demonstracao',
    decisaoEncerramento: 'demonstracao',
    statusComercial: data.status_comercial || 'ativo',
    gestoresIds: Array.isArray(data.gestores_ids)
      ? data.gestores_ids
      : data.gestor_parceiro_id
        ? [data.gestor_parceiro_id]
        : [],
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

export async function excluirConstrutora(id: string): Promise<{ ok: boolean; error?: any }> {
  const client = supabase as any

  // 1. Desvincula explicitamente as obras vinculadas a este cliente/construtora
  const { error: unbindObrasError } = await client
    .from('obras')
    .update({ construtora_id: null, cliente_id: null, updated_at: new Date().toISOString() })
    .or(`construtora_id.eq.${id},cliente_id.eq.${id}`)

  if (unbindObrasError) {
    console.warn('Aviso ao desvincular obras do cliente antes de excluir:', unbindObrasError)
  }

  // 2. Desvincula explicitamente os perfis de usuários vinculados
  const { error: unbindProfilesError } = await client
    .from('profiles')
    .update({ construtora_id: null, cliente_id: null, updated_at: new Date().toISOString() })
    .or(`construtora_id.eq.${id},cliente_id.eq.${id}`)

  if (unbindProfilesError) {
    console.warn('Aviso ao desvincular usuários do cliente antes de excluir:', unbindProfilesError)
  }

  // 3. Exclui da tabela unificada clientes (RLS garante que somente admin consegue)
  const { error } = await client.from('clientes').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir cliente/construtora no Supabase:', error)
    return { ok: false, error }
  }
  return { ok: true }
}

// Upload de arquivos (fotos de eventos ou PDFs de documentos) para o bucket público do Supabase
export async function uploadArquivoSupabase(
  file: File,
  pasta: 'fotos' | 'documentos' = 'documentos',
): Promise<{ url: string; error: any }> {
  try {
    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
    const bucket = pasta === 'fotos' ? 'fotos' : 'altgruas-arquivos'
    const fileName = `${pasta}/${Date.now()}_${cleanName}`

    const { error: uploadError } = await supabase.storage.from(bucket).upload(fileName, file, {
      cacheControl: '3600',
      upsert: true,
    })

    if (uploadError) {
      console.error('Erro ao fazer upload para storage:', uploadError)
      return { url: '', error: uploadError }
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(fileName)

    return { url: publicUrl, error: null }
  } catch (err) {
    console.error('Erro na chamada de upload:', err)
    return { url: '', error: err }
  }
}

// ----------------------------------------------------
// OBRAS
// ----------------------------------------------------
export async function carregarObras(): Promise<Obra[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('obras')
    .select('*')
    .order('created_at', { ascending: true })

  if (error || !data) {
    console.error('Erro ao carregar obras:', error)
    return []
  }

  return data.map((o: any) => ({
    id: o.id,
    nome: o.nome,
    cliente: o.cliente || '',
    clienteId: o.cliente_id || o.construtora_id || undefined,
    construtoraId: o.construtora_id || o.cliente_id || undefined,
    endereco: o.endereco || '',
    contato: o.contato || '',
    responsavelTecnico: o.responsavel_tecnico || '',
    responsavel: o.responsavel || o.responsavel_tecnico || '',
    status: o.status || 'em_andamento',
    dataInicio: o.data_inicio || undefined,
  }))
}

export async function salvarObra(obra: Obra): Promise<Obra> {
  const client = supabase as any
  const { data: sessionData } = await supabase.auth.getSession()
  const currentUserId = sessionData?.session?.user?.id || null

  const payload: any = {
    id: obra.id,
    nome: obra.nome,
    cliente: obra.cliente,
    cliente_id: obra.clienteId || obra.construtoraId || null,
    construtora_id: obra.construtoraId || obra.clienteId || null,
    endereco: obra.endereco,
    contato: obra.contato,
    responsavel_tecnico: obra.responsavelTecnico,
    responsavel: obra.responsavel || obra.responsavelTecnico || '',
    status: obra.status || 'em_andamento',
    data_inicio: obra.dataInicio || null,
    updated_at: new Date().toISOString(),
  }
  if (currentUserId) {
    payload.criado_por_id = currentUserId
  }

  const { error } = await client.from('obras').upsert(payload)
  if (error) {
    console.error('Erro ao salvar obra no Supabase:', error)
  }
  return obra
}

export async function vincularObraConstrutora(
  obraId: string,
  construtoraId: string | null,
  clienteNome?: string,
): Promise<boolean> {
  const client = supabase as any
  const payload: any = {
    construtora_id: construtoraId,
    cliente_id: construtoraId,
    updated_at: new Date().toISOString(),
  }
  if (clienteNome) {
    payload.cliente = clienteNome
  }

  const { error } = await client.from('obras').update(payload).eq('id', obraId)
  if (error) {
    console.error('Erro ao atualizar vinculo da obra no Supabase:', error)
    return false
  }
  return true
}

export async function vincularObrasEmLote(
  obrasIds: string[],
  construtoraId: string | null,
  clienteNome?: string,
): Promise<boolean> {
  if (obrasIds.length === 0) return true
  const client = supabase as any
  const payload: any = {
    construtora_id: construtoraId,
    cliente_id: construtoraId,
    updated_at: new Date().toISOString(),
  }
  if (clienteNome) {
    payload.cliente = clienteNome
  }

  const { error } = await client.from('obras').update(payload).in('id', obrasIds)
  if (error) {
    console.error('Erro ao atualizar lote de obras no Supabase:', error)
    return false
  }
  return true
}

export async function excluirObra(id: string): Promise<boolean> {
  const client = supabase as any
  // 1. Desvincula explicitamente qualquer equipamento alocado nesta obra (obra_atual_id = null)
  // para garantir consistência imediata no backend antes da exclusão da obra
  const { error: unbindError } = await client
    .from('equipamentos')
    .update({ obra_atual_id: null, updated_at: new Date().toISOString() })
    .eq('obra_atual_id', id)

  if (unbindError) {
    console.warn('Aviso ao desvincular equipamentos da obra antes de excluir:', unbindError)
  }

  // 2. Exclui a obra no Supabase (RLS garante que somente admin consegue)
  const { error } = await client.from('obras').delete().eq('id', id)
  if (error) {
    console.error('Erro ao excluir obra no Supabase:', error)
    return false
  }
  return true
}

// ----------------------------------------------------
// EQUIPAMENTOS
// ----------------------------------------------------
export async function carregarEquipamentos(): Promise<Equipamento[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('equipamentos')
    .select('*')
    .order('created_at', { ascending: true })

  if (error || !data) {
    console.error('Erro ao carregar equipamentos:', error)
    return []
  }

  return data.map((e: any) => ({
    id: e.id,
    numeroSerie: e.numero_serie,
    fabricante: e.fabricante,
    modelo: e.modelo,
    tipo: e.tipo,
    capacidadeCarga: e.capacidade_carga || (e.capacidade_kg ? `${e.capacidade_kg} kg` : ''),
    alturaMaxima: e.altura_maxima || (e.altura_maxima_m ? `${e.altura_maxima_m} m` : ''),
    anoFabricacao: Number(e.ano_fabricacao) || new Date().getFullYear(),
    status: e.status,
    obraId: e.obra_atual_id || '',
    responsavelTecnico: e.responsavel_tecnico || '',
    horasUso: Number(e.horas_uso) || 0,
    modeloId: e.modelo_id || undefined,
    dataAquisicao: e.data_aquisicao || undefined,
    proprietarioTipo: e.proprietario_tipo || 'altgruas',
    proprietarioClienteId: e.proprietario_cliente_id || undefined,
    proprietarioNome: e.proprietario_nome || 'AltGruas',
    localizacaoTipo: e.localizacao_tipo || 'obra',
    localizacaoDetalhe: e.localizacao_detalhe || '',
  }))
}

/**
 * Consulta real ao banco de dados para checagem de duplicidade de número de série.
 * select id from equipamentos where trim(numero_serie) ilike trim(valor digitado) limit 1
 */
export async function verificarNumeroSerieExistente(
  numeroSerie: string,
  ignorarEquipamentoId?: string,
): Promise<{ existe: boolean; id?: string }> {
  const limpo = (numeroSerie || '').trim()
  if (!limpo) return { existe: false }

  const client = supabase as any
  let query = client.from('equipamentos').select('id').ilike('numero_serie', limpo).limit(1)

  if (ignorarEquipamentoId) {
    query = query.neq('id', ignorarEquipamentoId)
  }

  const { data, error } = await query

  if (error) {
    console.error('Erro ao verificar duplicidade de número de série:', error)
    throw new Error(`Erro ao verificar duplicidade no banco: ${error.message}`)
  }

  if (data && data.length > 0) {
    return { existe: true, id: data[0].id }
  }

  return { existe: false }
}

export async function salvarEquipamento(
  eq: Equipamento,
  opts?: { isNovo?: boolean },
): Promise<Equipamento> {
  // Regra 1: Todo equipamento passa a exigir um modelo vinculado — cadastro de equipamento sem modelo é rejeitado com mensagem clara.
  const isNovoCadastro = opts?.isNovo !== undefined ? opts.isNovo : !eq.id
  if (isNovoCadastro && !eq.modeloId) {
    throw new Error(
      'Todo equipamento novo exige um modelo vinculado. Selecione um modelo de equipamento cadastrado antes de salvar.',
    )
  }

  // (a) Antes do insert/upsert: checagem estrita de sessão ativa no Supabase
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !sessionData?.session) {
    throw new Error('Sua sessão expirou. Entre novamente para salvar.')
  }

  const client = supabase as any

  // Parser seguro para valores numéricos opcionais (capacidade_kg e altura_maxima_m)
  let capacidadeKgNum: number | null = null
  if (eq.capacidadeCarga) {
    const limpo = eq.capacidadeCarga.replace(/\./g, '').replace(/,/g, '.')
    const match = limpo.match(/\d+(\.\d+)?/)
    if (match) {
      const parsed = parseFloat(match[0])
      if (!Number.isNaN(parsed)) capacidadeKgNum = parsed
    }
  }

  let alturaMaximaNum: number | null = null
  if (eq.alturaMaxima) {
    const limpo = eq.alturaMaxima.replace(/\./g, '').replace(/,/g, '.')
    const match = limpo.match(/\d+(\.\d+)?/)
    if (match) {
      const parsed = parseFloat(match[0])
      if (!Number.isNaN(parsed)) alturaMaximaNum = parsed
    }
  }

  // (b) Payload explícito contendo APENAS colunas existentes na tabela equipamentos
  const currentUserId = sessionData.session.user?.id || null
  const payload: Record<string, any> = {
    id: eq.id,
    numero_serie: eq.numeroSerie.trim().toUpperCase(),
    fabricante: eq.fabricante.trim(),
    modelo: eq.modelo.trim(),
    tipo: eq.tipo,
    capacidade_carga: eq.capacidadeCarga || '',
    altura_maxima: eq.alturaMaxima || '',
    ano_fabricacao: eq.anoFabricacao ? Number(eq.anoFabricacao) : null,
    status: eq.status || 'em_obra',
    obra_atual_id: eq.obraId ? eq.obraId : null,
    responsavel_tecnico: eq.responsavelTecnico || '',
    horas_uso: Number(eq.horasUso) || 0,
    data_aquisicao: eq.dataAquisicao || null,
    proprietario_tipo: eq.proprietarioTipo || 'altgruas',
    proprietario_cliente_id: eq.proprietarioClienteId || null,
    modelo_id: eq.modeloId ? eq.modeloId : null,
    proprietario_nome: eq.proprietarioNome || 'AltGruas',
    localizacao_tipo: eq.localizacaoTipo || 'obra',
    localizacao_detalhe: eq.localizacaoDetalhe || '',
    updated_at: new Date().toISOString(),
  }

  if (capacidadeKgNum !== null) {
    payload.capacidade_kg = capacidadeKgNum
  }
  if (alturaMaximaNum !== null) {
    payload.altura_maxima_m = alturaMaximaNum
  }
  if (currentUserId) {
    payload.criado_por_id = currentUserId
  }

  // (c) Upsert com retorno explícito select('*').single()
  const { data, error } = await client.from('equipamentos').upsert(payload).select('*').single()

  if (error) {
    console.error('Erro ao salvar equipamento no Supabase:', error)
    throw new Error('Erro ao salvar: ' + (error.message || 'Falha ao persistir no banco de dados'))
  }

  if (!data) {
    throw new Error('Erro ao salvar: Nenhum registro retornado pelo banco após a gravação.')
  }

  // (d) Retornar o registro criado confirmado
  return {
    id: data.id,
    numeroSerie: data.numero_serie,
    fabricante: data.fabricante,
    modelo: data.modelo,
    tipo: data.tipo,
    capacidadeCarga:
      data.capacidade_carga || (data.capacidade_kg ? `${data.capacidade_kg} kg` : ''),
    alturaMaxima: data.altura_maxima || (data.altura_maxima_m ? `${data.altura_maxima_m} m` : ''),
    anoFabricacao: Number(data.ano_fabricacao) || new Date().getFullYear(),
    status: data.status,
    obraId: data.obra_atual_id || '',
    responsavelTecnico: data.responsavel_tecnico || '',
    horasUso: Number(data.horas_uso) || 0,
    dataAquisicao: data.data_aquisicao || undefined,
    proprietarioTipo: data.proprietario_tipo || 'altgruas',
    proprietarioClienteId: data.proprietario_cliente_id || undefined,
    modeloId: data.modelo_id || undefined,
    proprietarioNome: data.proprietario_nome || 'AltGruas',
    localizacaoTipo: data.localizacao_tipo || 'obra',
    localizacaoDetalhe: data.localizacao_detalhe || '',
  }
}

export interface ExcluirEquipamentoResult {
  ok: boolean
  error?: string
  detalhes?: {
    eventosRemovidos: number
    fotosRemovidas: number
    documentosRemovidos: number
    solicitacoesDesvinculadas: number
    agendamentosDesvinculados: number
    relatoriosDesvinculados: number
  }
}

/**
 * Exclusão segura de equipamento com tratamento de vínculos:
 * 1. Remove fotos e eventos vinculados (cascata)
 * 2. Remove documentos vinculados (cascata)
 * 3. Desvincula solicitações de serviço, agendamentos e relatórios (SET NULL)
 * 4. Exclui o registro do equipamento em public.equipamentos
 * Permissão de banco: RLS permite DELETE apenas para admin/gestor.
 */
export async function excluirEquipamento(id: string): Promise<ExcluirEquipamentoResult> {
  const client = supabase as any

  try {
    // 1. Obter IDs de eventos do equipamento para limpar fotos vinculadas
    const { data: evts } = await client.from('eventos').select('id').eq('equipamento_id', id)

    const eventoIds: string[] = (evts || []).map((e: any) => e.id)
    let fotosRemovidas = 0
    if (eventoIds.length > 0) {
      const { data: fotosDeletadas } = await client
        .from('fotos')
        .delete()
        .in('evento_id', eventoIds)
        .select('id')
      fotosRemovidas = fotosDeletadas ? fotosDeletadas.length : 0
    }

    // 2. Excluir eventos do equipamento
    const { data: eventosDeletados, error: errEventos } = await client
      .from('eventos')
      .delete()
      .eq('equipamento_id', id)
      .select('id')
    if (errEventos) {
      console.warn('Aviso ao remover eventos vinculados ao equipamento:', errEventos)
    }
    const eventosRemovidos = eventosDeletados ? eventosDeletados.length : eventoIds.length

    // 3. Excluir documentos vinculados ao equipamento
    const { data: docsDeletados, error: errDocs } = await client
      .from('documentos')
      .delete()
      .eq('equipamento_id', id)
      .select('id')
    if (errDocs) {
      console.warn('Aviso ao remover documentos do equipamento:', errDocs)
    }
    const documentosRemovidos = docsDeletados ? docsDeletados.length : 0

    // 4. Desvincular solicitações de serviço (mantém histórico da solicitação sem quebrar a integridade)
    let solicitacoesDesvinculadas = 0
    const { data: solAtualizadas, error: errSol } = await client
      .from('solicitacoes_servico')
      .update({ equipamento_id: null, updated_at: new Date().toISOString() })
      .eq('equipamento_id', id)
      .select('id')
    if (errSol) {
      console.warn('Aviso ao desvincular solicitações de serviço:', errSol)
    } else if (solAtualizadas) {
      solicitacoesDesvinculadas = solAtualizadas.length
    }

    // 5. Desvincular agendamentos se houver
    let agendamentosDesvinculados = 0
    const { data: agAtualizados, error: errAg } = await client
      .from('agendamentos')
      .update({ equipamento_id: null, updated_at: new Date().toISOString() })
      .eq('equipamento_id', id)
      .select('id')
    if (errAg) {
      console.warn('Aviso ao desvincular agendamentos:', errAg)
    } else if (agAtualizados) {
      agendamentosDesvinculados = agAtualizados.length
    }

    // 6. Desvincular relatórios de atendimento se houver
    let relatoriosDesvinculados = 0
    const { data: relAtualizados, error: errRel } = await client
      .from('relatorios_atendimento')
      .update({ equipamento_id: null, updated_at: new Date().toISOString() })
      .eq('equipamento_id', id)
      .select('id')
    if (errRel) {
      console.warn('Aviso ao desvincular relatórios:', errRel)
    } else if (relAtualizados) {
      relatoriosDesvinculados = relAtualizados.length
    }

    // 7. Excluir o equipamento
    const { error: errEq } = await client.from('equipamentos').delete().eq('id', id)

    if (errEq) {
      console.error('Erro ao excluir equipamento no Supabase:', errEq)
      return {
        ok: false,
        error: errEq.message || 'Falha ao excluir equipamento no banco de dados.',
      }
    }

    return {
      ok: true,
      detalhes: {
        eventosRemovidos,
        fotosRemovidas,
        documentosRemovidos,
        solicitacoesDesvinculadas,
        agendamentosDesvinculados,
        relatoriosDesvinculados,
      },
    }
  } catch (err: any) {
    console.error('Exceção ao excluir equipamento:', err)
    return {
      ok: false,
      error: err?.message || 'Erro inesperado durante a exclusão do equipamento.',
    }
  }
}

// ----------------------------------------------------
// EVENTOS & FOTOS & PEÇAS
// ----------------------------------------------------
export async function carregarEventos(): Promise<Evento[]> {
  const client = supabase as any
  const { data: eventosData, error: evError } = await client
    .from('eventos')
    .select('*')
    .order('data', { ascending: false })

  if (evError || !eventosData) {
    console.error('Erro ao carregar eventos:', evError)
    return []
  }

  // Carregar todas as fotos vinculadas
  const { data: fotosData, error: ftError } = await client.from('fotos').select('*')
  if (ftError) {
    console.warn('Erro ao carregar fotos:', ftError)
  }

  const fotosMap = new Map<string, EventoFoto[]>()
  if (fotosData) {
    for (const f of fotosData) {
      if (!f.evento_id) continue
      const list = fotosMap.get(f.evento_id) || []
      const ehVideo = /\.(mp4|mov|webm|3gp|3gpp)(\?.*)?$/i.test(f.arquivo_url || '')
      list.push({
        id: f.id,
        url: f.arquivo_url,
        legenda: f.legenda || undefined,
        dataHora: f.data_hora ? new Date(f.data_hora).toLocaleString('pt-BR') : '',
        latitude: Number(f.latitude) || 0,
        longitude: Number(f.longitude) || 0,
        local: f.local || '',
        tipoMidia: ehVideo ? 'video' : 'foto',
      })
      fotosMap.set(f.evento_id, list)
    }
  }

  return eventosData.map((ev: any) => {
    let parsedPecas: PecaSubstituida[] | undefined = undefined
    if (ev.pecas) {
      if (Array.isArray(ev.pecas)) {
        parsedPecas = ev.pecas
      } else if (typeof ev.pecas === 'string') {
        try {
          parsedPecas = JSON.parse(ev.pecas)
        } catch {
          parsedPecas = undefined
        }
      }
    }

    let parsedChecklist: any = undefined
    if (ev.checklist) {
      if (Array.isArray(ev.checklist)) {
        parsedChecklist = ev.checklist
      } else if (typeof ev.checklist === 'string') {
        try {
          parsedChecklist = JSON.parse(ev.checklist)
        } catch {
          parsedChecklist = undefined
        }
      }
    }

    let parsedPops: any = undefined
    const rawPops = ev.pops_versoes || ev.pops_associados
    if (rawPops) {
      if (Array.isArray(rawPops)) {
        parsedPops = rawPops
      } else if (typeof rawPops === 'string') {
        try {
          parsedPops = JSON.parse(rawPops)
        } catch {
          parsedPops = undefined
        }
      }
    }

    return {
      id: ev.id,
      equipamentoId: ev.equipamento_id,
      tipo: ev.tipo,
      titulo: ev.titulo || 'Serviço Técnico',
      data: ev.data,
      descricao: ev.descricao || '',
      tecnico: ev.tecnico || '',
      horasUso: Number(ev.horas_uso) || 0,
      custo: Number(ev.custo) || 0,
      problema: ev.problema || undefined,
      causa: ev.causa || undefined,
      solucao: ev.solucao || undefined,
      providencias: ev.providencias || undefined,
      pecas: parsedPecas && parsedPecas.length > 0 ? parsedPecas : undefined,
      fotos: fotosMap.get(ev.id) || undefined,
      checklist: parsedChecklist && parsedChecklist.length > 0 ? parsedChecklist : undefined,
      popsAssociados: parsedPops && parsedPops.length > 0 ? parsedPops : undefined,
      popsVersoes: parsedPops && parsedPops.length > 0 ? parsedPops : undefined,
      tipoRegistroNeRo: ev.tipo_registro_nero || undefined,
      elaboradoPor: ev.elaborado_por || undefined,
      revisadoPor: ev.revisado_por || undefined,
      validadoPor: ev.validado_por || undefined,
      aprovadoPor: ev.aprovado_por || undefined,
      operacaoInterrompida: Boolean(ev.operacao_interrompida),
      interrompidoPor: ev.interrompido_por || undefined,
      interrompidoPorPapel: ev.interrompido_por_papel || undefined,
      interrompidoEm: ev.interrompido_em || undefined,
    }
  })
}

export async function salvarEvento(evento: Evento): Promise<Evento> {
  const client = supabase as any
  const popsPayload = evento.popsVersoes || evento.popsAssociados
  const payload: any = {
    id: evento.id,
    equipamento_id: evento.equipamentoId,
    tipo: evento.tipo,
    titulo: evento.titulo,
    data: evento.data,
    descricao: evento.descricao,
    tecnico: evento.tecnico,
    horas_uso: evento.horasUso,
    custo: evento.custo,
    problema: evento.problema || null,
    causa: evento.causa || null,
    solucao: evento.solucao || null,
    providencias: evento.providencias || null,
    pecas: evento.pecas ? JSON.stringify(evento.pecas) : '[]',
    checklist: evento.checklist ? JSON.stringify(evento.checklist) : '[]',
    pops_associados: popsPayload ? JSON.stringify(popsPayload) : '[]',
    pops_versoes: popsPayload ? JSON.stringify(popsPayload) : '[]',
    tipo_registro_nero: evento.tipoRegistroNeRo || null,
    elaborado_por: evento.elaboradoPor || null,
    revisado_por: evento.revisadoPor || null,
    validado_por: evento.validadoPor || null,
    aprovado_por: evento.aprovadoPor || null,
    operacao_interrompida: Boolean(evento.operacaoInterrompida),
    interrompido_por: evento.operacaoInterrompida ? evento.interrompidoPor || null : null,
    interrompido_por_papel: evento.operacaoInterrompida
      ? evento.interrompidoPorPapel || null
      : null,
    interrompido_em: evento.operacaoInterrompida
      ? evento.interrompidoEm || new Date().toISOString()
      : null,
    updated_at: new Date().toISOString(),
  }

  const { error: evError } = await client.from('eventos').upsert(payload)
  if (evError) {
    console.error('Erro ao salvar evento:', evError)
    throw new Error(evError.message || 'Erro ao persistir evento no banco de dados')
  }

  // Salvar fotos vinculadas se houver
  if (evento.fotos && evento.fotos.length > 0) {
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    for (const foto of evento.fotos) {
      if (!foto.url) continue
      const idValido =
        foto.id && UUID_REGEX.test(foto.id)
          ? foto.id
          : typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
                const r = (Math.random() * 16) | 0
                const v = c === 'x' ? r : (r & 0x3) | 0x8
                return v.toString(16)
              })

      let isoDataHora = new Date().toISOString()
      if (foto.dataHora) {
        const parsed = Date.parse(foto.dataHora)
        if (!isNaN(parsed)) {
          isoDataHora = new Date(parsed).toISOString()
        }
      }

      const fotoPayload = {
        id: idValido,
        evento_id: evento.id,
        arquivo_url: foto.url,
        legenda: foto.legenda || null,
        data_hora: isoDataHora,
        latitude: typeof foto.latitude === 'number' && !isNaN(foto.latitude) ? foto.latitude : null,
        longitude:
          typeof foto.longitude === 'number' && !isNaN(foto.longitude) ? foto.longitude : null,
        local: foto.local || 'Registro de Campo',
      }
      const { error: ftError } = await client.from('fotos').upsert(fotoPayload)
      if (ftError) {
        console.error('Erro ao salvar foto vinculada ao evento:', ftError)
        throw new Error(
          `Falha ao salvar foto do evento: ${ftError.message || 'verifique a conexão'}`,
        )
      }
    }
  }

  return evento
}

// ----------------------------------------------------
// DOCUMENTOS
// ----------------------------------------------------
export async function carregarDocumentos(): Promise<Documento[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('documentos')
    .select('*')
    .order('validade', { ascending: true })

  if (error || !data) {
    console.error('Erro ao carregar documentos:', error)
    return []
  }

  return data.map((d: any) => ({
    id: d.id,
    equipamentoId: d.equipamento_id,
    tipo: d.tipo,
    nomeArquivo: d.nome_arquivo || d.arquivo_url || 'Documento.pdf',
    dataEmissao: d.data_emissao,
    validade: d.validade,
    tamanho: d.tamanho || undefined,
    numeroRegistro: d.numero_registro || undefined,
  }))
}

export async function salvarDocumento(doc: Documento): Promise<Documento> {
  const client = supabase as any
  const payload = {
    id: doc.id,
    equipamento_id: doc.equipamentoId,
    tipo: doc.tipo,
    nome_arquivo: doc.nomeArquivo,
    arquivo_url: doc.nomeArquivo,
    data_emissao: doc.dataEmissao,
    validade: doc.validade,
    tamanho: doc.tamanho || null,
    numero_registro: doc.numeroRegistro || null,
    updated_at: new Date().toISOString(),
  }

  const { error } = await client.from('documentos').upsert(payload)
  if (error) {
    console.error('Erro ao salvar documento:', error)
    throw new Error(error.message || 'Erro ao persistir documento no banco de dados')
  }
  return doc
}

export async function excluirDocumento(id: string): Promise<boolean> {
  const client = supabase as any
  const { error } = await client.from('documentos').delete().eq('id', id)
  if (error) {
    console.error('Erro ao deletar documento:', error)
    return false
  }
  return true
}

// ----------------------------------------------------
// CONFIGURAÇÕES DE ALERTA
// ----------------------------------------------------
export async function carregarAlertaConfig(): Promise<{
  config: AlertaConfig
  alertasResolvidos: string[]
} | null> {
  const client = supabase as any
  const { data, error } = await client
    .from('alerta_configs')
    .select('*')
    .eq('id', 'default')
    .maybeSingle()

  if (error || !data) {
    return null
  }

  let resolvidos: string[] = []
  if (Array.isArray(data.alertas_resolvidos)) {
    resolvidos = data.alertas_resolvidos
  } else if (typeof data.alertas_resolvidos === 'string') {
    try {
      resolvidos = JSON.parse(data.alertas_resolvidos)
    } catch {
      resolvidos = []
    }
  }

  return {
    config: {
      limiarCriticoDias: Number(data.limiar_critico_dias) || 7,
      limiarAtencaoDias: Number(data.limiar_atencao_dias) || 15,
      limiarModeradoDias: Number(data.limiar_moderado_dias) || 30,
      intervaloPreventivaHoras: Number(data.intervalo_preventiva_horas) || 250,
      intervaloPreventivaMeses: Number(data.intervalo_preventiva_meses) || 3,
    },
    alertasResolvidos: resolvidos,
  }
}

export async function salvarAlertaConfig(
  config: AlertaConfig,
  alertasResolvidos: string[],
): Promise<void> {
  const client = supabase as any
  const payload = {
    id: 'default',
    limiar_critico_dias: config.limiarCriticoDias,
    limiar_atencao_dias: config.limiarAtencaoDias,
    limiar_moderado_dias: config.limiarModeradoDias,
    intervalo_preventiva_horas: config.intervaloPreventivaHoras,
    intervalo_preventiva_meses: config.intervaloPreventivaMeses,
    alertas_resolvidos: JSON.stringify(alertasResolvidos),
    updated_at: new Date().toISOString(),
  }

  const { error } = await client.from('alerta_configs').upsert(payload)
  if (error) {
    console.error('Erro ao salvar configuração de alertas:', error)
  }
}
