// Serviço do Painel de Simulação de Perfis (exclusivo do admin).
// Cuida das contas dedicadas de simulação e da troca automática de sessão:
// admin -> conta do perfil (signIn automático) e volta (admin -> perfil).
// A senha do admin fica só em memória de sessão (sessionStorage cifrável não é
// necessário: nunca vai para banco nem localStorage) enquanto a simulação dura.

import { supabase } from '@/lib/supabase/client'

export const PAPEIS_SIMULAVEIS = [
  'gestor',
  'representante_legal',
  'engenheiro',
  'tecnico_seguranca',
  'sst',
  'mestre_obra',
  'operador',
  'sinaleiro',
  'tecnico_manutencao',
  'tecnico_diagnostico',
] as const

export type PapelSimulavel = (typeof PAPEIS_SIMULAVEIS)[number]

export const ROTULO_PAPEL_SIMULACAO: Record<PapelSimulavel, string> = {
  gestor: 'Gestor (Administrador Regional)',
  representante_legal: 'Representante legal da construtora',
  engenheiro: 'Engenheiro',
  tecnico_seguranca: 'Técnico de segurança do trabalho',
  sst: 'Técnico de segurança do trabalho (SST)',
  mestre_obra: 'Mestre de obra',
  operador: 'Operador de equipamento',
  sinaleiro: 'Sinaleiro',
  tecnico_manutencao: 'Técnico especialista de manutenção',
  tecnico_diagnostico: 'Técnico de diagnóstico e avaliação de risco',
}

// E-mail fixo derivado do papel — o painel nunca pede e-mail, só a senha.
export function emailSimulacaoDoPapel(papel: PapelSimulavel): string {
  return `sim.${papel}@altgruas.com.br`
}

// ---------- memória de sessão do admin (para voltar automaticamente) ----------
const CHAVE_ADMIN = 'simulacao_admin_credencial'

function guardarCredencialAdmin(email: string, senha: string) {
  try {
    sessionStorage.setItem(CHAVE_ADMIN, JSON.stringify({ email, senha }))
  } catch {
    /* sem sessionStorage disponível: voltar pedirá senha novamente */
  }
}

export function limparCredencialAdmin() {
  try {
    sessionStorage.removeItem(CHAVE_ADMIN)
  } catch {
    /* ignore */
  }
}

function lerCredencialAdmin(): { email: string; senha: string } | null {
  try {
    const bruto = sessionStorage.getItem(CHAVE_ADMIN)
    if (!bruto) return null
    const parsed = JSON.parse(bruto)
    if (parsed?.email && parsed?.senha) return parsed
    return null
  } catch {
    return null
  }
}

// ---------- API da edge function ----------
async function chamarEdge(payload: Record<string, unknown>): Promise<any> {
  const { data: sessao } = await supabase.auth.getSession()
  const token = sessao?.session?.access_token
  if (!token) throw new Error('Sessão expirada. Faça login novamente.')

  const { data, error } = await supabase.functions.invoke('admin-simulacao-perfis', {
    body: payload,
    headers: { Authorization: `Bearer ${token}` },
  })

  if (error) throw new Error(error.message || 'Falha na comunicação com o servidor.')
  return data
}

export interface ContaSimulacaoInfo {
  id: string
  email: string
  nome: string
  papel_simulado: PapelSimulavel | null
}

export async function listarContasSimulacao(): Promise<ContaSimulacaoInfo[]> {
  const resp = await chamarEdge({ action: 'listar' })
  return resp?.contas ?? []
}

/** Cria (ou recupera) a conta de simulação do papel e define a senha do admin. */
export async function criarContaSimulacao(papel: PapelSimulavel, senha: string): Promise<void> {
  await chamarEdge({ action: 'garantir', papel, senha })
}

/** Troca a senha da conta de simulação de um papel. */
export async function trocarSenhaSimulacao(papel: PapelSimulavel, senha: string): Promise<void> {
  await chamarEdge({ action: 'senha', papel, senha })
}

/** Verifica se a conta de simulação de um papel já existe. */
export async function contaSimulacaoExiste(papel: PapelSimulavel): Promise<boolean> {
  const resp = await chamarEdge({ action: 'verificar', papel })
  return !!resp?.existe
}

