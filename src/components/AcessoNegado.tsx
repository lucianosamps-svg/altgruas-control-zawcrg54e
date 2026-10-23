import { useNavigate } from 'react-router-dom'
import { ShieldAlert, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { obterDefinicaoPerfil } from '@/data/perfisPermissoesData'

interface AcessoNegadoProps {
  mensagem?: string
  moduloNome?: string
}

export function AcessoNegado({
  mensagem = 'Esta área não está disponível para o seu perfil.',
  moduloNome,
}: AcessoNegadoProps) {
  const navigate = useNavigate()
  const { perfilEfetivoId, isConstrutora } = useAuth()
  const definicao = obterDefinicaoPerfil(perfilEfetivoId)

  const homePath = isConstrutora ? '/portal' : '/'

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-lg border border-slate-200/80 p-6 sm:p-8 text-center space-y-6">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider rounded-full bg-amber-100 text-amber-900 border border-amber-200">
            Acesso Não Disponível
          </span>
          <h2 className="text-xl font-black text-[#002B49] tracking-tight">
            {moduloNome ? `Módulo "${moduloNome}" Indisponível` : 'Área Restrita'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{mensagem}</p>
        </div>

        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left space-y-1.5 text-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Seu perfil atual
          </div>
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-900">{definicao.nome}</span>
            <span className="font-mono text-[10px] text-slate-500 uppercase">
              {definicao.lado === 'altgruas' ? 'AltGruas Interno' : 'Cliente'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 pt-1 leading-normal">
            Apenas funcionalidades atribuídas ao seu perfil são exibidas e liberadas para navegação.
            Caso precise acessar este recurso, solicite ao administrador da sua conta.
          </p>
        </div>

        <div className="pt-2">
          <Button
            type="button"
            onClick={() => navigate(homePath, { replace: true })}
            className="w-full h-11 bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs shadow-md gap-2 rounded-xl"
          >
            <Home className="w-4 h-4 text-[#F48024]" />
            <span>Voltar ao início</span>
          </Button>
        </div>
      </div>
    </div>
  )
}

export default AcessoNegado
