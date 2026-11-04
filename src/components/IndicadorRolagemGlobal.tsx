import { useEffect, useRef, useState } from 'react'

/**
 * IndicadorRolagemGlobal
 *
 * Barras de rolagem sempre visíveis em TODAS as páginas, no computador e no
 * celular (PWA).
 *
 * Como funciona:
 * - No computador (Chrome/Edge/Safari/Firefox) o CSS global em main.css
 *   transforma a barra overlay do sistema em barra clássica (::-webkit-scrollbar
 *   com width/height + scrollbar-width/scrollbar-color), então ela já fica
 *   visível o tempo todo — inclusive a barra horizontal de tabelas.
 * - No celular (iOS/Android) o sistema usa barras overlay que somem pouco
 *   depois da rolagem terminar e o CSS não consegue torná-las permanentes.
 *   Este componente desenha uma barra fina de posição fixa no canto da tela
 *   (vertical na direita, horizontal na base) que reflete a rolagem da página
 *   em tempo real e fica sempre visível. Ele também detecta automaticamente os
 *   containers internos com overflow (modais, tabelas com rolagem horizontal,
 *   listas, drawer) e mostra a mesma indicação persistente junto de cada um.
 * - Em telas grandes (>= 768px) o indicador é dispensável: o CSS clássico já
 *   cobre. Em telas pequenas (celular/PWA) ele entra automaticamente.
 *
 * Não interfere no toque: nada captura o gesto (pointer-events: none), o scroll
 * contínuo/momentum continua exatamente como era — só a indicação visual muda.
 */

/** Espessura da barra do indicador em px */
const ESPESSURA = 4
/** Distância da borda da tela em px */
const MARGEM = 3
/** Recuo das pontas da trilha da página em px */
const RECUO = 6

interface Faixa {
  /** progresso da rolagem, 0 (início) a 1 (fim) */
  progresso: number
  /** fração visível do conteúdo (altura/largura visível ÷ total), 0 a 1 */
  proporcao: number
}

interface EstadoRolagem {
  vert: Faixa | null
  horiz: Faixa | null
}

interface ContainerRolavel extends EstadoRolagem {
  el: HTMLElement
  rect: { top: number; left: number; right: number; bottom: number; width: number; height: number }
}

/** Mede um elemento e devolve o progresso e a proporção visível vertical/horizontal */
function medir(el: HTMLElement): EstadoRolagem {
  const rolaVertical = el.scrollHeight > el.clientHeight + 1
  const rolaHorizontal = el.scrollWidth > el.clientWidth + 1

  let vert: Faixa | null = null
  if (rolaVertical) {
    const delta = el.scrollHeight - el.clientHeight
    vert = {
      progresso: delta > 0 ? Math.min(1, Math.max(0, el.scrollTop / delta)) : 0,
      proporcao: Math.min(1, el.clientHeight / el.scrollHeight),
    }
  }

  let horiz: Faixa | null = null
  if (rolaHorizontal) {
    const delta = el.scrollWidth - el.clientWidth
    horiz = {
      progresso: delta > 0 ? Math.min(1, Math.max(0, el.scrollLeft / delta)) : 0,
      proporcao: Math.min(1, el.clientWidth / el.scrollWidth),
    }
  }

  return { vert, horiz }
}

function igual(a: EstadoRolagem, b: EstadoRolagem): boolean {
  const mesmaFaixa = (x: Faixa | null, y: Faixa | null) =>
    x === y ||
    (x !== null &&
      y !== null &&
      Math.abs(x.progresso - y.progresso) < 0.005 &&
      Math.abs(x.proporcao - y.proporcao) < 0.005)
  return mesmaFaixa(a.vert, b.vert) && mesmaFaixa(a.horiz, b.horiz)
}

/** A página inteira é rolada pelo documento (o drawer é irmão, não filho) */
function encontrarContainerPagina(): HTMLElement {
  return document.documentElement
}

/** Seleciona os candidatos a container interno rolável (barato: só classes de overflow) */
const SELETOR_CONTAINERS_ROLAVEIS = [
  '[class*="overflow-auto"]',
  '[class*="overflow-y-auto"]',
  '[class*="overflow-x-auto"]',
  '[class*="overflow-scroll"]',
  '[class*="overflow-y-scroll"]',
  '[class*="overflow-x-scroll"]',
  '[style*="overflow"]',
  '[data-indicador-rolagem="auto"]',
].join(',')

