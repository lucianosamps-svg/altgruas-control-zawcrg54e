import { supabase } from '@/lib/supabase/client'

// ============================================================================
// MÓDULO PEÇAS (19/11/2026)
//
// Duas coisas no mesmo lugar:
//   1. CATÁLOGO — qual peça serve em qual modelo de equipamento, e quem fornece.
//   2. REGISTRO DE TROCA — o que foi trocado, em qual equipamento, quando, por
//      quanto. É ESTE registro que constrói o dado de demanda: com ele, em
//      alguns meses, o app sabe dizer qual peça vai faltar em qual cidade.
//      Sem ele, o módulo é só uma lista.
//
// Regra que vale sempre: preço em branco NÃO é zero. Nunca exibir R$ 0,00
// quando o valor não foi informado — mostra "—".
// ============================================================================

export type CategoriaPeca =
  | 'mecanica'
  | 'eletrica'
  | 'seguranca'
  | 'estrutura'
  | 'cabine'
  | 'outros'

export const ROTULO_CATEGORIA: Record<CategoriaPeca, string> = {
  mecanica: 'Mecânica',
  eletrica: 'Elétrica',
  seguranca: 'Segurança',
  estrutura: 'Estrutura',
  cabine: 'Cabine',
  outros: 'Outros',
}

export const ORDEM_CATEGORIA: CategoriaPeca[] = [
  'seguranca',
  'mecanica',
  'eletrica',
  'estrutura',
  'cabine',
  'outros',
]

export interface Fornecedor {
  id: string
  nome: string
  tipo: 'fabricante' | 'distribuidor' | 'revenda'
  uf?: string | null
  cidade?: string | null
  site?: string | null
  telefone?: string | null
  whatsapp?: string | null
  email?: string | null
  observacoes?: string | null
  ativo?: boolean
}

export interface Peca {
  id: string
  modelo_id?: string | null
  fabricante?: string | null
  nome: string
  categoria: CategoriaPeca
  codigo?: string | null
  especificacao?: string | null
  periodicidade_meses?: number | null
  critica?: boolean
  observacoes?: string | null
  ativo?: boolean
}

export interface PecaFornecedor {
  id: string
  peca_id: string
  fornecedor_id: string
  preco_referencia?: number | null
  prazo_dias?: number | null
  link_produto?: string | null
  fornecedor?: Fornecedor
}

export interface TrocaPeca {
  id: string
  equipamento_id?: string | null
  obra_id?: string | null
  peca_id?: string | null
  nome_peca: string
  quantidade: number
  data_troca: string
  fornecedor_id?: string | null
  preco_pago?: number | null
  motivo?: 'desgaste' | 'quebra' | 'preventiva' | null
  created_at?: string
}

export interface ModeloEquipamento {
  id: string
  fabricante: string
  modelo_comercial: string
  tipo?: string | null
}

export interface EquipamentoResumo {
  id: string
  numero_serie?: string | null
  modelo_id?: string | null
  modelo?: string | null
  fabricante?: string | null
}

// ------------------------------------------------------------------ leitura

export async function getFornecedores(): Promise<Fornecedor[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('fornecedores')
      .select('*')
      .eq('ativo', true)
      .order('nome')
    if (error) {
      console.error('Erro ao buscar fornecedores:', error.message)
      return []
    }
    return (data ?? []) as Fornecedor[]
  } catch (e) {
    console.error('Falha ao buscar fornecedores:', e)
    return []
  }
}

export async function getModelos(): Promise<ModeloEquipamento[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('modelos_equipamento')
      .select('id, fabricante, modelo_comercial, tipo')
      .eq('status', 'ativo')
      .order('fabricante')
    if (error) {
      console.error('Erro ao buscar modelos:', error.message)
      return []
    }
    return (data ?? []) as ModeloEquipamento[]
  } catch (e) {
    console.error('Falha ao buscar modelos:', e)
    return []
  }
}

export async function getEquipamentos(): Promise<EquipamentoResumo[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('equipamentos')
      .select('id, numero_serie, modelo_id')
      .order('numero_serie')
    if (error) {
      console.error('Erro ao buscar equipamentos:', error.message)
      return []
    }
    return (data ?? []) as EquipamentoResumo[]
  } catch (e) {
    console.error('Falha ao buscar equipamentos:', e)
    return []
  }
}

export async function getPecas(): Promise<Peca[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('pecas')
      .select('*')
      .eq('ativo', true)
      .order('nome')
    if (error) {
      console.error('Erro ao buscar peças:', error.message)
      return []
    }
    return (data ?? []) as Peca[]
  } catch (e) {
    console.error('Falha ao buscar peças:', e)
    return []
  }
}

