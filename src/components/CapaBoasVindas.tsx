import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ShieldCheck,
  ArrowRight,
  Wifi,
  WifiOff,
  UserPlus,
  BookOpen,
  HelpCircle,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Building2,
  HardHat,
  TrendingUp,
  FileText,
  Lock,
  Layers,
  Sparkles,
  Info,
  Calendar,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useOnboarding } from '@/context/OnboardingContext'
import { formatarPapelParaConvite, ModalConviteUsuario } from '@/components/ModalConviteUsuario'
import { ModalTutorialOrcamento } from '@/components/ModalTutorialOrcamento'
import { APP_PUBLIC_URL } from '@/components/CompartilharAppCard'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Calculator } from 'lucide-react'
import { toast } from 'sonner'
import logoAltGruasControl from '@/assets/imagemgerada1792255941688-6ee2c.png'
import { APP_VERSION } from '@/config/version'

const STORAGE_KEY_PREFIX = 'altgruas_ignorar_capa_v1_'

export function devePularCapa(userId?: string): boolean {
  if (typeof window === 'undefined') return false
  // Forçar exibição via query param ?verCapa=true
  const params = new URLSearchParams(window.location.search)
  if (params.get('capa') === '1' || params.get('verCapa') === 'true') return false
  if (!userId) return false
  return localStorage.getItem(`${STORAGE_KEY_PREFIX}${userId}`) === 'true'
}

export function marcarPularCapa(userId: string, pular: boolean) {
  if (typeof window === 'undefined' || !userId) return
  if (pular) {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${userId}`, 'true')
  } else {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${userId}`)
  }
}

interface CapaBoasVindasProps {
  onContinuar: () => void
}

