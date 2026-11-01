// Gerenciamento e detecção de atualizações do AltGruas Control
// Suporta detecção via Service Worker (PWA) e verificação periódica de /version.json com cache-busting
// Implementa proteção estrita anti-loop de reload e comparação semver
// Disponibiliza as notas de atualização (o que mudou) da versão detectada
import {
  APP_VERSION,
  obterNotasVersao,
  type ItemHistoricoVersao,
  type VersaoInfo,
} from '@/config/version'

export interface AppUpdateState {
  hasUpdate: boolean
  latestVersion?: string
  currentVersion: string
  reason?: 'sw' | 'version_check'
  title?: string
  summary?: string
  highlights?: string[]
}

type UpdateListener = (state: AppUpdateState) => void

const STORAGE_KEY_APPLIED = 'altgruas_applied_update_version'
const STORAGE_KEY_DISMISSED = 'altgruas_dismissed_update_version'
const STORAGE_KEY_ATTEMPT_TIME = 'altgruas_update_attempt_timestamp'

let updateListeners: Set<UpdateListener> = new Set()
let waitingServiceWorker: ServiceWorker | null = null
let hasUpdateDetected = false
let detectedVersion = ''
let detectedTitle = ''
let detectedSummary = ''
let detectedHighlights: string[] = []
let isApplyingUpdate = false

/**
 * Compara duas versões em formato semver (ex: "0.0.104" vs "0.0.103")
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
 * Verifica se a versão remota é genuinamente mais nova que a em execução
 */
export function isNewerVersion(
  remoteVersion: string,
  currentVersion: string = APP_VERSION,
): boolean {
  if (!remoteVersion) return false
  return compareSemver(remoteVersion, currentVersion) > 0
}

/**
 * Verifica se uma versão ou atualização já foi aceita/tentada recentemente
 * para evitar loop de prompt no reload
 */
export function isVersionSuppressed(versionToCheck?: string): boolean {
  if (typeof window === 'undefined') return false

  try {
    const applied = localStorage.getItem(STORAGE_KEY_APPLIED)
    const dismissed = localStorage.getItem(STORAGE_KEY_DISMISSED)
    const attemptTimeStr = localStorage.getItem(STORAGE_KEY_ATTEMPT_TIME)

    // Se a versão verificada for igual ou menor à já aplicada pelo usuário
    if (applied && versionToCheck && compareSemver(versionToCheck, applied) <= 0) {
      return true
    }

    // Se o usuário dispensou essa versão explicitamente
    if (dismissed && versionToCheck && compareSemver(versionToCheck, dismissed) <= 0) {
      return true
    }

    // Se houve tentativa de atualização nos últimos 60 segundos para esta mesma sessão/URL
    // e o código ainda está na mesma versão (cache teimoso pós-reload), suprime o prompt
    // para não enlouquecer o usuário em loop infinito.
    if (attemptTimeStr) {
      const attemptTime = parseInt(attemptTimeStr, 10)
      const now = Date.now()
      if (now - attemptTime < 60_000) {
        console.warn('[Update] Supressão preventiva de prompt de update pós-reload recente.')
        return true
      }
    }
  } catch (err) {
    console.debug('[Update] Falha ao ler localStorage de controle de update:', err)
  }

  return false
}

export function markVersionDismissed(version: string) {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_DISMISSED, version)
    }
  } catch (err) {
    console.debug('[Update] Falha ao salvar dispensa no localStorage:', err)
  }
}

export function subscribeAppUpdate(listener: UpdateListener): () => void {
  updateListeners.add(listener)

  if (hasUpdateDetected) {
    const targetVer = detectedVersion || undefined
    if (!isVersionSuppressed(targetVer)) {
      listener({
        hasUpdate: true,
        latestVersion: targetVer,
        currentVersion: APP_VERSION,
        reason: waitingServiceWorker ? 'sw' : 'version_check',
        title: detectedTitle || undefined,
        summary: detectedSummary || undefined,
        highlights: detectedHighlights.length > 0 ? detectedHighlights : undefined,
      })
    }
  }

  return () => {
    updateListeners.delete(listener)
  }
}

