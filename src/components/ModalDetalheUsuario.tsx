import React, { useState } from 'react'
import {
  User,
  Mail,
  Building,
  Shield,
  ShieldCheck,
  Wrench,
  CheckCircle2,
  Clock,
  Send,
  Calendar,
  ExternalLink,
  Pencil,
  Copy,
  AlertCircle,
  KeyRound,
  ShieldAlert,
  Layers,
} from 'lucide-react'
import { PerfilUsuario, Construtora, PapelUsuario } from '@/types/prontuario'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

export interface ModalDetalheUsuarioProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  usuario: PerfilUsuario | null
  construtoras: Construtora[]
  isAdmin: boolean
  isGestor: boolean
  currentUserId?: string
  onAbrirConvite?: (usuario: PerfilUsuario) => void
  onConfirmarEmailAgora?: (usuario: PerfilUsuario) => Promise<void>
  onReenviarConfirmacao?: (usuario: PerfilUsuario) => Promise<void>
  onAlterarPapel?: (
    userId: string,
    novoPapel: PapelUsuario,
    novoConstrutoraId?: string | null,
  ) => Promise<void>
  onAlterarConstrutoraVinculada?: (userId: string, construtoraId: string | null) => Promise<void>
  onNavegarParaConstrutora?: (construtora: Construtora) => void
  onExcluirUsuario?: (usuario: PerfilUsuario) => void
}

