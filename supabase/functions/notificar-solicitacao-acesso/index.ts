import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

interface NotificacaoAcessoPayload {
  solicitacaoId?: string
  nome?: string
  email?: string
  telefone?: string
  empresa?: string
  obra?: string
  papelPretendido?: string
  observacao?: string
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

    const payload: NotificacaoAcessoPayload = await req.json().catch(() => ({}))

    const papelLegivel: Record<string, string> = {
      operador: 'Operador de Equipamento',
      sinaleiro: 'Sinaleiro',
      sst: 'Profissional de SST',
      gestor: 'Parceiro Comercial (Região)',
      representante_legal: 'Representante Legal (Construtora)',
      engenheiro: 'Engenheiro',
      tecnico_seguranca: 'Técnico de Segurança do Trabalho',
      mestre_obra: 'Mestre de Obras',
      tecnico_manutencao: 'Técnico de Manutenção',
      tecnico_diagnostico: 'Técnico de Diagnóstico',
    }

    const papelFormatado =
      papelLegivel[payload.papelPretendido || ''] || payload.papelPretendido || 'Não especificado'
    const solicitanteNome = payload.nome || 'Solicitante'
    const empresaNome = payload.empresa || 'Empresa não informada'

    console.log(
      `[Notificação Solicitação de Acesso] Novo pedido recebido: #${payload.solicitacaoId || 'novo'} - ${solicitanteNome} (${empresaNome}) | Papel pretendido: ${papelFormatado}`,
    )

    // Buscar e-mails da equipe AltGruas (admin e gestor) para quem notificar
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)
    const { data: profiles } = await supabaseAdmin
      .from('profiles')
      .select('email, nome, papel')
      .in('papel', ['admin', 'gestor'])

    const destinatarios = (profiles || [])
      .map((p) => p.email)
      .filter((em): em is string => Boolean(em && em.includes('@')))

    // Contato fixo oficial AltGruas de plantão: suporte@altgruas.com.br
    if (!destinatarios.includes('suporte@altgruas.com.br')) {
      destinatarios.push('suporte@altgruas.com.br')
    }
    if (!destinatarios.includes('carlos@vendogruas.com.br')) {
      destinatarios.push('carlos@vendogruas.com.br')
    }
    if (!destinatarios.includes('luciano@altgruas.com.br')) {
      destinatarios.push('luciano@altgruas.com.br')
    }

    // Se houver RESEND_API_KEY configurada, envia e-mail formal ao Plantão AltGruas (NUNCA ao solicitante)
    const resendKey = Deno.env.get('RESEND_API_KEY')
    let emailEnviado = false

    if (resendKey && destinatarios.length > 0) {
      try {
        const assunto = `[AltGruas Control] 📋 Nova Solicitação de Acesso ao App - ${solicitanteNome} (${empresaNome})`

        const html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
            <div style="background: #0D3B45; padding: 20px; text-align: center; color: #ffffff;">
              <h2 style="margin: 0; font-size: 20px; font-weight: 800;">AltGruas Control</h2>
              <p style="margin: 4px 0 0; font-size: 12px; color: #FF8C42; font-weight: 600; text-transform: uppercase;">
                Fila de Aprovação de Acesso ao App
              </p>
            </div>
            <div style="padding: 24px;">
              <div style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: bold; margin-bottom: 16px; background: #fef3c7; color: #92400e;">
                PENDENTE DE APROVAÇÃO PELA ALTGRUAS
              </div>
              <h3 style="margin: 0 0 12px 0; font-size: 16px; color: #0D3B45;">
                Novo Pedido de Acesso Recebido na Tela de Login
              </h3>
              <p style="font-size: 13px; color: #475569; margin: 0 0 16px 0; line-height: 1.5;">
                Um usuário enviou solicitação de acesso ao app. Conforme a política da AltGruas, nenhuma conta é criada automaticamente. O pedido aguarda sua avaliação na fila de aprovação.
              </p>

              <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 16px;">
                <tr><td style="padding: 6px 0; color: #64748b; width: 140px;">Nome Completo:</td><td style="padding: 6px 0; font-weight: bold;">${solicitanteNome}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748b;">E-mail:</td><td style="padding: 6px 0; font-weight: bold; font-family: monospace;">${payload.email || '—'}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748b;">Telefone / WhatsApp:</td><td style="padding: 6px 0; font-weight: bold;">${payload.telefone || '—'}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748b;">Empresa / Construtora:</td><td style="padding: 6px 0; font-weight: bold;">${empresaNome}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748b;">Obra / Canteiro:</td><td style="padding: 6px 0;">${payload.obra || 'Não informada'}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748b;">Papel Pretendido:</td><td style="padding: 6px 0; font-weight: bold; color: #0D3B45;">${papelFormatado}</td></tr>
                <tr><td style="padding: 6px 0; color: #64748b;">Data/Hora:</td><td style="padding: 6px 0;">${payload.dataHora || new Date().toLocaleString('pt-BR')}</td></tr>
              </table>

              <div style="background: #f8fafc; border-left: 4px solid #FF8C42; padding: 12px 16px; border-radius: 6px; margin-bottom: 20px;">
                <p style="margin: 0 0 4px 0; font-size: 11px; font-weight: bold; text-transform: uppercase; color: #64748b;">
                  Observação do Solicitante:
                </p>
                <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #0f172a; white-space: pre-wrap;">${payload.observacao || 'Sem observações adicionais.'}</p>
              </div>

              <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 14px; margin-bottom: 20px; font-size: 12px; color: #166534;">
                <strong>Ações disponíveis no AltGruas Control:</strong>
                <ul style="margin: 6px 0 0 0; padding-left: 18px; line-height: 1.5;">
                  <li><strong>Aprovar e criar usuário:</strong> pré-preenche o cadastro com senha padrão 123456.</li>
                  <li><strong>Enviar como convite:</strong> gera mensagem via WhatsApp/cópia/PDF pelo canal existente.</li>
                  <li><strong>Recusar:</strong> arquiva o pedido registrando a justificativa obrigatória.</li>
                </ul>
              </div>

              <p style="font-size: 12px; color: #64748b; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
                Acesse o app AltGruas Control no menu <strong>Solicitações &rarr; Acessos Pendentes</strong> para avaliar este pedido. Plantão AltGruas: suporte@altgruas.com.br | (47) 99675-5038.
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
        message: 'Solicitação de acesso registrada e notificada com sucesso.',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err: any) {
    console.error('Erro na função notificar-solicitacao-acesso:', err)
    return new Response(JSON.stringify({ success: false, error: err?.message || 'Erro interno' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
