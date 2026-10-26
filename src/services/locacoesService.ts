// Módulo Locadora (Control Frota) — service de Locações
// Regra central: 1 locação ATIVA por equipamento (garantida por unique parcial no banco).
// A UI nunca mostra o histórico de uma locação a outra locatária (RLS: locacoes_select_escopo).
import { supabase } from '@/lib/supabase/client'
import type { Locacao, NovaLocacaoPayload, StatusLocacao } from '@/types/locacoes'

const mapearLocacaoDb = (row: any): Locacao => ({
  id: row.id,
  equipamentoId: row.equipamento_id,
  clienteLocatarioId: row.cliente_locatario_id,
  obraId: row.obra_id ?? null,
  dataInicio: row.data_inicio,
  dataFimPrevista: row.data_fim_prevista ?? null,
  dataFimReal: row.data_fim_real ?? null,
  status: (row.status as StatusLocacao) || 'ativa',
  responsavelTecnico: row.responsavel_tecnico || '',
  observacoes: row.observacoes || '',
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

export const carregarLocacoes = async (): Promise<Locacao[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('locacoes')
      .select('*')
      .order('data_inicio', { ascending: false })

    if (error) {
      // Tabela ainda não migrada no Supabase externo: retorna vazio sem quebrar a tela
      console.error('Erro ao carregar locações:', error.message)
      return []
    }
    return (data || []).map(mapearLocacaoDb)
  } catch (err) {
    console.error('Falha ao carregar locações:', err)
    return []
  }
}

export const criarLocacao = async (payload: NovaLocacaoPayload): Promise<Locacao> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('locacoes')
      .insert({
        equipamento_id: payload.equipamentoId,
        cliente_locatario_id: payload.clienteLocatarioId,
        obra_id: payload.obraId || null,
        data_inicio: payload.dataInicio,
        data_fim_prevista: payload.dataFimPrevista || null,
        responsavel_tecnico: payload.responsavelTecnico || '',
        observacoes: payload.observacoes || '',
        status: 'ativa',
      })
      .select()
      .single()

    if (error) {
      // 23505 = violação do unique parcial (já existe locação ativa para o equipamento)
      if (error.code === '23505') {
        throw new Error(
          'Este equipamento já possui uma locação ATIVA. Encerre-a antes de criar outra.',
        )
      }
      throw error
    }
    return mapearLocacaoDb(data)
  } catch (err: any) {
    console.error('Erro ao criar locação:', err?.message || err)
    throw err
  }
}

export const encerrarLocacao = async (id: string, dataFimReal?: string): Promise<void> => {
  const client = supabase as any
  const { error } = await client
    .from('locacoes')
    .update({
      status: 'encerrada',
      data_fim_real: dataFimReal || new Date().toISOString().slice(0, 10),
    })
    .eq('id', id)
  if (error) throw error
}

export const cancelarLocacao = async (id: string): Promise<void> => {
  const client = supabase as any
  const { error } = await client.from('locacoes').update({ status: 'cancelada' }).eq('id', id)
  if (error) throw error
}

// ---- Listas de apoio (para o formulário e enriquecimento em memória) ----

export interface EquipamentoSimples {
  id: string
  numeroSerie: string
  fabricante: string
  modelo: string
  status?: string
  proprietarioTipo?: string
  proprietarioClienteId?: string | null
  proprietarioNome?: string
}

export interface ClienteSimples {
  id: string
  razaoSocial: string
  nomeFantasia?: string
  tipo: string
}

export interface ObraSimples {
  id: string
  nome: string
  clienteId?: string | null
}

export const carregarEquipamentosSimples = async (): Promise<EquipamentoSimples[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('equipamentos')
      .select(
        'id, numero_serie, fabricante, modelo, status, proprietario_tipo, proprietario_cliente_id, proprietario_nome',
      )
      .order('fabricante', { ascending: true })
    if (error) {
      console.error('Erro ao carregar equipamentos:', error.message)
      return []
    }
    return (data || []).map((e: any) => ({
      id: e.id,
      numeroSerie: e.numero_serie || '',
      fabricante: e.fabricante || '',
      modelo: e.modelo || '',
      status: e.status,
      proprietarioTipo: e.proprietario_tipo || 'altgruas',
      proprietarioClienteId: e.proprietario_cliente_id || null,
      proprietarioNome: e.proprietario_nome || 'AltGruas',
    }))
  } catch (err) {
    console.error('Falha ao carregar equipamentos:', err)
    return []
  }
}

export const carregarClientesSimples = async (): Promise<ClienteSimples[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('clientes')
      .select('id, razao_social, nome_fantasia, tipo')
      .order('razao_social', { ascending: true })
    if (error) {
      console.error('Erro ao carregar clientes:', error.message)
      return []
    }
    return (data || []).map((c: any) => ({
      id: c.id,
      razaoSocial: c.razao_social || '',
      nomeFantasia: c.nome_fantasia || '',
      tipo: c.tipo || 'construtora',
    }))
  } catch (err) {
    console.error('Falha ao carregar clientes:', err)
    return []
  }
}

export const carregarObrasSimples = async (): Promise<ObraSimples[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('obras')
      .select('id, nome, cliente_id')
      .order('nome', { ascending: true })
    if (error) {
      console.error('Erro ao carregar obras:', error.message)
      return []
    }
    return (data || []).map((o: any) => ({ id: o.id, nome: o.nome || '', clienteId: o.cliente_id }))
  } catch (err) {
    console.error('Falha ao carregar obras:', err)
    return []
  }
}
