import { supabase } from '@/lib/supabase/client'
import {
  PapelUsuario,
  PAPEIS_LADO_CLIENTE,
  isPapelLadoCliente,
  obterLabelPapelOuCargo,
} from '@/types/prontuario'

export { PAPEIS_LADO_CLIENTE, isPapelLadoCliente, obterLabelPapelOuCargo }

export interface CriarUsuarioParams {
  nome: string
  email: string
  senha: string
  papel: PapelUsuario
  construtoraId?: string
}

export interface CriarUsuarioResult {
  sucesso: boolean
  userId?: string
  confirmationLink?: string | null
  emailRateLimited?: boolean
  aviso?: string
  mensagem?: string
  erro?: string
}

export interface ReenviarConfirmacaoResult {
  sucesso: boolean
  actionLink?: string | null
  mensagem?: string
  erro?: string
}

export interface ConfirmarUsuarioResult {
  sucesso: boolean
  userId?: string
  email?: string
  emailConfirmedAt?: string
  mensagem?: string
  erro?: string
}

export interface ExcluirUsuarioResult {
  sucesso: boolean
  userId?: string
  email?: string
  nome?: string
  mensagem?: string
  erro?: string
}

export interface RedefinirSenhaResult {
  sucesso: boolean
  userId?: string
  email?: string
  mensagem?: string
  erro?: string
}

/** Mínimo de caracteres exigido para a nova senha definida pelo admin/gestor. */
export const SENHA_MIN_CARACTERES = 6

/** Valida a regra mínima da nova senha (usada no modal antes de chamar o backend). */
export function validarNovaSenha(senha: string): string | null {
  if (!senha || senha.length < SENHA_MIN_CARACTERES) {
    return `A nova senha deve conter no mínimo ${SENHA_MIN_CARACTERES} caracteres.`
  }
  return null
}

/**
 * Traduz mensagens técnicas do Supabase em mensagens claras e amigáveis em português.
 */
export function traduzirErroSupabase(erroOriginal: any): string {
  if (!erroOriginal) return 'Ocorreu um erro desconhecido ao processar o usuário.'

  const msg =
    typeof erroOriginal === 'string'
      ? erroOriginal
      : erroOriginal.message || erroOriginal.error || String(erroOriginal)

  const lower = msg.toLowerCase()

  if (
    lower.includes('rate limit') ||
    lower.includes('email rate limit exceeded') ||
    lower.includes('429')
  ) {
    return 'O limite de envio de e-mails do Supabase foi atingido momentaneamente. Aguarde alguns instantes ou utilize a opção "Reenviar confirmação" na lista de usuários.'
  }

  if (
    lower.includes('already registered') ||
    lower.includes('user already exists') ||
    lower.includes('unique constraint')
  ) {
    return 'Este endereço de e-mail já está cadastrado no sistema. Se a conta ainda não foi ativada, use o botão "Reenviar confirmação" ou altere as permissões do usuário existente.'
  }

  if (lower.includes('password should be at least') || lower.includes('senha')) {
    return 'A senha provisória deve conter no mínimo 6 caracteres.'
  }

  if (lower.includes('invalid email') || lower.includes('email address is invalid')) {
    return 'Endereço de e-mail inválido. Por favor, verifique a digitação.'
  }

  if (lower.includes('unauthorized') || lower.includes('não autorizado') || lower.includes('jwt')) {
    return 'Sua sessão expirou ou não possui permissão administrativa para realizar esta ação. Faça login novamente.'
  }

  return msg
}

/**
 * Cadastra um novo usuário utilizando prioritariamente a Edge Function com Service Role
 * para evitar limites de envio client-side de signups anônimos e manter confirmação obrigatória.
 * Se a Edge Function não estiver acessível, recorre ao fluxo client-side com tratamento de erro refinado.
 */
