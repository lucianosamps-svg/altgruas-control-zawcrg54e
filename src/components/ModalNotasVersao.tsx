import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CheckCircle2, History, Sparkles, X } from 'lucide-react'
import { APP_VERSION_HISTORY, APP_VERSION } from '@/config/version'

interface ModalNotasVersaoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Modal que exibe o histórico resumido das versões do AltGruas Control
 * Pode ser aberto pelo usuário para consultar o que mudou nas versões recentes (v0.157 a v0.163).
 */
export function ModalNotasVersao({ open, onOpenChange }: ModalNotasVersaoProps) {
  const [versaoAtiva, setVersaoAtiva] = useState<string>(APP_VERSION)

  const versaoSelecionada =
    APP_VERSION_HISTORY.find((item) => item.version === versaoAtiva) || APP_VERSION_HISTORY[0]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden border-[#002B49]/20">
        <DialogHeader className="p-5 bg-[#002B49] text-white flex flex-row items-center justify-between shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#EA6A1E] text-white flex items-center justify-center shadow-sm">
                <History className="w-4 h-4" />
              </div>
              <DialogTitle className="text-base font-extrabold text-white">
                Histórico de Atualizações
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-200">
              Acompanhe o que foi aprimorado no AltGruas Control em cada publicação.
            </DialogDescription>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </DialogHeader>

        {/* Seletor de versões */}
        <div className="p-3 bg-slate-100 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {APP_VERSION_HISTORY.map((item) => {
            const isSelecionada = item.version === versaoAtiva
            const isAtual = item.version === APP_VERSION
            return (
              <button
                key={item.version}
                type="button"
                onClick={() => setVersaoAtiva(item.version)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                  isSelecionada
                    ? 'bg-[#002B49] text-white shadow-sm'
                    : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-300'
                }`}
              >
                <span>v{item.version}</span>
                {isAtual && (
                  <Badge className="bg-[#EA6A1E] text-white text-[9px] px-1 py-0 h-3.5 uppercase font-sans">
                    Atual
                  </Badge>
                )}
              </button>
            )
          })}
        </div>

        {/* Detalhes da versão selecionada */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 text-slate-800">
          {versaoSelecionada ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div>
                  <h4 className="font-extrabold text-sm text-[#002B49] flex items-center gap-2">
                    <span>{versaoSelecionada.title || `Versão ${versaoSelecionada.version}`}</span>
                  </h4>
                  {versaoSelecionada.date && (
                    <span className="text-[11px] text-slate-500 font-mono">
                      Publicada em {versaoSelecionada.date}
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs font-bold text-[#EA6A1E] bg-[#EA6A1E]/10 border border-[#EA6A1E]/20 px-2 py-0.5 rounded-md">
                  v{versaoSelecionada.version}
                </span>
              </div>

              {versaoSelecionada.summary && (
                <p className="text-xs text-slate-600 leading-relaxed font-medium bg-slate-50 p-2.5 rounded-lg border border-slate-200/60">
                  {versaoSelecionada.summary}
                </p>
              )}

              {versaoSelecionada.highlights && versaoSelecionada.highlights.length > 0 && (
                <div className="space-y-2 pt-1">
                  <span className="text-xs font-bold text-slate-900 block">
                    O que foi atualizado nesta versão:
                  </span>
                  <ul className="space-y-1.5">
                    {versaoSelecionada.highlights.map((destaque, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-slate-700 leading-snug"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#EA6A1E] shrink-0 mt-0.5" />
                        <span>{destaque}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Nenhuma nota encontrada para esta versão.</p>
          )}
        </div>

        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 font-mono">
            AltGruas Control · v{APP_VERSION}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="text-xs h-8"
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
