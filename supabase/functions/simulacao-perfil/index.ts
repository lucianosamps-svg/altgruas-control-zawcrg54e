import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, x-supabase-client-platform, apikey, content-type',
}

/**
 * simulacao-perfil
 * Só o admin REAL entra em persona. Persona é SOMENTE LEITURA (trigger no banco)
 * e entra por magic link de uso único — a senha nunca chega ao navegador.
 */
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405)

  const url = Deno.env.get('SUPABASE_URL')
  const anon = Deno.env.get('SUPABASE_ANON_KEY')
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !service) return json({ error: 'Backend não configurado' }, 500)

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) return json({ error: 'Token ausente' }, 401)

  const caller = createClient(url, anon ?? service, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  })
  const {
    data: { user: quemPede },
    error: errUser,
  } = await caller.auth.getUser()
  if (errUser || !quemPede) return json({ error: 'Sessão inválida' }, 401)

  const admin = createClient(url, service, { auth: { persistSession: false } })

  const { data: perfilCaller } = await admin
    .from('profiles')
    .select('id, papel, nome, is_persona')
    .eq('id', quemPede.id)
    .maybeSingle()

  if (!perfilCaller || perfilCaller.papel !== 'admin' || perfilCaller.is_persona === true) {
    return json({ error: 'Apenas o administrador pode simular perfis.' }, 403)
  }

  const body = await req.json().catch(() => ({}))
  const action = body?.action as string | undefined
  const app = (body?.app as string) || 'control'

  // Confere a senha do admin ANTES de o navegador sair da sessão.
  // Usa um cliente efêmero (sem persistência): não altera a sessão atual.
  if (action === 'validar_admin') {
    const senha = String(body?.senha ?? '')
    const emailAdmin = (quemPede.email ?? '').toLowerCase()
    if (!emailAdmin || !senha)
      return json({ valido: false, error: 'Informe a senha do administrador.' })
    const efemero = createClient(url, anon ?? service, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
    const { error: errSenha } = await efemero.auth.signInWithPassword({
      email: emailAdmin,
      password: senha,
    })
    if (errSenha) {
      return json({
        valido: false,
        error:
          'Senha do administrador incorreta. Nada foi alterado — você continua logado como admin.',
      })
    }
    return json({ valido: true })
  }

  if (action === 'list') {
    const { data: personas, error } = await admin
      .from('personas_simulacao')
      .select('id, perfil, rotulo, descricao, profile_id, cliente_id, ativo, ordem')
      .eq('app', app)
      .eq('ativo', true)
      .order('ordem', { ascending: true })

    if (error) return json({ error: error.message }, 500)

    const comConta: string[] = []
    for (const p of personas ?? []) {
      if (!p.profile_id) continue
      const { data: u } = await admin.auth.admin.getUserById(p.profile_id)
      if (u?.user?.email?.includes('@simulacao.local')) comConta.push(p.perfil)
    }

    const { data: abertas } = await admin
      .from('simulacoes_log')
      .select('id, perfil, iniciada_em')
      .eq('admin_id', quemPede.id)
      .is('encerrada_em', null)
      .order('iniciada_em', { ascending: false })
      .limit(1)

    return json({ personas: personas ?? [], comConta, simulacaoAberta: abertas?.[0] ?? null })
  }

  if (action === 'provision') {
    const { data: personas, error } = await admin
      .from('personas_simulacao')
      .select('id, perfil, rotulo, profile_id, cliente_id')
      .eq('app', app)
      .eq('ativo', true)

    if (error) return json({ error: error.message }, 500)

    const resultado: { perfil: string; status: string; email?: string; erro?: string }[] = []

    for (const p of personas ?? []) {
      const email = `persona-${p.perfil}@simulacao.local`

      const { data: existente } = await admin
        .from('profiles')
        .select('id, email')
        .eq('email', email)
        .maybeSingle()

      if (existente?.id) {
        await admin.from('personas_simulacao').update({ profile_id: existente.id }).eq('id', p.id)
        resultado.push({ perfil: p.perfil, status: 'já existe', email })
        continue
      }

      const senha = crypto.randomUUID() + crypto.randomUUID()
      const { data: criado, error: errCriar } = await admin.auth.admin.createUser({
        email,
        password: senha,
        email_confirm: true,
        user_metadata: { persona: true, perfil: p.perfil, app },
      })

      if (errCriar || !criado?.user) {
        resultado.push({ perfil: p.perfil, status: 'erro', erro: errCriar?.message })
        continue
      }

      await admin.from('personas_simulacao').update({ profile_id: criado.user.id }).eq('id', p.id)

      await admin.from('profiles').upsert(
        {
          id: criado.user.id,
          email,
          nome: `[Simulação] ${p.rotulo}`,
          papel: p.perfil,
          vinculo_tipo: p.cliente_id ? 'construtora' : 'altgruas',
          is_persona: true,
          persona_app: app,
          persona_perfil: p.perfil,
          cliente_id: p.cliente_id ?? null,
        },
        { onConflict: 'id' },
      )

      resultado.push({ perfil: p.perfil, status: 'criada', email })
    }

    return json({ ok: true, resultado })
  }

  if (action === 'enter') {
    const personaId = body?.personaId as string | undefined
    if (!personaId) return json({ error: 'personaId obrigatório' }, 400)

    const { data: persona } = await admin
      .from('personas_simulacao')
      .select('id, perfil, rotulo, profile_id')
      .eq('id', personaId)
      .maybeSingle()

    if (!persona?.profile_id) return json({ error: 'Persona sem conta provisionada' }, 400)

    const { data: conta, error: errConta } = await admin.auth.admin.getUserById(persona.profile_id)
    if (errConta || !conta?.user?.email) {
      return json({ error: 'Conta da persona não encontrada' }, 404)
    }

    const { data: link, error: errLink } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: conta.user.email,
    })
    if (errLink) return json({ error: errLink.message }, 500)

    const token = link?.properties?.hashed_token ?? null
    if (!token) return json({ error: 'Não foi possível gerar o acesso' }, 500)

    await admin.from('simulacoes_log').insert({
      admin_id: quemPede.id,
      persona_id: persona.id,
      perfil: persona.perfil,
      ip:
        req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
        req.headers.get('cf-connecting-ip') ??
        null,
    })

    return json({
      ok: true,
      perfil: persona.perfil,
      rotulo: persona.rotulo,
      email: conta.user.email,
      token,
    })
  }

  if (action === 'exit') {
    const { data: aberta } = await admin
      .from('simulacoes_log')
      .select('id')
      .eq('admin_id', quemPede.id)
      .is('encerrada_em', null)
      .order('iniciada_em', { ascending: false })
      .limit(1)

    if (aberta?.[0]?.id) {
      await admin
        .from('simulacoes_log')
        .update({ encerrada_em: new Date().toISOString() })
        .eq('id', aberta[0].id)
    }
    return json({ ok: true })
  }

  return json({ error: 'action inválida' }, 400)
})
