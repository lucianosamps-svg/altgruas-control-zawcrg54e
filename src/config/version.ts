// Configuração de versão centralizada do AltGruas Control
//
// FONTE ÚNICA DE VERDADE: public/version.json
// A versão é lida do mesmo arquivo que o app serve em /version.json e que o
// appUpdateService consulta para detectar atualização. Assim é IMPOSSÍVEL a
// versão exibida no app divergir da versão usada na checagem de update.
//
// Ao publicar uma nova versão:
// 1. Atualize public/version.json com a nova versão, título, resumo, destaques e histórico.
// 2. Atualize package.json ("version").
import versionInfo from '../../public/version.json'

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

export const APP_VERSION = APP_VERSION_INFO.version
export const APP_BUILD_DATE = APP_VERSION_INFO.buildDate || '02/11/2026'
export const APP_TITLE = 'AltGruas Control'
export const APP_VERSION_HIGHLIGHTS = APP_VERSION_INFO.highlights || []
export const APP_VERSION_SUMMARY = APP_VERSION_INFO.summary || ''
export const APP_VERSION_CHANGELOG = APP_VERSION_INFO.changelog || ''
export const APP_VERSION_HISTORY = APP_VERSION_INFO.history || []

/**
 * Busca as notas de uma versão específica no histórico cadastrado
 */
export function obterNotasVersao(versaoDesejada?: string): ItemHistoricoVersao | undefined {
  if (!versaoDesejada) return undefined
  const vLimpa = versaoDesejada.replace(/^v/i, '').trim()
  return APP_VERSION_HISTORY.find((item) => item.version.replace(/^v/i, '').trim() === vLimpa)
}
