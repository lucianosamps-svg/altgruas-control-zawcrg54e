import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const SENHA_MIN_CARACTERES = 6

interface RequestBody {
  user_id?: string
  userId?: string
  nova_senha?: string
  novaSenha?: string
  password?: string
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

    // 1. Validar autorização do chamador via JWT (a senha NUNCA trafega sem sessão válida)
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

    // Consultar perfil do chamador para checar se é admin ou gestor (AltGruas)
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
    const podeRedefinir = callerPapel === 'admin' || callerPapel === 'gestor'
    if (!podeRedefinir) {
      return new Response(
        JSON.stringify({
          error:
            'Permissão negada: apenas Administradores e Gestores da AltGruas podem redefinir senhas de usuários.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 2. Extrair e validar parâmetros
    const body: RequestBody = await req.json().catch(() => ({}) as RequestBody)
    const targetUserId = (body.user_id || body.userId || '').trim()
    const novaSenha = String(body.nova_senha || body.novaSenha || body.password || '')

    if (!targetUserId) {
      return new Response(
        JSON.stringify({ error: 'Informe o ID do usuário (user_id) cuja senha será redefinida.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    if (novaSenha.length < SENHA_MIN_CARACTERES) {
      return new Response(
        JSON.stringify({
          error: `A nova senha deve conter no mínimo ${SENHA_MIN_CARACTERES} caracteres.`,
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Não permitir que o gestor/admin redefina a própria senha por aqui
    // (a troca da própria senha tem fluxo próprio no app, autenticado)
    if (targetUserId === callerUser.id) {
      return new Response(
        JSON.stringify({
          error: 'Use a troca de senha do próprio perfil para alterar a sua senha.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Localizar o usuário alvo (e pegar o e-mail para a mensagem de retorno)
    let emailAlvo = ''
    const { data: profileAlvo } = await adminClient
      .from('profiles')
      .select('email')
      .eq('id', targetUserId)
      .maybeSingle()

    if (profileAlvo?.email) {
      emailAlvo = profileAlvo.email
    } else {
      const { data: userAlvo, error: userAlvoErr } =
        await adminClient.auth.admin.getUserById(targetUserId)
      if (userAlvoErr || !userAlvo?.user) {
        return new Response(JSON.stringify({ error: 'Usuário não localizado no sistema.' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      emailAlvo = userAlvo.user.email || ''
    }

    // 3. Redefinir a senha via auth.admin.updateUserById (hash no Supabase Auth)
    const { error: updateErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
      password: novaSenha,
    })

    if (updateErr) {
      console.error('Erro no admin.updateUserById ao redefinir senha:', updateErr)
      return new Response(
        JSON.stringify({
          error: updateErr.message || 'Falha ao redefinir a senha do usuário no Supabase Auth.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    return new Response(
      JSON.stringify({
        success: true,
        user_id: targetUserId,
        email: emailAlvo,
        message: 'Senha atualizada com sucesso! A nova senha vale no próximo login.',
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (error: any) {
    console.error('Erro não tratado na edge function admin-reset-user-password:', error)
    return new Response(
      JSON.stringify({
        error: error?.message || 'Erro interno ao redefinir a senha do usuário.',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
