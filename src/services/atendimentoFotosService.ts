// Módulo ATENDIMENTO DE CAMPO — fotos
//
// Duas vias de captura:
//   1. Câmera/galeria do celular  → <input type="file" accept="image/*" capture="environment">
//   2. URL externa (quando a foto já está num Drive/WhatsApp Web)
//
// O arquivo escolhido é redimensionado no próprio dispositivo (máx. 1600px no
// maior lado, JPEG 82%) antes do upload — foto de celular moderno sai com 4-8 MB
// e isso estoura o tempo de envio em obra com sinal ruim. Depois sobe para o
// bucket público `fotos` do Supabase Storage e a URL pública é o que vai para o
// JSONB `fotos` do agendamento/relatório.
import { supabase } from '@/lib/supabase/client'
import type { EventoFoto } from '@/types/prontuario'
import { formatarBytes } from './formatarBytes'

const BUCKET = 'fotos'
const MAX_LADO = 1600
const QUALIDADE = 0.82

export interface ResultadoUploadFoto {
  foto: EventoFoto
  aviso?: string
}

/** Lê o arquivo, corrige a orientação EXIF via canvas e devolve um Blob JPEG menor. */
export async function comprimirImagem(
  file: File,
  maxLado = MAX_LADO,
  qualidade = QUALIDADE,
): Promise<Blob> {
  // Se não for imagem, devolve como está (o upload falhará com erro claro)
  if (!file.type.startsWith('image/')) return file

  const bitmap = await criarBitmap(file)
  const { width, height } = bitmap
  const escala = Math.min(1, maxLado / Math.max(width, height))
  const w = Math.round(width * escala)
  const h = Math.round(height * escala)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return file
  ctx.drawImage(bitmap as CanvasImageSource, 0, 0, w, h)

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', qualidade),
  )
  return blob || file
}

/** createImageBitmap com fallback para <img> em navegadores antigos (Safari < 15) */
async function criarBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file)
    } catch {
      /* cai no fallback */
    }
  }
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Não foi possível ler a imagem.'))
    }
    img.src = url
  })
}

/**
 * Sobe uma foto do atendimento.
 * @param file   arquivo vindo do input de câmera/galeria
 * @param ctx    dados do atendimento (obra/equipamento) usados no nome do arquivo
 */
export async function uploadFotoAtendimento(
  file: File,
  ctx: {
    agendamentoId: string
    legenda?: string
    local?: string
    latitude?: number
    longitude?: number
  },
): Promise<ResultadoUploadFoto> {
  const agora = new Date()
  const blob = await comprimirImagem(file)

  const ext = 'jpg'
  const stamp = agora.toISOString().replace(/[:.]/g, '-')
  const nomeOriginal = (file.name || 'foto').replace(/\.[^.]+$/, '').slice(0, 40)
  const caminho = `atendimentos/${ctx.agendamentoId}/${stamp}-${nomeOriginal}.${ext}`

  const client = supabase as any
  const { error: errUpload } = await client.storage.from(BUCKET).upload(caminho, blob, {
    contentType: 'image/jpeg',
    upsert: true,
  })

  if (errUpload) {
    console.error('Falha no upload da foto:', errUpload)
    throw new Error(
      `Não foi possível enviar a foto "${file.name}": ${errUpload.message || 'verifique a conexão'}`,
    )
  }

  const { data: pub } = client.storage.from(BUCKET).getPublicUrl(caminho)
  const url: string = pub?.publicUrl || ''

  // Se o arquivo subiu mas a URL pública não veio, isso é erro de configuração do
  // bucket (público/RLS). Falhar aqui, alto, é melhor que gravar foto sem URL.
  if (!url) {
    throw new Error(
      `A foto "${file.name}" subiu mas não recebeu URL pública. Verifique se o bucket "${BUCKET}" está público.`,
    )
  }

  const fotoId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0
          const v = c === 'x' ? r : (r & 0x3) | 0x8
          return v.toString(16)
        })

  const foto: EventoFoto = {
    id: fotoId,
    url,
    legenda: ctx.legenda || '',
    dataHora: agora.toISOString(),
    latitude: ctx.latitude || 0,
    longitude: ctx.longitude || 0,
    local: ctx.local || '',
    tipoMidia: 'foto',
    nomeArquivo: file.name,
    tamanhoBytes: file.size,
  }

  const tamanhoOriginal = file.size
  const tamanhoFinal = blob.size
  const reducao = tamanhoOriginal > 0 ? Math.round((1 - tamanhoFinal / tamanhoOriginal) * 100) : 0

  return {
    foto,
    aviso:
      reducao > 30
        ? `Foto comprimida de ${formatarBytes(tamanhoOriginal)} para ${formatarBytes(tamanhoFinal)} (−${reducao}%)`
        : undefined,
  }
}

/** Upload em lote — usado ao finalizar o atendimento com várias fotos. */
export async function uploadFotosEmLote(
  files: File[],
  ctx: {
    agendamentoId: string
    legenda?: string
    local?: string
    latitude?: number
    longitude?: number
  },
  onProgresso?: (feitas: number, total: number) => void,
): Promise<EventoFoto[]> {
  const resultado: EventoFoto[] = []
  for (let i = 0; i < files.length; i++) {
    try {
      const { foto } = await uploadFotoAtendimento(files[i], {
        agendamentoId: ctx.agendamentoId,
        legenda: ctx.legenda,
        local: ctx.local,
        latitude: ctx.latitude,
        longitude: ctx.longitude,
      })
      resultado.push(foto)
    } catch (err) {
      console.warn('Falha ao enviar uma foto do lote:', err)
    }
    onProgresso?.(i + 1, files.length)
  }
  return resultado
}

/**
 * Abre o seletor de fotos e devolve os arquivos escolhidos.
 *
 * Dois modos:
 *  - 'galeria' (padrão): input SEM o atributo capture — no celular abre o
 *    seletor nativo que permite escolher da galeria/biblioteca de fotos
 *    (e, no iOS/Android, o próprio seletor costuma oferecer "tirar foto").
 *    Era exatamente aqui que o técnico não conseguia puxar fotos da galeria:
 *    o atributo capture="environment" fixo forçava a câmera em todo toque.
 *  - 'camera': input COM capture="environment" — abre a câmera traseira
 *    direto, como antes (fluxo antigo preservado).
 *
 * No desktop os dois abrem o seletor de arquivos normal.
 */
export type ModoCapturaFoto = 'camera' | 'galeria'

export function escolherFotos(
  quantidadeMax = 10,
  modo: ModoCapturaFoto = 'galeria',
): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.multiple = modo === 'galeria' && quantidadeMax > 1
    if (modo === 'camera') {
      input.setAttribute('capture', 'environment')
    }
    input.style.display = 'none'

    let resolvido = false
    const finalizar = (files: File[]) => {
      if (resolvido) return
      resolvido = true
      document.body.removeChild(input)
      resolve(files)
    }

    input.onchange = () => {
      const lista = Array.from(input.files || []).slice(0, quantidadeMax)
      finalizar(lista)
    }
    // Se o usuário cancelar, o evento change não dispara em alguns navegadores
    input.addEventListener('cancel', () => finalizar([]))

    document.body.appendChild(input)
    input.click()
  })
}