export function IndicadorRolagemGlobal() {
  const [ativo, setAtivo] = useState(false)
  const [pagina, setPagina] = useState<EstadoRolagem>({ vert: null, horiz: null })
  const [containers, setContainers] = useState<ContainerRolavel[]>([])
  const assinaturaContainers = useRef('')

  // Liga o indicador somente em telas de toque/pequenas (< 768px), onde as
  // barras do sistema são overlay e desaparecem. Em telas grandes o CSS global
  // clássico já garante a barra permanente.
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const aplicar = () => setAtivo(media.matches)
    aplicar()
    media.addEventListener('change', aplicar)
    return () => media.removeEventListener('change', aplicar)
  }, [])

  useEffect(() => {
    if (!ativo) return

    let quadro = 0
    let cancelado = false
    let containerPagina: HTMLElement | null = null
    const observados = new Set<HTMLElement>()
    const cache = new Map<HTMLElement, ContainerRolavel>()

    const recalcularTudo = () => {
      const alturaTela = window.innerHeight
      const larguraTela = window.innerWidth
      // Página inteira
      if (!containerPagina || !containerPagina.isConnected) {
        containerPagina = encontrarContainerPagina()
      }
      const estadoPagina = medir(containerPagina)
      // A página usa overflow-x: hidden (html/body); a rolagem horizontal fica
      // por conta dos containers internos (tabelas), então não há barra de
      // página na horizontal quando o documento não pode rolar para os lados.
      const overflowXDocumento = window.getComputedStyle(document.documentElement).overflowX
      if (overflowXDocumento !== 'auto' && overflowXDocumento !== 'scroll') {
        estadoPagina.horiz = null
      }
      setPagina((anterior) => (igual(anterior, estadoPagina) ? anterior : estadoPagina))

      // Containers internos com overflow (modais, tabelas horizontais, listas, drawer)
      const paginaEl = containerPagina
      const candidatos = document.querySelectorAll<HTMLElement>(SELETOR_CONTAINERS_ROLAVEIS)
      const vistos = new Set<HTMLElement>()
      candidatos.forEach((el) => {
        if (el === paginaEl) return
        if (el.clientWidth < 40 || el.clientHeight < 40) return
        const estilo = window.getComputedStyle(el)
        const rolaY = estilo.overflowY === 'auto' || estilo.overflowY === 'scroll'
        const rolaX = estilo.overflowX === 'auto' || estilo.overflowX === 'scroll'
        if (!rolaY && !rolaX) return
        if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) return
        // fora da tela (ex.: conteúdo de modal fechado) não recebe barra
        const r = el.getBoundingClientRect()
        if (r.bottom < -40 || r.top > alturaTela + 40 || r.right < -40 || r.left > larguraTela + 40)
          return
        vistos.add(el)
        if (!cache.has(el)) {
          cache.set(el, {
            el,
            vert: null,
            horiz: null,
            rect: { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 },
          })
          observados.add(el)
        }
      })

      let mudouEstrutura = cache.size !== vistos.size
      const lista: ContainerRolavel[] = []
      const partes: string[] = []
      cache.forEach((item, el) => {
        if (!el.isConnected || !vistos.has(el)) {
          cache.delete(el)
          observados.delete(el)
          mudouEstrutura = true
          return
        }
        const estado = medir(el)
        item.vert = estado.vert
        item.horiz = estado.horiz
        if (estado.vert || estado.horiz) {
          const r = item.el.getBoundingClientRect()
          item.rect = {
            top: r.top,
            left: r.left,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          }
          lista.push({ ...item })
          partes.push(
            `${r.top.toFixed(0)}|${r.left.toFixed(0)}|${r.width.toFixed(0)}|${r.height.toFixed(0)}|` +
              `${estado.vert ? `${estado.vert.progresso.toFixed(3)},${estado.vert.proporcao.toFixed(3)}` : '-'}|` +
              `${estado.horiz ? `${estado.horiz.progresso.toFixed(3)},${estado.horiz.proporcao.toFixed(3)}` : '-'}`,
          )
        }
      })
      const assinatura = partes.join(';')
      if (mudouEstrutura || assinatura !== assinaturaContainers.current) {
        assinaturaContainers.current = assinatura
        setContainers(lista)
      }
    }

    const agendar = () => {
      if (quadro) return
      quadro = requestAnimationFrame(() => {
        quadro = 0
        if (!cancelado) recalcularTudo()
      })
    }

    // Um único listener em captura pega o scroll da página e de todo container interno
    const aoRolar = () => agendar()
    document.addEventListener('scroll', aoRolar, { capture: true, passive: true })
    window.addEventListener('resize', agendar)
    window.addEventListener('orientationchange', agendar)

    // Observa containers que surgem/mudam (modais que abrem, tabelas que carregam)
    const observer = new ResizeObserver(() => agendar())
    const varredura = window.setInterval(() => {
      document.querySelectorAll<HTMLElement>(SELETOR_CONTAINERS_ROLAVEIS).forEach((el) => {
        if (!observados.has(el)) {
          observados.add(el)
          observer.observe(el)
        }
      })
      agendar()
    }, 600)

    recalcularTudo()

    return () => {
      cancelado = true
      if (quadro) cancelAnimationFrame(quadro)
      document.removeEventListener('scroll', aoRolar, { capture: true })
      window.removeEventListener('resize', agendar)
      window.removeEventListener('orientationchange', agendar)
      observer.disconnect()
      window.clearInterval(varredura)
    }
  }, [ativo])

  if (!ativo) return null

  const alturaTrilha = window.innerHeight - RECUO * 2
  const larguraTrilha = window.innerWidth - RECUO * 2

  const alturaPolegarPagina = pagina.vert ? Math.max(28, pagina.vert.proporcao * alturaTrilha) : 0
  const larguraPolegarPagina = pagina.horiz
    ? Math.max(28, pagina.horiz.proporcao * larguraTrilha)
    : 0

  return (
    <>
      {/* Página inteira: trilha + polegar vertical na direita */}
      {pagina.vert && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              top: RECUO,
              height: alturaTrilha,
              right: MARGEM,
              width: ESPESSURA,
              borderRadius: 9999,
              background: 'rgba(15, 23, 42, 0.15)',
              zIndex: 2147483000,
              pointerEvents: 'none',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              top: RECUO + pagina.vert.progresso * (alturaTrilha - alturaPolegarPagina),
              right: MARGEM,
              width: ESPESSURA,
              height: alturaPolegarPagina,
              borderRadius: 9999,
              background: 'rgba(15, 23, 42, 0.75)',
              zIndex: 2147483001,
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      {/* Página inteira: trilha + polegar horizontal na base */}
      {pagina.horiz && (
        <>
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: RECUO,
              width: larguraTrilha,
              bottom: MARGEM,
              height: ESPESSURA,
              borderRadius: 9999,
              background: 'rgba(15, 23, 42, 0.15)',
              zIndex: 2147483000,
              pointerEvents: 'none',
            }}
          />
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: RECUO + pagina.horiz.progresso * (larguraTrilha - larguraPolegarPagina),
              bottom: MARGEM,
              height: ESPESSURA,
              width: larguraPolegarPagina,
              borderRadius: 9999,
              background: 'rgba(15, 23, 42, 0.75)',
              zIndex: 2147483001,
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      {/* Containers internos roláveis (modais, tabelas, listas): barra junto do container */}
      {containers.map((item, indice) => {
        const faixas: React.CSSProperties[] = []
        if (item.vert) {
          const alturaTrilhaContainer = Math.max(24, item.rect.height - 4)
          const alturaPolegar = Math.max(18, item.vert.proporcao * alturaTrilhaContainer)
          faixas.push({
            position: 'fixed',
            top: item.rect.top + 2 + item.vert.progresso * (alturaTrilhaContainer - alturaPolegar),
            left: item.rect.right - 6,
            width: ESPESSURA,
            height: alturaPolegar,
            borderRadius: 9999,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 2147483001,
            pointerEvents: 'none',
          })
        }
        if (item.horiz) {
          const larguraTrilhaContainer = Math.max(24, item.rect.width - 4)
          const larguraPolegar = Math.max(18, item.horiz.proporcao * larguraTrilhaContainer)
          faixas.push({
            position: 'fixed',
            left:
              item.rect.left + 2 + item.horiz.progresso * (larguraTrilhaContainer - larguraPolegar),
            top: item.rect.bottom - 6,
            height: ESPESSURA,
            width: larguraPolegar,
            borderRadius: 9999,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 2147483001,
            pointerEvents: 'none',
          })
        }
        return faixas.map((estilo, i) => (
          <div key={`${indice}-${i}`} style={estilo} aria-hidden="true" />
        ))
      })}
    </>
  )
}
