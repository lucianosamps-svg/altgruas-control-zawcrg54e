// White-label e Licenciamento da Marca (AltGruas Control)
// Preço por faixa de frota (tabela de 26/10/2026):
//   Start (1–5 eq) R$ 590 · Pro (6–15) R$ 1.290 · Enterprise (16–40) R$ 2.190
//   + marca própria R$ 490 / 890 / 1.290 · setup R$ 2.900 · 40+ sob consulta
// O valor cobrado é calculado no banco (trigger trg_licenca_calcular_valor);
// este serviço nunca envia preço, só quantidade de equipamentos e marca.
//
// VIGÊNCIA MÍNIMA (decisão do Samps, 05/11/2026):
//   A cobrança é mensal, por boleto ou PIX — mas o CONTRATO é de 12 meses.
//   Rescisão antes do fim: sem multa, com aviso prévio de 30 dias, e o setup
//   de implantação não é devolvido. Não confundir ciclo_dias (30) com
//   prazo_minimo_meses (12).
import { supabase } from '@/lib/supabase/client'

/** Prazo mínimo de contrato, em meses. Decisão de 05/11/2026. */
export const PRAZO_MINIMO_MESES = 12
/** Aviso prévio exigido para rescisão antecipada, em dias. */
export const AVISO_PREVIO_DIAS = 30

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
  valorMensalBase?: number | null
  valorSetup?: number
  faixa?: string | null
  qtdEquipamentos?: number | null
  marcaPropria?: boolean
  descontoPercentual?: number
  /** Periodicidade da COBRANÇA em dias (mensal = 30). Não é o prazo do contrato. */
  cicloDias: number
  /** Prazo mínimo do CONTRATO em meses (12). */
  prazoMinimoMeses: number
  /** Fim do período mínimo contratado (data_inicio + prazoMinimoMeses). */
  dataFimMinimo?: string | null
  /** Dias de aviso prévio para rescindir sem multa. */
  avisoPrevioDias: number
  /** Multa sobre as mensalidades restantes. 0 = sem multa. */
  multaRescisaoPercentual: number
  /** false = setup de implantação não volta em rescisão antecipada. */
  setupDevolvivel: boolean
  /** ID do cliente no Asaas (cus_...). Null até a primeira cobrança. */
  asaasCustomerId?: string | null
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
  /** Frota licenciada: define a faixa e o preço. Obrigatório. */
  qtdEquipamentos: number
  /** true = marca própria no portal; false = portal neutro */
  marcaPropria?: boolean
  /** Desconto comercial negociado (só a equipe de cobrança aplica) */
  descontoPercentual?: number
  /** Só usado acima de 40 equipamentos (licença sob consulta) */
  valorNegociado?: number
  /**
   * Declaração de que o contratante leu e aceitou o prazo mínimo de 12 meses.
   * Obrigatório: sem isto a licença não é registrada.
   */
  aceitePrazoMinimo: boolean
}

export interface ResultadoRescisao {
  assinaturaId: string
  dentroDoPrazoMinimo: boolean
  mesesRestantes: number
  multaPercentual: number
  multaValor: number
  setupDevolvido: boolean
  avisoPrevioDias: number
  dataEfetivaEncerramento: string
}

export interface InformarPagamentoPayload {
  assinaturaId: string
  /** Omitir para usar o valor do ciclo da assinatura (calculado no banco). */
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
  // Sem fallback numérico de propósito: preço errado silencioso é pior que preço ausente
  valorMensal: row.valor_mensal === null ? 0 : Number(row.valor_mensal),
  valorMensalBase: row.valor_mensal_base == null ? null : Number(row.valor_mensal_base),
  valorSetup: row.valor_setup == null ? 2900 : Number(row.valor_setup),
  faixa: row.faixa || null,
  qtdEquipamentos: row.qtd_equipamentos == null ? null : Number(row.qtd_equipamentos),
  marcaPropria: row.marca_propria !== false,
  descontoPercentual: row.desconto_percentual == null ? 0 : Number(row.desconto_percentual),
  cicloDias: Number(row.ciclo_dias || 30),
  prazoMinimoMeses:
    row.prazo_minimo_meses == null ? PRAZO_MINIMO_MESES : Number(row.prazo_minimo_meses),
  dataFimMinimo: row.data_fim_minimo || null,
  avisoPrevioDias:
    row.aviso_previo_dias == null ? AVISO_PREVIO_DIAS : Number(row.aviso_previo_dias),
  multaRescisaoPercentual:
    row.multa_rescisao_percentual == null ? 0 : Number(row.multa_rescisao_percentual),
  setupDevolvivel: row.setup_devolvivel === true,
  asaasCustomerId: row.asaas_customer_id || null,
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
  valor: row.valor === null ? 0 : Number(row.valor),
  dataPagamento: row.data_pagamento || new Date().toISOString().split('T')[0],
  formaPagamento: row.forma_pagamento || 'pix',
  comprovanteUrl: row.comprovante_url || '',
  comprovanteIdentificador: row.comprovante_identificador || '',
  status: row.status || 'informado',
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

// === ASSINATURAS WHITELABEL (preço por faixa de frota) ===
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

