/* Main App Component - Handles routing (using react-router-dom), query client and other providers - use this file to add all routes */
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import { AppProvider } from '@/context/AppContext'
import Layout from '@/components/Layout'
import { InstallPrompt } from '@/components/InstallPrompt'
import { BannerAtualizacaoApp } from '@/components/BannerAtualizacaoApp'

import Login from '@/pages/Login'
import Termos from '@/pages/Termos'
import SolicitarAcessoPublico from '@/pages/SolicitarAcessoPublico'
import Index from '@/pages/Index'
import { TelaSemPerfil } from '@/components/TelaSemPerfil'
import Equipamentos from '@/pages/Equipamentos'
import EquipamentoDetalhe from '@/pages/EquipamentoDetalhe'
import Obras from '@/pages/Obras'
import ObraDetalhe from '@/pages/ObraDetalhe'
import Clientes from '@/pages/Clientes'
import Alertas from '@/pages/Alertas'
import Relatorios from '@/pages/Relatorios'
import Usuarios from '@/pages/Usuarios'
import MatrizPopNero from '@/pages/MatrizPopNero'
import PopsNero from '@/pages/PopsNero'
import PopNeroDetalhe from '@/pages/PopNeroDetalhe'
import ConsultaModelosRegistro from '@/pages/ConsultaModelosRegistro'
import NotFound from '@/pages/NotFound'
import PortalDashboard from '@/pages/portal/PortalDashboard'
import PortalEquipamentos from '@/pages/portal/PortalEquipamentos'
import PortalEquipamentoDetalhe from '@/pages/portal/PortalEquipamentoDetalhe'
import PortalAlertas from '@/pages/portal/PortalAlertas'
import PortalRelatorios from '@/pages/portal/PortalRelatorios'
import PortalObraDetalhe from '@/pages/portal/PortalObraDetalhe'
import PortalSolicitacoes from '@/pages/portal/PortalSolicitacoes'
import PortalDocumentos from '@/pages/portal/PortalDocumentos'
import DocumentosContratosAdmin from '@/pages/DocumentosContratosAdmin'
import MeuPerfilTecnico from '@/pages/MeuPerfilTecnico'
import Solicitacoes from '@/pages/Solicitacoes'
import RastreabilidadeQR from '@/pages/RastreabilidadeQR'
import EquipamentoTagPublica from '@/pages/EquipamentoTagPublica'
import AjudaFaq from '@/pages/AjudaFaq'
import ApresentacaoComercial from '@/pages/ApresentacaoComercial'
import { OnboardingProvider } from '@/context/OnboardingContext'
import { ShieldCheck, Loader2 } from 'lucide-react'

