/* Main App Component - Handles routing (using react-router-dom), query client and other providers - use this file to add all routes */
import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Outlet, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import { AppProvider } from '@/context/AppContext'
import Layout from '@/components/Layout'
import { InstallPrompt } from '@/components/InstallPrompt'
import { BannerAtualizacaoApp } from '@/components/BannerAtualizacaoApp'
import { IndicadorRolagemGlobal } from '@/components/IndicadorRolagemGlobal'
import { ArrastoPanHorizontalGlobal } from '@/hooks/use-arrasto-pan'
import { BannerArmazenamentoLocal } from '@/components/BannerArmazenamentoLocal'

import Login from '@/pages/Login'
import RedefinirSenha from '@/pages/RedefinirSenha'
import Termos from '@/pages/Termos'
import Privacidade from '@/pages/Privacidade'
import Lgpd from '@/pages/Lgpd'
import DireitosAutorais from '@/pages/DireitosAutorais'

import CentralCadastros from '@/pages/CentralCadastros'
import { CapaBoasVindas, devePularCapa } from '@/components/CapaBoasVindas'
import SolicitarAcessoPublico from '@/pages/SolicitarAcessoPublico'
import Index from '@/pages/Index'
import { TelaSemPerfil } from '@/components/TelaSemPerfil'
import { AcessoNegado } from '@/components/AcessoNegado'
import Pecas from '@/pages/Pecas'
import { AvisoUpgrade } from '@/components/AvisoUpgrade'
import { estadoDoModulo } from '@/lib/acessoModulos'
import Equipamentos from '@/pages/Equipamentos'
import EquipamentoDetalhe from '@/pages/EquipamentoDetalhe'
import Obras from '@/pages/Obras'
import ObraDetalhe from '@/pages/ObraDetalhe'
import Clientes from '@/pages/Clientes'
import Locacoes from '@/pages/Locacoes'
import Agenda from '@/pages/Agenda'
import Atendimentos from '@/pages/Atendimentos'
import AtendimentoDetalhe from '@/pages/AtendimentoDetalhe'
import RelatorioAtendimento from '@/pages/RelatorioAtendimento'
import PortalLocacoes from '@/pages/portal/PortalLocacoes'
import WhitelabelConfig from '@/pages/WhitelabelConfig'
import CheckoutWhitelabel from '@/pages/CheckoutWhitelabel'
import ModelosEquipamento from '@/pages/ModelosEquipamento'
import RelatorioLocacoes from '@/pages/RelatorioLocacoes'
import Alertas from '@/pages/Alertas'
import Relatorios from '@/pages/Relatorios'
import Usuarios from '@/pages/Usuarios'
import MatrizPopNero from '@/pages/MatrizPopNero'
import PopsNero from '@/pages/PopsNero'
import PopNeroDetalhe from '@/pages/PopNeroDetalhe'
import ProjetoNero from '@/pages/ProjetoNero'
import ConsultaModelosRegistro from '@/pages/ConsultaModelosRegistro'
import NotFound from '@/pages/NotFound'
import PortalDashboard from '@/pages/portal/PortalDashboard'
import PortalEquipamentos from '@/pages/portal/PortalEquipamentos'
import PortalEquipamentoDetalhe from '@/pages/portal/PortalEquipamentoDetalhe'
import PortalAlertas from '@/pages/portal/PortalAlertas'
import PortalAtendimentos from '@/pages/portal/PortalAtendimentos'
import PortalRelatorios from '@/pages/portal/PortalRelatorios'
import PortalObraDetalhe from '@/pages/portal/PortalObraDetalhe'
import PortalSolicitacoes from '@/pages/portal/PortalSolicitacoes'
import PortalOrcamento from '@/pages/portal/PortalOrcamento'
import PortalDocumentos from '@/pages/portal/PortalDocumentos'
import DocumentosContratosAdmin from '@/pages/DocumentosContratosAdmin'
import MeuPerfilTecnico from '@/pages/MeuPerfilTecnico'
import Solicitacoes from '@/pages/Solicitacoes'
import RastreabilidadeQR from '@/pages/RastreabilidadeQR'
import EquipamentoTagPublica from '@/pages/EquipamentoTagPublica'
import AjudaFaq from '@/pages/AjudaFaq'
import Suporte from '@/pages/Suporte'
import ApresentacaoComercial from '@/pages/ApresentacaoComercial'
import Gestores from '@/pages/Gestores'
import MinhaGestao from '@/pages/MinhaGestao'

