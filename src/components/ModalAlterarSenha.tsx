import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/use-auth'
import { toast } from 'sonner'
import {
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Loader2,
} from 'lucide-react'

export interface ModalAlterarSenhaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ModalAlterarSenha({ open, onOpenChange }: ModalAlterarSenhaProps) {
  const { user, profile, changePassword } = useAuth()

  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')

  const [showSenhaAtual, setShowSenhaAtual] = useState(false)
  const [showNovaSenha, setShowNovaSenha] = useState(false)
  const [showConfirmarSenha, setShowConfirmarSenha] = useState(false)

  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState(false)

  const emailUsuario = user?.email || profile?.email || ''

  const handleResetForm = () => {
    setSenhaAtual('')
    setNovaSenha('')
    setConfirmarSenha('')
    setShowSenhaAtual(false)
    setShowNovaSenha(false)
    setShowConfirmarSenha(false)
    setErro(null)
    setSucesso(false)
  }

  const handleClose = (novoOpen: boolean) => {
    if (!novoOpen) {
      handleResetForm()
    }
    onOpenChange(novoOpen)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro(null)

    if (!senhaAtual) {
      setErro('Informe sua senha atual.')
      return
    }

    if (!novaSenha) {
      setErro('Informe a nova senha.')
      return
    }

    if (novaSenha.length < 6) {
      setErro('A nova senha deve ter no mínimo 6 caracteres.')
      return
    }

    if (novaSenha !== confirmarSenha) {
      setErro('A confirmação não confere com a nova senha digitada.')
      return
    }

    if (novaSenha === senhaAtual) {
      setErro('A nova senha deve ser diferente da senha atual.')
      return
    }

    setSalvando(true)
    try {
      const { error } = await changePassword(senhaAtual, novaSenha)
      if (error) {
        setErro(error.message || 'Erro ao alterar a senha.')
      } else {
        setSucesso(true)
        toast.success('Senha alterada com sucesso!', {
          description: 'Sua credencial de acesso foi atualizada com segurança.',
        })
      }
    } catch (err: any) {
      setErro(err?.message || 'Erro inesperado ao alterar senha.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md w-[calc(100vw-2rem)] sm:w-full p-0 overflow-hidden border border-slate-200/90 rounded-2xl shadow-2xl bg-white">
        {/* Topo Azul #002B49 / #004A99 com destaque Laranja #EA6A1E */}
        <div className="bg-[#002B49] text-white p-5 sm:p-6 relative overflow-hidden border-b-2 border-[#EA6A1E]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EA6A1E] flex items-center justify-center text-white shadow-md shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-bold text-white tracking-tight">
                Alterar Minha Senha
              </DialogTitle>
              <DialogDescription className="text-xs text-white/80 mt-0.5 truncate">
                Conta: {emailUsuario || 'Usuário logado'}
              </DialogDescription>
            </div>
          </div>
        </div>

        {sucesso ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Senha Atualizada!</h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto mt-1 leading-relaxed">
                Sua senha foi redefinida no Supabase com sucesso. Você pode continuar usando o
                aplicativo normalmente com sua nova credencial.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => handleClose(false)}
              className="w-full bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-10 rounded-xl shadow-md"
            >
              Concluir
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
            {/* Aviso informativo de segurança */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
              <span>
                Esta alteração vale para sua <strong>conta real</strong> ({emailUsuario}). A senha
                atual é confirmada antes de salvar para proteger seu acesso.
              </span>
            </div>

            {erro && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{erro}</span>
              </div>
            )}

            {/* Campo: Senha Atual */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Senha Atual *</Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type={showSenhaAtual ? 'text' : 'password'}
                  required
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  placeholder="Digite sua senha atual"
                  className="pl-9 pr-10 h-10 text-xs bg-slate-50 border-slate-200 focus:bg-white focus:ring-[#004A99]"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowSenhaAtual(!showSenhaAtual)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  tabIndex={-1}
                >
                  {showSenhaAtual ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Campo: Nova Senha */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-slate-700">Nova Senha *</Label>
                <span className="text-[11px] text-slate-400">mín. 6 caracteres</span>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type={showNovaSenha ? 'text' : 'password'}
                  required
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Nova senha (mínimo 6 caracteres)"
                  className="pl-9 pr-10 h-10 text-xs bg-slate-50 border-slate-200 focus:bg-white focus:ring-[#004A99]"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowNovaSenha(!showNovaSenha)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  tabIndex={-1}
                >
                  {showNovaSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Campo: Confirmação da Nova Senha */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Confirmar Nova Senha *</Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type={showConfirmarSenha ? 'text' : 'password'}
                  required
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="pl-9 pr-10 h-10 text-xs bg-slate-50 border-slate-200 focus:bg-white focus:ring-[#004A99]"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmarSenha(!showConfirmarSenha)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                  tabIndex={-1}
                >
                  {showConfirmarSenha ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <DialogFooter className="pt-2 flex flex-col-reverse sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={salvando}
                onClick={() => handleClose(false)}
                className="w-full sm:w-auto h-10 text-xs font-semibold text-slate-700 border-slate-200 hover:bg-slate-100"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={salvando}
                className="w-full sm:w-auto min-w-[130px] h-10 bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5"
              >
                {salvando ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Salvar Nova Senha</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
