import React, { useEffect, useState } from 'react'
import { Download, X, Share2, PlusSquare, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

const DISMISS_KEY = 'altgruas_pwa_dismissed'

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [showPrompt, setShowPrompt] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [showIOSGuide, setShowIOSGuide] = useState(false)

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

    // 2. Verificar se foi dispensado recentemente pelo usuário
    const dismissedTime = localStorage.getItem(DISMISS_KEY)
    if (dismissedTime) {
      const parsed = parseInt(dismissedTime, 10)
      // Relembrar após 14 dias se o usuário ainda não tiver instalado
      if (Date.now() - parsed < 14 * 24 * 60 * 60 * 1000) {
        return
      }
    }

    // 3. Detectar iOS Safari
    const ua = window.navigator.userAgent.toLowerCase()
    const isIosDevice = /iphone|ipad|ipod/.test(ua)
    const isSafari = ua.includes('safari') && !ua.includes('chrome') && !ua.includes('crios')

    if (isIosDevice) {
      setIsIOS(true)
      if (isSafari) {
        // No iOS Safari, exibe após 3 segundos uma dica sutil
        const timer = setTimeout(() => setShowPrompt(true), 3000)
        return () => clearTimeout(timer)
      }
    }

    // 4. Capturar evento nativo `beforeinstallprompt` (Chrome, Edge, Samsung Internet, Android)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setShowPrompt(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    // Escutar quando o usuário instala
    const handleAppInstalled = () => {
      setShowPrompt(false)
      setDeferredPrompt(null)
      localStorage.setItem(DISMISS_KEY, Date.now().toString())
    }
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const handleDismiss = () => {
    setShowPrompt(false)
    setShowIOSGuide(false)
    localStorage.setItem(DISMISS_KEY, Date.now().toString())
  }

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt()
        const choice = await deferredPrompt.userChoice
        if (choice.outcome === 'accepted') {
          setShowPrompt(false)
          localStorage.setItem(DISMISS_KEY, Date.now().toString())
        }
      } catch (err) {
        console.warn('Erro ao acionar prompt de instalação:', err)
      }
      setDeferredPrompt(null)
    } else if (isIOS) {
      setShowIOSGuide(true)
    }
  }

  if (isStandalone || !showPrompt) {
    return null
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:max-w-md z-50 animate-fade-in-up">
      <div className="bg-[#0F4C5C] text-white p-4 rounded-2xl shadow-2xl border border-white/20 flex flex-col gap-3 backdrop-blur-md">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF8C42] flex items-center justify-center shrink-0 shadow-md">
              <ShieldCheck className="w-6 h-6 text-white stroke-[2.2]" />
            </div>
            <div>
              <p className="font-bold text-sm text-white leading-tight">
                Instalar Prontuário AltGruas
              </p>
              <p className="text-xs text-white/80 leading-snug mt-0.5">
                Acesse rápido em campo, direto da sua tela inicial e sem barra de navegação.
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

        {/* Instruções passo a passo para iOS */}
        {showIOSGuide && (
          <div className="bg-black/20 p-3 rounded-xl text-xs space-y-1.5 border border-white/10">
            <p className="font-semibold text-[#FF8C42]">Como instalar no iPhone/iPad:</p>
            <div className="flex items-center gap-2 text-white/90">
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center font-bold text-[10px] shrink-0">
                1
              </span>
              <span>
                Toque no botão <strong>Compartilhar</strong>{' '}
                <Share2 className="w-3.5 h-3.5 inline mx-0.5 text-[#FF8C42]" /> no Safari
              </span>
            </div>
            <div className="flex items-center gap-2 text-white/90">
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center font-bold text-[10px] shrink-0">
                2
              </span>
              <span>
                Role para baixo e selecione <strong>Adicionar à Tela de Início</strong>{' '}
                <PlusSquare className="w-3.5 h-3.5 inline mx-0.5 text-[#FF8C42]" />
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            className="text-xs text-white/80 hover:text-white hover:bg-white/10 h-8 px-3"
          >
            Agora não
          </Button>
          <Button
            size="sm"
            onClick={handleInstallClick}
            className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold text-xs h-8 px-3.5 shadow-md flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isIOS ? (showIOSGuide ? 'Entendi' : 'Como Adicionar') : 'Instalar App'}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