/**
 * Confere a senha do admin NO SERVIDOR (service role) ANTES de sair da sessão.
 * Assim uma senha digitada errada não desloga o admin: nada é alterado e ele
 * continua logado. A senha nunca é gravada — só conferida como hash.
 */
export async function validarSenhaAdmin(senhaAdmin: string): Promise<boolean> {
  const resp = await chamarEdge({ action: 'validar_admin', senha: senhaAdmin })
  return !!resp?.valido
}

// ---------- troca de sessão ----------
export interface ResultadoSimulacao {
  ok: boolean
  erro?: string
}

/**
 * Valida a senha do admin (guarda só em memória de sessão para poder voltar)
 * e faz signOut + signIn na conta de simulação do papel.
 *
 * A senha do admin é conferida NO SERVIDOR antes de qualquer troca de sessão
 * (edge function, action 'validar_admin'): senha errada NÃO desloga o admin.
 * No RETORNO, o signIn usa a credencial guardada em sessionStorage (apagada ao
 * fechar a aba) — nunca vai para localStorage nem para o banco em texto.
 */
export async function iniciarSimulacao(
  papel: PapelSimulavel,
  senhaSimulacao: string,
  senhaAdmin: string,
): Promise<ResultadoSimulacao> {
  try {
    // 1. Descobrir o e-mail do admin logado (antes de sair da sessão)
    const { data: userData } = await supabase.auth.getUser()
    const emailAdmin = userData?.user?.email
    if (!emailAdmin) return { ok: false, erro: 'Sessão admin não encontrada.' }

    // 2. Conferência da senha do admin NO SERVIDOR, antes de qualquer signOut:
    //    senha errada encerra aqui e a sessão de admin permanece intacta.
    const senhaOk = await validarSenhaAdmin(senhaAdmin)
    if (!senhaOk) {
      return {
        ok: false,
        erro: 'Senha do administrador incorreta. Nada foi alterado — você continua logado como admin.',
      }
    }

    // 3. Guarda a credencial do admin só em memória da sessão (sessionStorage,
    //    apagada ao fechar a aba; nunca vai para localStorage nem para o banco).
    guardarCredencialAdmin(emailAdmin, senhaAdmin)

    // 4. Sai do admin e entra na conta de simulação do perfil.
    await supabase.auth.signOut()

    const emailSim = emailSimulacaoDoPapel(papel)
    const { error: erroSim } = await supabase.auth.signInWithPassword({
      email: emailSim,
      password: senhaSimulacao,
    })

    if (erroSim) {
      // Não conseguiu entrar na conta de simulação: volta para o admin
      const cred = lerCredencialAdmin()
      if (cred) {
        await supabase.auth.signInWithPassword({ email: cred.email, password: cred.senha })
      }
      return {
        ok: false,
        erro: `Não foi possível entrar na conta de simulação (${erroSim.message}). Você continua como admin.`,
      }
    }

    // Garante que o app remonte na rota inicial do papel simulado
    window.location.href = '/'
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Erro inesperado ao iniciar simulação.' }
  }
}

/** Volta para a conta admin usando a credencial guardada em memória. */
export async function voltarParaAdmin(): Promise<ResultadoSimulacao> {
  try {
    const cred = lerCredencialAdmin()
    if (!cred) {
      return { ok: false, erro: 'Credencial do admin não está mais em memória. Faça login manual.' }
    }
    await supabase.auth.signOut()
    const { error } = await supabase.auth.signInWithPassword({
      email: cred.email,
      password: cred.senha,
    })
    if (error) {
      limparCredencialAdmin()
      return { ok: false, erro: `Falha ao voltar para o admin: ${error.message}` }
    }
    limparCredencialAdmin()
    window.location.href = '/'
    return { ok: true }
  } catch (e: any) {
    return { ok: false, erro: e?.message || 'Erro ao voltar para o admin.' }
  }
}

/** A conta de simulação atual tem credencial guardada? (para mostrar banner) */
export function sessaoDeSimulacaoAtiva(): PapelSimulavel | null {
  try {
    const valor = sessionStorage.getItem('simulacao_papel_ativo')
    return (valor as PapelSimulavel) || null
  } catch {
    return null
  }
}

export function marcarSimulacaoAtiva(papel: PapelSimulavel | null) {
  try {
    if (papel) sessionStorage.setItem('simulacao_papel_ativo', papel)
    else sessionStorage.removeItem('simulacao_papel_ativo')
  } catch {
    /* ignore */
  }
}
