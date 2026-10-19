// Service Worker para o PWA AltGruas Control
// Fornece pre-cache dos assets da aplicação, navegação resiliente e cache seguro

const CACHE_NAME = 'altgruas-pwa-v35-dedicated-app-icon'

// Assets críticos pre-cacheados na instalação
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/manifest.webmanifest?v=35',
  '/icon-192-v35.png',
  '/icon-512-v35.png',
  '/icon-maskable-192-v35.png',
  '/icon-maskable-512-v35.png',
  '/apple-touch-icon-v35.png',
  '/favicon-32x32-v35.png',
  '/favicon-16x16-v35.png',
  '/favicon-v35.ico',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-192.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
  '/favicon-32x32.png',
  '/favicon-16x16.png',
  '/favicon.ico',
]

// Instalação do Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        return cache.addAll(PRECACHE_ASSETS).catch((err) => {
          console.warn('[SW] Falha parcial no precache:', err)
        })
      })
      .then(() => {
        // Ativa imediatamente a nova versão sem aguardar fechar abas
        return self.skipWaiting()
      }),
  )
})

// Ativação e limpeza de versões antigas de cache
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME) {
              console.log('[SW] Removendo cache antigo:', name)
              return caches.delete(name)
            }
          }),
        )
      })
      .then(() => {
        // Assume controle de todos os clientes abertos imediatamente
        return self.clients.claim()
      }),
  )
})

// Permite acionar skipWaiting via mensagem do app cliente
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

// Estratégia de Fetch
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  // 1. Apenas interceptar requisições GET
  if (request.method !== 'GET') {
    return
  }

  // 2. NUNCA cachear requisições de API (Supabase / REST / GraphQL / backend externo)
  // Dados de conformidade e histórico de campo devem ir SEMPRE à rede direta
  const isApiRequest =
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('supabase') ||
    url.pathname.startsWith('/rest/') ||
    url.pathname.startsWith('/auth/') ||
    url.pathname.startsWith('/storage/v1/') ||
    url.pathname.startsWith('/api/')

  if (isApiRequest) {
    // Pass-through direto para a rede
    return
  }

  // 3. Extensões do Chrome ou esquemas não-http/https
  if (!url.protocol.startsWith('http')) {
    return
  }

  // 4. Navegações de página (SPA - rotas como /equipamentos, /obras, /alertas, etc.)
  // Estratégia: Network-First com fallback para /index.html (para a SPA rotear no cliente)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone)
            })
          }
          return networkResponse
        })
        .catch(async () => {
          // Se estiver offline ou a rede falhar, serve a página do cache
          const cachedNavigate = await caches.match(request)
          if (cachedNavigate) return cachedNavigate

          const cachedIndex = (await caches.match('/')) || (await caches.match('/index.html'))
          if (cachedIndex) return cachedIndex

          return new Response(
            '<!DOCTYPE html><html><head><meta charset="utf-8"><title>AltGruas - Offline</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="font-family:sans-serif;padding:24px;text-align:center;background:#002B49;color:#fff;"><h1 style="color:#EA6A1E;">AltGruas Control</h1><p>Você está desconectado. Conecte-se à internet para sincronizar os dados da obra.</p></body></html>',
            { headers: { 'Content-Type': 'text/html' } },
          )
        }),
    )
    return
  }

  // 5. Assets estáticos versionados (JS / CSS do Vite com hash / fontes / ícones)
  // Estratégia: Stale-While-Revalidate para CSS/JS e Cache-First para imagens estáticas
  const isStaticImage =
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.ico') ||
    url.pathname.endsWith('.webp') ||
    url.pathname.includes('/assets/')

  if (isStaticImage) {
    // Cache-first com fallback para rede e gravação no cache
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone)
            })
          }
          return networkResponse
        })
      }),
    )
    return
  }

  // 6. Demais requisições de assets (JS, CSS, manifests, etc.)
  // Stale-While-Revalidate: retorna rápido do cache se existir, e atualiza em segundo plano
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone)
            })
          }
          return networkResponse
        })
        .catch(() => cachedResponse)

      return cachedResponse || fetchPromise
    }),
  )
})
