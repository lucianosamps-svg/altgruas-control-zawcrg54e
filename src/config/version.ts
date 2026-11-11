// Configuração de versão centralizada do AltGruas Control
//
// FONTE ÚNICA DE VERDADE:
// - src/versao/notas.ts (código TypeScript com histórico e notas em português)
// - public/version.json (servido estaticamente para checagem remota sem recarregar bundles)
//
// Ao publicar uma nova versão:
// 1. Atualize src/versao/notas.ts (VERSAO_ATUAL e HISTORICO_NOTAS_VERSAO).
// 2. Atualize public/version.json com a nova versão, título, resumo, destaques e histórico.
// 3. Atualize package.json ("version").
import versionInfo from '../../public/version.json'
import {
  VERSAO_ATUAL,
  HISTORICO_NOTAS_VERSAO,
  obterNotasVersaoAtual,
  type NotaVersao,
} from '@/versao/notas'

export interface ItemHistoricoVersao {
  version: string
  date?: string
  title?: string
  summary?: string
  highlights?: string[]
}

export interface VersaoInfo {
  version: string
  buildDate?: string
  title?: string
  summary?: string
  highlights?: string[]
  changelog?: string
  history?: ItemHistoricoVersao[]
}

export const APP_VERSION_INFO: VersaoInfo = versionInfo as VersaoInfo

// Prioriza VERSAO_ATUAL de src/versao/notas.ts para garantir alinhamento perfeito
export const APP_VERSION = VERSAO_ATUAL || APP_VERSION_INFO.version
export const APP_BUILD_DATE = APP_VERSION_INFO.buildDate || '10/11/2026'
export const APP_TITLE = 'AltGruas Control'

const notaAtual = obterNotasVersaoAtual(APP_VERSION)
export const APP_VERSION_HIGHLIGHTS = notaAtual?.mudancas || APP_VERSION_INFO.highlights || []
export const APP_VERSION_SUMMARY = notaAtual?.resumo || APP_VERSION_INFO.summary || ''
export const APP_VERSION_CHANGELOG = APP_VERSION_INFO.changelog || ''

// Combina histórico de notas em TS com o json se necessário
export const APP_VERSION_HISTORY: ItemHistoricoVersao[] = HISTORICO_NOTAS_VERSAO.map(
  (n: NotaVersao) => ({
    version: n.versao,
    date: n.data,
    title: n.titulo,
    summary: n.resumo,
    highlights: n.mudancas,
  }),
)

/**
 * Busca as notas de uma versão específica no histórico cadastrado
 */
export function obterNotasVersao(versaoDesejada?: string): ItemHistoricoVersao | undefined {
  if (!versaoDesejada) return undefined
  const vLimpa = versaoDesejada.replace(/^v/i, '').trim()
  return APP_VERSION_HISTORY.find((item) => item.version.replace(/^v/i, '').trim() === vLimpa)
}