export function notifyUpdateAvailable(opts?: {
  version?: string
  worker?: ServiceWorker
  reason?: 'sw' | 'version_check'
  title?: string
  summary?: string
  highlights?: string[]
}) {
  const targetVer = opts?.version || detectedVersion

  // Se tiver versão explícita, só notifica se ela for estritamente MAIOR que a versão atual do app
  if (targetVer && !isNewerVersion(targetVer, APP_VERSION)) {
    console.log(
      `[Update] Versão informada (${targetVer}) não é superior à em execução (${APP_VERSION}). Ignorando prompt.`,
    )
    return
  }

  // Verifica se está suprimido (já aplicado ou loop pós-reload)
  if (isVersionSuppressed(targetVer)) {
    console.log('[Update] Atualização suprimida para evitar loop repetido para versão:', targetVer)
    return
  }

  hasUpdateDetected = true
  if (opts?.worker) {
    waitingServiceWorker = opts.worker
  }
  if (opts?.version) {
    detectedVersion = opts.version
  }

  // Se o chamador forneceu título, resumo ou destaques, salva
  if (opts?.title) detectedTitle = opts.title
  if (opts?.summary) detectedSummary = opts.summary
  if (opts?.highlights && opts.highlights.length > 0) detectedHighlights = opts.highlights

  // Se não vieram notas no opts (ex: detectado via Service Worker antes da checagem json),
  // tenta consultar o histórico estático ou busca assíncrona do /version.json
  if (!detectedHighlights.length && targetVer) {
    const notasEstaticas: ItemHistoricoVersao | undefined = obterNotasVersao(targetVer)
    if (notasEstaticas) {
      if (!detectedTitle && notasEstaticas.title) detectedTitle = notasEstaticas.title
      if (!detectedSummary && notasEstaticas.summary) detectedSummary = notasEstaticas.summary
      if (notasEstaticas.highlights && notasEstaticas.highlights.length > 0) {
        detectedHighlights = notasEstaticas.highlights
      }
    }
  }

  const state: AppUpdateState = {
    hasUpdate: true,
    latestVersion: detectedVersion || opts?.version,
    currentVersion: APP_VERSION,
    reason: opts?.reason || (waitingServiceWorker ? 'sw' : 'version_check'),
    title: detectedTitle || undefined,
    summary: detectedSummary || undefined,
    highlights: detectedHighlights.length > 0 ? detectedHighlights : undefined,
  }

  updateListeners.forEach((fn) => {
    try {
      fn(state)
    } catch (err) {
      console.warn('[Update] Erro no listener de atualização:', err)
    }
  })

  // Se ainda faltam notas detalhadas e foi disparado via SW sem versão ou dados, busca /version.json
  if ((!detectedHighlights.length || !detectedVersion) && typeof window !== 'undefined') {
    fetchVersaoJsonSilencioso()
  }
}

async function fetchVersaoJsonSilencioso() {
  try {
    const res = await fetch(`/version.json?_t=${Date.now()}`, {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
      },
    })
    if (!res.ok) return
    const data = (await res.json()) as VersaoInfo
    if (data?.version) {
      const vRemota = data.version.trim()
      let mudou = false
      if (!detectedVersion || isNewerVersion(vRemota, detectedVersion)) {
        detectedVersion = vRemota
        mudou = true
      }
      if (data.title && !detectedTitle) {
        detectedTitle = data.title
        mudou = true
      }
      if (data.summary && !detectedSummary) {
        detectedSummary = data.summary
        mudou = true
      }
      if (Array.isArray(data.highlights) && data.highlights.length > 0) {
        detectedHighlights = data.highlights
        mudou = true
      }

      if (mudou && hasUpdateDetected) {
        const state: AppUpdateState = {
          hasUpdate: true,
          latestVersion: detectedVersion,
          currentVersion: APP_VERSION,
          reason: waitingServiceWorker ? 'sw' : 'version_check',
          title: detectedTitle || undefined,
          summary: detectedSummary || undefined,
          highlights: detectedHighlights.length > 0 ? detectedHighlights : undefined,
        }
        updateListeners.forEach((fn) => {
          try {
            fn(state)
          } catch {
            // ignora
          }
        })
      }
    }
  } catch {
    // ignora falha de rede
  }
}

