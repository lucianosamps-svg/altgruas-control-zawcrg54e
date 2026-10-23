import React, { useState, useMemo } from 'react'
import {
  Building2,
  Building,
  Link as LinkIcon,
  Unlink,
  ArrowRightLeft,
  Search,
  CheckCircle2,
  Layers,
  MapPin,
  Calendar,
  AlertTriangle,
  HardHat,
  ChevronRight,
  Filter,
  CheckSquare,
  Square,
  RefreshCw,
  FolderOpen,
  FileSpreadsheet,
  Info,
} from 'lucide-react'
import { Construtora, Obra } from '@/types/prontuario'
import { ModalFichaObra } from '@/components/ModalFichaObra'
import { useApp } from '@/context/AppContext'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

interface ModalGerenciarObrasProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  construtora: Construtora | null
}

export function ModalGerenciarObras({ open, onOpenChange, construtora }: ModalGerenciarObrasProps) {
  const { obras, equipamentos, construtoras, vincularObra, vincularLoteObras } = useApp()

  // Aba interna do gerenciador: vinculadas à construtora vs disponíveis (sem vínculo ou de outras)
  const [subAba, setSubAba] = useState<'vinculadas' | 'disponiveis'>('vinculadas')
  const [busca, setBusca] = useState('')
  const [filtroOrigem, setFiltroOrigem] = useState<'todas' | 'sem_vinculo' | 'outras'>('todas')

  // Seleção múltipla para ações em lote
  const [selecionadas, setSelecionadas] = useState<string[]>([])
  const [processando, setProcessando] = useState(false)
  const [processandoId, setProcessandoId] = useState<string | null>(null)

  // Modal secundário para mover para outra construtora específica
  const [obraParaMover, setObraParaMover] = useState<Obra | null>(null)
  const [destinoConstrutoraId, setDestinoConstrutoraId] = useState<string>('')
  const [movendoObra, setMovendoObra] = useState(false)

  // Modal para exibir a Ficha da Obra dentro de Gerenciar Obras
  const [obraParaFicha, setObraParaFicha] = useState<Obra | null>(null)

  // Reset de estado ao abrir modal ou trocar construtora selecionada
  React.useEffect(() => {
    if (open) {
      setSubAba('vinculadas')
      setBusca('')
      setSelecionadas([])
      setObraParaFicha(null)
      setObraParaMover(null)
    }
  }, [open, construtora?.id])

  // Ouvinte de expiração de sessão: fecha imediatamente o modal para não ficar órfão sobre a tela de login
  React.useEffect(() => {
    const handleSessionExpired = () => {
      onOpenChange(false)
      setObraParaFicha(null)
      setObraParaMover(null)
    }
    window.addEventListener('altgruas:session-expired', handleSessionExpired)
    return () => {
      window.removeEventListener('altgruas:session-expired', handleSessionExpired)
    }
  }, [onOpenChange])

  // Map rápido de construtoras por ID
  const construtorasMap = useMemo(() => {
    return new Map(construtoras.map((c) => [c.id, c]))
  }, [construtoras])

  // Map de equipamentos por obraId para contagem rápida
  const equipamentosPorObra = useMemo(() => {
    const map = new Map<string, number>()
    for (const eq of equipamentos) {
      if (eq.obraId) {
        map.set(eq.obraId, (map.get(eq.obraId) || 0) + 1)
      }
    }
    return map
  }, [equipamentos])

  // Obras já vinculadas a ESTA construtora
  const obrasVinculadas = useMemo(() => {
    if (!construtora) return []
    return obras.filter((o) => o.construtoraId === construtora.id)
  }, [obras, construtora])

  // Obras disponíveis (sem vínculo OU vinculadas a outra construtora)
  const obrasDisponiveis = useMemo(() => {
    if (!construtora) return []
    return obras.filter((o) => o.construtoraId !== construtora.id)
  }, [obras, construtora])

  // Filtro de busca na aba vinculadas
  const vinculadasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return obrasVinculadas
    return obrasVinculadas.filter(
      (o) =>
        o.nome.toLowerCase().includes(termo) ||
        (o.endereco && o.endereco.toLowerCase().includes(termo)) ||
        (o.cliente && o.cliente.toLowerCase().includes(termo)),
    )
  }, [obrasVinculadas, busca])

  // Filtro de busca + origem na aba disponíveis
  const disponiveisFiltradas = useMemo(() => {
    let list = obrasDisponiveis

    if (filtroOrigem === 'sem_vinculo') {
      list = list.filter((o) => !o.construtoraId)
    } else if (filtroOrigem === 'outras') {
      list = list.filter((o) => Boolean(o.construtoraId))
    }

    const termo = busca.trim().toLowerCase()
    if (!termo) return list

    return list.filter(
      (o) =>
        o.nome.toLowerCase().includes(termo) ||
        (o.endereco && o.endereco.toLowerCase().includes(termo)) ||
        (o.cliente && o.cliente.toLowerCase().includes(termo)) ||
        (o.construtoraId &&
          construtorasMap.get(o.construtoraId)?.nome.toLowerCase().includes(termo)),
    )
  }, [obrasDisponiveis, filtroOrigem, busca, construtorasMap])

  // Total de equipamentos da construtora
  const totalEquipamentosConstrutora = useMemo(() => {
    return obrasVinculadas.reduce((acc, o) => acc + (equipamentosPorObra.get(o.id) || 0), 0)
  }, [obrasVinculadas, equipamentosPorObra])

  if (!construtora) return null

  // Ação: Vincular obra a esta construtora
  const handleVincular = async (obraId: string, nomeObra: string) => {
    setProcessandoId(obraId)
    try {
      const ok = await vincularObra(obraId, construtora.id)
      if (ok) {
        toast.success(`Obra "${nomeObra}" vinculada com sucesso a ${construtora.nome}!`, {
          description: 'A obra agora está visível no Portal da Construtora.',
        })
        setSelecionadas((prev) => prev.filter((id) => id !== obraId))
      } else {
        toast.error('Não foi possível vincular a obra.')
      }
    } finally {
      setProcessandoId(null)
    }
  }

  // Ação: Desvincular obra (deixa construtora_id nulo)
  const handleDesvincular = async (obraId: string, nomeObra: string) => {
    setProcessandoId(obraId)
    try {
      const ok = await vincularObra(obraId, null)
      if (ok) {
        toast.success(`Obra "${nomeObra}" desvinculada de ${construtora.nome}.`, {
          description: 'A obra agora está disponível sem construtora vinculada.',
        })
        setSelecionadas((prev) => prev.filter((id) => id !== obraId))
      } else {
        toast.error('Não foi possível desvincular a obra.')
      }
    } finally {
      setProcessandoId(null)
    }
  }

  // Ação em lote: Vincular selecionadas
  const handleVincularSelecionadas = async () => {
    if (selecionadas.length === 0) return
    setProcessando(true)
    try {
      const ok = await vincularLoteObras(selecionadas, construtora.id)
      if (ok) {
        toast.success(
          `${selecionadas.length} obra(s) vinculada(s) com sucesso a ${construtora.nome}!`,
        )
        setSelecionadas([])
        setSubAba('vinculadas')
      } else {
        toast.error('Erro ao vincular lote de obras.')
      }
    } finally {
      setProcessando(false)
    }
  }

  // Ação em lote: Desvincular selecionadas
  const handleDesvincularSelecionadas = async () => {
    if (selecionadas.length === 0) return
    setProcessando(true)
    try {
      const ok = await vincularLoteObras(selecionadas, null)
      if (ok) {
        toast.success(`${selecionadas.length} obra(s) desvinculada(s) de ${construtora.nome}.`)
        setSelecionadas([])
      } else {
        toast.error('Erro ao desvincular lote de obras.')
      }
    } finally {
      setProcessando(false)
    }
  }

  // Toggle de seleção individual
  const toggleSelecao = (id: string) => {
    setSelecionadas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  // Selecionar todas do escopo visível
  const handleSelecionarTodasVisiveis = (lista: Obra[]) => {
    const idsVisiveis = lista.map((o) => o.id)
    const todasMarcadas = idsVisiveis.every((id) => selecionadas.includes(id))

    if (todasMarcadas) {
      setSelecionadas((prev) => prev.filter((id) => !idsVisiveis.includes(id)))
    } else {
      setSelecionadas((prev) => Array.from(new Set([...prev, ...idsVisiveis])))
    }
  }

  // Mover obra para outra construtora (abre dialog de destino)
  const abrirModalMover = (obra: Obra) => {
    setObraParaMover(obra)
    setDestinoConstrutoraId('')
  }

  const handleConfirmarMover = async () => {
    if (!obraParaMover || !destinoConstrutoraId) {
      toast.error('Selecione a construtora de destino.')
      return
    }

    setMovendoObra(true)
    try {
      const construtoraDestino = construtorasMap.get(destinoConstrutoraId)
      const ok = await vincularObra(obraParaMover.id, destinoConstrutoraId)
      if (ok) {
        toast.success(
          `Obra "${obraParaMover.nome}" transferida para ${construtoraDestino?.nome || 'nova construtora'}!`,
        )
        setObraParaMover(null)
        setDestinoConstrutoraId('')
      } else {
        toast.error('Falha ao mover obra.')
      }
    } finally {
      setMovendoObra(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-[#F5F7FA]">
          {/* CABEÇALHO DO MODAL */}
          <DialogHeader className="p-6 bg-white border-b border-slate-200 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#002B49]/10 text-[#002B49] flex items-center justify-center shrink-0">
                  <Building className="w-6 h-6 text-[#002B49]" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-extrabold text-[#002B49] tracking-tight flex items-center gap-2">
                    Gerenciador de Obras
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500 mt-0.5">
                    Construtora: <strong className="text-slate-800">{construtora.nome}</strong>
                    {construtora.cnpj && ` · CNPJ: ${construtora.cnpj}`}
                  </DialogDescription>
                </div>
              </div>

              {/* Badges de resumo / atalhos de alternância */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubAba('vinculadas')
                    setSelecionadas([])
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    subAba === 'vinculadas'
                      ? 'bg-[#002B49] text-white border-[#002B49]'
                      : 'bg-slate-100 border-slate-200 text-[#002B49] hover:bg-slate-200'
                  }`}
                  title="Alternar para Obras Vinculadas"
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{obrasVinculadas.length} vinculada(s)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubAba('disponiveis')
                    setSelecionadas([])
                  }}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    subAba === 'disponiveis'
                      ? 'bg-[#002B49] text-white border-[#002B49]'
                      : 'bg-slate-100 border-slate-200 text-[#002B49] hover:bg-slate-200'
                  }`}
                  title="Alternar para Obras Disponíveis para Vínculo"
                >
                  <LinkIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{obrasDisponiveis.length} disponível(is)</span>
                </button>
                <div className="hidden sm:flex px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#EA6A1E] shrink-0" />
                  <span>{totalEquipamentosConstrutora} eq. alocado(s)</span>
                </div>
              </div>
            </div>

            {/* ABAS: Obras Vinculadas vs Obras Disponíveis */}
            <div
              className="flex items-center gap-2 mt-4 pt-2 border-t border-slate-100"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={subAba === 'vinculadas'}
                onClick={() => {
                  setSubAba('vinculadas')
                  setSelecionadas([])
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-all select-none active:scale-[0.98] ${
                  subAba === 'vinculadas'
                    ? 'bg-[#002B49] text-white shadow-md ring-2 ring-[#002B49]/20'
                    : 'text-slate-600 bg-slate-50 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Obras Vinculadas ({obrasVinculadas.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={subAba === 'disponiveis'}
                onClick={() => {
                  setSubAba('disponiveis')
                  setSelecionadas([])
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-all select-none active:scale-[0.98] ${
                  subAba === 'disponiveis'
                    ? 'bg-[#002B49] text-white shadow-md ring-2 ring-[#002B49]/20'
                    : 'text-slate-600 bg-slate-50 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <LinkIcon className="w-4 h-4 shrink-0" />
                <span>Obras Disponíveis para Vínculo ({obrasDisponiveis.length})</span>
              </button>
            </div>
          </DialogHeader>

          {/* BARRA DE FILTROS E BUSCA */}
          <div className="p-4 bg-white border-b border-slate-200/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
            <div className="flex-1 flex flex-col sm:flex-row items-center gap-2">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder={
                    subAba === 'vinculadas'
                      ? 'Buscar obras vinculadas...'
                      : 'Buscar obras disponíveis...'
                  }
                  className="pl-9 h-9 text-xs"
                />
              </div>

              {subAba === 'disponiveis' && (
                <div className="w-full sm:w-56">
                  <Select
                    value={filtroOrigem}
                    onValueChange={(val: 'todas' | 'sem_vinculo' | 'outras') =>
                      setFiltroOrigem(val)
                    }
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <Filter className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas as Disponíveis</SelectItem>
                      <SelectItem value="sem_vinculo">
                        Apenas Sem Vínculo (Canteiros Livres)
                      </SelectItem>
                      <SelectItem value="outras">De Outras Construtoras</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* Ações em lote */}
            {selecionadas.length > 0 && (
              <div className="flex items-center gap-2 bg-[#002B49]/5 border border-[#002B49]/20 px-3 py-1.5 rounded-xl">
                <span className="text-xs font-bold text-[#002B49]">
                  {selecionadas.length} selecionada(s)
                </span>
                {subAba === 'vinculadas' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleDesvincularSelecionadas}
                    disabled={processando}
                    className="h-7 text-xs border-rose-300 text-rose-700 hover:bg-rose-50 font-bold"
                  >
                    <Unlink className="w-3.5 h-3.5 mr-1 text-rose-600" />
                    {processando ? 'Desvinculando...' : 'Desvincular Selecionadas'}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleVincularSelecionadas}
                    disabled={processando}
                    className="h-7 text-xs bg-[#002B49] hover:bg-[#072433] text-white font-bold"
                  >
                    <LinkIcon className="w-3.5 h-3.5 mr-1 text-[#EA6A1E]" />
                    {processando ? 'Vinculando...' : 'Vincular Selecionadas'}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelecionadas([])}
                  className="h-7 text-xs text-slate-500 hover:text-slate-800"
                >
                  Limpar
                </Button>
              </div>
            )}
          </div>

          {/* LISTA DE OBRAS */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3">
            {subAba === 'vinculadas' ? (
              /* ABA VINCULADAS */
              vinculadasFiltradas.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                    <FolderOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-800">
                      Nenhuma obra vinculada a esta construtora
                    </h4>
                    <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                      {busca
                        ? 'Nenhuma obra vinculada corresponde ao filtro de busca informado.'
                        : 'Clique na aba "Obras Disponíveis para Vínculo" acima para associar canteiros a esta construtora.'}
                    </p>
                  </div>
                  {!busca && obrasDisponiveis.length > 0 && (
                    <Button
                      onClick={() => setSubAba('disponiveis')}
                      size="sm"
                      className="bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs"
                    >
                      <LinkIcon className="w-3.5 h-3.5 mr-1.5 text-[#EA6A1E]" />
                      Ver Obras Disponíveis ({obrasDisponiveis.length})
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Cabeçalho de seleção */}
                  <div className="flex items-center justify-between text-xs text-slate-500 px-1 pb-1">
                    <button
                      type="button"
                      onClick={() => handleSelecionarTodasVisiveis(vinculadasFiltradas)}
                      className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-[#002B49]"
                    >
                      {vinculadasFiltradas.every((o) => selecionadas.includes(o.id)) ? (
                        <CheckSquare className="w-4 h-4 text-[#002B49]" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                      <span>Selecionar todas as {vinculadasFiltradas.length} obras visíveis</span>
                    </button>
                    <span>Exibindo {vinculadasFiltradas.length} obra(s) vinculada(s)</span>
                  </div>

                  {vinculadasFiltradas.map((obra) => {
                    const qtdEq = equipamentosPorObra.get(obra.id) || 0
                    const isSelected = selecionadas.includes(obra.id)
                    const isProcessing = processandoId === obra.id

                    return (
                      <div
                        key={obra.id}
                        className={`bg-white rounded-2xl border transition-all p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm ${
                          isSelected
                            ? 'border-[#002B49] bg-[#002B49]/[0.02] ring-1 ring-[#002B49]/20'
                            : 'border-slate-200/80 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleSelecao(obra.id)}
                            className="mt-1 text-slate-400 hover:text-[#002B49] shrink-0"
                            aria-label="Selecionar obra"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-[#002B49]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>

                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setObraParaFicha(obra)}
                                className="font-bold text-sm text-slate-900 hover:text-[#002B49] hover:underline leading-tight truncate text-left cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#002B49] rounded"
                                title="Clique para abrir a ficha completa da obra"
                              >
                                {obra.nome}
                              </button>
                              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                                Vinculada
                              </Badge>
                              <Badge
                                variant="outline"
                                className="text-[10px] bg-slate-50 text-slate-700"
                              >
                                <Layers className="w-3 h-3 mr-1 text-[#EA6A1E]" />
                                {qtdEq} equipamento(s)
                              </Badge>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                              {obra.endereco && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-[#EA6A1E] shrink-0" />
                                  <span className="truncate max-w-xs">{obra.endereco}</span>
                                </span>
                              )}
                              {obra.responsavelTecnico && (
                                <span className="flex items-center gap-1">
                                  <HardHat className="w-3.5 h-3.5 text-[#002B49] shrink-0" />
                                  <span>RT: {obra.responsavelTecnico}</span>
                                </span>
                              )}
                              {obra.dataInicio && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>
                                    Início: {new Date(obra.dataInicio).toLocaleDateString('pt-BR')}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Botões de Ação para esta Obra */}
                        <div className="flex items-center gap-1.5 self-end md:self-auto shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 w-full md:w-auto justify-end flex-wrap">
                          {/* Botão para abrir a Ficha da Obra diretamente aqui */}
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => setObraParaFicha(obra)}
                            className="h-8 text-xs bg-[#002B49] hover:bg-[#072433] text-white font-bold gap-1 shadow-sm"
                            title="Abrir a ficha completa desta obra (dados, equipamentos, eventos, alertas)"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5 text-[#EA6A1E]" />
                            <span>Ver Ficha da Obra</span>
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => abrirModalMover(obra)}
                            className="h-8 text-xs border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
                            title="Mover esta obra para outra construtora parceira"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5 mr-1 text-[#002B49]" />
                            Mover
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDesvincular(obra.id, obra.nome)}
                            disabled={isProcessing}
                            className="h-8 text-xs border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold"
                            title="Desvincular da construtora (fica sem vínculo)"
                          >
                            <Unlink className="w-3.5 h-3.5 mr-1 text-rose-600" />
                            {isProcessing ? 'Desvinculando...' : 'Desvincular'}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            ) : /* ABA DISPONÍVEIS */
            disponiveisFiltradas.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-800">
                    Nenhuma obra disponível encontrada
                  </h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                    {busca || filtroOrigem !== 'todas'
                      ? 'Nenhuma obra atende aos filtros atuais.'
                      : 'Todas as obras cadastradas no sistema já estão vinculadas a esta construtora.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Cabeçalho de seleção */}
                <div className="flex items-center justify-between text-xs text-slate-500 px-1 pb-1">
                  <button
                    type="button"
                    onClick={() => handleSelecionarTodasVisiveis(disponiveisFiltradas)}
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-[#002B49]"
                  >
                    {disponiveisFiltradas.every((o) => selecionadas.includes(o.id)) ? (
                      <CheckSquare className="w-4 h-4 text-[#002B49]" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                    <span>Selecionar todas as {disponiveisFiltradas.length} obras visíveis</span>
                  </button>
                  <span>Exibindo {disponiveisFiltradas.length} obra(s) disponível(is)</span>
                </div>

                {disponiveisFiltradas.map((obra) => {
                  const qtdEq = equipamentosPorObra.get(obra.id) || 0
                  const isSelected = selecionadas.includes(obra.id)
                  const isProcessing = processandoId === obra.id
                  const construtorAtual = obra.construtoraId
                    ? construtorasMap.get(obra.construtoraId)
                    : null

                  return (
                    <div
                      key={obra.id}
                      className={`bg-white rounded-2xl border transition-all p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm ${
                        isSelected
                          ? 'border-[#002B49] bg-[#002B49]/[0.02] ring-1 ring-[#002B49]/20'
                          : 'border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleSelecao(obra.id)}
                          className="mt-1 text-slate-400 hover:text-[#002B49] shrink-0"
                          aria-label="Selecionar obra"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-[#002B49]" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>

                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setObraParaFicha(obra)}
                              className="font-bold text-sm text-slate-900 hover:text-[#002B49] hover:underline leading-tight truncate text-left cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#002B49] rounded"
                              title="Clique para abrir a ficha completa da obra"
                            >
                              {obra.nome}
                            </button>
                            {construtorAtual ? (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-bold">
                                Vinculada a: {construtorAtual.nome}
                              </Badge>
                            ) : (
                              <Badge className="bg-slate-100 text-slate-700 border-slate-200 text-[10px] font-bold">
                                Sem Vínculo (Canteiro Livre)
                              </Badge>
                            )}
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-slate-50 text-slate-700"
                            >
                              <Layers className="w-3 h-3 mr-1 text-[#EA6A1E]" />
                              {qtdEq} equipamento(s)
                            </Badge>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                            {obra.endereco && (
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#EA6A1E] shrink-0" />
                                <span className="truncate max-w-xs">{obra.endereco}</span>
                              </span>
                            )}
                            {obra.cliente && !construtorAtual && (
                              <span className="text-slate-400">
                                Cliente original: {obra.cliente}
                              </span>
                            )}
                            {obra.responsavelTecnico && (
                              <span className="flex items-center gap-1">
                                <HardHat className="w-3.5 h-3.5 text-[#002B49] shrink-0" />
                                <span>RT: {obra.responsavelTecnico}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Botão Vincular a ESTA construtora + Ver Ficha */}
                      <div className="flex items-center gap-1.5 self-end md:self-auto shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 w-full md:w-auto justify-end flex-wrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setObraParaFicha(obra)}
                          className="h-8 text-xs border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold gap-1"
                          title="Consultar ficha completa desta obra antes de vincular"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-[#002B49]" />
                          <span>Ver Ficha</span>
                        </Button>

                        <Button
                          size="sm"
                          onClick={() => handleVincular(obra.id, obra.nome)}
                          disabled={isProcessing}
                          className="h-8 text-xs bg-[#002B49] hover:bg-[#072433] text-white font-bold"
                        >
                          <LinkIcon className="w-3.5 h-3.5 mr-1.5 text-[#EA6A1E]" />
                          {isProcessing
                            ? 'Vinculando...'
                            : construtorAtual
                              ? `Mover para ${construtora.nome}`
                              : `Vincular a ${construtora.nome}`}
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* RODAPÉ DO MODAL */}
          <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
            <span className="text-[11px]">
              As alterações são salvas automaticamente na tabela de obras e refletem de imediato no
              Portal da Construtora.
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs font-semibold"
            >
              Concluir / Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL SECUNDÁRIO: Mover Obra para Outra Construtora */}
      <Dialog
        open={Boolean(obraParaMover)}
        onOpenChange={(val) => {
          if (!val) setObraParaMover(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#002B49] flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-[#EA6A1E]" />
              Mover Obra para Outra Construtora
            </DialogTitle>
            <DialogDescription className="text-xs">
              Transfira a obra <strong className="text-slate-800">
                "{obraParaMover?.nome}"
              </strong>{' '}
              para outra construtora parceira. O Portal da nova construtora passará a exibir esta
              obra e seus equipamentos.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Selecione a Nova Construtora de Destino *
              </label>
              <Select value={destinoConstrutoraId} onValueChange={setDestinoConstrutoraId}>
                <SelectTrigger className="text-xs h-9">
                  <SelectValue placeholder="Selecione a construtora parceira..." />
                </SelectTrigger>
                <SelectContent>
                  {construtoras
                    .filter((c) => c.id !== construtora.id)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome} {c.cnpj ? `(${c.cnpj})` : ''}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Esta obra deixará de pertencer a <strong>{construtora.nome}</strong> e passará a
                pertencer à construtora selecionada acima.
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setObraParaMover(null)}
              disabled={movendoObra}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmarMover}
              disabled={!destinoConstrutoraId || movendoObra}
              className="bg-[#002B49] hover:bg-[#072433] text-white font-bold"
            >
              {movendoObra ? 'Movendo...' : 'Confirmar Transferência'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL FICHA DA OBRA DENTRO DO GERENCIADOR DE OBRAS */}
      <ModalFichaObra
        open={Boolean(obraParaFicha)}
        onOpenChange={(val) => {
          if (!val) setObraParaFicha(null)
        }}
        obra={obraParaFicha}
        onMover={(obra) => {
          setObraParaFicha(null)
          abrirModalMover(obra)
        }}
        onDesvincular={(obraId, nomeObra) => {
          handleDesvincular(obraId, nomeObra)
          setObraParaFicha(null)
        }}
        onObraExcluida={(obraId) => {
          setObraParaFicha(null)
          setSelecionadas((prev) => prev.filter((id) => id !== obraId))
        }}
        onObraAtualizada={(obraAtualizada) => {
          setObraParaFicha(obraAtualizada)
        }}
      />
    </>
  )
}
