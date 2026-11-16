// Anexar fotos/vídeos a um atendimento JÁ CONCLUÍDO — sem refazer o relatório.
// Mesma via do fluxo novo (uploadFotoAtendimento / uploadVideoAtendimento →
// bucket "fotos", URL pública gravada no jsonb). Faz MERGE: as mídias novas
// entram junto das antigas, nunca apagam nem sobrescrevem o que já existia.
// Registros legados (base64/string) continuam visíveis via normalizarFotos().
import { supabase } from '@/lib/supabase/client'
import type { EventoFoto } from '@/types/prontuario'
import { normalizarFotos } from '@/types/rastreabilidade'
import {
  uploadFotoAtendimento,
  escolherFotos,
  type ModoCapturaFoto,
} from '@/services/atendimentoFotosService'
import { uploadVideoAtendimento, escolherVideo } from '@/services/atendimentoVideosService'
import { carregarAgendamento } from '@/services/atendimentoService'

export type AlvoAnexoMidia = 'agendamento' | 'relatorio'

/** Lê o jsonb fotos atual, já normalizado (aceita legado base64/string). */
async function lerFotosAtuais(alvo: AlvoAnexoMidia, id: string): Promise<EventoFoto[]> {
  const client = supabase as any
  const tabela = alvo === 'relatorio' ? 'relatorios_atendimento' : 'agendamentos'
  const { data, error } = await client.from(tabela).select('fotos').eq('id', id).maybeSingle()
  if (error) throw new Error('Não foi possível ler as fotos atuais do atendimento.')
  return normalizarFotos(data?.fotos ?? null)
}

/** Faz o merge no banco: antigas + novas (UPDATE numa linha, sem apagar nada). */
async function mesclarFotos(alvo: AlvoAnexoMidia, id: string, novas: EventoFoto[]): Promise<void> {
  if (novas.length === 0) return
  const client = supabase as any
  const tabela = alvo === 'relatorio' ? 'relatorios_atendimento' : 'agendamentos'

  const atuais = await lerFotosAtuais(alvo, id)
  const mescladas = [...atuais, ...novas]

  const patch: Record<string, unknown> = { fotos: mescladas }
  if (alvo === 'relatorio') {
    // Mantém o contador de evidências coerente com o jsonb.
    patch.qtd_fotos = mescladas.length
  }

  const { error } = await client.from(tabela).update(patch).eq('id', id)
  if (error) throw new Error('Não foi possível salvar as mídias no atendimento.')
}

/** Contexto (obra/geolocalização) do agendamento, para preencher as mídias. */
async function contextoDoAgendamento(idAgendamento: string) {
  const ag = await carregarAgendamento(idAgendamento).catch(() => null)
  return {
    local: ag?.obraNome || '',
    latitude: ag?.checkin?.latitude,
    longitude: ag?.checkin?.longitude,
  }
}

/**
 * Abre o seletor, faz upload ao bucket "fotos" e grava MERGE no atendimento.
 * @param modo 'camera' | 'galeria' | 'video'
 */
export async function anexarMidiasAoAtendimento(opcoes: {
  alvo: AlvoAnexoMidia
  idAlvo: string
  idAgendamento: string
  modo: ModoCapturaFoto | 'video'
  legenda?: string
  anexadoPorNome?: string
}): Promise<{ adicionadas: number; avisos: string[] }> {
  const { alvo, idAlvo, idAgendamento, modo } = opcoes
  const avisos: string[] = []
  const novas: EventoFoto[] = []
  const ctx = await contextoDoAgendamento(idAgendamento)

  if (modo === 'video') {
    const arquivo = await escolherVideo()
    if (!arquivo) return { adicionadas: 0, avisos }
    const { foto, aviso } = await uploadVideoAtendimento(arquivo, {
      agendamentoId: idAgendamento,
      legenda: opcoes.legenda?.trim() || `Vídeo anexado depois (${arquivo.name})`,
      local: ctx.local,
      latitude: ctx.latitude,
      longitude: ctx.longitude,
    })
    if (aviso) avisos.push(aviso)
    novas.push(foto)
  } else {
    const arquivos = await escolherFotos(10, modo)
    if (arquivos.length === 0) return { adicionadas: 0, avisos }
    for (const arquivo of arquivos) {
      const { foto, aviso } = await uploadFotoAtendimento(arquivo, {
        agendamentoId: idAgendamento,
        legenda: opcoes.legenda?.trim() || `Foto anexada depois (${arquivo.name})`,
        local: ctx.local,
        latitude: ctx.latitude,
        longitude: ctx.longitude,
      })
      if (aviso) avisos.push(aviso)
      novas.push(foto)
    }
  }

  // Marca as mídias como anexadas depois da conclusão (aparece no PDF/galeria).
  novas.forEach((f) => {
    f.anexadoDepois = true
    f.anexadoPorNome = opcoes.anexadoPorNome
  })

  await mesclarFotos(alvo, idAlvo, novas)
  return { adicionadas: novas.length, avisos }
}

/** Quem pode anexar em atendimento concluído: lado AltGruas (admin/gestor) ou o técnico que participou. */
export function podeAnexarMidiasConcluido(opcoes: {
  isAdmin: boolean
  isGestor: boolean
  usuarioId?: string | null
  ag: { tecnicoId?: string | null; tecnicosIds?: string[] | null } | null
}): boolean {
  if (opcoes.isAdmin || opcoes.isGestor) return true
  if (!opcoes.usuarioId || !opcoes.ag) return false
  return (
    opcoes.ag.tecnicoId === opcoes.usuarioId ||
    (Array.isArray(opcoes.ag.tecnicosIds) && opcoes.ag.tecnicosIds.includes(opcoes.usuarioId))
  )
}
