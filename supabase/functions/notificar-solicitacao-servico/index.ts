import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

interface NotificacaoPayload {
  solicitacaoId?: string
  tipo?: string
  urgencia?: string
  tipoFluxo?: string
  origem?: string
  contatoTelefone?: string
  interesseComercial?: string
  descricao?: string
  construtoraNome?: string
  equipamentoModelo?: string
  equipamentoSerie?: string
  obraNome?: string
  solicitanteNome?: string
  solicitanteEmail?: string
  fotoUrl?: string | null
  dataHora?: string
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('Configuração de ambiente ausente (SUPABASE_URL ou SERVICE_ROLE_KEY)')
      return new Response(
        JSON.stringify({ success: false, error: 'Configuração do servidor incompleta' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const payload: NotificacaoPayload = await req.json().catch(() => ({}))

    const isCotacaoComercial =
      payload.tipo === 'cotacao_comercial' ||
      payload.tipoFluxo === 'cotacao_comercial' ||
      payload.origem === 'area_comercial_portal'

    const isPublicaAnon =
      payload.origem === 'pagina_publica' ||
      payload.origem === 'externo_landing' ||
      payload.tipoFluxo === 'orcamento'

    const tipoDescricao = isCotacaoComercial
      ? 'Cotação Comercial (Ampliação/Renovação de Frota)'
      : payload.tipo === 'manutencao_corretiva'
        ? 'Manutenção Corretiva'
        : payload.tipo === 'manutencao_preventiva'
          ? 'Manutenção Preventiva'
          : payload.tipo === 'ascensao'
            ? 'Ascensão / Telescopagem'
            : payload.tipo === 'montagem_desmontagem'
              ? 'Montagem / Desmontagem'
              : payload.tipo === 'vistoria'
                ? 'Vistoria Técnica'
                : payload.tipo || 'Serviço Geral'

    const urgenciaTexto = (payload.urgencia || 'normal').toUpperCase()
    const fluxoTexto = isCotacaoComercial
      ? 'COTAÇÃO COMERCIAL (VENDA / FROTA)'
      : payload.tipoFluxo === 'orcamento'
        ? 'ORÇAMENTO (Sem Contrato)'
        : 'ORDEM DE SERVIÇO'

    console.log(
      `[Notificação Solicitação] Nova solicitação recebida: #${payload.solicitacaoId || 'novo'} - ${tipoDescricao} | Urgência: ${urgenciaTexto} | Fluxo: ${fluxoTexto} | Construtora: ${payload.construtoraNome || 'N/A'}`,
    )

    // Buscar e-mails da equipe AltGruas (admin e gestor) para quem notificar
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)
    const { data: profiles, error: pError } = await supabaseAdmin
      .from('profiles')
      .select('email, nome, papel')
      .in('papel', ['admin', 'gestor', 'tecnico_manutencao'])

    const destinatarios = (profiles || [])
      .map((p) => p.email)
      .filter((em): em is string => Boolean(em && em.includes('@')))

    // Sempre incluir e-mail operacional de plantão AltGruas atual
    // Para cotações comerciais e suporte institucional: suporte@altgruas.com.br
    if (!destinatarios.includes('suporte@altgruas.com.br')) {
      destinatarios.push('suporte@altgruas.com.br')
    }
    if (!destinatarios.includes('carlos@vendogruas.com.br')) {
      destinatarios.push('carlos@vendogruas.com.br')
    }
    if (!destinatarios.includes('luciano@altgruas.com.br')) {
      destinatarios.push('luciano@altgruas.com.br')
    }

    // Se houver um provedor de envio configurado nos secrets (ex.: RESEND_API_KEY ou SENDGRID_API_KEY)
    const resendKey = Deno.env.get('RESEND_API_KEY')
    let emailEnviado = false

    if (resendKey && destinatarios.length > 0) {
      try {
        const assunto = isCotacaoComercial
          ? `[AltGruas Comercial] Nova Cotação de Equipamentos - ${payload.construtoraNome || 'Construtora'}`
          : `[AltGruas Control] ${urgenciaTexto === 'URGENTE' ? '🚨 URGENTE: ' : ''}Nova Solicitação de Serviço (${tipoDescricao}) - ${payload.construtoraNome || 'Construtora'}`

        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
            <div style="background: #0D3B45; padding: 20px; text-align: center; color: #ffffff;">
              <h2 style="margin: 0; font-size: 20px; font-weight: 800;">AltGruas Control</h2>
              <p style="margin: 4px 0 0; font-size: 12px; color: #FF8C42; font-weight: 600; text-transform: uppercase;">
                ${isCotacaoComercial ? 'Área Comercial &bull; Consulta de Equipamentos' : 'Central de Atendimento & Operações'}
              </p>
            </div>
            <div style="padding: 24px;">
              <div style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: bold; margin-bottom: 16px; background: ${isCotacaoComercial ? '#ffedd5; color: #c2410c;' : payload.urgencia === 'urgente' ? '#fee2e2; color: #b91c1c;' : '#dbeafe; color: #1e40af;'}">
                ${fluxoTexto}
              </div>
              <h3 style="margin: 0 0 12px 0; font-size: 16px; color: #0D3B45;">
                ${isCotacaoComercial ? 'Nova Solicitação de Cotação Comercial Recebida' : isPublicaAnon ? 'Nova Solicitação Externa / Pública (Orçamento)' : 'Nova solicitação recebida pelo Portal da Construtora'}
              </h3>
              <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
                <tr><td style="padding: 6px 0; color: #64748b; width: 140px;">Construtora:</td><td style="padding: 6px 0; font-weight: bold;">${payload.construtoraNome || '—'}</td></tr>
                ${payload.interesseComercial ? `<tr><td style="padding: 6px 0; color: #64748b;">Interesse Comercial:</td><td style="padding: 6px 0; font-weight: bold; color: #c2410c;">${payload.interesseComercial}</td></tr>` : ''}
                ${payload.contatoTelefone ? `<tr><td style="padding: 6px 0; color: #64748b;">Telefone Retorno:</td><td style="padding: 6px 0; font-weight: bold;">${payload.contatoTelefone}</td></tr>` : ''}
                ${!isCotacaoComercial ? `<tr><td style="padding: 6px 0; color: #64748b;">Obra / Canteiro:</td><td style="padding: 6px 0; font-weight: bold;">${payload.obraNome || '—'}</td></tr>` : ''}
                ${!isCotacaoComercial ? `<tr><td style="padding: 6px 0; color: #64748b;">Equipamento:</td><td style="padding: 6px 0; font-weight: bold;">${payload.equipamentoModelo || '—'} (Série: ${payload.equipamentoSerie || 'S/N'})</td></tr>` : ''}
                <tr><td style="padding: 6px 0; color: #64748b;">Tipo:</td><td style="padding: 6px 0; font-weight: bold; color: #0D3B45;">${tipoDescricao}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748b;">Solicitante:</td><td style="padding: 6px 0;">${payload.solicitanteNome || '—'} (${payload.solicitanteEmail || '—'})</td></tr>
                <tr><td style="padding: 6px 0; color: #64748b;">Data/Hora:</td><td style="padding: 6px 0;">${payload.dataHora || new Date().toLocaleString('pt-BR')}</td></tr>
              </table>
              <div style="background: #f8fafc; border-left: 4px solid #FF8C42; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px;">
                <p style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; text-transform: uppercase; color: #64748b;">
                  ${isCotacaoComercial ? 'Observações da Construtora:' : 'Descrição do Problema / Necessidade:'}
                </p>
                <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #0f172a; white-space: pre-wrap;">${payload.descricao || 'Sem observações adicionais.'}</p>
              </div>
              ${payload.fotoUrl ? `<p style="font-size: 12px; margin-bottom: 16px;"><a href="${payload.fotoUrl}" target="_blank" style="color: #FF8C42; font-weight: bold; text-decoration: underline;">Visualizar anexo enviado pelo cliente &rarr;</a></p>` : ''}
              <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
                Acesse o AltGruas Control no menu <strong>Solicitações</strong> para visualizar todos os detalhes e responder à construtora. Destino oficial: Plantão de Atendimento AltGruas (suporte@altgruas.com.br / (47) 99675-5038).
              </p>
            </div>
          </div>
        `

        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'AltGruas Control <notificacoes@altgruas.com.br>',
            to: destinatarios,
            subject: assunto,
            html,
          }),
        })

        if (res.ok) {
          emailEnviado = true
        } else {
          const errBody = await res.text()
          console.warn('Falha no envio de e-mail via Resend:', errBody)
        }
      } catch (sendErr) {
        console.warn('Exceção ao enviar e-mail:', sendErr)
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        solicitacaoId: payload.solicitacaoId,
        notificados: destinatarios,
        emailEnviado,
        alertaInterno: true,
        message: 'Notificação processada com sucesso. Alerta interno e destinatários informados.',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err: any) {
    console.error('Erro na função notificar-solicitacao-servico:', err)
    return new Response(JSON.stringify({ success: false, error: err?.message || 'Erro interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
