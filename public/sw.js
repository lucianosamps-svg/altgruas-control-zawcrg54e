// Service Worker para o PWA AltGruas Control
// Fornece pre-cache dos assets estáticos da aplicação, navegação resiliente e cache seguro
//
// ── VERSIONAMENTO DO CACHE (corrigido em 29/10/2026) ──────────────────────────
// PROBLEMA ANTIGO: o nome do cache era fixo ('altgruas-v118-cache'). Como o
// arquivo sw.js era sempre idêntico entre releases, o navegador fazia a checagem
// de atualização, comparava os bytes, não encontrava diferença e NUNCA instalava
// um service worker novo. No app instalado (aberto pelo ícone) isso significava
// ficar preso na versão antiga indefinidamente.
//
// SOLUÇÃO: a versão vem na própria URL de registro (/sw.js?v=0.0.130). Assim
// 1) a URL muda a cada release → o navegador trata como script novo;
// 2) o nome do cache muda junto → o activate limpa os caches das versões antigas.
// O registro é feito em src/registerSW.ts usando APP_VERSION (0.0.130).
const SW_VERSION = (() => {
  try {
    return new URL(self.location.href).searchParams.get('v') || '0.0.151'
  } catch {
    return '0.0.151'
  }
})()

const CACHE_NAME = `altgruas-${SW_VERSION}-cache`

// Assets críticos pré-cacheados na instalação (apenas ícones e manifest imutáveis)
// NOTA: NÃO pre-cacheamos index.html nem version.json para impedir que o navegador fique preso em versão defasada
const PRECACHE_ASSETS = [
  '/manifest.webmanifest?v=36',
  '/icones-v36/icon-192.png',
  '/icones-v36/icon-512.png',
  '/icones-v36/icon-maskable-192.png',
  '/icones-v36/icon-maskable-512.png',
  '/icones-v36/apple-touch-icon.png',
  '/icones-v36/favicon-32x32.png',
  '/icones-v36/favicon-16x16.png',
  '/icones-v36/favicon.ico',
]

// Instalação do Service Worker
self.addEventListener('install', (event) => {
  // Ativação imediata sem esperar o fechamento de abas antigas
  self.skipWaiting()

  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('[SW] Falha parcial no precache de ícones:', err)
      })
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
              console.log('[SW] Removendo cache legado:', name)
              return caches.delete(name)
            }
          }),
        )
      })
      .then(() => {
        // Assume controle imediato de todos os clientes abertos
        return self.clients.claim()
      })
      .then(() => {
        // Avisa todas as janelas abertas que esta versão assumiu o controle.
        // A página escuta e recarrega uma única vez (ver registerSW.ts).
        return self.clients.matchAll({ type: 'window' }).then((clients) => {
          clients.forEach((client) => {
            client.postMessage({ type: 'SW_ACTIVATED', version: SW_VERSION })
          })
        })
      }),
  )
})

// Permite acionar skipWaiting via mensagem do app cliente ou aplicar atualização
self.addEventListener('message', (event) => {
  if (event.data && (event.data.type === 'SKIP_WAITING' || event.data === 'skipWaiting')) {
    console.log('[SW] Mensagem SKIP_WAITING recebida, ativando imediatamente.')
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
    return
  }

  // 3. Extensões do Chrome ou esquemas não-http/https
  if (!url.protocol.startsWith('http')) {
    return
  }

  // 4. CRÍTICO: version.json SEMPRE passa direto para a rede (NO-CACHE)
  // Nunca deve ser servido pelo cache do SW para que a detecção de versão seja fidedigna
  if (url.pathname === '/version.json' || url.pathname.endsWith('/version.json')) {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).catch(() => {
        // Offline: não mentimos a versão. Devolvemos vazio para o app não
        // interpretar como "existe versão nova" nem como "está atualizado".
        return new Response(JSON.stringify({ version: '', offline: true }), {
          headers: { 'Content-Type': 'application/json' },
        })
      }),
    )
    return
  }

  // 5. Navegações de página (SPA - rotas como /login, /equipamentos, /obras, /alertas, etc.)
  // Estratégia: Network-First ESTRITO. Busca sempre a rede para obter o index.html mais recente
  // que aponta para os novos hashes de bundle JS gerados pelo build.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          // Se obteve com sucesso, armazena apenas como fallback offline
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone()
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone)
            })
          }
          return networkResponse
        })
        .catch(async () => {
          // Falha na rede (offline) -> recorre ao cache local ou página amigável offline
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

  // 6. Assets estáticos com hash gerados pelo Vite (/assets/*) ou imagens
  // ATENÇÃO: Se um chunk foi substituído no servidor em uma nova release e o cliente tenta carregá-lo
  // dinamicamente (ex: pdf.worker-*.mjs ou lazy routes), a estratégia Network-First com fallback para cache
  // evita que o SW sirva 404 antigo do cache ou trave módulos dinâmicos não cacheados.
  const isHashedAsset = url.pathname.includes('/assets/')
  const isStaticImage =
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.ico') ||
    url.pathname.endsWith('.webp')

  if (isHashedAsset || isStaticImage) {
    // Para assets com hash e imagens: tenta a rede primeiro; se der erro (offline ou timeout), recorre ao cache.
    // Isso garante que se houver deploy recente, o browser obtém o chunk novo imediatamente.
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
          const cached = await caches.match(request)
          if (cached) return cached
          throw new Error('[SW] Asset não disponível offline: ' + request.url)
        }),
    )
    return
  }

  // 7. Demais requisições (scripts sem hash, styles, fonts): Network-First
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
      .catch(() => caches.match(request)),
  )
})