// Guard para rota interna da AltGruas (admin, gestor, tecnico, etc.)
// Se for conta sem perfil: bloqueado (ProtectedLayout já intercepta, mas defesa em profundidade)
// Se for papel 'construtora', redireciona para o portal /portal
function InternoRoute({ children }: { children: React.ReactElement }) {
  const { isConstrutora, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (isConstrutora) {
    return <Navigate to="/portal" replace />
  }

  return children
}

// Guard para a rota raiz "/"
// Se conta sem perfil: bloqueado
// Redireciona construtora para "/portal", e equipe interna para o Dashboard
function IndexRoute() {
  const { isConstrutora, hasProfile } = useAuth()
  if (!hasProfile) {
    return <TelaSemPerfil />
  }
  if (isConstrutora) {
    return <Navigate to="/portal" replace />
  }
  return <Index />
}

// Guard para rota de usuários (apenas admin e gestor)
// Conta sem perfil: NUNCA autorizada
function AdminRoute({ children }: { children: React.ReactElement }) {
  const { isAdmin, isGestor, isConstrutora, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (isConstrutora) {
    return <Navigate to="/portal" replace />
  }

  if (!isAdmin && !isGestor) {
    return <Navigate to="/" replace />
  }

  return children
}

// Guard específico para gerenciamento de usuários (/usuarios)
// Permite Administrador e Representante Legal (canManageUsers)
// Se loading -> null; se !hasProfile -> TelaSemPerfil;
// Se !canManageUsers -> Navigate para '/portal' se isConstrutora, senão '/';
// Senão renderiza children.
function ManageUsersRoute({ children }: { children: React.ReactElement }) {
  const { canManageUsers, isConstrutora, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (!canManageUsers) {
    return isConstrutora ? <Navigate to="/portal" replace /> : <Navigate to="/" replace />
  }

  return children
}

// Guard estrito para Apresentação Comercial: ACESSO RESTRITO exclusivo ao Administrador
// Esconder em vez de falhar: quem não for admin é redirecionado para "/" (ou tela sem perfil se não autenticado)
function AdminOnlyRoute({ children }: { children: React.ReactElement }) {
  const { isAdmin, isConstrutora, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (isConstrutora) {
    return <Navigate to="/portal" replace />
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />
  }

  return children
}

// Guard para rota da Matriz POP NeRo (admin, gestor, técnico de diagnóstico e SST)
// Conta sem perfil: NUNCA autorizada; Operador e Sinaleiro são expressamente redirecionados para "/"
function MatrizPopRoute({ children }: { children: React.ReactElement }) {
  const { canAcessarMatrizPop, isConstrutora, isOperadorOuSinaleiro, hasProfile, loading } =
    useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (isConstrutora) {
    return <Navigate to="/portal" replace />
  }

  if (isOperadorOuSinaleiro || !canAcessarMatrizPop) {
    return <Navigate to="/" replace />
  }

  return children
}

// Guard para rotas de Solicitações de Serviço (/solicitacoes e /portal/solicitacoes)
// Operador e Sinaleiro NÃO acessam o painel de solicitações (bloqueados com Navigate to "/")
// Guard para Documentos & Contratos Admin (admin, gestor ou técnicos AltGruas autorizados)
function DocumentosAdminRoute({ children }: { children: React.ReactElement }) {
  const { isAdmin, isGestor, isTecnico, isConstrutora, hasProfile, loading } = useAuth()
  if (loading) return null
  if (!hasProfile) return <TelaSemPerfil />
  if (isConstrutora) return <Navigate to="/portal" replace />
  if (!isAdmin && !isGestor && !isTecnico) return <Navigate to="/" replace />
  return children
}
// Guard para Meu Perfil Técnico (técnicos da AltGruas ou admin)
function MeuPerfilTecnicoRoute({ children }: { children: React.ReactElement }) {
  const { isTecnico, isAdmin, isConstrutora, hasProfile, loading } = useAuth()
  if (loading) return null
  if (!hasProfile) return <TelaSemPerfil />
  if (isConstrutora) return <Navigate to="/portal" replace />
  if (!isTecnico && !isAdmin) return <Navigate to="/" replace />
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
    isConstrutora,
    hasProfile,
    loading,
  } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  // Operador e Sinaleiro são expressamente barrados do painel de solicitações
  if (isOperadorOuSinaleiro || !canAcessarPainelSolicitacoes) {
    return <Navigate to="/" replace />
  }

  if (tipoPortal) {
    if (!isConstrutora) {
      return <Navigate to="/solicitacoes" replace />
    }
  } else {
    if (isConstrutora) {
      return <Navigate to="/portal/solicitacoes" replace />
    }
  }

  return children
}

// Guard para rotas do Portal da Construtora
// Apenas contas com perfil explicitamente configurado como 'construtora'
function ConstrutoraPortalRoute({ children }: { children: React.ReactElement }) {
  const { isConstrutora, hasProfile, loading } = useAuth()

  if (loading) return null

  if (!hasProfile) {
    return <TelaSemPerfil />
  }

  if (!isConstrutora) {
    return <Navigate to="/" replace />
  }

  return children
}

// Rota protegida: se não estiver autenticado, vai para /login
// Se autenticado MAS sem perfil em public.profiles: TELA DE BLOQUEIO AMIGÁVEL
// Se autenticado e com perfil MAS ainda não aceitou os termos vigentes, redireciona para /termos
function ProtectedLayout() {
  const { session, loading, hasProfile, termosAceitos, verificandoTermos } = useAuth()

  if (loading || (session && verificandoTermos && termosAceitos === null)) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-[#FF8C42] flex items-center justify-center text-white shadow-lg shadow-[#FF8C42]/30 mb-4 animate-bounce">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div className="flex items-center gap-2 text-[#0F4C5C] font-bold text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-[#FF8C42]" />
          <span>Carregando AltGruas Control...</span>
        </div>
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
  const { session, loading, termosAceitos, verificandoTermos } = useAuth()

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
          <Route path="/termos" element={<TermosRoute />} />

          {/* Rota pública de solicitação de acesso / orçamento (sem login, anon INSERT-only) */}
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

            {/* Rotas operacionais internas (AltGruas) */}
            <Route
              path="/solicitacoes"
              element={
                <InternoRoute>
                  <SolicitacoesRoute>
                    <Solicitacoes />
                  </SolicitacoesRoute>
                </InternoRoute>
              }
            />
            <Route
              path="/documentos-contratos"
              element={
                <InternoRoute>
                  <DocumentosAdminRoute>
                    <DocumentosContratosAdmin />
                  </DocumentosAdminRoute>
                </InternoRoute>
              }
            />
            <Route
              path="/meu-perfil-tecnico"
              element={
                <InternoRoute>
                  <MeuPerfilTecnicoRoute>
                    <MeuPerfilTecnico />
                  </MeuPerfilTecnicoRoute>
                </InternoRoute>
              }
            />
            <Route
              path="/equipamentos"
              element={
                <InternoRoute>
                  <Equipamentos />
                </InternoRoute>
              }
            />
            <Route
              path="/equipamentos/:id"
              element={
                <InternoRoute>
                  <EquipamentoDetalhe />
                </InternoRoute>
              }
            />
            <Route
              path="/obras"
              element={
                <InternoRoute>
                  <Obras />
                </InternoRoute>
              }
            />
            <Route
              path="/obras/:id"
              element={
                <InternoRoute>
                  <ObraDetalhe />
                </InternoRoute>
              }
            />
            <Route
              path="/clientes"
              element={
                <InternoRoute>
                  <Clientes />
                </InternoRoute>
              }
            />
            <Route
              path="/alertas"
              element={
                <InternoRoute>
                  <Alertas />
                </InternoRoute>
              }
            />
            <Route
              path="/relatorios"
              element={
                <InternoRoute>
                  <Relatorios />
                </InternoRoute>
              }
            />
            <Route
              path="/rastreabilidade"
              element={
                <InternoRoute>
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
                <MatrizPopRoute>
                  <PopsNero />
                </MatrizPopRoute>
              }
            />
            <Route
              path="/pops-nero/:id"
              element={
                <MatrizPopRoute>
                  <PopNeroDetalhe />
                </MatrizPopRoute>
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

            {/* Rotas do Portal da Construtora (Fase 3 - Somente Leitura + Solicitações) */}
            <Route
              path="/portal"
              element={
                <ConstrutoraPortalRoute>
                  <PortalDashboard />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/solicitacoes"
              element={
                <ConstrutoraPortalRoute>
                  <SolicitacoesRoute tipoPortal={true}>
                    <PortalSolicitacoes />
                  </SolicitacoesRoute>
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/obras/:id"
              element={
                <ConstrutoraPortalRoute>
                  <PortalObraDetalhe />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/equipamentos"
              element={
                <ConstrutoraPortalRoute>
                  <PortalEquipamentos />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/equipamentos/:id"
              element={
                <ConstrutoraPortalRoute>
                  <PortalEquipamentoDetalhe />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/alertas"
              element={
                <ConstrutoraPortalRoute>
                  <PortalAlertas />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/relatorios"
              element={
                <ConstrutoraPortalRoute>
                  <PortalRelatorios />
                </ConstrutoraPortalRoute>
              }
            />
            <Route
              path="/portal/documentos"
              element={
                <ConstrutoraPortalRoute>
                  <PortalDocumentos />
                </ConstrutoraPortalRoute>
              }
            />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <BannerAtualizacaoApp />
        <InstallPrompt onlyAuthenticated={true} />
      </TooltipProvider>
    </BrowserRouter>
  </AuthProvider>
)

export default App
