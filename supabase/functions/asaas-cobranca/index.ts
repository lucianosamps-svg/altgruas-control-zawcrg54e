import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

/**
 * asaas-cobranca
 * ---------------------------------------------------------------------------
 * Emite a cobrança de UM ciclo da licença no Asaas (boleto ou PIX).
 *
 * Por que não usamos a "Assinatura" do Asaas: o AltGruas Control já controla o
 * vencimento do ciclo (data_vencimento + ciclo_dias) e o prazo mínimo de 12
 * meses. Se o Asaas também agendasse, teríamos dois relógios brigando. Aqui o
 * app manda quando cobrar; o Asaas só processa.
 *
 * Body:
 *   { assinatura_id: string, billing_type?: 'BOLETO' | 'PIX' }
 *
 * Quem pode chamar: admin/gestor AltGruas (equipe de cobrança).
 * ---------------------------------------------------------------------------
 */

const ASAAS_BASE =
  Deno.env.get('ASAAS_ENV') === 'production'
    ? 'https://api.asaas.com/v3'
    : 'https://api-sandbox.asaas.com/v3'

const ASAAS_KEY = Deno.env.get('ASAAS_API_KEY') ?? ''
const WHATSAPP_LINK = 'https://wa.me/5547996755038'

interface CorpoRequisicao {
  assinatura_id?: string
  billing_type?: 'BOLETO' | 'PIX'
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

/** Chamada autenticada à API do Asaas. */
async function asaas(
  path: string,
  init: { method: string; body?: unknown },
): Promise<{ ok: boolean; status: number; data: any }> {
  const resp = await fetch(`${ASAAS_BASE}${path}`, {
    method: init.method,
    headers: {
      'Content-Type': 'application/json',
      access_token: ASAAS_KEY,
    },
    body: init.body ? JSON.stringify(init.body) : undefined,
  })
  const texto = await resp.text()
  let data: any = null
  try {
    data = texto ? JSON.parse(texto) : null
  } catch {
    data = { raw: texto }
  }
  return { ok: resp.ok, status: resp.status, data }
}

function hoje(): string {
  return new Date().toISOString().split('T')[0]
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405)

  if (!ASAAS_KEY) {
    return json(
      {
        error: 'Integração Asaas não configurada. Falta a variável ASAAS_API_KEY no backend.',
        codigo: 'ASAAS_NAO_CONFIGURADO',
      },
      503,
    )
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !anonKey || !serviceKey) {
    return json({ error: 'Backend sem configuração do Supabase.' }, 500)
  }

