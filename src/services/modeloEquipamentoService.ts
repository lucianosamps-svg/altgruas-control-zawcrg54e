import { supabase } from '@/lib/supabase/client'
import { calcularClassificacaoDerivada } from '@/types/modeloEquipamento'
import type {
  ModeloEquipamento,
  ModeloRanking,
  ModeloFerramentaItem,
  ModeloEpiItem,
  InventarioItem,
  OperacaoModelo,
} from '@/types/modeloEquipamento'

// ======================================================================
// SERVIÇO DE INVENTÁRIO (Controle de saldo simples, ferramentas e EPIs)
// ======================================================================

export async function carregarInventarioItens(): Promise<InventarioItem[]> {
  const client = supabase as any
  const { data, error } = await client
    .from('inventario_itens')
    .select('*')
    .order('nome', { ascending: true })

  if (error) {
    console.error('Erro ao carregar itens do inventário:', error)
    return []
  }

  return (data || []).map((row: any) => ({
    id: row.id,
    nome: row.nome,
    categoria: row.categoria,
    unidade: row.unidade || 'un',
    saldoAtual: Number(row.saldo_atual) || 0,
    saldoMinimo: Number(row.saldo_minimo) || 0,
    localizacao: row.localizacao || 'almoxarifado',
    ca: row.ca || undefined,
    ativo: Boolean(row.ativo),
    observacao: row.observacao || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }))
}

export async function salvarInventarioItem(
  item: Partial<InventarioItem> & { nome: string; categoria: 'ferramenta' | 'epi' },
): Promise<InventarioItem> {
  const client = supabase as any
  const { data: sessionData } = await supabase.auth.getSession()
  const userId = sessionData?.session?.user?.id || null

  const saldoAtualNum = Math.max(0, Number(item.saldoAtual) || 0)
  const saldoMinimoNum = Math.max(0, Number(item.saldoMinimo) || 0)

  const payload: Record<string, any> = {
    nome: item.nome.trim(),
    categoria: item.categoria,
    unidade: item.unidade?.trim() || (item.categoria === 'epi' ? 'un' : 'un'),
    saldo_atual: saldoAtualNum,
    saldo_minimo: saldoMinimoNum,
    localizacao: item.localizacao || 'almoxarifado',
    ca: item.ca ? item.ca.trim() : null,
    ativo: item.ativo !== undefined ? item.ativo : true,
    observacao: item.observacao?.trim() || '',
    updated_at: new Date().toISOString(),
  }

  if (item.id) {
    payload.id = item.id
  } else if (userId) {
    payload.criado_por_id = userId
  }

  const { data, error } = await client.from('inventario_itens').upsert(payload).select('*').single()

  if (error) {
    console.error('Erro ao salvar item no inventário:', error)
    throw new Error(error.message || 'Falha ao salvar item no inventário')
  }

  return {
    id: data.id,
    nome: data.nome,
    categoria: data.categoria,
    unidade: data.unidade,
    saldoAtual: Number(data.saldo_atual) || 0,
    saldoMinimo: Number(data.saldo_minimo) || 0,
    localizacao: data.localizacao,
    ca: data.ca || undefined,
    ativo: Boolean(data.ativo),
    observacao: data.observacao || '',
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  }
}

/**
 * Excluir item de inventário:
 * Regra: Excluir item com histórico apenas INATIVA, nunca apaga histórico.
 */
