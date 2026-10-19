// Registro do Service Worker e gerenciamento de ciclo de vida do PWA

export interface RegisterPWAOptions {
  onNeedRefresh?: () => void
  onOfflineReady?: () => void
}

export function registerServiceWorker(options: RegisterPWAOptions = {}) {
  // Apenas registrar em ambientes com suporte e fora de iframes/incompatíveis
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return
  }

  // Registrar ao carregar a janela para não atrasar métricas de LCP/FCP
  window.addEventListener('load', () => {
    const swUrl = '/sw.js?v=36'

    navigator.serviceWorker
      .register(swUrl)
      .then((registration) => {
        console.log('[PWA] Service Worker registrado com sucesso. Escopo:', registration.scope)

        // Verificar atualizações periodicamente (a cada 60 min)
        setInterval(
          () => {
            registration.update().catch((err) => console.debug('[PWA] Checagem de update:', err))
          },
          60 * 60 * 1000,
        )

        // Escuta por nova versão instalando
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing
          if (!installingWorker) return

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                // Nova versão pronta para substituir a atual
                console.log('[PWA] Nova versão disponível!')
                if (options.onNeedRefresh) {
                  options.onNeedRefresh()
                }
              } else {
                // Conteúdo em cache para uso offline
                console.log('[PWA] Conteúdo disponível offline pela primeira vez.')
                if (options.onOfflineReady) {
                  options.onOfflineReady()
                }
              }
            }
          })
        })
      })
      .catch((error) => {
        console.warn('[PWA] Falha ao registrar Service Worker:', error)
      })

    // Recarregar suavemente quando o novo controller assumir
    let refreshing = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true
        // Opcional recarregar ou avisar
      }
    })
  })
}

// Força a ativação do worker em espera
export function skipWaitingAndReload() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg && reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' })
      }
      window.location.reload()
    })
  } else {
    window.location.reload()
  }
}
