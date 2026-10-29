/**
 * Regras de amarração entre Alcance da Lança e Capacidades de Carga.
 *
 * Trazidas do projeto "Portal de Orçamentos e Propostas" para dentro do
 * AltGruas Control, para que a cotação feita no portal da construtora use a
 * MESMA regra de engenharia da proposta comercial — sem duas fontes de verdade.
 *
 * Regras (definidas pelo comercial da Fator 4 / AltGruas):
 * 1. Lança de 9, 12 ou 15 m  -> ponta FIXA em 800 kg e total FIXO em 2.000 kg.
 * 2. Lança de 24 ou 30 m     -> ponta 1.000 / 2.000 / 3.000 kg:
 *      - ponta 1.000 kg -> total 2.500 kg
 *      - ponta 2.000 kg -> total 2.500 kg
 *      - ponta 3.000 kg -> total 3.000 kg
 * 3. Lança de 36, 42 ou 50 m -> ponta FIXA em 1.000 kg e total FIXO em 2.500 kg.
 * 4. Qualquer outro valor     -> campos livres, sem travamento.
 *
 * Valores em TONELADAS na API; a interface exibe kg.
 */

export interface GruaBindingRule {
  isBound: boolean
  fixedPonta: boolean
  fixedTotal: boolean
  /** Valores permitidos de ponta, em toneladas (ex.: 0.8, 1.0, 2.0, 3.0). */
  allowedPonta: number[]
  defaultPonta: number
  /** Recebe a ponta em toneladas e devolve o total em toneladas. */
  calculateTotal: (pontaTon: number) => number
  description?: string
}

/** Normaliza para 1 casa decimal, evitando imprecisão de ponto flutuante. */
function round1(num: number): number {
  return Math.round(num * 10) / 10
}

export function getGruaBindingRule(lancaMeters: number): GruaBindingRule {
  const lanca = Math.round(Number(lancaMeters) || 0)

  if (lanca === 9 || lanca === 12 || lanca === 15) {
    return {
      isBound: true,
      fixedPonta: true,
      fixedTotal: true,
      allowedPonta: [0.8],
      defaultPonta: 0.8,
      calculateTotal: () => 2.0,
      description: 'Lança de 9, 12 ou 15 m: ponta fixa em 800 kg e total fixo em 2.000 kg.',
    }
  }

  if (lanca === 24 || lanca === 30) {
    return {
      isBound: true,
      fixedPonta: false,
      fixedTotal: true,
      allowedPonta: [1.0, 2.0, 3.0],
      defaultPonta: 1.0,
      calculateTotal: (pontaTon: number) => (round1(pontaTon) === 3.0 ? 3.0 : 2.5),
      description: 'Lança de 24 ou 30 m: ponta de 1.000, 2.000 ou 3.000 kg com total amarrado.',
    }
  }

  if (lanca === 36 || lanca === 42 || lanca === 50) {
    return {
      isBound: true,
      fixedPonta: true,
      fixedTotal: true,
      allowedPonta: [1.0],
      defaultPonta: 1.0,
      calculateTotal: () => 2.5,
      description: 'Lança de 36, 42 ou 50 m: ponta fixa em 1.000 kg e total fixo em 2.500 kg.',
    }
  }

  return {
    isBound: false,
    fixedPonta: false,
    fixedTotal: false,
    allowedPonta: [],
    defaultPonta: 1.0,
    calculateTotal: () => 5.0,
  }
}

/**
 * Ajusta o par (ponta, capMax) para uma lança, mantendo a ponta se ela ainda
 * for válida naquela lança e aplicando o default correto quando não for.
 */
export function resolveGruaCapacities(
  lancaMeters: number,
  currentPonta?: number,
  currentCapMax?: number,
): { ponta: number; capMax: number } {
  const rule = getGruaBindingRule(lancaMeters)

  if (!rule.isBound) {
    return {
      ponta: typeof currentPonta === 'number' && currentPonta > 0 ? currentPonta : 1.0,
      capMax: typeof currentCapMax === 'number' && currentCapMax > 0 ? currentCapMax : 5.0,
    }
  }

  if (rule.fixedPonta) {
    const ponta = rule.defaultPonta
    return { ponta, capMax: rule.calculateTotal(ponta) }
  }

  const atual = typeof currentPonta === 'number' ? round1(currentPonta) : null
  const ponta = atual !== null && rule.allowedPonta.includes(atual) ? atual : rule.defaultPonta
  return { ponta, capMax: rule.calculateTotal(ponta) }
}

/**
 * Valida a combinação (lança, ponta, total). Retorna mensagem de erro quando
 * viola a amarração, ou null quando está conforme / sem regra.
 */
export function validateGruaCapacities(
  lancaMeters: number,
  pontaTon: number,
  capMaxTon: number,
): string | null {
  const rule = getGruaBindingRule(lancaMeters)
  if (!rule.isBound) return null

  const p = round1(Number(pontaTon) || 0)
  const m = round1(Number(capMaxTon) || 0)

  if (rule.fixedPonta) {
    const esperadaPonta = round1(rule.defaultPonta)
    const esperadoMax = round1(rule.calculateTotal(esperadaPonta))
    if (p !== esperadaPonta || m !== esperadoMax) {
      return `Para lança de ${Math.round(lancaMeters)} m, a ponta deve ser ${Math.round(
        esperadaPonta * 1000,
      )} kg e o total ${Math.round(esperadoMax * 1000)} kg.`
    }
    return null
  }

  if (!rule.allowedPonta.includes(p)) {
    return `Para lança de ${Math.round(lancaMeters)} m, a ponta deve ser 1.000, 2.000 ou 3.000 kg.`
  }
  const esperadoMax = round1(rule.calculateTotal(p))
  if (m !== esperadoMax) {
    return `Para lança de ${Math.round(
      lancaMeters,
    )} m com ponta de ${Math.round(p * 1000)} kg, o total deve ser ${Math.round(
      esperadoMax * 1000,
    )} kg.`
  }
  return null
}

/** Formata toneladas para exibição com o kg correspondente. Ex.: 0.8 -> "0,8 t (800 kg)". */
export function formatCapacidadeDisplay(toneladas: number): string {
  const t = Number(toneladas) || 0
  const kg = Math.round(t * 1000)
  return `${t.toString().replace('.', ',')} t (${kg.toLocaleString('pt-BR')} kg)`
}
