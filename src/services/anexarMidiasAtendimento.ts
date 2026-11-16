// Anexar fotos/vídeos a um atendimento JÁ CONCLUÍDO — sem refazer o relatório.
// Mesma via do fluxo novo (uploadFotoAtendimento / uploadVideoAtendimento →
// bucket "fotos", URL pública gravada no jsonb). Faz MERGE: as mídias novas
// entram junto das antigas, nunca apagam nem sobrescrevem o que já existia.
// Registros legados (base64/string) continuam visíveis via normalizarFotos().
//
// SEPARAÇÃO UPLOAD x GRAVAÇÃO: o seletor de arquivos abre UMA única vez e cada
// arquivo sobe UMA única vez para o bucket. Depois do upload, o resultado é
// aplicado (merge) em todos os alvos informados — agendamento e relatório
// vinculado — numa única passada. Nunca chamar a função uma vez por alvo.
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

export interface AlvoAnexoMidiaRef {
  alvo: AlvoAnexoMidia
  idAlvo: string
}

/** Lê o jsonb fotos atual, já normalizado (aceita legado base64/string). */
async function lerFotosAtuais(alvo: AlvoAnexoMidia, id: string): Promise<EventoFoto[]> {
  const client = supabase as any
  const tabela = alvo === 'relatorio' ? 'relatorios_atendimento' : 'agendamentos'
  const { data, error } = await client.from(tabela).select('fotos').eq('id', id).maybeSingle()
  if (error) throw new Error('Não foi possível ler as fotos atuais do atendimento.')
  return normalizarFotos(data?.fotos ?? null)
}

/** URL estável de uma foto, para comparar duplicatas (jsonb legado ou novo). */
function chaveUrl(f: EventoFoto): string {
  return (f.url || '').trim()
}

/**
 * Faz o merge no banco: antigas + novas (UPDATE numa linha, sem apagar nada).
 * A mesma URL nunca entra duas vezes na galeria: mídia que já existe no alvo
 * (legado string/URL ou objeto) é ignorada, mesmo se a URL vier de outro alvo.
 */
async function mesclarFotos(
  alvo: AlvoAnexoMidia,
  id: string,
  novas: EventoFoto[],
): Promise<number> {
  if (novas.length === 0) return 0
  const client = supabase as any
  const tabela = alvo === 'relatorio' ? 'relatorios_atendimento' : 'agendamentos'

  const atuais = await lerFotosAtuais(alvo, id)
  const urlsExistentes = new Set(atuais.map(chaveUrl).filter(Boolean))
  const novasDeVerdade = novas.filter((f) => {
    const url = chaveUrl(f)
    if (!url || urlsExistentes.has(url)) return false
    urlsExistentes.add(url)
    return true
  })
  if (novasDeVerdade.length === 0) return 0

  const mescladas = [...atuais, ...novasDeVerdade]

  const patch: Record<string, unknown> = { fotos: mescladas }
  if (alvo === 'relatorio') {
    // Mantém o contador de evidências coerente com o jsonb.
    patch.qtd_fotos = mescladas.length
  }

  const { error } = await client.from(tabela).update(patch).eq('id', id)
  if (error) throw new Error('Não foi possível salvar as mídias no atendimento.')
  return novasDeVerdade.length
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
 * Anexa mídias a um atendimento concluído com UM único seletor e UM único
 * upload por arquivo, aplicando o merge em TODOS os alvos de uma vez.
 * @param modo 'camera' | 'galeria' | 'video'
 * @param alvos lista de alvos (agendamento e/ou relatório vinculado)
 */
export async function anexarMidiasAoAtendimento(opcoes: {
  alvos: AlvoAnexoMidiaRef[]
  idAgendamento: string
  modo: ModoCapturaFoto | 'video'
  legenda?: string
  anexadoPorNome?: string
}): Promise<{ adicionadas: number; avisos: string[] }> {
  const { alvos, idAgendamento, modo } = opcoes
  const avisos: string[] = []
  if (alvos.length === 0) return { adicionadas: 0, avisos }

  // ── FASE 1 · UPLOAD: seletor abre uma única vez, cada arquivo sobe uma vez. ──
  const ctx = await contextoDoAgendamento(idAgendamento)
  const novas: EventoFoto[] = []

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

  // ── FASE 2 · MERGE: mesmo resultado aplicado em todos os alvos, sem re-upload. ──
  let adicionadas = 0
  for (const { alvo, idAlvo } of alvos) {
    adicionadas += await mesclarFotos(alvo, idAlvo, novas)
  }

  return { adicionadas, avisos }
}

/**
 * Quem pode anexar em atendimento concluído: SOMENTE o admin.
 *
 * REGRA GERAL PÓS-CONCLUSÃO (v0.0.221): toda alteração em atendimento/relatório
 * já concluído é exclusiva do admin — gestor, técnico participante e lado
 * cliente (representante legal) apenas visualizam. A assinatura mantém os
 * parâmetros antigos para não quebrar chamadas existentes; isGestor e os dados
 * do técnico são ignorados de propósito.
 */
export function podeAnexarMidiasConcluido(opcoes: {
  isAdmin: boolean
  isGestor?: boolean
  usuarioId?: string | null
  ag?: { tecnicoId?: string | null; tecnicosIds?: string[] | null } | null
}): boolean {
  return !!opcoes?.isAdmin
}
