import React, { useState } from 'react'
import {
  Building,
  Pencil,
  Trash2,
  FolderOpen,
  UserPlus,
  Users,
  Layers,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Info,
  ChevronRight,
  FileSpreadsheet,
} from 'lucide-react'
import { Construtora, Obra, Equipamento, PerfilUsuario } from '@/types/prontuario'
import { ModalFichaObra } from '@/components/ModalFichaObra'
import { BadgePerfilConstrutora } from '@/components/BadgePerfilConstrutora'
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
import { ShieldCheck, Clock, Check, Sparkles } from 'lucide-react'
import { avaliarStatusConstrutora } from '@/services/politicaUsoService'
import { salvarConstrutora } from '@/services/prontuarioService'
import { toast } from 'sonner'

export interface ModalDetalhesConstrutoraProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  construtora: Construtora | null
  obras: Obra[]
  equipamentos: Equipamento[]
  usuarios: PerfilUsuario[]
  canManageFleet: boolean
  isAdmin: boolean
  onEditar?: (c: Construtora) => void
  onGerenciarObras?: (c: Construtora) => void
  onNovoUsuario?: (c: Construtora) => void
  onExcluir?: (c: Construtora) => void
  onSelecionarUsuario?: (u: PerfilUsuario) => void
  onSelecionarObra?: (obra: Obra) => void
  onAtualizarConstrutora?: () => void
}

