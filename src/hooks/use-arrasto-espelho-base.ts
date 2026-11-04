import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

/**
 * useArrastoEspelhoBase
 *
 * Torna o espelho horizontal da BASE DA TELA (desenhado por EspelhoRolagemBase)
 * interativo: arrastar o polegar dele com o mouse ou com o dedo desloca de
 * verdade o scroll horizontal do container que ele representa — inclusive
 * quando esse container está abaixo da dobra (caso da tabela de Usuários,
 * cuja barra nativa só era alcançável rolando a página até o fim).
 *
 * A faixa de captura tem touch-action: none, então o gesto nela é tratado aqui
 * (o encadeamento nativo de scroll não alcança o container, que não é ancestral
 * DOM da faixa). Toque parado sem movimento é repassado ao botão/elo por baixo,
 * para a faixa não "engolir" toques na borda inferior da tela.
 */

/** Recuo das pontas da trilha em px — espelha RECUO de EspelhoRolagemBase */
const RECUO = 6

interface EstadoArrasto {
  el: HTMLElement
  pointerId: number
  inicioX: number
  inicioScroll: number
  /** px de conteúdo por px de trilha */
  escala: number
  moveu: boolean
}

export function useArrastoEspelhoBase() {
  const [arrastando, setArrastando] = useState(false)
  const arrasto = useRef<EstadoArrasto | null>(null)

  const aoDesce = (e: ReactPointerEvent<HTMLDivElement>, el: HTMLElement) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const deltaConteudo = el.scrollWidth - el.clientWidth
    if (deltaConteudo <= 0 || !el.isConnected) return
    const trilha = Math.max(40, window.innerWidth - RECUO * 2)
    const proporcao = Math.min(1, el.clientWidth / el.scrollWidth)
    const polegar = Math.max(28, proporcao * trilha)
    const deslocamentoTrilha = Math.max(1, trilha - polegar)
    arrasto.current = {
      el,
      pointerId: e.pointerId,
      inicioX: e.clientX,
      inicioScroll: el.scrollLeft,
      escala: deltaConteudo / deslocamentoTrilha,
      moveu: false,
    }
    setArrastando(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    e.preventDefault()
  }

  const aoMover = (e: ReactPointerEvent<HTMLDivElement>) => {
    const a = arrasto.current
    if (!a || e.pointerId !== a.pointerId) return
    const dx = e.clientX - a.inicioX
    if (Math.abs(dx) > 3) a.moveu = true
    const maximo = a.el.scrollWidth - a.el.clientWidth
    a.el.scrollLeft = Math.min(maximo, Math.max(0, a.inicioScroll + dx * a.escala))
    e.preventDefault()
  }

  const aoSoltar = (e: ReactPointerEvent<HTMLDivElement>) => {
    const a = arrasto.current
    if (!a || e.pointerId !== a.pointerId) return
    arrasto.current = null
    setArrastando(false)
    if (!a.moveu) {
      // Toque/clique parado: repassa ao botão/elo que estiver por baixo da faixa
      const captura = e.currentTarget
      captura.style.pointerEvents = 'none'
      const alvo = document.elementFromPoint(e.clientX, e.clientY)
      captura.style.pointerEvents = ''
      const clicavel = alvo?.closest('a, button, [role="button"]')
      if (clicavel instanceof HTMLElement) clicavel.click()
    }
  }

  return { arrastando, aoDesce, aoMover, aoSoltar }
}
