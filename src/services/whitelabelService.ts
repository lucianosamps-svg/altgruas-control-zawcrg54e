// White-label e Licenciamento da Marca (AltGruas Control)
// Suporte a "Marca Completa" (R$ 297/mês), checkout no app e gestão de assinaturas
import { supabase } from '@/lib/supabase/client'

export interface BrandPortal {
  clienteId: string
  nome: string
  logoUrl: string
  cor: string
  clienteNome?: string
  tipo?: string
}

export type StatusAssinaturaWhitelabel = 'pendente' | 'ativa' | 'cancelada' | 'atrasada'

export interface AssinaturaWhitelabel {
  id: string
  clienteId?: string | null
  empresaNome: string
  cnpj?: string
  responsavelNome?: string
  responsavelEmail?: string
  responsavelTelefone?: string
  status: StatusAssinaturaWhitelabel
  valorMensal: number
  cicloDias: number
  dataInicio: string
  dataVencimento: string
  brandNome?: string
  brandLogoUrl?: string
  brandCor?: string
  chavePixAdmin?: string
  titularPixAdmin?: string
  bancoPixAdmin?: string
  observacoes?: string
  criadoPorId?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface PagamentoLicenca {
  id: string
  assinaturaId: string
  valor: number
  dataPagamento: string
  formaPagamento: 'pix' | 'transferencia' | 'outro'
  comprovanteUrl?: string
  comprovanteIdentificador?: string
  status: 'informado' | 'confirmado' | 'recusado'
  confirmadoPorId?: string | null
  confirmadoPorNome?: string
  confirmadoEm?: string | null
  dataProximoVencimento?: string | null
  observacoes?: string
  createdAt?: string
}

export interface NovaAssinaturaPayload {
  clienteId?: string | null
  empresaNome: string
  cnpj?: string
  responsavelNome?: string
  responsavelEmail?: string
  responsavelTelefone?: string
  brandNome?: string
  brandLogoUrl?: string
  brandCor?: string
  observacoes?: string
}

export interface InformarPagamentoPayload {
  assinaturaId: string
  valor?: number
  formaPagamento?: 'pix' | 'transferencia' | 'outro'
  comprovanteIdentificador?: string
  comprovanteUrl?: string
  observacoes?: string
}

const mapearBrand = (row: any): BrandPortal => ({
  clienteId: row.id,
  nome: row.portal_brand_nome || '',
  logoUrl: row.portal_brand_logo_url || '',
  cor: row.portal_brand_cor || '',
  clienteNome: row.nome_fantasia || row.razao_social || '',
  tipo: row.tipo || '',
})

export const mapearAssinatura = (row: any): AssinaturaWhitelabel => ({
  id: row.id,
  clienteId: row.cliente_id || null,
  empresaNome: row.empresa_nome || '',
  cnpj: row.cnpj || '',
  responsavelNome: row.responsavel_nome || '',
  responsavelEmail: row.responsavel_email || '',
  responsavelTelefone: row.responsavel_telefone || '',
  status: (row.status as StatusAssinaturaWhitelabel) || 'pendente',
  valorMensal: Number(row.valor_mensal || 297),
  cicloDias: Number(row.ciclo_dias || 30),
  dataInicio: row.data_inicio || new Date().toISOString().split('T')[0],
  dataVencimento: row.data_vencimento || new Date().toISOString().split('T')[0],
  brandNome: row.brand_nome || '',
  brandLogoUrl: row.brand_logo_url || '',
  brandCor: row.brand_cor || '#0F4C5C',
  chavePixAdmin: row.chave_pix_admin || 'financeiro@altgruas.com.br',
  titularPixAdmin: row.titular_pix_admin || 'AltGruas Equipamentos e Locações Ltda',
  bancoPixAdmin: row.banco_pix_admin || 'Banco do Brasil / Chave E-mail',
  observacoes: row.observacoes || '',
  criadoPorId: row.criado_por_id || null,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

export const mapearPagamento = (row: any): PagamentoLicenca => ({
  id: row.id,
  assinaturaId: row.assinatura_id,
  valor: Number(row.valor || 297),
  dataPagamento: row.data_pagamento || new Date().toISOString().split('T')[0],
  formaPagamento: row.forma_pagamento || 'pix',
  comprovanteUrl: row.comprovante_url || '',
  comprovanteIdentificador: row.comprovante_identificador || '',
  status: row.status || 'confirmado',
  confirmadoPorId: row.confirmado_por_id || null,
  confirmadoPorNome: row.confirmado_por_nome || '',
  confirmadoEm: row.confirmado_em || null,
  dataProximoVencimento: row.data_proximo_vencimento || null,
  observacoes: row.observacoes || '',
  createdAt: row.created_at,
})

// === CLIENTES / PORTAL BRANDING ===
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
    return (data || []).map(mapearBrand)
  } catch (err) {
    console.error('Falha ao carregar marcas:', err)
    return []
  }
}

export const carregarBrandPorCliente = async (clienteId: string): Promise<BrandPortal | null> => {
  try {
    if (!clienteId) return null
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
    return data ? mapearBrand(data) : null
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

// === ASSINATURAS WHITELABEL (R$ 297/MÊS) ===
export const carregarAssinaturasWhitelabel = async (): Promise<AssinaturaWhitelabel[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('assinaturas_whitelabel')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) {
      console.error('Erro ao carregar assinaturas whitelabel:', error.message)
      return []
    }
    return (data || []).map(mapearAssinatura)
  } catch (err) {
    console.error('Falha ao carregar assinaturas whitelabel:', err)
    return []
  }
}

export const carregarAssinaturaAtivaDoCliente = async (
  clienteId?: string | null,
): Promise<AssinaturaWhitelabel | null> => {
  if (!clienteId) return null
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('assinaturas_whitelabel')
      .select('*')
      .eq('cliente_id', clienteId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) {
      console.warn('Aviso ao carregar assinatura do cliente:', error.message)
      return null
    }
    return data ? mapearAssinatura(data) : null
  } catch (err) {
    console.warn('Erro ao carregar assinatura do cliente:', err)
    return null
  }
}