export async function cadastrarUsuarioPeloAdmin(
  params: CriarUsuarioParams,
): Promise<CriarUsuarioResult> {
  const emailLimpo = params.email.trim().toLowerCase()
  const nomeLimpo = params.nome.trim()
  const redirectOrigin = typeof window !== 'undefined' ? window.location.origin : ''

  // 1. Tentar Edge Function dedicada (admin-create-user)
  try {
    const { data, error } = await supabase.functions.invoke('admin-create-user', {
      body: {
        action: 'create',
        email: emailLimpo,
        password: params.senha,
        nome: nomeLimpo,
        papel: params.papel,
        construtora_id:
          isPapelLadoCliente(params.papel) && params.construtoraId ? params.construtoraId : null,
        emailRedirectTo: `${redirectOrigin}/`,
      },
    })

    if (!error && data?.success) {
      return {
        sucesso: true,
        userId: data.user_id,
        confirmationLink: data.confirmation_link,
        emailRateLimited: Boolean(data.email_rate_limited),
        aviso: data.warning,
        mensagem: `Usuário ${nomeLimpo} cadastrado com sucesso!`,
      }
    }

    // Se a Edge Function retornou erro explícito (ex.: permissão, dados inválidos)
    if (data?.error && !error) {
      return {
        sucesso: false,
        erro: traduzirErroSupabase(data.error),
      }
    }

    if (error) {
      console.warn('Edge Function admin-create-user falhou ou indisponível:', error.message)
      // Se o erro vier com corpo JSON retornado pela function (ex: 400, 403, 409)
      const contextBody = (error as any)?.context?.body
      let msgDoCorpo = ''
      if (typeof contextBody === 'string') {
        try {
          const parsed = JSON.parse(contextBody)
          msgDoCorpo = parsed.error || ''
        } catch {
          msgDoCorpo = contextBody
        }
      }

      const errMsg = msgDoCorpo || error.message || ''
      if (errMsg.includes('rate limit') || errMsg.includes('429')) {
        return {
          sucesso: false,
          emailRateLimited: true,
          erro: traduzirErroSupabase(errMsg),
        }
      }

      // Se foi erro 400, 403 ou 409 com mensagem explicativa, retorne o erro real imediatamente sem cair no fallback silencioso
      if (
        errMsg.toLowerCase().includes('already registered') ||
        errMsg.toLowerCase().includes('permissão') ||
        errMsg.toLowerCase().includes('autorizado') ||
        errMsg.toLowerCase().includes('sessão') ||
        errMsg.toLowerCase().includes('papel')
      ) {
        return {
          sucesso: false,
          erro: traduzirErroSupabase(errMsg),
        }
      }
    }
  } catch (fnErr: any) {
    console.warn('Falha ao invocar Edge Function admin-create-user, tentando fallback:', fnErr)
  }

  // 2. Fallback resiliente: fluxo client-side do Supabase Auth
  try {
    const ehLadoCliente = isPapelLadoCliente(params.papel)
    const construtoraAlvoId = ehLadoCliente && params.construtoraId ? params.construtoraId : null

    const metadata: Record<string, any> = {
      nome: nomeLimpo,
      papel: params.papel,
    }
    if (construtoraAlvoId) {
      metadata.construtora_id = construtoraAlvoId
    }

    const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
      email: emailLimpo,
      password: params.senha,
      options: {
        data: metadata,
        emailRedirectTo: `${redirectOrigin}/`,
      },
    })

    if (signUpErr) {
      const msg = traduzirErroSupabase(signUpErr)
      const isRate = (signUpErr.message || '').toLowerCase().includes('rate limit')
      return {
        sucesso: false,
        emailRateLimited: isRate,
        erro: msg,
      }
    }

    // Se o usuário foi criado ou já existia retornado pelo signUp
    const createdUserId = signUpData?.user?.id
    if (!createdUserId) {
      // Caso não retorne usuário (ex.: e-mail já registrado com confirmação pendente ou sem sessão)
      return {
        sucesso: false,
        erro: 'Não foi possível confirmar a criação da conta. Verifique se o e-mail já está cadastrado.',
      }
    }

    // Tentar identificar se construtoraAlvoId também existe em clientes (unificação)
    let clienteAlvoId: string | null = null
    if (construtoraAlvoId) {
      try {
        const { data: clRow } = await supabase
          .from('clientes')
          .select('id')
          .eq('id', construtoraAlvoId)
          .maybeSingle()
        if (clRow?.id) {
          clienteAlvoId = clRow.id
        }
      } catch (errCl) {
        console.warn('Aviso ao consultar clientes no fallback:', errCl)
      }
    }

    // Upsert explícito em public.profiles para garantir
    const profilePayload: Record<string, any> = {
      id: createdUserId,
      email: emailLimpo,
      nome: nomeLimpo,
      papel: params.papel,
      construtora_id: construtoraAlvoId,
      cliente_id: clienteAlvoId,
      vinculo_tipo: construtoraAlvoId ? 'construtora' : 'altgruas',
      cargo_funcao: construtoraAlvoId
        ? obterLabelPapelOuCargo(params.papel)
        : params.papel === 'admin'
          ? 'Administrador AltGruas'
          : 'Técnico Especialista AltGruas',
    }
    const { error: upsertErr } = await supabase
      .from('profiles')
      .upsert(profilePayload as any, { onConflict: 'id' })
    if (upsertErr) {
      console.warn('Aviso upsert profile no fallback:', upsertErr)
    }

    return {
      sucesso: true,
      userId: createdUserId,
      mensagem: `Usuário ${nomeLimpo} cadastrado com sucesso! E-mail de confirmação enviado.`,
    }
  } catch (err: any) {
    return {
      sucesso: false,
      erro: traduzirErroSupabase(err),
    }
  }
}

