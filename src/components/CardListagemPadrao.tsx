import React, { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type CorBadgeCard = 'azul' | 'laranja' | 'verde' | 'cinza' | 'outline'

export interface CardListagemPadraoProps {
  /** Ícone em destaque exibido no círculo colorido */
  icone: ReactNode
  /** Variante de cor do círculo do ícone e do badge */
  varianteCor?: CorBadgeCard
  /** Texto do badge no canto superior direito */
  badgeTexto?: string
  /** Variante do badge caso queira sobrescrever */
  badgeVariant?: 'default' | 'outline' | 'secondary'
  /** Título principal do card (ex: Fabricante/Modelo, Razão Social, Nome da Obra) */
  titulo: ReactNode
  /** Subtítulo ou linha identificadora (ex: Nº de Série, CNPJ) */
  subtitulo?: ReactNode
  /** Linha descritiva ou bloco de dados-chave */
  descricao?: ReactNode
  /** Conteúdo intermediário (badges adicionais, horímetro, endereço, etc.) */
  conteudoExtra?: ReactNode
  /** Ações secundárias no topo ou no rodapé (ex: botões de editar/excluir) */
  acoesTopo?: ReactNode
  /** Rótulo do botão de ação principal de largura total */
  botaoRotulo: string
  /** Ícone do botão principal (opcional, ex: ArrowRight, ExternalLink, Eye) */
  botaoIcone?: ReactNode
  /** Clique no botão de ação principal */
  onAcaoPrincipal: () => void
  /** Variante de cor do botão principal (default: segue varianteCor ou azul AltGruas) */
  botaoVarianteCor?: CorBadgeCard
  /** Clique no card inteiro */
  onClickCard?: () => void
  /** Desabilitado */
  disabled?: boolean
  className?: string
}

export function CardListagemPadrao({
  icone,
  varianteCor = 'azul',
  badgeTexto,
  badgeVariant = 'default',
  titulo,
  subtitulo,
  descricao,
  conteudoExtra,
  acoesTopo,
  botaoRotulo,
  botaoIcone,
  onAcaoPrincipal,
  botaoVarianteCor,
  onClickCard,
  disabled,
  className,
}: CardListagemPadraoProps) {
  // Configuração de cores exatamente como na Central de Cadastros
  const getCores = (cor: CorBadgeCard) => {
    switch (cor) {
      case 'laranja':
        return {
          iconeBg: 'bg-[#F48024]/10 text-[#F48024]',
          badge: 'bg-[#F48024] text-white hover:bg-[#F48024] border-none',
          botao: 'bg-[#F48024] hover:bg-[#E06F16] text-white',
          hoverBorder: 'hover:border-[#F48024]/50',
        }
      case 'verde':
        return {
          iconeBg: 'bg-emerald-50 text-emerald-600',
          badge: 'bg-emerald-600 text-white hover:bg-emerald-600 border-none',
          botao: 'bg-emerald-600 hover:bg-emerald-700 text-white',
          hoverBorder: 'hover:border-emerald-600/50',
        }
      case 'cinza':
      case 'outline':
        return {
          iconeBg: 'bg-slate-100 text-slate-700',
          badge: 'border-slate-300 text-slate-600 bg-white hover:bg-slate-50',
          botao: 'bg-[#004A99] hover:bg-[#003875] text-white',
          hoverBorder: 'hover:border-[#004A99]/50',
        }
      case 'azul':
      default:
        return {
          iconeBg: 'bg-[#004A99]/10 text-[#004A99]',
          badge: 'bg-[#004A99] text-white hover:bg-[#004A99] border-none',
          botao: 'bg-[#004A99] hover:bg-[#003875] text-white',
          hoverBorder: 'hover:border-[#004A99]/50',
        }
    }
  }

  const cores = getCores(varianteCor)
  const coresBotao = botaoVarianteCor ? getCores(botaoVarianteCor) : cores

  return (
    <Card
      onClick={onClickCard}
      className={cn(
        'rounded-3xl border border-slate-200/90 bg-white shadow-sm hover:shadow-md transition-all flex flex-col justify-between text-left group overflow-hidden',
        cores.hoverBorder,
        onClickCard && 'cursor-pointer',
        className,
      )}
    >
      <CardHeader className="p-6 pb-4 space-y-0">
        {/* TOPO: ÍCONE EM CÍRCULO COLORIDO À ESQUERDA + BADGE COLORIDO NO CANTO SUPERIOR DIREITO */}
        <div className="flex items-center justify-between gap-3">
          <div
            className={cn(
              'w-12 h-12 rounded-2xl flex items-center justify-center font-bold shadow-sm shrink-0',
              cores.iconeBg,
            )}
          >
            {icone}
          </div>

          <div className="flex items-center gap-2">
            {acoesTopo}
            {badgeTexto && (
              <Badge
                variant={badgeVariant === 'outline' ? 'outline' : 'default'}
                className={cn(
                  'text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full',
                  badgeVariant === 'outline'
                    ? 'border-slate-300 text-slate-600 bg-slate-50'
                    : cores.badge,
                )}
              >
                {badgeTexto}
              </Badge>
            )}
          </div>
        </div>

        {/* TÍTULO GRANDE */}
        <div className="mt-4 space-y-1">
          {subtitulo && (
            <div className="text-[11px] font-mono text-slate-500 font-semibold">{subtitulo}</div>
          )}
          <CardTitle className="text-base sm:text-lg font-black text-slate-900 group-hover:text-[#004A99] transition-colors leading-tight line-clamp-1">
            {titulo}
          </CardTitle>
        </div>

        {/* DESCRIÇÃO / DADOS-CHAVE */}
        {descricao && (
          <CardDescription className="text-xs text-slate-500 leading-relaxed mt-2 line-clamp-2">
            {descricao}
          </CardDescription>
        )}

        {/* CONTEÚDO EXTRA (BADGES TÉCNICOS, HORÍMETRO, PENDÊNCIAS) */}
        {conteudoExtra && <div className="mt-3.5">{conteudoExtra}</div>}
      </CardHeader>

      {/* BASE COM SEPARADOR FINO E BOTÃO DE AÇÃO DE LARGURA TOTAL */}
      <CardContent className="p-6 pt-0 space-y-3 mt-auto">
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
          <Button
            type="button"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation()
              onAcaoPrincipal()
            }}
            className={cn(
              'w-full font-bold text-xs h-10 rounded-xl gap-2 shadow-sm transition-all',
              coresBotao.botao,
            )}
          >
            {botaoIcone}
            <span>{botaoRotulo}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
