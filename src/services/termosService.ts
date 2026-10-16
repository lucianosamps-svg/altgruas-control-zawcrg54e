import { supabase } from '@/lib/supabase/client'
import { VERSAO_TERMOS_ATUAL } from '@/data/termosUsoData'

export interface RegistroAceiteTermos {
  id: string
  userId: string
  versaoTermos: string
  aceitoEm: string
  ipAddress?: string | null
  userAgent?: string | null
}

const STORAGE_KEY_PREFIX = 'altgruas_termos_aceite_'

/**
 * Verifica no Supabase se o usuário logado já aceitou a versão vigente dos termos.
 * Retorna true se aceito, false se ainda precisa aceitar.
 * Em caso de falha de rede/offline, propaga erro para que a interface impeça o acesso.
 */
export async function verificarAceiteTermos(
  userId: string,
  versao = VERSAO_TERMOS_ATUAL,
): Promise<{ aceito: boolean; dataAceite?: string; error?: Error | null }> {
  if (!userId) {
    return { aceito: false }
  }

  // 1. Otimização de sessão: cache local para evitar roundtrips em cada navegação de rota
  try {
    const cached = sessionStorage.getItem(`${STORAGE_KEY_PREFIX}${userId}_${versao}`)
    if (cached) {
      const parsed = JSON.parse(cached)
      if (parsed?.aceito && parsed?.versao === versao) {
        return { aceito: true, dataAceite: parsed.dataAceite, error: null }
      }
    }
  } catch {
    // Falha em ler session storage é não-bloqueante
  }

  // 2. Consulta autoritativa no Supabase
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('termos_aceites')
      .select('id, user_id, versao_termos, aceito_em')
      .eq('user_id', userId)
      .eq('versao_termos', versao)
      .maybeSingle()

    if (error) {
      console.warn('Erro ao verificar aceite de termos no Supabase:', error.message)
      return { aceito: false, error: new Error(error.message) }
    }

    if (data) {
      const dataAceite = data.aceito_em as string
      try {
        sessionStorage.setItem(
          `${STORAGE_KEY_PREFIX}${userId}_${versao}`,
          JSON.stringify({ aceito: true, versao, dataAceite }),
        )
      } catch {
        // ignora
      }
      return { aceito: true, dataAceite, error: null }
    }

    return { aceito: false, error: null }
  } catch (err: any) {
    console.error('Falha de conexão ao verificar aceite de termos:', err)
    return { aceito: false, error: err instanceof Error ? err : new Error(String(err)) }
  }
}

/**
 * Grava o aceite do usuário no Supabase.
 * Requer conexão ativa com a internet para persistência durável no backend.
 */
export async function registrarAceiteTermos(
  userId: string,
  versao = VERSAO_TERMOS_ATUAL,
): Promise<{ sucesso: boolean; dataAceite?: string; error?: string | null }> {
  if (!userId) {
    return { sucesso: false, error: 'Identificador do usuário ausente.' }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      sucesso: false,
      error:
        'Você está sem conexão com a internet. O aceite dos Termos de Uso precisa ser validado e registrado no servidor da AltGruas antes de acessar o aplicativo.',
    }
  }

  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : null

  try {
    const client = supabase as any
    const { data, error } = await client
      .from('termos_aceites')
      .insert({
        user_id: userId,
        versao_termos: versao,
        user_agent: userAgent,
      })
      .select('id, aceito_em, versao_termos')
      .single()

    if (error) {
      // Se for conflito de chave única (já aceitou anteriormente), considerar sucesso
      if (error.code === '23505' || error.message?.includes('unique constraint')) {
        const fallbackData = new Date().toISOString()
        try {
          sessionStorage.setItem(
            `${STORAGE_KEY_PREFIX}${userId}_${versao}`,
            JSON.stringify({ aceito: true, versao, dataAceite: fallbackData }),
          )
        } catch {
          // ignora
        }
        return { sucesso: true, dataAceite: fallbackData, error: null }
      }

      console.error('Erro ao registrar aceite de termos:', error)
      return {
        sucesso: false,
        error:
          'Não foi possível registrar o seu aceite no servidor. Verifique sua conexão e tente novamente.',
      }
    }

    const dataAceiteGravada = data?.aceito_em as string
    try {
      sessionStorage.setItem(
        `${STORAGE_KEY_PREFIX}${userId}_${versao}`,
        JSON.stringify({ aceito: true, versao, dataAceite: dataAceiteGravada }),
      )
    } catch {
      // ignora
    }

    return { sucesso: true, dataAceite: dataAceiteGravada, error: null }
  } catch (err: any) {
    console.error('Exceção ao registrar aceite:', err)
    return {
      sucesso: false,
      error:
        'Falha de comunicação com o servidor. Verifique sua conexão à internet e tente novamente.',
    }
  }
}

/**
 * Limpa o cache local de aceite de termos (usado no logout).
 */
export function limparCacheTermos(userId?: string) {
  try {
    if (userId) {
      sessionStorage.removeItem(`${STORAGE_KEY_PREFIX}${userId}_${VERSAO_TERMOS_ATUAL}`)
    } else {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i)
        if (key && key.startsWith(STORAGE_KEY_PREFIX)) {
          sessionStorage.removeItem(key)
        }
      }
    }
  } catch {
    // ignora
  }
}