export function ModalDetalheUsuario({
  open,
  onOpenChange,
  usuario,
  construtoras,
  isAdmin,
  isGestor,
  currentUserId,
  onAbrirConvite,
  onConfirmarEmailAgora,
  onReenviarConfirmacao,
  onAlterarPapel,
  onAlterarConstrutoraVinculada,
  onNavegarParaConstrutora,
  onExcluirUsuario,
}: ModalDetalheUsuarioProps) {
  const [confirmando, setConfirmando] = useState(false)
  const [reenviando, setReenviando] = useState(false)
  const [salvandoPapel, setSalvandoPapel] = useState(false)
  const [salvandoConstrutora, setSalvandoConstrutora] = useState(false)

  if (!usuario) return null

  const isCurrent = usuario.id === currentUserId
  const podeGerenciar = isAdmin || isGestor

  const iniciais = (usuario.nome || usuario.email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')

  const construtoraVinculadaObj = usuario.construtoraId
    ? construtoras.find((c) => c.id === usuario.construtoraId)
    : undefined

  const handleCopiarEmail = () => {
    navigator.clipboard.writeText(usuario.email)
    toast.success('E-mail copiado para a área de transferência!')
  }

  const handleDispararConfirmacaoManual = async () => {
    if (!onConfirmarEmailAgora) return
    setConfirmando(true)
    try {
      await onConfirmarEmailAgora(usuario)
    } finally {
      setConfirmando(false)
    }
  }

  const handleDispararReenvio = async () => {
    if (!onReenviarConfirmacao) return
    setReenviando(true)
    try {
      await onReenviarConfirmacao(usuario)
    } finally {
      setReenviando(false)
    }
  }

  const handleMudarPapel = async (novoPapel: PapelUsuario) => {
    if (!onAlterarPapel || !isAdmin) return
    setSalvandoPapel(true)
    try {
      const isLadoCliente = [
        'representante_legal',
        'engenheiro',
        'tecnico_seguranca',
        'mestre_obra',
        'operador',
        'sinaleiro',
        'construtora',
        'gestor',
        'sst',
      ].includes(novoPapel)
      await onAlterarPapel(
        usuario.id,
        novoPapel,
        isLadoCliente ? usuario.construtoraId || null : null,
      )
    } finally {
      setSalvandoPapel(false)
    }
  }

  const handleMudarConstrutora = async (novaConstrutoraId: string) => {
    if (!onAlterarConstrutoraVinculada || !isAdmin) return
    setSalvandoConstrutora(true)
    try {
      const cid = novaConstrutoraId === 'none' ? null : novaConstrutoraId
      await onAlterarConstrutoraVinculada(usuario.id, cid)
    } finally {
      setSalvandoConstrutora(false)
    }
  }

  const handleIrParaConstrutora = () => {
    if (construtoraVinculadaObj && onNavegarParaConstrutora) {
      onOpenChange(false)
      onNavegarParaConstrutora(construtoraVinculadaObj)
    }
  }

  const getPapelBadge = (papel?: PapelUsuario | null, cNome?: string) => {
    if (!papel) {
      return (
        <Badge className="bg-rose-100 text-rose-800 border-rose-300 font-bold text-xs gap-1">
          <ShieldAlert className="w-3.5 h-3.5 text-rose-600" /> Sem perfil definido
        </Badge>
      )
    }
    switch (papel) {
      // 1. Administrador (AltGruas)
      case 'admin':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 font-bold text-xs gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" /> Administrador
          </Badge>
        )
      // 2. Técnico especialista de manutenção (AltGruas)
      case 'tecnico_manutencao':
      case 'tecnico':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-bold text-xs gap-1">
            <Wrench className="w-3.5 h-3.5 text-emerald-600" /> Técnico especialista de manutenção
          </Badge>
        )
      // 3. Técnico de diagnóstico e avaliação de risco (AltGruas)
      case 'tecnico_diagnostico':
        return (
          <Badge className="bg-cyan-100 text-cyan-800 border-cyan-200 font-bold text-xs gap-1">
            <Layers className="w-3.5 h-3.5 text-cyan-600" /> Técnico de diagnóstico e avaliação de
            risco
          </Badge>
        )
      // 2. Gestor (AltGruas, legado de papel)
      case 'gestor':
        return (
          <Badge className="bg-sky-100 text-sky-800 border-sky-200 font-bold text-xs gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-600" /> Gestor
          </Badge>
        )
      // 4. Representante legal (Cliente)
      case 'representante_legal':
      case 'construtora':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-bold text-xs gap-1">
            <Shield className="w-3.5 h-3.5 text-blue-600" /> Representante legal
            {cNome ? ` (${cNome})` : ''}
          </Badge>
        )
      // 5. Engenheiro (Cliente)
      case 'engenheiro':
        return (
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 font-bold text-xs gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Engenheiro
          </Badge>
        )
      // 6. Técnico de segurança do trabalho (Cliente)
      case 'tecnico_seguranca':
      case 'sst':
        return (
          <Badge className="bg-teal-100 text-teal-900 border-teal-300 font-bold text-xs gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-700" /> Técnico de segurança do trabalho
          </Badge>
        )
      // 7. Mestre de obra (Cliente)
      case 'mestre_obra':
        return (
          <Badge className="bg-yellow-100 text-yellow-900 border-yellow-300 font-bold text-xs gap-1">
            <Building className="w-3.5 h-3.5 text-yellow-700" /> Mestre de obra
          </Badge>
        )
      // 8. Operador de equipamento (Cliente)
      case 'operador':
        return (
          <Badge className="bg-amber-100 text-amber-900 border-amber-300 font-bold text-xs gap-1">
            <Wrench className="w-3.5 h-3.5 text-amber-700" /> Operador de equipamento
          </Badge>
        )
      // 9. Sinaleiro (Cliente)
      case 'sinaleiro':
        return (
          <Badge className="bg-orange-100 text-orange-900 border-orange-300 font-bold text-xs gap-1">
            <Shield className="w-3.5 h-3.5 text-orange-700" /> Sinaleiro
          </Badge>
        )
      default:
        return <Badge variant="outline">{papel}</Badge>
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#002B49]/10 text-[#002B49] flex items-center justify-center font-black text-base shrink-0">
              {iniciais}
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-[#002B49] flex items-center gap-2">
                <span>{usuario.nome}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Ficha de usuário para apoio à rastreabilidade de acessos e permissões.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          {/* Card: E-mail e Status de Confirmação */}
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                E-mail & Confirmação
              </span>
              {usuario.isConfirmed ? (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-bold text-[11px] gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  E-mail Confirmado
                </Badge>
              ) : (
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-bold text-[11px] gap-1">
                  <Clock className="w-3 h-3 text-amber-600" />
                  Pendente de Ativação
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200">
              <span className="font-mono text-slate-800 truncate select-all">{usuario.email}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopiarEmail}
                className="h-7 px-2 text-slate-600 hover:text-slate-900"
                title="Copiar e-mail"
              >
                <Copy className="w-3.5 h-3.5" />
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-500 pt-1">
              {usuario.createdAt && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    Cadastrado em {new Date(usuario.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              )}
              {usuario.lastSignInAt ? (
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    Último acesso: {new Date(usuario.lastSignInAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-amber-700">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>Nunca acessou</span>
                </div>
              )}
            </div>

            {/* Ações de ativação / confirmação manual (apenas admin ou gestor) */}
            {podeGerenciar && (
              <div className="pt-2 border-t border-slate-200/80 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-600">
                    {usuario.isConfirmed
                      ? 'Deseja reenviar o link de ativação mesmo já confirmado?'
                      : 'O admin pode confirmar direto pelo botão, ou aguardar o e-mail automático.'}
                  </span>
                  <div className="flex items-center gap-1.5 self-end sm:self-auto flex-wrap justify-end">
                    {!usuario.isConfirmed && onConfirmarEmailAgora && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={confirmando || reenviando}
                        onClick={handleDispararConfirmacaoManual}
                        className="h-7 px-2.5 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 shadow-sm"
                        title="Confirmar imediatamente o e-mail deste usuário sem depender do e-mail chegar"
                      >
                        <CheckCircle2 className={`w-3 h-3 ${confirmando ? 'animate-spin' : ''}`} />
                        <span>{confirmando ? 'Confirmando...' : 'Confirmar e-mail agora'}</span>
                      </Button>
                    )}
                    {onAbrirConvite && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          onOpenChange(false)
                          onAbrirConvite(usuario)
                        }}
                        className="h-7 px-2.5 text-[11px] font-bold bg-[#EA6A1E] hover:bg-[#DD5D12] text-white gap-1.5 shadow-sm"
                        title="Abrir convite personalizado completo (WhatsApp, PDF, cópia)"
                      >
                        <Send className="w-3 h-3 text-white" />
                        <span>Gerar Convite</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={reenviando || confirmando}
                      onClick={handleDispararReenvio}
                      className="h-7 px-2.5 text-[11px] font-bold border-amber-300 text-amber-800 hover:bg-amber-50 gap-1.5"
                      title="Reenviar e-mail de ativação automático"
                    >
                      <Send className={`w-3 h-3 ${reenviando ? 'animate-pulse' : ''}`} />
                      <span>{reenviando ? 'Enviando...' : 'Reenviar'}</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Card: Perfil no Sistema */}
          <div className="p-3.5 bg-white rounded-2xl border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Perfil no Sistema
              </span>
              {isAdmin && !isCurrent ? (
                <span className="text-[10px] text-purple-700 font-semibold">
                  (Editável por Administrador)
                </span>
              ) : null}
            </div>

            {isAdmin && !isCurrent ? (
              <Select
                value={usuario.papel || 'sem_perfil'}
                disabled={salvandoPapel}
                onValueChange={(val: string) => {
                  if (val !== 'sem_perfil') {
                    handleMudarPapel(val as PapelUsuario)
                  }
                }}
              >
                <SelectTrigger
                  className={`h-9 text-xs ${!usuario.papel ? 'border-rose-300 bg-rose-50/50' : ''}`}
                >
                  <SelectValue>{getPapelBadge(usuario.papel, usuario.construtoraNome)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {!usuario.papel && (
                    <SelectItem value="sem_perfil" disabled className="text-rose-700 font-bold">
                      Selecione um perfil para ativar...
                    </SelectItem>
                  )}
                  {/* 3 Perfis AltGruas */}
                  <SelectItem value="admin">1. Administrador</SelectItem>
                  <SelectItem value="tecnico_manutencao">
                    2. Técnico especialista de manutenção
                  </SelectItem>
                  <SelectItem value="tecnico_diagnostico">
                    3. Técnico de diagnóstico e avaliação de risco
                  </SelectItem>
                  {/* 6 Perfis Cliente */}
                  <SelectItem value="representante_legal">4. Representante legal</SelectItem>
                  <SelectItem value="engenheiro">5. Engenheiro</SelectItem>
                  <SelectItem value="tecnico_seguranca">
                    6. Técnico de segurança do trabalho
                  </SelectItem>
                  <SelectItem value="mestre_obra">7. Mestre de obra</SelectItem>
                  <SelectItem value="operador">8. Operador de equipamento</SelectItem>
                  <SelectItem value="sinaleiro">9. Sinaleiro</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <div className="pt-0.5">{getPapelBadge(usuario.papel, usuario.construtoraNome)}</div>
            )}
          </div>

          {/* Card: Construtora Vinculada (relevante para perfis do lado cliente ou com vínculo de construtora) */}
          {(usuario.papel === 'construtora' ||
            usuario.papel === 'representante_legal' ||
            usuario.papel === 'engenheiro' ||
            usuario.papel === 'tecnico_seguranca' ||
            usuario.papel === 'mestre_obra' ||
            usuario.papel === 'operador' ||
            usuario.papel === 'sinaleiro' ||
            usuario.papel === 'gestor' ||
            usuario.papel === 'sst' ||
            usuario.construtoraId) && (
            <div className="p-3.5 bg-amber-50/70 rounded-2xl border border-amber-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-[#EA6A1E]" />
                  Construtora Vinculada
                </span>
                {construtoraVinculadaObj && onNavegarParaConstrutora && (
                  <button
                    type="button"
                    onClick={handleIrParaConstrutora}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#002B49] hover:text-[#EA6A1E] hover:underline focus:outline-none focus:ring-2 focus:ring-[#002B49] rounded"
                    title={`Abrir detalhes da construtora ${construtoraVinculadaObj.nome}`}
                  >
                    <span>Ver detalhes da construtora</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>

              {isAdmin ? (
                <div className="space-y-1.5">
                  <Select
                    value={usuario.construtoraId || 'none'}
                    disabled={salvandoConstrutora}
                    onValueChange={handleMudarConstrutora}
                  >
                    <SelectTrigger className="h-9 text-xs bg-white">
                      <SelectValue placeholder="Selecione a construtora vinculada">
                        {construtoraVinculadaObj ? (
                          <span className="font-semibold text-slate-800 truncate">
                            {construtoraVinculadaObj.nome}
                          </span>
                        ) : (
                          <span className="text-amber-700 italic">
                            Nenhuma construtora vinculada
                          </span>
                        )}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none" className="text-slate-400 italic">
                        Nenhuma (desvincular)
                      </SelectItem>
                      {construtoras.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome} {c.cnpj ? `(${c.cnpj})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : construtoraVinculadaObj ? (
                <div className="bg-white p-3 rounded-xl border border-amber-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block leading-tight">
                      {construtoraVinculadaObj.nome}
                    </span>
                    {construtoraVinculadaObj.cnpj && (
                      <span className="text-[11px] font-mono text-slate-500">
                        CNPJ: {construtoraVinculadaObj.cnpj}
                      </span>
                    )}
                  </div>
                  {onNavegarParaConstrutora && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleIrParaConstrutora}
                      className="h-7 text-xs border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10 font-bold gap-1"
                    >
                      <span>Abrir</span>
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-amber-100/60 text-amber-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Nenhuma construtora parceira vinculada a esta conta.</span>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-3 flex items-center justify-between">
          {isAdmin && !isCurrent && onExcluirUsuario ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                onOpenChange(false)
                onExcluirUsuario(usuario)
              }}
              className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs"
              title="Excluir este usuário (exclusivo para Administrador)"
            >
              Excluir Usuário
            </Button>
          ) : (
            <div />
          )}

          <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
