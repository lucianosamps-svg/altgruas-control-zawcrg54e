import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

interface RequestBody {
  action?: 'create' | 'resend'
  email: string
  password?: string
  nome?: string
  papel?:
    | 'tecnico_manutencao'
    | 'tecnico_diagnostico'
    | 'tecnico'
    | 'gestor'
    | 'admin'
    | 'construtora'
    | 'operador'
    | 'sinaleiro'
    | 'sst'
  construtora_id?: string | null
  emailRedirectTo?: string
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

    // Cliente com contexto do usuário autenticado para checar permissão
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
    const podeCriar = callerPapel === 'admin' || callerPapel === 'gestor'
    if (!podeCriar) {
      return new Response(
        JSON.stringify({
          error: 'Permissão negada: apenas Administradores e Gestores podem cadastrar usuários.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 2. Processar payload
    const body: RequestBody = await req.json()
    const action = body.action || 'create'
    const emailLimpo = (body.email || '').trim().toLowerCase()

    if (!emailLimpo || !emailLimpo.includes('@')) {
      return new Response(JSON.stringify({ error: 'Informe um endereço de e-mail válido.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Prioriza o redirect enviado pelo cliente, depois a origem HTTP da requisição,
    // e por fim o domínio de produção oficial (com fallback para preview)
    const requestOrigin = req.headers.get('origin')
    const redirectTo =
      body.emailRedirectTo ||
      (requestOrigin && requestOrigin.startsWith('http') ? requestOrigin : null) ||
      'https://app.altgruas.com.br/'

    // ==========================================
    // AÇÃO: RESEND (Reenviar confirmação)
    // ==========================================
    if (action === 'resend') {
      try {
        const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
          type: 'signup',
          email: emailLimpo,
          options: { redirectTo },
        })

        if (linkErr) {
          console.warn('Erro ao gerar link de confirmação:', linkErr)
          return new Response(
            JSON.stringify({
              error:
                linkErr.message ||
                'Não foi possível gerar um novo link de confirmação para este e-mail.',
            }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
          )
        }

        return new Response(
          JSON.stringify({
            success: true,
            action_link: linkData?.properties?.action_link || null,
            email_otp: linkData?.properties?.email_otp || null,
            message: 'Novo link de confirmação gerado com sucesso.',
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      } catch (err: any) {
        console.error('Erro na ação resend:', err)
        return new Response(
          JSON.stringify({ error: err?.message || 'Falha ao reenviar confirmação.' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
    }

    // ==========================================
    // AÇÃO: CREATE (Cadastrar novo usuário)
    // ==========================================
    const nome = (body.nome || '').trim() || emailLimpo.split('@')[0]
    let papel = body.papel || 'tecnico_manutencao'
    if (papel === 'tecnico') {
      papel = 'tecnico_manutencao'
    }
    const construtoraId = body.construtora_id || null
    const senha = body.password

    // Apenas admin pode criar outros admins
    if (papel === 'admin' && callerPapel !== 'admin') {
      return new Response(
        JSON.stringify({
          error: 'Apenas Administradores Gerais podem cadastrar outros administradores.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    if (papel === 'construtora' && !construtoraId) {
      return new Response(
        JSON.stringify({
          error: 'Para o papel Construtora, você deve selecionar qual construtora ela representa.',
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    if (!senha || senha.length < 6) {
      return new Response(
        JSON.stringify({ error: 'A senha provisória deve ter no mínimo 6 caracteres.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const metadata: Record<string, any> = {
      nome,
      papel,
    }
    if (construtoraId) {
      metadata.construtora_id = construtoraId
    }

    // Estratégia de criação:
    // 1. Usar auth.admin.createUser com email_confirm: false para respeitar a decisão
    //    do usuário de manter confirmação ativa.
    // 2. Em seguida, gerar o link de confirmação oficial via admin.generateLink.
    // 3. O createUser administrativo NÃO dispara o e-mail anônimo que estoura o rate limit de signup client-side.
    const { data: createdData, error: createErr } = await adminClient.auth.admin.createUser({
      email: emailLimpo,
      password: senha,
      email_confirm: false, // Mantém confirmação obrigatória
      user_metadata: metadata,
    })

    let userId: string | null = null
    let emailRateLimited = false

    if (createErr) {
      // Se o usuário já existe no auth.users
      const msg = (createErr.message || '').toLowerCase()
      if (
        msg.includes('already registered') ||
        msg.includes('user already exists') ||
        msg.includes('unique constraint')
      ) {
        return new Response(
          JSON.stringify({
            error: `O e-mail "${emailLimpo}" já está cadastrado no sistema. Se necessário, reenvie a confirmação ou altere o papel na lista.`,
          }),
          { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }

      if (msg.includes('rate limit')) {
        emailRateLimited = true
      } else {
        console.error('Erro no createUser:', createErr)
        return new Response(
          JSON.stringify({
            error:
              createErr.message || 'Não foi possível criar a conta do usuário no Supabase Auth.',
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
    } else if (createdData?.user) {
      userId = createdData.user.id
    }

    // Gerar link de confirmação (Signup / Invite) para entrega
    let confirmationLink: string | null = null
    let linkErrorMsg: string | null = null

    try {
      const { data: linkData, error: linkErr } = await adminClient.auth.admin.generateLink({
        type: 'signup',
        email: emailLimpo,
        password: senha,
        options: { redirectTo },
      })

      if (linkErr) {
        linkErrorMsg = linkErr.message
      } else if (linkData?.properties?.action_link) {
        confirmationLink = linkData.properties.action_link
        if (!userId && linkData.user?.id) {
          userId = linkData.user.id
        }
      }
    } catch (err: any) {
      linkErrorMsg = err?.message || 'Falha ao gerar link'
    }

    // Garantir que a tabela public.profiles esteja preenchida com o papel e construtora_id corretos
    if (userId) {
      const profileData = {
        id: userId,
        email: emailLimpo,
        nome,
        papel,
        construtora_id: papel === 'construtora' ? construtoraId : null,
      }

      const { error: upsertErr } = await adminClient
        .from('profiles')
        .upsert(profileData, { onConflict: 'id' })

      if (upsertErr) {
        console.error('Erro upsert profile via service role:', upsertErr)
        // Tentativa de update caso o registro já exista mas o upsert falhe
        const { error: updateErr } = await adminClient
          .from('profiles')
          .update({
            email: emailLimpo,
            nome,
            papel,
            construtora_id: papel === 'construtora' ? construtoraId : null,
          })
          .eq('id', userId)

        if (updateErr) {
          console.error('Erro update profile fallback via service role:', updateErr)
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        user_id: userId,
        email: emailLimpo,
        nome,
        papel,
        construtora_id: construtoraId,
        confirmation_link: confirmationLink,
        email_rate_limited: emailRateLimited,
        warning: linkErrorMsg
          ? `Conta criada com sucesso. Aviso sobre o link de ativação: ${linkErrorMsg}`
          : undefined,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (error: any) {
    console.error('Erro não tratado na edge function:', error)
    return new Response(
      JSON.stringify({
        error: error?.message || 'Erro interno ao processar a criação de usuário.',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
