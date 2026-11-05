import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

/**
 * asaas-webhook
 * ---------------------------------------------------------------------------
 * Recebe os eventos do Asaas e dá baixa no ciclo da licença.
 *
 * SEM CORS de propósito: é chamado servidor-a-servidor pelo Asaas, não pelo
 * navegador.
 *
 * Segurança em 3 camadas:
 *   1. token no header `asaas-access-token` (configurado no painel do Asaas e
 *      na env ASAAS_WEBHOOK_TOKEN) — comparação em tempo constante;
 *   2. idempotência: o `id` do evento é chave única em asaas_eventos, então um
 *      reenvio do Asaas não quita o ciclo duas vezes;
 *   3. a baixa roda numa função do banco que também checa se a cobrança já
 *      estava RECEIVED.
 *
 * Eventos tratados:
 *   PAYMENT_RECEIVED / PAYMENT_CONFIRMED  -> dá baixa e avança o ciclo
 *   PAYMENT_OVERDUE                       -> marca a cobrança como vencida
 *   PAYMENT_REFUNDED / PAYMENT_DELETED    -> marca estorno (não mexe no ciclo)
 *
 * Deploy com verify_jwt = false (o Asaas não manda JWT do Supabase).
 * ---------------------------------------------------------------------------
 */

const TOKEN = Deno.env.get('ASAAS_WEBHOOK_TOKEN') ?? ''
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? ''
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

/** Comparação de strings em tempo constante (evita vazar o token por timing). */
function tokenConfere(recebido: string, esperado: string): boolean {
  if (!esperado || !recebido) return false
  if (recebido.length !== esperado.length) return false
  let diff = 0
  for (let i = 0; i < recebido.length; i++) {
    diff |= recebido.charCodeAt(i) ^ esperado.charCodeAt(i)
  }
  return diff === 0
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405)

  if (!TOKEN) {
    console.error('ASAAS_WEBHOOK_TOKEN não configurado — webhook recusando tudo por segurança.')
    return json({ error: 'Webhook não configurado.' }, 503)
  }

  const recebido = req.headers.get('asaas-access-token') ?? ''
  if (!tokenConfere(recebido, TOKEN)) {
    console.warn('Webhook Asaas com token inválido — requisição descartada.')
    return json({ error: 'Não autorizado.' }, 401)
  }

  if (!SUPABASE_URL || !SERVICE_KEY) {
    return json({ error: 'Backend sem configuração.' }, 500)
  }

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })

  let corpo: any
  try {
    corpo = await req.json()
  } catch {
    return json({ error: 'JSON inválido.' }, 400)
  }

  const eventoId: string | undefined = corpo?.id
  const tipo: string = corpo?.event ?? ''
  const pag = corpo?.payment ?? null

  if (!eventoId || !tipo) return json({ error: 'Evento sem id ou tipo.' }, 400)

  // ---- Idempotência: grava o evento; se já existe, é reenvio ----
  const { error: erroEvento } = await admin.from('asaas_eventos').insert([
    {
      asaas_event_id: eventoId,
      event_type: tipo,
      asaas_payment_id: pag?.id ?? null,
      payload: corpo,
    },
  ])

  if (erroEvento) {
    if (erroEvento.code === '23505') {
      // Reenvio do mesmo evento: responde 200 para o Asaas parar de tentar
      return json({ ok: true, duplicado: true, evento: eventoId })
    }
    console.error('Erro ao registrar evento:', erroEvento)
    return json({ error: 'Falha ao registrar evento.' }, 500)
  }

  let resultado = 'ignorado'

  try {
    switch (tipo) {
      case 'PAYMENT_RECEIVED':
      case 'PAYMENT_CONFIRMED': {
        if (!pag?.id) {
          resultado = 'sem_payment_id'
          break
        }
        const { data, error } = await admin.rpc('baixar_pagamento_asaas', {
          p_asaas_payment_id: pag.id,
          p_valor: pag.value ?? null,
          p_pago_em: (pag.paymentDate ?? pag.confirmedDate ?? null) || null,
          p_billing_type: pag.billingType ?? null,
        })
        if (error) throw error
        resultado = JSON.stringify(data)
        break
      }

      case 'PAYMENT_OVERDUE': {
        if (pag?.id) {
          await admin
            .from('asaas_cobrancas')
            .update({ status: 'OVERDUE', updated_at: new Date().toISOString() })
            .eq('asaas_payment_id', pag.id)
            .in('status', ['PENDING'])
          resultado = 'marcada_vencida'
        }
        break
      }

      case 'PAYMENT_REFUNDED':
      case 'PAYMENT_DELETED': {
        if (pag?.id) {
          await admin
            .from('asaas_cobrancas')
            .update({
              status: tipo === 'PAYMENT_REFUNDED' ? 'REFUNDED' : 'DELETED',
              updated_at: new Date().toISOString(),
            })
            .eq('asaas_payment_id', pag.id)
          resultado = 'estorno_registrado'
        }
        break
      }

      default:
        resultado = 'evento_nao_tratado'
    }
  } catch (err) {
    console.error('Erro ao processar evento', tipo, err)
    await admin
      .from('asaas_eventos')
      .update({ processado: false, resultado: `erro: ${String(err)}` })
      .eq('asaas_event_id', eventoId)
    // 500 faz o Asaas reenviar — desejável quando o processamento falhou
    return json({ error: 'Falha ao processar evento.' }, 500)
  }

  await admin
    .from('asaas_eventos')
    .update({ processado: true, resultado })
    .eq('asaas_event_id', eventoId)

  return json({ ok: true, evento: eventoId, tipo, resultado })
})
