import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Building2,
  Wrench,
  Bell,
  FileText,
  FileCheck,
  LogOut,
  Menu,
  X,
  PlusCircle,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
  Users,
  Layers,
  KeyRound,
  Palette,
  Wifi,
  WifiOff,
  ClipboardList,
  QrCode,
  HelpCircle,
  GraduationCap,
  FolderLock,
  UserCheck,
  CalendarCheck,
  CalendarDays,
  Compass,
  Search,
  Sparkles,
  MapPin,
  Target,
  Lock,
  Package,
  LifeBuoy,
  UserPlus,
} from 'lucide-react'
import { estadoDoModulo, EstadoModulo } from '@/lib/acessoModulos'
import { useOnboarding } from '@/context/OnboardingContext'
import { ModalTutorialOnboarding } from '@/components/ModalTutorialOnboarding'
import { BalaoDicaContextualGlobal } from '@/components/BalaoDicaContextual'
import { carregarSolicitacoesAcesso } from '@/services/solicitacoesAcessoService'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { SeletorPerfilHeader } from '@/components/SeletorPerfilHeader'
import { ModalRegistroEvento } from '@/components/ModalRegistroEvento'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { triggerPwaInstall, useInstallPromptState } from '@/components/InstallPrompt'
import { carregarBrandPorCliente, type BrandPortal } from '@/services/whitelabelService'
import { ModalVerPerfilAtual } from '@/components/ModalVerPerfilAtual'
import { ModalAlterarSenha } from '@/components/ModalAlterarSenha'
import { ModalNotasVersao } from '@/components/ModalNotasVersao'
import { BannerSimulacaoAtiva } from '@/components/BannerSimulacaoAtiva'
import { BadgeTerritorio } from '@/components/BadgeTerritorio'
import { carregarMeuCanal } from '@/services/canaisService'
import type { CanalResumo } from '@/types/canais'
import logoAltGruasControl from '@/assets/imagemgerada1792255941688-6ee2c.png'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { APP_VERSION } from '@/config/version'

