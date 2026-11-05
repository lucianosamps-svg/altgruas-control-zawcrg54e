// Integração de cobrança com o Asaas — boleto e PIX.
//
// O app NÃO fala com a API do Asaas direto: a ASAAS_API_KEY é segredo de
// servidor e jamais pode ir para o bundle. Tudo passa pela Edge Function
// `asaas-cobranca`, que valida a permissão do usuário antes de emitir.
//
// Modelo: uma cobrança por ciclo (não é "assinatura" do Asaas — o ciclo é
// controlado aqui, junto do prazo mínimo de 12 meses).
import { supabase } from '@/lib/supabase/client'

export type TipoCobranca = 'BOLETO' | 'PIX'

export type StatusCobranca =
  | 'PENDING'
  | 'RECEIVED'
  | 'CONFIRMED'
  | 'OVERDUE'
  | 'REFUNDED'
  | 'DELETED'

export interface CobrancaAsaas {
  id: string
  assinaturaId: string
  asaasPaymentId: string
  billingType: TipoCobranca
  valor: number
  dueDate: string
  status: StatusCobranca
  invoiceUrl: string
  bankSlipUrl: string
  pixPayload: string
  pixQrCode: string
  cicloReferencia: string | null
  createdAt?: string
}

const mapearCobranca = (row: any): CobrancaAsaas => ({
  id: row.id,
  assinaturaId: row.assinatura_id,
  asaasPaymentId: row.asaas_payment_id,
  billingType: row.billing_type,
  valor: Number(row.valor || 0),
  dueDate: row.due_date,
  status: row.status,
  invoiceUrl: row.invoice_url || '',
  bankSlipUrl: row.bank_slip_url || '',
  pixPayload: row.pix_payload || '',
  pixQrCode: row.pix_qr_code || '',
  cicloReferencia: row.ciclo_referencia || null,
  createdAt: row.created_at,
})

export const STATUS_COBRANCA_LABEL: Record<StatusCobranca, string> = {
  PENDING: 'Aguardando pagamento',
  RECEIVED: 'Recebido',
  CONFIRMED: 'Confirmado',
  OVERDUE: 'Vencido',
  REFUNDED: 'Estornado',
  DELETED: 'Cancelado',
}

/**
 * Emite a cobrança do ciclo atual da licença.
 * Se já houver cobrança aberta para o mesmo ciclo, devolve a existente.
 */
export const emitirCobranca = async (
  assinaturaId: string,
  billingType: TipoCobranca,
): Promise<{ cobranca: CobrancaAsaas; reaproveitada: boolean; mensagem: string }> => {
  const { data, error } = await supabase.functions.invoke('asaas-cobranca', {
    body: { assinatura_id: assinaturaId, billing_type: billingType },
  })

  if (error) {
    // A Edge Function devolve o motivo dentro do corpo; o invoke só entrega
    // "Edge Function returned a non-2xx status code".
    const contexto: any = (error as any)?.context
    let detalhe = ''
    try {
      const corpo = await contexto?.json?.()
      detalhe = corpo?.error || corpo?.detalhe?.toString?.() || ''
    } catch {
      // ignora
    }
    throw new Error(detalhe || error.message || 'Erro ao emitir a cobrança.')
  }

  if (!data?.ok) {
    throw new Error(data?.error || 'O Asaas não confirmou a emissão da cobrança.')
  }

  return {
    cobranca: mapearCobranca(data.cobranca),
    reaproveitada: Boolean(data.reaproveitada),
    mensagem: data.mensagem || 'Cobrança emitida.',
  }
}

/** Cobranças de uma licença, da mais recente para a mais antiga. */
export const carregarCobrancas = async (assinaturaId: string): Promise<CobrancaAsaas[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('asaas_cobrancas')
      .select('*')
      .eq('assinatura_id', assinaturaId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Erro ao carregar cobranças:', error.message)
      return []
    }
    return (data || []).map(mapearCobranca)
  } catch (err) {
    console.error('Falha ao carregar cobranças:', err)
    return []
  }
}

/** A cobrança aberta do ciclo atual, se houver. */
export const cobrancaAbertaDoCiclo = (
  cobrancas: CobrancaAsaas[],
  dataVencimento: string,
): CobrancaAsaas | null =>
  cobrancas.find(
    (c) =>
      c.cicloReferencia === dataVencimento && (c.status === 'PENDING' || c.status === 'OVERDUE'),
  ) || null
