import React, { useState, useEffect, useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Wrench,
  Clock,
  DollarSign,
  Calendar,
  FileText,
  Camera,
  History,
  Plus,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  MapPin,
  FileCheck,
  AlertTriangle,
  Download,
  Trash2,
  ExternalLink,
  ZoomIn,
  X,
  Upload,
  CheckSquare,
  Pencil,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { carregarModelosEquipamento } from '@/services/modeloEquipamentoService'
import type { ModeloEquipamento } from '@/types/modeloEquipamento'
import { BlocoMateriaisNecessarios } from '@/components/modelos/BlocoMateriaisNecessarios'
import { TipoDocumento, Documento } from '@/types/prontuario'
import { ModalRegistroEvento } from '@/components/ModalRegistroEvento'
import { AuvoImportModal } from '@/components/AuvoImportModal'
import {
  ModalEtiquetaRastreabilidade,
  downloadEtiquetaPNG,
} from '@/components/ModalEtiquetaRastreabilidade'
import { QrCode } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  BadgeProprietarioEquipamento,
  formatarTipoProprietario,
} from '@/components/BadgeProprietarioEquipamento'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

export default function EquipamentoDetalhe() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    profile,
    canRegistrarEventos,
    canRegistrarServicoEvento,
    canRegistrarChecklistPreOp,
    canManageFleet,
    isAdminReal,
    perfilSimuladoAtivo,
  } = useAuth()
  const podeRegistrarQualquerEvento =
    canRegistrarServicoEvento || canRegistrarChecklistPreOp || canRegistrarEventos
  // Apenas o Administrador REAL (e não durante simulação de outro perfil) pode excluir equipamentos
  const podeExcluirEquipamento = isAdminReal && !perfilSimuladoAtivo

  const {
    obras,
    getEquipamentoById,
    getObraById,
    getEventosByEquipamento,
    getDocumentosByEquipamento,
    getFotosByEquipamento,
    adicionarDocumento,
    removerDocumento,
    removerEquipamento,
    atualizarEquipamento,
  } = useApp()

  const equipamento = id ? getEquipamentoById(id) : undefined
  const obra = equipamento ? getObraById(equipamento.obraId) : undefined
  const eventos = id ? getEventosByEquipamento(id) : []
  const documentos = id ? getDocumentosByEquipamento(id) : []
  const fotos = id ? getFotosByEquipamento(id) : []

  // Modais e Estados Locais
  const [modalEventoOpen, setModalEventoOpen] = useState(false)
  const [modalAuvoOpen, setModalAuvoOpen] = useState(false)
  const [modalDocOpen, setModalDocOpen] = useState(false)
  const [modalEtiquetaOpen, setModalEtiquetaOpen] = useState(false)
  const [modalExcluirOpen, setModalExcluirOpen] = useState(false)
  const [modalEditarObraOpen, setModalEditarObraOpen] = useState(false)
  const [obraEdicaoId, setObraEdicaoId] = useState(equipamento?.obraId || '')
  const [salvandoObraEdicao, setSalvandoObraEdicao] = useState(false)

  // Modelo de Equipamento vinculado hidratado
  const [modeloVinculado, setModeloVinculado] = useState<ModeloEquipamento | null>(null)

  useEffect(() => {
    if (equipamento) {
      carregarModelosEquipamento().then((mods) => {
        const encontrado =
          (equipamento.modeloId && mods.find((m) => m.id === equipamento.modeloId)) ||
          mods.find(
            (m) =>
              m.modeloComercial.toLowerCase() === equipamento.modelo.toLowerCase() ||
              (m.fabricante.toLowerCase() === equipamento.fabricante.toLowerCase() &&
                equipamento.modelo.toLowerCase().includes(m.modeloComercial.toLowerCase())),
          ) ||
          null
        setModeloVinculado(encontrado)
      })
    }
  }, [equipamento])
  const [confirmacaoTexto, setConfirmacaoTexto] = useState('')
  const [excluindo, setExcluindo] = useState(false)
  const [itemExpandidoId, setItemExpandidoId] = useState<string | null>(null)

  // Lightbox de foto
  const [fotoLightbox, setFotoLightbox] = useState<any | null>(null)

  // Estado do formulário de novo documento
  const [docTipo, setDocTipo] = useState<TipoDocumento>('laudo')
  const [docNome, setDocNome] = useState('')
  const [docEmissao, setDocEmissao] = useState(new Date().toISOString().split('T')[0])
  const [docValidade, setDocValidade] = useState('')
  const [docRegistro, setDocRegistro] = useState('')
  const [arquivoUpload, setArquivoUpload] = useState<File | null>(null)

  // Lista segura de eventos, documentos e fotos (blindagem contra undefined/null)
  const listaEventos = useMemo(() => (Array.isArray(eventos) ? eventos : []), [eventos])
  const listaDocumentos = useMemo(() => (Array.isArray(documentos) ? documentos : []), [documentos])
  const listaFotos = useMemo(() => (Array.isArray(fotos) ? fotos : []), [fotos])

  // Custo acumulado do equipamento
  const custoTotal = useMemo(() => {
    return listaEventos.reduce((acc, evt) => acc + (Number(evt?.custo) || 0), 0)
  }, [listaEventos])

  // Dias desde a última manutenção
  const diasDesdeUltimaManutencao = useMemo(() => {
    const manutencoes = listaEventos.filter(
      (e) => e && (e.tipo === 'preventiva' || e.tipo === 'corretiva'),
    )
    if (!manutencoes || manutencoes.length === 0 || !manutencoes[0]?.data) return '—'
    const dataValida = new Date(manutencoes[0].data)
    if (Number.isNaN(dataValida.getTime())) return '—'
    const hoje = new Date()
    const diff = Math.floor((hoje.getTime() - dataValida.getTime()) / (1000 * 60 * 60 * 24))
    return `${diff} dias`
  }, [listaEventos])

  if (!equipamento) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Equipamento não encontrado</h2>
        <p className="text-sm text-slate-500">
          O equipamento solicitado não consta na base de dados da sessão.
        </p>
        <Button asChild className="bg-[#0F4C5C] text-white">
          <Link to="/equipamentos">Voltar para a Lista</Link>
        </Button>
      </div>
    )
  }

  // Helpers de visualização
  const getTipoFormatado = (tipo: string) => {
    switch (tipo) {
      case 'grua_torre_fixa':
        return 'Grua de Torre Fixa'
      case 'grua_ascensional':
        return 'Grua Ascensional Predial'
      case 'elevador_cremalheira':
        return 'Elevador de Cremalheira'
      default:
        return tipo
    }
  }

  const getStatusDocumento = (validade: string) => {
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    const val = new Date(validade)
    val.setHours(0, 0, 0, 0)
    const diffDias = Math.ceil((val.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDias < 0) {
      return (
        <Badge className="bg-[#E76F51] hover:bg-[#E76F51] text-white text-[11px] font-bold">
          Vencido ({Math.abs(diffDias)} dias)
        </Badge>
      )
    }
    if (diffDias <= 15) {
      return (
        <Badge className="bg-[#F4A261] hover:bg-[#F4A261] text-slate-950 text-[11px] font-bold">
          Vence em {diffDias} dias
        </Badge>
      )
    }
    return (
      <Badge className="bg-[#2A9D8F] hover:bg-[#2A9D8F] text-white text-[11px] font-semibold">
        Válido
      </Badge>
    )
  }

  const handleSalvarDocumento = () => {
    if (!docNome.trim() || !docValidade) {
      toast.error('Informe o nome do documento e a data de validade')
      return
    }

    const nomeFormatado = docNome.endsWith('.pdf') ? docNome : `${docNome}.pdf`

    adicionarDocumento({
      equipamentoId: equipamento.id,
      tipo: docTipo,
      nomeArquivo: nomeFormatado,
      dataEmissao: docEmissao,
      validade: docValidade,
      numeroRegistro: docRegistro.trim() || undefined,
      tamanho: arquivoUpload ? `${(arquivoUpload.size / (1024 * 1024)).toFixed(1)} MB` : '2.4 MB',
    })

    toast.success('Documento anexado e persistido no banco com sucesso!')
    setModalDocOpen(false)
    setDocNome('')
    setDocRegistro('')
    setDocValidade('')
    setArquivoUpload(null)
  }

  // Texto esperado para confirmação explícita (número de série ou nome do modelo)
  const textoEsperadoSerie = (equipamento.numeroSerie || '').trim().toLowerCase()
  const textoEsperadoModelo = `${equipamento.fabricante} ${equipamento.modelo}`.trim().toLowerCase()
  const confirmacaoDigitadaLimpa = confirmacaoTexto.trim().toLowerCase()
  const confirmacaoValida =
    confirmacaoDigitadaLimpa.length > 0 &&
    (confirmacaoDigitadaLimpa === textoEsperadoSerie ||
      confirmacaoDigitadaLimpa === textoEsperadoModelo ||
      confirmacaoDigitadaLimpa === (equipamento.modelo || '').trim().toLowerCase())

  const handleExcluirEquipamento = async () => {
    if (!confirmacaoValida) {
      toast.error('Digite o número de série ou modelo exatamente para confirmar')
      return
    }

    setExcluindo(true)
    try {
      const res = await removerEquipamento(equipamento.id)
      if (res.ok) {
        toast.success(
          `Equipamento ${equipamento.fabricante} ${equipamento.modelo} (Série: ${equipamento.numeroSerie}) excluído com sucesso!`,
        )
        setModalExcluirOpen(false)
        navigate('/equipamentos')
      } else {
        toast.error(res.error || 'Não foi possível excluir o equipamento')
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro inesperado ao excluir o equipamento')
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* BOTÃO VOLTAR E AÇÕES DO TOPO */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/equipamentos"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F4C5C] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para Frota
        </Link>
        <div className="flex items-center gap-2 flex-wrap">
          {/* BOTÃO GERAR QR CODE / ETIQUETA — Visível para TODOS os 9 perfis (Rastreabilidade) */}
          <Button
            onClick={() => setModalEtiquetaOpen(true)}
            variant="outline"
            className="border-[#002B49] text-[#002B49] hover:bg-[#002B49] hover:text-white font-bold text-xs h-9 shadow-sm flex items-center gap-1.5 transition-colors"
            title="Abrir etiqueta de rastreabilidade com QR Code real, download em PNG 460x560 e impressão"
          >
            <QrCode className="w-4 h-4 text-[#EA6A1E]" />
            <span>Gerar QR Code</span>
          </Button>

          <Button
            onClick={() =>
              downloadEtiquetaPNG(equipamento, obra?.nome || 'Pátio Central de Equipamentos')
            }
            className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-9 shadow-sm flex items-center gap-1.5"
            title="Baixar diretamente a etiqueta oficial PNG 460x560"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Baixar Etiqueta PNG</span>
            <span className="sm:hidden">Etiqueta PNG</span>
          </Button>

          {canManageFleet && (
            <Button
              onClick={() => navigate(`/equipamentos?editar=${equipamento.id}`)}
              variant="outline"
              className="border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-[#0F4C5C] font-bold text-xs h-9 shadow-sm flex items-center gap-1.5 transition-colors"
              title="Editar dados técnicos, série, fabricante, modelo, capacidade e horímetro deste equipamento"
            >
              <Pencil className="w-4 h-4 text-[#0F4C5C]" />
              <span>Editar Equipamento</span>
            </Button>
          )}

          {canManageFleet && (
            <Button
              onClick={() => setModalAuvoOpen(true)}
              variant="outline"
              className="border-[#0F4C5C] text-[#0F4C5C] hover:bg-[#0F4C5C] hover:text-white font-bold text-xs h-9 shadow-sm flex items-center gap-1.5 transition-colors"
              title="Importar Relatório de Ordem de Serviço do Auvo em PDF e integrar ao histórico e documentos"
            >
              <FileText className="w-4 h-4 text-[#FF8C42]" />
              <span>Importar Relatório (Auvo)</span>
            </Button>
          )}

          {podeRegistrarQualquerEvento && (
            <Button
              onClick={() => setModalEventoOpen(true)}
              className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold text-xs h-9 shadow-md"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Novo Evento Técnico
            </Button>
          )}

          {podeExcluirEquipamento && (
            <Button
              onClick={() => {
                setConfirmacaoTexto('')
                setModalExcluirOpen(true)
              }}
              variant="outline"
              className="border-rose-300 text-rose-700 hover:bg-rose-600 hover:text-white font-bold text-xs h-9 shadow-sm flex items-center gap-1.5 transition-colors"
              title="Excluir este equipamento permanentemente (ação de Administrador)"
            >
              <Trash2 className="w-4 h-4" />
              <span>Excluir Equipamento</span>
            </Button>
          )}
        </div>
      </div>

      {/* CABEÇALHO DA FICHA DO EQUIPAMENTO */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-extrabold px-2.5 py-1 bg-[#0F4C5C]/10 text-[#0F4C5C] rounded-lg">
                SÉRIE: {equipamento.numeroSerie}
              </span>
              <span className="text-xs px-2.5 py-1 rounded-lg font-bold bg-slate-100 text-slate-700">
                {getTipoFormatado(equipamento.tipo)}
              </span>
              <Badge
                variant="outline"
                className={`text-xs capitalize font-bold ${
                  equipamento.status === 'em_obra'
                    ? 'border-emerald-500 text-emerald-700 bg-emerald-50'
                    : equipamento.status === 'em_manutencao'
                      ? 'border-amber-500 text-amber-700 bg-amber-50'
                      : 'border-slate-300 text-slate-600'
                }`}
              >
                {equipamento.status.replace('_', ' ')}
              </Badge>
              {/* Badge destacado de identificação do dono/proprietário do equipamento */}
              <BadgeProprietarioEquipamento
                tipo={equipamento.proprietarioTipo}
                nome={equipamento.proprietarioNome}
                tamanho="md"
              />
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#0F4C5C] mt-2 tracking-tight">
              {equipamento.fabricante} {equipamento.modelo}
            </h2>
            <div className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FF8C42]" />
                {obra ? (
                  <Link
                    to={`/obras/${obra.id}`}
                    className="hover:underline font-semibold text-slate-700"
                  >
                    {obra.nome} ({obra.cliente}) — {obra.endereco}
                  </Link>
                ) : (
                  <span>Pátio Central de Equipamentos (Sem obra vinculada)</span>
                )}
              </span>

              {podeRegistrarQualquerEvento && (
                <button
                  type="button"
                  onClick={() => {
                    setObraEdicaoId(equipamento.obraId || '')
                    setModalEditarObraOpen(true)
                  }}
                  className="text-xs text-[#0F4C5C] hover:text-[#0C3E4B] font-bold underline ml-1"
                >
                  [Alterar Obra / Destino]
                </button>
              )}
            </div>
          </div>

          <div className="text-right text-xs space-y-1">
            <div className="inline-flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-md border border-slate-200/80">
              <span className="text-slate-700 font-semibold">Proprietário:</span>
              <strong className="text-[#004A99]">
                {equipamento.proprietarioNome ||
                  (equipamento.proprietarioTipo
                    ? formatarTipoProprietario(equipamento.proprietarioTipo)
                    : '—')}
              </strong>
              {equipamento.proprietarioTipo && equipamento.proprietarioTipo !== 'altgruas' && (
                <span className="text-[10px] text-slate-500 uppercase font-mono">
                  ({formatarTipoProprietario(equipamento.proprietarioTipo)})
                </span>
              )}
            </div>
            <p className="text-slate-500">
              Responsável Técnico:{' '}
              <strong className="text-slate-800">
                {/* Autoria do cadastro nunca vira responsabilidade: sem RT
                    informado, o vínculo válido é a construtora. */}
                {equipamento.responsavelTecnico || 'Vínculo via construtora/obra'}
              </strong>
            </p>
            <p className="text-slate-500">
              Capacidade: <strong className="text-slate-800">{equipamento.capacidadeCarga}</strong>{' '}
              · Altura: <strong className="text-slate-800">{equipamento.alturaMaxima}</strong>
            </p>
            <p className="text-slate-500">
              Ano Fabricação:{' '}
              <strong className="text-slate-800">{equipamento.anoFabricacao}</strong>
            </p>
          </div>
        </div>

        {/* BLOCO MATERIAIS NECESSÁRIOS (FERRAMENTAS E EPIS DA FAMÍLIA DO EQUIPAMENTO) */}
        <BlocoMateriaisNecessarios
          modelo={modeloVinculado}
          perfilUsuario={profile?.papel || ''}
          tecnicoNome={profile?.nome || 'Técnico AltGruas'}
          tecnicoId={profile?.id}
        />

        {/* 3 MINI-CARDS DE INDICADORES DO EQUIPAMENTO */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 block uppercase">
              Horas de Uso Totais
            </span>
            <div className="text-2xl font-black text-[#0F4C5C] mt-1 flex items-baseline gap-1">
              {equipamento.horasUso}
              <span className="text-xs font-medium text-slate-500">horas acumuladas</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 block uppercase">
              Custo Acumulado em Manutenções
            </span>
            <div className="text-2xl font-black text-emerald-700 mt-1 flex items-baseline gap-1">
              R$ {custoTotal.toLocaleString('pt-BR')}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] font-semibold text-slate-500 block uppercase">
              Última Intervenção
            </span>
            <div className="text-2xl font-black text-[#FF8C42] mt-1 flex items-baseline gap-1">
              {diasDesdeUltimaManutencao}
            </div>
          </div>
        </div>
      </div>

      {/* ABAS DA FICHA: HISTÓRICO, DOCUMENTOS, FOTOS */}
      <Tabs defaultValue="historico" className="w-full space-y-4">
        <TabsList className="bg-white border border-slate-200 p-1 rounded-xl">
          <TabsTrigger
            value="historico"
            className="data-[state=active]:bg-[#0F4C5C] data-[state=active]:text-white text-xs font-bold px-4 py-2 rounded-lg"
          >
            <History className="w-4 h-4 mr-1.5" /> Histórico Técnico ({listaEventos.length})
          </TabsTrigger>
          <TabsTrigger
            value="documentos"
            className="data-[state=active]:bg-[#0F4C5C] data-[state=active]:text-white text-xs font-bold px-4 py-2 rounded-lg"
          >
            <FileText className="w-4 h-4 mr-1.5" /> Documentos & ARTs ({listaDocumentos.length})
          </TabsTrigger>
          <TabsTrigger
            value="fotos"
            className="data-[state=active]:bg-[#0F4C5C] data-[state=active]:text-white text-xs font-bold px-4 py-2 rounded-lg"
          >
            <Camera className="w-4 h-4 mr-1.5" /> Galeria de Fotos ({listaFotos.length})
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: HISTÓRICO / TIMELINE */}
        <TabsContent value="historico" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 font-medium">
              Linha do tempo cronológica com rastreabilidade total de manutenções, laudos e
              intervenções.
            </p>
            {podeRegistrarQualquerEvento && (
              <Button
                size="sm"
                onClick={() => setModalEventoOpen(true)}
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold"
              >
                + Registrar Evento
              </Button>
            )}
          </div>

          {listaEventos.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-400">
              Nenhum evento registrado ainda para este equipamento.
            </div>
          ) : (
            <div className="relative border-l-2 border-slate-200 ml-4 md:ml-6 space-y-6 pl-6 pt-2 pb-6">
              {listaEventos.map((evt) => {
                const isExpanded = itemExpandidoId === evt.id
                return (
                  <div key={evt.id} className="relative group">
                    {/* Marcador na linha */}
                    <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 border-white bg-[#0F4C5C] shadow group-hover:scale-125 transition-transform" />

                    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge
                            className={`text-[10px] font-bold ${
                              evt.tipo === 'preventiva'
                                ? 'bg-[#2A9D8F] text-white'
                                : evt.tipo === 'corretiva'
                                  ? 'bg-amber-500 text-white'
                                  : evt.tipo === 'avaria'
                                    ? 'bg-[#E76F51] text-white'
                                    : evt.tipo === 'inspecao'
                                      ? 'bg-blue-600 text-white'
                                      : evt.tipo === 'montagem'
                                        ? 'bg-purple-600 text-white'
                                        : 'bg-slate-700 text-white'
                            }`}
                          >
                            {evt.tipo.toUpperCase()}
                          </Badge>
                          <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(evt.data).toLocaleDateString('pt-BR')}
                          </span>
                          <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                            {evt.horasUso}h
                          </span>
                        </div>

                        {evt.custo > 0 && (
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 self-start sm:self-auto">
                            R$ {evt.custo.toLocaleString('pt-BR')}
                          </span>
                        )}
                      </div>

                      <div>
                        <h4 className="text-base font-bold text-slate-900">{evt.titulo}</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {evt.descricao}
                        </p>

                        {/* Badges de POPs NeRo vinculados com identificação de versão */}
                        {evt.popsAssociados && evt.popsAssociados.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            <span className="text-[10px] font-bold text-[#0F4C5C] uppercase tracking-wider">
                              POPs NeRo:
                            </span>
                            {evt.popsAssociados.map((pop, i) => {
                              const versaoTexto = pop.revisao
                                ? `${pop.revisao}${pop.dataRevisao ? ` (${pop.dataRevisao.split('-').reverse().join('/')})` : ''}`
                                : 'Rev. 01'
                              return (
                                <span
                                  key={i}
                                  className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#0F4C5C]/10 text-[#0F4C5C] border border-[#0F4C5C]/20"
                                  title={`${pop.codigo} — ${versaoTexto}: ${pop.titulo}`}
                                >
                                  <span className="font-mono">{pop.codigo}</span>
                                  <span className="font-mono text-[10px] px-1 py-0.2 rounded bg-amber-100/80 text-amber-900 border border-amber-300/60 font-semibold">
                                    {versaoTexto}
                                  </span>
                                  <span className="max-w-[160px] truncate hidden sm:inline font-normal">
                                    {pop.titulo}
                                  </span>
                                </span>
                              )
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                        <span>
                          Técnico: <strong className="text-slate-800">{evt.tecnico}</strong>
                        </span>

                        <button
                          type="button"
                          onClick={() => setItemExpandidoId(isExpanded ? null : evt.id)}
                          className="text-[#FF8C42] hover:text-[#E6782E] font-bold flex items-center gap-1"
                        >
                          {isExpanded ? (
                            <>
                              Menos detalhes <ChevronUp className="w-3.5 h-3.5" />
                            </>
                          ) : (
                            <>
                              Ver detalhes completos <ChevronDown className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      </div>

                      {/* DETALHES EXPANSÍVEIS (peças, corretivas, fotos com lightbox) */}
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-3 bg-slate-50/70 p-4 rounded-xl text-xs">
                          {/* Governança documental NeRo & Interrupção de Operação */}
                          {(evt.elaboradoPor ||
                            evt.revisadoPor ||
                            evt.validadoPor ||
                            evt.aprovadoPor ||
                            evt.tipoRegistroNeRo ||
                            evt.operacaoInterrompida) && (
                            <div className="p-2.5 bg-white rounded-lg border border-slate-200 space-y-2">
                              <span className="font-bold text-[#0F4C5C] block text-[11px] uppercase tracking-wider">
                                Governança Documental NeRo:
                              </span>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600">
                                {evt.tipoRegistroNeRo && (
                                  <div>
                                    <span className="text-slate-400 block">Tipo Registro:</span>
                                    <strong className="text-slate-800">
                                      {evt.tipoRegistroNeRo}
                                    </strong>
                                  </div>
                                )}
                                {evt.elaboradoPor && (
                                  <div>
                                    <span className="text-slate-400 block">Elaborado por:</span>
                                    <strong className="text-slate-800">{evt.elaboradoPor}</strong>
                                  </div>
                                )}
                                {evt.revisadoPor && (
                                  <div>
                                    <span className="text-slate-400 block">Revisado por:</span>
                                    <strong className="text-slate-800">{evt.revisadoPor}</strong>
                                  </div>
                                )}
                                {evt.validadoPor && (
                                  <div>
                                    <span className="text-slate-400 block">Validado por:</span>
                                    <strong className="text-slate-800">{evt.validadoPor}</strong>
                                  </div>
                                )}
                                {evt.aprovadoPor && (
                                  <div>
                                    <span className="text-slate-400 block">Aprovado por:</span>
                                    <strong className="text-slate-800">{evt.aprovadoPor}</strong>
                                  </div>
                                )}
                              </div>

                              {evt.operacaoInterrompida && (
                                <div className="mt-1 pt-1.5 border-t border-rose-100 p-2 bg-rose-50 rounded-lg flex items-start gap-2 text-[11px] text-rose-900">
                                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                  <div>
                                    <span className="font-bold block">
                                      Operação do equipamento interrompida por determinação de
                                      segurança
                                    </span>
                                    <span className="text-rose-800">
                                      Interrompida por:{' '}
                                      <strong>
                                        {evt.interrompidoPor || 'Profissional de campo'}
                                      </strong>
                                      {evt.interrompidoPorPapel && ` (${evt.interrompidoPorPapel})`}
                                      {evt.interrompidoEm &&
                                        ` em ${new Date(evt.interrompidoEm).toLocaleString('pt-BR')}`}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {evt.problema && (
                            <div>
                              <span className="font-bold text-slate-700 block">
                                Problema Identificado:
                              </span>
                              <p className="text-slate-600 mt-0.5">{evt.problema}</p>
                            </div>
                          )}

                          {evt.causa && (
                            <div>
                              <span className="font-bold text-slate-700 block">Causa Raiz:</span>
                              <p className="text-slate-600 mt-0.5">{evt.causa}</p>
                            </div>
                          )}

                          {evt.solucao && (
                            <div>
                              <span className="font-bold text-slate-700 block">
                                Solução Aplicada:
                              </span>
                              <p className="text-slate-600 mt-0.5">{evt.solucao}</p>
                            </div>
                          )}

                          {evt.providencias && (
                            <div>
                              <span className="font-bold text-slate-700 block">
                                Providências de Segurança:
                              </span>
                              <p className="text-slate-600 mt-0.5">{evt.providencias}</p>
                            </div>
                          )}

                          {/* Seção Checklist de Inspeção NR-18 / NR-35 */}
                          {evt.checklist && evt.checklist.length > 0 && (
                            <div className="border border-emerald-200 bg-white p-3 rounded-xl space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                                  Checklist de Inspeção NR-18 / NR-35 ({evt.checklist.length} itens)
                                </span>
                                <div className="flex items-center gap-1 text-[11px] font-semibold">
                                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                    {evt.checklist.filter((i) => i.status === 'conforme').length}{' '}
                                    Conformes
                                  </span>
                                  {evt.checklist.filter((i) => i.status === 'nao_conforme').length >
                                    0 && (
                                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                                      {
                                        evt.checklist.filter((i) => i.status === 'nao_conforme')
                                          .length
                                      }{' '}
                                      Não Conformes
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 pt-1">
                                {evt.checklist.map((item) => (
                                  <div
                                    key={item.id}
                                    className={`p-2 rounded-lg text-[11px] border flex flex-col gap-1 ${
                                      item.status === 'nao_conforme'
                                        ? 'bg-rose-50/60 border-rose-200 text-rose-950'
                                        : item.status === 'conforme'
                                          ? 'bg-slate-50 border-slate-100 text-slate-700'
                                          : 'bg-slate-50 border-slate-100 text-slate-500'
                                    }`}
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex items-start gap-1.5">
                                        <span className="font-mono text-[9px] px-1 py-0.2 rounded bg-white border border-slate-200 text-slate-600">
                                          {item.norma}
                                        </span>
                                        <span className="font-medium leading-tight">
                                          {item.item}
                                        </span>
                                      </div>
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                                          item.status === 'conforme'
                                            ? 'bg-emerald-600 text-white'
                                            : item.status === 'nao_conforme'
                                              ? 'bg-rose-600 text-white'
                                              : 'bg-slate-300 text-slate-700'
                                        }`}
                                      >
                                        {item.status === 'conforme'
                                          ? 'CONFORME'
                                          : item.status === 'nao_conforme'
                                            ? 'NÃO CONFORME'
                                            : 'N/A'}
                                      </span>
                                    </div>
                                    {item.observacao && (
                                      <p className="text-[10px] text-slate-600 italic bg-white/80 p-1 rounded border border-slate-200/50">
                                        Obs: {item.observacao}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {evt.pecas && evt.pecas.length > 0 && (
                            <div>
                              <span className="font-bold text-slate-700 block mb-1">
                                Componentes Substituídos:
                              </span>
                              <ul className="list-disc list-inside space-y-0.5 text-slate-600">
                                {evt.pecas.map((p, idx) => (
                                  <li key={idx}>
                                    {p.nome} — {p.quantidade} un. x R${' '}
                                    {p.valorUnitario.toLocaleString('pt-BR')} (Total: R${' '}
                                    {(p.quantidade * p.valorUnitario).toLocaleString('pt-BR')})
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Miniaturas de Fotos do Evento */}
                          {evt.fotos && evt.fotos.length > 0 && (
                            <div>
                              <span className="font-bold text-slate-700 block mb-2">
                                Evidências Fotográficas do Evento:
                              </span>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {evt.fotos.map((f, idx) => (
                                  <div
                                    key={idx}
                                    onClick={() =>
                                      setFotoLightbox({
                                        ...f,
                                        eventoTitulo: evt.titulo,
                                      })
                                    }
                                    className="relative rounded-lg overflow-hidden border border-slate-200 cursor-pointer group shadow-sm bg-black"
                                  >
                                    <img
                                      src={f.url}
                                      alt="Foto"
                                      className="w-full h-24 object-cover group-hover:scale-105 transition-transform opacity-95 group-hover:opacity-100"
                                    />
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                                      <ZoomIn className="w-5 h-5" />
                                    </div>
                                    <div className="absolute bottom-0 inset-x-0 bg-black/60 p-1 text-[9px] text-white truncate">
                                      {f.dataHora}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ABA 2: DOCUMENTOS */}
        <TabsContent value="documentos" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 font-medium">
              Controle de ARTs, Certificados de Ensaio NDT, Laudos Estruturais e Manuais NR-18.
            </p>
            {canManageFleet ? (
              <Button
                size="sm"
                onClick={() => setModalDocOpen(true)}
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold"
              >
                + Adicionar Documento
              </Button>
            ) : (
              <span className="text-xs text-slate-400 italic">
                Inclusão restrita a Gestores/Admins
              </span>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-6">Tipo</th>
                    <th className="py-3.5 px-6">Nome do Documento / Arquivo</th>
                    <th className="py-3.5 px-6">Nº Registro</th>
                    <th className="py-3.5 px-6">Emissão</th>
                    <th className="py-3.5 px-6">Validade</th>
                    <th className="py-3.5 px-6">Status</th>
                    <th className="py-3.5 px-6 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {listaDocumentos.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        Nenhum documento cadastrado.
                      </td>
                    </tr>
                  ) : (
                    listaDocumentos.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-6">
                          <span className="font-bold text-slate-800 capitalize">
                            {doc.tipo.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                            <span className="font-semibold text-slate-900">{doc.nomeArquivo}</span>
                          </div>
                          {doc.tamanho && (
                            <span className="text-[10px] text-slate-400 block ml-6">
                              {doc.tamanho}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-6 font-mono text-slate-700">
                          {doc.numeroRegistro || '—'}
                        </td>
                        <td className="py-3.5 px-6 text-slate-600">
                          {new Date(doc.dataEmissao).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="py-3.5 px-6 font-semibold text-slate-800">
                          {new Date(doc.validade).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="py-3.5 px-6">{getStatusDocumento(doc.validade)}</td>
                        <td className="py-3.5 px-6 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                toast.info(`Download de ${doc.nomeArquivo} iniciado (simulado)`)
                              }}
                              className="text-slate-600 hover:text-[#0F4C5C] p-1.5 h-8"
                              title="Baixar arquivo"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                            {canManageFleet && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  removerDocumento(doc.id)
                                  toast.success('Documento removido da ficha do equipamento')
                                }}
                                className="text-red-500 hover:text-red-700 p-1.5 h-8"
                                title="Remover"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* ABA 3: FOTOS */}
        <TabsContent value="fotos" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 font-medium">
              Galeria de fotos com selo de data/hora, coordenadas GPS e evento vinculado.
            </p>
          </div>

          {listaFotos.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-400">
              Nenhuma evidência fotográfica registrada nos eventos deste equipamento.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {listaFotos.map((f) => (
                <div
                  key={f.id}
                  onClick={() => setFotoLightbox(f)}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer group flex flex-col"
                >
                  <div className="relative h-48 w-full overflow-hidden bg-slate-900">
                    <img
                      src={f.url}
                      alt={f.legenda || 'Foto'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform opacity-95 group-hover:opacity-100"
                    />
                    <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm text-white px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#FF8C42]" /> {f.dataHora}
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900 line-clamp-2">
                        {f.legenda || 'Evidência fotográfica'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 flex items-start gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#FF8C42] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{f.local}</span>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-[#0F4C5C] font-semibold">
                      <span className="truncate max-w-[190px]">{f.eventoTitulo}</span>
                      <span className="flex items-center gap-0.5 text-[#FF8C42]">
                        Ampliar <ZoomIn className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* LIGHTBOX DE FOTOS COM DADOS COMPLETOS */}
      {fotoLightbox && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative max-w-4xl w-full bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-white/10 flex flex-col">
            <button
              onClick={() => setFotoLightbox(null)}
              className="absolute top-4 right-4 z-10 bg-black/60 hover:bg-black/90 text-white rounded-full p-2 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="max-h-[65vh] flex items-center justify-center bg-black/80">
              <img
                src={fotoLightbox.url}
                alt={fotoLightbox.legenda}
                className="max-h-[65vh] w-auto max-w-full object-contain"
              />
            </div>

            <div className="p-5 bg-slate-950 text-white space-y-2 border-t border-white/10">
              <h4 className="text-base font-bold text-white">
                {fotoLightbox.legenda || 'Evidência de Inspeção Técnica'}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#FF8C42]" />
                  <span>{fotoLightbox.dataHora}</span>
                </div>
                <div className="flex items-center gap-2 sm:col-span-2">
                  <MapPin className="w-4 h-4 text-[#FF8C42] shrink-0" />
                  <span>
                    {fotoLightbox.local} (GPS: {fotoLightbox.latitude}, {fotoLightbox.longitude})
                  </span>
                </div>
              </div>
              <div className="pt-2 text-xs text-slate-400">
                Evento relacionado:{' '}
                <strong className="text-white">{fotoLightbox.eventoTitulo}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVO DOCUMENTO */}
      <Dialog open={modalDocOpen} onOpenChange={setModalDocOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F4C5C]">
              Adicionar Documento / ART / Laudo
            </DialogTitle>
            <DialogDescription>
              Vincule documentos técnicos à ficha deste equipamento para monitoramento de
              vencimento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <Label className="text-xs font-semibold text-slate-700">Tipo de Documento *</Label>
              <Select value={docTipo} onValueChange={(v: TipoDocumento) => setDocTipo(v)}>
                <SelectTrigger className="mt-1 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manual">Manual de Instruções / Fabricante</SelectItem>
                  <SelectItem value="certificado_ensaio">Certificado de Ensaio / NDT</SelectItem>
                  <SelectItem value="art">ART (CREA)</SelectItem>
                  <SelectItem value="laudo">Laudo Técnico Estrutural / Elétrico</SelectItem>
                  <SelectItem value="contrato">Contrato de Locação</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Nome do Arquivo / Título *
              </Label>
              <Input
                value={docNome}
                onChange={(e) => setDocNome(e.target.value)}
                placeholder="Ex: Laudo_Pericial_Cremalheira_2024.pdf"
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Upload de Arquivo (Opcional)
              </Label>
              <Input
                type="file"
                accept=".pdf,.doc,.docx,image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) {
                    setArquivoUpload(f)
                    if (!docNome) setDocNome(f.name)
                  }
                }}
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Nº de Registro / ART</Label>
              <Input
                value={docRegistro}
                onChange={(e) => setDocRegistro(e.target.value)}
                placeholder="Ex: ART-SP-2024-11889"
                className="mt-1 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Data de Emissão</Label>
                <Input
                  type="date"
                  value={docEmissao}
                  onChange={(e) => setDocEmissao(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Data de Validade *</Label>
                <Input
                  type="date"
                  value={docValidade}
                  onChange={(e) => setDocValidade(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalDocOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSalvarDocumento}
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold"
            >
              Anexar Documento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL REGISTRO DE EVENTO */}
      <ModalRegistroEvento
        open={modalEventoOpen}
        onOpenChange={setModalEventoOpen}
        equipamentoIdInicial={equipamento.id}
      />

      {/* MODAL IMPORTAÇÃO DE RELATÓRIO AUVO */}
      <AuvoImportModal
        open={modalAuvoOpen}
        onOpenChange={setModalAuvoOpen}
        equipamento={equipamento}
      />

      {/* MODAL ETIQUETA DE RASTREABILIDADE (QR CODE REAL, DOWNLOAD PNG 460x560 E IMPRESSÃO) */}
      <ModalEtiquetaRastreabilidade
        open={modalEtiquetaOpen}
        onOpenChange={setModalEtiquetaOpen}
        equipamento={equipamento}
        obraNome={obra?.nome}
      />

      {/* MODAL ALTERAR OBRA DO EQUIPAMENTO */}
      <Dialog open={modalEditarObraOpen} onOpenChange={setModalEditarObraOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#0F4C5C] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#FF8C42]" />
              Alterar Alocação de Obra
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Vincule {equipamento.fabricante} {equipamento.modelo} (Série {equipamento.numeroSerie}
              ) à obra correspondente.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <Label className="text-xs font-semibold text-slate-700">
              Selecione a Obra de Destino
            </Label>
            <select
              value={obraEdicaoId}
              onChange={(e) => setObraEdicaoId(e.target.value)}
              className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 py-1 text-xs shadow-xs focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C] focus:outline-none"
            >
              <option value="">Sem obra vinculada (Pátio AltGruas / Desalocado)</option>
              {obras.map((ob) => (
                <option key={ob.id} value={ob.id}>
                  {ob.nome} — {ob.cliente || 'Sem construtora'}
                </option>
              ))}
            </select>

            {obraEdicaoId && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                {(() => {
                  const o = obras.find((x) => x.id === obraEdicaoId)
                  if (!o) return null
                  return (
                    <>
                      <p>
                        <strong>Obra:</strong> {o.nome}
                      </p>
                      <p>
                        <strong>Cliente/Construtora:</strong> {o.cliente || 'Não vinculada'}
                      </p>
                      {o.endereco && (
                        <p className="text-slate-500">
                          <strong>Endereço:</strong> {o.endereco}
                        </p>
                      )}
                    </>
                  )
                })()}
              </div>
            )}
          </div>

          <DialogFooter className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={salvandoObraEdicao}
              onClick={() => setModalEditarObraOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={salvandoObraEdicao}
              onClick={async () => {
                setSalvandoObraEdicao(true)
                try {
                  await atualizarEquipamento(equipamento.id, { obraId: obraEdicaoId })
                  toast.success('Obra do equipamento atualizada com sucesso!')
                  setModalEditarObraOpen(false)
                } catch (err: any) {
                  toast.error(err?.message || 'Erro ao atualizar obra')
                } finally {
                  setSalvandoObraEdicao(false)
                }
              }}
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold"
            >
              {salvandoObraEdicao ? 'Salvando...' : 'Salvar Alocação'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE CONFIRMAÇÃO EXPLÍCITA DE EXCLUSÃO DE EQUIPAMENTO (Apenas Administrador Real) */}
      <Dialog
        open={modalExcluirOpen}
        onOpenChange={(open) => {
          if (!excluindo) {
            setModalExcluirOpen(open)
            if (!open) setConfirmacaoTexto('')
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900">
                  Excluir Equipamento Permanentemente
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Esta ação é destrutiva e removerá o equipamento da frota do AltGruas Control.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-2 text-xs">
            {/* CARD DE IDENTIFICAÇÃO DO EQUIPAMENTO */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#002B49] text-sm">
                  {equipamento.fabricante} {equipamento.modelo}
                </span>
                <Badge variant="outline" className="font-mono text-[11px] font-bold">
                  Série: {equipamento.numeroSerie}
                </Badge>
              </div>
              <p className="text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#EA6A1E]" />
                {obra ? `${obra.nome} (${obra.cliente})` : 'Pátio Central de Equipamentos'}
              </p>
            </div>

            {/* AVISO DE IMPACTO E VÍNCULOS */}
            <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-3 text-amber-900 space-y-2">
              <p className="font-bold flex items-center gap-1.5 text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                Tratamento seguro de vínculos e dependências:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px]">
                <li>
                  <strong>Eventos Técnicos:</strong> {eventos.length} evento(s) e suas fotos
                  vinculadas serão excluídos em cascata.
                </li>
                <li>
                  <strong>Documentos & ARTs:</strong> {documentos.length} documento(s) vinculados a
                  este equipamento serão removidos.
                </li>
                <li>
                  <strong>Solicitações de Serviço:</strong> serão preservadas no histórico com o
                  vínculo do equipamento desatrelado com segurança.
                </li>
                <li>
                  <strong>Obra:</strong> a alocação deste equipamento na obra será desfeita sem
                  afetar a obra.
                </li>
              </ul>
            </div>

            {/* CONFIRMAÇÃO EXPLÍCITA */}
            <div className="space-y-2">
              <Label htmlFor="input-confirmar-serie" className="text-xs font-bold text-slate-800">
                Para confirmar a exclusão, digite o número de série{' '}
                <span className="font-mono bg-slate-200 px-1.5 py-0.5 rounded text-slate-900 select-all">
                  {equipamento.numeroSerie}
                </span>{' '}
                ou o modelo{' '}
                <span className="font-mono bg-slate-200 px-1.5 py-0.5 rounded text-slate-900 select-all">
                  {equipamento.modelo}
                </span>
                :
              </Label>
              <Input
                id="input-confirmar-serie"
                value={confirmacaoTexto}
                onChange={(e) => setConfirmacaoTexto(e.target.value)}
                placeholder={`Digite ${equipamento.numeroSerie} para confirmar`}
                disabled={excluindo}
                className="text-xs font-mono border-slate-300 focus-visible:ring-rose-500"
                autoComplete="off"
              />
            </div>
          </div>

          <DialogFooter className="border-t pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={excluindo}
              onClick={() => {
                setModalExcluirOpen(false)
                setConfirmacaoTexto('')
              }}
              className="text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!confirmacaoValida || excluindo}
              onClick={handleExcluirEquipamento}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              {excluindo ? (
                <>Excluindo equipamento...</>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Confirmar Exclusão Definitiva
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
