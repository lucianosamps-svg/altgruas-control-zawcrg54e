// White-label do portal — marca do cliente (locadora) nas telas do portal
// Colunas: portal_brand_nome, portal_brand_logo_url, portal_brand_cor (migration 20261026100000)
// Vazio = portal neutro (padrão). A marca AltGruas NUNCA aparece no portal.
import { supabase } from '@/lib/supabase/client'

export interface BrandPortal {
  clienteId: string
  nome: string
  logoUrl: string
  cor: string
  clienteNome?: string
  tipo?: string
}

const mapear = (row: any): BrandPortal => ({
  clienteId: row.id,
  nome: row.portal_brand_nome || '',
  logoUrl: row.portal_brand_logo_url || '',
  cor: row.portal_brand_cor || '',
  clienteNome: row.nome_fantasia || row.razao_social || '',
  tipo: row.tipo || '',
})

export const carregarClientesComBrand = async (): Promise<BrandPortal[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('clientes')
      .select(
        'id, razao_social, nome_fantasia, tipo, portal_brand_nome, portal_brand_logo_url, portal_brand_cor',
      )
      .order('razao_social', { ascending: true })
    if (error) {
      console.error('Erro ao carregar marcas:', error.message)
      return []
    }
    return (data || []).map(mapear)
  } catch (err) {
    console.error('Falha ao carregar marcas:', err)
    return []
  }
}

export const carregarBrandPorCliente = async (clienteId: string): Promise<BrandPortal | null> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('clientes')
      .select(
        'id, razao_social, nome_fantasia, tipo, portal_brand_nome, portal_brand_logo_url, portal_brand_cor',
      )
      .eq('id', clienteId)
      .maybeSingle()
    if (error) {
      console.error('Erro ao carregar marca do cliente:', error.message)
      return null
    }
    return data ? mapear(data) : null
  } catch (err) {
    console.error('Falha ao carregar marca:', err)
    return null
  }
}

export const salvarBrandPortal = async (
  clienteId: string,
  brand: { nome: string; logoUrl: string; cor: string },
): Promise<void> => {
  const client = supabase as any
  const { error } = await client
    .from('clientes')
    .update({
      portal_brand_nome: brand.nome || '',
      portal_brand_logo_url: brand.logoUrl || '',
      portal_brand_cor: brand.cor || '',
    })
    .eq('id', clienteId)
  if (error) throw error
}
