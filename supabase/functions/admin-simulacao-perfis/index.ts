import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

// Gerencia as CONTAS DE SIMULAÇÃO de perfis (recurso exclusivo do admin):
// - garantir: cria (ou recupera) a conta de simulação de um papel, e-mail
//   derivado do papel (sim.<papel>@altgruas.com.br), senha definida pelo admin.
// - senha: troca a senha da conta de simulação (só admin).
// - listar: devolve as contas de simulação existentes.
// A senha vai e volta em texto só no corpo HTTPS da requisição do admin e é
// armazenada como hash normal do Supabase Auth. Nunca é gravada em texto.

const DOMINIO_SIMULACAO = 'altgruas.com.br'

type Papel =
  | 'tecnico_manutencao'
  | 'tecnico_diagnostico'
  | 'gestor'
  | 'representante_legal'
  | 'engenheiro'
  | 'tecnico_seguranca'
  | 'mestre_obra'
  | 'operador'
  | 'sinaleiro'
  | 'sst'

interface RequestBody {
  action: 'garantir' | 'senha' | 'listar' | 'verificar' | 'validar_admin'
  papel?: Papel
  senha?: string
}

function validarPapel(papel?: string | null): papel is Papel {
  return (
    !!papel &&
    [
      'tecnico_manutencao',
      'tecnico_diagnostico',
      'gestor',
      'representante_legal',
      'engenheiro',
      'tecnico_seguranca',
      'mestre_obra',
      'operador',
      'sinaleiro',
      'sst',
    ].includes(papel)
  )
}

function emailSimulacao(papel: string): string {
  return `sim.${papel}@${DOMINIO_SIMULACAO}`
}

function nomeSimulacao(papel: string): string {
  return `Simulação: ${papel}`
}

