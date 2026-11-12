import { Badge } from '@/components/ui/badge'
import { MapPin } from 'lucide-react'
import { seloTerritorio, type CanalResumo } from '@/types/canais'

interface BadgeTerritorioProps {
  canal?: Partial<CanalResumo> | null
  className?: string
  tamanho?: 'sm' | 'md'
}

/**
 * Selo de território do gestor.
 *
 * Existe para responder a pergunta "de onde esse gestor é gestor?" em qualquer
 * tela onde o perfil apareça: navbar, lista de usuários, carteira, auditoria.
 * Sem selo para operação própria (SC/Fator 4), que não tem território a exibir.
 */
export function BadgeTerritorio({ canal, className = '', tamanho = 'md' }: BadgeTerritorioProps) {
  const texto = seloTerritorio(canal)
  if (!texto) return null

  const ehWhiteLabel = canal?.canalTipo === 'whitelabel'

  const classes = ehWhiteLabel
    ? 'bg-violet-50 text-violet-800 border-violet-300'
    : 'bg-sky-50 text-sky-800 border-sky-300'

  const tamanhoClasses = tamanho === 'sm' ? 'text-[10px] px-1.5 py-0.5' : 'text-[11px] px-2 py-0.5'

  return (
    <Badge
      variant="outline"
      className={`gap-1 font-bold whitespace-nowrap ${classes} ${tamanhoClasses} ${className}`}
      title={
        ehWhiteLabel
          ? 'White label: mensalidade fixa, a receita das construtoras é do parceiro'
          : `Gestor comissionado: ${canal?.percentualComissao ?? 0}% da recorrente do território`
      }
    >
      <MapPin className="w-3 h-3" />
      {texto}
    </Badge>
  )
}
