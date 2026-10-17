import { useState } from 'react'
import { ShieldAlert, LogOut, RefreshCw, Mail, HelpCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { toast } from 'sonner'

export function TelaSemPerfil() {
  const { user, signOut, refreshProfile } = useAuth()
  const [saindo, setSaindo] = useState(false)
  const [checando, setChecando] = useState(false)

  const handleSair = async () => {
    setSaindo(true)
    try {
      await signOut()
      toast.success('Você saiu com sucesso.')
    } catch {
      toast.error('Erro ao sair. Tente novamente.')
    } finally {
      setSaindo(false)
    }
  }

  const handleRecarregar = async () => {
    setChecando(true)
    try {
      await refreshProfile()
      toast.info('Verificando status da conta...')
    } catch {
      toast.error('Não foi possível verificar no momento.')
    } finally {
      setChecando(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-8 text-center space-y-6">
        {/* Ícone de bloqueio amigável */}
        <div className="mx-auto w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200/80 flex items-center justify-center text-amber-600 shadow-inner">
          <ShieldAlert className="w-10 h-10" />
        </div>

        {/* Título e mensagem principal */}
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider rounded-full bg-amber-100 text-amber-900 border border-amber-200">
            Acesso Restrito
          </span>
          <h1 className="text-2xl font-black text-[#002B49] tracking-tight">
            Conta sem perfil definido
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sua conta ainda não foi configurada pela AltGruas. Fale com o administrador.
          </p>
        </div>

        {/* Card com detalhes da conta autenticada */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left space-y-2 text-xs">
          <div className="flex items-center justify-between text-slate-500 font-bold text-[11px] uppercase tracking-wider">
            <span>Dados da sua sessão</span>
            <span className="text-amber-700 font-semibold lowercase">aguardando liberação</span>
          </div>
          <div className="flex items-center gap-2 text-slate-800 font-mono bg-white p-2.5 rounded-xl border border-slate-200 truncate">
            <Mail className="w-4 h-4 text-[#EA6A1E] shrink-0" />
            <span className="truncate">{user?.email || 'E-mail não identificado'}</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-normal pt-1">
            Por política de segurança, apenas usuários com perfil ativo cadastrado pela equipe
            AltGruas podem navegar no aplicativo. Assim que o administrador definir seu papel
            (Técnico, Gestor, SST, Operador, etc.), seu acesso será liberado automaticamente.
          </p>
        </div>

        {/* Botões de Ação */}
        <div className="space-y-2.5 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={checando || saindo}
            onClick={handleRecarregar}
            className="w-full h-11 border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-xs gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${checando ? 'animate-spin' : ''}`} />
            <span>{checando ? 'Verificando...' : 'Já fui liberado? Checar novamente'}</span>
          </Button>

          <Button
            type="button"
            disabled={saindo}
            onClick={handleSair}
            className="w-full h-11 bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs shadow-md gap-2"
          >
            <LogOut className="w-4 h-4 text-[#EA6A1E]" />
            <span>{saindo ? 'Saindo...' : 'Sair da conta'}</span>
          </Button>
        </div>

        {/* Rodapé institucional */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>AltGruas Control · Suporte e Gestão de Frotas</span>
        </div>
      </div>
    </div>
  )
}
