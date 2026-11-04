import { useEffect, useRef, useState } from 'react'
import { EspelhoRolagemBase, type ItemEspelhoBase } from '@/components/EspelhoRolagemBase'
import { useArrastoEspelhoBase } from '@/hooks/use-arrasto-espelho-base'

/**
 * IndicadorRolagemGlobal
 *
 * Barras de rolagem SEMPRE visíveis em TODAS as páginas, desde o primeiro
 * render — antes de qualquer rolagem — no computador e no celular (PWA).
 *
 * Como funciona (determinístico, sem depender de chute por largura de tela):
 * 1. Uma "sonda" mede, em tempo real, se a barra nativa do navegador OCUPA
 *    espaço (barra clássica) ou é overlay (aparece só durante o gesto):
 *    - Clássica (Windows/Linux, e qualquer navegador onde o CSS global de
 *      ::-webkit-scrollbar em main.css vale): a barra nativa estilizada é
 *      permanente por natureza — o componente não desenha nada (evita barra
 *      duplicada) e sai de cena.
 *    - Overlay (celular/PWA iOS e Android, macOS, e qualquer navegador que
 *      ignore o CSS WebKit, como Firefox e Samsung Internet): o componente
 *      DESENHA ele mesmo as barras, fixas na viewport — vertical na borda
 *      direita e horizontal na base — com trilha e polegar proporcionais,
 *      presentes desde o primeiro paint.
 * 2. A medição inicial acontece no mount, com passes atrasados (conteúdo que
 *    chega do banco) e observação contínua: MutationObserver + ResizeObserver
 *    + varredura periódica cobrem conteúdo que cresce, modais que abrem e
 *    tabelas que carregam. Durante a rolagem, o recálculo roda em
 *    requestAnimationFrame (um listener em captura pega a página e todo
 *    container interno).
 * 3. Containers internos roláveis (modais, tabelas com rolagem horizontal,
 *    listas, gaveta) recebem a mesma indicação junto da sua borda. Quando o
 *    container está abaixo da dobra (a própria barra dele ficaria fora da
 *    tela), a indicação horizontal é espelhada na BASE DA VIEWPORT — assim a
 *    barra horizontal aparece "no final da tela" mesmo com conteúdo largo
 *    fora da vista.
 * 4. Com modal/diálogo aberto, as barras da página são ocultadas (o conteúdo
 *    atrás está travado) e apenas as barras dos containers dentro do diálogo
 *    continuam.
 *
 * Nada interfere no toque: todas as faixas têm pointer-events: none — o gesto,
 * o scroll contínuo/momentum, o smooth scrolling e o layout ficam exatamente
 * como eram; só a indicação visual muda.
 */

/** Espessura da barra desenhada em px */
const ESPESSURA = 4
/** Distância da borda da tela em px */
const MARGEM = 3
/** Recuo das pontas da trilha da página em px */
const RECUO = 6

interface Faixa {
  /** progresso da rolagem, 0 (início) a 1 (fim) */
  progresso: number
  /** fração visível do conteúdo (área visível ÷ total), 0 a 1 */
  proporcao: number
}

interface EstadoRolagem {
  vert: Faixa | null
  horiz: Faixa | null
}

interface Retangulo {
  top: number
  left: number
  right: number
  bottom: number
  width: number
  height: number
}

interface ContainerRolavel extends EstadoRolagem {
  el: HTMLElement
  rect: Retangulo
}

type ModoBarras = 'nativo' | 'desenhado'

const ESTADO_VAZIO: EstadoRolagem = { vert: null, horiz: null }

/**
 * Sonda: descobre se a barra de rolagem nativa ocupa espaço de layout
 * (clássica, sempre visível) ou é overlay (só aparece durante o gesto).
 * Roda com o CSS global já aplicado, então reflete o navegador real do
 * usuário — se o CSS clássico de main.css não valer naquele navegador,
 * a sonda devolve overlay e o app desenha as próprias barras.
 */
