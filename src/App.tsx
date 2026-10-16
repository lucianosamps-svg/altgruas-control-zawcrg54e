/* Main App Component - Handles routing (using react-router-dom), query client and other providers - use this file to add all routes */
import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/hooks/use-auth'
import { AppProvider } from '@/context/AppContext'
import Layout from '@/components/Layout'
import { InstallPrompt } from '@/components/InstallPrompt'

import Login from '@/pages/Login'
import Index from '@/pages/Index'
import Equipamentos from '@/pages/Equipamentos'
import EquipamentoDetalhe from '@/pages/EquipamentoDetalhe'
import Obras from '@/pages/Obras'
import ObraDetalhe from '@/pages/ObraDetalhe'
import Alertas from '@/pages/Alertas'
import Relatorios from '@/pages/Relatorios'
import Usuarios from '@/pages/Usuarios'
import NotFound from '@/pages/NotFound'
import { ShieldCheck, Loader2 } from 'lucide-react'

// Rota protegida: se não estiver autenticado, vai para /login
function ProtectedLayout() {
  const { session, loading } = useAuth()

  if (loading) {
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

  return (
    <AppProvider>
      <Layout>
        <Outlet />
      </Layout>
    </AppProvider>
  )
}

// Rota pública de login: se já tiver sessão, redireciona direto para o Dashboard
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

          {/* Rotas protegidas dentro do Layout */}
          <Route element={<ProtectedLayout />}>
            <Route path="/" element={<Index />} />
            <Route path="/equipamentos" element={<Equipamentos />} />
            <Route path="/equipamentos/:id" element={<EquipamentoDetalhe />} />
            <Route path="/obras" element={<Obras />} />
            <Route path="/obras/:id" element={<ObraDetalhe />} />
            <Route path="/alertas" element={<Alertas />} />
            <Route path="/relatorios" element={<Relatorios />} />
            <Route path="/usuarios" element={<Usuarios />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
        <InstallPrompt />
      </TooltipProvider>
    </BrowserRouter>
  </AuthProvider>
)

export default App
