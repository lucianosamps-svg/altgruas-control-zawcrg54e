import React from 'react'
import {
  CheckCircle2,
  ExternalLink,
  Copy,
  Clock,
  ShieldCheck,
  Shield,
  Wrench,
  Building,
} from 'lucide-react'
import { PapelUsuario } from '@/types/prontuario'
import { UsuarioCriadoSucessoInfo } from './ModalNovoUsuario'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'

interface ModalLinkAtivacaoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  usuarioInfo: UsuarioCriadoSucessoInfo | null
  onAbrirConvitePersonalizado?: (info: UsuarioCriadoSucessoInfo) => void
}

export function ModalLinkAtivacao({
  open,
  onOpenChange,
  usuarioInfo,
  onAbrirConvitePersonalizado,
}: ModalLinkAtivacaoProps) {
  if (!usuarioInfo) return null

  const getPapelBadge = (papel: PapelUsuario) => {
    switch (papel) {
      // 3 AltGruas
      case 'admin':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-purple-600" /> Administrador
          </Badge>
        )
      case 'tecnico_manutencao':
      case 'tecnico':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-bold text-[11px] gap-1">
            <Wrench className="w-3 h-3 text-emerald-600" /> Técnico especialista de manutenção
          </Badge>
        )
      case 'tecnico_diagnostico':
        return (
          <Badge className="bg-cyan-100 text-cyan-800 border-cyan-200 font-bold text-[11px] gap-1">
            <Shield className="w-3 h-3 text-cyan-600" /> Técnico de diagnóstico e avaliação de risco
          </Badge>
        )
      // 2 Gestor (AltGruas, legado de papel)
      case 'gestor':
        return (
          <Badge className="bg-sky-100 text-sky-800 border-sky-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-sky-600" /> Gestor
          </Badge>
        )
      // 6 Cliente
      case 'representante_legal':
      case 'construtora':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-bold text-[11px] gap-1">
            <Shield className="w-3 h-3 text-blue-600" /> Representante legal
          </Badge>
        )
      case 'engenheiro':
        return (
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-indigo-600" /> Engenheiro
          </Badge>
        )
      case 'tecnico_seguranca':
      case 'sst':
        return (
          <Badge className="bg-teal-100 text-teal-900 border-teal-300 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-teal-700" /> Técnico de segurança do trabalho
          </Badge>
        )
      case 'mestre_obra':
        return (
          <Badge className="bg-yellow-100 text-yellow-900 border-yellow-300 font-bold text-[11px] gap-1">
            <Building className="w-3 h-3 text-yellow-700" /> Mestre de obra
          </Badge>
        )
      case 'operador':
        return (
          <Badge className="bg-amber-100 text-amber-900 border-amber-300 font-bold text-[11px] gap-1">
            <Wrench className="w-3 h-3 text-amber-700" /> Operador de equipamento
          </Badge>
        )
      case 'sinaleiro':
        return (
          <Badge className="bg-orange-100 text-orange-900 border-orange-300 font-bold text-[11px] gap-1">
            <Shield className="w-3 h-3 text-orange-700" /> Sinaleiro
          </Badge>
        )
      default:
        return <Badge variant="outline">{papel}</Badge>
    }
  }

  const handleCopiarLink = () => {
    if (usuarioInfo.link) {
      navigator.clipboard.writeText(usuarioInfo.link)
      toast.success('Link de ativação copiado para a área de transferência!', {
        description: 'Você pode enviá-lo por WhatsApp ou mensagem direta ao usuário.',
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-[#002B49] flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Usuário Registrado com Sucesso
          </DialogTitle>
          <DialogDescription>
            A conta foi criada no sistema. Como a confirmação de e-mail é obrigatória, você também
            pode copiar o link direto de ativação abaixo para enviar ao destinatário caso o e-mail
            demore a chegar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm">{usuarioInfo.nome}</span>
              {getPapelBadge(usuarioInfo.papel)}
            </div>
            <p className="font-mono text-slate-600 text-xs">{usuarioInfo.email}</p>
          </div>

          {usuarioInfo.link ? (
            <div className="space-y-2">
              <Label className="text-xs font-bold text-[#002B49] flex items-center gap-1.5">
                <ExternalLink className="w-4 h-4 text-[#EA6A1E]" />
                Link Direto de Ativação / Confirmação:
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={usuarioInfo.link}
                  className="text-xs font-mono bg-slate-50 select-all"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleCopiarLink}
                  className="bg-[#002B49] hover:bg-[#072433] text-white shrink-0 font-bold gap-1 text-xs"
                >
                  <Copy className="w-3.5 h-3.5 mr-1" />
                  Copiar
                </Button>
              </div>
              <p className="text-[11px] text-slate-500">
                O usuário pode clicar neste link direto para confirmar o e-mail e acessar o AltGruas
                Control sem depender da fila de entrega do e-mail.
              </p>
            </div>
          ) : (
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-[11px] flex items-start gap-2">
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                O e-mail de confirmação foi despachado pelo sistema. Caso o destinatário não receba,
                o administrador pode clicar em <strong>"Confirmar e-mail agora"</strong> diretamente
                na tabela de usuários para liberá-lo na hora, ou reenviar o e-mail automático.
              </span>
            </div>
          )}

          {usuarioInfo.aviso && (
            <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-[11px]">
              {usuarioInfo.aviso}
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-3 mt-2 flex items-center justify-between">
          {onAbrirConvitePersonalizado ? (
            <Button
              type="button"
              variant="outline"
              className="border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10 font-bold text-xs"
              onClick={() => {
                onOpenChange(false)
                onAbrirConvitePersonalizado(usuarioInfo)
              }}
            >
              Abrir Convite Completo
            </Button>
          ) : (
            <div />
          )}
          <Button
            type="button"
            className="bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs"
            onClick={() => onOpenChange(false)}
          >
            Concluir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