import { OnboardingProvider } from '@/context/OnboardingContext'
import { ShieldCheck, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

// Guard para rota interna da AltGruas (admin, gestor, tecnico, etc.)
// Se for conta sem perfil: bloqueado (ProtectedLayout já intercepta, mas defesa em profundidade)
// Se for papel do lado cliente ou sem acesso ao módulo, exibe AcessoNegado (ou redireciona ao portal)
function InternoRoute({ children, modulo }: { children: React.ReactElement; modulo?: string }) {
  const { hasProfile, loading, perfilEfetivoId } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  // REGRA DO SAMPS (18/11/2026): NÃO redirecionar mais o lado cliente para fora.
  // A aba é sempre visível; clicar nela abre esta página e, se o perfil não tem
  // a função, a própria tela diz isso. Redirecionar escondia o motivo e fazia a
  // aba parecer quebrada (era o que acontecia com o gestor em Cadastros).
  if (modulo) {
    const estado = estadoDoModulo(modulo, perfilEfetivoId)
    if (estado === 'upgrade') return <AvisoUpgrade moduloNome={modulo} />
    if (estado === 'sem_acesso') return <AcessoNegado moduloNome={modulo} />
  }

  return children
}

// Guard para a rota raiz "/"
// Se conta sem perfil: bloqueado
// Exibe a Capa de Boas-Vindas antes do Dashboard para TODOS os perfis (admin, técnicos, cliente)
// a menos que o usuário tenha marcado "não mostrar novamente" e não tenha ?verCapa=true
function IndexRoute() {
  const { isLadoCliente, hasProfile, user, perfilReal } = useAuth()
  const location = useLocation()
  const [mostrarCapa, setMostrarCapa] = useState(() => !devePularCapa(user?.id))

  // Escuta alteração da rota ou query params (?verCapa=true)
  useEffect(() => {
    setMostrarCapa(!devePularCapa(user?.id))
  }, [user?.id, location.search])

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  // Se o usuário ainda não avançou da Capa nesta sessão e não está marcado para pular
  if (mostrarCapa) {
    return (
      <CapaBoasVindas
        onContinuar={() => {
          setMostrarCapa(false)
        }}
      />
    )
  }

  if (isLadoCliente) {
    return <Navigate to="/portal" replace />
  }

  // Gestor = parceiro comercial de outro território. Ele não tem dashboard de
  // operação: como ele não vê nenhum cadastro da AltGruas, a home ficava vazia e
  // parecia que o app não abria. A casa dele é a página do território.
  if (perfilReal === 'gestor') {
    return <Navigate to="/gestor" replace />
  }

  return <Index />
}

// Rota do Portal da Construtora (lado cliente)
// Exibe também a Capa de Boas-Vindas antes do Portal caso o usuário acesse direto /portal
function PortalHomeRoute() {
  const { user } = useAuth()
  const location = useLocation()
  const [mostrarCapa, setMostrarCapa] = useState(() => !devePularCapa(user?.id))

  useEffect(() => {
    setMostrarCapa(!devePularCapa(user?.id))
  }, [user?.id, location.search])

  if (mostrarCapa) {
    return (
      <CapaBoasVindas
        onContinuar={() => {
          setMostrarCapa(false)
        }}
      />
    )
  }

  return <PortalDashboard />
}

// Guard para rota de usuários (apenas admin e gestor)
// Conta sem perfil: NUNCA autorizada
function AdminRoute({ children }: { children: React.ReactElement }) {
  const { isAdmin, isGestor, isLadoCliente, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (isLadoCliente) {
    return <Navigate to="/portal" replace />
  }

  if (!isAdmin && !isGestor) {
    return <Navigate to="/" replace />
  }

  return children
}

// Guard específico para gerenciamento de usuários (/usuarios)
// Permite Administrador e Representante Legal (canManageUsers)
// Se não tiver permissão, renderiza AcessoNegado
function ManageUsersRoute({ children }: { children: React.ReactElement }) {
  const { canManageUsers, canAcessarModulo, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (!canManageUsers && !canAcessarModulo('Usuários')) {
    return <AcessoNegado moduloNome="Usuários" />
  }

  return children
}

// Guard estrito para Apresentação Comercial: ACESSO RESTRITO exclusivo ao Administrador
function AdminOnlyRoute({ children }: { children: React.ReactElement }) {
  const { isAdmin, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (!isAdmin) {
    return (
      <AcessoNegado
        moduloNome="Apresentação Comercial"
        mensagem="Esta apresentação é reservada à administração AltGruas."
      />
    )
  }

  return children
}

// Guard do painel de CANAIS E TERRITÓRIOS (/gestores): só administrador.
// O gestor tem a própria página (/gestor) e não vê a carteira dos outros.
function AdminGestoresRoute({ children }: { children: React.ReactElement }) {
  const { isAdmin, hasProfile, loading } = useAuth()

  if (loading) return null
  if (!hasProfile) return <TelaSemPerfil />

  if (!isAdmin) {
    return (
      <AcessoNegado
        moduloNome="Canais e territórios"
        mensagem="A visão de todos os territórios é reservada à administração."
      />
    )
  }

  return children
}

// Guard exclusivo para Modelos de Equipamento (Restrito aos 3 perfis AltGruas: Admin, Técnico Manutenção, Técnico Diagnóstico)
// Requisito 5: Esconder em vez de falhar — sem item de menu, sem busca, rota responde inexistente (NotFound)
function ModelosEquipamentoRoute({ children }: { children: React.ReactElement }) {
  const { profile, isLadoCliente, hasProfile, loading } = useAuth()
  if (loading) return null
  if (!hasProfile) return <TelaSemPerfil />
  if (isLadoCliente) return <NotFound />

  const papel = profile?.papel || ''
  const isPermitido =
    papel === 'admin' ||
    papel === 'tecnico_manutencao' ||
    papel === 'tecnico_diagnostico' ||
    papel === 'tecnico'

  if (!isPermitido) {
    return <NotFound />
  }

  return children
}

// Guard para rota da Matriz POP NeRo (exclusivo para administrador AltGruas)
//
// 03/12/2026 — DECISÃO DO SAMPS: o NeRo virou produto vendido separadamente,
// com ferramenta própria. As telas de POPs NeRo e Matriz POP NeRo não fazem mais
// parte do produto AltGruas Control. As páginas continuam no repositório (nada
// foi apagado), mas nenhum perfil — nem o admin — as abre pelo menu. Quem chega
// pela URL é levado à aba de apresentação do projeto.
function MatrizPopRoute({ children }: { children: React.ReactElement }) {
  const { isLadoCliente, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (isLadoCliente) {
    return <Navigate to="/projeto-nero" replace />
  }

  return <Navigate to="/projeto-nero" replace />
}

// Guard para rota de POPs NeRo (/pops-nero) — mesma decisão de 03/12/2026:
// trancado para todos os perfis, redireciona para a apresentação do projeto.
function PopsNeroRoute({ children }: { children: React.ReactElement }) {
  const { hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  return <Navigate to="/projeto-nero" replace />
}

// Guard da CONTRATAÇÃO de licença (/checkout-whitelabel).
// É uma rota do lado cliente: quem contrata é a construtora/locadora.
// Antes a rota estava sem guard nenhum e o cliente era expulso dela pelo
// Layout, então o checkout existia mas ninguém conseguia usá-lo.
// A equipe AltGruas (admin/gestor) também entra, para fechar licença
// assistida quando o cliente contrata pelo comercial.
function CheckoutLicencaRoute({ children }: { children: React.ReactElement }) {
  const { isAdmin, isGestor, isLadoCliente, hasProfile, loading, canAcessarModulo } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  const permitido = isAdmin || isGestor || (isLadoCliente && canAcessarModulo('Licença do App'))

  if (!permitido) {
    return <AcessoNegado moduloNome="Licença do App" />
  }

  return children
}

// Guard para Documentos & Contratos Admin
function DocumentosAdminRoute({ children }: { children: React.ReactElement }) {
  const { canAcessarDocumentosContratos, isLadoCliente, hasProfile, loading } = useAuth()
  if (loading) return null
  if (!hasProfile) return <TelaSemPerfil />
  if (isLadoCliente) return <Navigate to="/portal" replace />
  if (!canAcessarDocumentosContratos) {
    return <AcessoNegado moduloNome="Documentos e Contratos" />
  }
  return children
}

// Guard para Meu Perfil Técnico (técnicos da AltGruas ou admin)
function MeuPerfilTecnicoRoute({ children }: { children: React.ReactElement }) {
  const { canAcessarMeuPerfilTecnico, isLadoCliente, hasProfile, loading } = useAuth()
  if (loading) return null
  if (!hasProfile) return <TelaSemPerfil />
  if (isLadoCliente) return <Navigate to="/portal" replace />
  if (!canAcessarMeuPerfilTecnico) {
    return <AcessoNegado moduloNome="Meu Perfil Técnico" />
  }
  return children
}

// Construtora pode acessar /portal/solicitacoes; equipe interna autorizada acessa /solicitacoes
function SolicitacoesRoute({
  children,
  tipoPortal = false,
}: {
  children: React.ReactElement
  tipoPortal?: boolean
}) {
  const {
    canAcessarPainelSolicitacoes,
    isOperadorOuSinaleiro,
    isLadoCliente,
    hasProfile,
    loading,
  } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (isOperadorOuSinaleiro || !canAcessarPainelSolicitacoes) {
    return <AcessoNegado moduloNome="Solicitações" />
  }

  if (tipoPortal) {
    if (!isLadoCliente) {
      return <Navigate to="/solicitacoes" replace />
    }
  } else {
    if (isLadoCliente) {
      return <Navigate to="/portal/solicitacoes" replace />
    }
  }

  return children
}

// Guard para rotas do Portal da Construtora (lado cliente)
function ConstrutoraPortalRoute({
  children,
  modulo,
}: {
  children: React.ReactElement
  modulo?: string
}) {
  const { hasProfile, loading, perfilEfetivoId } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  // Portal é do lado cliente inteiro — não só do representante legal.
  // Operador e sinaleiro também são lado cliente.
  //
  // REGRA DO SAMPS (18/11/2026): a aba nunca some e a rota não expulsa o
  // visitante. Se o perfil não tem a função no portal, a tela diz qual é o
  // motivo, em vez de jogar a pessoa de volta para a home sem explicação.
  if (modulo) {
    const estado = estadoDoModulo(modulo, perfilEfetivoId)
    if (estado === 'upgrade') return <AvisoUpgrade moduloNome={modulo} />
    if (estado === 'sem_acesso') return <AcessoNegado moduloNome={modulo} />
  }

  return children
}

// Rota protegida: se não estiver autenticado, vai para /login
// Se autenticado MAS sem perfil em public.profiles: TELA DE BLOQUEIO AMIGÁVEL
// Se autenticado e com perfil MAS ainda não aceitou os termos vigentes, redireciona para /termos
function ProtectedLayout() {
  const { session, loading, hasProfile, termosAceitos, verificandoTermos, erroVerificacaoTermos } =
    useAuth()

  // CORREÇÃO (28/11/2026): falha de rede ao verificar perfil/termos NÃO pode
  // expulsar um usuário autenticado. Antes, um erro momentâneo de consulta
  // virava "conta sem perfil" ou "termos não aceitos" e o admin com sessão
  // válida era mandado de volta para /login (sintoma "sessão deslogando
  // sozinha"). Agora a falha mantém o usuário em uma tela de espera com
  // botão "Tentar novamente" — a sessão não é descartada.
  const falhaVerificacao =
    Boolean(session) && termosAceitos === null && Boolean(erroVerificacaoTermos)

  if (loading || falhaVerificacao || (session && verificandoTermos && termosAceitos === null)) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-[#FF8C42] flex items-center justify-center text-white shadow-lg shadow-[#FF8C42]/30 mb-4 animate-bounce">
          <ShieldCheck className="w-7 h-7" />
        </div>
        {falhaVerificacao ? (
          <div className="mt-2 max-w-sm text-center space-y-3">
            <p className="text-[#0F4C5C] font-bold text-sm">
              Não foi possível validar seu acesso agora
            </p>
            <p className="text-slate-600 text-xs leading-relaxed">{erroVerificacaoTermos}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.location.reload()}
              className="border-[#0F4C5C]/30 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              Tentar novamente
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[#0F4C5C] font-bold text-sm">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF8C42]" />
            <span>Carregando AltGruas Control...</span>
          </div>
        )}
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  // GATE CRÍTICO DE SEGURANÇA: Conta autenticada SEM perfil em public.profiles
  // Bloqueio centralizado absoluto: não renderiza nenhuma rota interna, nem Layout, nem Portal.
  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  // Gate obrigatório de Termos de Uso & Confidencialidade
  if (termosAceitos === false) {
    return <Navigate to="/termos" replace />
  }

  return (
    <AppProvider>
      <OnboardingProvider>
        <Layout>
          <Outlet />
        </Layout>
      </OnboardingProvider>
    </AppProvider>
  )
}

// Rota dos Termos: acessível tanto em modo leitura (pública/interna) quanto no fluxo de aceite obrigatório
function TermosRoute() {
  const { session, loading, termosAceitos, verificandoTermos, erroVerificacaoTermos } = useAuth()

  // CORREÇÃO (28/11/2026): falha de rede na verificação do aceite NÃO é
  // "termos não aceitos". Com termosAceitos === null por erro de consulta, a
  // rota mantém a tela de carregando com a mensagem de erro (a página de
  // Termos tem o botão "Tentar novamente") em vez de exibir o fluxo de aceite
  // como se fosse pendente.
  if (erroVerificacaoTermos && session && termosAceitos === null) {
    return <Termos />
  }

  if (loading || (session && verificandoTermos && termosAceitos === null)) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-6 h-6 animate-spin text-[#0F4C5C]" />
      </div>
    )
  }

  // Se o usuário já estiver logado e já tiver aceito os termos,
  // mas acessou a rota direta /termos SEM ?modo=leitura, redireciona para o app
  const urlParams = new URLSearchParams(window.location.search)
  const isModoLeitura = urlParams.get('modo') === 'leitura'

  if (session && termosAceitos === true && !isModoLeitura) {
    return <Navigate to="/" replace />
  }

  return <Termos />
}

// Rota pública de login: se já tiver sessão, redireciona para / (onde ProtectedLayout enviará a /termos ou app)
function PublicLoginRoute() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-6 h-6 animate-spin text-[#0F4C5C]" />
      </div>
    )
  }

  if (session) {
    return <Navigate to="/" replace />
  }

  return <Login />
}

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <TooltipProvider>
        <Toaster />
        <Sonner position="bottom-right" richColors />
        <Routes>
          <Route path="/login" element={<PublicLoginRoute />} />
          {/* Tela de nova senha: é o destino do link de recuperação
              (redirectTo em use-auth.tsx). Pública de propósito. */}
          <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          <Route path="/termos" element={<TermosRoute />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route path="/lgpd" element={<Lgpd />} />
          <Route path="/direitos-autorais" element={<DireitosAutorais />} />

          {/* Redirecionamento da rota antiga de orçamento para o wizard nativo definitivo */}
          <Route path="/orcamento" element={<Navigate to="/solicitar-acesso" replace />} />

          {/* Rota pública da ferramenta nativa de orçamento (sem login obrigatório, gerador de leads) */}
          <Route path="/solicitar-acesso" element={<SolicitarAcessoPublico />} />

          {/* Rota pública de leitura de tag QR afixada na máquina: https://app.altgruas.com.br/e/:codigo */}
          <Route path="/e/:codigo" element={<EquipamentoTagPublica />} />

          {/* Rota da Apresentação Comercial: fora da sidebar/menu do app, acesso direto por link, restrito ao Admin */}
          <Route
            path="/apresentacao-comercial"
            element={
              <AdminOnlyRoute>
                <ApresentacaoComercial />
              </AdminOnlyRoute>
            }
          />

          {/* Rotas protegidas dentro do Layout */}
          <Route element={<ProtectedLayout />}>
            {/* Raiz dinâmica */}
            <Route path="/" element={<IndexRoute />} />

            {/* Central de Cadastros unificada (Admin / Gestor) */}
            <Route
              path="/cadastros"
              element={
                <InternoRoute modulo="Cadastros">
                  <CentralCadastros />
                </InternoRoute>
              }
            />

            {/* Rotas operacionais internas (AltGruas) */}
            <Route
              path="/solicitacoes"
              element={
                <InternoRoute modulo="Solicitações">
                  <SolicitacoesRoute>
                    <Solicitacoes />
                  </SolicitacoesRoute>
                </InternoRoute>
              }
            />
            <Route
              path="/documentos-contratos"
              element={
                <InternoRoute modulo="Documentos e Contratos">
                  <DocumentosAdminRoute>
                    <DocumentosContratosAdmin />
                  </DocumentosAdminRoute>
                </InternoRoute>
              }
            />
            <Route
              path="/meu-perfil-tecnico"
              element={
                <InternoRoute modulo="Meu Perfil Técnico">
                  <MeuPerfilTecnicoRoute>
                    <MeuPerfilTecnico />
                  </MeuPerfilTecnicoRoute>
                </InternoRoute>
              }
            />
            <Route
              path="/equipamentos"
              element={
                <InternoRoute modulo="Equipamentos">
                  <Equipamentos />
                </InternoRoute>
              }
            />
            <Route
              path="/equipamentos/:id"
              element={
                <InternoRoute modulo="Equipamentos">
                  <EquipamentoDetalhe />
                </InternoRoute>
              }
            />
            <Route
              path="/modelos-equipamento"
              element={
                <ModelosEquipamentoRoute>
                  <ModelosEquipamento />
                </ModelosEquipamentoRoute>
              }
            />
            <Route
              path="/obras"
              element={
                <InternoRoute modulo="Obras">
                  <Obras />
                </InternoRoute>
              }
            />
            <Route
              path="/obras/:id"
              element={
                <InternoRoute modulo="Obras">
                  <ObraDetalhe />
                </InternoRoute>
              }
            />
            <Route
              path="/clientes"
              element={
                <InternoRoute modulo="Clientes">
                  <Clientes />
                </InternoRoute>
              }
            />
            <Route
              path="/locacoes"
              element={
                <InternoRoute modulo="Locações">
                  <Locacoes />
                </InternoRoute>
              }
            />
            <Route
              path="/agenda"
              element={
                <InternoRoute modulo="Agenda">
                  <Agenda />
                </InternoRoute>
              }
            />
            <Route
              path="/atendimentos"
              element={
                <InternoRoute modulo="Atendimentos">
                  <Atendimentos />
                </InternoRoute>
              }
            />
            <Route
              path="/atendimentos/:id"
              element={
                <InternoRoute modulo="Atendimentos">
                  <AtendimentoDetalhe />
                </InternoRoute>
              }
            />
            <Route
              path="/atendimentos/:id/relatorio"
              element={
                <InternoRoute modulo="Atendimentos">
                  <RelatorioAtendimento />
                </InternoRoute>
              }
            />
            <Route
              path="/minha-agenda"
              element={
                <InternoRoute modulo="Agenda">
                  <Agenda />
                </InternoRoute>
              }
            />
            <Route
              path="/portal/locacoes"
              element={
                <ConstrutoraPortalRoute modulo="Locações">
                  <PortalLocacoes />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/locacoes/relatorio"
              element={
                <InternoRoute modulo="Locações">
                  <RelatorioLocacoes />
                </InternoRoute>
              }
            />
            <Route
              path="/gestor"
              element={
                <InternoRoute modulo="Área Comercial">
                  <MinhaGestao />
                </InternoRoute>
              }
            />
            <Route
              path="/gestores"
              element={
                <AdminGestoresRoute>
                  <Gestores />
                </AdminGestoresRoute>
              }
            />

            <Route
              path="/whitelabel"
              element={
                <InternoRoute modulo="Marca no Portal">
                  <WhitelabelConfig />
                </InternoRoute>
              }
            />
            <Route
              path="/checkout-whitelabel"
              element={
                <CheckoutLicencaRoute>
                  <CheckoutWhitelabel />
                </CheckoutLicencaRoute>
              }
            />
            <Route
              path="/alertas"
              element={
                <InternoRoute modulo="Alertas">
                  <Alertas />
                </InternoRoute>
              }
            />
            <Route
              path="/relatorios"
              element={
                <InternoRoute modulo="Relatórios NR 18/35">
                  <Relatorios />
                </InternoRoute>
              }
            />
            <Route
              path="/pecas"
              element={
                <InternoRoute modulo="Peças e Reposição">
                  <Pecas />
                </InternoRoute>
              }
            />
            <Route
              path="/rastreabilidade"
              element={
                <InternoRoute modulo="Rastreabilidade QR">
                  <RastreabilidadeQR />
                </InternoRoute>
              }
            />
            <Route
              path="/usuarios"
              element={
                <ManageUsersRoute>
                  <Usuarios />
                </ManageUsersRoute>
              }
            />
            <Route
              path="/projeto-nero"
              element={
                <InternoRoute modulo="Projeto NeRo">
                  <ProjetoNero />
                </InternoRoute>
              }
            />
            {/* Rotas antigas do NeRo: mantidas para não quebrar link salvo, mas
                trancadas. Qualquer perfil cai na apresentação do projeto. */}
            <Route
              path="/matriz-pop"
              element={
                <MatrizPopRoute>
                  <MatrizPopNero />
                </MatrizPopRoute>
              }
            />
            <Route
              path="/pops-nero"
              element={
                <PopsNeroRoute>
                  <PopsNero />
                </PopsNeroRoute>
              }
            />
            <Route
              path="/pops-nero/:id"
              element={
                <PopsNeroRoute>
                  <PopNeroDetalhe />
                </PopsNeroRoute>
              }
            />
            <Route
              path="/modelos-registro"
              element={
                <MatrizPopRoute>
                  <ConsultaModelosRegistro />
                </MatrizPopRoute>
              }
            />
            <Route path="/ajuda-faq" element={<AjudaFaq />} />
            <Route path="/suporte" element={<Suporte />} />

            {/* Rotas do Portal da Construtora (Fase 3 - Somente Leitura + Solicitações) */}
            <Route
              path="/portal"
              element={
                <ConstrutoraPortalRoute modulo="Dashboard">
                  <PortalHomeRoute />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/solicitacoes"
              element={
                <ConstrutoraPortalRoute modulo="Solicitações">
                  <SolicitacoesRoute tipoPortal={true}>
                    <PortalSolicitacoes />
                  </SolicitacoesRoute>
                </ConstrutoraPortalRoute>
              }
            />
            <Route path="/portal/orcamento" element={<Navigate to="/solicitar-acesso" replace />} />
            <Route
              path="/portal/obras/:id"
              element={
                <ConstrutoraPortalRoute modulo="Obras">
                  <PortalObraDetalhe />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/equipamentos"
              element={
                <ConstrutoraPortalRoute modulo="Equipamentos">
                  <PortalEquipamentos />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/equipamentos/:id"
              element={
                <ConstrutoraPortalRoute modulo="Equipamentos">
                  <PortalEquipamentoDetalhe />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/atendimentos"
              element={
                <ConstrutoraPortalRoute modulo="Atendimentos">
                  <PortalAtendimentos />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/alertas"
              element={
                <ConstrutoraPortalRoute modulo="Alertas">
                  <PortalAlertas />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/relatorios"
              element={
                <ConstrutoraPortalRoute modulo="Relatórios NR 18/35">
                  <PortalRelatorios />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/documentos"
              element={
                <ConstrutoraPortalRoute modulo="Documentos & Contrato">
                  <PortalDocumentos />
                </ConstrutoraPortalRoute>
              }
            />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <BannerAtualizacaoApp />
        <BannerArmazenamentoLocal />
        <InstallPrompt onlyAuthenticated={true} />
        <IndicadorRolagemGlobal />
        <ArrastoPanHorizontalGlobal />
      </TooltipProvider>
    </BrowserRouter>
  </AuthProvider>
)

export default App
