import { useEffect, useState } from 'react'
import { Sparkles, RefreshCw, X, ArrowUpCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  subscribeAppUpdate,
  aplicarAtualizacao,
  markVersionDismissed,
  type AppUpdateState,
} from '@/services/appUpdateService'
import { APP_VERSION } from '@/config/version'

/**
 * Banner / CTA Universal de Nova Versão Disponível
 * - Funciona em TODAS as rotas, autenticado ou não (inclusive /login, /termos, /solicitar-acesso, /portal)
 * - Visual com as cores oficiais AltGruas (#002B49 e #EA6A1E), discreto mas de destaque imediato
 * - Permite atualização em 1 clique com limpeza de cache e recarregamento seguro
 * - Protegido contra loop de repetição após o reload
 */
export function BannerAtualizacaoApp() {
  const [updateState, setUpdateState] = useState<AppUpdateState | null>(null)
  const [dispensado, setDispensado] = useState(false)
  const [atualizando, setAtualizando] = useState(false)

  useEffect(() => {
    const unsubscribe = subscribeAppUpdate((state) => {
      if (state.hasUpdate) {
        setUpdateState(state)
        setDispensado(false)
      }
    })

    return () => {
      unsubscribe()
    }
  }, [])

  if (!updateState?.hasUpdate || dispensado) {
    return null
  }

  const handleDispensar = () => {
    setDispensado(true)
    if (updateState?.latestVersion) {
      markVersionDismissed(updateState.latestVersion)
    }
  }

  const handleAtualizar = async () => {
    if (atualizando) return
    setAtualizando(true)
    await aplicarAtualizacao()
  }

  const versaoExibicao = updateState.latestVersion ? `v${updateState.latestVersion}` : 'Nova versão'

  return (
    <aside
      aria-label="Atualização disponível"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:max-w-md z-50 pointer-events-auto animate-fade-in-up"
    >
      <div className="bg-[#002B49] text-white p-3.5 sm:p-4 rounded-2xl shadow-2xl border-2 border-[#EA6A1E] flex flex-col gap-2.5 backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EA6A1E] text-white flex items-center justify-center shrink-0 shadow-md">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-extrabold text-sm text-white leading-tight">
                  Nova versão disponível!
                </p>
                <span className="bg-[#EA6A1E]/30 text-[#FF9E59] border border-[#EA6A1E]/60 text-[10px] font-mono font-bold px-1.5 py-0.2 rounded">
                  {versaoExibicao}
                </span>
              </div>
              <p className="text-xs text-slate-200 mt-0.5 leading-snug">
                Toque para atualizar e aplicar as melhorias mais recentes do AltGruas Control.
              </p>
            </div>
          </div>
          <button
            onClick={handleDispensar}
            aria-label="Lembrar mais tarde"
            title="Lembrar mais tarde"
            className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
          <span className="text-[11px] text-slate-300 font-mono">Atual: v{APP_VERSION}</span>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDispensar}
              disabled={atualizando}
              className="text-xs text-white/80 hover:text-white hover:bg-white/10 h-8 px-2.5"
            >
              Depois
            </Button>
            <Button
              size="sm"
              onClick={handleAtualizar}
              disabled={atualizando}
              className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-8 px-3.5 shadow-md flex items-center gap-1.5 focus:ring-2 focus:ring-[#EA6A1E]/50"
            >
              {atualizando ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Atualizando...</span>
                </>
              ) : (
                <>
                  <ArrowUpCircle className="w-3.5 h-3.5" />
                  <span>Atualizar agora</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </aside>
  )
}
