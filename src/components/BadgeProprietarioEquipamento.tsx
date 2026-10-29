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
    case 'construtora':
      return 'Construtora'
    case 'locadora':
      return 'Locadora'
    case 'prestadora':
      return 'Prestadora de Serviço'
    case 'altgruas':
    default:
      return '—'
  }
}

export function BadgeProprietarioEquipamento({
  tipo = null,
  nome,
  className = '',
  tamanho = 'md',
}: BadgeProprietarioEquipamentoProps) {
  const tipoNorm = tipo || null

  // Se for registro antigo marcado como altgruas ou nulo, exibir "—" conforme diretriz
  if (!tipoNorm || tipoNorm === 'altgruas') {
    const tamanhoClasses =
      tamanho === 'sm'
        ? 'text-[10px] px-2 py-0.5 gap-1'
        : tamanho === 'lg'
          ? 'text-xs px-3 py-1 gap-1.5 font-bold shadow-xs'
          : 'text-[11px] px-2.5 py-1 gap-1.5 font-semibold'

    return (
      <div
        className={`inline-flex items-center rounded-lg border bg-slate-50 text-slate-500 border-slate-200 max-w-full ${tamanhoClasses} ${className}`}
        title="Proprietário: —"
      >
        <span className="font-bold uppercase tracking-wider text-[10px] opacity-70 shrink-0">
          Dono:
        </span>
        <span className="truncate font-semibold text-slate-600">{nome?.trim() || '—'}</span>
      </div>
    )
  }

  const nomeExibicao = nome?.trim() || 'Não informado'

  // Configuração de estilo e cor por tipo de proprietário (Construtora, Locadora, Prestadora)
  let estilo = {
    bg: 'bg-emerald-50 text-emerald-950 border-emerald-300 ring-1 ring-emerald-200/70',
    dot: 'bg-emerald-600',
    icone: <Building2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />,
    labelTipo: 'Construtora',
  }

  if (tipoNorm === 'locadora') {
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