export function ModalDetalhesConstrutora({
  open,
  onOpenChange,
  construtora,
  obras,
  equipamentos,
  usuarios,
  canManageFleet,
  isAdmin,
  onEditar,
  onGerenciarObras,
  onNovoUsuario,
  onExcluir,
  onSelecionarUsuario,
  onSelecionarObra,
  onAtualizarConstrutora,
}: ModalDetalhesConstrutoraProps) {
  // Estado local para abrir a ficha da obra diretamente de dentro dos detalhes da construtora
  const [obraParaFicha, setObraParaFicha] = useState<Obra | null>(null)

  // Gestão comercial do perfil (restrito a admin/gestor)
  const [editandoPerfil, setEditandoPerfil] = useState(false)
  const [clienteBaseLocal, setClienteBaseLocal] = useState<boolean>(true)
  const [clienteNeroLocal, setClienteNeroLocal] = useState<boolean>(false)
  const [statusComercialLocal, setStatusComercialLocal] = useState<
    'ativo' | 'somente_leitura' | 'suspenso'
  >('ativo')
  const [decisaoEncerramentoLocal, setDecisaoEncerramentoLocal] = useState<
    'demonstracao' | 'suspender'
  >('demonstracao')
  const [salvandoPerfil, setSalvandoPerfil] = useState(false)

  React.useEffect(() => {
    if (construtora) {
      setClienteBaseLocal(construtora.clienteBase ?? true)
      setClienteNeroLocal(construtora.clienteNero ?? false)
      setStatusComercialLocal(construtora.statusComercial ?? 'ativo')
      setDecisaoEncerramentoLocal(construtora.decisaoEncerramento ?? 'demonstracao')
      setEditandoPerfil(false)
    }
  }, [construtora])

  if (!construtora) return null

  const obrasDesta = obras.filter((o) => o.construtoraId === construtora.id)
  const obrasIdsDesta = new Set(obrasDesta.map((o) => o.id))
  const equipamentosDesta = equipamentos.filter((eq) => obrasIdsDesta.has(eq.obraId))
  const usuariosDesta = usuarios.filter((u) => u.construtoraId === construtora.id)

  const estadoDemo = avaliarStatusConstrutora(construtora, equipamentosDesta.length)

  const handleSalvarPerfil = async () => {
    setSalvandoPerfil(true)
    try {
      const res = await salvarConstrutora({
        id: construtora.id,
        nome: construtora.nome,
        cnpj: construtora.cnpj,
        contato: construtora.contato,
        email: construtora.email,
        telefone: construtora.telefone,
        endereco: construtora.endereco,
        clienteBase: clienteBaseLocal,
        clienteNero: clienteNeroLocal,
        statusComercial: statusComercialLocal,
        decisaoEncerramento: decisaoEncerramentoLocal,
      })
      if (res) {
        toast.success('Qualificação comercial atualizada!')
        setEditandoPerfil(false)
        if (onAtualizarConstrutora) {
          onAtualizarConstrutora()
        }
      } else {
        toast.error('Erro ao atualizar qualificações da construtora.')
      }
    } catch (err: any) {
      toast.error('Falha ao salvar: ' + (err.message || 'Erro'))
    } finally {
      setSalvandoPerfil(false)
    }
  }

  const handleAcaoRapida = async (
    acao:
      | 'converter_base'
      | 'converter_nero'
      | 'converter_ambos'
      | 'mover_demo'
      | 'suspender'
      | 'reativar',
  ) => {
    setSalvandoPerfil(true)
    try {
      let b = clienteBaseLocal
      let n = clienteNeroLocal
      let s: 'ativo' | 'somente_leitura' | 'suspenso' = 'ativo'

      if (acao === 'converter_base') {
        b = true
        s = 'ativo'
      } else if (acao === 'converter_nero') {
        n = true
        s = 'ativo'
      } else if (acao === 'converter_ambos') {
        b = true
        n = true
        s = 'ativo'
      } else if (acao === 'mover_demo') {
        b = false
        n = false
        s = 'ativo'
      } else if (acao === 'suspender') {
        s = 'suspenso'
      } else if (acao === 'reativar') {
        s = 'ativo'
      }

      const res = await salvarConstrutora({
        id: construtora.id,
        nome: construtora.nome,
        cnpj: construtora.cnpj,
        contato: construtora.contato,
        email: construtora.email,
        telefone: construtora.telefone,
        endereco: construtora.endereco,
        clienteBase: b,
        clienteNero: n,
        statusComercial: s,
        decisaoEncerramento: decisaoEncerramentoLocal,
        demoAtivadoEm: !b && !n ? new Date().toISOString() : construtora.demoAtivadoEm,
      })

      if (res) {
        toast.success('Qualificação atualizada com sucesso! Todos os dados preservados.')
        setClienteBaseLocal(b)
        setClienteNeroLocal(n)
        setStatusComercialLocal(s)
        if (onAtualizarConstrutora) {
          onAtualizarConstrutora()
        }
      }
    } catch (err: any) {
      toast.error('Erro ao processar: ' + err.message)
    } finally {
      setSalvandoPerfil(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#002B49]/10 text-[#002B49] flex items-center justify-center font-bold shrink-0">
                  <Building className="w-6 h-6 text-[#002B49]" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <DialogTitle className="text-xl font-extrabold text-[#002B49] tracking-tight">
                      {' '}
                      {construtora.nome}
                    </DialogTitle>
                    <BadgePerfilConstrutora
                      perfil={construtora.perfilAcesso}
                      clienteBase={construtora.clienteBase}
                      clienteNero={construtora.clienteNero}
                      statusComercial={construtora.statusComercial}
                    />
                  </div>
                  <DialogDescription className="text-xs text-slate-500 mt-0.5">
                    Ficha cadastral da construtora para apoio à rastreabilidade de obras e
                    equipamentos.
                  </DialogDescription>
                </div>
              </div>
            </div>
          </DialogHeader>

          {/* BOX DE QUALIFICAÇÃO COMERCIAL & POLÍTICA DE USO (EXCLUSIVO ADMIN/GESTOR) */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#002B49]" />
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Qualificação Comercial & Perfil de Acesso
                </span>
              </div>
              {canManageFleet && !editandoPerfil && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditandoPerfil(true)}
                  className="h-7 text-xs font-bold border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10"
                >
                  Editar Qualificação
                </Button>
              )}
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              A marcação dessas caixas define automaticamente o perfil de acesso da construtora no
              app. Responsável pela marcação: administração e gestão comercial da AltGruas.
            </p>

            {editandoPerfil && canManageFleet ? (
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-start gap-2.5 p-3 rounded-xl border bg-white cursor-pointer hover:bg-slate-50/80">
                    <input
                      type="checkbox"
                      checked={clienteBaseLocal}
                      onChange={(e) => setClienteBaseLocal(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[#002B49] focus:ring-[#002B49]"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-900 block">Cliente da Base</span>
                      <span className="text-[11px] text-slate-500 leading-tight">
                        Relacionamento comercial ativo com AltGruas ou Fator 4. Uso gratuito e
                        ilimitado.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl border bg-white cursor-pointer hover:bg-slate-50/80">
                    <input
                      type="checkbox"
                      checked={clienteNeroLocal}
                      onChange={(e) => setClienteNeroLocal(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[#002B49] focus:ring-[#002B49]"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-900 block">Cliente NeRo</span>
                      <span className="text-[11px] text-slate-500 leading-tight">
                        Contratou pacote do Projeto NeRo (Base, Implantação, etc). Uso gratuito e
                        ilimitado.
                      </span>
                    </div>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Status Comercial
                    </label>
                    <select
                      value={statusComercialLocal}
                      onChange={(e) => setStatusComercialLocal(e.target.value as any)}
                      className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2"
                    >
                      <option value="ativo">Ativo (Normal)</option>
                      <option value="somente_leitura">
                        Modo Somente Leitura (Consulta/Exportação)
                      </option>
                      <option value="suspenso">Acesso Suspenso</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Decisão ao Encerrar Contrato (Seção 9.1)
                    </label>
                    <select
                      value={decisaoEncerramentoLocal}
                      onChange={(e) => setDecisaoEncerramentoLocal(e.target.value as any)}
                      className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2"
                    >
                      <option value="demonstracao">Mudar para Demonstração (30 dias, 1 eq)</option>
                      <option value="suspender">Suspender Acesso Diretamente</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditandoPerfil(false)}
                    disabled={salvandoPerfil}
                    className="text-xs"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSalvarPerfil}
                    disabled={salvandoPerfil}
                    className="bg-[#002B49] hover:bg-[#072433] text-white text-xs font-bold"
                  >
                    {salvandoPerfil ? 'Salvando...' : 'Salvar Qualificações'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 pt-2 border-t border-slate-200 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <span className="font-semibold text-slate-500 block text-[11px]">
                      Cliente da Base:
                    </span>
                    <span className="font-bold">
                      {construtora.clienteBase ? ' Sim (Relacionamento Ativo)' : ' Não'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500 block text-[11px]">
                      Cliente NeRo:
                    </span>
                    <span className="font-bold">
                      {construtora.clienteNero ? ' Sim (Pacote Vigente)' : ' Não'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500 block text-[11px]">
                      Decisão ao encerrar:
                    </span>
                    <span className="capitalize">
                      {construtora.decisaoEncerramento === 'suspender'
                        ? 'Suspender Acesso'
                        : 'Mover para Demonstração'}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-500 block text-[11px]">
                      Status Comercial:
                    </span>
                    <span className="capitalize font-bold">
                      {construtora.statusComercial || 'ativo'}
                    </span>
                  </div>
                </div>

                {estadoDemo?.isDemo && (
                  <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                    <div className="flex items-center justify-between font-bold text-[11px]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-amber-700" />
                        Status da Demonstração:
                      </span>
                      <span>
                        {estadoDemo.isConsultaPermanente || estadoDemo.isSomenteLeitura
                          ? 'Consulta Permanente (Trial Concluído)'
                          : `${estadoDemo.diasAtivaRestantes} dias ativos restantes`}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-800">
                      {estadoDemo.isConsultaPermanente || estadoDemo.isSomenteLeitura
                        ? 'Novos registros pausados. Histórico disponível para consulta e exportação permanente. Converta para retomar registros.'
                        : `Limite: 1 equipamento cadastrado (${equipamentosDesta.length}/1 em uso). Dados do período preservados integralmente em caso de contratação.`}
                    </p>
                  </div>
                )}

                {canManageFleet && (
                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-500 mr-1">
                      Ações Rápidas:
                    </span>
                    {estadoDemo?.isDemo && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={salvandoPerfil}
                        onClick={() => handleAcaoRapida('converter_base')}
                        className="h-7 text-[11px] border-blue-300 text-blue-700 hover:bg-blue-50 font-bold"
                      >
                        Converter p/ Base
                      </Button>
                    )}
                    {estadoDemo?.isDemo && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={salvandoPerfil}
                        onClick={() => handleAcaoRapida('converter_nero')}
                        className="h-7 text-[11px] border-purple-300 text-purple-700 hover:bg-purple-50 font-bold"
                      >
                        Converter p/ NeRo
                      </Button>
                    )}
                    {estadoDemo?.isCliente && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={salvandoPerfil}
                        onClick={() => handleAcaoRapida('mover_demo')}
                        className="h-7 text-[11px] border-amber-300 text-amber-700 hover:bg-amber-50 font-bold"
                      >
                        Mover para Demonstração
                      </Button>
                    )}
                    {construtora.statusComercial !== 'suspenso' ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={salvandoPerfil}
                        onClick={() => handleAcaoRapida('suspender')}
                        className="h-7 text-[11px] border-rose-300 text-rose-700 hover:bg-rose-50 font-bold"
                      >
                        Suspender Acesso
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={salvandoPerfil}
                        onClick={() => handleAcaoRapida('reativar')}
                        className="h-7 text-[11px] border-emerald-300 text-emerald-700 hover:bg-emerald-50 font-bold"
                      >
                        Reativar Acesso
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-4 py-2 text-xs">
            {/* Métricas rápidas */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Obras
                </span>
                <span className="text-lg font-black text-[#002B49]">{obrasDesta.length}</span>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-amber-700 block tracking-wider">
                  Equipamentos
                </span>
                <span className="text-lg font-black text-[#EA6A1E]">
                  {equipamentosDesta.length}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-teal-50 border border-teal-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-teal-700 block tracking-wider">
                  Usuários Portal
                </span>
                <span className="text-lg font-black text-[#002B49]">{usuariosDesta.length}</span>
              </div>
            </div>

            {/* Dados cadastrais */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 space-y-2">
              <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 pb-1 border-b border-slate-100">
                <Info className="w-3.5 h-3.5 text-[#EA6A1E]" />
                Dados Cadastrais
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-600">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">CNPJ</span>
                  <span className="font-mono text-slate-800">
                    {construtora.cnpj || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Responsável / Contato
                  </span>
                  <span className="text-slate-800">{construtora.contato || 'Não informado'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    E-mail
                  </span>
                  <span className="font-mono text-slate-800">
                    {construtora.email || 'Não informado'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Telefone
                  </span>
                  <span className="text-slate-800">{construtora.telefone || 'Não informado'}</span>
                </div>
                {construtora.endereco && (
                  <div className="col-span-full">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Endereço
                    </span>
                    <span className="text-slate-800">{construtora.endereco}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Usuários do Portal */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#EA6A1E]" />
                  Usuários Vinculados ({usuariosDesta.length})
                </h5>
                {canManageFleet && onNovoUsuario && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onOpenChange(false)
                      onNovoUsuario(construtora)
                    }}
                    className="h-6 px-2 text-[11px] font-bold border-emerald-300 text-emerald-800 hover:bg-emerald-50 gap-1"
                  >
                    <UserPlus className="w-3 h-3 text-emerald-600" />
                    <span>Novo Usuário</span>
                  </Button>
                )}
              </div>

              {usuariosDesta.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-1">
                  Nenhum usuário vinculado a esta construtora até o momento.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {usuariosDesta.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        if (onSelecionarUsuario) {
                          onOpenChange(false)
                          onSelecionarUsuario(u)
                        }
                      }}
                      className="w-full text-left py-2 px-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#002B49]"
                      title="Clique para abrir detalhes do usuário"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-[#002B49]/10 text-[#002B49] font-bold text-[11px] flex items-center justify-center shrink-0">
                          {u.nome ? u.nome.substring(0, 2).toUpperCase() : 'U'}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 group-hover:text-[#002B49] block truncate">
                            {u.nome}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 block truncate">
                            {u.email}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {u.isConfirmed ? (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-semibold">
                            Confirmado
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-[10px] font-semibold">
                            Pendente
                          </Badge>
                        )}
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#002B49]" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Obras da construtora */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <FolderOpen className="w-3.5 h-3.5 text-[#EA6A1E]" />
                  Obras da Construtora ({obrasDesta.length})
                </h5>
                {canManageFleet && onGerenciarObras && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onOpenChange(false)
                      onGerenciarObras(construtora)
                    }}
                    className="h-6 px-2 text-[11px] font-bold border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10 gap-1"
                  >
                    <span>Gerenciar Vínculos</span>
                  </Button>
                )}
              </div>

              {obrasDesta.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-1">
                  Nenhuma obra vinculada a esta construtora.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {obrasDesta.map((o) => {
                    const eqCount = equipamentos.filter((eq) => eq.obraId === o.id).length
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          if (onSelecionarObra) {
                            onSelecionarObra(o)
                          } else {
                            setObraParaFicha(o)
                          }
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/60 hover:border-[#002B49]/40 transition-all flex items-center justify-between text-xs group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#002B49]"
                        title="Clique para ver a ficha completa desta obra"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 group-hover:text-[#002B49] block truncate">
                              {o.nome}
                            </span>
                            <span className="text-[10px] text-[#EA6A1E] font-semibold opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              (ver ficha)
                            </span>
                          </div>
                          {o.endereco && (
                            <span className="text-[10px] text-slate-500 block truncate">
                              {o.endereco}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="outline" className="text-[10px] font-medium bg-white">
                            <Layers className="w-3 h-3 mr-1 text-[#EA6A1E]" />
                            {eqCount} eq.
                          </Badge>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#002B49] group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="border-t pt-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {canManageFleet && onEditar && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false)
                    onEditar(construtora)
                  }}
                  className="font-bold text-xs border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10 gap-1"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#EA6A1E]" />
                  <span>Editar Dados</span>
                </Button>
              )}
              {canManageFleet && onGerenciarObras && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false)
                    onGerenciarObras(construtora)
                  }}
                  className="bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs"
                >
                  Gerenciar Obras ({obrasDesta.length})
                </Button>
              )}
            </div>

            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ficha da Obra integrada quando aberta diretamente por este modal */}
      <ModalFichaObra
        open={Boolean(obraParaFicha)}
        onOpenChange={(val) => {
          if (!val) setObraParaFicha(null)
        }}
        obra={obraParaFicha}
        onObraExcluida={() => setObraParaFicha(null)}
      />
    </>
  )
}
