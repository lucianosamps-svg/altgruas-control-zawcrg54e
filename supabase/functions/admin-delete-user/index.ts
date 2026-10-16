import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

interface RequestBody {
  userId?: string
  user_id?: string
  target_user_id?: string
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

    // Consultar perfil do chamador para checar se é admin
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
    if (callerPapel !== 'admin') {
      return new Response(
        JSON.stringify({
          error: 'Permissão negada: apenas Administradores Gerais podem excluir usuários.',
        }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 2. Extrair parâmetros
    const body: RequestBody = await req.json().catch(() => ({}) as RequestBody)
    const targetUserId = (body.userId || body.user_id || body.target_user_id || '').trim()

    if (!targetUserId) {
      return new Response(
        JSON.stringify({ error: 'ID do usuário a ser excluído não foi informado.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    if (targetUserId === callerUser.id) {
      return new Response(
        JSON.stringify({ error: 'Você não pode excluir a sua própria conta em uso.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // Obter dados do usuário para confirmação
    const { data: targetProfile } = await adminClient
      .from('profiles')
      .select('nome, email, papel')
      .eq('id', targetUserId)
      .maybeSingle()

    // Se o alvo for admin, checar se há outro admin
    if (targetProfile?.papel === 'admin') {
      const { count } = await adminClient
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('papel', 'admin')
        .neq('id', targetUserId)

      if ((count ?? 0) === 0) {
        return new Response(
          JSON.stringify({
            error:
              'Operação não permitida: não é possível excluir o único administrador geral do sistema.',
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
    }

    // 3. Executar limpeza consistente
    // 3.1 Excluir termos_aceites associados
    const { error: termosErr } = await adminClient
      .from('termos_aceites')
      .delete()
      .eq('user_id', targetUserId)

    if (termosErr) {
      console.warn('Aviso ao remover termos_aceites:', termosErr)
    }

    // 3.2 Excluir de profiles
    const { error: profileDeleteErr } = await adminClient
      .from('profiles')
      .delete()
      .eq('id', targetUserId)

    if (profileDeleteErr) {
      console.error('Erro ao deletar profile:', profileDeleteErr)
      return new Response(
        JSON.stringify({
          error: `Erro ao remover perfil do usuário: ${profileDeleteErr.message}`,
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // 3.3 Excluir de auth.users via admin.deleteUser
    const { error: authDeleteErr } = await adminClient.auth.admin.deleteUser(targetUserId)

    if (authDeleteErr) {
      console.warn('Aviso ao deletar usuário em auth.users:', authDeleteErr)
      // Se não encontrou no auth, pode ser que já tenha sido deletado
      const authMsg = (authDeleteErr.message || '').toLowerCase()
      if (!authMsg.includes('not found') && !authMsg.includes('não encontrado')) {
        return new Response(
          JSON.stringify({
            error: `Perfil removido, mas ocorreu um erro no Auth: ${authDeleteErr.message}`,
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
    }

    const nomeUsuario = targetProfile?.nome || 'Usuário'
    const emailUsuario = targetProfile?.email || ''

    return new Response(
      JSON.stringify({
        success: true,
        user_id: targetUserId,
        nome: nomeUsuario,
        email: emailUsuario,
        message: `Usuário "${nomeUsuario}" (${emailUsuario}) excluído com sucesso do sistema.`,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch (err: any) {
    console.error('Erro não tratado na edge function admin-delete-user:', err)
    return new Response(
      JSON.stringify({
        error: err?.message || 'Erro interno ao processar a exclusão do usuário.',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