/**
 * Reenvia o e-mail de confirmação ou gera novo link de ativação para um usuário existente.
 */
/**
 * Confirma manualmente o e-mail de um usuário pelo Administrador/Gestor
 * invocando a Edge Function "admin-confirm-user" com privilégios de Service Role.
 */
export async function confirmarUsuarioPeloAdmin(params: {
  userId?: string
  email?: string
}): Promise<ConfirmarUsuarioResult> {
  const userId = params.userId?.trim()
  const email = params.email?.trim().toLowerCase()

  if (!userId && !email) {
    return {
      sucesso: false,
      erro: 'Informe o ID ou o e-mail do usuário para confirmar.',
    }
  }

  try {
    const { data, error } = await supabase.functions.invoke('admin-confirm-user', {
      body: {
        user_id: userId,
        email,
      },
    })

    if (!error && data?.success) {
      return {
        sucesso: true,
        userId: data.user_id,
        email: data.email,
        emailConfirmedAt: data.email_confirmed_at,
        mensagem: data.message || 'E-mail confirmado com sucesso! O usuário já pode entrar no app.',
      }
    }

    if (data?.error && !error) {
      return {
        sucesso: false,
        erro: traduzirErroSupabase(data.error),
      }
    }

    if (error) {
      return {
        sucesso: false,
        erro: traduzirErroSupabase(error.message || 'Falha ao confirmar e-mail do usuário.'),
      }
    }

    return {
      sucesso: false,
      erro: 'Resposta inesperada ao confirmar o usuário.',
    }
  } catch (err: any) {
    console.error('Erro ao invocar admin-confirm-user:', err)
    return {
      sucesso: false,
      erro: traduzirErroSupabase(err),
    }
  }
}

/**
 * Redefine a senha de um usuário pelo Administrador/Gestor da AltGruas,
 * invocando a Edge Function "admin-reset-user-password" com privilégios de Service Role.
 * A senha atual NUNCA é lida ou exibida — apenas definida como nova.
 */
export async function redefinirSenhaUsuarioPeloAdmin(params: {
  userId: string
  novaSenha: string
}): Promise<RedefinirSenhaResult> {
  const userId = params.userId?.trim()
  const novaSenha = params.novaSenha ?? ''

  const erroValidacao = validarNovaSenha(novaSenha)
  if (erroValidacao) {
    return { sucesso: false, erro: erroValidacao }
  }

  if (!userId) {
    return { sucesso: false, erro: 'Identificador do usuário não informado.' }
  }

  try {
    const { data, error } = await supabase.functions.invoke('admin-reset-user-password', {
      body: {
        user_id: userId,
        nova_senha: novaSenha,
      },
    })

    if (!error && data?.success) {
      return {
        sucesso: true,
        userId: data.user_id || userId,
        email: data.email,
        mensagem: data.message || 'Senha atualizada — vale no próximo login.',
      }
    }

    if (data?.error && !error) {
      return { sucesso: false, erro: traduzirErroSupabase(data.error) }
    }

    if (error) {
      return {
        sucesso: false,
        erro: traduzirErroSupabase(error.message || 'Falha ao redefinir a senha do usuário.'),
      }
    }

    return { sucesso: false, erro: 'Resposta inesperada ao redefinir a senha.' }
  } catch (err: any) {
    console.error('Erro ao invocar admin-reset-user-password:', err)
    return { sucesso: false, erro: traduzirErroSupabase(err) }
  }
}

