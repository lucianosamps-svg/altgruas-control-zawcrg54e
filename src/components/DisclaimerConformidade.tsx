import React from 'react'
import { ShieldAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Texto padrão de disclaimer acordado para o AltGruas Control (Diretriz NeRo).
 * Esclarece que os registros são apoio à rastreabilidade e controles normativos,
 * e que a liberação do equipamento depende de profissional habilitado e entrega técnica.
 */
export const TEXTO_DISCLAIMER_CONFORMIDADE =
  'Os registros deste sistema são apoio à rastreabilidade e à organização de controles conforme NR-18/NR-35. A liberação do equipamento para operação depende de avaliação e responsabilidade de profissional legalmente habilitado e de entrega técnica formal.'

export const TEXTO_DISCLAIMER_CONFORMIDADE_CURTO =
  'Apoio à rastreabilidade e organização de controles NR-18/NR-35. A liberação do equipamento cabe a profissional habilitado e entrega técnica formal.'

interface DisclaimerConformidadeProps {
  variant?: 'inline' | 'box' | 'footer' | 'short'
  className?: string
  showIcon?: boolean
}

export function DisclaimerConformidade({
  variant = 'inline',
  className,
  showIcon = false,
}: DisclaimerConformidadeProps) {
  if (variant === 'box') {
    return (
      <div
        className={cn(
          'p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5',
          className,
        )}
      >
        <ShieldAlert className="w-4 h-4 text-[#002B49] shrink-0 mt-0.5" />
        <p className="text-[11px] leading-relaxed text-slate-600">
          <strong className="text-slate-800">Aviso Regulatório: </strong>
          {TEXTO_DISCLAIMER_CONFORMIDADE}
        </p>
      </div>
    )
  }

  if (variant === 'short') {
    return (
      <div
        className={cn(
          'p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-600 flex items-start gap-2 text-xs',
          className,
        )}
      >
        <ShieldAlert className="w-4 h-4 text-[#002B49] shrink-0 mt-0.5" />
        <p className="text-[11px] text-slate-500 leading-relaxed">
          <strong className="text-slate-700">Aviso: </strong>
          {TEXTO_DISCLAIMER_CONFORMIDADE_CURTO}
        </p>
      </div>
    )
  }

  if (variant === 'footer') {
    return (
      <div
        className={cn(
          'text-xs text-slate-900 font-medium leading-relaxed text-center bg-white border border-slate-400/80 p-3.5 rounded-xl shadow-xs',
          className,
        )}
      >
        <span className="text-slate-950 block font-extrabold text-xs mb-1 uppercase tracking-wide">
          Aviso Regulatório — Responsabilidade Técnica NR-18 / NR-35:
        </span>
        <p className="text-xs text-slate-800 leading-relaxed font-normal">
          {TEXTO_DISCLAIMER_CONFORMIDADE}
        </p>
      </div>
    )
  }

  return (
    <span className={cn('text-[11px] text-slate-500 inline-flex items-center gap-1.5', className)}>
      {showIcon && <ShieldAlert className="w-3.5 h-3.5 text-[#002B49] shrink-0" />}
      <span>{TEXTO_DISCLAIMER_CONFORMIDADE}</span>
    </span>
  )
}
