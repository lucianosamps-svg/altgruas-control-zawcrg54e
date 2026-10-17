import React, { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sparkles, ArrowRight, ShieldCheck, PhoneCall, Layers, ChevronRight } from 'lucide-react'
import { ModalSolicitarCotacao } from './ModalSolicitarCotacao'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'

interface BannerComercialPortalProps {
  className?: string
}

export const BannerComercialPortal: React.FC<BannerComercialPortalProps> = ({ className = '' }) => {
  const [modalAberto, setModalAberto] = useState(false)

  return (
    <>
      <Card
        className={`relative overflow-hidden border-orange-200/80 bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-white shadow-sm hover:shadow transition-all ${className}`}
      >
        {/* Detalhe de fundo decorativo e sutil */}
        <div className="absolute -right-8 -top-8 w-44 h-44 bg-gradient-to-br from-orange-200/30 to-amber-100/10 rounded-full blur-2xl pointer-events-none" />

        <CardContent className="p-4 sm:p-5 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Bloco de texto consultivo */}
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-orange-100/80 text-orange-800 border-orange-300 font-semibold text-[11px] px-2 py-0.5 flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-orange-600" />
                  Área Comercial AltGruas
                </Badge>
                <span className="text-[11px] text-slate-500 hidden sm:inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Frota com apoio à rastreabilidade NR-18/NR-35
                </span>
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0D3B45] tracking-tight leading-snug">
                  Precisando ampliar ou renovar sua frota de equipamentos?
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  Consulte opções disponíveis de <strong>gruas de torre fixa</strong>,{' '}
                  <strong>gruas ascensionais</strong> e <strong>elevadores de cremalheira</strong>{' '}
                  com histórico operacional e apoio técnico de quem entende da operação.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Layers className="w-3 h-3 text-orange-600" /> Equipamentos revisados e
                  documentados
                </span>
                <span className="hidden md:inline-flex text-slate-300">•</span>
                <span className="inline-flex items-center gap-1">
                  <PhoneCall className="w-3 h-3 text-[#0D3B45]" /> Plantão comercial:{' '}
                  {CONTATO_FIXO_ALTGRUAS.telefoneFormatado}
                </span>
              </div>
            </div>

            {/* Ações */}
            <div className="flex items-center gap-2.5 shrink-0 pt-2 lg:pt-0">
              <Button
                onClick={() => setModalAberto(true)}
                className="bg-[#0D3B45] hover:bg-[#0D3B45]/90 text-white shadow-sm font-medium text-xs sm:text-sm px-4 h-9 sm:h-10 flex items-center gap-2 group"
              >
                Solicitar cotação
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <ModalSolicitarCotacao open={modalAberto} onOpenChange={setModalAberto} />
    </>
  )
}
