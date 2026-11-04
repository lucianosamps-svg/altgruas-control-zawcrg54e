/**
 * Motor Offline e Sincronização em Segundo Plano (IndexedDB)
 * AltGruas Control — Suporte completo para técnicos de campo sem internet.
 *
 * Funcionalidades:
 * - Armazena eventos e dados na fila local (IndexedDB) quando offline
 * - Armazena imagens tiradas em campo como Blob/DataURL offline
 * - Sincroniza automaticamente quando a conexão retornar (navigator.onLine / evento 'online')
 * - Proteção contra duplicação de registros via UUID consistente
 * - Notificações de status para a UI
 */

import { Evento, EventoFoto } from '@/types/prontuario'
import {
  salvarEvento,
  uploadArquivoSupabase,
  salvarEquipamento,
} from '@/services/prontuarioService'
import { supabase } from '@/lib/supabase/client'
import { uploadVideoAtendimento } from './atendimentoVideosService'

const DB_NAME = 'altgruas_offline_db'
const DB_VERSION = 2
const STORE_PENDENCIAS = 'fila_eventos'
const STORE_CACHE = 'cache_leitura'

export interface PendenciaRegistro {
  id: string // UUID do evento (mantido durante toda a vida)
  evento: Evento
  criadoEm: string
  tentativas: number
  status: 'pendente' | 'sincronizando' | 'erro'
  erroMensagem?: string
  // Imagens locais brutas (Blob ou base64) para upload quando voltar a rede
  fotosLocais?: {
    id: string
    nome: string
    dataUrl: string // base64
    legenda?: string
    dataHora: string
    latitude: number
    longitude: number
    local: string
  }[]
}

/**
 * Atualiza o status e mensagem de erro de uma pendência na fila local
 */
export async function atualizarStatusPendenciaOffline(
  id: string,
  status: 'pendente' | 'sincronizando' | 'erro',
  erroMensagem?: string,
): Promise<void> {
  try {
    const db = await openDB()
    const pendencia = await new Promise<PendenciaRegistro | null>((resolve) => {
      const tx = db.transaction(STORE_PENDENCIAS, 'readonly')
      const store = tx.objectStore(STORE_PENDENCIAS)
      const req = store.get(id)
      req.onsuccess = () => resolve((req.result as PendenciaRegistro) || null)
      req.onerror = () => resolve(null)
    })

    if (!pendencia) return

    pendencia.status = status
    pendencia.tentativas = (pendencia.tentativas || 0) + 1
    if (erroMensagem !== undefined) {
      pendencia.erroMensagem = erroMensagem
    }

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PENDENCIAS, 'readwrite')
      const store = tx.objectStore(STORE_PENDENCIAS)
      const req = store.put(pendencia)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })

    const lista = await obterPendenciasOffline()
    notificarMudancaFila(lista)
  } catch (err) {
    console.warn('Erro ao atualizar status de pendência:', err)
  }
}

// Ouvintes de mudanças na fila (para atualizar contadores na UI)
type FilaListener = (totalPendencias: number, pendencias: PendenciaRegistro[]) => void
const filaListeners: Set<FilaListener> = new Set()

export function subscreverFilaOffline(listener: FilaListener): () => void {
  filaListeners.add(listener)
  // Notifica o estado atual imediatamente
  obterPendenciasOffline()
    .then((lista) => listener(lista.length, lista))
    .catch(() => {})
  return () => {
    filaListeners.delete(listener)
  }
}

function notificarMudancaFila(lista: PendenciaRegistro[]) {
  filaListeners.forEach((fn) => {
    try {
      fn(lista.length, lista)
    } catch (e) {
      console.warn('Erro em listener de fila offline:', e)
    }
  })
}

/**
 * Abre ou cria a base de dados IndexedDB
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB não suportado neste navegador'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE_PENDENCIAS)) {
        db.createObjectStore(STORE_PENDENCIAS, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(STORE_CACHE)) {
        db.createObjectStore(STORE_CACHE, { keyPath: 'chave' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/**
 * Adiciona um evento à fila offline no IndexedDB
 */
export async function enfileirarEventoOffline(
  evento: Evento,
  fotosLocais?: {
    id: string
    nome: string
    dataUrl: string
    legenda?: string
    dataHora: string
    latitude: number
    longitude: number
    local: string
  }[],
): Promise<PendenciaRegistro> {
  const db = await openDB()

  const pendencia: PendenciaRegistro = {
    id: evento.id,
    evento,
    fotosLocais: fotosLocais || [],
    criadoEm: new Date().toISOString(),
    tentativas: 0,
    status: 'pendente',
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PENDENCIAS, 'readwrite')
    const store = tx.objectStore(STORE_PENDENCIAS)
    const req = store.put(pendencia)

    req.onsuccess = async () => {
      const lista = await obterPendenciasOffline()
      notificarMudancaFila(lista)
      resolve(pendencia)
    }
    req.onerror = () => reject(req.error)
  })
}

