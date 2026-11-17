// Serviço do Painel de Simulação de Perfis (exclusivo do admin).
//
// SEGURANÇA (revisão 17/11 — substitui a versão que guardava senha):
//   - a SENHA DO ADMIN nunca é guardada: o retorno usa a sessão capturada
//     como refresh_token, só em memória do módulo.
//   - a entrada na persona é por MAGIC LINK de uso único gerado no servidor.
//     Nenhuma senha trafega pelo navegador.
//   - a persona é SOMENTE LEITURA: trigger no banco bloqueia INSERT/UPDATE/DELETE.
//
// Backend: edge function `simulacao-perfil` (deployada e testada em 17/11).

import { supabase } from '@/lib/supabase/client'

export const APP = 'control'

/** Rótulo amigável por perfil (o backend já manda `rotulo`, isto é fallback). */
export const ROTULO_PAPEL_SIMULACAO: Record<string, string> = {
  admin: 'Administrador AltGruas',
  gestor: 'Gestor credenciado',
  representante_legal: 'Representante legal',
  engenheiro: 'Engenheiro',
  tecnico_seguranca: 'Técnico de segurança (SST)',
  sst: 'Técnico de segurança (SST)',
  mestre_obra: 'Mestre de obra',
  operador: 'Operador de grua',
  sinaleiro: 'Sinaleiro',
  tecnico_manutencao: 'Técnico de manutenção',
  tecnico_diagnostico: 'Técnico de diagnóstico',
}

export interface PersonaSimulacao {
  id: string
  perfil: string
  rotulo: string
  descricao?: string | null
  profile_id: string | null
  cliente_id?: string | null
  ativo: boolean
  ordem: number
}

// ---------- sessão do admin em MEMÓRIA (refresh token, nunca senha) ----------
let refreshTokenAdmin: string | null = null
let papelEmSimulacao: string | null = null

export function temSessaoAdminGuardada(): boolean {
  return !!refreshTokenAdmin
}

export function limparSessaoAdmin() {
  refreshTokenAdmin = null
  papelEmSimulacao = null
}

export function sessaoDeSimulacaoAtiva(): string | null {
  try {
    return sessionStorage.getItem('simulacao_perfil_ativo')
  } catch {
    return papelEmSimulacao
  }
}

// ---------- edge function ----------
async function chamarEdge(payload: Record<string, unknown>): Promise<any> {
  const { data: sessao } = await supabase.auth.getSession()
  const token = sessao?.session?.access_token
  if (!token) throw new Error('Sessão expirada. Faça login novamente.')

  const { data, error } = await supabase.functions.invoke('simulacao-perfil', {
    body: { app: APP, ...payload },
    headers: { Authorization: `Bearer ${token}` },
  })

  if (error) throw new Error(error.message || 'Falha na comunicação com o servidor.')
  if (data?.error) throw new Error(data.error)
  return data
}

export interface RespostaLista {
  personas: PersonaSimulacao[]
  comConta: string[]
  simulacaoAberta: { id: string; perfil: string; iniciada_em: string } | null
}

export async function listarPersonas(): Promise<RespostaLista> {
  const resp = await chamarEdge({ action: 'list' })
  return {
    personas: resp?.personas ?? [],
    comConta: resp?.comConta ?? [],
    simulacaoAberta: resp?.simulacaoAberta ?? null,
  }
}

/** Garante as contas de auth de todas as personas (senha aleatória, descartada). */
export async function provisionarPersonas(): Promise<void> {
  await chamarEdge({ action: 'provision' })
}

export interface ResultadoSimulacao {
  ok: boolean
  erro?: string
}

/** Confere a senha do admin no servidor. Não altera a sessão atual. */
export async function validarSenhaAdmin(senha: string): Promise<ResultadoSimulacao> {
  try {
    const resp = await chamarEdge({ action: 'validar_admin', senha })
    if (!resp?.valido) {
      return {
        ok: false,
        erro: resp?.error || 'Senha do administrador incorreta. Você continua logado como admin.',
      }
    }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Não foi possível validar a senha.' }
  }
}

/**
 * Valida a senha do admin ANTES do signOut; só então sai do admin e entra na
 * persona por magic link de uso único. Se a senha estiver errada, nada muda.
 */
export async function iniciarSimulacao(
  personaId: string,
  senhaAdmin: string,
): Promise<ResultadoSimulacao> {
  try {
    const validacao = await validarSenhaAdmin(senhaAdmin)
    if (!validacao.ok) return validacao

    const { data: sessao } = await supabase.auth.getSession()
    const refresh = sessao?.session?.refresh_token
    if (!refresh) return { ok: false, erro: 'Sessão admin não encontrada.' }
    refreshTokenAdmin = refresh

    const resp = await chamarEdge({ action: 'enter', personaId })
    const token = resp?.token
    if (!token) return { ok: false, erro: 'Não foi possível gerar o acesso de simulação.' }

    await supabase.auth.signOut()

    const { error } = await supabase.auth.verifyOtp({ type: 'magiclink', token_hash: token })

    if (error) {
      await restaurarSessaoAdmin()
      return { ok: false, erro: `Falha ao entrar na simulação: ${error.message}` }
    }

    papelEmSimulacao = resp?.perfil ?? null
    try {
      sessionStorage.setItem('simulacao_perfil_ativo', resp?.perfil ?? '')
      sessionStorage.setItem('simulacao_rotulo_ativo', resp?.rotulo ?? '')
    } catch {
      /* ignore */
    }

    window.location.href = '/'
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Erro inesperado ao iniciar simulação.' }
  }
}

async function restaurarSessaoAdmin(): Promise<boolean> {
  if (!refreshTokenAdmin) return false
  const { error } = await supabase.auth.refreshSession({ refresh_token: refreshTokenAdmin })
  return !error
}

/** Volta para o admin usando a sessão em memória (sem senha). */
export async function voltarParaAdmin(): Promise<ResultadoSimulacao> {
  try {
    if (!refreshTokenAdmin) {
      const { data: sessao } = await supabase.auth.getSession()
      const refresh = sessao?.session?.refresh_token
      if (!refresh) {
        return {
          ok: false,
          erro: 'A sessão de administrador não está mais em memória. Faça login novamente.',
        }
      }
      refreshTokenAdmin = refresh
    }

    await supabase.auth.signOut()

    const { error } = await supabase.auth.refreshSession({ refresh_token: refreshTokenAdmin })
    if (error) {
      limparSessaoAdmin()
      return { ok: false, erro: `Falha ao voltar para o admin: ${error.message}` }
    }

    try {
      sessionStorage.removeItem('simulacao_perfil_ativo')
      sessionStorage.removeItem('simulacao_rotulo_ativo')
    } catch {
      /* ignore */
    }
    limparSessaoAdmin()
    window.location.href = '/'
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Erro ao voltar para o admin.' }
  }
}
