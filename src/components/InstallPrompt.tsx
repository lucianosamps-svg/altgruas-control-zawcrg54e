import React, { useEffect, useState, useCallback } from 'react'
import {
  Download,
  X,
  Share2,
  PlusSquare,
  ShieldCheck,
  Monitor,
  Smartphone,
  HelpCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

// Armazenamento global em memória do evento capturado para permitir acionamento de qualquer componente
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null
const promptListeners = new Set<(prompt: BeforeInstallPromptEvent | null) => void>()

export function setGlobalPrompt(prompt: BeforeInstallPromptEvent | null) {
  globalDeferredPrompt = prompt
  promptListeners.forEach((listener) => listener(prompt))
}

export function useInstallPromptState() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(globalDeferredPrompt)
  const [isStandalone, setIsStandalone] = useState(false)
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        ('standalone' in window.navigator &&
          (window.navigator as unknown as { standalone: boolean }).standalone === true)
      setIsStandalone(standalone)
    }

    checkStandalone()

    const ua = window.navigator.userAgent.toLowerCase()
    setIsIOS(/iphone|ipad|ipod/.test(ua))

    const listener = (p: BeforeInstallPromptEvent | null) => setPrompt(p)
    promptListeners.add(listener)

    return () => {
      promptListeners.delete(listener)
    }
  }, [])

  return { prompt, isStandalone, isIOS }
}

const DISMISS_KEY = 'altgruas_pwa_dismissed_v4'

export interface InstallPromptProps {
  /** Se habilitado, o banner flutuante automático só pode aparecer para usuários já autenticados */
  onlyAuthenticated?: boolean
}