export const criarAssinaturaWhitelabel = async (
  payload: NovaAssinaturaPayload,
): Promise<AssinaturaWhitelabel> => {
  const client = supabase as any

  // Ciclo inicial de 30 dias
  const dataHoje = new Date()
  const dataVencimento = new Date()
  dataVencimento.setDate(dataHoje.getDate() + 30)

  const insertData = {
    cliente_id: payload.clienteId || null,
    empresa_nome: payload.empresaNome.trim(),
    cnpj: payload.cnpj?.trim() || '',
    responsavel_nome: payload.responsavelNome?.trim() || '',
    responsavel_email: payload.responsavelEmail?.trim() || '',
    responsavel_telefone: payload.responsavelTelefone?.trim() || '',
    status: 'pendente',
    valor_mensal: 297.0,
    ciclo_dias: 30,
    data_inicio: dataHoje.toISOString().split('T')[0],
    data_vencimento: dataVencimento.toISOString().split('T')[0],
    brand_nome: payload.brandNome?.trim() || payload.empresaNome.trim(),
    brand_logo_url: payload.brandLogoUrl?.trim() || '',
    brand_cor: payload.brandCor?.trim() || '#0F4C5C',
    observacoes: payload.observacoes?.trim() || '',
  }

  const { data, error } = await client
    .from('assinaturas_whitelabel')
    .insert([insertData])
    .select()
    .single()

  if (error) throw error

  // Se houver clienteId vinculado, atualiza também a marca no cliente
  if (payload.clienteId) {
    try {
      await salvarBrandPortal(payload.clienteId, {
        nome: payload.brandNome?.trim() || payload.empresaNome.trim(),
        logoUrl: payload.brandLogoUrl?.trim() || '',
        cor: payload.brandCor?.trim() || '#0F4C5C',
      })
    } catch (e) {
      console.warn('Aviso ao sincronizar marca do cliente:', e)
    }
  }

  return mapearAssinatura(data)
}

export const atualizarBrandingAssinatura = async (
  assinaturaId: string,
  brand: { nome: string; logoUrl: string; cor: string; clienteId?: string | null },
): Promise<void> => {
  const client = supabase as any
  const { error } = await client
    .from('assinaturas_whitelabel')
    .update({
      brand_nome: brand.nome || '',
      brand_logo_url: brand.logoUrl || '',
      brand_cor: brand.cor || '#0F4C5C',
      updated_at: new Date().toISOString(),
    })
    .eq('id', assinaturaId)

  if (error) throw error

  if (brand.clienteId) {
    try {
      await salvarBrandPortal(brand.clienteId, {
        nome: brand.nome,
        logoUrl: brand.logoUrl,
        cor: brand.cor,
      })
    } catch (e) {
      console.warn('Aviso ao atualizar portal do cliente:', e)
    }
  }
}

