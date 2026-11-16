import React, { useMemo, useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  MapPin,
  HardHat,
  Phone,
  Wrench,
  Calendar,
  ArrowLeft,
  ChevronRight,
  History,
  AlertTriangle,
  Clock,
  Layers,
  Pencil,
  Trash2,
  ShieldAlert,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { ModuloObraPainel } from '@/components/ModuloObraPainel'

export default function ObraDetalhe() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    getObraById,
    equipamentos,
    eventos,
    alertasAtivos,
    atualizarObra,
    removerObra,
    construtoras,
  } = useApp()
  const { canManageFleet, isAdmin } = useAuth()

  const obra = id ? getObraById(id) : undefined

  // Modal de edição da obra
  const [modalEditarOpen, setModalEditarOpen] = useState(false)
  const [editNome, setEditNome] = useState('')
  const [editCliente, setEditCliente] = useState('')
  const [editConstrutoraId, setEditConstrutoraId] = useState('')
  const [editEndereco, setEditEndereco] = useState('')
  const [editContato, setEditContato] = useState('')
  const [editResponsavelTecnico, setEditResponsavelTecnico] = useState('')
  const [editDataInicio, setEditDataInicio] = useState('')

  // Modal de confirmação de exclusão da obra (exclusivo admin)
  const [modalExcluirOpen, setModalExcluirOpen] = useState(false)
  const [excluindo, setExcluindo] = useState(false)

  const abrirModalEditar = () => {
    if (!obra) return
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
    if (!obra || !editNome.trim() || !editCliente.trim()) {
      toast.error('Preencha o nome da obra e a construtora/cliente')
      return
    }

    const construtoraVinculada = construtoras.find((c) => c.id === editConstrutoraId)
    const clienteFinal = construtoraVinculada ? construtoraVinculada.nome : editCliente.trim()

    atualizarObra(obra.id, {
      nome: editNome.trim(),
      cliente: clienteFinal,
      construtoraId: editConstrutoraId || undefined,
      endereco: editEndereco.trim() || 'São Paulo - SP',
      contato: editContato.trim() || '(11) 98000-0000',
      responsavelTecnico: editResponsavelTecnico.trim() || 'AltGruas Gestão',
      dataInicio: editDataInicio || obra.dataInicio,
    })

    toast.success('Obra atualizada com sucesso!')
    setModalEditarOpen(false)
  }

  const handleConfirmarExclusao = async () => {
    if (!obra) return
    setExcluindo(true)
    try {
      const nomeObra = obra.nome
      const ok = await removerObra(obra.id)
      if (ok) {
        toast.success(`Obra "${nomeObra}" excluída com sucesso!`)
        setModalExcluirOpen(false)
        navigate('/obras')
      } else {
        toast.error('Erro ao excluir a obra. Verifique suas permissões de administrador.')
      }
    } catch (err) {
      console.error('Erro ao excluir obra:', err)
      toast.error('Ocorreu um erro ao tentar excluir a obra.')
    } finally {
      setExcluindo(false)
    }
  }

  // Equipamentos alocados nesta obra
  const equipamentosDaObra = useMemo(() => {
    if (!id) return []
    return equipamentos.filter((e) => e.obraId === id)
  }, [id, equipamentos])

  // Equipamentos IDs
  const eqIdsSet = useMemo(() => new Set(equipamentosDaObra.map((e) => e.id)), [equipamentosDaObra])

  // Linha do tempo de eventos agregados da obra
  const eventosAgregados = useMemo(() => {
    return eventos
      .filter((evt) => eqIdsSet.has(evt.equipamentoId))
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
  }, [eventos, eqIdsSet])

  // Alertas desta obra
  const alertasObra = useMemo(() => {
    return alertasAtivos.filter((a) => eqIdsSet.has(a.equipamentoId))
  }, [alertasAtivos, eqIdsSet])

  if (!obra) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Obra não encontrada</h2>
        <Button asChild className="bg-[#0F4C5C] text-white">
          <Link to="/obras">Voltar para a Lista de Obras</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* NAVEGAÇÃO HIERÁRQUICA (BREADCRUMBS) & VOLTAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-slate-500 font-medium flex-wrap"
        >
          <Link
            to="/obras"
            className="hover:text-[#0F4C5C] transition-colors flex items-center gap-1"
          >
            <Building2 className="w-3.5 h-3.5 text-[#0F4C5C]" />
            <span>Construtoras & Obras</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span
            className="font-semibold text-slate-700 max-w-[200px] truncate"
            title={obra.cliente}
          >
            {obra.cliente}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-bold text-[#0F4C5C] max-w-[240px] truncate" title={obra.nome}>
            {obra.nome}
          </span>
        </nav>

        <Link
          to="/obras"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F4C5C] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para Obras
        </Link>
      </div>

      {/* CABEÇALHO DA OBRA */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#FF8C42] uppercase tracking-wider">
                Cliente: {obra.cliente}
              </span>
              {canManageFleet && (
                <Button
                  onClick={abrirModalEditar}
                  variant="outline"
                  size="sm"
                  className="h-7 px-2.5 text-xs text-[#0F4C5C] border-slate-300 hover:bg-slate-50 font-semibold"
                >
                  <Pencil className="w-3.5 h-3.5 mr-1" /> Editar Obra
                </Button>
              )}
              {isAdmin && (
                <Button
                  onClick={() => setModalExcluirOpen(true)}
                  variant="outline"
                  size="sm"
                  className="h-7 px-2.5 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1 text-red-500" /> Excluir Obra
                </Button>
              )}
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#0F4C5C] mt-1">{obra.nome}</h2>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#FF8C42] shrink-0" />
              {obra.endereco}
            </p>
          </div>

          <div className="text-xs space-y-1 md:text-right">
            <p className="text-slate-600">
              Responsável Técnico:{' '}
              <strong className="text-slate-900">{obra.responsavelTecnico}</strong>
            </p>
            <p className="text-slate-600">
              Contato do Canteiro: <strong className="text-slate-900">{obra.contato}</strong>
            </p>
            {obra.dataInicio && (
              <p className="text-slate-500 text-[11px]">
                Data de Início da Mobilização:{' '}
                {new Date(obra.dataInicio).toLocaleDateString('pt-BR')}
              </p>
            )}
          </div>
        </div>

        {/* INDICADORES DA OBRA */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Equipamentos no Canteiro
            </span>
            <div className="text-2xl font-black text-[#0F4C5C] mt-1">
              {equipamentosDaObra.length} unidades
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Eventos Realizados
            </span>
            <div className="text-2xl font-black text-slate-800 mt-1">
              {eventosAgregados.length} intervenções
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Alertas Ativos
            </span>
            <div
              className={`text-2xl font-black mt-1 ${
                alertasObra.length > 0 ? 'text-[#E76F51]' : 'text-emerald-700'
              }`}
            >
              {alertasObra.length} pendências
            </div>
          </div>
        </div>
      </div>

      {/* MÓDULO OBRA — ACOMPANHAMENTO DE PRAZO */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#FF8C42]" />
          Prazo da Obra
        </h3>
        <ModuloObraPainel obraId={obra.id} escopo="interno" podeConfigurar={true} />
      </div>

      {/* SEÇÃO 1: EQUIPAMENTOS ALOCADOS NA OBRA */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
          <Wrench className="w-5 h-5 text-[#FF8C42]" />
          Equipamentos Alocados neste Canteiro
        </h3>

        {equipamentosDaObra.length === 0 ? (
          <div className="bg-white p-8 text-center rounded-2xl border border-slate-200 text-slate-400 text-xs">
            Nenhum equipamento alocado nesta obra atualmente.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {equipamentosDaObra.map((eq) => (
              <Card
                key={eq.id}
                onClick={() => navigate(`/equipamentos/${eq.id}`)}
                className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden cursor-pointer group"
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2 py-0.5 rounded">
                        {eq.numeroSerie}
                      </span>
                      <h4 className="font-bold text-slate-900 group-hover:text-[#0F4C5C] text-base mt-1.5 transition-colors">
                        {eq.fabricante} {eq.modelo}
                      </h4>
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

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Capacidade:</span>
                      <span className="font-semibold text-slate-800">{eq.capacidadeCarga}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Horímetro:</span>
                      <span className="font-semibold text-slate-800">{eq.horasUso} horas</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#FF8C42]">
                    <span>Ver ficha completa</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* SEÇÃO 2: HISTÓRICO DA OBRA */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
          <History className="w-5 h-5 text-[#FF8C42]" />
          Histórico de Serviços no Canteiro
        </h3>

        {eventosAgregados.length === 0 ? (
          <div className="bg-white p-8 text-center rounded-2xl border border-slate-200 text-slate-400 text-xs">
            Nenhum evento registrado nos equipamentos desta obra.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm divide-y divide-slate-100">
            {eventosAgregados.slice(0, 20).map((evt) => (
              <div
                key={evt.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center gap-2 justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-xs">{evt.titulo}</span>
                    <Badge variant="outline" className="text-[10px] font-semibold text-slate-600">
                      {evt.tipo.replace(/_/g, ' ')}
                    </Badge>
                    <span className="text-slate-400 text-[11px]">
                      {new Date(evt.data).toLocaleDateString('pt-BR')}
                    </span>
                  </div>
                  <p className="text-slate-600 text-[11px] line-clamp-2">{evt.descricao}</p>
                </div>
                <span className="text-[11px] text-slate-500 shrink-0">{evt.tecnico}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL EDITAR OBRA */}
      <Dialog open={modalEditarOpen} onOpenChange={setModalEditarOpen}>
        <DialogContent className="sm:max-w-lg bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-slate-900 uppercase tracking-tight">
              Editar Obra
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Atualize os dados do canteiro. O prazo da obra é configurado no painel de
              acompanhamento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <Label className="text-xs font-bold text-slate-700">Nome da Obra</Label>
              <Input
                value={editNome}
                onChange={(e) => setEditNome(e.target.value)}
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Construtora</Label>
              <Input
                value={editCliente}
                onChange={(e) => setEditCliente(e.target.value)}
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Endereço</Label>
              <Input
                value={editEndereco}
                onChange={(e) => setEditEndereco(e.target.value)}
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold text-slate-700">Contato</Label>
                <Input
                  value={editContato}
                  onChange={(e) => setEditContato(e.target.value)}
                  className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <Label className="text-xs font-bold text-slate-700">Responsável Técnico</Label>
                <Input
                  value={editResponsavelTecnico}
                  onChange={(e) => setEditResponsavelTecnico(e.target.value)}
                  className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Início da Mobilização</Label>
              <Input
                type="date"
                value={editDataInicio}
                onChange={(e) => setEditDataInicio(e.target.value)}
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalEditarOpen(false)}
              className="text-xs h-9 rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSalvarEdicao}
              size="sm"
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs h-9 rounded-xl"
            >
              Salvar Alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL EXCLUIR OBRA */}
      <Dialog open={modalExcluirOpen} onOpenChange={setModalExcluirOpen}>
        <DialogContent className="sm:max-w-md bg-white rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-red-700 uppercase tracking-tight flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" /> Excluir Obra
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Esta ação remove a obra <strong>{obra.nome}</strong> definitivamente. Equipamentos e
              histórico são preservados, mas deixam de estar vinculados a este canteiro.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setModalExcluirOpen(false)}
              className="text-xs h-9 rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleConfirmarExclusao}
              disabled={excluindo}
              size="sm"
              className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs h-9 rounded-xl"
            >
              {excluindo ? 'Excluindo…' : 'Excluir definitivamente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