interface LayoutProps {
  children?: React.ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    equipamentos,
    alertasAtivos,
    solicitacoes,
    totalSolicitacoesNovas,
    resetDados,
    isOnline,
    totalPendenciasOffline,
    sincronizandoOffline,
    sincronizarAgora,
    abrirModalRegistro,
    modalRegistroConfig,
    fecharModalRegistro,
  } = useApp()
  const {
    profile,
    signOut,
    isAdmin,
    isGestor,
    perfilReal,
    isConstrutora,
    isLadoCliente,
    isOperadorOuSinaleiro,
    canRegistrarEventos,
    canRegistrarServicoEvento,
    canAcessarMatrizPop,
    canAcessarPainelSolicitacoes,
    perfilEfetivoId,
    canAcessarModulo,
  } = useAuth()
  const { isStandalone } = useInstallPromptState()
  const { abrirTutorial } = useOnboarding()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [totalAcessosPendentesBadge, setTotalAcessosPendentesBadge] = useState(0)
  const [modalVerPerfilGlobalAberto, setModalVerPerfilGlobalAberto] = useState(false)
  const [modalAlterarSenhaAberto, setModalAlterarSenhaAberto] = useState(false)
  const [modalNotasVersaoAberto, setModalNotasVersaoAberto] = useState(false)

  // Marca Whitelabel do Cliente
  const [brandLicenciado, setBrandLicenciado] = useState<BrandPortal | null>(null)

  useEffect(() => {
    let ativo = true
    if (profile?.clienteId) {
      carregarBrandPorCliente(profile.clienteId).then((b) => {
        if (ativo && b && b.nome) {
          setBrandLicenciado(b)
        }
      })
    }
    return () => {
      ativo = false
    }
  }, [profile?.clienteId])

  // Atualiza contador de solicitações de acesso pendentes para admin/gestor interno
  useEffect(() => {
    if (isAdmin || isGestor) {
      carregarSolicitacoesAcesso().then((res) => {
        const pend = res.filter((r) => r.status === 'pendente').length
        setTotalAcessosPendentesBadge(pend)
      })
    }
  }, [isAdmin, isGestor, location.pathname])

  // Contador da bolinha do sino: alertas de frota + solicitações de serviço novas
  // + pedidos de acesso pendentes (o ping some quando tudo é tratado).
  const totalAlertasSino = isLadoCliente
    ? (canAcessarPainelSolicitacoes
        ? solicitacoes.filter((s) => s.status !== 'concluida').length
        : 0) + alertasAtivos.length
    : !isOperadorOuSinaleiro
      ? totalSolicitacoesNovas + totalAcessosPendentesBadge + alertasAtivos.length
      : alertasAtivos.length

  // Nome e papel do usuário logado
  const nomeExibicao = profile?.nome || 'Usuário AltGruas'

  // Território do gestor: responde "de onde ele é gestor?" em todo lugar onde o
  // perfil aparece. Só carrega para papel 'gestor' — admin e técnico não têm.
  // (usa profile.papel e não perfilEfetivoId para não depender de declaração posterior)
  const [meuCanal, setMeuCanal] = useState<CanalResumo | null>(null)
  const ehPapelGestor = profile?.papel === 'gestor'
  useEffect(() => {
    if (!profile?.id || !ehPapelGestor) {
      setMeuCanal(null)
      return
    }
    carregarMeuCanal(profile.id).then(setMeuCanal)
  }, [profile?.id, ehPapelGestor])
  const iniciais =
    nomeExibicao
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'AG'

  // ITENS DO MENU FILTRADOS CONFORME MATRIZ DE PERMISSÕES DO PROMPT (Item 4)
  // Perfis do lado cliente (ex: representante legal, engenheiro, SST, mestre, operador, sinaleiro)
  // apontam para rotas do portal quando aplicável (/portal/solicitacoes, /portal/documentos, /portal/equipamentos, etc.)
  // Ordem pedida para o perfil técnico:
  // Dashboard → Cadastros (se tiver) → Solicitações → Agenda → Central de Documentos → Meu Perfil Técnico → Clientes → Atendimentos → demais
  type NavMenuItem = {
    label: string
    nomeMatriz: string
    path: string
    icon: React.ComponentType<{ className?: string }>
    badge?: number
    acaoCustom?: () => void
  }

  const todosItensMenu: NavMenuItem[] = [
    {
      label: 'Dashboard',
      nomeMatriz: 'Dashboard',
      path: isLadoCliente ? '/portal' : '/',
      icon: LayoutDashboard,
    },
    {
      label: 'Cadastros',
      nomeMatriz: 'Cadastros',
      path: '/cadastros',
      icon: PlusCircle,
    },
    {
      label: 'Solicitações',
      nomeMatriz: 'Solicitações',
      path: isLadoCliente ? '/portal/solicitacoes' : '/solicitacoes',
      icon: ClipboardList,
      badge:
        !isLadoCliente && totalSolicitacoesNovas + totalAcessosPendentesBadge > 0
          ? totalSolicitacoesNovas + totalAcessosPendentesBadge
          : undefined,
    },
    {
      label: 'Agenda',
      nomeMatriz: 'Agenda',
      path: '/agenda',
      icon: CalendarDays,
    },
    // UM item só para documentos. Antes existiam dois — "Central de Documentos"
    // (lado AltGruas, /documentos-contratos) e "Documentos & Contrato" (lado
    // cliente, /portal/documentos) — e o menu mostrava os dois para todo mundo,
    // então um deles sempre aparecia sem acesso. É a mesma tela em duas portas:
    // agora a porta se ajusta ao lado de quem está logado (19/11/2026).
    {
      label: isLadoCliente ? 'Documentos & Contrato' : 'Central de Documentos',
      nomeMatriz: isLadoCliente ? 'Documentos & Contrato' : 'Documentos e Contratos',
      path: isLadoCliente ? '/portal/documentos' : '/documentos-contratos',
      icon: FolderLock,
    },
    {
      label: 'Meu Perfil Técnico',
      nomeMatriz: 'Meu Perfil Técnico',
      path: '/meu-perfil-tecnico',
      icon: UserCheck,
    },
    {
      label: 'Clientes',
      nomeMatriz: 'Clientes',
      path: '/clientes',
      icon: Building2,
    },
    {
      // Painel do administrador: um cartão por território e a carteira de cada um.
      // Nome de matriz próprio para não colidir com 'Área Comercial' do gestor.
      label: 'Canais e territórios',
      nomeMatriz: 'Canais e territórios',
      path: '/gestores',
      icon: MapPin,
    },
    {
      // Página do gestor: só o território dele. Para o ADMIN, a mesma rota abre
      // em modo "ver como gestor" (seletor + somente-leitura) — então o rótulo
      // muda conforme o papel. NUNCA agrupar 'gestor' com 'representante_legal'
      // no mesmo case de badge (bug conhecido da v0.0.181).
      label: perfilReal === 'gestor' ? 'Minha gestão' : 'Ver como gestor',
      nomeMatriz: 'Área Comercial',
      path: '/gestor',
      icon: Target,
    },
    {
      // O cliente tem a própria tela de atendimentos no portal (relatórios de
      // atendimento com PDF e assinatura de recebimento). Antes o item existia
      // com o caminho interno e o guard expulsava o cliente para /portal — o
      // menu mostrava uma porta que não abria.
      label: 'Atendimentos',
      nomeMatriz: 'Atendimentos',
      path: isLadoCliente ? '/portal/atendimentos' : '/atendimentos',
      icon: CalendarCheck,
    },
    {
      label: 'Equipamentos',
      nomeMatriz: 'Equipamentos',
      path: isLadoCliente ? '/portal/equipamentos' : '/equipamentos',
      icon: Wrench,
    },
    {
      label: 'Modelos de Equipamento',
      nomeMatriz: 'Modelos de Equipamento',
      path: '/modelos-equipamento',
      icon: Layers,
    },
    {
      label: 'Obras',
      nomeMatriz: 'Obras',
      path: isLadoCliente ? '/portal#obras' : '/obras',
      icon: Building2,
    },
    {
      label: 'Locações',
      nomeMatriz: 'Locações',
      path: isLadoCliente ? '/portal/locacoes' : '/locacoes',
      icon: KeyRound,
    },
    {
      label: 'Relatório de Locações',
      // Exclusivo do lado AltGruas: é gestão de contratos de locação da AltGruas.
      // Não existe versão no portal, então não pode aparecer para o lado cliente.
      nomeMatriz: 'Relatório de Locações',
      path: '/locacoes/relatorio',
      icon: FileText,
    },
    {
      label: 'Marca no Portal',
      nomeMatriz: 'Marca no Portal',
      path: '/whitelabel',
      icon: Palette,
    },
    {
      // Rota de CONTRATAÇÃO da licença, do lado do cliente.
      // Antes só existia dentro de /whitelabel (painel interno), então a
      // construtora não tinha nenhum caminho clicável até o checkout.
      label: 'Licença do App',
      nomeMatriz: 'Licença do App',
      path: '/checkout-whitelabel',
      icon: Sparkles,
    },
    {
      label: 'Alertas',
      nomeMatriz: 'Alertas',
      path: isLadoCliente ? '/portal/alertas' : '/alertas',
      icon: Bell,
      badge: alertasAtivos.length > 0 ? alertasAtivos.length : undefined,
    },
    {
      label: 'Peças e Reposição',
      nomeMatriz: 'Peças e Reposição',
      path: '/pecas',
      icon: Package,
    },
    {
      label: 'Rastreabilidade QR',
      nomeMatriz: 'Rastreabilidade QR',
      path: '/rastreabilidade',
      icon: QrCode,
    },
    {
      label: 'Relatórios NR 18/35',
      nomeMatriz: 'Relatórios NR 18/35',
      path: isLadoCliente ? '/portal/relatorios' : '/relatorios',
      icon: FileText,
    },
    {
      // 03/12/2026: POPs NeRo e Matriz POP NeRo saíram do app do Control. O NeRo
      // virou produto vendido separadamente, com ferramenta própria. As duas telas
      // continuam existindo, trancadas para qualquer perfil, alcançáveis só por URL
      // e já redirecionam para esta aba. Aqui fica aberta a apresentação do projeto.
      label: 'Projeto NeRo',
      nomeMatriz: 'Projeto NeRo',
      path: '/projeto-nero',
      icon: Layers,
    },
    {
      label: 'Usuários',
      nomeMatriz: 'Usuários',
      path: '/usuarios',
      icon: Users,
    },
    {
      label: 'Ver Capa',
      nomeMatriz: 'VerCapa',
      path: isLadoCliente ? '/portal?verCapa=true' : '/?verCapa=true',
      icon: Compass,
    },
    {
      // Suporte: canal aberto a todos os perfis. Quem encontrou um problema
      // precisa de onde falar, mesmo sem acesso a nenhum outro módulo.
      label: 'Suporte',
      nomeMatriz: 'Suporte',
      path: '/suporte',
      icon: LifeBuoy,
    },
  ]

  // REGRA DO SAMPS (18/11/2026): a aba NUNCA some do menu.
  //
  // Todo item recebe apenas um ESTADO — funcional, sem acesso ou upgrade — e
  // continua visível e clicável para todos os perfis. O que muda por perfil é o
  // conteúdo da página (a função, a mensagem de acesso ou a de upgrade), nunca a
  // existência da aba.
  //
  // O filtro anterior escondia itens por perfil, e o menu do gestor era reduzido
  // a 'Área Comercial' + 'VerCapa' — por isso ele não tinha como cadastrar
  // construtora, equipamento ou obra. Era exatamente a queixa.
  type ItemMenuComEstado = NavMenuItem & { estado: EstadoModulo }

  const navItems: ItemMenuComEstado[] = todosItensMenu.map((item) => ({
    ...item,
    estado: estadoDoModulo(item.nomeMatriz, perfilEfetivoId),
  }))

  // REGRA DO SAMPS (18/11/2026): o app não expulsa mais ninguém da rota por
  // causa do perfil. Antes, ao trocar de perfil no seletor, o usuário era jogado
  // de volta para a home — e o motivo nunca aparecia. Agora cada guard de rota
  // mostra a função, a mensagem de acesso ou a de upgrade.

  // Resultados de busca rápida global
  const searchResults = searchQuery.trim()
    ? equipamentos.filter(
        (eq) =>
          eq.numeroSerie.toLowerCase().includes(searchQuery.toLowerCase()) ||
          eq.fabricante.toLowerCase().includes(searchQuery.toLowerCase()) ||
          eq.modelo.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : []

  const handleLogoutReal = async () => {
    try {
      await signOut()
      toast.success('Você saiu com sucesso!')
      navigate('/login', { replace: true })
    } catch {
      toast.error('Erro ao sair.')
    }
  }

  const handleReset = () => {
    if (confirm('Deseja resetar todos os dados para o estado de fábrica inicial?')) {
      resetDados()
      toast.success('Dados reinicializados com sucesso!')
    }
  }

  // Título da página baseado na rota
  const getPageTitle = () => {
    const path = location.pathname
    if (path === '/portal') return `Portal do Cliente — ${profile?.construtoraNome || 'Painel'}`
    if (path === '/portal/solicitacoes') return 'Solicitações de Atendimento'
    if (path === '/solicitacoes') return 'Solicitações'
    if (path === '/documentos-contratos') return 'Central de Documentos & Fechamento de Contrato'
    if (path === '/meu-perfil-tecnico') return 'Meu Perfil Técnico AltGruas'
    if (path === '/portal/documentos') return 'Central de Documentos & Contrato Vigente'
    if (path === '/agenda') return 'Agenda de Atendimentos'
    if (path === '/clientes') return 'Clientes & Obras Atendidas'
    if (path === '/cadastros') return 'Central de Cadastros'
    if (path === '/') return isAdmin ? 'Dashboard do Administrador' : 'Dashboard Geral'
    if (path === '/equipamentos') return 'Equipamentos'
    if (path.startsWith('/equipamentos/')) return 'Ficha Técnica do Equipamento'
    if (path === '/modelos-equipamento') return 'Modelos de Equipamento'
    if (path === '/obras') return 'Obras'
    if (path.startsWith('/obras/')) return 'Ficha da Obra'
    if (path === '/alertas') return 'Central de Alertas'
    if (path === '/relatorios') return 'Relatórios NR 18/35'
    if (path === '/rastreabilidade') return 'Rastreabilidade QR'
    if (path === '/usuarios') return 'Usuários & Perfis'
    if (path === '/projeto-nero') return 'Projeto NeRo'
    if (path === '/matriz-pop') return 'Matriz POP NeRo'
    if (path === '/pops-nero') return 'POPs NeRo'
    if (path.startsWith('/pops-nero/')) return 'Procedimento Operacional Padrão'
    if (path === '/modelos-registro') return 'Modelos de Registro NeRo'
    if (path === '/ajuda-faq') return isAdmin ? 'Ajuda & FAQ do Administrador' : 'Ajuda & FAQ'
    if (path === '/suporte') return 'Suporte'
    return 'AltGruas Control'
  }

  return (
    <div
      data-indicador-rolagem-page="true"
      className="min-h-screen bg-[#F0F0F0] flex flex-col md:flex-row text-[#1A1A1A] font-sans antialiased"
    >
      {/* SIDEBAR DESKTOP (Fixa, 260px, Azul #004A99 v2) */}
      <aside className="hidden md:flex flex-col w-[260px] bg-[#004A99] text-white shrink-0 fixed inset-y-0 left-0 z-30 shadow-2xl h-screen max-h-screen border-r border-[#003875] overflow-hidden">
        {/* Topo / Logo (fixo no topo da sidebar) - Dinâmico com Branding do Licenciado */}
        <div
          className="h-16 flex items-center px-4 border-b border-white/10 gap-3 shrink-0"
          style={
            brandLicenciado?.cor
              ? { backgroundColor: brandLicenciado.cor }
              : { backgroundColor: '#003D7A' }
          }
        >
          <div className="w-11 h-11 rounded-xl bg-white/15 p-1 border border-white/20 flex items-center justify-center shrink-0 shadow-md">
            {brandLicenciado?.logoUrl ? (
              <img
                src={brandLicenciado.logoUrl}
                alt={brandLicenciado.nome}
                className="w-full h-full object-contain rounded-lg select-none bg-white/90 p-0.5"
                onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
              />
            ) : (
              <img
                src={logoAltGruasControl}
                alt="AltGruas Control"
                className="w-full h-full object-contain rounded-lg select-none"
              />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-black text-white tracking-tight leading-none truncate">
              {brandLicenciado?.nome || 'ALTGRUAS'}
            </h1>
            <span className="text-[10px] font-bold text-[#F48024] uppercase tracking-wider block mt-0.5">
              {brandLicenciado?.nome ? 'WHITELABEL' : 'CONTROL v2'}
            </span>
          </div>
        </div>

        {/* Navegação rolável verticalmente */}
        <nav className="flex-1 min-h-0 drawer-scroll-area p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : item.path === '/portal#obras'
                  ? location.pathname === '/portal' && location.hash === '#obras'
                  : item.path === '/portal'
                    ? location.pathname === '/portal' && !location.hash
                    : location.pathname.startsWith(item.path)

            if (item.acaoCustom) {
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.acaoCustom}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all group text-white/80 hover:bg-white/10 hover:text-white text-left"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-[#F48024] transition-transform group-hover:scale-110" />
                    <span>{item.label}</span>
                  </div>
                </button>
              )
            }

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all group ${
                  isActive
                    ? 'bg-white/15 text-white shadow-sm border-l-4 border-[#F48024]'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-[#F48024]' : 'text-white/70'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {item.estado === 'sem_acesso' && (
                    <span title="Seu perfil não tem acesso a esta função" className="inline-flex">
                      <Lock className="w-3.5 h-3.5 text-white/45" />
                    </span>
                  )}
                  {item.estado === 'upgrade' && (
                    <span title="Faça o upgrade da sua conta" className="inline-flex">
                      <Sparkles className="w-3.5 h-3.5 text-[#F48024]" />
                    </span>
                  )}
                  {item.estado === 'funcional' && item.badge !== undefined && (
                    <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-[#F48024] text-white shadow-sm animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </div>
              </Link>
            )
          })}
        </nav>

        {/* Rodapé da Sidebar - Usuário & Ações (fixo na base) */}
        <div className="shrink-0 p-4 border-t border-white/10 bg-[#001E33]/70 space-y-3">
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setModalVerPerfilGlobalAberto(true)}
              className="flex items-center gap-2.5 overflow-hidden text-left hover:opacity-90 transition-opacity group cursor-pointer focus:outline-none"
              title="Clique para ver seu perfil atual (somente leitura)"
            >
              <div className="w-9 h-9 rounded-full bg-white/20 border border-white/30 flex items-center justify-center font-bold text-xs text-white shrink-0 group-hover:border-[#F48024] transition-colors">
                {iniciais}
              </div>
              <div className="truncate">
                <p
                  className="text-xs font-bold text-white truncate leading-tight group-hover:text-[#F48024] transition-colors"
                  title={nomeExibicao}
                >
                  {nomeExibicao}
                </p>
                <p className="text-[11px] text-[#F48024] font-bold uppercase tracking-wider truncate">
                  {perfilEfetivoId.replace('_', ' ')}
                </p>
                {meuCanal && <BadgeTerritorio canal={meuCanal} tamanho="sm" className="mt-0.5" />}
              </div>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setModalAlterarSenhaAberto(true)}
                title="Alterar minha senha de acesso"
                className="p-1.5 text-white/70 hover:text-[#F48024] hover:bg-white/10 rounded-lg transition-colors"
                aria-label="Alterar minha senha"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              {!isStandalone && (
                <button
                  onClick={triggerPwaInstall}
                  title="Instalar AltGruas Control"
                  className="p-1.5 text-[#EA6A1E] hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                </button>
              )}
              {isAdmin && (
                <button
                  onClick={handleReset}
                  title="Resetar dados locais"
                  className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={handleLogoutReal}
                title="Sair da conta"
                className="p-1.5 text-white/70 hover:text-rose-300 hover:bg-white/10 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Acesso rápido explícito para trocar senha no rodapé da sidebar */}
          <button
            type="button"
            onClick={() => setModalAlterarSenhaAberto(true)}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 hover:text-white text-[11px] font-semibold transition-colors border border-white/10"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#F48024]" />
            <span>Alterar minha senha</span>
          </button>
        </div>
      </aside>
      {/* DRAWER MOBILE (≤640px) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          {/* Drawer container: altura total da viewport (dvh/h-full), flex column, sem vazamento */}
          <div className="relative w-4/5 max-w-xs bg-[#002B49] text-white h-[100dvh] max-h-[100dvh] flex flex-col shadow-2xl z-10 border-r border-[#001E33] overflow-hidden">
            {/* Cabeçalho do Drawer (fixo no topo) */}
            <div
              className="flex items-center justify-between p-4 pb-3 border-b border-white/15 shrink-0"
              style={
                brandLicenciado?.cor
                  ? { backgroundColor: brandLicenciado.cor }
                  : { backgroundColor: '#00243d' }
              }
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 p-1 border border-white/20 flex items-center justify-center shrink-0 shadow-md">
                  {brandLicenciado?.logoUrl ? (
                    <img
                      src={brandLicenciado.logoUrl}
                      alt={brandLicenciado.nome}
                      className="w-full h-full object-contain rounded-lg select-none bg-white/90 p-0.5"
                      onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                    />
                  ) : (
                    <img
                      src={logoAltGruasControl}
                      alt="AltGruas Control"
                      className="w-full h-full object-contain rounded-lg select-none"
                    />
                  )}
                </div>
                <div className="flex items-baseline gap-1 truncate">
                  <span className="font-bold text-base text-white truncate">
                    {brandLicenciado?.nome || 'AltGruas Control'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Fechar menu"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Lista rolável de itens de navegação (overflow-y: auto com scroll suave por toque) */}
            <nav className="flex-1 min-h-0 drawer-scroll-area p-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive =
                  item.path === '/'
                    ? location.pathname === '/'
                    : item.path === '/portal#obras'
                      ? location.pathname === '/portal' && location.hash === '#obras'
                      : item.path === '/portal'
                        ? location.pathname === '/portal' && !location.hash
                        : location.pathname.startsWith(item.path)

                if (item.acaoCustom) {
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false)
                        item.acaoCustom?.()
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors text-white/80 hover:bg-white/10 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4 text-[#F48024]" />
                        <span>{item.label}</span>
                      </div>
                    </button>
                  )
                }

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-white/20 text-white border-l-4 border-[#EA6A1E]'
                        : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.estado === 'sem_acesso' && (
                        <span
                          title="Seu perfil não tem acesso a esta função"
                          className="inline-flex"
                        >
                          <Lock className="w-3.5 h-3.5 text-white/45" />
                        </span>
                      )}
                      {item.estado === 'upgrade' && (
                        <span title="Faça o upgrade da sua conta" className="inline-flex">
                          <Sparkles className="w-3.5 h-3.5 text-[#EA6A1E]" />
                        </span>
                      )}
                      {item.estado === 'funcional' && item.badge !== undefined && (
                        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-[#EA6A1E] text-white">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </Link>
                )
              })}
            </nav>

            {/* Rodapé do Drawer - Usuário Logado, Instalar PWA, Alterar Senha e Sair (fixo na base) */}
            <div className="shrink-0 p-4 border-t border-white/15 bg-[#001D33] space-y-2.5">
              {!isStandalone && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    triggerPwaInstall()
                  }}
                  className="w-full bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs h-9 flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-[#EA6A1E]" />
                  <span>Instalar no Celular</span>
                </Button>
              )}

              <div className="flex items-center justify-between text-xs text-white/80 px-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setModalVerPerfilGlobalAberto(true)
                  }}
                  className="flex items-center gap-2 overflow-hidden text-left cursor-pointer"
                  title="Ver perfil atual"
                >
                  <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs text-white shrink-0">
                    {iniciais}
                  </div>
                  <div className="truncate">
                    <p className="font-bold text-white truncate leading-tight">{nomeExibicao}</p>
                    <p className="text-[10px] text-[#F48024] font-bold uppercase tracking-wider truncate">
                      {perfilEfetivoId.replace('_', ' ')}
                    </p>
                    {meuCanal && (
                      <BadgeTerritorio canal={meuCanal} tamanho="sm" className="mt-0.5" />
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleLogoutReal}
                  className="text-xs text-rose-300 hover:underline flex items-center gap-1 ml-2 shrink-0 font-semibold"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sair
                </button>
              </div>

              {/* Botão Alterar Senha no Drawer Mobile */}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMobileMenuOpen(false)
                  setModalAlterarSenhaAberto(true)
                }}
                className="w-full bg-white/5 hover:bg-white/15 text-white/90 border-white/20 font-bold text-xs h-8 flex items-center justify-center gap-2"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#F48024]" />
                <span>Alterar Senha</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ÁREA DE CONTEÚDO PRINCIPAL (com offset para a sidebar no desktop) */}
      <div className="flex-1 flex flex-col md:pl-[260px] min-w-0">
        {/* BANNER DE SIMULAÇÃO DE PERFIS (recurso exclusivo do admin): avisa que
            a sessão atual é uma conta de simulação e permite voltar ao admin */}
        <BannerSimulacaoAtiva />
        {/* BARRA SUPERIOR GLOBAL */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 h-16 px-3 sm:px-4 md:px-8 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Hambúrguer Mobile com área de toque confortável e sem elementos colados */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-700 hover:text-slate-900 rounded-lg hover:bg-slate-100 shrink-0 touch-manipulation"
              aria-label="Abrir menu"
            >
              <Menu className="w-6 h-6" />
            </button>

            <h1 className="text-base sm:text-lg md:text-xl font-bold text-[#004A99] truncate">
              {getPageTitle()}
            </h1>
          </div>

          {/* SELETOR DE PERFIL NO TOPO (SIMULAÇÃO DE LOGIN V2) + BOTÃO '?' DE TUTORIAL */}
          <div className="flex items-center gap-2 shrink-0">
            <SeletorPerfilHeader />

            {/* Ícone '?' no header para reabrir tutorial a qualquer momento */}
            <button
              type="button"
              onClick={() => abrirTutorial()}
              title="Abrir Tutorial do Perfil Ativo"
              aria-label="Abrir Tutorial"
              className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-[#004A99] hover:bg-[#004A99]/10 hover:border-[#004A99]/30 flex items-center justify-center font-black text-sm shadow-sm transition-all active:scale-95"
            >
              <HelpCircle className="w-4 h-4 text-[#004A99]" />
            </button>
          </div>

          {/* INDICADOR DE STATUS ONLINE / OFFLINE & PENDÊNCIAS (Badge Persistente NeRo) */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              {!isOnline ? (
                <div
                  title="Você está trabalhando offline no campo. Registros são mantidos localmente e sincronizados ao reconectar (regra NeRo: mais recente vence, histórico preservado)."
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 border border-amber-400 text-amber-950 text-xs font-bold ring-2 ring-amber-300/40 animate-pulse"
                >
                  <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span>Modo Offline</span>
                  {totalPendenciasOffline > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 rounded-full bg-[#EA6A1E] text-white text-[10px] font-black">
                      {totalPendenciasOffline}
                    </span>
                  )}
                </div>
              ) : (
                <div
                  title="Conectado ao banco de dados AltGruas"
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-300"
                >
                  <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Online</span>
                </div>
              )}

              {/* Badge persistente de pendências de sincronização com acionamento manual */}
              {totalPendenciasOffline > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await sincronizarAgora()
                      toast.success('Sincronização concluída! Dados atualizados no banco.')
                    } catch (e: any) {
                      toast.error(e?.message || 'Erro ao sincronizar pendências')
                    }
                  }}
                  disabled={sincronizandoOffline || !isOnline}
                  title="Registros pendentes no celular. Clique para sincronizar agora (regra: mais recente vence, histórico preservado)."
                  className="min-h-[36px] flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EA6A1E] hover:bg-[#DD5D12] text-white text-xs font-bold transition-all shadow-sm ring-2 ring-[#EA6A1E]/30 active:scale-95 disabled:opacity-80"
                >
                  <RotateCcw
                    className={`w-3.5 h-3.5 ${sincronizandoOffline ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {totalPendenciasOffline} pendente{totalPendenciasOffline > 1 ? 's' : ''}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Campo de Busca Global de Equipamentos + Sino de Alertas */}
          <div className="flex items-center gap-3">
            {/* Busca rápida */}
            <div className="relative hidden sm:block w-64 lg:w-80">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 250)}
                  placeholder="Buscar série, modelo, fabricante..."
                  className="pl-9 pr-3 h-9 text-xs bg-slate-50 border-slate-200 rounded-full focus:bg-white focus:ring-[#002B49] focus:border-[#002B49]"
                />
              </div>

              {/* Dropdown de resultados da busca */}
              {searchFocused && searchQuery.trim() && (
                <div className="absolute top-11 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-50 space-y-1 max-h-72 overflow-y-auto">
                  {searchResults.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500 text-center">
                      Nenhum equipamento encontrado para "{searchQuery}"
                    </div>
                  ) : (
                    searchResults.map((eq) => (
                      <div
                        key={eq.id}
                        onMouseDown={() => {
                          navigate(`/equipamentos/${eq.id}`)
                          setSearchQuery('')
                        }}
                        className="p-2 hover:bg-slate-50 rounded-lg cursor-pointer flex items-center justify-between text-xs transition-colors"
                      >
                        <div>
                          <p className="font-bold text-slate-800">
                            {eq.fabricante} {eq.modelo}
                          </p>
                          <p className="text-[11px] text-slate-500">Série: {eq.numeroSerie}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Sino de Notificações com Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="relative p-2 rounded-full text-slate-600 hover:text-[#002B49] hover:bg-slate-100 transition-colors"
                  aria-label="Notificações de alertas e solicitações"
                >
                  <Bell className="w-5 h-5" />
                  {totalAlertasSino > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#EA6A1E] rounded-full ring-2 ring-white animate-ping" />
                  )}
                  {totalAlertasSino > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[#EA6A1E] rounded-full ring-2 ring-white" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-80 md:w-96 p-2 border-slate-200 shadow-xl"
              >
                <div className="flex items-center justify-between px-2 py-1.5">
                  <DropdownMenuLabel className="p-0 font-bold text-sm text-[#002B49]">
                    Alertas da Frota ({alertasAtivos.length})
                  </DropdownMenuLabel>
                  <Link
                    to={isLadoCliente ? '/portal/alertas' : '/alertas'}
                    className="text-xs font-semibold text-[#EA6A1E] hover:underline flex items-center gap-1"
                  >
                    Ver central <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                {/* Notificação no Dropdown: se for Construtora, mostra link para suas solicitações ativas */}
                {isLadoCliente &&
                  canAcessarPainelSolicitacoes &&
                  solicitacoes.filter((s) => s.status !== 'concluida').length > 0 && (
                    <div className="mx-2 mb-2 p-2.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-[#002B49] shrink-0" />
                        <div>
                          <p className="font-bold text-slate-900">
                            {solicitacoes.filter((s) => s.status !== 'concluida').length}{' '}
                            solicitação
                            {solicitacoes.filter((s) => s.status !== 'concluida').length > 1
                              ? 'ões'
                              : ''}{' '}
                            em andamento
                          </p>
                          <p className="text-[11px] text-slate-600">
                            Acompanhe o status em tempo real
                          </p>
                        </div>
                      </div>
                      <Link
                        to="/portal/solicitacoes"
                        className="text-[11px] font-bold text-[#EA6A1E] hover:underline shrink-0"
                      >
                        Acompanhar &rarr;
                      </Link>
                    </div>
                  )}

                {/* Notificação de novas solicitações de serviço para equipe interna (oculta para operador e sinaleiro) */}
                {!isLadoCliente && !isOperadorOuSinaleiro && totalSolicitacoesNovas > 0 && (
                  <div className="mx-2 mb-2 p-2.5 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <ClipboardList className="w-4 h-4 text-[#EA6A1E] shrink-0" />
                      <div>
                        <p className="font-bold text-slate-950">
                          {totalSolicitacoesNovas} nova{totalSolicitacoesNovas > 1 ? 's' : ''}{' '}
                          solicitação{totalSolicitacoesNovas > 1 ? 'ões' : ''}
                        </p>
                        <p className="text-[11px] text-slate-700">Aguardando análise da AltGruas</p>
                      </div>
                    </div>
                    <Link
                      to="/solicitacoes"
                      className="text-[11px] font-bold text-[#002B49] hover:underline shrink-0"
                    >
                      Atender &rarr;
                    </Link>
                  </div>
                )}

                {/* Pedidos de acesso ao app pendentes (persistem no banco): aparecem
                    para admin/gestor ao logar, mesmo que o pedido tenha sido feito
                    horas antes — enquanto ninguém aprovar ou recusar. */}
                {!isLadoCliente && !isOperadorOuSinaleiro && totalAcessosPendentesBadge > 0 && (
                  <div className="mx-2 mb-2 p-2.5 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-amber-600 shrink-0" />
                      <div>
                        <p className="font-bold text-slate-950">
                          {totalAcessosPendentesBadge} pedido
                          {totalAcessosPendentesBadge > 1 ? 's' : ''} de acesso ao app
                        </p>
                        <p className="text-[11px] text-slate-700">
                          Aguardando aprovação na fila de acessos
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/solicitacoes?aba=acesso"
                      className="text-[11px] font-bold text-[#002B49] hover:underline shrink-0"
                    >
                      Avaliar &rarr;
                    </Link>
                  </div>
                )}
                <DropdownMenuSeparator />

                {alertasAtivos.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    Nenhum alerta pendente no momento. Frota 100% conforme.
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto space-y-1.5">
                    {alertasAtivos.slice(0, 5).map((alerta) => (
                      <div
                        key={alerta.id}
                        onClick={() => navigate(`/equipamentos/${alerta.equipamentoId}`)}
                        className="p-2 rounded-lg hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-slate-800 line-clamp-1">
                            {alerta.titulo}
                          </span>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] px-1.5 py-0 ${
                              alerta.gravidade === 'critico'
                                ? 'bg-red-100 text-red-700'
                                : alerta.gravidade === 'atencao'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {alerta.gravidade}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {alerta.equipamentoNome} ({alerta.equipamentoSerie}) · {alerta.obraNome}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Botão Instalar App (Desktop / barra superior, se ainda não estiver instalado) */}
            {!isStandalone && (
              <Button
                variant="outline"
                size="sm"
                onClick={triggerPwaInstall}
                className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-[#002B49] border-[#002B49]/30 hover:bg-[#002B49]/5 h-9 px-3 rounded-lg"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#EA6A1E]" />
                <span>Instalar App</span>
              </Button>
            )}

            {/* Botão Registrar Serviço Desktop */}
            {canRegistrarServicoEvento && (
              <Button
                onClick={() => abrirModalRegistro()}
                className="hidden sm:inline-flex bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-9 px-3.5 rounded-lg shadow-sm"
              >
                <PlusCircle className="w-4 h-4 mr-1.5" />
                Registrar Serviço
              </Button>
            )}
          </div>
        </header>

        {/* BANNER AVISO OFFLINE QUANDO DESCONECTADO OU COM PENDÊNCIAS */}
        {!isOnline && (
          <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-slate-950" />
              <span>
                <strong>Modo Offline Ativo:</strong> você pode continuar registrando serviços e
                checklists normalmente. As fotos e laudos serão enviados assim que o sinal retornar.
              </span>
            </div>
            {totalPendenciasOffline > 0 && (
              <span className="px-2 py-0.5 rounded bg-amber-700 text-white font-bold text-[11px]">
                {totalPendenciasOffline} aguardando envio
              </span>
            )}
          </div>
        )}

        {/* CONTEÚDO PRINCIPAL RENDERIZADO */}
        <main className="flex-1 p-3 sm:p-4 md:p-8 max-w-7xl w-full mx-auto pb-24 md:pb-12">
          {children}
        </main>

        {/* RODAPÉ COM ALTO CONTRASTE E LEGIBILIDADE (Item 7 UX) */}
        <footer className="border-t-2 border-slate-300 py-6 px-6 bg-slate-100 text-slate-900 space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-800 font-medium">
            <p className="font-bold text-slate-900">
              © {new Date().getFullYear()} AltGruas Control — Gruas e Elevadores de Cremalheira
              (AltGruas & Fator 4)
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <Link
                to="/termos?modo=leitura"
                className="text-slate-900 hover:text-[#002B49] underline font-bold"
              >
                Política de Uso & Termos
              </Link>
              <span className="text-slate-500 font-bold">&bull;</span>
              <span className="font-extrabold text-slate-900">NR-18 &bull; NR-35</span>
              <span className="text-slate-500 font-bold">&bull;</span>
              <button
                type="button"
                onClick={() => setModalNotasVersaoAberto(true)}
                title="Ver o que mudou nas atualizações recentes"
                className="text-slate-700 hover:text-[#EA6A1E] font-mono text-[11px] font-bold underline decoration-dotted transition-colors"
              >
                v{APP_VERSION} (Notas)
              </button>
            </div>
          </div>
          {/* Seção 11 da Política de Uso (VERBATIM) */}
          <div className="rounded-xl bg-white/70 border border-slate-300/80 p-3 text-[11px] text-slate-700 leading-relaxed font-normal text-left">
            <strong className="text-slate-900 block font-bold mb-1">
              Política de Uso do AltGruas Control (Versão 1.1 — 18 de outubro de 2026 · AltGruas &
              Fator 4):
            </strong>
            "O AltGruas Control é o prontuário digital da AltGruas para gruas e elevadores de
            cremalheira. Clientes da base e clientes NeRo usam gratuitamente, sem limite de
            equipamentos. Não clientes podem testar por 30 dias com 1 equipamento; depois, continuam
            com acesso de consulta e exportação até contratar ou assinar. O app registra e organiza
            informações; não substitui entrega técnica, laudo, ART ou avaliação de profissional
            habilitado, e não aprova operações ou equipamentos. Seus registros pertencem à sua
            empresa e podem ser exportados a qualquer momento."
          </div>
          <DisclaimerConformidade variant="footer" />
        </footer>
      </div>

      {/* FAB MOBILE (≤640px) - Apenas para técnicos habilitados (manutenção, gestor, admin) */}
      {canRegistrarServicoEvento && (
        <div className="fixed bottom-6 right-6 z-40 sm:hidden">
          <button
            onClick={() => abrirModalRegistro()}
            className="w-14 h-14 rounded-full bg-[#EA6A1E] text-white shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
            aria-label="Registrar Serviço"
          >
            <PlusCircle className="w-7 h-7" />
          </button>
        </div>
      )}

      {/* MODAL DO ONBOARDING / TUTORIAL POR PERFIL */}
      <ModalTutorialOnboarding />

      {/* MODAL VER PERFIL ATUAL (DISPONÍVEL PARA TODOS OS 9 PERFIS) */}
      <ModalVerPerfilAtual
        open={modalVerPerfilGlobalAberto}
        onOpenChange={setModalVerPerfilGlobalAberto}
        onAbrirAlterarSenha={() => setModalAlterarSenhaAberto(true)}
      />

      {/* MODAL ALTERAR SENHA DO USUÁRIO LOGADO */}
      <ModalAlterarSenha open={modalAlterarSenhaAberto} onOpenChange={setModalAlterarSenhaAberto} />

      {/* MODAL DE NOTAS E HISTÓRICO DE ATUALIZAÇÕES */}
      <ModalNotasVersao open={modalNotasVersaoAberto} onOpenChange={setModalNotasVersaoAberto} />

      {/* BALÃO DE DICA CONTEXTUAL GLOBAL (#F48024) */}
      <BalaoDicaContextualGlobal />

      {/* MODAL GLOBAL DE REGISTRO DE EVENTO */}
      <ModalRegistroEvento
        open={modalRegistroConfig.aberto}
        onOpenChange={(aberto) => {
          if (!aberto) fecharModalRegistro()
        }}
        equipamentoIdInicial={modalRegistroConfig.equipamentoId}
        tipoRegistroNeRoInicial={modalRegistroConfig.tipoRegistroNeRo}
        popPreSelecionado={
          modalRegistroConfig.pop
            ? {
                numero: modalRegistroConfig.pop.numero,
                codigo: modalRegistroConfig.pop.codigo,
                titulo: modalRegistroConfig.pop.titulo,
                categoria: modalRegistroConfig.pop.categoria,
                revisao: modalRegistroConfig.pop.revisao,
                dataRevisao: modalRegistroConfig.pop.dataRevisao,
              }
            : null
        }
      />
    </div>
  )
}
