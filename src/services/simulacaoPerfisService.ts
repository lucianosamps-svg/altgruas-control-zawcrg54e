// Serviço da SIMULAÇÃO DE PERFIL OFICIAL do AltGruas Control.
//
// Como funciona (regra do Samps, 18/11/2026):
//   O seletor de perfil do TOPO DO HEADER é exclusivo do administrador. Ao
//   escolher um perfil, o sistema sai do admin e entra NAQUELE perfil com
//   sessão real, de forma OCULTA: nenhuma tela de login ou logout aparece.
//   Ao voltar, retorna ao admin do mesmo jeito, sem pedir senha de novo.
//
// Segurança:
//   - a senha do admin é conferida no SERVIDOR (edge function) antes de a
//     sessão mudar; se estiver errada, nada acontece.
//   - a senha nunca é guardada: o que fica em sessionStorage é o refresh token
//     da sessão do admin, para poder voltar depois do reload.
//   - a entrada na persona é por MAGIC LINK de uso único gerado no servidor.
//   - as personas são SOMENTE LEITURA: trigger no banco bloqueia escrita.
//
// Backend: edge function `simulacao-perfil` (ACTIVE, v2).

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

// ---------- sessão do admin (refresh token, nunca senha) ----------
// Vai para sessionStorage porque `iniciarSimulacao` recarrega a página: memória
// de módulo não sobrevive ao reload e sem isso o "voltar ao admin" quebrava.
const CHAVE_REFRESH_ADMIN = 'altgruas_admin_refresh_simulacao'
const CHAVE_SIMULACAO = 'simulacao_perfil_ativo'
const CHAVE_ROTULO = 'simulacao_rotulo_ativo'

let refreshTokenAdmin: string | null = null
let papelEmSimulacao: string | null = null

function lerStorage(chave: string): string | null {
  try {
    return sessionStorage.getItem(chave)
  } catch {
    return null
  }
}

function gravarStorage(chave: string, valor: string | null) {
  try {
    if (valor === null) sessionStorage.removeItem(chave)
    else sessionStorage.setItem(chave, valor)
  } catch {
    /* ignore */
  }
}

export function temSessaoAdminGuardada(): boolean {
  return Boolean(refreshTokenAdmin || lerStorage(CHAVE_REFRESH_ADMIN))
}

export function limparSessaoAdmin() {
  refreshTokenAdmin = null
  papelEmSimulacao = null
  gravarStorage(CHAVE_REFRESH_ADMIN, null)
}

export function sessaoDeSimulacaoAtiva(): string | null {
  return lerStorage(CHAVE_SIMULACAO) || papelEmSimulacao
}

export function rotuloSimulacaoAtiva(): string | null {
  return lerStorage(CHAVE_ROTULO)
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
 * Fluxo oculto completo: guarda o retorno para o admin, sai do admin, entra na
 * persona por magic link de uso único e recarrega no perfil. Nenhuma tela de
 * login/logout é exibida ao usuário.
 *
 * NÃO pede senha (decisão do Samps, 19/11/2026): clicar já entra. A segurança
 * não vem do navegador — a edge function recusa qualquer chamador que não seja
 * `papel = 'admin'` e `is_persona = false`. Pedir a senha só atrapalhava o uso.
 */
export async function iniciarSimulacao(personaId: string): Promise<ResultadoSimulacao> {
  try {
    const { data: sessao } = await supabase.auth.getSession()
    const refresh = sessao?.session?.refresh_token
    if (!refresh) return { ok: false, erro: 'Sessão admin não encontrada.' }
    refreshTokenAdmin = refresh
    gravarStorage(CHAVE_REFRESH_ADMIN, refresh)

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
    gravarStorage(CHAVE_SIMULACAO, resp?.perfil ?? '')
    gravarStorage(CHAVE_ROTULO, resp?.rotulo ?? '')

    window.location.href = '/'
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Erro inesperado ao iniciar simulação.' }
  }
}

/**
 * Atalho usado pelo seletor do header: acha a persona do perfil escolhido e
 * entra nela pelo fluxo oculto. É isto que faz o seletor do topo funcionar de
 * verdade, em vez de só trocar o rótulo na tela.
 */
export async function iniciarSimulacaoPorPerfil(perfil: string): Promise<ResultadoSimulacao> {
  try {
    const { personas, comConta } = await listarPersonas()
    const persona = personas.find((p) => p.perfil === perfil)
    if (!persona) {
      return { ok: false, erro: `Nenhuma persona ativa para o perfil "${perfil}".` }
    }
    if (!comConta.includes(perfil)) {
      return {
        ok: false,
        erro: 'A conta de simulação deste perfil ainda não foi preparada. Avise a administração.',
      }
    }
    return iniciarSimulacao(persona.id)
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Não foi possível iniciar a simulação.' }
  }
}

async function restaurarSessaoAdmin(): Promise<boolean> {
  const refresco = refreshTokenAdmin || lerStorage(CHAVE_REFRESH_ADMIN)
  if (!refresco) return false
  const { error } = await supabase.auth.refreshSession({ refresh_token: refresco })
  return !error
}

/** Volta para o admin usando a sessão guardada (sem pedir senha de novo). */
export async function voltarParaAdmin(): Promise<ResultadoSimulacao> {
  try {
    const refresco = refreshTokenAdmin || lerStorage(CHAVE_REFRESH_ADMIN)
    if (!refresco) {
      return {
        ok: false,
        erro: 'A sessão de administrador não está mais disponível. Faça login novamente.',
      }
    }
    refreshTokenAdmin = refresco

    // Encerra o registro de auditoria da simulação atual (falha silenciosa: a
    // sessão da persona não tem permissão de update, quem encerra é o backend).
    try {
      await chamarEdge({ action: 'exit' })
    } catch {
      /* ignore */
    }

    await supabase.auth.signOut()

    const { error } = await supabase.auth.refreshSession({ refresh_token: refresco })
    if (error) {
      limparSessaoAdmin()
      return { ok: false, erro: `Falha ao voltar para o admin: ${error.message}` }
    }

    gravarStorage(CHAVE_SIMULACAO, null)
    gravarStorage(CHAVE_ROTULO, null)
    limparSessaoAdmin()
    window.location.href = '/'
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Erro ao voltar para o admin.' }
  }
}