function barrasNativasSaoClassicas(): boolean {
  const sonda = document.createElement('div')
  sonda.setAttribute('aria-hidden', 'true')
  sonda.style.cssText =
    'position:absolute;top:-9999px;left:-9999px;width:64px;height:64px;' +
    'overflow-y:scroll;visibility:hidden;pointer-events:none;'
  document.body.appendChild(sonda)
  const ocupaEspaco = sonda.offsetWidth - sonda.clientWidth > 0
  sonda.remove()
  return ocupaEspaco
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

function mesmaFaixa(x: Faixa | null, y: Faixa | null): boolean {
  return (
    x === y ||
    (x !== null &&
      y !== null &&
      Math.abs(x.progresso - y.progresso) < 0.005 &&
      Math.abs(x.proporcao - y.proporcao) < 0.005)
  )
}

function igual(a: EstadoRolagem, b: EstadoRolagem): boolean {
  return mesmaFaixa(a.vert, b.vert) && mesmaFaixa(a.horiz, b.horiz)
}

function mesmasFaixas(a: Faixa[], b: Faixa[]): boolean {
  return a.length === b.length && a.every((faixa, i) => mesmaFaixa(faixa, b[i]))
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
  '.drawer-scroll-area',
].join(',')

export function IndicadorRolagemGlobal() {
  const [modo, setModo] = useState<ModoBarras>('desenhado')
  const [pagina, setPagina] = useState<EstadoRolagem>(ESTADO_VAZIO)
  const [containers, setContainers] = useState<ContainerRolavel[]>([])
  /** Barras horizontais espelhadas na base da viewport (container abaixo da dobra) */
  const [espelhosBase, setEspelhosBase] = useState<Faixa[]>([])
  /** Itens interativos do espelho (container + faixa), para o arrasto deslocar de verdade */
  const [itensEspelhoBase, setItensEspelhoBase] = useState<ItemEspelhoBase[]>([])
  const [dialogoAberto, setDialogoAberto] = useState(false)
  /** containers do espelho em páginas de diálogo aberto */
  const [dentroDialogo, setDentroDialogo] = useState(false)
  const { arrastando, aoDesce, aoMover, aoSoltar } = useArrastoEspelhoBase()
  const assinaturaContainers = useRef('')

  useEffect(() => {
    let quadro = 0
    let cancelado = false
    let containerPagina: HTMLElement | null = null
    const observados = new Set<HTMLElement>()
    const cache = new Map<HTMLElement, ContainerRolavel>()

    const limparTudo = () => {
      setPagina((anterior) => (anterior.vert || anterior.horiz ? ESTADO_VAZIO : anterior))
      setContainers((anterior) => (anterior.length ? [] : anterior))
      setEspelhosBase((anterior) => (anterior.length ? [] : anterior))
      setItensEspelhoBase((anterior) => (anterior.length ? [] : anterior))
      setDentroDialogo(false)
      setDialogoAberto(false)
    }

    const recalcularTudo = () => {
      // Decide o modo pelo navegador real (sonda), não por largura de tela
      const classicas = barrasNativasSaoClassicas()
      const modoCorreto: ModoBarras = classicas ? 'nativo' : 'desenhado'
      setModo((atual) => (atual === modoCorreto ? atual : modoCorreto))
      if (classicas) {
        // Barra nativa clássica (sempre visível, estilizada em main.css):
        // nada a desenhar — evita barra duplicada na mesma borda.
        limparTudo()
        return
      }

      const alturaTela = window.innerHeight
      const larguraTela = window.innerWidth

      // Página inteira (o elemento que de fato rola o documento)
      if (!containerPagina || !containerPagina.isConnected) {
        containerPagina = (document.scrollingElement as HTMLElement) || document.documentElement
      }
      const estadoPagina = medir(containerPagina)
      // A página usa overflow-x: hidden (html/body); a rolagem horizontal fica
      // por conta dos containers internos (tabelas), então a barra horizontal
      // da página só existe quando o documento em si pode rolar para os lados.
      const overflowXDocumento = window.getComputedStyle(document.documentElement).overflowX
      if (overflowXDocumento !== 'auto' && overflowXDocumento !== 'scroll') {
        estadoPagina.horiz = null
      }
      setPagina((anterior) => (igual(anterior, estadoPagina) ? anterior : estadoPagina))

      // Modal/diálogo aberto: conteúdo da página travado atrás do overlay.
      // Detecta por qualquer um dos sinais: atributo de travamento do Radix,
      // overflow hidden no body ou um diálogo aberto presente na árvore.
      const dialogoAbertoEl = document.querySelector('[role="dialog"][data-state="open"]')
      const travado =
        document.body.hasAttribute('data-scroll-locked') ||
        document.body.style.overflow === 'hidden' ||
        !!dialogoAbertoEl
      setDialogoAberto(travado)

      // Containers internos com overflow (modais, tabelas horizontais, listas, gaveta)
      const candidatos = document.querySelectorAll<HTMLElement>(SELETOR_CONTAINERS_ROLAVEIS)
      const vistos = new Set<HTMLElement>()
      candidatos.forEach((el) => {
        if (el === containerPagina) return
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
        // com diálogo aberto, só containers dentro do próprio diálogo interessam
        if (travado !== !!el.closest('[role="dialog"][data-state="open"]')) return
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
        // No modo clássico as barras dos containers não são desenhadas (vale a
        // nativa), mas a lista alimenta o espelho interativo da base
        setContainers(classicas ? [] : lista)
      }

      // Espelho na base da viewport: container com rolagem horizontal cuja
      // própria barra ficou fora da tela (abaixo da dobra) recebe uma barra
      // na base da TELA, para que a indicação exista "no final da tela"
      // mesmo com conteúdo largo fora da vista.
      const espelhos: Faixa[] = []
      const itens: ItemEspelhoBase[] = []
      const espelhoEmDialogo = lista.some(
        (item) =>
          item.horiz &&
          item.rect.bottom > alturaTela - 2 &&
          !!item.el.closest('[role="dialog"][data-state="open"]'),
      )
      lista.forEach((item) => {
        if (item.horiz && item.rect.bottom > alturaTela - 2) {
          espelhos.push(item.horiz)
          itens.push({ el: item.el, faixa: item.horiz })
        }
      })
      setEspelhosBase((anterior) => (mesmasFaixas(anterior, espelhos) ? anterior : espelhos))
      setItensEspelhoBase((anterior) => {
        const igualAoAnterior =
          anterior.length === itens.length &&
          anterior.every(
            (item, i) => item.el === itens[i].el && mesmaFaixa(item.faixa, itens[i].faixa),
          )
        return igualAoAnterior ? anterior : itens
      })
      setDentroDialogo(espelhoEmDialogo)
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
    window.visualViewport?.addEventListener('resize', agendar)

    // Conteúdo que cresce/muda (dados do banco, imagens, modais que abrem)
    const observer = new ResizeObserver(() => agendar())
    observer.observe(document.documentElement)
    const observadorMutacao = new MutationObserver(() => agendar())
    observadorMutacao.observe(document.documentElement, { childList: true, subtree: true })

    // Varredura de segurança: containers que surgem sem redimensionar nada
    const varredura = window.setInterval(() => {
      document.querySelectorAll<HTMLElement>(SELETOR_CONTAINERS_ROLAVEIS).forEach((el) => {
        if (!observados.has(el)) {
          observados.add(el)
          observer.observe(el)
        }
      })
      agendar()
    }, 600)

    // Primeira medição NO MOUNT (a barra já nasce com a página) + passes
    // atrasados para conteúdo que chega do banco logo após o render
    recalcularTudo()
    const passes = [120, 400, 1000, 2000].map((ms) => window.setTimeout(agendar, ms))

    return () => {
      cancelado = true
      if (quadro) cancelAnimationFrame(quadro)
      document.removeEventListener('scroll', aoRolar, { capture: true })
      window.removeEventListener('resize', agendar)
      window.removeEventListener('orientationchange', agendar)
      window.visualViewport?.removeEventListener('resize', agendar)
      observer.disconnect()
      observadorMutacao.disconnect()
      window.clearInterval(varredura)
      passes.forEach((id) => window.clearTimeout(id))
    }
  }, [])

  // No modo 'nativo' (clássico) as barras da página/containers NÃO são
  // desenhadas — a nativa é permanente — mas o espelho horizontal interativo
  // da base continua (a barra nativa do container pode estar abaixo da dobra).

  const alturaTela = window.innerHeight
  const larguraTela = window.innerWidth
  const alturaTrilha = alturaTela - RECUO * 2
  const larguraTrilha = larguraTela - RECUO * 2

  const alturaPolegarPagina = pagina.vert ? Math.max(28, pagina.vert.proporcao * alturaTrilha) : 0
  const larguraPolegarPagina = pagina.horiz
    ? Math.max(28, pagina.horiz.proporcao * larguraTrilha)
    : 0

  // Com diálogo aberto, o conteúdo da página está travado atrás do overlay
  const mostrarPagina = !dialogoAberto

  // Sempre mostrar o espelho interativo na base, mesmo no modo clássico
  // (Windows): a barra nativa do container fica abaixo da dobra e o usuário
  // precisava rolar a página até o fim para alcançá-la.
  const mostrarEspelhos = itensEspelhoBase.length > 0 && (mostrarPagina || dentroDialogo)

  return (
    <>
      {/* Página inteira: trilha + polegar vertical na borda direita da TELA */}
      {mostrarPagina && pagina.vert && (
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

      {/* Página inteira: trilha + polegar horizontal na base da TELA */}
      {mostrarPagina && pagina.horiz && (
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

      {/* Containers internos roláveis (modais, tabelas, listas, gaveta):
          barra junto da borda do próprio container */}
      {containers.map((item, indice) => {
        const faixas: React.CSSProperties[] = []
        if (item.vert && item.rect.right <= larguraTela) {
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
        if (item.horiz && item.rect.bottom <= alturaTela) {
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

      {/* Espelhos horizontais na BASE DA TELA: containers com conteúdo mais
          largo que a tela cuja própria barra ficou abaixo da dobra.
          Diferente das demais faixas (somente indicação), o espelho é
          INTERATIVO — arrastá-lo com o mouse ou com o dedo desloca o conteúdo
          de verdade, sem precisar rolar a página até o fim. */}
      {mostrarEspelhos && (
        <EspelhoRolagemBase
          itens={itensEspelhoBase}
          arrastando={arrastando}
          aoDesce={aoDesce}
          aoMover={aoMover}
          aoSoltar={aoSoltar}
        />
      )}
    </>
  )
}
