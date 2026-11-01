import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { HardDrive, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'

const STORAGE_KEY_COOKIE_NOTICE = 'altgruas_cookie_notice_accepted_v1'

/**
 * Banner único e discreto informando o uso de armazenamento local (LocalStorage / Service Worker)
 * estritamente técnico para funcionamento do aplicativo e modo offline em canteiro.
 * Sem rastreamento de terceiros, redes sociais ou cookies publicitários.
 * Gravado e lembrado uma única vez no localStorage.
 */
export function BannerArmazenamentoLocal() {
  const [visivel, setVisivel] = useState(false)

  useEffect(() => {
    try {
      const aceito = localStorage.getItem(STORAGE_KEY_COOKIE_NOTICE)
      if (!aceito) {
        setVisivel(true)
      }
    } catch {
      // Caso localStorage bloqueado
      setVisivel(false)
    }
  }, [])

  const handleEntendido = () => {
    try {
      localStorage.setItem(STORAGE_KEY_COOKIE_NOTICE, 'true')
    } catch {
      // ignora se indisponível
    }
    setVisivel(false)
  }

  if (!visivel) return null

  return (
    <aside
      aria-label="Aviso de armazenamento local"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-in fade-in slide-in-from-bottom-3 duration-300 pointer-events-auto"
    >
      <div className="bg-[#001726]/95 backdrop-blur-md text-white rounded-2xl border border-white/15 p-3.5 sm:p-4 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-white/10 text-[#FF8C42] flex items-center justify-center shrink-0 mt-0.5">
            <HardDrive className="w-4 h-4" />
          </div>
          <div className="text-[11px] sm:text-xs text-white/85 leading-relaxed">
            <p className="font-bold text-white text-xs mb-0.5">Armazenamento Local & PWA</p>
            <p>
              Utilizamos armazenamento local e cache offline estritamente para o funcionamento do
              aplicativo e relatórios de campo. Sem cookies de publicidade ou rastreadores de
              terceiros. Veja nossa{' '}
              <Link
                to="/privacidade"
                className="text-[#FF8C42] hover:underline font-semibold"
                onClick={(e) => e.stopPropagation()}
              >
                Privacidade
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="w-full sm:w-auto shrink-0 flex justify-end">
          <Button
            type="button"
            size="sm"
            onClick={handleEntendido}
            className="w-full sm:w-auto h-8 px-3.5 bg-[#FF8C42] hover:bg-[#E6782E] active:bg-[#CC651F] text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Ok, entendi</span>
          </Button>
        </div>
      </div>
    </aside>
  )
}