/**
 * Obtém todas as pendências da fila offline
 */
export async function obterPendenciasOffline(): Promise<PendenciaRegistro[]> {
  try {
    const db = await openDB()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PENDENCIAS, 'readonly')
      const store = tx.objectStore(STORE_PENDENCIAS)
      const req = store.getAll()

      req.onsuccess = () => {
        resolve((req.result as PendenciaRegistro[]) || [])
      }
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    console.warn('Erro ao obter pendências offline:', err)
    return []
  }
}

/**
 * Remove um item da fila após sincronização com sucesso
 */
export async function removerPendenciaOffline(id: string): Promise<void> {
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PENDENCIAS, 'readwrite')
      const store = tx.objectStore(STORE_PENDENCIAS)
      const req = store.delete(id)
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })

    const lista = await obterPendenciasOffline()
    notificarMudancaFila(lista)
  } catch (err) {
    console.warn('Erro ao remover pendência offline:', err)
  }
}

/**
 * Converte base64 dataUrl para File para upload no Supabase Storage
 */
function dataUrlToFile(dataUrl: string, filename: string): File {
  const arr = dataUrl.split(',')
  const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg'
  const bstr = atob(arr[1])
  let n = bstr.length
  const u8arr = new Uint8Array(n)
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n)
  }
  return new File([u8arr], filename, { type: mime })
}

let sincronizandoAgora = false

/**
 * Executa a sincronização de todas as pendências da fila com o Supabase
 */
