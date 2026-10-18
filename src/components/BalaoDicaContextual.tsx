import React, { useEffect } from 'react'
import { useOnboarding } from '@/context/OnboardingContext'
import { Sparkles, X, Check, Info } from 'lucide-react'

/**
 * Toast/Balão global flutuante destacado em laranja #F48024.
 * Aparece uma única vez, na primeira execução da ação correspondente pelo perfil ativo.
 */
export function BalaoDicaContextualGlobal() {
  const { dicaAtiva, fecharDicaAtiva } = useOnboarding()

  // Auto-fechar após 10 segundos caso o usuário não clique
  useEffect(() => {
    if (!dicaAtiva) return
    const timer = setTimeout(() => {
      fecharDicaAtiva()
    }, 10000)
    return () => clearTimeout(timer)
  }, [dicaAtiva, fecharDicaAtiva])

  if (!dicaAtiva) return null

  return (
    <div className="fixed bottom-6 right-6 left-6 sm:left-auto sm:max-w-md z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
      <div className="bg-[#F48024] text-white p-4 rounded-2xl shadow-2xl border-2 border-white/40 ring-4 ring-[#F48024]/30 relative flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
          <Sparkles className="w-4 h-4 text-white" />
        </div>

        <div className="flex-1 pr-6 space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider bg-black/20 px-2 py-0.5 rounded-full text-white">
              Dica Contextual
            </span>
            <span className="text-xs font-black text-white">{dicaAtiva.titulo}</span>
          </div>
          <p className="text-xs text-white/95 font-medium leading-relaxed">{dicaAtiva.texto}</p>
        </div>

        <button
          type="button"
          onClick={fecharDicaAtiva}
          className="absolute top-2.5 right-2.5 p-1 rounded-full text-white/80 hover:text-white hover:bg-black/15 transition-colors"
          title="Dispensar dica"
          aria-label="Dispensar dica"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

/**
 * Componente inline opcional para renderizar dentro de um formulário/modal
 * se a dica ainda não foi vista.
 */
interface BalaoDicaInlineProps {
  titulo: string
  texto: string
  visivel: boolean
  onDispensar: () => void
}

export function BalaoDicaInline({ titulo, texto, visivel, onDispensar }: BalaoDicaInlineProps) {
  if (!visivel) return null

  return (
    <div className="rounded-2xl bg-[#F48024] text-white p-3.5 shadow-md border border-amber-300/40 relative flex items-start gap-2.5 animate-in fade-in">
      <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
        <Sparkles className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 pr-5 text-xs">
        <div className="flex items-center gap-1.5 font-black uppercase text-[10px] tracking-wider text-white/90">
          <span>{titulo}</span>
        </div>
        <p className="mt-0.5 text-white font-medium leading-snug">{texto}</p>
      </div>
      <button
        type="button"
        onClick={onDispensar}
        className="p-1 text-white/80 hover:text-white rounded-full hover:bg-black/10 transition-colors"
        title="Entendi"
      >
        <Check className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