export async function excluirOuInativarInventarioItem(id: string): Promise<{ inativado: boolean }> {
  const client = supabase as any

  // Verificar se há ferramentas ou EPIs vinculados a esse item
  const [{ count: cntFerramentas }, { count: cntEpis }] = await Promise.all([
    client
      .from('modelo_ferramentas')
      .select('id', { count: 'exact', head: true })
      .eq('inventario_item_id', id),
    client
      .from('modelo_epis')
      .select('id', { count: 'exact', head: true })
      .eq('inventario_item_id', id),
  ])

  const temVinculos = (cntFerramentas || 0) > 0 || (cntEpis || 0) > 0

  if (temVinculos) {
    // Inativa com segurança
    const { error } = await client
      .from('inventario_itens')
      .update({ ativo: false, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (error) throw new Error(error.message || 'Falha ao inativar item do inventário')
    return { inativado: true }
  }

  // Se não tiver vínculos, pode tentar deletar; se falhar por FK, faz inativação
  const { error } = await client.from('inventario_itens').delete().eq('id', id)
  if (error) {
    const { error: errInat } = await client
      .from('inventario_itens')
      .update({ ativo: false, updated_at: new Date().toISOString() })
      .eq('id', id)
    if (errInat) throw new Error(errInat.message)
    return { inativado: true }
  }

  return { inativado: false }
}

// ======================================================================
// SERVIÇO DE MODELOS DE EQUIPAMENTO
// ======================================================================

export async function carregarModelosEquipamento(): Promise<ModeloEquipamento[]> {
  const client = supabase as any

  // 1. Carregar modelos
  const { data: modelos, error: errModelos } = await client
    .from('modelos_equipamento')
    .select('*')
    .order('fabricante', { ascending: true })

  if (errModelos || !modelos) {
    console.error('Erro ao carregar modelos de equipamento:', errModelos)
    return []
  }

  // 2. Carregar contagem de equipamentos vinculados
  const { data: eqs } = await client.from('equipamentos').select('id, modelo_id')

  const contagemMap = new Map<string, number>()
  if (eqs) {
    for (const eq of eqs) {
      if (eq.modelo_id) {
        contagemMap.set(eq.modelo_id, (contagemMap.get(eq.modelo_id) || 0) + 1)
      }
    }
  }

  // 3. Carregar rankings
  const { data: rankings } = await client.from('modelo_rankings').select('*')

  const rankingsMap = new Map<string, { montagem?: ModeloRanking; desmontagem?: ModeloRanking }>()
  if (rankings) {
    for (const r of rankings) {
      const entry = rankingsMap.get(r.modelo_id) || {}
      const mappedRanking: ModeloRanking = {
        id: r.id,
        modeloId: r.modelo_id,
        operacao: r.operacao as OperacaoModelo,
        dificuldadeGeral: Number(r.dificuldade_geral) || 3,
        complexidadeTecnica: Number(r.complexidade_tecnica) || 3,
        exigenciaRecursos: Number(r.exigencia_recursos) || 3,
        exigenciaEquipe: Number(r.exigencia_equipe) || 3,
        classificacaoDerivada: r.classificacao_derivada,
        tempoReferenciaHoras: Number(r.tempo_referencia_horas) || 0,
        equipeMinima: Number(r.equipe_minima) || 1,
        exigeEspecialista: Boolean(r.exige_especialista),
        observacaoTecnicaInterna: r.observacao_tecnica_interna || '',
        versaoRanking: r.versao_ranking || 'v1.0',
        autorUltimaRevisao: r.autor_ultima_revisao || '',
        dataUltimaRevisao: r.data_ultima_revisao || new Date().toISOString().split('T')[0],
      }
      if (r.operacao === 'montagem') entry.montagem = mappedRanking
      if (r.operacao === 'desmontagem') entry.desmontagem = mappedRanking
      rankingsMap.set(r.modelo_id, entry)
    }
  }

  // 4. Carregar ferramentas e EPIs vinculados
  const [{ data: ferramentas }, { data: epis }, { data: invItens }] = await Promise.all([
    client.from('modelo_ferramentas').select('*').order('ordem_uso', { ascending: true }),
    client.from('modelo_epis').select('*'),
    client.from('inventario_itens').select('id, saldo_atual, saldo_minimo, ca'),
  ])

  const invMap = new Map<string, { saldoAtual: number; saldoMinimo: number; ca?: string }>()
  if (invItens) {
    for (const item of invItens) {
      invMap.set(item.id, {
        saldoAtual: Number(item.saldo_atual) || 0,
        saldoMinimo: Number(item.saldo_minimo) || 0,
        ca: item.ca || undefined,
      })
    }
  }

  const ferramentasMap = new Map<string, ModeloFerramentaItem[]>()
  if (ferramentas) {
    for (const f of ferramentas) {
      const inv = f.inventario_item_id ? invMap.get(f.inventario_item_id) : undefined
      const saldoDisponivel = inv ? inv.saldoAtual : undefined
      const saldoMinimo = inv ? inv.saldoMinimo : undefined
      const abaixoDoMinimo = inv !== undefined && f.obrigatoria && inv.saldoAtual < inv.saldoMinimo

      const list = ferramentasMap.get(f.modelo_id) || []
      list.push({
        id: f.id,
        modeloId: f.modelo_id,
        inventarioItemId: f.inventario_item_id,
        nomeFerramenta: f.nome_ferramenta,
        quantidade: Number(f.quantidade) || 1,
        unidade: f.unidade || 'un',
        obrigatoria: Boolean(f.obrigatoria),
        finalidade: f.finalidade || '',
        ordemUso: Number(f.ordem_uso) || 1,
        saldoDisponivel,
        saldoMinimo,
        abaixoDoMinimo,
      })
      ferramentasMap.set(f.modelo_id, list)
    }
  }

  const episMap = new Map<string, ModeloEpiItem[]>()
  if (epis) {
    for (const e of epis) {
      const inv = e.inventario_item_id ? invMap.get(e.inventario_item_id) : undefined
      const saldoDisponivel = inv ? inv.saldoAtual : undefined
      const saldoMinimo = inv ? inv.saldoMinimo : undefined
      const abaixoDoMinimo = inv !== undefined && e.obrigatorio && inv.saldoAtual < inv.saldoMinimo

      const list = episMap.get(e.modelo_id) || []
      list.push({
        id: e.id,
        modeloId: e.modelo_id,
        inventarioItemId: e.inventario_item_id,
        nomeEpi: e.nome_epi,
        quantidade: Number(e.quantidade) || 1,
        obrigatorio: Boolean(e.obrigatorio),
        observacao: e.observacao || '',
        ca: inv?.ca,
        saldoDisponivel,
        saldoMinimo,
        abaixoDoMinimo,
      })
      episMap.set(e.modelo_id, list)
    }
  }

  return modelos.map((m: any) => ({
    id: m.id,
    fabricante: m.fabricante,
    modeloComercial: m.modelo_comercial,
    tipo: m.tipo,
    familiaGeracao: m.familia_geracao || '',
    codigoInterno: m.codigo_interno || '',
    status: m.status || 'ativo',
    observacoes: m.observacoes || '',
    createdAt: m.created_at,
    updatedAt: m.updated_at,
    equipamentosVinculadosQtd: contagemMap.get(m.id) || 0,
    rankings: rankingsMap.get(m.id),
    ferramentas: ferramentasMap.get(m.id) || [],
    epis: episMap.get(m.id) || [],
  }))
}

export async function carregarModeloPorId(id: string): Promise<ModeloEquipamento | null> {
  const todos = await carregarModelosEquipamento()
  return todos.find((m) => m.id === id) || null
}

export async function salvarModeloEquipamento(
  modelo: Partial<ModeloEquipamento> & {
    fabricante: string
    modeloComercial: string
    tipo: any
  },
): Promise<ModeloEquipamento> {
  const client = supabase as any
  const { data: sessionData } = await supabase.auth.getSession()
  const userId = sessionData?.session?.user?.id || null

  const payload: Record<string, any> = {
    fabricante: modelo.fabricante.trim(),
    modelo_comercial: modelo.modeloComercial.trim(),
    tipo: modelo.tipo,
    familia_geracao: modelo.familiaGeracao?.trim() || '',
    codigo_interno: modelo.codigoInterno?.trim() || '',
    status: modelo.status || 'ativo',
    observacoes: modelo.observacoes?.trim() || '',
    updated_at: new Date().toISOString(),
  }

  if (modelo.id) {
    payload.id = modelo.id
  } else if (userId) {
    payload.criado_por_id = userId
  }

  const { data, error } = await client
    .from('modelos_equipamento')
    .upsert(payload)
    .select('*')
    .single()

  if (error) {
    console.error('Erro ao salvar modelo:', error)
    throw new Error(error.message || 'Falha ao salvar modelo de equipamento')
  }

  // Se for novo modelo, inicializa os 2 rankings (montagem e desmontagem) com defaults
  if (!modelo.id && data?.id) {
    const montagemPayload = {
      modelo_id: data.id,
      operacao: 'montagem',
      dificuldade_geral: 3,
      complexidade_tecnica: 3,
      exigencia_recursos: 3,
      exigencia_equipe: 3,
      classificacao_derivada: 'Média',
      tempo_referencia_horas: 16,
      equipe_minima: 4,
      exige_especialista: false,
      observacao_tecnica_interna: '',
      versao_ranking: 'v1.0',
      data_ultima_revisao: new Date().toISOString().split('T')[0],
    }
    const desmontagemPayload = {
      ...montagemPayload,
      operacao: 'desmontagem',
      tempo_referencia_horas: 12,
    }
    await client.from('modelo_rankings').insert([montagemPayload, desmontagemPayload])
  }

  return (await carregarModeloPorId(data.id)) || data
}

export async function salvarRankingModelo(
  ranking: ModeloRanking & { modeloId: string },
): Promise<void> {
  const client = supabase as any

  // Regra 2: Classificação derivada calculada pelo app, não digitada
  // Complexidade técnica 40%, exigência de recursos 40%, exigência de equipe 20%
  const classificacao = calcularClassificacaoDerivada({
    complexidadeTecnica: ranking.complexidadeTecnica,
    exigenciaRecursos: ranking.exigenciaRecursos,
    exigenciaEquipe: ranking.exigenciaEquipe,
  })

  const payload = {
    modelo_id: ranking.modeloId,
    operacao: ranking.operacao,
    dificuldade_geral: Number(ranking.dificuldadeGeral) || 3,
    complexidade_tecnica: Number(ranking.complexidadeTecnica) || 3,
    exigencia_recursos: Number(ranking.exigenciaRecursos) || 3,
    exigencia_equipe: Number(ranking.exigenciaEquipe) || 3,
    classificacao_derivada: classificacao,
    tempo_referencia_horas: Number(ranking.tempoReferenciaHoras) || 0,
    equipe_minima: Math.max(1, Number(ranking.equipeMinima) || 1),
    exige_especialista: Boolean(ranking.exigeEspecialista),
    observacao_tecnica_interna: ranking.observacaoTecnicaInterna?.trim() || '',
    versao_ranking: ranking.versaoRanking?.trim() || 'v1.0',
    autor_ultima_revisao: ranking.autorUltimaRevisao?.trim() || 'Equipe Técnica AltGruas',
    data_ultima_revisao: ranking.dataUltimaRevisao || new Date().toISOString().split('T')[0],
    updated_at: new Date().toISOString(),
  }

  const { error } = await client
    .from('modelo_rankings')
    .upsert(payload, { onConflict: 'modelo_id,operacao' })

  if (error) {
    console.error('Erro ao salvar ranking:', error)
    throw new Error(error.message || 'Falha ao salvar ranking do modelo')
  }
}

export async function salvarFerramentasModelo(
  modeloId: string,
  itens: Array<{
    inventarioItemId?: string
    nomeFerramenta: string
    quantidade: number
    unidade?: string
    obrigatoria: boolean
    finalidade?: string
    ordemUso?: number
  }>,
): Promise<void> {
  const client = supabase as any

  // Remove as atuais e recria em lote
  await client.from('modelo_ferramentas').delete().eq('modelo_id', modeloId)

  if (itens.length === 0) return

  const rows = itens.map((item, idx) => ({
    modelo_id: modeloId,
    inventario_item_id: item.inventarioItemId || null,
    nome_ferramenta: item.nomeFerramenta.trim(),
    quantidade: Math.max(1, Number(item.quantidade) || 1),
    unidade: item.unidade?.trim() || 'un',
    obrigatoria: item.obrigatoria !== false,
    finalidade: item.finalidade?.trim() || '',
    ordemUso: item.ordemUso || idx + 1,
  }))

  const { error } = await client.from('modelo_ferramentas').insert(rows)
  if (error) {
    console.error('Erro ao salvar ferramentas do modelo:', error)
    throw new Error(error.message || 'Falha ao salvar lista de ferramentas')
  }
}

export async function salvarEpisModelo(
  modeloId: string,
  itens: Array<{
    inventarioItemId?: string
    nomeEpi: string
    quantidade: number
    obrigatorio: boolean
    observacao?: string
  }>,
): Promise<void> {
  const client = supabase as any

  await client.from('modelo_epis').delete().eq('modelo_id', modeloId)

  if (itens.length === 0) return

  const rows = itens.map((item) => ({
    modelo_id: modeloId,
    inventario_item_id: item.inventarioItemId || null,
    nome_epi: item.nomeEpi.trim(),
    quantidade: Math.max(1, Number(item.quantidade) || 1),
    obrigatorio: item.obrigatorio !== false,
    observacao: item.observacao?.trim() || '',
  }))

  const { error } = await client.from('modelo_epis').insert(rows)
  if (error) {
    console.error('Erro ao salvar EPIs do modelo:', error)
    throw new Error(error.message || 'Falha ao salvar lista de EPIs')
  }
}

export async function excluirModeloEquipamento(id: string): Promise<void> {
  const client = supabase as any

  // Verificar se há equipamentos vinculados
  const { count } = await client
    .from('equipamentos')
    .select('id', { count: 'exact', head: true })
    .eq('modelo_id', id)

  if ((count || 0) > 0) {
    throw new Error(
      `Não é possível excluir: existem ${count} equipamento(s) vinculado(s) a este modelo. Desvincule-os primeiro ou altere o status do modelo para "descontinuado".`,
    )
  }

  const { error } = await client.from('modelos_equipamento').delete().eq('id', id)
  if (error) {
    throw new Error(error.message || 'Falha ao excluir modelo de equipamento')
  }
}
