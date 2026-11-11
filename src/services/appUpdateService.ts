// Gerenciamento e detecção de atualizações do AltGruas Control
// Suporta:
// 1. Detecção pós-deploy da versão atual em execução vs. última versão vista pelo usuário (localStorage)
// 2. Detecção de nova versão remota via /version.json com cache-busting
// 3. Detecção via Service Worker (PWA instalado e navegador)
// 4. Notas da versão centralizadas em src/versao/notas.ts e public/version.json
import {
  APP_VERSION,
  APP_VERSION_HIGHLIGHTS,
  APP_VERSION_SUMMARY,
  obterNotasVersao,
  type ItemHistoricoVersao,
  type VersaoInfo,
} from '@/config/version'
import { obterNotasVersaoAtual } from '@/versao/notas'

export type UpdateReason = 'post_deploy' | 'version_check' | 'sw'

export interface AppUpdateState {
  hasUpdate: boolean
  latestVersion?: string
  currentVersion: string
  reason?: UpdateReason
  title?: string
  summary?: string
  highlights?: string[]
}

type UpdateListener = (state: AppUpdateState) => void

// Chaves de armazenamento local
export const STORAGE_KEY_LAST_SEEN = 'altgruas_last_seen_version'
export const STORAGE_KEY_APPLIED = 'altgruas_applied_update_version'
export const STORAGE_KEY_DISMISSED = 'altgruas_dismissed_update_version'
export const STORAGE_KEY_ATTEMPT_TIME = 'altgruas_update_attempt_timestamp'

let updateListeners: Set<UpdateListener> = new Set()
let waitingServiceWorker: ServiceWorker | null = null
let currentUpdateState: AppUpdateState | null = null
let isApplyingUpdate = false

/**
 * Compara duas versões em formato semver (ex: "0.0.194" vs "0.0.187")
 * Retorna:
 *  > 0 se vA > vB
 *  < 0 se vA < vB
 *  0 se vA === vB
 */
export function compareSemver(vA: string, vB: string): number {
  if (!vA || !vB) return 0
  const cleanA = vA.replace(/^v/i, '').trim()
  const cleanB = vB.replace(/^v/i, '').trim()

  const partsA = cleanA.split('.').map((p) => parseInt(p, 10) || 0)
  const partsB = cleanB.split('.').map((p) => parseInt(p, 10) || 0)

  const len = Math.max(partsA.length, partsB.length)
  for (let i = 0; i < len; i++) {
    const numA = partsA[i] ?? 0
    const numB = partsB[i] ?? 0
    if (numA > numB) return 1
    if (numA < numB) return -1
  }
  return 0
}

/**
 * Verifica se a versão remota/nova é genuinamente mais nova que a versão de referência
 */
export function isNewerVersion(
  remoteVersion: string,
  currentVersion: string = APP_VERSION,
): boolean {
  if (!remoteVersion) return false
  return compareSemver(remoteVersion, currentVersion) > 0
}

/**
 * Retorna a última versão vista/dispensada pelo usuário
 */
export function getLastSeenVersion(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return (
      localStorage.getItem(STORAGE_KEY_LAST_SEEN) ||
      localStorage.getItem(STORAGE_KEY_DISMISSED) ||
      null
    )
  } catch {
    return null
  }
}

/**
 * Registra que o usuário visualizou/dispensou uma versão específica
 */
export function markVersionDismissed(version: string) {
  if (typeof window === 'undefined' || !version) return
  try {
    localStorage.setItem(STORAGE_KEY_LAST_SEEN, version)
    localStorage.setItem(STORAGE_KEY_DISMISSED, version)
  } catch (err) {
    console.debug('[Update] Falha ao salvar dispensa no localStorage:', err)
  }
}

/**
 * Verifica se o aviso para esta versão deve ser suprimido (já visto ou dispensado)
 */
