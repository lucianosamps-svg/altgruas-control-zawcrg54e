// Gerenciamento e detecção de atualizações do AltGruas Control
// Suporta detecção via Service Worker (PWA) e via verificação periódica de /version.json com cache busting
import { APP_VERSION } from '@/config/version'

export interface AppUpdateState {
  hasUpdate: boolean
  latestVersion?: string
  currentVersion: string
  reason?: 'sw' | 'version_check'
}

type UpdateListener = (state: AppUpdateState) => void

let updateListeners: Set<UpdateListener> = new Set()
let waitingServiceWorker: ServiceWorker | null = null
let hasUpdateDetected = false
let detectedVersion = ''

export function subscribeAppUpdate(listener: UpdateListener): () => void {
  updateListeners.add(listener)
  if (hasUpdateDetected) {
    listener({
      hasUpdate: true,
      latestVersion: detectedVersion || undefined,
      currentVersion: APP_VERSION,
      reason: waitingServiceWorker ? 'sw' : 'version_check',
    })
  }
  return () => {
    updateListeners.delete(listener)
  }
}

export function notifyUpdateAvailable(opts?: {
  version?: string
  worker?: ServiceWorker
  reason?: 'sw' | 'version_check'
}) {
  hasUpdateDetected = true
  if (opts?.worker) {
    waitingServiceWorker = opts.worker
  }
  if (opts?.version) {
    detectedVersion = opts.version
  }
  const state: AppUpdateState = {
    hasUpdate: true,
    latestVersion: detectedVersion || opts?.version,
    currentVersion: APP_VERSION,
    reason: opts?.reason || (waitingServiceWorker ? 'sw' : 'version_check'),
  }
  updateListeners.forEach((fn) => {
    try {
      fn(state)
    } catch (err) {
      console.warn('[Update] Erro no listener de atualização:', err)
    }
  })
}

// Aplica a nova versão de forma confiável (limpa caches legados e força recarga com cache busting)
export async function aplicarAtualizacao() {
  console.log('[Update] Aplicando atualização para nova versão...')

  // 1. Se houver worker aguardando, envia mensagem de SKIP_WAITING
  try {
    if (waitingServiceWorker) {
      waitingServiceWorker.postMessage({ type: 'SKIP_WAITING' })
    } else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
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
    console.warn('[Update] Erro ao comunicar com Service Worker:', err)
  }

  // 2. Limpar caches do navegador com segurança para garantir busca dos novos bundles
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cacheKeys = await window.caches.keys()
      await Promise.all(
        cacheKeys.map((k) => {
          // Mantém dados estritamente necessários ou limpa caches de rotas/assets
          return window.caches.delete(k)
        }),
      )
    }
  } catch (err) {
    console.warn('[Update] Erro ao limpar caches:', err)
  }

  // 3. Força reload com cache busting na URL para que o navegador busque o index.html novo
  setTimeout(() => {
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('v_refresh', Date.now().toString())
      window.location.replace(url.toString())
    } catch {
      window.location.reload()
    }
  }, 150)
}

// Inicia verificação periódica leve de versão (/version.json)
export function iniciarVerificacaoVersao() {
  if (typeof window === 'undefined') return

  const checar = async () => {
    try {
      // Busca o version.json com cache busting para bypassar proxies e caches
      const res = await fetch(`/version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
        },
      })
      if (!res.ok) return
      const data = await res.json()
      const remoteVersion = data?.version
      if (remoteVersion && typeof remoteVersion === 'string') {
        const currentVersion = APP_VERSION
        if (remoteVersion.trim() !== currentVersion.trim()) {
          console.log(
            `[Update] Nova versão identificada: ${remoteVersion} (atual: ${currentVersion})`,
          )
          notifyUpdateAvailable({ version: remoteVersion, reason: 'version_check' })
        }
      }
    } catch {
      // Silencioso em caso de offline
    }
  }

  // Executa checagem inicial após 4 segundos do carregamento
  setTimeout(checar, 4000)

  // Checa periodicamente a cada 20 minutos
  setInterval(checar, 20 * 60 * 1000)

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