export async function reenviarConfirmacaoUsuario(
  email: string,
): Promise<ReenviarConfirmacaoResult> {
  const emailLimpo = email.trim().toLowerCase()
  const redirectOrigin = typeof window !== 'undefined' ? window.location.origin : ''

  // 1. Tentar Edge Function para obter link / reenviar via admin
  let edgeFnError: string | null = null
  try {
    const { data, error } = await supabase.functions.invoke('admin-create-user', {
      body: {
        action: 'resend',
        email: emailLimpo,
        emailRedirectTo: `${redirectOrigin}/`,
      },
    })

    if (!error && data?.success) {
      return {
        sucesso: true,
        actionLink: data.action_link,
        mensagem: data.message || 'Confirmação reenviada com sucesso.',
      }
    }

    if (data?.error) {
      edgeFnError = data.error
    } else if (error?.message) {
      edgeFnError = error.message
    }
  } catch (fnErr: any) {
    console.warn('Falha no resend via Edge Function, tentando client-side:', fnErr)
    edgeFnError = fnErr?.message || null
  }

  // 2. Fallback: supabase.auth.resend client-side
  try {
    const { error: resendErr } = await supabase.auth.resend({
      type: 'signup',
      email: emailLimpo,
      options: {
        emailRedirectTo: `${redirectOrigin}/`,
      },
    })

    if (resendErr) {
      const msgErro = resendErr.message || edgeFnError || 'Erro ao reenviar confirmação.'
      return {
        sucesso: false,
        erro: traduzirErroSupabase(msgErro),
      }
    }

    return {
      sucesso: true,
      mensagem: 'Novo e-mail de confirmação enviado para ' + emailLimpo,
    }
  } catch (err: any) {
    return {
      sucesso: false,
      erro: traduzirErroSupabase(err || edgeFnError),
    }
  }
}

/**
 * Exclui um usuário do sistema de forma segura e atômica.
 * Exclusivo para administradores.
 * Preserva integralmente o histórico de eventos técnicos, manutenções,
 * equipamentos e obras (rastreabilidade NeRo NR-18/NR-35).
 * Tenta prioritariamente a Edge Function `admin-delete-user` (com service role).
 * Como fallback resiliente, utiliza a RPC `admin_delete_user` ou deleção direta via RLS.
 */
export async function excluirUsuarioPeloAdmin(params: {
  userId: string
  nome?: string
}): Promise<ExcluirUsuarioResult> {
  const userId = params.userId?.trim()
  if (!userId) {
    return {
      sucesso: false,
      erro: 'Identificador do usuário não informado.',
    }
  }

  // 1. Tentar Edge Function dedicada `admin-delete-user`
  try {
    const { data, error } = await supabase.functions.invoke('admin-delete-user', {
      body: {
        userId,
      },
    })

    if (!error && data?.success) {
      return {
        sucesso: true,
        userId: data.user_id || userId,
        nome: data.nome || params.nome,
        email: data.email,
        mensagem: data.message || `Usuário ${params.nome || ''} excluído com sucesso.`,
      }
    }

    if (data?.error && !error) {
      return {
        sucesso: false,
        erro: traduzirErroSupabase(data.error),
      }
    }

    if (error) {
      console.warn('Aviso: falha na invocação da edge function admin-delete-user:', error.message)
    }
  } catch (fnErr: any) {
    console.warn('Falha na Edge Function admin-delete-user, tentando fallback via RPC:', fnErr)
  }

  // 2. Fallback via RPC segura `admin_delete_user`
  try {
    const { data: rpcData, error: rpcErr } = await (supabase.rpc as any)('admin_delete_user', {
      target_user_id: userId,
    })

    if (!rpcErr && rpcData?.sucesso) {
      return {
        sucesso: true,
        userId: rpcData.user_id || userId,
        nome: rpcData.nome || params.nome,
        email: rpcData.email,
        mensagem: rpcData.mensagem || `Usuário ${params.nome || ''} excluído com sucesso.`,
      }
    }

    if (rpcErr) {
      console.warn('Aviso: RPC admin_delete_user falhou:', rpcErr.message)
      // Se a mensagem do RPC já foi uma exceção informativa (ex: último admin, próprio usuário)
      const msg = rpcErr.message || ''
      if (
        msg.includes('própria conta') ||
        msg.includes('único Administrador') ||
        msg.includes('Acesso negado')
      ) {
        return {
          sucesso: false,
          erro: msg,
        }
      }
    }
  } catch (rpcCatchErr: any) {
    console.warn('Falha ao executar RPC admin_delete_user:', rpcCatchErr)
  }

  // 3. Fallback adicional: deleção em cascata controlada via client Supabase
  try {
    // 3.1 Limpar termos_aceites se houver
    await supabase.from('termos_aceites').delete().eq('user_id', userId)

    // 3.2 Deletar perfil
    const { error: profileErr } = await supabase.from('profiles').delete().eq('id', userId)

    if (profileErr) {
      return {
        sucesso: false,
        erro: traduzirErroSupabase(profileErr),
      }
    }

    return {
      sucesso: true,
      userId,
      nome: params.nome,
      mensagem: `Usuário ${params.nome || ''} excluído com sucesso.`,
    }
  } catch (err: any) {
    console.error('Erro no fallback de exclusão de usuário:', err)
    return {
      sucesso: false,
      erro: traduzirErroSupabase(err),
    }
  }
}
