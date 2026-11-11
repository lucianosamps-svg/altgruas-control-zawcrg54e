import { useEffect, useState } from 'react'
import {
  Sparkles,
  RefreshCw,
  X,
  ArrowUpCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  subscribeAppUpdate,
  aplicarAtualizacao,
  markVersionDismissed,
  type AppUpdateState,
} from '@/services/appUpdateService'

/**
 * Banner / Card Universal de Aviso de Atualização
 * - Aparece quando a versão publicada é mais nova que a que o usuário já viu
 * - Não intrusivo: fica posicionado no canto inferior, permitindo continuar usando o app normalmente
 * - Mostra: "Novidade na versão X.Y.Z", resumo e a lista do que foi atualizado (notas em português)
 * - Botão "Entendi" para dispensar e registrar no localStorage que essa versão já foi vista
 * - Se houver service worker esperando ativação ou nova versão no servidor, botão "Atualizar agora" recarrega
 * - Estilo visual oficial AltGruas: azul institucional (#002B49), laranja de destaque (#EA6A1E), Inter, cards arredondados
 */
export function BannerAtualizacaoApp() {
  const [updateState, setUpdateState] = useState<AppUpdateState | null>(null)
  const [dispensado, setDispensado] = useState(false)
  const [atualizando, setAtualizando] = useState(false)
  const [mostrarDetalhes, setMostrarDetalhes] = useState(true)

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

  const handleEntendi = () => {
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

  const versaoAlvo = updateState.latestVersion || updateState.currentVersion
  const versaoExibicao = versaoAlvo ? `v${versaoAlvo.replace(/^v/i, '')}` : 'Nova versão'
  const temDestaques = Array.isArray(updateState.highlights) && updateState.highlights.length > 0
  const titulo = updateState.title || `Novidade na versão ${versaoExibicao}`
  const resumo =
    updateState.summary || 'Confira o que foi aprimorado no AltGruas Control nesta publicação.'

  // Se a razão for 'version_check' ou 'sw', o bundle atual ainda não está na versão remota
  const requerRecarregar = updateState.reason === 'sw' || updateState.reason === 'version_check'

  return (
    <aside
      aria-label="Aviso de atualização com notas da versão"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md z-50 pointer-events-auto animate-fade-in-up"
    >
      <div className="bg-[#002B49] text-white p-3.5 sm:p-4 rounded-2xl shadow-2xl border-2 border-[#EA6A1E] flex flex-col gap-3 backdrop-blur-md">
        {/* Cabeçalho do aviso */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EA6A1E] text-white flex items-center justify-center shrink-0 shadow-md mt-0.5">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-extrabold text-sm text-white leading-tight">{titulo}</p>
                <span className="bg-[#EA6A1E]/30 text-[#FF9E59] border border-[#EA6A1E]/60 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded">
                  {versaoExibicao}
                </span>
              </div>
              <p className="text-xs text-slate-200 mt-1 leading-snug">{resumo}</p>
            </div>
          </div>
          <button
            onClick={handleEntendi}
            aria-label="Fechar aviso de atualização"
            title="Entendi"
            className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* O que mudou nesta versão */}
        {temDestaques && (
          <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 sm:p-3 text-xs flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setMostrarDetalhes((prev) => !prev)}
              className="flex items-center justify-between text-left font-bold text-[#FF9E59] hover:text-[#FFAE73] transition-colors w-full"
            >
              <span className="flex items-center gap-1.5">
                <span>O que foi atualizado:</span>
              </span>
              {mostrarDetalhes ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-300" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              )}
            </button>

            {mostrarDetalhes && (
              <ul className="space-y-1.5 mt-1 text-slate-100 pr-1 max-h-36 overflow-y-auto">
                {updateState.highlights!.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 leading-snug text-[11.5px]">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#EA6A1E] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Rodapé de Ações */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
          <span className="text-[11px] text-slate-300 font-mono">
            AltGruas Control {versaoExibicao}
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleEntendi}
              disabled={atualizando}
              className="text-xs text-white/90 hover:text-white hover:bg-white/10 h-8 px-3 font-semibold"
            >
              Entendi
            </Button>

            {requerRecarregar && (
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
                    <span>Recarregar</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}
