// Registro do Service Worker e gerenciamento de ciclo de vida do PWA AltGruas Control
//
// ── CORREÇÃO 29/10/2026: app instalado não atualizava ─────────────────────────
// O registro usava uma URL fixa '/sw.js?v=111'. Como o sw.js era sempre idêntico
// entre releases, o navegador comparava os bytes, não encontrava mudança e nunca
// instalava um service worker novo. Resultado: quem abria o app pelo ícone (PWA
// instalado) ficava preso na versão antiga.
//
// AGORA a URL de registro carrega a versão do app (/sw.js?v=<APP_VERSION>).
// A cada release a URL muda → o navegador busca e instala o novo worker.
// O próprio sw.js lê esse ?v= e usa no nome do cache, então o activate limpa
// os caches antigos automaticamente.
import { APP_VERSION } from './config/version'
import { notifyUpdateAvailable, aplicarAtualizacao } from './services/appUpdateService'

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
    // A versão na URL é o que força o navegador a ver o sw.js como novo script
    const swUrl = `/sw.js?v=${encodeURIComponent(APP_VERSION)}`

    navigator.serviceWorker
      .register(swUrl)
      .then((registration) => {
        console.log('[PWA] Service Worker registrado. Escopo:', registration.scope)

        // Se já houver um worker esperando ativação, avisa imediatamente
        if (registration.waiting && navigator.serviceWorker.controller) {
          console.log('[PWA] Worker em espera já detectado.')
          notifyUpdateAvailable({ worker: registration.waiting, reason: 'sw' })
          if (options.onNeedRefresh) {
            options.onNeedRefresh()
          }
        }

        // Verificar atualizações do SW periodicamente (a cada 15 min e ao focar a aba)
        const checkUpdate = () => {
          registration.update().catch((err) => console.debug('[PWA] Checagem de update:', err))
        }

        setInterval(checkUpdate, 15 * 60 * 1000)
        window.addEventListener('focus', checkUpdate)
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') checkUpdate()
        })

        // Escuta por nova versão instalando
        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing
          if (!installingWorker) return

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed') {
              if (navigator.serviceWorker.controller) {
                // Nova versão pronta para substituir a atual
                console.log('[PWA] Nova versão instalada e aguardando ativação.')
                notifyUpdateAvailable({ worker: installingWorker, reason: 'sw' })
                if (options.onNeedRefresh) {
                  options.onNeedRefresh()
                }
              } else {
                // Conteúdo em cache para uso offline pela primeira vez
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

    // Escuta mudanças de controlador (quando novo SW ativa com skipWaiting)
    let refreshing = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true
        console.log('[PWA] Controller mudou: nova versão assumiu o controle.')
      }
    })

    // O sw.js avisa quando uma versão nova assume o controle.
    // Recarrega UMA única vez, para o app instalado sair da versão antiga sem
    // o usuário precisar fechar e abrir. Guarda em sessionStorage para não
    // entrar em loop de reload caso o worker ative repetidamente.
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'SW_ACTIVATED') {
        const versaoAtiva = String(event.data.version || '')
        // Se a versão ativada é diferente da versão atualmente executada pelo bundle carregado
        if (!versaoAtiva || versaoAtiva === APP_VERSION) return

        const jaRecarregou = sessionStorage.getItem('altgruas_sw_reloaded_for')
        if (jaRecarregou === versaoAtiva) return

        try {
          sessionStorage.setItem('altgruas_sw_reloaded_for', versaoAtiva)
        } catch {
          // sessionStorage indisponível: segue para o reload
        }
        console.log('[PWA] Nova versão ativa (' + versaoAtiva + '). Recarregando...')
        window.location.reload()
      }
    })
  })
}

// Força a ativação do worker em espera e recarrega de forma resiliente
export function skipWaitingAndReload() {
  aplicarAtualizacao()
}
