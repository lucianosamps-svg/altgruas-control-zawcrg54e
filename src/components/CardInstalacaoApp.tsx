import React, { useEffect, useState } from 'react'
import {
  Download,
  Monitor,
  RefreshCw,
  Share2,
  Smartphone,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  useInstallPromptState,
  setGlobalPrompt,
  type BeforeInstallPromptEvent,
} from '@/components/InstallPrompt'

/**
 * CTA fixo de instalação do app (PWA) — presente no dashboard de TODOS os perfis.
 *
 * Regra do produto: o card NUNCA desaparece, mesmo quando o app já está
 * instalado, porque o usuário pode perder o ícone/instalação e precisa de um
 * lugar fixo para reinstalar/recuperar o atalho.
 *
 * Estados:
 * - 'nativo': navegador expôs o evento beforeinstallprompt → botão dispara o prompt nativo.
 * - 'instalado': app já em modo standalone (ou app relacionado instalado) → mantém visível
 *   com orientação de recuperação/reinstalação do atalho.
 * - 'manual': navegador sem suporte ao prompt (ex.: iOS Safari) → passo a passo manual.
 */
export function CardInstalacaoApp() {
  const { prompt, isStandalone, isIOS } = useInstallPromptState()
  const [instalado, setInstalado] = useState(isStandalone)
  const [mostrarPassoAPasso, setMostrarPassoAPasso] = useState(false)
  const [aguardandoResposta, setAguardandoResposta] = useState(false)

  // Sincroniza o estado de instalado com o hook e com o evento appinstalled
  useEffect(() => {
    if (isStandalone) setInstalado(true)

    const handleAppInstalled = () => setInstalado(true)
    window.addEventListener('appinstalled', handleAppInstalled)

    // Detecta apps relacionados já instalados (Chrome/Android), quando disponível
    const nav = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<Array<unknown>>
    }
    if (typeof nav.getInstalledRelatedApps === 'function') {
      nav
        .getInstalledRelatedApps()
        .then((apps) => {
          if (apps && apps.length > 0) setInstalado(true)
        })
        .catch(() => {
          // Silencioso: nem todo navegador suporta a API
        })
    }

    return () => {
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [isStandalone])

  const instalarAgora = async () => {
    const evento: BeforeInstallPromptEvent | null = prompt
    if (!evento) return
    try {
      setAguardandoResposta(true)
      await evento.prompt()
      await evento.userChoice
    } catch (err) {
      console.warn('Não foi possível abrir o prompt de instalação:', err)
      setMostrarPassoAPasso(true)
    } finally {
      // O evento de instalação é de uso único
      setGlobalPrompt(null)
      setAguardandoResposta(false)
    }
  }

  const estado: 'nativo' | 'instalado' | 'manual' = instalado
    ? 'instalado'
    : prompt
      ? 'nativo'
      : 'manual'

  return (
    <div className="rounded-3xl border border-[#002B49]/20 bg-gradient-to-br from-[#002B49] via-[#003D7A] to-[#004A99] p-5 sm:p-6 text-white shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <img
          src="/icones-v36/icon-192.png"
          alt="AltGruas Control"
          className="w-12 h-12 rounded-xl object-contain shrink-0 bg-[#001E33] border border-white/20 shadow-md"
        />

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-black tracking-tight">
              Instalar o AltGruas Control no seu aparelho
            </h3>
            {estado === 'instalado' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-100 text-[10px] font-bold uppercase tracking-wider">
                App instalado
              </span>
            )}
          </div>
          <p className="text-xs text-white/80 leading-relaxed">
            {estado === 'instalado'
              ? 'Perdeu o ícone ou trocou de aparelho? Reinstale ou recupere o atalho seguindo o passo a passo abaixo — o acesso rápido pela tela inicial continua funcionando offline.'
              : 'Acesso rápido pela tela inicial do celular ou do computador, com funcionamento offline para uso em campo.'}
          </p>
        </div>

        {estado === 'nativo' && (
          <div className="shrink-0 flex flex-col items-start sm:items-end gap-1">
            <Button
              onClick={instalarAgora}
              disabled={aguardandoResposta}
              className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-10 px-4 rounded-xl shadow-md gap-2 w-full sm:w-auto"
            >
              <Download className="w-4 h-4" />
              <span>{isIOS ? 'Ver como instalar' : 'Instalar agora'}</span>
            </Button>
            <button
              onClick={() => setMostrarPassoAPasso((v) => !v)}
              className="text-[11px] text-white/70 hover:text-white underline flex items-center gap-1"
            >
              Não apareceu a janela? Ver passo a passo
              {mostrarPassoAPasso ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>
        )}

        {estado === 'manual' && (
          <p className="shrink-0 text-[11px] text-white/70 sm:text-right">
            Instalação manual pelo próprio navegador — siga o passo a passo abaixo.
          </p>
        )}

        {estado === 'instalado' && (
          <div className="shrink-0 flex items-center gap-2 text-[11px] text-white/70 sm:text-right">
            <RefreshCw className="w-4 h-4 text-emerald-300" />
            <span>
              Atalho recuperável a qualquer momento por este card — sem precisar procurar no
              navegador.
            </span>
          </div>
        )}
      </div>

      {/* Passo a passo: sempre visível nos estados manual/instalado; opcional no nativo */}
      {(estado === 'manual' || estado === 'instalado' || mostrarPassoAPasso) && (
        <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div
            className={`p-3 rounded-2xl bg-white/10 border space-y-1.5 ${
              isIOS ? 'border-white/40' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-white">
              <Share2 className="w-4 h-4 text-[#FF8C42]" />
              <span>iPhone / iPad (Safari)</span>
            </div>
            <ol className="list-decimal list-inside text-white/80 space-y-0.5">
              <li>
                Toque no botão <strong>Compartilhar</strong> na barra inferior.
              </li>
              <li>
                Role e toque em <strong>Adicionar à Tela de Início</strong>.
              </li>
              <li>
                Confirme em <strong>Adicionar</strong>.
              </li>
            </ol>
          </div>

          <div
            className={`p-3 rounded-2xl bg-white/10 border space-y-1.5 ${
              !isIOS ? 'border-white/40' : 'border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-white">
              <Smartphone className="w-4 h-4 text-[#FF8C42]" />
              <span>Android (Chrome)</span>
            </div>
            <ol className="list-decimal list-inside text-white/80 space-y-0.5">
              <li>
                Toque no menu de <strong>três pontos (⋮)</strong> do navegador.
              </li>
              <li>
                Escolha <strong>Instalar aplicativo</strong> ou{' '}
                <strong>Adicionar à tela inicial</strong>.
              </li>
              <li>
                Confirme em <strong>Instalar</strong>.
              </li>
            </ol>
          </div>

          <div className="p-3 rounded-2xl bg-white/10 border border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-white">
              <Monitor className="w-4 h-4 text-[#FF8C42]" />
              <span>Computador (Chrome / Edge)</span>
            </div>
            <ol className="list-decimal list-inside text-white/80 space-y-0.5">
              <li>
                Clique no ícone de <strong>instalação</strong> na barra de endereços.
              </li>
              <li>
                Ou use o menu <strong>⋮</strong> &gt; <strong>Instalar AltGruas Control</strong>.
              </li>
              <li>
                O atalho entra na <strong>área de trabalho</strong> e no menu Iniciar.
              </li>
            </ol>
          </div>
        </div>
      )}
    </div>
  )
}
