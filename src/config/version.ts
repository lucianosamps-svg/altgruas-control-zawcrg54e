// Configuração de versão centralizada do AltGruas Control
//
// FONTE ÚNICA DE VERDADE: public/version.json
// A versão é lida do mesmo arquivo que o app serve em /version.json e que o
// appUpdateService consulta para detectar atualização. Assim é IMPOSSÍVEL a
// versão exibida no app divergir da versão usada na checagem de update.
//
// Ao publicar uma nova versão, altere APENAS public/version.json (campo
// "version"). Este arquivo não precisa mais ser editado.
// Lembrete: package.json mantém a versão do pacote para o pipeline do Skip.
// Versão 0.0.130 — Menu técnico reorganizado, obras atendidas pelo técnico na tela Clientes com mapa e filtro de documentos
import versionInfo from '../../public/version.json'

export const APP_VERSION = versionInfo.version
export const APP_BUILD_DATE = '29/10/2026'
export const APP_TITLE = 'AltGruas Control'