  // ---- 1. Autorização: só a equipe de cobrança da AltGruas ----
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'Token ausente.' }, 401)

  const caller = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  })

  const {
    data: { user },
    error: erroUser,
  } = await caller.auth.getUser()

  if (erroUser || !user) return json({ error: 'Sessão inválida.' }, 401)

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

  // is_altgruas_billing() roda com o contexto do usuário
  const { data: podeCobrar, error: erroPerm } = await caller.rpc('is_altgruas_billing')
  if (erroPerm || podeCobrar !== true) {
    return json({ error: 'Apenas a equipe de cobrança da AltGruas pode emitir cobranças.' }, 403)
  }

  // ---- 2. Dados da assinatura ----
  let corpo: CorpoRequisicao
  try {
    corpo = await req.json()
  } catch {
    return json({ error: 'JSON inválido.' }, 400)
  }

  const assinaturaId = corpo.assinatura_id
  if (!assinaturaId) return json({ error: 'Informe assinatura_id.' }, 400)

  const billingType = corpo.billing_type === 'PIX' ? 'PIX' : 'BOLETO'

  const { data: ass, error: erroAss } = await admin
    .from('assinaturas_whitelabel')
    .select('*')
    .eq('id', assinaturaId)
    .single()

  if (erroAss || !ass) return json({ error: 'Licença não encontrada.' }, 404)
  if (ass.status === 'cancelada') {
    return json({ error: 'Licença cancelada não pode ser cobrada.' }, 409)
  }

  const valor = Number(ass.valor_mensal)
  if (!valor || valor <= 0) {
    return json(
      { error: 'Licença sem valor de mensalidade definido. Corrija a licença antes de cobrar.' },
      409,
    )
  }

  // Ciclo a quitar = vencimento atual da licença
  const cicloReferencia: string = ass.data_vencimento ?? hoje()

  // Já existe cobrança aberta para este ciclo? Devolve a existente.
  const { data: aberta } = await admin
    .from('asaas_cobrancas')
    .select('*')
    .eq('assinatura_id', assinaturaId)
    .eq('ciclo_referencia', cicloReferencia)
    .in('status', ['PENDING', 'OVERDUE'])
    .maybeSingle()

  if (aberta) {
    return json({
      ok: true,
      reaproveitada: true,
      cobranca: aberta,
      mensagem: 'Já existe cobrança aberta para este ciclo — devolvida sem criar outra.',
    })
  }

  // ---- 3. Cliente no Asaas (cria 1x por licença) ----
  let customerId: string | null = ass.asaas_customer_id ?? null

  if (!customerId) {
    const doc = String(ass.cnpj ?? '').replace(/\D/g, '')

    const novoCliente = await asaas('/customers', {
      method: 'POST',
      body: {
        name: ass.empresa_nome,
        // CPF/CNPJ é opcional no Asaas; manda só se tiver os dígitos certos
        ...(doc.length === 11 || doc.length === 14 ? { cpfCnpj: doc } : {}),
        email: ass.responsavel_email || undefined,
        mobilePhone: String(ass.responsavel_telefone ?? '').replace(/\D/g, '') || undefined,
        externalReference: ass.id,
        notificationDisabled: false,
      },
    })

    if (!novoCliente.ok || !novoCliente.data?.id) {
      console.error('Erro ao criar cliente no Asaas:', novoCliente.status, novoCliente.data)
      return json(
        {
          error: 'O Asaas recusou o cadastro do cliente.',
          detalhe: novoCliente.data?.errors ?? novoCliente.data,
        },
        502,
      )
    }

    customerId = novoCliente.data.id

    await admin
      .from('assinaturas_whitelabel')
      .update({ asaas_customer_id: customerId, updated_at: new Date().toISOString() })
      .eq('id', assinaturaId)
  }

  // ---- 4. Cria a cobrança do ciclo ----
  const vencimento = cicloReferencia
  const criada = await asaas('/payments', {
    method: 'POST',
    body: {
      customer: customerId,
      billingType,
      value: Number(valor.toFixed(2)),
      dueDate: vencimento,
      description: `AltGruas Control — licença ${ass.faixa ?? ''} · ${ass.empresa_nome}`.trim(),
      externalReference: assinaturaId,
    },
  })

  if (!criada.ok || !criada.data?.id) {
    console.error('Erro ao criar cobrança no Asaas:', criada.status, criada.data)
    return json(
      {
        error: 'O Asaas recusou a emissão da cobrança.',
        detalhe: criada.data?.errors ?? criada.data,
      },
      502,
    )
  }

  const pag = criada.data

  // ---- 5. PIX: busca o QR Code ----
  let pixPayload = ''
  let pixQrCode = ''
  if (billingType === 'PIX') {
    const qr = await asaas(`/payments/${pag.id}/pixQrCode`, { method: 'GET' })
    if (qr.ok) {
      pixPayload = qr.data?.payload ?? ''
      pixQrCode = qr.data?.encodedImage ?? ''
    }
  }

  // ---- 6. Grava a cobrança ----
  const { data: gravada, error: erroGrav } = await admin
    .from('asaas_cobrancas')
    .insert([
      {
        assinatura_id: assinaturaId,
        asaas_payment_id: pag.id,
        billing_type: billingType,
        valor,
        due_date: vencimento,
        status: pag.status ?? 'PENDING',
        invoice_url: pag.invoiceUrl ?? '',
        bank_slip_url: pag.bankSlipUrl ?? '',
        pix_payload: pixPayload,
        pix_qr_code: pixQrCode,
        ciclo_referencia: cicloReferencia,
      },
    ])
    .select()
    .single()

  if (erroGrav) {
    console.error('Cobrança criada no Asaas mas não gravada:', erroGrav, pag.id)
    return json(
      {
        error:
          'A cobrança foi criada no Asaas mas não pôde ser registrada aqui. Guarde o ID para conciliar.',
        asaas_payment_id: pag.id,
        invoice_url: pag.invoiceUrl,
      },
      500,
    )
  }

  return json({
    ok: true,
    reaproveitada: false,
    cobranca: gravada,
    mensagem:
      billingType === 'BOLETO'
        ? 'Boleto emitido. O link da fatura pode ser enviado ao cliente.'
        : 'PIX emitido. O QR Code e o código copia-e-cola estão disponíveis.',
    suporte: WHATSAPP_LINK,
  })
})
