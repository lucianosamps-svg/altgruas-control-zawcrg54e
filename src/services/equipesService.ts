// Módulo EQUIPES DE TÉCNICOS — service
//
// Equipes são grupos nomeados de técnicos usados no agendamento de campo:
// quem agenda escolhe técnicos individuais e/ou uma equipe inteira, e a
// tarefa aparece na agenda de cada técnico incluído. Persistência no
// Supabase (tabelas equipes_tecnicos / equipe_membros, RLS aplicada).
import { supabase } from '@/lib/supabase/client'

export interface EquipeTecnicos {
  id: string
  nome: string
  descricao: string
  membros: { id: string; nome: string; email: string }[]
  criadoEm?: string
}

const mapEquipe = (row: any, membros: EquipeTecnicos['membros']): EquipeTecnicos => ({
  id: row.id,
  nome: row.nome || '',
  descricao: row.descricao || '',
  membros,
  criadoEm: row.criado_em,
})

/**
 * Carrega todas as equipes com seus membros (um join em memória — o volume é
 * pequeno e evita depender de view no banco).
 */
export async function carregarEquipes(): Promise<EquipeTecnicos[]> {
  const client = supabase as any
  const [{ data: equipes, error: errEq }, { data: membros, error: errMem }] = await Promise.all([
    client.from('equipes_tecnicos').select('*').order('nome', { ascending: true }),
    client
      .from('equipe_membros')
      .select('id, equipe_id, tecnico_id, profiles:tecnico_id (id, nome, email)'),
  ])

  if (errEq) throw new Error(errEq.message || 'Erro ao carregar equipes.')

  const membrosPorEquipe = new Map<string, EquipeTecnicos['membros']>()
  for (const m of membros || []) {
    const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles
    const lista = membrosPorEquipe.get(m.equipe_id) || []
    lista.push({ id: m.tecnico_id, nome: p?.nome || '', email: p?.email || '' })
    membrosPorEquipe.set(m.equipe_id, lista)
  }

  return (equipes || []).map((e: any) => mapEquipe(e, membrosPorEquipe.get(e.id) || []))
}

/** Cria a equipe e grava os membros num único fluxo. */
export async function criarEquipe(
  nome: string,
  descricao: string,
  membrosIds: string[],
): Promise<EquipeTecnicos> {
  const client = supabase as any
  const { data: equipe, error: errEq } = await client
    .from('equipes_tecnicos')
    .insert({ nome: nome.trim(), descricao: descricao.trim() })
    .select()
    .single()
  if (errEq) throw new Error(errEq.message || 'Não foi possível criar a equipe.')

  if (membrosIds.length > 0) {
    const linhas = membrosIds.map((tecnico_id) => ({ equipe_id: equipe.id, tecnico_id }))
    const { error: errMem } = await client.from('equipe_membros').insert(linhas)
    if (errMem) throw new Error(errMem.message || 'Equipe criada, mas os membros não foram salvos.')
  }
  return mapEquipe(equipe, [])
}

/** Salva a composição da equipe (substitui os membros). */
export async function salvarMembrosEquipe(equipeId: string, membrosIds: string[]): Promise<void> {
  const client = supabase as any
  const { error: errDel } = await client.from('equipe_membros').delete().eq('equipe_id', equipeId)
  if (errDel) throw new Error(errDel.message || 'Não foi possível atualizar a equipe.')
  if (membrosIds.length > 0) {
    const linhas = membrosIds.map((tecnico_id) => ({ equipe_id: equipeId, tecnico_id }))
    const { error: errIns } = await client.from('equipe_membros').insert(linhas)
    if (errIns) throw new Error(errIns.message || 'Não foi possível salvar os membros da equipe.')
  }
}

/** Exclui a equipe (membros caem por cascade). */
export async function excluirEquipe(equipeId: string): Promise<void> {
  const client = supabase as any
  const { error } = await client.from('equipes_tecnicos').delete().eq('id', equipeId)
  if (error) throw new Error(error.message || 'Não foi possível excluir a equipe.')
}