export async function sincronizarFilaOffline(): Promise<{
  sucessos: number
  falhas: number
  erros: string[]
}> {
  if (sincronizandoAgora) {
    return { sucessos: 0, falhas: 0, erros: [] }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { sucessos: 0, falhas: 0, erros: ['Dispositivo ainda desconectado'] }
  }

  sincronizandoAgora = true
  const erros: string[] = []
  let sucessos = 0
  let falhas = 0

  try {
    const pendencias = await obterPendenciasOffline()
    if (pendencias.length === 0) {
      sincronizandoAgora = false
      return { sucessos: 0, falhas: 0, erros: [] }
    }

    for (const pend of pendencias) {
      try {
        const eventoParaSalvar = { ...pend.evento }
        const fotosFinais: EventoFoto[] = [...(eventoParaSalvar.fotos || [])]

        // 1. Processar upload de fotos locais (se houver)
        if (pend.fotosLocais && pend.fotosLocais.length > 0) {
          for (const fotoLocal of pend.fotosLocais) {
            try {
              // Se já for uma URL externa ou CDN, mantém
              if (
                fotoLocal.dataUrl.startsWith('http://') ||
                fotoLocal.dataUrl.startsWith('https://')
              ) {
                fotosFinais.push({
                  id: fotoLocal.id,
                  url: fotoLocal.dataUrl,
                  legenda: fotoLocal.legenda,
                  dataHora: fotoLocal.dataHora,
                  latitude: fotoLocal.latitude,
                  longitude: fotoLocal.longitude,
                  local: fotoLocal.local,
                })
              } else if (fotoLocal.dataUrl.startsWith('data:')) {
                // Upload para o Supabase Storage
                const ehVideo = (fotoLocal.dataUrl.match(/^data:([^;,]+)/)?.[1] || '').startsWith(
                  'video/',
                )
                const file = dataUrlToFile(
                  fotoLocal.dataUrl,
                  fotoLocal.nome || (ehVideo ? 'video.mp4' : 'foto.jpg'),
                )
                let urlSync = ''
                let erroSync = false
                if (ehVideo) {
                  // Vídeo não é comprimido: sobe o arquivo original direto
                  try {
                    const resVideo = await uploadVideoAtendimento(file, {
                      legenda: fotoLocal.legenda,
                      dataHora: fotoLocal.dataHora,
                      latitude: fotoLocal.latitude,
                      longitude: fotoLocal.longitude,
                      local: fotoLocal.local,
                    })
                    urlSync = resVideo.foto.url
                  } catch (e) {
                    erroSync = true
                    console.warn('Erro no upload de vídeo na sincronização:', e)
                  }
                } else {
                  const { url, error: uploadError } = await uploadArquivoSupabase(file, 'fotos')
                  if (uploadError) {
                    erroSync = true
                  } else {
                    urlSync = url
                  }
                }

                fotosFinais.push({
                  id: fotoLocal.id,
                  url: erroSync ? fotoLocal.dataUrl : urlSync,
                  legenda: fotoLocal.legenda,
                  dataHora: fotoLocal.dataHora,
                  latitude: fotoLocal.latitude,
                  longitude: fotoLocal.longitude,
                  local: fotoLocal.local,
                  ...(ehVideo ? { tipoMidia: 'video' as const } : {}),
                })
              }
            } catch (fotoErr) {
              console.warn('Erro ao processar foto na sincronização:', fotoErr)
            }
          }
        }

        eventoParaSalvar.fotos = fotosFinais

        // 2. REGRA DE CONFLITO DA SINCRONIZAÇÃO OFFLINE:
        // Quando dois registros convergem no mesmo alvo (mesmo equipamento):
        // - O registro mais recente (por data/hora do dispositivo) prevalece para o estado corrente do equipamento.
        // - Nenhum evento existente é apagado: o histórico é sempre preservado (append-only).
        // - Se detectarmos divergência/concorrência com outros registros do mesmo equipamento sincronizados recentemente,
        //   adicionamos uma nota discreta de rastreabilidade ("Registro conciliado após sincronização offline").
        const eqId = eventoParaSalvar.equipamentoId

        if (eqId) {
          try {
            // Verificar eventos existentes do equipamento para checar concorrência/convergência
            const { data: eventosExistentes } = await (supabase as any)
              .from('eventos')
              .select('id, data, created_at, horas_uso')
              .eq('equipamento_id', eqId)
              .order('data', { ascending: false })
              .limit(5)

            // Se houver outro evento concorrente no mesmo equipamento com data próxima ou posterior
            const dataEventoNovo = new Date(eventoParaSalvar.data).getTime()
            const temOutroEventoRecente = (eventosExistentes || []).some(
              (e: any) =>
                e.id !== eventoParaSalvar.id &&
                Math.abs(new Date(e.data).getTime() - dataEventoNovo) <= 24 * 60 * 60 * 1000,
            )

            if (temOutroEventoRecente) {
              const agoraFormatado = new Date().toLocaleString('pt-BR')
              const notaConciliacao = `\n\n[Rastreabilidade NeRo: Registro conciliado após sincronização offline em ${agoraFormatado}. Prevalece o registro mais recente; histórico integral preservado.]`
              if (
                !eventoParaSalvar.descricao?.includes(
                  'Registro conciliado após sincronização offline',
                )
              ) {
                eventoParaSalvar.descricao = `${eventoParaSalvar.descricao || ''}${notaConciliacao}`
              }
            }
          } catch (conflitoErr) {
            console.warn('Aviso na checagem de concorrência offline:', conflitoErr)
          }
        }

        // 3. Salvar evento no Supabase (imutabilidade + append-only com id estável)
        await salvarEvento(eventoParaSalvar)

        // 4. Atualizar estado corrente do equipamento (horímetro/atualização):
        // Prevalece o mais recente por data do evento. Se o evento salvo for o mais recente,
        // seu horímetro define o estado vigente.
        if (eqId) {
          try {
            const { data: eqAtual } = await (supabase as any)
              .from('equipamentos')
              .select('id, horas_uso, updated_at')
              .eq('id', eqId)
              .maybeSingle()

            if (eqAtual) {
              const novoHoras = Number(eventoParaSalvar.horasUso || 0)
              const atualHoras = Number(eqAtual.horas_uso || 0)
              // Prevalece o maior horímetro ou o horímetro mais recente reportado
              if (novoHoras > atualHoras) {
                await (supabase as any)
                  .from('equipamentos')
                  .update({
                    horas_uso: novoHoras,
                    updated_at: new Date().toISOString(),
                  })
                  .eq('id', eqId)
              }
            }
          } catch (eqErr) {
            console.warn('Aviso: atualização de horímetro na sincronização:', eqErr)
          }
        }

        // 5. Remover da fila offline com sucesso
        await removerPendenciaOffline(pend.id)
        sucessos++
      } catch (itemErr: any) {
        falhas++
        const msg = itemErr?.message || 'Falha ao sincronizar registro'
        erros.push(msg)
        console.error('Erro ao sincronizar item offline:', itemErr)
        // Mantém na fila com status de erro e mensagem para nova tentativa automática resiliente
        await atualizarStatusPendenciaOffline(pend.id, 'erro', msg)
      }
    }
  } finally {
    sincronizandoAgora = false
  }

  return { sucessos, falhas, erros }
}

/**
 * Cache de leitura no IndexedDB para resiliência quando abrir offline
 */
export async function salvarCacheLeitura(chave: string, dados: any): Promise<void> {
  try {
    const db = await openDB()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CACHE, 'readwrite')
      const store = tx.objectStore(STORE_CACHE)
      const req = store.put({ chave, dados, atualizadoEm: new Date().toISOString() })
      req.onsuccess = () => resolve()
      req.onerror = () => reject(req.error)
    })
  } catch (err) {
    // Falha silenciosa de cache
  }
}

export async function obterCacheLeitura<T = any>(chave: string): Promise<T | null> {
  try {
    const db = await openDB()
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_CACHE, 'readonly')
      const store = tx.objectStore(STORE_CACHE)
      const req = store.get(chave)
      req.onsuccess = () => {
        resolve(req.result?.dados || null)
      }
      req.onerror = () => resolve(null)
    })
  } catch {
    return null
  }
}

// Inicia listeners automáticos de conexão (quando a rede volta, auto-sync)
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    console.log('[OfflineSync] Conexão detectada! Iniciando sincronização automática...')
    sincronizarFilaOffline()
  })
}
