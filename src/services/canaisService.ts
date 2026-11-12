import { supabase } from '@/lib/supabase/client'
import type { CanalResumo, ClienteCarteira, CanalTipo } from '@/types/canais'

// Leitura dos canais comerciais e das carteiras.
//
// Admin: vê todos os canais.
// Gestor: vê o próprio canal e a própria carteira (RLS garante o recorte).
// Tudo vem de view no banco, para que a conta seja sempre a mesma em qualquer
// tela (nada de recalcular percentual no cliente).

const numero = (v: any): number => {
  const n = typeof v === 'string' ? Number(v) : v
  return Number.isFinite(n) ? Number(n) : 0
}

const mapearCanal = (row: any): CanalResumo => ({
  profileId: row.profile_id,
  nome: row.nome || '',
  email: row.email || '',
  canalTipo: (row.canal_tipo as CanalTipo) || 'gestor',
  regiaoAtuacao: row.regiao_atuacao || '',
  ufsAtuacao: row.ufs_atuacao || [],
  percentualComissao: numero(row.percentual_comissao),
  construtoras: numero(row.construtoras),
  mrrTerritorio: numero(row.mrr_territorio),
  repasseMensal: numero(row.repasse_mensal),
})

const mapearCarteira = (row: any): ClienteCarteira => ({
  clienteId: row.cliente_id,
  razaoSocial: row.razao_social || '',
  nomeFantasia: row.nome_fantasia,
  uf: row.uf,
  statusComercial: row.status_comercial || 'ativo',
  valorMensalServico: numero(row.valor_mensal_servico),
  gestorParceiroId: row.gestor_parceiro_id,
  gestorNome: row.gestor_nome,
  gestorRegiao: row.gestor_regiao,
  gestorPercentual: numero(row.gestor_percentual),
  repasseCliente: numero(row.repasse_cliente),
})

/** Todos os canais comissionados. Para admin, todos; para gestor, o dele. */
export const carregarCanais = async (): Promise<CanalResumo[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('vw_canais_resumo')
      .select('*')
      .order('regiao_atuacao', { ascending: true })

    if (error) {
      console.error('Erro ao carregar canais:', error.message)
      return []
    }
    return (data || []).map(mapearCanal)
  } catch (err) {
    console.error('Falha ao carregar canais:', err)
    return []
  }
}

/** Canal do usuário logado (o próprio território). */
export const carregarMeuCanal = async (profileId: string): Promise<CanalResumo | null> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('vw_canais_resumo')
      .select('*')
      .eq('profile_id', profileId)
      .maybeSingle()

    if (error || !data) return null
    return mapearCanal(data)
  } catch {
    return null
  }
}

/** Carteira de construtoras. Sem filtro = tudo o que a RLS permitir. */
export const carregarCarteira = async (gestorId?: string): Promise<ClienteCarteira[]> => {
  try {
    const client = supabase as any
    let query = client.from('vw_gestor_carteira').select('*')
    if (gestorId) query = query.eq('gestor_parceiro_id', gestorId)

    const { data, error } = await query.order('razao_social', { ascending: true })
    if (error) {
      console.error('Erro ao carregar carteira:', error.message)
      return []
    }
    return (data || []).map(mapearCarteira)
  } catch (err) {
    console.error('Falha ao carregar carteira:', err)
    return []
  }
}

/** Vincula uma construtora a um gestor e define o valor mensal do serviço. */
export const vincularClienteAoGestor = async (
  clienteId: string,
  gestorId: string | null,
  valorMensal: number,
): Promise<boolean> => {
  try {
    const client = supabase as any
    const { error } = await client
      .from('clientes')
      .update({ gestor_parceiro_id: gestorId, valor_mensal_servico: valorMensal })
      .eq('id', clienteId)

    if (error) throw error
    return true
  } catch (err) {
    console.error('Erro ao vincular cliente ao gestor:', err)
    throw err
  }
}

/** Atualiza território, tipo de canal e percentual de um gestor (admin). */
export const salvarCanalDoGestor = async (
  profileId: string,
  dados: { regiaoAtuacao: string; ufs: string[]; canalTipo: CanalTipo; percentual: number },
): Promise<boolean> => {
  try {
    const client = supabase as any
    const { error } = await client
      .from('profiles')
      .update({
        regiao_atuacao: dados.regiaoAtuacao,
        ufs_atuacao: dados.ufs,
        canal_tipo: dados.canalTipo,
        percentual_comissao: dados.percentual,
      })
      .eq('id', profileId)

    if (error) throw error
    return true
  } catch (err) {
    console.error('Erro ao salvar canal do gestor:', err)
    throw err
  }
}
