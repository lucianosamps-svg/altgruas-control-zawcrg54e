import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Calculator,
  Loader2,
  LayoutDashboard,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { FERRAMENTA_ORCAMENTO_URL, abrirFerramentaOrcamento } from '@/config/links'
import logoAltGruasControl from '@/assets/imagemgerada1792255941688-6ee2c.png'

export default function OrcamentoExterno() {
  const navigate = useNavigate()
  const { session, hasProfile, isLadoCliente } = useAuth()
  const [iframeCarregado, setIframeCarregado] = useState(false)
  const [mostrarAvisoNaoCarregou, setMostrarAvisoNaoCarregou] = useState(false)
  const [chaveRecarregar, setChaveRecarregar] = useState(0)

  // Temporizador para exibir aviso sutil caso a ferramenta demore ou bloqueie iframe
  useEffect(() => {
    setMostrarAvisoNaoCarregou(false)
    const timer = setTimeout(() => {
      // Exibe aviso discreto após 4 segundos para orientar o usuário
      setMostrarAvisoNaoCarregou(true)
    }, 4000)

    return () => clearTimeout(timer)
  }, [chaveRecarregar])

  const irParaPainel = () => {
    // Se o usuário NÃO está logado ou não tem perfil ativo, vai para a tela de login
    if (!session || !hasProfile) {
      navigate('/login', { replace: true })
      return
    }

    // Se está logado: se for perfil do lado cliente, vai para o portal; senão vai para o dashboard interno
    if (isLadoCliente) {
      navigate('/portal', { replace: true })
    } else {
      navigate('/', { replace: true })
    }
  }

  const handleVoltar = () => {
    irParaPainel()
  }

  const handleRecarregar = () => {
    setIframeCarregado(false)
    setChaveRecarregar((prev) => prev + 1)
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-slate-900 text-white overflow-hidden select-none">
      {/* Barra superior fina e discreta */}
      <header className="h-12 bg-[#002B49] border-b border-white/10 px-3 sm:px-4 flex items-center justify-between shrink-0 z-20 shadow-sm">
        {/* Lado esquerdo: Voltar + Identidade */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleVoltar}
            className="h-8 px-2 text-white/90 hover:text-white hover:bg-white/10 text-xs font-semibold gap-1.5 shrink-0"
            title="Voltar ao AltGruas Control"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden xs:inline">Voltar</span>
          </Button>

          <div className="h-4 w-px bg-white/20 shrink-0 hidden xs:block" />

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-md bg-white/10 p-0.5 border border-white/20 flex items-center justify-center shrink-0">
              <img
                src={logoAltGruasControl}
                alt="AltGruas"
                className="w-full h-full object-contain rounded"
              />
            </div>
            <div className="truncate">
              <h1 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate flex items-center gap-1.5">
                <span>Orçamento</span>
                <span className="text-white/40 hidden sm:inline">—</span>
                <span className="text-white/80 font-normal hidden sm:inline text-xs">
                  VendoGruas & AltGruas
                </span>
              </h1>
            </div>
          </div>
        </div>

        {/* Lado direito: Ações (Ir para o painel, Recarregar e Abrir em Nova Aba) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Button
            type="button"
            size="sm"
            onClick={irParaPainel}
            className="h-8 px-2.5 sm:px-3 text-xs font-semibold bg-white/15 hover:bg-white/25 text-white border border-white/30 hover:border-white/50 rounded-lg shadow-sm gap-1.5 shrink-0 transition-colors"
            title="Sair da ferramenta e ir para o painel"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-[#F48024]" />
            <span className="font-medium">Ir para o painel</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRecarregar}
            className="h-8 w-8 p-0 text-white/80 hover:text-white hover:bg-white/10 shrink-0"
            title="Recarregar formulário"
            aria-label="Recarregar"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={abrirFerramentaOrcamento}
            className="h-8 px-2.5 sm:px-3 text-xs font-bold bg-[#F48024] hover:bg-[#E06F16] text-white rounded-lg shadow-sm gap-1.5 shrink-0 border border-[#F48024]"
            title="Abrir em nova aba segura"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Abrir em nova aba</span>
            <span className="sm:hidden">Nova aba</span>
          </Button>
        </div>
      </header>

      {/* Aviso discreto e amigável: "Não carregou? Abra em nova aba" */}
      {mostrarAvisoNaoCarregou && (
        <aside
          aria-label="Aviso de carregamento"
          className="bg-amber-500/15 border-b border-amber-400/30 text-amber-100 text-xs px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 shrink-0 z-10 backdrop-blur-sm animate-in fade-in duration-300"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-[#F48024] shrink-0" />
            <span className="truncate text-[11px] sm:text-xs">Não carregou ou tela em branco?</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={abrirFerramentaOrcamento}
              className="text-[11px] sm:text-xs font-bold text-white underline hover:text-[#F48024] transition-colors"
            >
              Abra em nova aba &rarr;
            </button>
            <button
              type="button"
              onClick={() => setMostrarAvisoNaoCarregou(false)}
              className="text-[10px] text-white/60 hover:text-white px-1 ml-1"
              title="Fechar aviso"
              aria-label="Fechar aviso"
            >
              ✕
            </button>
          </div>
        </aside>
      )}

      {/* Área útil: Iframe em tela cheia (100% da área útil restante) */}
      <main className="relative flex-1 w-full bg-slate-950 overflow-hidden">
        {/* Placeholder / Spinner de carregamento enquanto o iframe monta */}
        {!iframeCarregado && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-slate-900/90 z-0">
            <div className="w-12 h-12 rounded-2xl bg-[#002B49] border border-white/20 flex items-center justify-center text-[#F48024] shadow-xl mb-3">
              <Calculator className="w-6 h-6 animate-pulse" />
            </div>
            <div className="flex items-center gap-2 text-white/90 text-xs sm:text-sm font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-[#F48024]" />
              <span>Carregando ferramenta de orçamento...</span>
            </div>
            <p className="text-[11px] text-white/50 mt-1 text-center max-w-xs">
              Orçamento e Propostas — VendoGruas & AltGruas
            </p>
          </div>
        )}

        <iframe
          key={chaveRecarregar}
          src={FERRAMENTA_ORCAMENTO_URL}
          title="Orçamento e Propostas — VendoGruas & AltGruas"
          className="w-full h-full border-0 relative z-10 bg-white"
          onLoad={() => setIframeCarregado(true)}
          allow="clipboard-write; camera; geolocation"
          loading="eager"
        />
      </main>
    </div>
  )
}