export const marcarPagamentoRecebidoAdmin = async (
  assinaturaId: string,
  params: {
    valor?: number
    formaPagamento?: 'pix' | 'transferencia' | 'outro'
    confirmadoPorNome?: string
    observacoes?: string
  },
): Promise<{ proximoVencimento: string }> => {
  const client = supabase as any

  // 1. Busca a assinatura para renovar o ciclo
  const { data: ass, error: errAss } = await client
    .from('assinaturas_whitelabel')
    .select('*')
    .eq('id', assinaturaId)
    .single()

  if (errAss || !ass) {
    throw new Error('Assinatura não encontrada')
  }

  // Novo vencimento: +30 dias a partir da data atual ou do vencimento anterior (o que for maior)
  const baseData = new Date()
  const dataAnterior = ass.data_vencimento ? new Date(ass.data_vencimento) : new Date()
  const dataReferencia = dataAnterior > baseData ? dataAnterior : baseData

  const novoVencimento = new Date(dataReferencia)
  novoVencimento.setDate(novoVencimento.getDate() + (ass.ciclo_dias || 30))
  const dataProximoVencimentoStr = novoVencimento.toISOString().split('T')[0]

  // 2. Atualiza assinatura para 'ativa' e novo vencimento
  const { error: errUpd } = await client
    .from('assinaturas_whitelabel')
    .update({
      status: 'ativa',
      data_vencimento: dataProximoVencimentoStr,
      updated_at: new Date().toISOString(),
    })
    .eq('id', assinaturaId)

  if (errUpd) throw errUpd

  // 3. Registra pagamento no histórico
  const valorPago = params.valor || Number(ass.valor_mensal || 297)
  const { error: errPag } = await client.from('pagamentos_licenca').insert([
    {
      assinatura_id: assinaturaId,
      valor: valorPago,
      data_pagamento: new Date().toISOString().split('T')[0],
      forma_pagamento: params.formaPagamento || 'pix',
      status: 'confirmado',
      confirmado_por_nome: params.confirmadoPorNome || 'Administrador AltGruas',
      confirmado_em: new Date().toISOString(),
      data_proximo_vencimento: dataProximoVencimentoStr,
      observacoes: params.observacoes || 'Pagamento confirmado manualmente pelo admin',
    },
  ])

  if (errPag) {
    console.warn('Aviso ao registrar histórico de pagamento:', errPag.message)
  }

  return { proximoVencimento: dataProximoVencimentoStr }
}

export const informarComprovantePagamento = async (
  payload: InformarPagamentoPayload,
): Promise<void> => {
  const client = supabase as any

  const { error } = await client.from('pagamentos_licenca').insert([
    {
      assinatura_id: payload.assinaturaId,
      valor: payload.valor || 297.0,
      data_pagamento: new Date().toISOString().split('T')[0],
      forma_pagamento: payload.formaPagamento || 'pix',
      comprovante_identificador: payload.comprovanteIdentificador || '',
      comprovante_url: payload.comprovanteUrl || '',
      status: 'informado',
      observacoes: payload.observacoes || 'Comprovante informado pelo licenciado',
    },
  ])

  if (error) throw error
}

export const cancelarAssinaturaWhitelabel = async (
  assinaturaId: string,
  motivo?: string,
): Promise<void> => {
  const client = supabase as any
  const { error } = await client
    .from('assinaturas_whitelabel')
    .update({
      status: 'cancelada',
      observacoes: motivo ? `Cancelada: ${motivo}` : 'Cancelada pelo administrador',
      updated_at: new Date().toISOString(),
    })
    .eq('id', assinaturaId)

  if (error) throw error
}

export const carregarHistoricoPagamentos = async (
  assinaturaId: string,
): Promise<PagamentoLicenca[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('pagamentos_licenca')
      .select('*')
      .eq('assinatura_id', assinaturaId)
      .order('created_at', { ascending: false })
    if (error) {
      console.error('Erro ao carregar pagamentos da assinatura:', error.message)
      return []
    }
    return (data || []).map(mapearPagamento)
  } catch (err) {
    console.error('Falha ao carregar pagamentos:', err)
    return []
  }
}
