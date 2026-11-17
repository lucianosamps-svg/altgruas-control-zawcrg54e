import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

/**
 * simulacao-perfil
 * ----------------
 * Só o admin REAL entra em persona. A persona é SOMENTE LEITURA
 * (trava por trigger no banco) e entra por magic link de uso único —
 * a senha dela nunca chega ao navegador.
 *
 * Actions:
 *   list      -> personas cadastradas + quais já têm conta de auth
 *   provision -> cria/garante a conta de auth de cada persona
 *   enter     -> devolve token de magic link para a persona escolhida
 *   exit      -> fecha o log da simulação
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

  // ---- 1. quem está chamando ----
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

  // ---- 2. é admin REAL? (persona não pode simular) ----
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

  // ============================ LIST ============================
  if (action === 'list') {
    const { data: personas, error } = await admin
      .from('personas_simulacao')
      .select('id, perfil, rotulo, descricao, profile_id, cliente_id, ativo, ordem')
      .eq('app', app)
      .eq('ativo', true)
      .order('ordem', { ascending: true })

    if (error) return json({ error: error.message }, 500)

    // descobre quais já têm conta de auth
    const comConta: string[] = []
    for (const p of personas ?? []) {
      if (!p.profile_id) continue
      const { data: u } = await admin.auth.admin.getUserById(p.profile_id)
      if (u?.user?.email) comConta.push(p.perfil)
    }

    const { data: abertas } = await admin
      .from('simulacoes_log')
      .select('id, perfil, iniciada_em')
      .eq('admin_id', quemPede.id)
      .is('encerrada_em', null)
      .order('iniciada_em', { ascending: false })
      .limit(1)

    return json({
      personas: personas ?? [],
      comConta,
      simulacaoAberta: abertas?.[0] ?? null,
    })
  }

  // ========================= PROVISION =========================
  // Cria a conta de auth de cada persona. Senha aleatória, descartada:
  // ninguém entra com senha — só por magic link.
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

      // já existe?
      const { data: existe } = await admin
        .from('profiles')
        .select('id, email')
        .eq('id', p.profile_id)
        .maybeSingle()

      if (existe?.email) {
        resultado.push({ perfil: p.perfil, status: 'já existe', email: existe.email })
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

      // aponta a persona para a conta criada e marca o perfil
      await admin.from('personas_simulacao').update({ profile_id: criado.user.id }).eq('id', p.id)

      await admin.from('profiles').upsert(
        {
          id: criado.user.id,
          email,
          nome: `[Simulação] ${p.rotulo}`,
          papel: p.perfil,
          vinculo_tipo: 'altgruas',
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

  // =========================== ENTER ===========================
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

    const token = link?.properties?.hashed_token ?? link?.properties?.email_otp ?? null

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

  // ============================ EXIT ===========================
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
