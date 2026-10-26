// Registro do Service Worker e gerenciamento de ciclo de vida do PWA AltGruas Control

export interface RegisterPWAOptions {
  onNeedRefresh?: () => void
  onOfflineReady?: () => void
}

import { notifyUpdateAvailable, aplicarAtualizacao } from './services/appUpdateService'

export function registerServiceWorker(options: RegisterPWAOptions = {}) {
  // Apenas registrar em ambientes com suporte e fora de iframes/incompatíveis
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return
  }

  // Registrar ao carregar a janela para não atrasar métricas de LCP/FCP
  window.addEventListener('load', () => {
    // Incrementa versão da URL do SW para garantir detecção pelo navegador
    const swUrl = '/sw.js?v=104'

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
  })
}

// Força a ativação do worker em espera e recarrega de forma resiliente
export function skipWaitingAndReload() {
  aplicarAtualizacao()
}