export function isVersionSuppressed(versionToCheck?: string): boolean {
  if (typeof window === 'undefined' || !versionToCheck) return false

  try {
    const lastSeen = localStorage.getItem(STORAGE_KEY_LAST_SEEN)
    const dismissed = localStorage.getItem(STORAGE_KEY_DISMISSED)
    const applied = localStorage.getItem(STORAGE_KEY_APPLIED)

    // Se o usuário já viu/dispensou esta versão ou uma mais recente
    if (lastSeen && compareSemver(versionToCheck, lastSeen) <= 0) {
      return true
    }
    if (dismissed && compareSemver(versionToCheck, dismissed) <= 0) {
      return true
    }
    if (applied && compareSemver(versionToCheck, applied) <= 0) {
      return true
    }

    // Proteção preventiva anti-loop caso tenha havido tentativa de reload nos últimos 45s
    const attemptTimeStr = localStorage.getItem(STORAGE_KEY_ATTEMPT_TIME)
    if (attemptTimeStr) {
      const attemptTime = parseInt(attemptTimeStr, 10)
      if (Date.now() - attemptTime < 45_000) {
        return true
      }
    }
  } catch (err) {
    console.debug('[Update] Falha ao ler localStorage de controle de update:', err)
  }

  return false
}

/**
 * Dispara atualização para todos os ouvintes inscritos
 */
function emitState(state: AppUpdateState) {
  currentUpdateState = state
  updateListeners.forEach((fn) => {
    try {
      fn(state)
    } catch (err) {
      console.warn('[Update] Erro no listener de atualização:', err)
    }
  })
}

/**
 * Inscreve um componente para receber o estado de atualização
 */
export function subscribeAppUpdate(listener: UpdateListener): () => void {
  updateListeners.add(listener)

  if (currentUpdateState && currentUpdateState.hasUpdate) {
    if (!isVersionSuppressed(currentUpdateState.latestVersion)) {
      listener(currentUpdateState)
    }
  }

  return () => {
    updateListeners.delete(listener)
  }
}

/**
 * Notifica que há uma atualização disponível (seja nova versão remota, SW ou pós-deploy)
 */
export function notifyUpdateAvailable(opts?: {
  version?: string
  worker?: ServiceWorker
  reason?: UpdateReason
  title?: string
  summary?: string
  highlights?: string[]
}) {
  const reason: UpdateReason = opts?.reason || (opts?.worker ? 'sw' : 'version_check')
  const targetVer = (opts?.version || APP_VERSION).trim()

  if (opts?.worker) {
    waitingServiceWorker = opts.worker
  }

  // Se a razão for 'version_check', só notifica se targetVer > APP_VERSION
  if (reason === 'version_check' && !isNewerVersion(targetVer, APP_VERSION)) {
    return
  }

  // Se a versão já foi vista/dispensada pelo usuário, não reabre
  if (isVersionSuppressed(targetVer)) {
    return
  }

  // Procura notas para a versão alvo
  let title = opts?.title
  let summary = opts?.summary
  let highlights = opts?.highlights

  if (!highlights || highlights.length === 0) {
    const notaTs = obterNotasVersaoAtual(targetVer)
    if (notaTs) {
      title = title || notaTs.titulo
      summary = summary || notaTs.resumo
      highlights = notaTs.mudancas
    } else {
      const notaEstatica: ItemHistoricoVersao | undefined = obterNotasVersao(targetVer)
      if (notaEstatica) {
        title = title || notaEstatica.title
        summary = summary || notaEstatica.summary
        highlights = notaEstatica.highlights
      }
    }
  }

  // Fallback caso ainda não tenha encontrado
  if (!highlights || highlights.length === 0) {
    highlights = APP_VERSION_HIGHLIGHTS
  }
  if (!summary) {
    summary = APP_VERSION_SUMMARY
  }
  if (!title) {
    title = `Novidade na versão ${targetVer}`
  }

  const newState: AppUpdateState = {
    hasUpdate: true,
    latestVersion: targetVer,
    currentVersion: APP_VERSION,
    reason,
    title,
    summary,
    highlights,
  }

  emitState(newState)
}

/**
 * Checagem pós-deploy executada no carregamento inicial da aplicação.
 * Se a versão atual (APP_VERSION) for mais recente que a última versão vista pelo usuário
 * guardada no localStorage, exibe o aviso com as notas do que mudou!
 */
