import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

interface RequestBody {
  user_id?: string
  userId?: string
  email?: string
}

Deno.serve(async (req: Request) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Método não permitido' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      console.error('Configuração ausente: SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não definidos')
      return new Response(
        JSON.stringify({
          error: 'Serviço temporariamente indisponível: chaves de backend não configuradas.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 1. Validar autorização do chamador via JWT
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Acesso não autorizado. Token ausente.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Cliente com contexto do usuário autenticado para checar identidade
    const callerClient = createClient(supabaseUrl, supabaseAnonKey ?? supabaseServiceRoleKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    })

    const {
      data: { user: callerUser },
      error: userErr,
    } = await callerClient.auth.getUser()

    if (userErr || !callerUser) {
      return new Response(
        JSON.stringify({ error: 'Sessão inválida ou expirada. Faça login novamente.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Cliente administrativo com service role (bypassa RLS e acessa auth.admin)
    const adminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // Consultar perfil do chamador para checar se é admin ou gestor
    const { data: callerProfile, error: profileErr } = await adminClient
      .from('profiles')
      .select('papel')
      .eq('id', callerUser.id)
      .maybeSingle()

    if (profileErr || !callerProfile) {
      return new Response(
        JSON.stringify({ error: 'Não foi possível verificar as permissões do seu usuário.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const callerPapel = callerProfile.papel
    const podeConfirmar = callerPapel === 'admin' || callerPapel === 'gestor'
    if (!podeConfirmar) {
      return new Response(
        JSON.stringify({
          error:
            'Permissão negada: apenas Administradores e Gestores podem confirmar e-mails de usuários.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 2. Extrair parâmetros
    const body: RequestBody = await req.json().catch(() => ({}) as RequestBody)
    let targetUserId = (body.user_id || body.userId || '').trim()
    const targetEmail = (body.email || '').trim().toLowerCase()

    if (!targetUserId && !targetEmail) {
      return new Response(
        JSON.stringify({
          error: 'Informe o ID do usuário (user_id) ou o endereço de e-mail (email).',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Se forneceu apenas e-mail, localizar o usuário
    if (!targetUserId && targetEmail) {
      // 1ª tentativa: buscar em profiles
      const { data: profileFound } = await adminClient
        .from('profiles')
        .select('id')
        .eq('email', targetEmail)
        .maybeSingle()

      if (profileFound?.id) {
        targetUserId = profileFound.id
      } else {
        // 2ª tentativa: listar via auth.admin
        const { data: listData, error: listErr } = await adminClient.auth.admin.listUsers({
          perPage: 100,
        })
        if (!listErr && listData?.users) {
          const matched = listData.users.find((u) => (u.email || '').toLowerCase() === targetEmail)
          if (matched) {
            targetUserId = matched.id
          }
        }
      }
    }

    if (!targetUserId) {
      return new Response(
        JSON.stringify({
          error: `Usuário com o e-mail "${targetEmail}" não foi localizado no sistema.`,
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 3. Executar confirmação via auth.admin.updateUserById
    // email_confirm: true atualiza email_confirmed_at para o timestamp atual
    const { data: updatedUserData, error: updateErr } = await adminClient.auth.admin.updateUserById(
      targetUserId,
      {
        email_confirm: true,
      },
    )

    if (updateErr) {
      console.error('Erro no admin.updateUserById ao confirmar:', updateErr)
      return new Response(
        JSON.stringify({
          error: updateErr.message || 'Falha ao confirmar o e-mail do usuário no Supabase Auth.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const confirmedUser = updatedUserData.user
    const emailConfirmado = confirmedUser?.email || targetEmail || 'usuário'

    return new Response(
      JSON.stringify({
        success: true,
        user_id: targetUserId,
        email: emailConfirmado,
        email_confirmed_at: confirmedUser?.email_confirmed_at || new Date().toISOString(),
        message: `E-mail de ${emailConfirmado} confirmado com sucesso! O usuário já pode acessar o sistema.`,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (error: any) {
    console.error('Erro não tratado na edge function admin-confirm-user:', error)
    return new Response(
      JSON.stringify({
        error: error?.message || 'Erro interno ao processar a confirmação manual do usuário.',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