export function CapaBoasVindas({ onContinuar }: CapaBoasVindasProps) {
  const navigate = useNavigate()
  const {
    profile,
    user,
    perfilEfetivoId,
    isConstrutora,
    isAdmin,
    isGestor,
    isLadoCliente,
    canSolicitarCotacao,
    canManageUsers,
  } = useAuth()
  const { abrirTutorial } = useOnboarding()

  // Conectividade
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  // Checkbox não mostrar novamente
  const [naoMostrarNovamente, setNaoMostrarNovamente] = useState<boolean>(() => {
    if (user?.id) {
      return localStorage.getItem(`${STORAGE_KEY_PREFIX}${user.id}`) === 'true'
    }
    return false
  })

  // Modal Convite e Tutorial de Orçamento
  const [modalConviteAberto, setModalConviteAberto] = useState(false)
  const [modalOrcamentoTutorialAberto, setModalOrcamentoTutorialAberto] = useState(false)
  const [copiadoLink, setCopiadoLink] = useState(false)

  // Data atual por extenso em português
  const dataExtenso = useMemo(() => {
    const hoje = new Date()
    const str = hoje.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    return str.charAt(0).toUpperCase() + str.slice(1)
  }, [])

  // Nome e perfil formatado
  const nomeUsuario = profile?.nome || user?.email?.split('@')[0] || 'Usuário'
  const papelFormatado = formatarPapelParaConvite(profile?.papel || perfilEfetivoId)
  const vinculoEmpresa = profile?.construtoraNome || profile?.clienteNome

  // Ação continuar
  const handleAvancar = () => {
    if (user?.id) {
      marcarPularCapa(user.id, naoMostrarNovamente)
    }
    onContinuar()
  }

  // Ação direta ao Orçamento: se logado como cliente/construtora vai para portal/orçamento; caso contrário /solicitar-acesso
  const handleIrParaOrcamento = () => {
    if (user?.id) {
      marcarPularCapa(user.id, naoMostrarNovamente)
    }
    if (isLadoCliente) {
      navigate('/portal/orcamento')
    } else {
      navigate('/solicitar-acesso')
    }
  }

  // Ação compartilhar link
  const handleCompartilhar = async () => {
    const dados = {
      title: 'AltGruas Control',
      text: 'AltGruas Control — Gestão de frotas de gruas e elevadores de cremalheira (NR-18/NR-35):',
      url: APP_PUBLIC_URL,
    }
    if (navigator?.share) {
      try {
        await navigator.share(dados)
        toast.success('Compartilhamento aberto com sucesso!')
        return
      } catch (err: any) {
        if (err?.name === 'AbortError') return
      }
    }
    // Fallback cópia
    try {
      await navigator.clipboard.writeText(APP_PUBLIC_URL)
      setCopiadoLink(true)
      toast.success('Link copiado para a área de transferência!')
      setTimeout(() => setCopiadoLink(false), 2500)
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#002B49] via-[#003875] to-[#001E33] text-white flex flex-col justify-between selection:bg-[#F48024]/30">
      {/* Topo / Barra de Identidade */}
      <header className="border-b border-white/10 bg-[#001E33]/60 backdrop-blur-md px-4 sm:px-8 py-3.5 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          {/* Logo e Nome */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 p-1.5 border border-white/20 flex items-center justify-center shrink-0 shadow-md">
              <img
                src={logoAltGruasControl}
                alt="AltGruas Control"
                className="w-full h-full object-contain rounded-lg select-none"
              />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-black text-lg text-white leading-none tracking-tight">
                  ALTGRUAS
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#F48024] font-bold">
                  CONTROL
                </span>
              </div>
              <p className="text-[11px] text-white/70">Gruas & Elevadores de Cremalheira</p>
            </div>
          </div>

          {/* Status Online / Offline + Data + Ações Principais do Topo */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {isOnline ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
                <Wifi className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>Online</span>
              </span>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold">
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span>Modo Offline</span>
              </span>
            )}

            {/* Botão de Solicitar Orçamento no topo (ao lado do botão de avançar ao painel) */}
            <Button
              type="button"
              onClick={handleIrParaOrcamento}
              variant="outline"
              className="border-white/25 hover:border-[#F48024] bg-white/10 hover:bg-white/20 text-white font-bold text-xs h-9 px-3 sm:px-3.5 rounded-xl gap-1.5 shrink-0 transition-all"
              title="Solicitar Orçamento / Cotação de Equipamentos"
            >
              <Calculator className="w-3.5 h-3.5 text-[#F48024]" />
              <span className="hidden xs:inline sm:inline">Solicitar Orçamento</span>
              <span className="xs:hidden sm:hidden">Orçamento</span>
            </Button>

            <Button
              onClick={handleAvancar}
              className="bg-[#F48024] hover:bg-[#E06F16] text-white font-bold text-xs h-9 px-3.5 sm:px-4 rounded-xl shadow-lg gap-1.5 shrink-0"
            >
              <span>Entrar no Painel</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Corpo Central */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-8">
        {/* Banner de Boas-vindas Personalizado */}
        <section className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-md shadow-2xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-80 h-80 bg-[#F48024]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-white font-semibold">
                <Calendar className="w-3.5 h-3.5 text-[#F48024]" />
                {dataExtenso}
              </span>
              <span className="text-white/40">•</span>
              <span className="font-mono text-white/60">v{APP_VERSION}</span>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                Olá, {nomeUsuario}! 👋
              </h1>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Badge className="bg-[#F48024] text-white hover:bg-[#F48024] border-none font-bold text-xs px-3 py-0.5 uppercase tracking-wide">
                  {papelFormatado}
                </Badge>
                {vinculoEmpresa && (
                  <span className="text-xs sm:text-sm text-white/80 font-medium">
                    vinculado a <strong className="text-white">{vinculoEmpresa}</strong>
                  </span>
                )}
              </div>
            </div>

            {/* Apresentação Comercial Curta + Regra NeRo */}
            <p className="text-sm sm:text-base text-white/80 max-w-3xl leading-relaxed pt-2">
              Bem-vindo ao <strong>AltGruas Control</strong>, plataforma digital para gestão
              técnica, manutenção preventiva e{' '}
              <em>apoio à rastreabilidade e organização de controles conforme NR-18 e NR-35</em>{' '}
              para gruas e elevadores de cremalheira.
            </p>

            {/* Destaque Comercial consultivo (visível estritamente para gestor/admin ou gestor cliente com canSolicitarCotacao) */}
            {canSolicitarCotacao && (
              <div className="mt-3 p-3.5 rounded-2xl bg-white/10 border border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#F48024] text-white flex items-center justify-center font-bold shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="text-white/90">
                    {isAdmin
                      ? 'Administração AltGruas: apresentação comercial e governança de contratos.'
                      : 'Precisa de novo equipamento, montagem ou ascensão? Solicite cotação diretamente com o Plantão AltGruas.'}
                  </span>
                </div>
                {isAdmin ? (
                  <Link
                    to="/apresentacao-comercial"
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] transition-colors"
                  >
                    Ver Apresentação Comercial &rarr;
                  </Link>
                ) : (
                  <Link
                    to="/portal/solicitacoes?tipo=orcamento"
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-[#F48024] hover:bg-[#E06F16] text-white font-bold text-[11px] transition-colors"
                  >
                    Solicitar Cotação &rarr;
                  </Link>
                )}
              </div>
            )}

            {/* Botão de prosseguir com destaque + Tecla de acesso ao Orçamento na mesma linha */}
            <div className="pt-4 flex flex-col lg:flex-row lg:items-center gap-4 justify-between border-t border-white/10">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="pular-capa"
                  checked={naoMostrarNovamente}
                  onCheckedChange={(checked) => setNaoMostrarNovamente(Boolean(checked))}
                  className="border-white/40 data-[state=checked]:bg-[#F48024] data-[state=checked]:border-[#F48024]"
                />
                <Label
                  htmlFor="pular-capa"
                  className="text-xs text-white/80 cursor-pointer font-medium select-none"
                >
                  Não mostrar esta capa novamente ao abrir o app (você pode revê-la a qualquer
                  momento pelo menu)
                </Label>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                {/* Tecla de acesso ao orçamento posicionada diretamente ao lado do botão Entrar/Continuar */}
                <Button
                  type="button"
                  onClick={handleIrParaOrcamento}
                  size="lg"
                  variant="outline"
                  className="border-2 border-[#F48024] bg-white/10 hover:bg-[#F48024]/20 text-white font-black text-sm h-11 px-5 rounded-2xl shadow-md gap-2 transition-transform active:scale-95"
                >
                  <Calculator className="w-4 h-4 text-[#F48024]" />
                  <span>Solicitar Orçamento</span>
                </Button>

                <Button
                  onClick={handleAvancar}
                  size="lg"
                  className="bg-[#F48024] hover:bg-[#E06F16] text-white font-extrabold text-sm h-11 px-7 rounded-2xl shadow-xl gap-2 transition-transform active:scale-95 shrink-0"
                >
                  <span>Entrar no Sistema</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Banner Informativo / Atalho para o Tutorial do Orçamento */}
        <section className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-white/10 via-white/5 to-white/10 border border-white/15 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 backdrop-blur-md shadow-lg">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F48024] text-white flex items-center justify-center font-bold shrink-0 shadow-md">
              <Calculator className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-sm text-white">
                  Dúvidas sobre o fluxo de Orçamento & Cotação?
                </span>
                <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] uppercase font-bold">
                  Passo a Passo
                </Badge>
              </div>
              <p className="text-xs text-white/75 max-w-2xl leading-relaxed">
                Veja como clientes solicitam, quando a demanda vira Orçamento (sem contrato) vs.
                solicitação direta (com contrato), o acionamento do Plantão AltGruas e os contatos
                diretos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-stretch sm:self-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOrcamentoTutorialAberto(true)}
              className="border-white/20 hover:border-white/40 bg-white/10 hover:bg-white/20 text-white font-bold text-xs h-9 px-3.5 rounded-xl gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#F48024]" />
              <span>Ver Tutorial do Orçamento</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleIrParaOrcamento}
              className="bg-[#F48024] hover:bg-[#E06F16] text-white font-bold text-xs h-9 px-3.5 rounded-xl gap-1.5 shadow-md"
            >
              <span>Abrir Orçamento</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </section>

        {/* Grade de Ações Rápidas: Convite, Tutorial, FAQ, Compartilhar */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card Convite: apenas admin e representantes legais autorizados a gerenciar acessos */}
          {canManageUsers ? (
            <div
              onClick={() => setModalConviteAberto(true)}
              className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-[#F48024] hover:bg-white/10 transition-all cursor-pointer group flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#F48024]/20 text-[#F48024] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <UserPlus className="w-5 h-5" />
                </div>
                <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">
                  Acesso
                </span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-white group-hover:text-[#F48024] transition-colors">
                  Convidar / Gerar Convite
                </h3>
                <p className="text-xs text-white/70 mt-1">
                  Gere mensagem personalizada com instruções de primeiro acesso e link oficial.
                </p>
              </div>
              <span className="text-xs font-bold text-[#F48024] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Abrir convite &rarr;
              </span>
            </div>
          ) : (
            <Link
              to={isLadoCliente ? '/portal/solicitacoes' : '/solicitacoes'}
              className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-[#F48024] hover:bg-white/10 transition-all cursor-pointer group flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#F48024]/20 text-[#F48024] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <HardHat className="w-5 h-5" />
                </div>
                <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">
                  Atendimento
                </span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-white group-hover:text-[#F48024] transition-colors">
                  Solicitações & Chamados
                </h3>
                <p className="text-xs text-white/70 mt-1">
                  Acompanhe ordens de serviço, manutenções preventivas e corretivas em tempo real.
                </p>
              </div>
              <span className="text-xs font-bold text-[#F48024] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Ver chamados &rarr;
              </span>
            </Link>
          )}

          {/* Card Tutorial */}
          <div
            onClick={() => abrirTutorial()}
            className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-[#F48024] hover:bg-white/10 transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">
                Onboarding
              </span>
            </div>
            <div>
              <h3 className="font-bold text-sm text-white group-hover:text-blue-300 transition-colors">
                Tutorial do Seu Perfil
              </h3>
              <p className="text-xs text-white/70 mt-1">
                Apresentação passo a passo das rotinas e permissões do perfil {papelFormatado}.
              </p>
            </div>
            <span className="text-xs font-bold text-blue-300 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Iniciar tutorial &rarr;
            </span>
          </div>

          {/* Card FAQ */}
          <Link
            to="/ajuda-faq"
            className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-[#F48024] hover:bg-white/10 transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <HelpCircle className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">
                Suporte
              </span>
            </div>
            <div>
              <h3 className="font-bold text-sm text-white group-hover:text-purple-300 transition-colors">
                Ajuda & FAQ
              </h3>
              <p className="text-xs text-white/70 mt-1">
                Dúvidas frequentes sobre rotinas de campo, manutenções, chamados e relatórios.
              </p>
            </div>
            <span className="text-xs font-bold text-purple-300 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Ver perguntas frequentes &rarr;
            </span>
          </Link>

          {/* Card Compartilhar */}
          <div
            onClick={handleCompartilhar}
            className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-[#F48024] hover:bg-white/10 transition-all cursor-pointer group flex flex-col justify-between space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Share2 className="w-5 h-5" />
              </div>
              <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">
                {copiadoLink ? 'Copiado!' : 'Compartilhar'}
              </span>
            </div>
            <div>
              <h3 className="font-bold text-sm text-white group-hover:text-emerald-300 transition-colors">
                Compartilhar App
              </h3>
              <p className="text-xs text-white/70 mt-1">
                Copie ou envie o link oficial (app.altgruas.com.br) para sua equipe técnica.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              {copiadoLink ? 'Link copiado!' : 'Compartilhar link &rarr;'}
            </span>
          </div>
        </section>

        {/* Bloco "Indicadores da Construção Civil" (Ilustrativo / Referencial do Setor) */}
        <section className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#F48024]" />
              <h2 className="text-base sm:text-lg font-black text-white uppercase tracking-tight">
                Indicadores de Referência — Construção Civil & Elevação de Cargas
              </h2>
            </div>
            <Badge
              variant="outline"
              className="text-[10px] text-white/70 border-white/20 self-start sm:self-auto"
            >
              Informativo · Parâmetros Técnicos do Setor
            </Badge>
          </div>
          <p className="text-xs text-white/70 max-w-3xl">
            Dados de referência e boas práticas consolidadas da indústria da construção civil para
            gestão de içamento e segurança do trabalho:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                Disponibilidade Mecânica Alvo
              </span>
              <div className="text-2xl font-black text-[#F48024]">≥ 95%</div>
              <p className="text-[11px] text-white/60">
                Padrão recomendado para gruas fixas e ascensionais em ciclo contínuo de obra.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                Plano de Carga & NR-18
              </span>
              <div className="text-2xl font-black text-emerald-400">100%</div>
              <p className="text-[11px] text-white/60">
                Obrigatoriedade de inspeção diária pré-operacional antes do primeiro içamento da
                jornada.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                Prevenção & Horímetro
              </span>
              <div className="text-2xl font-black text-blue-300">250h / 3 meses</div>
              <p className="text-[11px] text-white/60">
                Intervalo típico para preventivas sistemáticas de lubrificação, freios e cabos.
              </p>
            </div>
          </div>
        </section>

        {/* Disclaimer NeRo */}
        <div className="rounded-2xl bg-black/20 border border-white/10 p-4 text-xs text-white/70 space-y-1">
          <p className="font-semibold text-white flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#F48024]" />
            Apoio à Rastreabilidade e Organização de Controles (NR-18 / NR-35)
          </p>
          <p className="leading-relaxed text-[11px]">
            O AltGruas Control é um instrumento de apoio à organização de dados técnicos, registros
            de intervenções e histórico operacional. A plataforma não emite aprovação automática de
            operações nem substitui a responsabilidade técnica, laudo, ART ou inspeção de
            profissional legalmente habilitado.
          </p>
        </div>
      </main>

      {/* Rodapé da Capa: Links Institucionais (Privacidade, Termos, LGPD, Direitos Autorais) */}
      <footer className="border-t border-white/10 bg-[#001726]/80 px-4 sm:px-8 py-5 mt-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/70">
          <div className="text-center md:text-left">
            <p className="font-bold text-white">© {new Date().getFullYear()} AltGruas Control</p>
            <p className="text-[11px] text-white/50">
              Gestão de Frota, Gruas e Elevadores de Cremalheira · Blumenau / Balneário Camboriú —
              SC
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold">
            <Link
              to="/privacidade"
              className="text-white/80 hover:text-[#F48024] hover:underline transition-colors"
            >
              Privacidade
            </Link>
            <span className="text-white/30">•</span>
            <Link
              to="/termos?modo=leitura"
              className="text-white/80 hover:text-[#F48024] hover:underline transition-colors"
            >
              Termos de Uso
            </Link>
            <span className="text-white/30">•</span>
            <Link
              to="/lgpd"
              className="text-white/80 hover:text-[#F48024] hover:underline transition-colors"
            >
              LGPD
            </Link>
            <span className="text-white/30">•</span>
            <Link
              to="/direitos-autorais"
              className="text-white/80 hover:text-[#F48024] hover:underline transition-colors"
            >
              Direitos Autorais
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={handleIrParaOrcamento}
              size="sm"
              variant="outline"
              className="border-white/20 hover:border-[#F48024] bg-white/5 hover:bg-white/15 text-white font-bold text-xs h-8 px-3 rounded-xl gap-1"
            >
              <Calculator className="w-3 h-3 text-[#F48024]" />
              <span>Solicitar Orçamento</span>
            </Button>

            <Button
              onClick={handleAvancar}
              size="sm"
              className="bg-[#F48024] hover:bg-[#E06F16] text-white font-bold text-xs h-8 px-4 rounded-xl shadow-md gap-1"
            >
              <span>Entrar no Sistema</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </footer>

      {/* Modal de Convite de Usuário */}
      <ModalConviteUsuario
        open={modalConviteAberto}
        onOpenChange={setModalConviteAberto}
        usuario={{
          nome: nomeUsuario,
          email: user?.email || '',
          papel: profile?.papel || perfilEfetivoId,
          construtoraNome: vinculoEmpresa,
        }}
        isAdmin={isAdmin}
      />

      {/* Modal Explicativo / Stepper do Fluxo de Orçamento */}
      <ModalTutorialOrcamento
        open={modalOrcamentoTutorialAberto}
        onOpenChange={setModalOrcamentoTutorialAberto}
        onIrParaSolicitacao={handleIrParaOrcamento}
      />
    </div>
  )
}
