import React from 'react'
import { Badge } from '@/components/ui/badge'
import { Building2, ShieldCheck, Truck, Wrench } from 'lucide-react'
import { TipoProprietarioEquipamento } from '@/types/prontuario'

export interface BadgeProprietarioEquipamentoProps {
  tipo?: TipoProprietarioEquipamento | string | null
  nome?: string | null
  className?: string
  tamanho?: 'sm' | 'md' | 'lg'
}

export function formatarTipoProprietario(tipo?: string | null): string {
  switch (tipo) {
    case 'altgruas':
      return 'Frota AltGruas'
    case 'construtora':
      return 'Construtora'
    case 'locadora':
      return 'Locadora Parceira'
    case 'prestadora':
      return 'Prestadora de Serviço'
    default:
      return 'Frota Própria'
  }
}

export function BadgeProprietarioEquipamento({
  tipo = 'altgruas',
  nome,
  className = '',
  tamanho = 'md',
}: BadgeProprietarioEquipamentoProps) {
  const tipoNorm = tipo || 'altgruas'
  const nomeExibicao = nome?.trim() || (tipoNorm === 'altgruas' ? 'AltGruas' : 'Não informado')

  // Configuração de estilo e cor por tipo de proprietário (ênfase visual dedicada)
  let estilo = {
    bg: 'bg-sky-50 text-sky-950 border-sky-300 ring-1 ring-sky-200/70',
    dot: 'bg-[#004A99]',
    icone: <ShieldCheck className="w-3.5 h-3.5 text-[#004A99] shrink-0" />,
    labelTipo: 'AltGruas',
  }

  if (tipoNorm === 'construtora') {
    estilo = {
      bg: 'bg-emerald-50 text-emerald-950 border-emerald-300 ring-1 ring-emerald-200/70',
      dot: 'bg-emerald-600',
      icone: <Building2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />,
      labelTipo: 'Construtora',
    }
  } else if (tipoNorm === 'locadora') {
    estilo = {
      bg: 'bg-amber-50 text-amber-950 border-amber-300 ring-1 ring-amber-200/70',
      dot: 'bg-[#F48024]',
      icone: <Truck className="w-3.5 h-3.5 text-[#F48024] shrink-0" />,
      labelTipo: 'Locadora',
    }
  } else if (tipoNorm === 'prestadora') {
    estilo = {
      bg: 'bg-purple-50 text-purple-950 border-purple-300 ring-1 ring-purple-200/70',
      dot: 'bg-purple-600',
      icone: <Wrench className="w-3.5 h-3.5 text-purple-700 shrink-0" />,
      labelTipo: 'Prestadora',
    }
  }

  const tamanhoClasses =
    tamanho === 'sm'
      ? 'text-[10px] px-2 py-0.5 gap-1'
      : tamanho === 'lg'
        ? 'text-xs px-3 py-1 gap-1.5 font-bold shadow-xs'
        : 'text-[11px] px-2.5 py-1 gap-1.5 font-semibold'

  return (
    <div
      className={`inline-flex items-center rounded-lg border max-w-full ${estilo.bg} ${tamanhoClasses} ${className}`}
      title={`Proprietário do equipamento: ${estilo.labelTipo} — ${nomeExibicao}`}
    >
      {estilo.icone}
      <span className="font-bold uppercase tracking-wider text-[10px] opacity-80 shrink-0">
        Dono:
      </span>
      <span className="truncate font-extrabold text-slate-900">{nomeExibicao}</span>
      <span className="text-[10px] font-medium opacity-75 shrink-0 hidden sm:inline">
        ({estilo.labelTipo})
      </span>
    </div>
  )
}