Deno.serve(async (req: Request) => {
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Token ausente.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    })

    const {
      data: { user: callerUser },
      error: userErr,
    } = await callerClient.auth.getUser()

    if (userErr || !callerUser) {
      return new Response(JSON.stringify({ error: 'Sessão inválida ou expirada.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // EXCLUSIVO DO ADMIN: qualquer chamada exige papel admin na public.profiles.
    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('papel')
      .eq('id', callerUser.id)
      .maybeSingle()

    if (!callerProfile || callerProfile.papel !== 'admin') {
      return new Response(JSON.stringify({ error: 'Acesso restrito ao administrador.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const body: RequestBody = await req.json()

    // ---------------- listar ----------------
    if (body.action === 'listar') {
      const { data, error } = await adminClient
        .from('profiles')
        .select('id, email, nome, papel_simulado, conta_simulacao, papel')
        .eq('conta_simulacao', true)

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      return new Response(JSON.stringify({ success: true, contas: data }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ---------------- garantir ----------------
    if (body.action === 'garantir') {
      const papel = body.papel
      if (!validarPapel(papel)) {
        return new Response(JSON.stringify({ error: 'Papel inválido para simulação.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      const senha = (body.senha || '').trim()
      if (senha.length < 8) {
        return new Response(
          JSON.stringify({ error: 'A senha de simulação deve ter no mínimo 8 caracteres.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }

      const email = emailSimulacao(papel)
      const metadata = {
        nome: nomeSimulacao(papel),
        papel,
        conta_simulacao: true,
      }

      // Tenta criar; se já existir, reusa e troca a senha.
      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email,
        password: senha,
        email_confirm: true, // conta criada pelo admin, já liberada para login
        user_metadata: metadata,
      })

      let userId = created?.user?.id ?? null

      if (createErr) {
        const msg = (createErr.message || '').toLowerCase()
        const jaExiste =
          msg.includes('already registered') ||
          msg.includes('already exists') ||
          msg.includes('unique constraint')
        if (!jaExiste) {
          return new Response(
            JSON.stringify({ error: createErr.message || 'Falha ao criar conta de simulação.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
          )
        }
        // localizar conta existente
        const { data: prof } = await adminClient
          .from('profiles')
          .select('id')
          .eq('email', email)
          .maybeSingle()

        if (prof?.id) {
          userId = prof.id
        } else {
          const { data: listData } = await adminClient.auth.admin.listUsers({ perPage: 500 })
          const found = listData?.users?.find((u) => (u.email || '').toLowerCase() === email)
          if (found) userId = found.id
        }
        if (!userId) {
          return new Response(
            JSON.stringify({ error: `O e-mail ${email} já existe e não pôde ser vinculado.` }),
            { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
          )
        }
      }

      // Força a senha escolhida (em criação nova ou reuso de conta existente)
      if (userId) {
        const { error: pwdErr } = await adminClient.auth.admin.updateUserById(userId, {
          password: senha,
          user_metadata: metadata,
        })
        if (pwdErr) {
          return new Response(
            JSON.stringify({ error: pwdErr.message || 'Falha ao definir senha de simulação.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
          )
        }
        // Confirma o e-mail para o login funcionar direto
        await adminClient.auth.admin.updateUserById(userId, {
          email_confirm: true,
        } as any)
      }

      // Garante o profile com o papel-alvo e a marca de conta de simulação
      const profileData = {
        id: userId as string,
        email,
        nome: nomeSimulacao(papel),
        papel,
        conta_simulacao: true,
        papel_simulado: papel,
        vinculo_tipo: 'altgruas',
        construtora_id: null,
        cliente_id: null,
        criado_por_id: callerUser.id,
      }

      const { error: upsertErr } = await adminClient
        .from('profiles')
        .upsert(profileData, { onConflict: 'id' })

      if (upsertErr) {
        return new Response(
          JSON.stringify({
            error: upsertErr.message || 'Falha ao registrar profile de simulação.',
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }

      return new Response(
        JSON.stringify({
          success: true,
          user_id: userId,
          email,
          papel,
          message: `Conta de simulação do papel ${papel} pronta. Use-a apenas para avaliar o que este perfil vê.`,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    // ---------------- senha (troca) ----------------
    if (body.action === 'senha') {
      const papel = body.papel
      if (!validarPapel(papel)) {
        return new Response(JSON.stringify({ error: 'Papel inválido para simulação.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      const senha = (body.senha || '').trim()
      if (senha.length < 8) {
        return new Response(
          JSON.stringify({ error: 'A senha de simulação deve ter no mínimo 8 caracteres.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
      const email = emailSimulacao(papel)
      const { data: prof } = await adminClient
        .from('profiles')
        .select('id')
        .eq('email', email)
        .eq('conta_simulacao', true)
        .maybeSingle()

      if (!prof?.id) {
        return new Response(
          JSON.stringify({ error: 'Conta de simulação não encontrada para este papel.' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
      const { error: pwdErr } = await adminClient.auth.admin.updateUserById(prof.id, {
        password: senha,
      })
      if (pwdErr) {
        return new Response(
          JSON.stringify({ error: pwdErr.message || 'Falha ao trocar a senha de simulação.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
      return new Response(
        JSON.stringify({ success: true, message: 'Senha de simulação alterada.' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        },
      )
    }

    // ---------------- validar_admin (confere a senha do admin ANTES do signOut) ----------------
    if (body.action === 'validar_admin') {
      const emailAdmin = (callerUser.email || '').toLowerCase()
      const senhaAdmin = (body.senha || '').trim()
      if (!emailAdmin || !senhaAdmin) {
        return new Response(JSON.stringify({ valido: false, error: 'Informe a senha do admin.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      // Confere a credencial contra o Auth usando a service role: com a chave de
      // serviço a resposta NÃO renova a sessão atual (não há risco de logout).
      const { error: signErr } = await adminClient.auth.signInWithPassword({
        email: emailAdmin,
        password: senhaAdmin,
      })
      if (signErr) {
        return new Response(
          JSON.stringify({
            valido: false,
            error:
              'Senha do administrador incorreta. Nada foi alterado — você continua logado como admin.',
          }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
      return new Response(JSON.stringify({ valido: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // ---------------- verificar (se tem conta + senha confere) ----------------
    if (body.action === 'verificar') {
      const papel = body.papel
      if (!validarPapel(papel)) {
        return new Response(JSON.stringify({ error: 'Papel inválido.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }
      const email = emailSimulacao(papel)
      const { data: prof } = await adminClient
        .from('profiles')
        .select('id, email, papel_simulado')
        .eq('email', email)
        .eq('conta_simulacao', true)
        .maybeSingle()

      return new Response(JSON.stringify({ success: true, existe: !!prof?.id, email }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: 'Ação desconhecida.' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: any) {
    console.error('Erro na edge function admin-simulacao-perfis:', error)
    return new Response(
      JSON.stringify({ error: error?.message || 'Erro interno ao gerenciar simulação.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