// Limpeza de cache pós-atualização bem-sucedida: se a versão em execução já alcançou a aplicada, limpa chaves temporárias
if (typeof window !== 'undefined') {
  try {
    const applied = localStorage.getItem(STORAGE_KEY_APPLIED)
    if (applied && compareSemver(APP_VERSION, applied) >= 0) {
      localStorage.removeItem(STORAGE_KEY_APPLIED)
      localStorage.removeItem(STORAGE_KEY_ATTEMPT_TIME)
    }
  } catch {
    // ignora
  }
}

/**
 * Aplica a nova versão de forma confiável e robusta:
 * 1. Registra no localStorage a versão que o usuário aceitou atualizar e o timestamp (proteção anti-loop)
 * 2. Envia SKIP_WAITING para o Service Worker ativo ou em espera
 * 3. Se houver registration, desregistra ou força update para não servir index.html antigo
 * 4. Limpa todos os caches (window.caches)
 * 5. Força reload com cache-busting (?v_upd=TIMESTAMP)
 */
export async function aplicarAtualizacao() {
  if (isApplyingUpdate) return
  isApplyingUpdate = true

  console.log('[Update] Aplicando atualização para nova versão...')

  const targetVer = detectedVersion || APP_VERSION

  // 1. Armazena a versão aceita e timestamp para que, mesmo se o reload vier com cache antigo, não fique em loop
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_APPLIED, targetVer)
      localStorage.setItem(STORAGE_KEY_ATTEMPT_TIME, Date.now().toString())
    }
  } catch (err) {
    console.debug('[Update] Falha ao gravar no localStorage:', err)
  }

  // 2. Comunicar com Service Worker para ativar imediatamente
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

  // 3. Limpar caches do navegador (window.caches)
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
      console.log('[Update] Caches locais limpos com sucesso.')
    }
  } catch (err) {
    console.warn('[Update] Erro ao limpar caches:', err)
  }

  // 4. Se a versão continuar presa por SW antigo, tentar unregister para garantir novo fetch do bundle
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations()
      for (const reg of registrations) {
        if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' })
        if (reg.active) reg.active.postMessage({ type: 'SKIP_WAITING' })
      }
    }
  } catch (err) {
    console.debug('[Update] Falha no ciclo complementar de SW:', err)
  }

  // 5. Força reload com cache busting na URL para que o navegador busque o HTML e bundles atualizados
  setTimeout(() => {
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('v_upd', Date.now().toString())
      window.location.replace(url.toString())
    } catch {
      window.location.reload()
    }
  }, 200)
}

// Inicia verificação periódica leve de versão (/version.json)
export function iniciarVerificacaoVersao() {
  if (typeof window === 'undefined') return

  const checar = async () => {
    try {
      // Busca o version.json com timestamp e headers agressivos de bypass de cache
      const res = await fetch(`/version.json?_t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
        },
      })
      if (!res.ok) return
      const data = (await res.json()) as VersaoInfo
      const remoteVersion = data?.version
      if (remoteVersion && typeof remoteVersion === 'string') {
        const currentVersion = APP_VERSION
        // Compara com semver: só notifica se remoteVersion for estritamente MAIOR que currentVersion
        if (isNewerVersion(remoteVersion, currentVersion)) {
          console.log(
            `[Update] Nova versão identificada: ${remoteVersion} (atual em execução: ${currentVersion})`,
          )
          notifyUpdateAvailable({
            version: remoteVersion.trim(),
            reason: 'version_check',
            title: data.title,
            summary: data.summary,
            highlights: data.highlights,
          })
        }
      }
    } catch {
      // Silencioso em caso de offline ou falha transitória
    }
  }

  // Executa checagem inicial após 3 segundos do carregamento da aplicação
  setTimeout(checar, 3000)

  // Checa periodicamente a cada 15 minutos
  setInterval(checar, 15 * 60 * 1000)

  // Checa quando o app volta para foco/visibilidade (usuário volta ao app)
  window.addEventListener('focus', () => {
    checar()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checar()
    }
  })
}
