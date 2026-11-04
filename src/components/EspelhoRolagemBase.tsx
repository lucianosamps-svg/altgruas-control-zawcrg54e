import type { PointerEvent as ReactPointerEvent } from 'react'

/**
 * EspelhoRolagemBase
 *
 * Barras horizontais espelhadas na BASE DA TELA para containers com conteúdo
 * mais largo que a tela cuja própria barra ficou abaixo da dobra (ex.: a
 * tabela de Usuários). Diferente das demais faixas desenhadas pelo
 * IndicadorRolagemGlobal (somente indicação, pointer-events: none), o espelho
 * é INTERATIVO: arrastar o polegar com o mouse ou com o dedo desloca o
 * conteúdo de verdade (useArrastoEspelhoBase). Aparece nos dois modos — no
 * modo clássico (Windows) ele é a única barra horizontal alcançável sem rolar
 * a página até o fim.
 */

const ESPESSURA = 4
/** Distância da borda da tela em px */
const MARGEM = 3
/** Recuo das pontas da trilha em px */
const RECUO = 6
/** Espaço entre espelhos horizontais empilhados na base da tela em px */
const PASSEMPILHA = 7
/** Altura da faixa invisível de captura do arrasto em px */
const ALTURA_CAPTURA = 14

export interface FaixaEspelho {
  /** progresso da rolagem, 0 (início) a 1 (fim) */
  progresso: number
  /** fração visível do conteúdo (área visível ÷ total), 0 a 1 */
  proporcao: number
}

export interface ItemEspelhoBase {
  /** container rolável representado pelo espelho */
  el: HTMLElement
  faixa: FaixaEspelho
}

interface EspelhoRolagemBaseProps {
  itens: ItemEspelhoBase[]
  arrastando: boolean
  aoDesce: (e: ReactPointerEvent<HTMLDivElement>, el: HTMLElement) => void
  aoMover: (e: ReactPointerEvent<HTMLDivElement>) => void
  aoSoltar: (e: ReactPointerEvent<HTMLDivElement>) => void
}

export function EspelhoRolagemBase({
  itens,
  arrastando,
  aoDesce,
  aoMover,
  aoSoltar,
}: EspelhoRolagemBaseProps) {
  const larguraTrilha = window.innerWidth - RECUO * 2

  return (
    <>
      {itens.map((item, indice) => {
        const faixa = item.faixa
        const fundoBase = MARGEM + indice * PASSEMPILHA
        const larguraPolegar = Math.max(28, faixa.proporcao * larguraTrilha)
        return (
          <div key={`espelho-${indice}`}>
            <div
              aria-hidden="true"
              style={{
                position: 'fixed',
                left: RECUO,
                bottom: fundoBase,
                height: ESPESSURA,
                width: larguraTrilha,
                borderRadius: 9999,
                background: 'rgba(15, 23, 42, 0.15)',
                zIndex: 2147483000,
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: 'fixed',
                left: RECUO + faixa.progresso * (larguraTrilha - larguraPolegar),
                bottom: fundoBase,
                height: ESPESSURA,
                width: larguraPolegar,
                borderRadius: 9999,
                background: arrastando ? 'rgba(15, 23, 42, 0.85)' : 'rgba(15, 23, 42, 0.6)',
                zIndex: 2147483001,
              }}
            />
            {/* Faixa invisível de captura do arrasto (mouse e toque).
                touch-action: none — o encadeamento nativo de scroll não alcança
                o container (que não é ancestral DOM da faixa), então o gesto
                aqui é tratado em JS deslocando o scrollLeft do container. */}
            <div
              data-indicador-rolagem="faixa"
              aria-hidden="true"
              onPointerDown={(e) => aoDesce(e, item.el)}
              onPointerMove={aoMover}
              onPointerUp={aoSoltar}
              onPointerCancel={aoSoltar}
              style={{
                position: 'fixed',
                left: RECUO,
                bottom: Math.max(0, fundoBase - 5),
                height: ALTURA_CAPTURA,
                width: larguraTrilha,
                zIndex: 2147483002,
                cursor: arrastando ? 'grabbing' : 'grab',
                touchAction: 'none',
              }}
            />
          </div>
        )
      })}
    </>
  )
}
