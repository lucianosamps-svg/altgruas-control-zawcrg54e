import { useEffect } from 'react'

/**
 * ArrastoPanHorizontalGlobal
 *
 * "Puxar a tela pro lado" no computador: segurar o botão do mouse sobre um
 * conteúdo mais largo que a área visível (tabela de Usuários, listas largas,
 * modais) e arrastar desloca a rolagem horizontal — o mesmo gesto de arraste
 * lateral que o dedo faz no celular. Não existe gesto nativo de arraste com
 * mouse, então este componente global o implementa (grab-to-pan).
 *
 * Cliques continuam funcionando normalmente: o pan só engaja depois de um
 * movimento horizontal real (limiar de 6 px); clique parado em botão, link ou
 * campo se comporta como sempre. Durante o arrasto a seleção de texto é
 * suspensa (classe arrasto-pan-ativo em main.css) e o clique gerado pelo
 * arrasto é suprimido para não acionar botões por engano.
 *
 * Toque não é afetado: o gesto lateral nativo dos containers com overflow-x
 * continua valendo no celular/PWA.
 */

const LIMITE_ENGAJAR = 6

interface EstadoArrasto {
  el: HTMLElement
  pointerId: number
  inicioX: number
  inicioY: number
  inicioScroll: number
  engajado: boolean
}

function podeDeslocarHorizontal(el: HTMLElement): boolean {
  const estilo = window.getComputedStyle(el)
  const rolaX = estilo.overflowX === 'auto' || estilo.overflowX === 'scroll'
  return rolaX && el.scrollWidth > el.clientWidth + 1
}

/** Acha o ancestral mais próximo que de fato desloca na horizontal */
function acharContainer(origem: Element | null): HTMLElement | null {
  let no: Element | null = origem
  while (no && no !== document.body && no !== document.documentElement) {
    if (no instanceof HTMLElement && podeDeslocarHorizontal(no)) return no
    no = no.parentElement
  }
  return null
}

export function ArrastoPanHorizontalGlobal() {
  useEffect(() => {
    let estado: EstadoArrasto | null = null
    let supressorClique: ((ev: MouseEvent) => void) | null = null
    let temporizadorClique = 0

    const removerSupressor = () => {
      if (supressorClique) {
        window.removeEventListener('click', supressorClique, { capture: true })
        supressorClique = null
      }
      window.clearTimeout(temporizadorClique)
    }

    const aoDescer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      const alvo = e.target as Element | null
      if (!alvo) return
      if (alvo.closest('input, textarea, select, [contenteditable="true"]')) return
      // A faixa do espelho da base tem tratamento próprio (useArrastoEspelhoBase)
      if (alvo.closest('[data-indicador-rolagem="faixa"]')) return
      const container = acharContainer(alvo)
      if (!container) return
      estado = {
        el: container,
        pointerId: e.pointerId,
        inicioX: e.clientX,
        inicioY: e.clientY,
        inicioScroll: container.scrollLeft,
        engajado: false,
      }
    }

    const aoMover = (e: PointerEvent) => {
      const a = estado
      if (!a || e.pointerId !== a.pointerId) return
      const dx = e.clientX - a.inicioX
      const dy = e.clientY - a.inicioY
      if (!a.engajado) {
        // Só engaja com movimento horizontal dominante: clique/arraste vertical
        // (seleção de texto, gesto de scroll) seguem como sempre
        if (Math.abs(dx) > LIMITE_ENGAJAR && Math.abs(dx) > Math.abs(dy)) {
          a.engajado = true
          document.body.classList.add('arrasto-pan-ativo')
          window.getSelection()?.removeAllRanges()
        } else {
          return
        }
      }
      e.preventDefault()
      const maximo = a.el.scrollWidth - a.el.clientWidth
      a.el.scrollLeft = Math.min(maximo, Math.max(0, a.inicioScroll - dx))
    }

    const aoSoltar = (e: PointerEvent) => {
      const a = estado
      if (!a || e.pointerId !== a.pointerId) return
      estado = null
      document.body.classList.remove('arrasto-pan-ativo')
      if (a.engajado) {
        // O arrasto não é clique: suprime o click que o navegador disparar em
        // seguida (captura, uma única vez, com guarda de tempo)
        supressorClique = (ev: MouseEvent) => {
          ev.preventDefault()
          ev.stopPropagation()
        }
        window.addEventListener('click', supressorClique, { capture: true, once: true })
        window.clearTimeout(temporizadorClique)
        temporizadorClique = window.setTimeout(removerSupressor, 400)
      }
    }

    const aoInicioArrastoNativo = (e: DragEvent) => {
      if (estado?.engajado) e.preventDefault()
    }

    document.addEventListener('pointerdown', aoDescer, true)
    window.addEventListener('pointermove', aoMover, { passive: false })
    window.addEventListener('pointerup', aoSoltar, true)
    window.addEventListener('pointercancel', aoSoltar, true)
    document.addEventListener('dragstart', aoInicioArrastoNativo, true)

    return () => {
      document.removeEventListener('pointerdown', aoDescer, true)
      window.removeEventListener('pointermove', aoMover)
      window.removeEventListener('pointerup', aoSoltar, true)
      window.removeEventListener('pointercancel', aoSoltar, true)
      document.removeEventListener('dragstart', aoInicioArrastoNativo, true)
      document.body.classList.remove('arrasto-pan-ativo')
      removerSupressor()
    }
  }, [])

  return null
}