  // O prazo mínimo é contratual, não decorativo: sem o aceite explícito a
  // licença não pode ser registrada.
  if (payload.aceitePrazoMinimo !== true) {
    throw new Error(
      `É necessário aceitar o prazo mínimo de ${PRAZO_MINIMO_MESES} meses para contratar a licença.`,
    )
  }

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
    // Preço NÃO é enviado: o trigger do banco calcula pela faixa da frota.
    // valor_mensal só é preenchido aqui quando a frota passa de 40 eq (sob consulta).
    qtd_equipamentos: payload.qtdEquipamentos,
    marca_propria: payload.marcaPropria !== false,
    desconto_percentual: payload.descontoPercentual || 0,
    valor_mensal: payload.valorNegociado ?? null,
    ciclo_dias: 30,
    // Prazo contratual de 12 meses, independente da cobrança mensal
    prazo_minimo_meses: PRAZO_MINIMO_MESES,
    aviso_previo_dias: AVISO_PREVIO_DIAS,
    multa_rescisao_percentual: 0,
    setup_devolvivel: false,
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
  const valorPago = params.valor || Number(ass.valor_mensal)
  if (!valorPago || valorPago <= 0) {
    throw new Error(
      'Assinatura sem valor de ciclo definido. Corrija a licença antes de baixar o pagamento.',
    )
  }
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

  // Se o valor não vier informado, usa o valor do ciclo da assinatura
  let valorInformado = payload.valor
  if (valorInformado == null) {
    const { data: ass } = await client
      .from('assinaturas_whitelabel')
      .select('valor_mensal')
      .eq('id', payload.assinaturaId)
      .maybeSingle()
    valorInformado = ass?.valor_mensal == null ? null : Number(ass.valor_mensal)
  }
  if (valorInformado == null || valorInformado <= 0) {
    throw new Error('Não foi possível determinar o valor do ciclo. Fale com a AltGruas.')
  }

  const { error } = await client.from('pagamentos_licenca').insert([
    {
      assinatura_id: payload.assinaturaId,
      valor: valorInformado,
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

/**
 * Rescisão antecipada. Passa pela função do banco para que o cálculo do prazo
 * mínimo, do aviso prévio e da multa fique em UM lugar só — o painel não
 * cancela mais por UPDATE direto.
 */
export const registrarRescisaoAntecipada = async (
  assinaturaId: string,
  motivo?: string,
): Promise<ResultadoRescisao> => {
  const client = supabase as any
  const { data, error } = await client.rpc('registrar_rescisao_antecipada', {
    p_assinatura_id: assinaturaId,
    p_motivo: motivo || '',
  })

  if (error) throw error

  return {
    assinaturaId: data.assinatura_id,
    dentroDoPrazoMinimo: Boolean(data.dentro_do_prazo_minimo),
    mesesRestantes: Number(data.meses_restantes || 0),
    multaPercentual: Number(data.multa_percentual || 0),
    multaValor: Number(data.multa_valor || 0),
    setupDevolvido: Boolean(data.setup_devolvido),
    avisoPrevioDias: Number(data.aviso_previo_dias || AVISO_PREVIO_DIAS),
    dataEfetivaEncerramento: data.data_efetiva_encerramento,
  }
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
