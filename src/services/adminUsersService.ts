import { supabase } from '@/lib/supabase/client'
import { PapelUsuario } from '@/types/prontuario'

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
        construtora_id: params.papel === 'construtora' ? params.construtoraId : null,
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

    // Se a Edge Function retornou erro explícito (ex.: permissão, usuário já existente)
    if (data?.error && !error) {
      return {
        sucesso: false,
        erro: traduzirErroSupabase(data.error),
      }
    }

    if (error) {
      console.warn('Edge Function admin-create-user falhou ou indisponível:', error.message)
      // Se for rate limit capturado no body da edge function
      const errMsg = error.message || ''
      if (errMsg.includes('rate limit') || errMsg.includes('429')) {
        return {
          sucesso: false,
          emailRateLimited: true,
          erro: traduzirErroSupabase(errMsg),
        }
      }
    }
  } catch (fnErr: any) {
    console.warn('Falha ao invocar Edge Function admin-create-user, tentando fallback:', fnErr)
  }

  // 2. Fallback resiliente: fluxo client-side do Supabase Auth
  try {
    const metadata: Record<string, any> = {
      nome: nomeLimpo,
      papel: params.papel,
    }
    if (params.papel === 'construtora' && params.construtoraId) {
      metadata.construtora_id = params.construtoraId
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

    // Upsert explícito em public.profiles para garantir
    if (signUpData?.user) {
      const profilePayload = {
        id: signUpData.user.id,
        email: emailLimpo,
        nome: nomeLimpo,
        papel: params.papel,
        construtora_id: params.papel === 'construtora' ? params.construtoraId || null : null,
      }
      const { error: upsertErr } = await supabase.from('profiles').upsert(profilePayload)
      if (upsertErr) {
        console.warn('Aviso upsert profile no fallback:', upsertErr)
      }
    }

    return {
      sucesso: true,
      userId: signUpData?.user?.id,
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
