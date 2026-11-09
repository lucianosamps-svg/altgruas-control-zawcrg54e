import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { KeyRound, ShieldCheck, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { redefinirSenhaUsuarioPeloAdmin, validarNovaSenha } from '@/services/adminUsersService'
import { traduzirErroSupabase } from '@/services/adminUsersService'

export interface UsuarioAlvoSenha {
  id: string
  nome?: string
  email?: string
}

interface ModalRedefinirSenhaProps {
  open: boolean
  onOpenChange: (aberto: boolean) => void
  usuario: UsuarioAlvoSenha | null
}

/**
 * Modal para o Admin/Gestor da AltGruas definir uma nova senha para um usuário.
 * A senha atual nunca é exibida — apenas a nova é definida (via Edge Function admin).
 */
export function ModalRedefinirSenha({ open, onOpenChange, usuario }: ModalRedefinirSenhaProps) {
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [salvando, setSalvando] = useState(false)

  const erroSenha = novaSenha ? validarNovaSenha(novaSenha) : null
  const erroConfirmacao =
    confirmacao && novaSenha && confirmacao !== novaSenha
      ? 'As senhas digitadas não coincidem.'
      : null
  const podeSalvar = Boolean(usuario) && !erroSenha && !erroConfirmacao && !salvando

  const fechar = () => {
    if (salvando) return
    setNovaSenha('')
    setConfirmacao('')
    onOpenChange(false)
  }

  const handleSalvar = async () => {
    if (!usuario) return

    const erroVal = validarNovaSenha(novaSenha)
    if (erroVal) {
      toast.error(erroVal)
      return
    }
    if (confirmacao && confirmacao !== novaSenha) {
      toast.error('As senhas digitadas não coincidem.')
      return
    }

    setSalvando(true)
    try {
      const res = await redefinirSenhaUsuarioPeloAdmin({
        userId: usuario.id,
        novaSenha,
      })
      if (res.sucesso) {
        toast.success('Senha atualizada — vale no próximo login.', {
          description: `Nova senha definida para ${res.email || usuario.email || usuario.nome || 'o usuário'}.`,
        })
        fechar()
      } else {
        toast.error(res.erro || 'Não foi possível redefinir a senha do usuário.')
      }
    } catch (err: any) {
      console.error('Erro ao redefinir senha:', err)
      toast.error(traduzirErroSupabase(err))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(aberto) => {
        if (!aberto) fechar()
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="w-12 h-12 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mb-2">
            <KeyRound className="w-6 h-6" />
          </div>
          <DialogTitle className="text-lg font-bold text-slate-900">Redefinir senha</DialogTitle>
          <DialogDescription className="text-xs text-slate-600 pt-1 leading-relaxed space-y-1">
            <span className="block font-semibold text-slate-800">
              Defina uma nova senha para{' '}
              <strong className="text-[#0F4C5C]">{usuario?.nome || 'usuário'}</strong>
              {usuario?.email ? ` (${usuario.email})` : ''}.
            </span>
            <span className="block text-slate-600">
              A senha atual não é exibida e não pode ser recuperada — ela será substituída. A nova
              senha vale no próximo login deste usuário.
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="nova-senha" className="text-xs font-bold text-slate-700">
              Nova senha
            </Label>
            <Input
              id="nova-senha"
              type="text"
              autoComplete="off"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              className="h-9 text-xs font-mono"
              disabled={salvando}
            />
            {erroSenha ? (
              <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                {erroSenha}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">
                Mínimo de 6 caracteres. Recomende uma senha forte ao usuário.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmar-nova-senha" className="text-xs font-bold text-slate-700">
              Confirmar nova senha (opcional)
            </Label>
            <Input
              id="confirmar-nova-senha"
              type="text"
              autoComplete="off"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              placeholder="Repita a nova senha para conferir"
              className="h-9 text-xs font-mono"
              disabled={salvando}
            />
            {erroConfirmacao && (
              <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 shrink-0" />
                {erroConfirmacao}
              </p>
            )}
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Por segurança, ninguém consegue ver a senha atual de um usuário — ela é armazenada
              criptografada. Você só pode definir uma nova.
            </span>
          </div>
        </div>

        <DialogFooter className="border-t pt-3 gap-2 sm:gap-0">
          <Button type="button" variant="outline" size="sm" onClick={fechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSalvar}
            disabled={!podeSalvar}
            className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold gap-1"
            title="Salvar a nova senha informada para este usuário"
          >
            <KeyRound className="w-3.5 h-3.5" />
            {salvando ? 'Salvando...' : 'Salvar nova senha'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