export function InstallPrompt({ onlyAuthenticated = true }: InstallPromptProps) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    globalDeferredPrompt,
  )
  const [showBanner, setShowBanner] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [showHelpModal, setShowHelpModal] = useState(false)

  // Checa se há sessão ativa salva no localStorage pelo Supabase ou contexto
  const checkIsAuthenticated = useCallback(() => {
    if (!onlyAuthenticated) return true
    try {
      // O client do Supabase persiste auth tokens no localStorage com chave 'sb-<project-ref>-auth-token'
      // Também podemos verificar se a rota atual NÃO é a rota pública de login
      if (typeof window !== 'undefined') {
        const path = window.location.pathname
        if (path === '/login') return false
        const hasSbToken = Object.keys(localStorage).some(
          (k) => k.startsWith('sb-') && k.endsWith('-auth-token'),
        )
        return hasSbToken
      }
    } catch {
      // Se der erro ao ler storage
    }
    return false
  }, [onlyAuthenticated])

  useEffect(() => {
    // 1. Detectar se já está rodando standalone (já instalado)
    const isInStandaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in window.navigator &&
        (window.navigator as unknown as { standalone: boolean }).standalone === true)

    if (isInStandaloneMode) {
      setIsStandalone(true)
      return
    }

    // 2. Identificar sistema operacional
    const ua = window.navigator.userAgent.toLowerCase()
    const isIosDevice = /iphone|ipad|ipod/.test(ua)
    setIsIOS(isIosDevice)

    // 3. Capturar evento nativo `beforeinstallprompt`
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      const promptEvent = e as BeforeInstallPromptEvent
      setGlobalPrompt(promptEvent)
      setDeferredPrompt(promptEvent)

      // Regra UX 1: NÃO exibir antes do login. Só exibe se já estiver autenticado e não dispensado nas últimas 48h
      const isAuthenticated = checkIsAuthenticated()
      if (isAuthenticated) {
        const dismissedTime = localStorage.getItem(DISMISS_KEY)
        if (!dismissedTime || Date.now() - parseInt(dismissedTime, 10) > 48 * 60 * 60 * 1000) {
          setShowBanner(true)
        }
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    // Se já tinha sido capturado anteriormente
    if (globalDeferredPrompt && checkIsAuthenticated()) {
      const dismissedTime = localStorage.getItem(DISMISS_KEY)
      if (!dismissedTime || Date.now() - parseInt(dismissedTime, 10) > 48 * 60 * 60 * 1000) {
        setShowBanner(true)
      }
    }

    // No iOS Safari onde beforeinstallprompt não existe, mostra banner educacional apenas DEPOIS de autenticado
    if (
      isIosDevice &&
      ua.includes('safari') &&
      !ua.includes('chrome') &&
      !ua.includes('crios') &&
      checkIsAuthenticated()
    ) {
      const dismissedTime = localStorage.getItem(DISMISS_KEY)
      if (!dismissedTime || Date.now() - parseInt(dismissedTime, 10) > 48 * 60 * 60 * 1000) {
        const timer = setTimeout(() => setShowBanner(true), 2500)
        return () => clearTimeout(timer)
      }
    }

    // 4. Tratar conclusão da instalação
    const handleAppInstalled = () => {
      setShowBanner(false)
      setShowHelpModal(false)
      setGlobalPrompt(null)
      setDeferredPrompt(null)
      setIsStandalone(true)
      localStorage.setItem(DISMISS_KEY, Date.now().toString())
    }
    window.addEventListener('appinstalled', handleAppInstalled)

    // Escuta evento customizado para acionar a instalação de qualquer botão da UI
    const handleTriggerManual = () => {
      if (globalDeferredPrompt) {
        handleInstallClick()
      } else {
        setShowHelpModal(true)
      }
    }
    window.addEventListener('trigger-pwa-install', handleTriggerManual)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleAppInstalled)
      window.removeEventListener('trigger-pwa-install', handleTriggerManual)
    }
  }, [])

  const handleDismiss = () => {
    setShowBanner(false)
    localStorage.setItem(DISMISS_KEY, Date.now().toString())
  }

  const handleInstallClick = useCallback(async () => {
    const promptToUse = deferredPrompt || globalDeferredPrompt
    if (promptToUse) {
      try {
        await promptToUse.prompt()
        const choice = await promptToUse.userChoice
        if (choice.outcome === 'accepted') {
          setShowBanner(false)
          localStorage.setItem(DISMISS_KEY, Date.now().toString())
        }
      } catch (err) {
        console.warn('Erro ao acionar prompt de instalação:', err)
        setShowHelpModal(true)
      }
      setDeferredPrompt(null)
      setGlobalPrompt(null)
    } else {
      setShowHelpModal(true)
    }
  }, [deferredPrompt])

  if (isStandalone) {
    return null
  }

  return (
    <>
      {/* Banner Flutuante */}
      {showBanner && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:max-w-md z-50 animate-fade-in-up">
          <div className="bg-[#002B49] text-white p-4 rounded-2xl shadow-2xl border border-white/20 flex flex-col gap-3 backdrop-blur-md">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/icones-v36/icon-192.png"
                  alt="AltGruas Control"
                  className="w-11 h-11 rounded-xl object-contain shrink-0 shadow-lg border border-white/20 bg-[#001E33]"
                />
                <div>
                  <p className="font-bold text-sm text-white leading-tight">
                    Instalar AltGruas Control
                  </p>
                  <p className="text-xs text-white/80 leading-snug mt-0.5">
                    Adicione à área de trabalho ou celular para acesso rápido em campo e offline.
                  </p>
                </div>
              </div>
              <button
                onClick={handleDismiss}
                aria-label="Dispensar aviso"
                className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                onClick={() => {
                  setShowBanner(false)
                  setShowHelpModal(true)
                }}
                className="text-xs text-white/70 hover:text-white underline flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Como instalar?
              </button>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDismiss}
                  className="text-xs text-white/80 hover:text-white hover:bg-white/10 h-8 px-2.5"
                >
                  Agora não
                </Button>
                <Button
                  size="sm"
                  onClick={handleInstallClick}
                  className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-8 px-3.5 shadow-md flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isIOS ? 'Como Adicionar' : 'Instalar App'}</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Educacional detalhado para quando o navegador não expõe o prompt direto */}
      <Dialog open={showHelpModal} onOpenChange={setShowHelpModal}>
        <DialogContent className="max-w-md p-6 bg-white text-slate-800 rounded-2xl">
          <DialogHeader>
            <img
              src="/icones-v36/icon-192.png"
              alt="AltGruas Control"
              className="w-14 h-14 rounded-2xl mx-auto mb-2 shadow-md border border-slate-200 bg-[#002B49] object-contain"
            />
            <DialogTitle className="text-lg font-bold text-center text-[#002B49]">
              Instalar o AltGruas Control
            </DialogTitle>{' '}
            <DialogDescription className="text-xs text-center text-slate-500">
              O aplicativo é um PWA completo (Progressive Web App). Siga os passos conforme seu
              dispositivo:
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Opção 1: Chrome ou Edge no Computador (Desktop) */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <Monitor className="w-4 h-4 text-[#002B49]" />
                <span>No Computador (Chrome / Edge / Brave):</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
                <li>
                  Clique no ícone de <strong>instalação</strong> (computador com seta para baixo) na
                  barra de endereços, à direita.
                </li>
                <li>
                  Ou clique no menu de <strong>três pontos (⋮)</strong> no canto superior do
                  navegador &gt; <strong>Salvar e Compartilhar</strong> (ou "Mais ferramentas") &gt;{' '}
                  <strong>"Instalar AltGruas Control"</strong>.
                </li>
                <li>
                  O ícone aparecerá diretamente na sua <strong>área de trabalho</strong> e no menu
                  Iniciar.
                </li>
              </ul>
            </div>

            {/* Opção 2: Android (Chrome / Samsung Internet) */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <Smartphone className="w-4 h-4 text-[#EA6A1E]" />
                <span>No Celular Android (Google Chrome):</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-600 pl-1">
                <li>
                  Toque no menu de <strong>três pontos (⋮)</strong> no canto superior direito.
                </li>
                <li>
                  Selecione <strong>"Instalar aplicativo"</strong> ou{' '}
                  <strong>"Adicionar à tela inicial"</strong>.
                </li>
                <li>
                  Confirme em <strong>"Instalar"</strong>. O ícone <strong>AltGruas</strong> será
                  fixado na tela do celular.
                </li>
              </ul>
            </div>

            {/* Opção 3: iPhone / iPad (Safari) */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <Share2 className="w-4 h-4 text-[#002B49]" />
                <span>No iPhone / iPad (Safari):</span>
              </div>
              <div className="space-y-1.5 text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-[#002B49] text-white flex items-center justify-center font-bold text-[10px]">
                    1
                  </span>
                  <span>
                    Toque no botão <strong>Compartilhar</strong>{' '}
                    <Share2 className="w-3.5 h-3.5 inline text-[#EA6A1E]" /> na barra inferior do
                    Safari.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-[#002B49] text-white flex items-center justify-center font-bold text-[10px]">
                    2
                  </span>
                  <span>
                    Role e toque em <strong>Adicionar à Tela de Início</strong>{' '}
                    <PlusSquare className="w-3.5 h-3.5 inline text-[#EA6A1E]" />.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-[#002B49] text-white flex items-center justify-center font-bold text-[10px]">
                    3
                  </span>
                  <span>
                    Toque em <strong>Adicionar</strong> no canto superior direito.
                  </span>{' '}
                </div>
              </div>
            </div>

            <Button
              onClick={() => setShowHelpModal(false)}
              className="w-full bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs h-10 mt-2"
            >
              Entendido
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

// Disparador manual para qualquer botão da interface (Sidebar, Topbar, Settings)
export function triggerPwaInstall() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('trigger-pwa-install'))
  }
}
