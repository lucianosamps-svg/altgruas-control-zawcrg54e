import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2,
  MapPin,
  HardHat,
  Phone,
  Calendar,
  Layers,
  Wrench,
  History,
  AlertTriangle,
  ChevronRight,
  Pencil,
  Trash2,
  ExternalLink,
  ShieldAlert,
  Building,
  CheckCircle2,
  FileText,
  Clock,
  ArrowRightLeft,
  X,
} from 'lucide-react'
import { Obra, Equipamento, Evento, AlertaItem, Construtora } from '@/types/prontuario'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'

export interface ModalFichaObraProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  obra: Obra | null
  // Callback opcional caso o usuário queira desvincular ou mover
  onMover?: (obra: Obra) => void
  onDesvincular?: (obraId: string, nomeObra: string) => void
  // Callback chamado se a obra for alterada ou excluída
  onObraAtualizada?: (obra: Obra) => void
  onObraExcluida?: (obraId: string) => void
}

export function ModalFichaObra({
  open,
  onOpenChange,
  obra,
  onMover,
  onDesvincular,
  onObraAtualizada,
  onObraExcluida,
}: ModalFichaObraProps) {
  const navigate = useNavigate()
  const { equipamentos, eventos, alertasAtivos, atualizarObra, removerObra, construtoras } =
    useApp()
  const { canManageFleet, isAdmin } = useAuth()

  // Aba interna: 'visao_geral' | 'equipamentos' | 'historico' | 'alertas'
  const [abaInterna, setAbaInterna] = useState<
    'visao_geral' | 'equipamentos' | 'historico' | 'alertas'
  >('visao_geral')

  // Modais de edição e exclusão
  const [modalEditarOpen, setModalEditarOpen] = useState(false)
  const [editNome, setEditNome] = useState('')
  const [editCliente, setEditCliente] = useState('')
  const [editConstrutoraId, setEditConstrutoraId] = useState('')
  const [editEndereco, setEditEndereco] = useState('')
  const [editContato, setEditContato] = useState('')
  const [editResponsavelTecnico, setEditResponsavelTecnico] = useState('')
  const [editDataInicio, setEditDataInicio] = useState('')

  const [modalExcluirOpen, setModalExcluirOpen] = useState(false)
  const [excluindo, setExcluindo] = useState(false)

  // Equipamentos da obra
  const equipamentosDaObra = useMemo(() => {
    if (!obra) return []
    return equipamentos.filter((e) => e.obraId === obra.id)
  }, [obra, equipamentos])

  const eqIdsSet = useMemo(() => new Set(equipamentosDaObra.map((e) => e.id)), [equipamentosDaObra])

  // Eventos técnicos realizados nos equipamentos desta obra
  const eventosDaObra = useMemo(() => {
    return eventos
      .filter((evt) => eqIdsSet.has(evt.equipamentoId))
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
  }, [eventos, eqIdsSet])

  // Alertas ativos nos equipamentos da obra
  const alertasDaObra = useMemo(() => {
    return alertasAtivos.filter((a) => eqIdsSet.has(a.equipamentoId))
  }, [alertasAtivos, eqIdsSet])

  // Construtora vinculada à obra
  const construtoraVinculada = useMemo(() => {
    if (!obra?.construtoraId) return null
    return construtoras.find((c) => c.id === obra.construtoraId) || null
  }, [obra, construtoras])

  if (!obra) return null

  const abrirEdicao = () => {
    setEditNome(obra.nome)
    setEditCliente(obra.cliente)
    setEditConstrutoraId(obra.construtoraId || '')
    setEditEndereco(obra.endereco || '')
    setEditContato(obra.contato || '')
    setEditResponsavelTecnico(obra.responsavelTecnico || '')
    setEditDataInicio(obra.dataInicio || '')
    setModalEditarOpen(true)
  }

  const handleSalvarEdicao = () => {
    if (!editNome.trim() || !editCliente.trim()) {
      toast.error('Preencha o nome da obra e a construtora/cliente.')
      return
    }

    const constrObj = construtoras.find((c) => c.id === editConstrutoraId)
    const clienteFinal = constrObj ? constrObj.nome : editCliente.trim()

    const dadosAtualizados: Partial<Obra> = {
      nome: editNome.trim(),
      cliente: clienteFinal,
      construtoraId: editConstrutoraId || undefined,
      endereco: editEndereco.trim() || 'São Paulo - SP',
      contato: editContato.trim() || '(11) 98000-0000',
      responsavelTecnico: editResponsavelTecnico.trim() || 'AltGruas Gestão',
      dataInicio: editDataInicio || obra.dataInicio,
    }

    atualizarObra(obra.id, dadosAtualizados)
    toast.success('Ficha da obra atualizada com sucesso!')
    setModalEditarOpen(false)

    if (onObraAtualizada) {
      onObraAtualizada({ ...obra, ...dadosAtualizados })
    }
  }

  const handleConfirmarExclusao = async () => {
    if (!isAdmin) {
      toast.error('Apenas Administradores têm permissão para excluir obras.')
      return
    }
    setExcluindo(true)
    try {
      const nomeObra = obra.nome
      const ok = await removerObra(obra.id)
      if (ok) {
        toast.success(`Obra "${nomeObra}" excluída com sucesso!`)
        setModalExcluirOpen(false)
        onOpenChange(false)
        if (onObraExcluida) {
          onObraExcluida(obra.id)
        }
      } else {
        toast.error('Erro ao excluir obra. Verifique permissões.')
      }
    } finally {
      setExcluindo(false)
    }
  }

  const navegarParaEquipamento = (eqId: string) => {
    onOpenChange(false)
    navigate(`/equipamentos/${eqId}`)
  }

  const navegarParaObraCompleta = () => {
    onOpenChange(false)
    navigate(`/obras/${obra.id}`)
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden bg-[#F5F7FA]">
          {/* CABEÇALHO */}
          <DialogHeader className="p-6 bg-white border-b border-slate-200 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6 text-[#0F4C5C]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-[#FF8C42] uppercase tracking-wider">
                      Ficha da Obra
                    </span>
                    {construtoraVinculada ? (
                      <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                        <Building className="w-3 h-3 mr-1 text-emerald-600" />
                        {construtoraVinculada.nome}
                      </Badge>
                    ) : (
                      <Badge className="bg-slate-100 text-slate-700 border-slate-200 text-[10px] font-bold">
                        Sem Construtora Vinculada
                      </Badge>
                    )}
                  </div>
                  <DialogTitle className="text-xl font-extrabold text-[#0F4C5C] tracking-tight mt-0.5 truncate">
                    {obra.nome}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                    <span>{obra.endereco || 'Endereço não informado'}</span>
                  </DialogDescription>
                </div>
              </div>

              {/* Botões do cabeçalho */}
              <div className="flex items-center gap-2 self-start shrink-0">
                {canManageFleet && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={abrirEdicao}
                    className="h-8 px-2.5 text-xs font-bold border-[#0F4C5C]/30 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 gap-1"
                    title="Editar dados da obra"
                  >
                    <Pencil className="w-3.5 h-3.5 text-[#FF8C42]" />
                    <span className="hidden sm:inline">Editar Obra</span>
                  </Button>
                )}

                {isAdmin && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setModalExcluirOpen(true)}
                    className="h-8 px-2.5 text-xs font-bold border-rose-200 text-rose-700 hover:bg-rose-50 gap-1"
                    title="Excluir obra (exclusivo admin)"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span className="hidden sm:inline">Excluir</span>
                  </Button>
                )}
              </div>
            </div>

            {/* ABAS INTERNAS */}
            <div className="flex items-center gap-2 mt-4 pt-2 border-t border-slate-100 overflow-x-auto">
              <button
                type="button"
                onClick={() => setAbaInterna('visao_geral')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  abaInterna === 'visao_geral'
                    ? 'bg-[#0F4C5C] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Visão Geral & Cadastro</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaInterna('equipamentos')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  abaInterna === 'equipamentos'
                    ? 'bg-[#0F4C5C] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Equipamentos ({equipamentosDaObra.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaInterna('historico')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  abaInterna === 'historico'
                    ? 'bg-[#0F4C5C] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Histórico de Eventos ({eventosDaObra.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setAbaInterna('alertas')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  abaInterna === 'alertas'
                    ? 'bg-[#0F4C5C] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#FF8C42]" />
                <span>Pendências / Alertas ({alertasDaObra.length})</span>
              </button>
            </div>
          </DialogHeader>

          {/* CORPO DO MODAL */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
            {/* 1. ABA: VISÃO GERAL */}
            {abaInterna === 'visao_geral' && (
              <div className="space-y-4">
                {/* Métricas rápidas */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Equipamentos no Canteiro
                    </span>
                    <div className="text-2xl font-black text-[#0F4C5C] mt-1">
                      {equipamentosDaObra.length}
                    </div>
                    <span className="text-[11px] text-slate-500">gruas e elevadores alocados</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Intervenções Registradas
                    </span>
                    <div className="text-2xl font-black text-slate-800 mt-1">
                      {eventosDaObra.length}
                    </div>
                    <span className="text-[11px] text-slate-500">eventos técnicos realizados</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Alertas e Prazos
                    </span>
                    <div
                      className={`text-2xl font-black mt-1 ${
                        alertasDaObra.length > 0 ? 'text-[#E76F51]' : 'text-emerald-700'
                      }`}
                    >
                      {alertasDaObra.length}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {alertasDaObra.length > 0 ? 'requerem acompanhamento' : 'controles em dia'}
                    </span>
                  </div>
                </div>

                {/* Card de Dados Cadastrais */}
                <div className="p-4 bg-white rounded-2xl border border-slate-200/80 space-y-3 shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-[#FF8C42]" />
                      Dados Cadastrais da Obra
                    </h5>
                    {canManageFleet && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={abrirEdicao}
                        className="h-6 text-[11px] font-bold text-[#0F4C5C] hover:bg-[#0F4C5C]/10"
                      >
                        <Pencil className="w-3 h-3 mr-1" />
                        Editar
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Nome da Obra / Canteiro
                      </span>
                      <span className="font-bold text-slate-800 text-sm">{obra.nome}</span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Construtora / Cliente Vinculado
                      </span>
                      <span className="font-semibold text-slate-800">
                        {construtoraVinculada ? construtoraVinculada.nome : obra.cliente}
                      </span>
                      {construtoraVinculada?.cnpj && (
                        <span className="text-[11px] text-slate-400 block font-mono">
                          CNPJ: {construtoraVinculada.cnpj}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Responsável Técnico no Canteiro
                      </span>
                      <span className="font-medium text-slate-800 flex items-center gap-1">
                        <HardHat className="w-3.5 h-3.5 text-[#0F4C5C]" />
                        {obra.responsavelTecnico || 'Não informado'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Contato no Canteiro
                      </span>
                      <span className="font-medium text-slate-800 flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {obra.contato || 'Não informado'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Data de Início da Mobilização
                      </span>
                      <span className="font-medium text-slate-800 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {obra.dataInicio
                          ? new Date(obra.dataInicio).toLocaleDateString('pt-BR')
                          : 'Não informada'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Endereço Completo
                      </span>
                      <span className="font-medium text-slate-800 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                        <span>{obra.endereco || 'Não informado'}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Ações de Gestão de Vínculo na Construtora */}
                <div className="p-4 bg-white rounded-2xl border border-slate-200/80 space-y-2 shadow-sm">
                  <h5 className="font-bold text-slate-900 text-xs flex items-center gap-1.5 pb-1 border-b border-slate-100">
                    <ArrowRightLeft className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    Gestão de Vínculo da Obra
                  </h5>
                  <p className="text-xs text-slate-500">
                    Gerencie a alocação desta obra na construtora parceira para visibilidade no
                    Portal da Construtora.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {onMover && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onMover(obra)}
                        className="text-xs border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5 mr-1.5 text-[#0F4C5C]" />
                        Mover para Outra Construtora
                      </Button>
                    )}
                    {onDesvincular && obra.construtoraId && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onDesvincular(obra.id, obra.nome)}
                        className="text-xs border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold"
                      >
                        Desvincular da Construtora
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={navegarParaObraCompleta}
                      className="text-xs text-[#0F4C5C] hover:bg-[#0F4C5C]/10 font-bold gap-1 ml-auto"
                    >
                      <span>Abrir na Tela Global de Obras</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Nota de rastreabilidade NeRo */}
                <div className="p-3 bg-teal-50/70 border border-teal-200/80 rounded-xl text-[11px] text-teal-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                  <span>
                    Apoio à rastreabilidade e organização de controles operacionais conforme NR-18 e
                    NR-35. Liberação e operação dependem de profissional legalmente habilitado.
                  </span>
                </div>
              </div>
            )}

            {/* 2. ABA: EQUIPAMENTOS ALOCADOS */}
            {abaInterna === 'equipamentos' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#FF8C42]" />
                    Equipamentos Alocados neste Canteiro ({equipamentosDaObra.length})
                  </h4>
                  <span className="text-xs text-slate-500">
                    Clique no equipamento para abrir sua ficha técnica
                  </span>
                </div>

                {equipamentosDaObra.length === 0 ? (
                  <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
                    <p className="text-xs text-slate-500">
                      Nenhum equipamento alocado nesta obra atualmente.
                    </p>
                    <span className="text-[11px] text-slate-400 block">
                      Vá até a tela de Equipamentos para alocar gruas ou elevadores a este canteiro.
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {equipamentosDaObra.map((eq) => {
                      const alertasEq = alertasDaObra.filter((a) => a.equipamentoId === eq.id)
                      return (
                        <div
                          key={eq.id}
                          onClick={() => navegarParaEquipamento(eq.id)}
                          className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-[#0F4C5C]/50 hover:shadow-md transition-all cursor-pointer group space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="font-mono text-[11px] font-bold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2 py-0.5 rounded">
                                {eq.numeroSerie}
                              </span>
                              <h5 className="font-bold text-slate-900 group-hover:text-[#0F4C5C] text-sm mt-1 transition-colors">
                                {eq.fabricante} {eq.modelo}
                              </h5>
                              <span className="text-[11px] text-slate-500 capitalize block">
                                {eq.tipo.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <Badge
                              className={`text-[10px] ${
                                eq.status === 'em_obra'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {eq.status.replace('_', ' ')}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 bg-slate-50 p-2 rounded-xl border border-slate-100">
                            <div>
                              <span className="text-slate-400 block text-[10px]">Capacidade:</span>
                              <span className="font-semibold text-slate-800">
                                {eq.capacidadeCarga || '—'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px]">Horímetro:</span>
                              <span className="font-semibold text-slate-800">
                                {eq.horasUso} horas
                              </span>
                            </div>
                          </div>

                          {alertasEq.length > 0 && (
                            <div className="p-2 rounded-xl bg-amber-50 text-[11px] text-amber-900 flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                              <span className="truncate">{alertasEq[0].titulo}</span>
                            </div>
                          )}

                          <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-[#FF8C42]">
                            <span>Acessar Ficha Técnica</span>
                            <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 3. ABA: HISTÓRICO DE EVENTOS */}
            {abaInterna === 'historico' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-[#0F4C5C]" />
                    Histórico de Eventos e Serviços ({eventosDaObra.length})
                  </h4>
                  <span className="text-xs text-slate-500">
                    Intervenções em equipamentos deste canteiro
                  </span>
                </div>

                {eventosDaObra.length === 0 ? (
                  <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                    Nenhum evento registrado nos equipamentos desta obra até o momento.
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-4 divide-y divide-slate-100 space-y-3 shadow-sm">
                    {eventosDaObra.map((evt) => {
                      const eq = equipamentos.find((e) => e.id === evt.equipamentoId)
                      return (
                        <div
                          key={evt.id}
                          className="pt-3 first:pt-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-slate-900 text-sm">{evt.titulo}</span>
                              <Badge
                                variant="outline"
                                className="text-[10px] font-semibold text-slate-600"
                              >
                                {evt.tipo}
                              </Badge>
                              <span className="text-slate-400 text-[11px]">
                                {new Date(evt.data).toLocaleDateString('pt-BR')}
                              </span>
                            </div>
                            <p className="text-slate-600 line-clamp-2 text-xs">{evt.descricao}</p>
                            <div className="text-slate-500 text-[11px] flex items-center gap-2 flex-wrap">
                              <span>
                                Equipamento:{' '}
                                <strong className="text-slate-700">
                                  {eq?.fabricante} {eq?.modelo} ({eq?.numeroSerie})
                                </strong>
                              </span>
                              <span>·</span>
                              <span>
                                Técnico: <strong>{evt.tecnico}</strong>
                              </span>
                              {evt.horasUso > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    Horímetro: <strong>{evt.horasUso}h</strong>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="sm:text-right shrink-0">
                            {evt.custo > 0 && (
                              <span className="font-bold text-emerald-700 block text-xs">
                                R$ {evt.custo.toLocaleString('pt-BR')}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => navegarParaEquipamento(evt.equipamentoId)}
                              className="text-[#0F4C5C] hover:text-[#FF8C42] font-semibold underline text-[11px]"
                            >
                              Ver Equipamento
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 4. ABA: ALERTAS / PENDÊNCIAS */}
            {abaInterna === 'alertas' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#FF8C42]" />
                    Pendências e Alertas Ativos ({alertasDaObra.length})
                  </h4>
                  <span className="text-xs text-slate-500">
                    Controles de preventivas, laudos e inspeções
                  </span>
                </div>

                {alertasDaObra.length === 0 ? (
                  <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-2">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <h5 className="font-bold text-sm text-slate-800">
                      Nenhuma pendência crítica nesta obra
                    </h5>
                    <p className="text-xs text-slate-500">
                      Todos os equipamentos alocados estão com os prazos de inspeção e preventivas
                      em dia.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {alertasDaObra.map((alerta) => (
                      <div
                        key={alerta.id}
                        className={`p-3.5 rounded-2xl border bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-sm ${
                          alerta.gravidade === 'critico'
                            ? 'border-rose-200/80 bg-rose-50/30'
                            : 'border-amber-200/80 bg-amber-50/30'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge
                              className={`text-[10px] font-bold ${
                                alerta.gravidade === 'critico'
                                  ? 'bg-rose-100 text-rose-800 border-rose-200'
                                  : 'bg-amber-100 text-amber-800 border-amber-200'
                              }`}
                            >
                              {alerta.gravidade === 'critico' ? 'Crítico' : 'Atenção'}
                            </Badge>
                            <span className="font-bold text-slate-900">{alerta.titulo}</span>
                          </div>
                          <p className="text-slate-600 text-[11px]">{alerta.descricao}</p>
                          <div className="text-slate-500 text-[10px]">
                            Equipamento: <strong>{alerta.equipamentoNome}</strong> (Série:{' '}
                            {alerta.equipamentoSerie})
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => navegarParaEquipamento(alerta.equipamentoId)}
                          className="h-7 text-xs border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold shrink-0"
                        >
                          Resolver no Equipamento
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RODAPÉ */}
          <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
            <span className="text-[11px]">
              Ficha integrada da obra para apoio operacional e rastreabilidade na construtora.
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={navegarParaObraCompleta}
                className="text-xs font-semibold gap-1 text-[#0F4C5C]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Página Completa</span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-semibold"
              >
                Fechar Ficha
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL DE EDIÇÃO DA OBRA */}
      <Dialog open={modalEditarOpen} onOpenChange={setModalEditarOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#FF8C42]" />
              Editar Ficha da Obra
            </DialogTitle>
            <DialogDescription className="text-xs">
              Atualize as informações cadastrais e o vínculo da obra com a construtora.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <Label className="text-xs font-semibold text-slate-700">Nome da Obra *</Label>
              <Input
                value={editNome}
                onChange={(e) => setEditNome(e.target.value)}
                placeholder="Ex: Residencial Alto das Palmeiras"
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-slate-700">
                  Construtora Cadastrada
                </Label>
                <span className="text-[10px] text-slate-400">Vínculo para o Portal</span>
              </div>
              <select
                value={editConstrutoraId}
                onChange={(e) => {
                  const val = e.target.value
                  setEditConstrutoraId(val)
                  const match = construtoras.find((c) => c.id === val)
                  if (match) {
                    setEditCliente(match.nome)
                    if (match.contato && !editContato) setEditContato(match.contato)
                  }
                }}
                className="mt-1 w-full h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-xs shadow-sm focus:border-[#0F4C5C] focus:outline-none"
              >
                <option value="">Selecione ou mantenha manual...</option>
                {construtoras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} {c.cnpj ? `(${c.cnpj})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Nome do Cliente / Construtora *
              </Label>
              <Input
                value={editCliente}
                onChange={(e) => setEditCliente(e.target.value)}
                placeholder="Ex: Construtora Cyrela / Mendes & Cia"
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Endereço Completo</Label>
              <Input
                value={editEndereco}
                onChange={(e) => setEditEndereco(e.target.value)}
                placeholder="Ex: Av. Nações Unidas, 1200 - Pinheiros, São Paulo - SP"
                className="mt-1 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Contato no Canteiro</Label>
                <Input
                  value={editContato}
                  onChange={(e) => setEditContato(e.target.value)}
                  placeholder="Ex: (11) 98765-4321"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Data de Início</Label>
                <Input
                  type="date"
                  value={editDataInicio}
                  onChange={(e) => setEditDataInicio(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Responsável Técnico</Label>
              <Input
                value={editResponsavelTecnico}
                onChange={(e) => setEditResponsavelTecnico(e.target.value)}
                placeholder="Nome do engenheiro / CREA"
                className="mt-1 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="border-t pt-3 flex items-center justify-between">
            {isAdmin ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  setModalEditarOpen(false)
                  setModalExcluirOpen(true)
                }}
                className="bg-red-600 hover:bg-red-700 text-white font-bold"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                Excluir Obra
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalEditarOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSalvarEdicao}
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold"
              >
                Salvar Alterações
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO (EXCLUSIVO ADMIN) */}
      <Dialog
        open={modalExcluirOpen}
        onOpenChange={(aberto) => {
          if (!aberto && !excluindo) setModalExcluirOpen(false)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Excluir Obra Cadastrada?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 pt-1 leading-relaxed space-y-2">
              <span className="block font-semibold text-slate-800">
                Você está prestes a excluir permanentemente a obra{' '}
                <strong className="text-red-700">"{obra?.nome}"</strong>.
              </span>
              <span className="block text-slate-600">
                Esta ação é definitiva e não pode ser desfeita. Apenas usuários com papel de{' '}
                <strong>Administrador</strong> têm autorização para realizar esta operação.
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <AlertTriangle className="w-4 h-4 text-[#FF8C42] shrink-0" />
              <span>O que acontecerá com os registros vinculados:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-900 pl-1">
              <li>
                <strong>{equipamentosDaObra.length} equipamento(s)</strong> atualmente alocado(s)
                neste canteiro ficarão <strong>sem obra atribuída</strong> na frota (desvinculados
                com segurança).
              </li>
              <li>
                <strong>Nenhum dado do equipamento será perdido:</strong> todos os eventos técnicos,
                manutenções, checklists, laudos, documentos e fotos vinculados aos equipamentos
                permanecem integralmente preservados no histórico.
              </li>
            </ul>
          </div>

          <DialogFooter className="border-t pt-3 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={excluindo}
              onClick={() => setModalExcluirOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={excluindo}
              onClick={handleConfirmarExclusao}
              className="bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              {excluindo ? 'Excluindo...' : 'Confirmar Exclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