/** Vínculos peça↔fornecedor com o fornecedor embutido (nome, contato). */
export async function getPecaFornecedores(): Promise<PecaFornecedor[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('peca_fornecedores')
      .select('*, fornecedor:fornecedores(*)')
    if (error) {
      console.error('Erro ao buscar vínculos peça/fornecedor:', error.message)
      return []
    }
    return (data ?? []) as PecaFornecedor[]
  } catch (e) {
    console.error('Falha ao buscar vínculos peça/fornecedor:', e)
    return []
  }
}

export async function getTrocas(limit = 200): Promise<TrocaPeca[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('trocas_peca')
      .select('*')
      .order('data_troca', { ascending: false })
      .limit(limit)
    if (error) {
      console.error('Erro ao buscar trocas:', error.message)
      return []
    }
    return (data ?? []) as TrocaPeca[]
  } catch (e) {
    console.error('Falha ao buscar trocas:', e)
    return []
  }
}

// ------------------------------------------------------------------ escrita

export async function registrarTroca(dados: {
  equipamento_id?: string | null
  obra_id?: string | null
  peca_id?: string | null
  nome_peca: string
  quantidade?: number
  data_troca?: string
  fornecedor_id?: string | null
  preco_pago?: number | null
  motivo?: string | null
}): Promise<{ ok: boolean; erro?: string }> {
  try {
    const payload = {
      equipamento_id: dados.equipamento_id || null,
      obra_id: dados.obra_id || null,
      peca_id: dados.peca_id || null,
      nome_peca: dados.nome_peca,
      quantidade: dados.quantidade ?? 1,
      data_troca: dados.data_troca || new Date().toISOString().slice(0, 10),
      fornecedor_id: dados.fornecedor_id || null,
      preco_pago: dados.preco_pago ?? null,
      motivo: dados.motivo || null,
    }
    const { error } = await (supabase as any).from('trocas_peca').insert(payload)
    if (error) return { ok: false, erro: error.message }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Não foi possível registrar a troca.' }
  }
}

export async function criarPeca(dados: {
  nome: string
  modelo_id?: string | null
  categoria?: CategoriaPeca
  codigo?: string | null
  especificacao?: string | null
  periodicidade_meses?: number | null
  critica?: boolean
}): Promise<{ ok: boolean; erro?: string; id?: string }> {
  try {
    const { data, error } = await (supabase as any)
      .from('pecas')
      .insert({
        nome: dados.nome,
        modelo_id: dados.modelo_id || null,
        categoria: dados.categoria || 'outros',
        codigo: dados.codigo || null,
        especificacao: dados.especificacao || null,
        periodicidade_meses: dados.periodicidade_meses ?? null,
        critica: dados.critica ?? false,
      })
      .select('id')
      .single()
    if (error) return { ok: false, erro: error.message }
    return { ok: true, id: data?.id }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Não foi possível criar a peça.' }
  }
}

// ------------------------------------------------------------- fornecedores

export async function criarFornecedor(dados: {
  nome: string
  tipo?: string
  uf?: string | null
  cidade?: string | null
  site?: string | null
  telefone?: string | null
  whatsapp?: string | null
  email?: string | null
  observacoes?: string | null
}): Promise<{ ok: boolean; erro?: string }> {
  try {
    const { error } = await (supabase as any).from('fornecedores').insert({
      nome: dados.nome.trim(),
      tipo: dados.tipo || 'fabricante',
      uf: dados.uf?.trim().toUpperCase() || null,
      cidade: dados.cidade?.trim() || null,
      site: dados.site?.trim() || null,
      telefone: dados.telefone?.trim() || null,
      whatsapp: dados.whatsapp?.trim() || null,
      email: dados.email?.trim() || null,
      observacoes: dados.observacoes?.trim() || null,
    })
    if (error) return { ok: false, erro: error.message }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Não foi possível cadastrar o fornecedor.' }
  }
}

