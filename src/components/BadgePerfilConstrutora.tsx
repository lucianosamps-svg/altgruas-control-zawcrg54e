import React from 'react'
import { Badge } from '@/components/ui/badge'
import { PerfilAcessoConstrutora } from '@/types/prontuario'
import { CheckCircle2, Sparkles, Building, Clock, Ban } from 'lucide-react'

interface BadgePerfilConstrutoraProps {
  perfil?: PerfilAcessoConstrutora
  clienteBase?: boolean
  clienteNero?: boolean
  statusComercial?: 'ativo' | 'somente_leitura' | 'suspenso'
  className?: string
  tamanho?: 'sm' | 'md' | 'lg'
}

export function BadgePerfilConstrutora({
  perfil,
  clienteBase,
  clienteNero,
  statusComercial,
  className = '',
  tamanho = 'md',
}: BadgePerfilConstrutoraProps) {
  // Se não foi passado perfil pronto, calcula
  let p: PerfilAcessoConstrutora = perfil || 'demonstracao'
  if (!perfil) {
    if (statusComercial === 'suspenso') {
      p = 'suspenso'
    } else if (clienteBase && clienteNero) {
      p = 'base_nero'
    } else if (clienteBase) {
      p = 'base'
    } else if (clienteNero) {
      p = 'nero'
    } else {
      p = 'demonstracao'
    }
  }

  const tamanhoClasses = {
    sm: 'text-[10px] px-2 py-0.5 font-bold',
    md: 'text-xs px-2.5 py-1 font-bold',
    lg: 'text-sm px-3 py-1.5 font-extrabold',
  }[tamanho]

  if (p === 'suspenso' || statusComercial === 'suspenso') {
    return (
      <Badge
        variant="outline"
        className={`bg-rose-50 text-rose-700 border-rose-300 gap-1.5 ${tamanhoClasses} ${className}`}
      >
        <Ban className="w-3 h-3" />
        Acesso Suspenso
      </Badge>
    )
  }

  if (p === 'base_nero') {
    return (
      <Badge
        variant="outline"
        className={`bg-emerald-50 text-emerald-800 border-emerald-300 gap-1.5 ${tamanhoClasses} ${className}`}
      >
        <Sparkles className="w-3 h-3 text-emerald-600" />
        Base + NeRo
      </Badge>
    )
  }

  if (p === 'base') {
    return (
      <Badge
        variant="outline"
        className={`bg-[#002B49]/10 text-[#002B49] border-[#002B49]/30 gap-1.5 ${tamanhoClasses} ${className}`}
      >
        <Building className="w-3 h-3 text-[#002B49]" />
        Cliente da Base
      </Badge>
    )
  }

  if (p === 'nero') {
    return (
      <Badge
        variant="outline"
        className={`bg-purple-50 text-purple-800 border-purple-300 gap-1.5 ${tamanhoClasses} ${className}`}
      >
        <CheckCircle2 className="w-3 h-3 text-purple-600" />
        Cliente NeRo
      </Badge>
    )
  }

  // Demonstração
  return (
    <Badge
      variant="outline"
      className={`bg-orange-50 text-orange-900 border-orange-300 gap-1.5 ${tamanhoClasses} ${className}`}
    >
      <Clock className="w-3 h-3 text-[#EA6A1E]" />
      Demonstração
    </Badge>
  )
}
