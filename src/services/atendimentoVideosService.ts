// Módulo ATENDIMENTO DE CAMPO — vídeo da galeria
//
// Terceiro caminho de evidência de campo (ao lado de foto da câmera e foto da
// galeria): o técnico escolhe um vídeo na galeria do celular e ele é anexado ao
// registro/atendimento com o MESMO tratamento de prova das fotos — data/hora e
// geolocalização do momento do registro.
//
// O vídeo NÃO é comprimido (não há transcodificação no navegador): o arquivo
// original vai para o bucket `fotos` do Supabase Storage e a URL pública é o que
// entra no JSONB de fotos do agendamento/evento. O bucket aceita vídeo (mp4,
// mov, webm, 3gpp) com limite de 100 MB por arquivo.
//
// Estrutura de vídeo compartilhada: o objeto EventoFoto do projeto continua
// sendo o recipiente — adicionamos campos Opcionais `tipoMidia: 'video'`,
// `nomeArquivo`, `tamanhoBytes` e `duracaoSegundos`. Componentes que não os
// conhecem seguem tratando cada item como foto; quem renderiza vídeo checa
// `tipoMidia` e usa <video>.
import { supabase } from '@/lib/supabase/client'
import type { EventoFoto } from '@/types/prontuario'
import { formatarBytes } from './formatarBytes'

const BUCKET = 'fotos'

/** Mime types aceitos no input e conferidos antes do upload. */
const MIME_VIDEO = ['video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp']
/** Aceito em fallback quando o celular não informa o type do arquivo. */
const EXTENSOES_VIDEO = /\.(mp4|mov|webm|3gpp|3gp)$/i

/** 100 MB — espelha o limite do bucket `fotos` ajustado para permitir vídeo. */
export const LIMITE_TAMANHO_VIDEO_BYTES = 100 * 1024 * 1024

export function ehArquivoDeVideo(file: File): boolean {
  if (file.type && MIME_VIDEO.includes(file.type)) return true
  return !file.type && EXTENSOES_VIDEO.test(file.name)
}

/**
 * Abre o seletor da GALERIA do celular (sem o atributo capture — nunca abre a
 * câmera) filtrado para vídeo. No desktop abre o seletor de arquivos normal.
 */
export type ModoCapturaVideo = 'galeria'

export function escolherVideo(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'video/*'
    input.multiple = false
    input.style.display = 'none'

    let resolvido = false
    const finalizar = (file: File | null) => {
      if (resolvido) return
      resolvido = true
      document.body.removeChild(input)
      resolve(file)
    }

    input.onchange = () => finalizar(input.files && input.files[0])
    // Se o usuário cancelar, o evento change não dispara em alguns navegadores
    input.addEventListener('cancel', () => finalizar(null))

    document.body.appendChild(input)
    input.click()
  })
}

/** Tenta descobrir a duração do vídeo (não bloqueia o fluxo em caso de erro). */
async function lerDuracao(file: File): Promise<number | undefined> {
  try {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    const duracao = await new Promise<number | undefined>((resolve) => {
      video.onloadedmetadata = () =>
        resolve(Number.isFinite(video.duration) ? video.duration : undefined)
      video.onerror = () => resolve(undefined)
      setTimeout(() => resolve(undefined), 4000)
      video.src = url
    })
    URL.revokeObjectURL(url)
    return duracao ? Math.round(duracao) : undefined
  } catch {
    return undefined
  }
}

export interface ContextoMidia {
  agendamentoId?: string
  legenda?: string
  /** Prova preexistente (sincronização offline): sobrepõe dataHora do upload. */
  dataHora?: string
  local?: string
  latitude?: number
  longitude?: number
}

export interface ResultadoUploadVideo {
  foto: EventoFoto
  aviso?: string
}

/**
 * Sobe um vídeo escolhido na galeria para o bucket `fotos` e devolve o
 * `EventoFoto` com a prova do momento do registro (dataHora/latitude/longitude/local).
 */
export async function uploadVideoAtendimento(
  file: File,
  ctx: ContextoMidia,
): Promise<ResultadoUploadVideo> {
  if (!ehArquivoDeVideo(file)) {
    throw new Error('O arquivo escolhido não é um vídeo.')
  }
  if (file.size > LIMITE_TAMANHO_VIDEO_BYTES) {
    throw new Error(
      `O vídeo tem ${formatarBytes(file.size)} e passa do limite de 100 MB. Encurte o vídeo ou grave em menor resolução.`,
    )
  }

  const agora = new Date()
  const stamp = agora.toISOString().replace(/[:.]/g, '-')
  const nomeOriginal = (file.name || 'video').replace(/\.[^.]+$/, '').slice(0, 40)
  const ext = (file.name.split('.').pop() || 'mp4').toLowerCase().slice(0, 5)
  const pasta = ctx.agendamentoId ? `atendimentos/${ctx.agendamentoId}` : 'eventos'
  const caminho = `${pasta}/${stamp}-${nomeOriginal}.${ext}`

  const client = supabase as any
  const { error: errUpload } = await client.storage.from(BUCKET).upload(caminho, file, {
    contentType: file.type || 'video/mp4',
    upsert: true,
  })

  if (errUpload) {
    console.error('Falha no upload do vídeo para storage:', errUpload)
    throw new Error(
      `Não foi possível enviar o vídeo "${file.name}": ${errUpload.message || 'verifique a conexão e permissões'}`,
    )
  }

  const { data: pub } = client.storage.from(BUCKET).getPublicUrl(caminho)
  const url: string = pub?.publicUrl || ''

  if (!url) {
    throw new Error('Não foi possível obter a URL pública do vídeo enviado.')
  }

  const duracao = await lerDuracao(file)
  const videoId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0
          const v = c === 'x' ? r : (r & 0x3) | 0x8
          return v.toString(16)
        })

  const foto: EventoFoto = {
    id: videoId,
    url,
    legenda: ctx.legenda || '',
    dataHora: ctx.dataHora || agora.toISOString(),
    latitude: ctx.latitude || 0,
    longitude: ctx.longitude || 0,
    local: ctx.local || '',
    tipoMidia: 'video',
    nomeArquivo: file.name,
    tamanhoBytes: file.size,
    duracaoSegundos: duracao,
  }

  return {
    foto,
    aviso: `Vídeo anexado (${formatarBytes(file.size)}) — o envio completo pode demorar em sinal fraco.`,
  }
}
