import { supabase } from '@/lib/supabase/client'
import type { PapelUsuario } from '@/types/prontuario'

// Serviço comercial da carteira do gestor (parceiro de região).
//
// Fonte: view vw_carteira_gestor (uma linha por construtora × gestor).
// A comissão é calculada no BANCO a partir de profiles.percentual_comissao:
// nada de regra de porcentagem espalhada no código do front.
//
// Admin usa "ver como gestor": lê a carteira de qualquer gestor escolhido
// (somente leitura, a tela avisa que é modo de visualização).

export interface ItemCarteiraGestor {
  clienteId: string
  razaoSocial: string
  nomeFantasia: string | null
  uf: string | null
  statusComercial: string
  valorMensalServico: number
  gestorId: string
  gestorNome: string | null
  gestorRegiao: string | null
  gestorPercentual: number
  comissaoGestor: number
}

export interface GestorOpcao {
  profileId: string
  nome: string
  email: string
  regiaoAtuacao: string
  ufsAtuacao: string[]
}

const numero = (v: any): number => {
  const n = typeof v === 'string' ? Number(v) : v
  return Number.isFinite(n) ? Number(n) : 0
}

const mapearItem = (row: any): ItemCarteiraGestor => ({
  clienteId: row.cliente_id,
  razaoSocial: row.razao_social || '',
  nomeFantasia: row.nome_fantasia || null,
  uf: row.uf || null,
  statusComercial: row.status_comercial || 'ativo',
  valorMensalServico: numero(row.valor_mensal_servico),
  gestorId: row.gestor_id,
  gestorNome: row.gestor_nome || null,
  gestorRegiao: row.gestor_regiao || null,
  gestorPercentual: numero(row.gestor_percentual),
  comissaoGestor: numero(row.comissao_gestor),
})

/**
 * Carteira do gestor. RLS do banco garante: gestor vê só o próprio recorte;
 * admin vê tudo (e, com gestorId informado, o painel de um gestor escolhido).
 */
export const carregarCarteiraGestor = async (gestorId?: string): Promise<ItemCarteiraGestor[]> => {
  try {
    // A view vw_carteira_gestor ainda não está nos tipos gerados do Supabase —
    // consulta tipada como any até a próxima regeneração de types.ts.
    let query: any = (supabase as any).from('vw_carteira_gestor').select('*')
    if (gestorId) query = query.eq('gestor_id', gestorId)
    const { data, error } = await query.order('razao_social', { ascending: true })
    if (error) {
      console.error('Erro ao carregar carteira do gestor:', error.message)
      return []
    }
    return (data || []).map(mapearItem)
  } catch (err) {
    console.error('Falha ao carregar carteira do gestor:', err)
    return []
  }
}

/** Lista de gestores (parceiros comerciais de região) para seleção em formulários. */
export const carregarGestores = async (): Promise<GestorOpcao[]> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, nome, email, regiao_atuacao, ufs_atuacao')
      .eq('papel', 'gestor' as PapelUsuario)
      .order('nome', { ascending: true })

    if (error) {
      console.error('Erro ao carregar gestores:', error.message)
      return []
    }
    return (data || []).map((row: any) => ({
      profileId: row.id,
      nome: row.nome || '',
      email: row.email || '',
      regiaoAtuacao: row.regiao_atuacao || '',
      ufsAtuacao: row.ufs_atuacao || [],
    }))
  } catch (err) {
    console.error('Falha ao carregar gestores:', err)
    return []
  }
}

/** Salva os gestores vinculados a uma construtora (carteira por região/obra). */
export const salvarGestoresDaConstrutora = async (
  clienteId: string,
  gestoresIds: string[],
): Promise<{ sucesso: boolean; erro?: string }> => {
  try {
    const unicos = Array.from(new Set(gestoresIds.filter(Boolean)))
    const { error } = await supabase
      .from('clientes')
      .update({ gestores_ids: unicos } as any)
      .eq('id', clienteId)

    if (error) throw error
    return { sucesso: true }
  } catch (err: any) {
    console.error('Erro ao salvar gestores da construtora:', err)
    return { sucesso: false, erro: err?.message || 'Falha ao salvar o gestor da carteira.' }
  }
}