export async function atualizarFornecedor(
  id: string,
  dados: {
    nome: string
    tipo?: string
    uf?: string | null
    cidade?: string | null
    site?: string | null
    telefone?: string | null
    whatsapp?: string | null
    email?: string | null
    observacoes?: string | null
    ativo?: boolean
  },
): Promise<{ ok: boolean; erro?: string }> {
  try {
    const { data, error } = await (supabase as any)
      .from('fornecedores')
      .update({
        nome: dados.nome.trim(),
        tipo: dados.tipo || 'fabricante',
        uf: dados.uf?.trim().toUpperCase() || null,
        cidade: dados.cidade?.trim() || null,
        site: dados.site?.trim() || null,
        telefone: dados.telefone?.trim() || null,
        whatsapp: dados.whatsapp?.trim() || null,
        email: dados.email?.trim() || null,
        observacoes: dados.observacoes?.trim() || null,
        ativo: dados.ativo ?? true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id')
    if (error) return { ok: false, erro: error.message }
    // RLS pode bloquear sem erro: nenhuma linha volta e nada foi gravado.
    if (!data || data.length === 0) {
      return { ok: false, erro: 'O fornecedor não foi atualizado. Verifique sua permissão.' }
    }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Não foi possível atualizar o fornecedor.' }
  }
}

/** Edita uma peça existente. */
export async function atualizarPeca(
  id: string,
  dados: {
    nome: string
    modelo_id?: string | null
    categoria?: CategoriaPeca
    codigo?: string | null
    especificacao?: string | null
    periodicidade_meses?: number | null
    critica?: boolean
    observacoes?: string | null
    ativo?: boolean
  },
): Promise<{ ok: boolean; erro?: string }> {
  try {
    const { data, error } = await (supabase as any)
      .from('pecas')
      .update({
        nome: dados.nome.trim(),
        modelo_id: dados.modelo_id || null,
        categoria: dados.categoria || 'outros',
        codigo: dados.codigo?.trim() || null,
        especificacao: dados.especificacao?.trim() || null,
        periodicidade_meses:
          dados.periodicidade_meses === null || dados.periodicidade_meses === undefined
            ? null
            : Number(dados.periodicidade_meses),
        critica: dados.critica ?? false,
        observacoes: dados.observacoes?.trim() || null,
        ativo: dados.ativo ?? true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('id')
    if (error) return { ok: false, erro: error.message }
    if (!data || data.length === 0) {
      return { ok: false, erro: 'A peça não foi atualizada. Verifique sua permissão.' }
    }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Não foi possível atualizar a peça.' }
  }
}

export async function vincularFornecedor(dados: {
  peca_id: string
  fornecedor_id: string
  preco_referencia?: number | null
  prazo_dias?: number | null
  link_produto?: string | null
}): Promise<{ ok: boolean; erro?: string }> {
  try {
    const { error } = await (supabase as any).from('peca_fornecedores').upsert(
      {
        peca_id: dados.peca_id,
        fornecedor_id: dados.fornecedor_id,
        preco_referencia: dados.preco_referencia ?? null,
        prazo_dias: dados.prazo_dias ?? null,
        link_produto: dados.link_produto || null,
      },
      { onConflict: 'peca_id,fornecedor_id' },
    )
    if (error) return { ok: false, erro: error.message }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Não foi possível vincular o fornecedor.' }
  }
}

// ------------------------------------------------------------------ cálculo

export interface PecaAVencer {
  peca: Peca
  ultimaTroca: string
  mesesDesde: number
  vencida: boolean
  mesesRestantes: number
}

/**
 * Peças com prazo de troca vencido ou perto, a partir do histórico real.
 * Só entra peça que TEM troca registrada — ausência de histórico não é
 * atestado de que está em dia, e o app não deve fingir que sabe.
 */
export function cruzarVencimento(
  pecas: Peca[],
  trocas: TrocaPeca[],
  equipamentoId?: string,
): PecaAVencer[] {
  const doEquip = equipamentoId ? trocas.filter((t) => t.equipamento_id === equipamentoId) : trocas

  const resultado: PecaAVencer[] = []
  for (const peca of pecas) {
    if (!peca.periodicidade_meses) continue

    const daPeca = doEquip
      .filter((t) => t.peca_id === peca.id)
      .sort((a, b) => (a.data_troca < b.data_troca ? 1 : -1))
    const ultima = daPeca[0]?.data_troca
    if (!ultima) continue

    const meses = Math.floor(
      (Date.now() - new Date(ultima + 'T00:00:00').getTime()) / (1000 * 60 * 60 * 24 * 30.44),
    )
    resultado.push({
      peca,
      ultimaTroca: ultima,
      mesesDesde: meses,
      vencida: meses >= peca.periodicidade_meses,
      mesesRestantes: peca.periodicidade_meses - meses,
    })
  }
  return resultado.sort((a, b) => a.mesesRestantes - b.mesesRestantes)
}

/** Formata preço; ausência vira "—", nunca R$ 0,00. */
export function formatarPreco(valor?: number | null): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—'
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** Data ISO (yyyy-mm-dd) para dd/mm/aaaa. */
export function formatarData(iso?: string | null): string {
  if (!iso) return '—'
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}
