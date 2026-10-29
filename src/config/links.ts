/**
 * Links e integrações externas do AltGruas Control
 */

/**
 * URL da ferramenta oficial de orçamento e propostas (app irmão no Skip):
 * "Orçamento e Propostas — VendoGruas & AltGruas"
 * Wizard público de 5 etapas para solicitação de locação/venda de gruas e elevadores,
 * com área interna da equipe técnica/comercial para precificação e propostas PVG.
 */
export const FERRAMENTA_ORCAMENTO_URL = 'https://projeto-adapta-e5b59.goskip.app'

/**
 * Rota interna do app para renderização da ferramenta em tela cheia com iframe
 */
export const ROTA_ORCAMENTO_INTERNA = '/orcamento'

/**
 * Abre a ferramenta externa de orçamento em uma nova aba segura (target="_blank" com noopener,noreferrer),
 * preservando a sessão atual do app e do PWA.
 */
export function abrirFerramentaOrcamento(): void {
  if (typeof window === 'undefined') return
  window.open(FERRAMENTA_ORCAMENTO_URL, '_blank', 'noopener,noreferrer')
}
