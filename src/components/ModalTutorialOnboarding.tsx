import React from 'react'
import { useOnboarding } from '@/context/OnboardingContext'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ChevronRight, ChevronLeft, Sparkles, X, Shield, BookOpen } from 'lucide-react'

export function ModalTutorialOnboarding() {
  const {
    tutorialAberto,
    fecharTutorial,
    pularTutorial,
    telaAtual,
    proximaTela,
    telaAnterior,
    irParaTela,
    fluxoAtivo,
  } = useOnboarding()

  if (!tutorialAberto || !fluxoAtivo) return null

  const telas = fluxoAtivo.telas || []
  const totalTelas = telas.length
  const tela = telas[telaAtual] || telas[0]
  const isUltimaTela = telaAtual === totalTelas - 1

  return (
    <Dialog open={tutorialAberto} onOpenChange={(aberto) => !aberto && fecharTutorial()}>
      <DialogContent
        className="w-[92vw] max-w-md p-0 overflow-hidden bg-white rounded-3xl border border-slate-200 shadow-2xl z-50 text-[#1A1A1A]"
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        {/* Header Visual com Identidade AltGruas: Azul #004A99 e Laranja #F48024 */}
        <div className="bg-[#004A99] text-white p-6 relative">
          <div className="flex items-center justify-between pr-8">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F48024] animate-pulse" />
              <span className="text-[11px] font-black uppercase tracking-wider text-[#F48024]">
                {fluxoAtivo.isTourCurtoAdmin ? 'Destaques do Perfil' : 'Tutorial do Perfil'}
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-white/80 bg-white/10 px-2 py-0.5 rounded-full">
              {telaAtual + 1} de {totalTelas}
            </span>
          </div>

          <div className="mt-2">
            <DialogTitle className="text-xl font-black uppercase tracking-tight text-white leading-tight">
              {tela.titulo}
            </DialogTitle>
            <DialogDescription className="text-xs text-white/80 mt-1 font-medium">
              {fluxoAtivo.perfilNome} • {fluxoAtivo.subtitulo}
            </DialogDescription>
          </div>

          {/* Botão fechar discreto no canto */}
          <button
            onClick={pularTutorial}
            className="absolute top-4 right-4 p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            title="Fechar tutorial"
            aria-label="Fechar tutorial"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo da Tela: Texto curto (máx 3 linhas) em linguagem simples, sem jargão */}
        <div className="p-6 space-y-6 bg-white min-h-[160px] flex flex-col justify-between">
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#F0F0F0] p-4 border border-slate-200/80">
              <p className="text-sm md:text-base text-[#1A1A1A] leading-relaxed font-medium">
                {tela.texto}
              </p>
            </div>

            {/* Dica de usabilidade do tour do admin */}
            {fluxoAtivo.isTourCurtoAdmin && (
              <p className="text-[11px] text-slate-500 italic">
                Acesso global administrativo: configure cadastros, analise alertas e atenda
                solicitações.
              </p>
            )}
          </div>

          {/* Indicador de progresso em pontos */}
          <div className="flex items-center justify-center gap-2 py-1">
            {telas.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => irParaTela(idx)}
                aria-label={`Ir para etapa ${idx + 1}`}
                className={`transition-all rounded-full ${
                  idx === telaAtual
                    ? 'w-7 h-2 bg-[#F48024]'
                    : 'w-2 h-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Rodapé com botões de ação: Continuar / Começar a usar + Pular tutorial */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={pularTutorial}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 order-2 sm:order-1 h-9"
          >
            Pular tutorial
          </Button>

          <div className="flex items-center gap-2 order-1 sm:order-2 w-full sm:w-auto">
            {telaAtual > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={telaAnterior}
                className="text-xs font-bold text-slate-700 h-10 px-3 border-slate-300"
              >
                <ChevronLeft className="w-4 h-4 mr-0.5" /> Voltar
              </Button>
            )}

            <Button
              type="button"
              onClick={proximaTela}
              className="flex-1 sm:flex-initial bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-10 px-5 rounded-xl shadow-md min-w-[140px] flex items-center justify-center gap-1.5"
            >
              <span>{isUltimaTela ? 'Começar a usar' : 'Continuar'}</span>
              <ChevronRight className="w-4 h-4 text-[#F48024]" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