export function verificarVersaoAposDeploy() {
  if (typeof window === 'undefined') return

  try {
    const lastSeen = getLastSeenVersion()

    // Se o usuário nunca viu nenhuma versão ou se a versão do app é superior à vista
    if (!lastSeen) {
      // Primeira vez que o usuário abre o app após a implementação ou novo dispositivo.
      // Exibe as novidades da versão atual para dar boas-vindas com as notas!
      notifyUpdateAvailable({
        version: APP_VERSION,
        reason: 'post_deploy',
      })
      return
    }

    if (compareSemver(APP_VERSION, lastSeen) > 0) {
      // O app foi atualizado para uma versão mais nova! Mostra o aviso com o que mudou.
      console.log(
        `[Update] Versão nova pós-deploy detectada: ${APP_VERSION} (última vista: ${lastSeen})`,
      )
      notifyUpdateAvailable({
        version: APP_VERSION,
        reason: 'post_deploy',
      })
    }
  } catch (err) {
    console.debug('[Update] Erro ao verificar versão pós-deploy:', err)
  }
}

/**
 * Busca o arquivo /version.json com cache-busting agressivo
 */
async function fetchVersaoJsonSilencioso(): Promise<VersaoInfo | null> {
  try {
    const res = await fetch(`/version.json?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    })
    if (!res.ok) return null
    return (await res.json()) as VersaoInfo
  } catch {
    return null
  }
}

/**
 * Aplica a nova versão de forma confiável e robusta:
 * 1. Registra no localStorage a versão que o usuário aceitou atualizar e o timestamp
 * 2. Envia SKIP_WAITING para o Service Worker ativo ou em espera
 * 3. Limpa caches locais (window.caches)
 * 4. Força reload com cache-busting (?v_upd=TIMESTAMP)
 */
export async function aplicarAtualizacao() {
  if (isApplyingUpdate) return
  isApplyingUpdate = true

  const targetVer = currentUpdateState?.latestVersion || APP_VERSION

  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_APPLIED, targetVer)
      localStorage.setItem(STORAGE_KEY_LAST_SEEN, targetVer)
      localStorage.setItem(STORAGE_KEY_DISMISSED, targetVer)
      localStorage.setItem(STORAGE_KEY_ATTEMPT_TIME, Date.now().toString())
    }
  } catch (err) {
    console.debug('[Update] Falha ao gravar no localStorage:', err)
  }

  // Comunica com Service Worker
  try {
    if (waitingServiceWorker) {
      waitingServiceWorker.postMessage({ type: 'SKIP_WAITING' })
    }

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration()
      if (reg) {
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' })
        } else if (reg.installing) {
          reg.installing.postMessage({ type: 'SKIP_WAITING' })
        }
      }
    }
  } catch (err) {
    console.warn('[Update] Erro ao comunicar SKIP_WAITING com Service Worker:', err)
  }

  // Limpa caches do navegador
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cacheKeys = await window.caches.keys()
      await Promise.all(
        cacheKeys.map(async (k) => {
          try {
            await window.caches.delete(k)
          } catch {
            // continua
          }
        }),
      )
    }
  } catch (err) {
    console.warn('[Update] Erro ao limpar caches:', err)
  }

  // Força reload com cache-busting na URL
  setTimeout(() => {
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('v_upd', Date.now().toString())
      window.location.replace(url.toString())
    } catch {
      window.location.reload()
    }
  }, 150)
}

/**
 * Inicia a verificação de versão:
 * 1. Imediatamente checa se a versão atual em execução é nova para o usuário (pós-deploy)
 * 2. Em seguida e periodicamente, busca /version.json para saber se há release mais recente no servidor
 */
export function iniciarVerificacaoVersao() {
  if (typeof window === 'undefined') return

  // 1. Checagem pós-deploy logo na abertura (1 segundo após carregar)
  setTimeout(() => {
    verificarVersaoAposDeploy()
  }, 800)

  // 2. Checagem de arquivo remoto /version.json
  const checarRemoto = async () => {
    const data = await fetchVersaoJsonSilencioso()
    if (!data?.version) return

    const remoteVersion = data.version.trim()
    if (isNewerVersion(remoteVersion, APP_VERSION)) {
      console.log(
        `[Update] Nova versão remota identificada: ${remoteVersion} (atual em execução: ${APP_VERSION})`,
      )
      notifyUpdateAvailable({
        version: remoteVersion,
        reason: 'version_check',
        title: data.title,
        summary: data.summary,
        highlights: data.highlights,
      })
    }
  }

  // Executa checagem remota após 3 segundos
  setTimeout(checarRemoto, 3000)

  // Checa periodicamente a cada 15 minutos
  setInterval(checarRemoto, 15 * 60 * 1000)

  // Checa quando o app volta para foco ou visibilidade
  window.addEventListener('focus', () => {
    checarRemoto()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checarRemoto()
    }
  })
}
