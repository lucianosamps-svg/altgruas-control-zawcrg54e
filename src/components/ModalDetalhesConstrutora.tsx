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
}: ModalDetalhesConstrutoraProps) {
  // Estado local para abrir a ficha da obra diretamente de dentro dos detalhes da construtora
  const [obraParaFicha, setObraParaFicha] = useState<Obra | null>(null)

  if (!construtora) return null

  const obrasDesta = obras.filter((o) => o.construtoraId === construtora.id)
  const obrasIdsDesta = new Set(obrasDesta.map((o) => o.id))
  const equipamentosDesta = equipamentos.filter((eq) => obrasIdsDesta.has(eq.obraId))
  const usuariosDesta = usuarios.filter((u) => u.construtoraId === construtora.id)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center font-bold shrink-0">
                  <Building className="w-6 h-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-extrabold text-[#0F4C5C] tracking-tight">
                    {construtora.nome}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500 mt-0.5">
                    Ficha cadastral da construtora para apoio à rastreabilidade de obras e
                    equipamentos.
                  </DialogDescription>
                </div>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            {/* Métricas rápidas */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Obras
                </span>
                <span className="text-lg font-black text-[#0F4C5C]">{obrasDesta.length}</span>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-amber-700 block tracking-wider">
                  Equipamentos
                </span>
                <span className="text-lg font-black text-[#FF8C42]">
                  {equipamentosDesta.length}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-teal-50 border border-teal-200/80 text-center">
                <span className="text-[10px] uppercase font-bold text-teal-700 block tracking-wider">
                  Usuários Portal
                </span>
                <span className="text-lg font-black text-[#0F4C5C]">{usuariosDesta.length}</span>
              </div>
            </div>

            {/* Dados cadastrais */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 space-y-2">
              <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 pb-1 border-b border-slate-100">
                <Info className="w-3.5 h-3.5 text-[#FF8C42]" />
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
                  <Users className="w-3.5 h-3.5 text-[#FF8C42]" />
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
                      className="w-full text-left py-2 px-2.5 rounded-xl hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                      title="Clique para abrir detalhes do usuário"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] font-bold text-[11px] flex items-center justify-center shrink-0">
                          {u.nome ? u.nome.substring(0, 2).toUpperCase() : 'U'}
                        </div>
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 group-hover:text-[#0F4C5C] block truncate">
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
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0F4C5C]" />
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
                  <FolderOpen className="w-3.5 h-3.5 text-[#FF8C42]" />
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
                    className="h-6 px-2 text-[11px] font-bold border-[#0F4C5C]/30 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 gap-1"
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
                        className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/60 hover:border-[#0F4C5C]/40 transition-all flex items-center justify-between text-xs group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                        title="Clique para ver a ficha completa desta obra"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 group-hover:text-[#0F4C5C] block truncate">
                              {o.nome}
                            </span>
                            <span className="text-[10px] text-[#FF8C42] font-semibold opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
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
                            <Layers className="w-3 h-3 mr-1 text-[#FF8C42]" />
                            {eqCount} eq.
                          </Badge>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F4C5C] group-hover:translate-x-0.5 transition-all" />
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
                  className="font-bold text-xs border-[#0F4C5C]/30 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 gap-1"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#FF8C42]" />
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
                  className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs"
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
