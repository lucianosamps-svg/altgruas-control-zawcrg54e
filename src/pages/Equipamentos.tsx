import React, { useState, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search,
  Filter,
  Plus,
  Wrench,
  Building2,
  Clock,
  ArrowRight,
  SlidersHorizontal,
  ChevronRight,
  Shield,
  Layers,
  Factory,
  Trash2,
  Pencil,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import {
  TipoEquipamento,
  StatusEquipamento,
  Equipamento,
  Fabricante,
  TipoProprietarioEquipamento,
  Cliente,
} from '@/types/prontuario'
import { carregarClientes } from '@/services/clientesService'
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { ArrowUpDown, ChevronLeft, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'

export default function Equipamentos() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    equipamentos,
    obras,
    construtoras,
    fabricantes,
    alertasAtivos,
    adicionarEquipamento,
    atualizarEquipamento,
    removerEquipamento,
    adicionarObra,
    adicionarFabricante,
    removerFabricante,
  } = useApp()
  const { profile, canManageFleet, isAdminReal, perfilSimuladoAtivo } = useAuth()
  const podeExcluirEquipamento = isAdminReal && !perfilSimuladoAtivo

  // Modal de exclusão a partir da lista
  const [modalExcluirListaOpen, setModalExcluirListaOpen] = useState(false)
  const [equipamentoParaExcluir, setEquipamentoParaExcluir] = useState<Equipamento | null>(null)
  const [confirmacaoTextoLista, setConfirmacaoTextoLista] = useState('')
  const [excluindoLista, setExcluindoLista] = useState(false)

  // Filtros, Ordenação e Paginação (Itens 4, 5, 9 e 13)
  const [busca, setBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<string>('todos')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [filtroFabricante, setFiltroFabricante] = useState<string>('todos')
  const [sortField, setSortField] = useState<
    'numeroSerie' | 'modelo' | 'tipo' | 'status' | 'horasUso'
  >('numeroSerie')
  const [sortAsc, setSortAsc] = useState<boolean>(true)
  const [paginaAtual, setPaginaAtual] = useState<number>(1)
  const itensPorPagina = 10

  // Responsável logado
  const responsavelPadrao = profile?.nome || 'AltGruas Gestão'

  // Modal Gerenciar Fabricantes
  const [modalFabricantesOpen, setModalFabricantesOpen] = useState(false)
  const [nomeNovoFabModal, setNomeNovoFabModal] = useState('')
  const [salvandoFab, setSalvandoFab] = useState(false)

  // Modal Novo Equipamento / Edição rápida de cadastro / Edição Completa
  const [modalNovoOpen, setModalNovoOpen] = useState(false)
  const [salvandoEquipamento, setSalvandoEquipamento] = useState(false)
  const [equipamentoCompletandoCadastro, setEquipamentoCompletandoCadastro] =
    useState<Equipamento | null>(null)
  const [equipamentoEmEdicao, setEquipamentoEmEdicao] = useState<Equipamento | null>(null)
  const [novoNumeroSerie, setNovoNumeroSerie] = useState('')
  const [novoFabricante, setNovoFabricante] = useState('')
  const [novoModelo, setNovoModelo] = useState('')
  const [novoTipo, setNovoTipo] = useState<TipoEquipamento>('grua_torre_fixa')
  const [novaCapacidade, setNovaCapacidade] = useState('')
  const [novaAltura, setNovaAltura] = useState('')
  const [novoAno, setNovoAno] = useState(new Date().getFullYear())
  const [novoStatus, setNovoStatus] = useState<StatusEquipamento>('em_obra')
  const [novaObraId, setNovaObraId] = useState('')
  const [buscaObraSelect, setBuscaObraSelect] = useState('')
  const [novoResponsavel, setNovoResponsavel] = useState(responsavelPadrao)
  const [novoHorimetro, setNovoHorimetro] = useState(0)

  // Proprietário do equipamento (AltGruas / Construtora / Locadora)
  const [listaClientesUnificada, setListaClientesUnificada] = useState<Cliente[]>([])
  const [novoProprietarioTipo, setNovoProprietarioTipo] =
    useState<TipoProprietarioEquipamento>('altgruas')
  const [novoProprietarioClienteId, setNovoProprietarioClienteId] = useState<string>('')
  const [novoProprietarioNome, setNovoProprietarioNome] = useState<string>('AltGruas')

  // Carregar lista unificada de clientes (tabela clientes) para seleção de proprietário
  React.useEffect(() => {
    let montado = true
    carregarClientes()
      .then((cls) => {
        if (montado) setListaClientesUnificada(cls)
      })
      .catch((err) => console.error('Erro ao buscar clientes unificados:', err))
    return () => {
      montado = false
    }
  }, [])

  // Atualiza responsável padrão se profile carregar
  React.useEffect(() => {
    if (profile?.nome) {
      setNovoResponsavel(profile.nome)
    }
  }, [profile?.nome])

  // Função para abrir modal de edição total do equipamento
  const abrirModalEditarEquipamento = (eq: Equipamento) => {
    setEquipamentoCompletandoCadastro(null)
    setEquipamentoEmEdicao(eq)
    setNovoNumeroSerie(eq.numeroSerie || '')
    setNovoFabricante(eq.fabricante || '')
    setNovoModelo(eq.modelo || '')
    setNovoTipo(eq.tipo || 'grua_torre_fixa')
    setNovaCapacidade(eq.capacidadeCarga || '')
    setNovaAltura(eq.alturaMaxima || '')
    setNovoAno(eq.anoFabricacao || new Date().getFullYear())
    setNovoStatus(eq.status || 'em_obra')
    setNovaObraId(eq.obraId || '')
    setBuscaObraSelect('')
    setNovoResponsavel(eq.responsavelTecnico || profile?.nome || responsavelPadrao)
    setNovoHorimetro(eq.horasUso || 0)
    setMostrarCriarObraRapida(false)
    setNomeNovaObra('')
    setConstrutoraNovaObraId('')
    setClienteNovaObra('')
    setEnderecoNovaObra('')
    // Proprietário
    setNovoProprietarioTipo(eq.proprietarioTipo || 'altgruas')
    setNovoProprietarioClienteId(eq.proprietarioClienteId || '')
    setNovoProprietarioNome(eq.proprietarioNome || 'AltGruas')
    setModalNovoOpen(true)
  }

  // Monitora searchParam ?editar=<id> vindo por exemplo de EquipamentoDetalhe
  React.useEffect(() => {
    const idParaEditar = searchParams.get('editar')
    if (idParaEditar && equipamentos.length > 0 && canManageFleet) {
      const eqAlvo = equipamentos.find((e) => e.id === idParaEditar)
      if (eqAlvo) {
        abrirModalEditarEquipamento(eqAlvo)
        const novoParams = new URLSearchParams(searchParams)
        novoParams.delete('editar')
        setSearchParams(novoParams, { replace: true })
      }
    }
  }, [searchParams, equipamentos, canManageFleet, setSearchParams])

  // Função central para abrir o modal de novo equipamento limpo
  const abrirModalNovoEquipamento = () => {
    setEquipamentoCompletandoCadastro(null)
    setEquipamentoEmEdicao(null)
    setNovoNumeroSerie('')
    setNovoFabricante('')
    setNovoModelo('')
    setNovoTipo('grua_torre_fixa')
    setNovaCapacidade('')
    setNovaAltura('')
    setNovoAno(new Date().getFullYear())
    setNovoStatus('em_obra')
    setNovaObraId('')
    setBuscaObraSelect('')
    setNovoResponsavel(profile?.nome || responsavelPadrao)
    setNovoHorimetro(0)
    setMostrarCriarObraRapida(false)
    setNomeNovaObra('')
    setConstrutoraNovaObraId('')
    setClienteNovaObra('')
    setEnderecoNovaObra('')
    setNovoProprietarioTipo('altgruas')
    setNovoProprietarioClienteId('')
    setNovoProprietarioNome('AltGruas')
    setModalNovoOpen(true)
  }

  // Criar novo fabricante rápido no modal de equipamento
  const [mostrarCriarFabRapido, setMostrarCriarFabRapido] = useState(false)
  const [nomeFabRapido, setNomeFabRapido] = useState('')

  // Criar nova obra rápida no modal
  const [mostrarCriarObraRapida, setMostrarCriarObraRapida] = useState(false)
  const [nomeNovaObra, setNomeNovaObra] = useState('')
  const [construtoraNovaObraId, setConstrutoraNovaObraId] = useState('')
  const [clienteNovaObra, setClienteNovaObra] = useState('')
  const [enderecoNovaObra, setEnderecoNovaObra] = useState('')

  // Lista consolidada de fabricantes (tabela fabricantes + fabricantes históricos)
  const listaFabricantes = useMemo(() => {
    const set = new Set<string>()
    fabricantes.forEach((f) => {
      if (f.nome && f.nome.trim()) set.add(f.nome.trim())
    })
    equipamentos.forEach((e) => {
      if (e.fabricante && e.fabricante.trim()) set.add(e.fabricante.trim())
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [fabricantes, equipamentos])

  // Submissão do novo fabricante dentro do modal de gerenciamento
  const handleCriarFabricanteModal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nomeNovoFabModal.trim()) {
      toast.error('Informe o nome do fabricante')
      return
    }
    setSalvandoFab(true)
    try {
      const criado = await adicionarFabricante(nomeNovoFabModal.trim())
      if (criado) {
        toast.success(`Fabricante "${criado.nome}" cadastrado com sucesso!`)
        setNomeNovoFabModal('')
      } else {
        toast.error('Não foi possível salvar o fabricante')
      }
    } finally {
      setSalvandoFab(false)
    }
  }

  // Ação de criar fabricante rápido na hora dentro do cadastro de equipamento
  const handleCriarFabricanteRapido = async () => {
    if (!nomeFabRapido.trim()) {
      toast.error('Informe o nome do fabricante')
      return
    }
    const nomeLimpo = nomeFabRapido.trim()
    const criado = await adicionarFabricante(nomeLimpo)
    if (criado) {
      setNovoFabricante(criado.nome)
      setNomeFabRapido('')
      setMostrarCriarFabRapido(false)
      toast.success(`Fabricante "${criado.nome}" adicionado e selecionado!`)
    }
  }

  const handleExcluirFabricante = async (fab: Fabricante) => {
    const emUso = equipamentos.some((eq) => eq.fabricante.toLowerCase() === fab.nome.toLowerCase())
    if (emUso) {
      toast.error(
        `Não é possível excluir: existem equipamentos da frota com o fabricante "${fab.nome}".`,
      )
      return
    }
    const ok = await removerFabricante(fab.id)
    if (ok) {
      toast.success(`Fabricante "${fab.nome}" removido.`)
    } else {
      toast.error('Erro ao remover fabricante')
    }
  }

  // Mapa de obras
  const obrasMap = useMemo(() => new Map(obras.map((o) => [o.id, o])), [obras])

  // Filtragem e Ordenação com suporte a escala (Item 13)
  const equipamentosFiltrados = useMemo(() => {
    const filtrados = equipamentos.filter((eq) => {
      const matchBusca =
        !busca.trim() ||
        eq.numeroSerie.toLowerCase().includes(busca.toLowerCase()) ||
        eq.modelo.toLowerCase().includes(busca.toLowerCase()) ||
        eq.fabricante.toLowerCase().includes(busca.toLowerCase())

      const matchTipo = filtroTipo === 'todos' || eq.tipo === filtroTipo
      const matchStatus = filtroStatus === 'todos' || eq.status === filtroStatus
      const matchFabricante = filtroFabricante === 'todos' || eq.fabricante === filtroFabricante

      return matchBusca && matchTipo && matchStatus && matchFabricante
    })

    return filtrados.sort((a, b) => {
      let comp = 0
      if (sortField === 'horasUso') {
        comp = (a.horasUso || 0) - (b.horasUso || 0)
      } else {
        const valA = (a[sortField] || '').toString().toLowerCase()
        const valB = (b[sortField] || '').toString().toLowerCase()
        comp = valA.localeCompare(valB)
      }
      return sortAsc ? comp : -comp
    })
  }, [equipamentos, busca, filtroTipo, filtroStatus, filtroFabricante, sortField, sortAsc])

  // Paginação
  const totalPaginas = Math.max(1, Math.ceil(equipamentosFiltrados.length / itensPorPagina))
  const equipamentosPaginados = useMemo(() => {
    const inicio = (paginaAtual - 1) * itensPorPagina
    return equipamentosFiltrados.slice(inicio, inicio + itensPorPagina)
  }, [equipamentosFiltrados, paginaAtual, itensPorPagina])

  const toggleSort = (campo: 'numeroSerie' | 'modelo' | 'tipo' | 'status' | 'horasUso') => {
    if (sortField === campo) {
      setSortAsc(!sortAsc)
    } else {
      setSortField(campo)
      setSortAsc(true)
    }
  }

  // Verifica se o número de série é provisório/placeholder "VERIFICAR"
  const isSerieIncompleta = (serie?: string) => {
    if (!serie || serie.trim() === '') return true
    const s = serie.trim().toUpperCase()
    return s.includes('VERIFICAR') || s === 'S/N' || s === 'PENDENTE'
  }

  // Helpers de badges e estilo
  const getTipoBadge = (tipo: TipoEquipamento) => {
    switch (tipo) {
      case 'grua_torre_fixa':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0F4C5C]/15 text-[#0F4C5C] border border-[#0F4C5C]/30">
            Grua Torre Fixa
          </span>
        )
      case 'grua_ascensional':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#2A9D8F]/15 text-[#2A9D8F] border border-[#2A9D8F]/30">
            Grua Ascensional
          </span>
        )
      case 'elevador_cremalheira':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F4A261]/20 text-[#C46A25] border border-[#F4A261]/40">
            Elevador Cremalheira
          </span>
        )
    }
  }

  const getStatusBadge = (status: StatusEquipamento) => {
    switch (status) {
      case 'em_obra':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border border-emerald-300 font-semibold text-[11px]">
            Em Obra
          </Badge>
        )
      case 'em_manutencao':
        return (
          <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border border-amber-300 font-semibold text-[11px]">
            Em Manutenção
          </Badge>
        )
      case 'parado':
        return (
          <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 border border-slate-300 font-semibold text-[11px]">
            Parado no Pátio
          </Badge>
        )
      case 'desmobilizado':
        return (
          <Badge className="bg-gray-100 text-gray-500 hover:bg-gray-100 border border-gray-300 font-semibold text-[11px]">
            Desmobilizado
          </Badge>
        )
    }
  }

  // Alerta pendente por equipamento
  const getAlertaEquipamento = (eqId: string) => {
    return alertasAtivos.find((a) => a.equipamentoId === eqId)
  }

  // Submissão do novo equipamento
  const handleCriarEquipamento = async () => {
    if (!novoNumeroSerie.trim() || !novoFabricante.trim() || !novoModelo.trim()) {
      toast.error('Preencha os campos obrigatórios (Série, Fabricante e Modelo)')
      return
    }

    setSalvandoEquipamento(true)
    try {
      let finalObraId = novaObraId

      // Se criou obra rápida
      if (mostrarCriarObraRapida && nomeNovaObra.trim()) {
        const constrAlvo = construtoras.find((c) => c.id === construtoraNovaObraId)
        const nomeClienteFinal = constrAlvo
          ? constrAlvo.nome
          : clienteNovaObra.trim() || 'Cliente Não Informado'
        const novaObra = await adicionarObra({
          nome: nomeNovaObra.trim(),
          cliente: nomeClienteFinal,
          construtoraId: construtoraNovaObraId || undefined,
          endereco: enderecoNovaObra.trim() || 'Endereço a definir',
          contato: constrAlvo?.telefone || '(11) 90000-0000',
          responsavelTecnico: novoResponsavel.trim() || responsavelPadrao,
          dataInicio: new Date().toISOString().split('T')[0],
        })
        finalObraId = novaObra.id
      }

      if (equipamentoEmEdicao) {
        // Modo edição completa de equipamento já existente
        const atualizadoPayload: Partial<Equipamento> = {
          numeroSerie: novoNumeroSerie.trim().toUpperCase(),
          fabricante: novoFabricante.trim(),
          modelo: novoModelo.trim(),
          tipo: novoTipo,
          capacidadeCarga: novaCapacidade.trim() || '5.000 kg',
          alturaMaxima: novaAltura.trim() || '40 m',
          anoFabricacao: Number(novoAno) || new Date().getFullYear(),
          status: novoStatus,
          obraId: finalObraId || '',
          responsavelTecnico: novoResponsavel.trim() || responsavelPadrao,
          horasUso: Number(novoHorimetro) || 0,
          proprietarioTipo: novoProprietarioTipo,
          proprietarioClienteId:
            novoProprietarioTipo === 'altgruas'
              ? undefined
              : novoProprietarioClienteId || undefined,
          proprietarioNome:
            novoProprietarioTipo === 'altgruas' ? 'AltGruas' : novoProprietarioNome || 'AltGruas',
        }

        await atualizarEquipamento(equipamentoEmEdicao.id, atualizadoPayload)

        toast.success('Dados do equipamento atualizados com sucesso!', {
          description: `${atualizadoPayload.fabricante} ${atualizadoPayload.modelo} (Série ${atualizadoPayload.numeroSerie}) salvo com sucesso.`,
        })
        setEquipamentoEmEdicao(null)
      } else if (equipamentoCompletandoCadastro) {
        // Atualiza o existente mantendo id
        const atualizadoPayload: Partial<Equipamento> = {
          numeroSerie: novoNumeroSerie.trim().toUpperCase(),
          fabricante: novoFabricante.trim(),
          modelo: novoModelo.trim(),
          tipo: novoTipo,
          capacidadeCarga: novaCapacidade.trim() || '5.000 kg',
          alturaMaxima: novaAltura.trim() || '40 m',
          anoFabricacao: Number(novoAno) || new Date().getFullYear(),
          status: novoStatus,
          obraId: finalObraId || '',
          responsavelTecnico: novoResponsavel.trim() || responsavelPadrao,
          horasUso: Number(novoHorimetro) || 0,
          proprietarioTipo: novoProprietarioTipo,
          proprietarioClienteId:
            novoProprietarioTipo === 'altgruas'
              ? undefined
              : novoProprietarioClienteId || undefined,
          proprietarioNome:
            novoProprietarioTipo === 'altgruas' ? 'AltGruas' : novoProprietarioNome || 'AltGruas',
        }

        await atualizarEquipamento(equipamentoCompletandoCadastro.id, atualizadoPayload)

        toast.success('Cadastro do equipamento atualizado com sucesso!', {
          description: `Série ${atualizadoPayload.numeroSerie} confirmada para ${atualizadoPayload.modelo}.`,
        })
        setEquipamentoCompletandoCadastro(null)
      } else {
        // Verificação da Política de Uso: se a obra pertencer a construtora em Demonstração
        if (finalObraId) {
          const obraAlvo = obras.find((o) => o.id === finalObraId)
          if (obraAlvo?.construtoraId) {
            const constrAlvo = construtoras.find((c) => c.id === obraAlvo.construtoraId)
            if (constrAlvo && !constrAlvo.clienteBase && !constrAlvo.clienteNero) {
              // Demonstração: verificar limite de 1 equipamento
              const eqsObraDestaConstr = equipamentos.filter((eq) => {
                const o = obras.find((ob) => ob.id === eq.obraId)
                return o?.construtoraId === constrAlvo.id
              })
              if (eqsObraDestaConstr.length >= 1) {
                toast.error(
                  'Modo Demonstração: sua conta permite cadastrar 1 equipamento. Contrate um serviço da Fator 4/AltGruas ou um pacote NeRo para liberar a frota completa — fale com o Plantão de Atendimento AltGruas: (47) 99675-5038 · suporte@altgruas.com.br',
                  { duration: 8000 },
                )
                return
              }
            }
          }
        }

        const criado = await adicionarEquipamento({
          numeroSerie: novoNumeroSerie.trim().toUpperCase(),
          fabricante: novoFabricante.trim(),
          modelo: novoModelo.trim(),
          tipo: novoTipo,
          capacidadeCarga: novaCapacidade.trim() || '5.000 kg',
          alturaMaxima: novaAltura.trim() || '40 m',
          anoFabricacao: Number(novoAno) || new Date().getFullYear(),
          status: novoStatus,
          obraId: finalObraId || '',
          responsavelTecnico: novoResponsavel.trim() || responsavelPadrao || 'AltGruas Gestão',
          horasUso: Number(novoHorimetro) || 0,
          proprietarioTipo: novoProprietarioTipo,
          proprietarioClienteId:
            novoProprietarioTipo === 'altgruas'
              ? undefined
              : novoProprietarioClienteId || undefined,
          proprietarioNome:
            novoProprietarioTipo === 'altgruas' ? 'AltGruas' : novoProprietarioNome || 'AltGruas',
        })

        toast.success('Equipamento cadastrado com sucesso!', {
          description: `${criado.fabricante} ${criado.modelo} adicionado à frota.`,
        })
      }

      setModalNovoOpen(false)
      // Limpar formulário
      setNovoNumeroSerie('')
      setNovoFabricante('')
      setNovoModelo('')
      setNovaCapacidade('')
      setNovaAltura('')
      setNovoHorimetro(0)
      setNovaObraId('')
      setBuscaObraSelect('')
      setMostrarCriarObraRapida(false)
      setNomeNovaObra('')
      setConstrutoraNovaObraId('')
      setClienteNovaObra('')
      setEnderecoNovaObra('')
      setNovoProprietarioTipo('altgruas')
      setNovoProprietarioClienteId('')
      setNovoProprietarioNome('AltGruas')
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar equipamento')
    } finally {
      setSalvandoEquipamento(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="w-6 h-6 text-[#004A99]" />
            <h2 className="text-xl md:text-2xl font-black uppercase text-[#1A1A1A] tracking-tight">
              EQUIPAMENTOS
            </h2>
          </div>
          <p className="text-xs md:text-sm text-slate-500">
            {equipamentos.length} gruas e elevadores de cremalheira com proprietário, localização
            atual e prontuário digital
          </p>
        </div>

        {canManageFleet && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Button
              onClick={() => setModalFabricantesOpen(true)}
              variant="outline"
              className="border-slate-300 text-[#0F4C5C] hover:bg-slate-50 font-semibold shadow-sm"
            >
              <Factory className="w-4 h-4 mr-1.5 text-[#FF8C42]" />
              Fabricantes
            </Button>
            <Button
              onClick={abrirModalNovoEquipamento}
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold shadow-md"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Novo Equipamento
            </Button>
          </div>
        )}
      </div>

      {/* BARRA DE FILTROS COMBINÁVEIS */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Busca por texto */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Série, modelo ou fabricante..."
              className="pl-9 h-9 text-xs"
            />
          </div>

          {/* Filtro Tipo */}
          <div>
            <Select value={filtroTipo} onValueChange={setFiltroTipo}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Tipo de Equipamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                <SelectItem value="grua_torre_fixa">Grua Torre Fixa</SelectItem>
                <SelectItem value="grua_ascensional">Grua Ascensional</SelectItem>
                <SelectItem value="elevador_cremalheira">Elevador Cremalheira</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Filtro Status */}
          <div>
            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Status da Frota" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="em_obra">Em Obra</SelectItem>
                <SelectItem value="em_manutencao">Em Manutenção</SelectItem>
                <SelectItem value="parado">Parado no Pátio</SelectItem>
                <SelectItem value="desmobilizado">Desmobilizado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Filtro Fabricante */}
          <div>
            <Select value={filtroFabricante} onValueChange={setFiltroFabricante}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Fabricante" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os fabricantes</SelectItem>
                {listaFabricantes.map((fab) => (
                  <SelectItem key={fab} value={fab}>
                    {fab}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Resumo da busca ativa */}
        {(busca ||
          filtroTipo !== 'todos' ||
          filtroStatus !== 'todos' ||
          filtroFabricante !== 'todos') && (
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
            <span>
              Exibindo <strong>{equipamentosFiltrados.length}</strong> de {equipamentos.length}{' '}
              equipamentos
            </span>
            <button
              onClick={() => {
                setBusca('')
                setFiltroTipo('todos')
                setFiltroStatus('todos')
                setFiltroFabricante('todos')
              }}
              className="text-[#FF8C42] hover:underline font-semibold"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      {/* VISUALIZAÇÃO: TABELA DESKTOP / CARDS NO MOBILE */}

      {/* Desktop (≥641px) — Com Ordenação por Colunas, Tooltips e Paginação (Itens 4, 5, 9, 13) */}
      <TooltipProvider>
        <div className="hidden sm:block bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th
                    onClick={() => toggleSort('numeroSerie')}
                    className="py-3.5 px-6 cursor-pointer hover:bg-slate-100 transition-colors select-none min-w-[140px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Nº de Série</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('modelo')}
                    className="py-3.5 px-6 cursor-pointer hover:bg-slate-100 transition-colors select-none min-w-[180px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Fabricante / Modelo</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('tipo')}
                    className="py-3.5 px-6 cursor-pointer hover:bg-slate-100 transition-colors select-none min-w-[140px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Tipo</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th
                    onClick={() => toggleSort('status')}
                    className="py-3.5 px-6 cursor-pointer hover:bg-slate-100 transition-colors select-none min-w-[120px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Status</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-3.5 px-6 min-w-[180px]">Obra Atual</th>
                  <th
                    onClick={() => toggleSort('horasUso')}
                    className="py-3.5 px-6 cursor-pointer hover:bg-slate-100 transition-colors select-none min-w-[120px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Horímetro</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="py-3.5 px-6 min-w-[170px]">Próxima Pendência</th>
                  <th className="py-3.5 px-6 text-right min-w-[110px]">Ficha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {equipamentos.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center">
                      <div className="max-w-sm mx-auto space-y-3">
                        <div className="w-12 h-12 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mx-auto">
                          <Wrench className="w-6 h-6" />
                        </div>
                        <h4 className="text-base font-bold text-slate-800">
                          {canManageFleet
                            ? 'Nenhum equipamento ainda. Cadastre o primeiro para gerar o QR Code.'
                            : 'Nenhum equipamento cadastrado na frota'}
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {canManageFleet
                            ? 'Sua frota está atualmente vazia. Comece cadastrando seu primeiro equipamento.'
                            : 'A frota está vazia ou os equipamentos ainda estão sendo disponibilizados pela administração.'}
                        </p>
                        {canManageFleet && (
                          <Button
                            onClick={abrirModalNovoEquipamento}
                            className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs"
                          >
                            <Plus className="w-4 h-4 mr-1.5" /> Cadastro de equipamento
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : equipamentosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      Nenhum equipamento encontrado com os filtros aplicados.
                    </td>
                  </tr>
                ) : (
                  equipamentosPaginados.map((eq) => {
                    const obra = obrasMap.get(eq.obraId)
                    const alerta = getAlertaEquipamento(eq.id)
                    const temSerieIncompleta = isSerieIncompleta(eq.numeroSerie)
                    const horimetroZerado = !eq.horasUso || eq.horasUso === 0

                    return (
                      <tr
                        key={eq.id}
                        onClick={() => navigate(`/equipamentos/${eq.id}`)}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                      >
                        {/* Nº DE SÉRIE — Item 5: VERIFICAR vira badge Cadastro Incompleto com ação direta (apenas quem gerencia frota pode completar) */}
                        <td className="py-3.5 px-6">
                          {temSerieIncompleta ? (
                            <div
                              onClick={(e) => {
                                e.stopPropagation()
                                if (!canManageFleet) return
                                setEquipamentoEmEdicao(null)
                                setEquipamentoCompletandoCadastro(eq)
                                setNovoNumeroSerie('')
                                setNovoFabricante(eq.fabricante)
                                setNovoModelo(eq.modelo)
                                setNovoTipo(eq.tipo)
                                setNovaCapacidade(eq.capacidadeCarga)
                                setNovaAltura(eq.alturaMaxima)
                                setNovoAno(eq.anoFabricacao || new Date().getFullYear())
                                setNovoHorimetro(eq.horasUso)
                                setNovoStatus(eq.status)
                                setNovaObraId(eq.obraId || '')
                                setBuscaObraSelect('')
                                setNovoResponsavel(
                                  eq.responsavelTecnico || profile?.nome || responsavelPadrao,
                                )
                                setMostrarCriarObraRapida(false)
                                setModalNovoOpen(true)
                              }}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-100 ${
                                canManageFleet
                                  ? 'hover:bg-amber-200 cursor-pointer'
                                  : 'cursor-default'
                              } text-amber-900 border border-amber-300 font-bold text-[11px] transition-colors`}
                              title={
                                canManageFleet
                                  ? 'Clique para completar o número de série deste equipamento'
                                  : 'Cadastro incompleto'
                              }
                            >
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                              <span>Cadastro incompleto</span>
                            </div>
                          ) : (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="font-mono font-bold text-slate-900 group-hover:text-[#0F4C5C] truncate max-w-[130px] block">
                                  {eq.numeroSerie}
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="font-mono text-xs">{eq.numeroSerie}</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </td>

                        {/* FABRICANTE / MODELO — Item 4: Tooltip no hover */}
                        <td className="py-3.5 px-6 max-w-[220px]">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="truncate">
                                <span className="font-bold text-slate-900 block truncate">
                                  {eq.modelo}
                                </span>
                                <span className="text-[11px] text-slate-500 truncate block">
                                  {eq.fabricante}
                                </span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs font-semibold">
                                {eq.fabricante} — {eq.modelo}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </td>

                        <td className="py-3.5 px-6">{getTipoBadge(eq.tipo)}</td>
                        <td className="py-3.5 px-6">{getStatusBadge(eq.status)}</td>

                        {/* OBRA ATUAL — Item 4: Tooltip para textos longos de cliente/obra */}
                        <td className="py-3.5 px-6 max-w-[200px]">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="font-medium text-slate-800 truncate block">
                                {obra ? `${obra.nome} (${obra.cliente})` : 'Pátio AltGruas'}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs">
                                Obra: {obra?.nome || 'Pátio AltGruas'}
                                <br />
                                Cliente: {obra?.cliente || 'Interno'}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </td>

                        {/* HORÍMETRO — Item 9: 0h sinalizado como pendência com badge amarelo */}
                        <td className="py-3.5 px-6">
                          {horimetroZerado ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="inline-flex items-center gap-1 font-bold text-[11px] px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                                  <Clock className="w-3 h-3 text-amber-700" />
                                  0h (pendente)
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="text-xs">Horímetro ainda não informado no sistema.</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="font-semibold text-slate-800">{eq.horasUso}h</span>
                          )}
                        </td>

                        <td className="py-3.5 px-6">
                          {alerta ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex items-center gap-1.5 truncate max-w-[170px]">
                                  <span
                                    className={`w-2 h-2 rounded-full shrink-0 ${
                                      alerta.gravidade === 'critico'
                                        ? 'bg-[#E76F51] animate-ping'
                                        : alerta.gravidade === 'atencao'
                                          ? 'bg-[#F4A261]'
                                          : 'bg-blue-400'
                                    }`}
                                  />
                                  <span className="text-[11px] font-semibold text-slate-700 truncate">
                                    {alerta.titulo}
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="text-xs font-semibold">{alerta.titulo}</p>
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                              ✓ Regular
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-6 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {canManageFleet && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  abrirModalEditarEquipamento(eq)
                                }}
                                className="h-8 px-2 text-slate-600 hover:text-[#004A99] hover:bg-slate-100 text-xs font-semibold"
                                title="Editar dados do equipamento"
                              >
                                <Pencil className="w-3.5 h-3.5 mr-1" />
                                <span>Editar</span>
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                navigate(`/equipamentos/${eq.id}`)
                              }}
                              className="h-8 text-[#0F4C5C] hover:bg-slate-200 text-xs font-semibold"
                            >
                              Ficha técnica <ChevronRight className="w-4 h-4 ml-0.5" />
                            </Button>
                            {podeExcluirEquipamento && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setEquipamentoParaExcluir(eq)
                                  setConfirmacaoTextoLista('')
                                  setModalExcluirListaOpen(true)
                                }}
                                className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                title="Excluir equipamento (Apenas Administrador)"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Paginação Desktop (Item 13 - Teste de Escala) */}
          {equipamentosFiltrados.length > itensPorPagina && (
            <div className="p-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
              <span>
                Exibindo {(paginaAtual - 1) * itensPorPagina + 1} a{' '}
                {Math.min(paginaAtual * itensPorPagina, equipamentosFiltrados.length)} de{' '}
                {equipamentosFiltrados.length} equipamentos
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPaginaAtual((p) => Math.max(1, p - 1))}
                  disabled={paginaAtual === 1}
                  className="h-8 px-2 text-xs"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Anterior
                </Button>
                <span className="text-xs font-semibold px-2">
                  Página {paginaAtual} de {totalPaginas}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPaginaAtual((p) => Math.min(totalPaginas, p + 1))}
                  disabled={paginaAtual === totalPaginas}
                  className="h-8 px-2 text-xs"
                >
                  Próxima <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </TooltipProvider>

      {/* Mobile Cards (≤640px) */}
      <div className="sm:hidden space-y-3">
        {equipamentos.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3 shadow-sm">
            <div className="w-10 h-10 rounded-full bg-[#004A99]/10 text-[#004A99] flex items-center justify-center mx-auto">
              <Wrench className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              {canManageFleet
                ? 'Nenhum equipamento ainda. Cadastre o primeiro para gerar o QR Code.'
                : 'Nenhum equipamento cadastrado na frota'}
            </h4>
            <p className="text-xs text-slate-500">
              {canManageFleet
                ? 'Sua frota está atualmente vazia. Cadastre seu primeiro equipamento para gerar a etiqueta.'
                : 'A frota está vazia ou os equipamentos ainda estão sendo disponibilizados pela administração.'}
            </p>
            {canManageFleet && (
              <Button
                onClick={() => setModalNovoOpen(true)}
                size="sm"
                className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs w-full"
              >
                <Plus className="w-4 h-4 mr-1.5" /> Cadastro de equipamento
              </Button>
            )}
          </div>
        ) : equipamentosFiltrados.length === 0 ? (
          <div className="bg-white p-8 rounded-xl text-center text-slate-400 text-xs">
            Nenhum equipamento encontrado com os filtros aplicados.
          </div>
        ) : (
          equipamentosFiltrados.map((eq) => {
            const obra = obrasMap.get(eq.obraId)
            const alerta = getAlertaEquipamento(eq.id)

            return (
              <div
                key={eq.id}
                onClick={() => navigate(`/equipamentos/${eq.id}`)}
                className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm active:bg-slate-50 transition-colors space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2 py-0.5 rounded">
                      {eq.numeroSerie}
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm mt-1">
                      {eq.fabricante} {eq.modelo}
                    </h3>
                  </div>
                  {getStatusBadge(eq.status)}
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {getTipoBadge(eq.tipo)}
                  <span className="text-slate-600 font-semibold bg-slate-100 px-2 py-0.5 rounded-full text-[11px]">
                    {eq.horasUso} horas
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span className="truncate max-w-[180px]">
                    📍 {obra ? obra.nome : 'Pátio Central'}
                  </span>
                  <div className="flex items-center gap-2">
                    {canManageFleet && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          abrirModalEditarEquipamento(eq)
                        }}
                        className="text-xs text-[#004A99] hover:text-[#003875] font-bold flex items-center gap-1 p-1 rounded hover:bg-blue-50"
                        title="Editar equipamento"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Editar
                      </button>
                    )}
                    {podeExcluirEquipamento && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEquipamentoParaExcluir(eq)
                          setConfirmacaoTextoLista('')
                          setModalExcluirListaOpen(true)
                        }}
                        className="text-xs text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 p-1 rounded hover:bg-rose-50"
                        title="Excluir equipamento"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Excluir
                      </button>
                    )}
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        navigate(`/equipamentos/${eq.id}`)
                      }}
                      className="text-[#FF8C42] font-bold flex items-center cursor-pointer"
                    >
                      Ver ficha <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>

                {alerta && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 p-2 rounded-lg text-xs font-medium flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#E76F51] shrink-0" />
                    <span className="truncate">{alerta.titulo}</span>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* MODAL NOVO / EDITAR EQUIPAMENTO */}
      <Dialog
        open={modalNovoOpen}
        onOpenChange={(aberto) => {
          setModalNovoOpen(aberto)
          if (!aberto) {
            setEquipamentoEmEdicao(null)
            setEquipamentoCompletandoCadastro(null)
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#0F4C5C] flex items-center gap-2">
              {equipamentoEmEdicao ? (
                <>
                  <Pencil className="w-5 h-5 text-[#FF8C42]" />
                  Editar Equipamento
                </>
              ) : equipamentoCompletandoCadastro ? (
                <>
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  Completar Cadastro de Equipamento
                </>
              ) : (
                <>
                  <Wrench className="w-5 h-5 text-[#FF8C42]" />
                  Cadastrar Novo Equipamento
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {equipamentoEmEdicao
                ? 'Atualize os dados técnicos, horímetro e alocação da máquina na frota.'
                : 'Insira as informações técnicas para abertura da ficha técnica e apoio à organização de controles conforme NR-18/NR-35.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Nº de Série *</Label>
                <Input
                  value={novoNumeroSerie}
                  onChange={(e) => setNovoNumeroSerie(e.target.value)}
                  placeholder="Ex: LHB-2024-991"
                  className="mt-1 uppercase text-xs"
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold text-slate-700">Fabricante *</Label>
                  <button
                    type="button"
                    onClick={() => setMostrarCriarFabRapido((v) => !v)}
                    className="text-[11px] text-[#FF8C42] hover:underline font-semibold"
                  >
                    {mostrarCriarFabRapido ? '« Selecionar' : '+ Novo'}
                  </button>
                </div>
                {!mostrarCriarFabRapido ? (
                  <select
                    value={novoFabricante}
                    onChange={(e) => setNovoFabricante(e.target.value)}
                    className="mt-1 w-full h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-xs shadow-sm focus:border-[#0F4C5C] focus:outline-none"
                  >
                    <option value="">Selecione o fabricante...</option>
                    {listaFabricantes.map((fab) => (
                      <option key={fab} value={fab}>
                        {fab}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex gap-1.5 mt-1">
                    <Input
                      value={nomeFabRapido}
                      onChange={(e) => setNomeFabRapido(e.target.value)}
                      placeholder="Nome do novo fabricante"
                      className="text-xs h-9"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleCriarFabricanteRapido}
                      className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs px-2.5 h-9 shrink-0"
                    >
                      Criar
                    </Button>
                  </div>
                )}
              </div>
              <div>
                <Label className="text-xs font-semibold text-slate-700">Modelo *</Label>
                <Input
                  value={novoModelo}
                  onChange={(e) => setNovoModelo(e.target.value)}
                  placeholder="Ex: 110 EC-B / MDT 219"
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Tipo de Equipamento</Label>
                <Select value={novoTipo} onValueChange={(v: TipoEquipamento) => setNovoTipo(v)}>
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="grua_torre_fixa">Grua Torre Fixa</SelectItem>
                    <SelectItem value="grua_ascensional">Grua Ascensional</SelectItem>
                    <SelectItem value="elevador_cremalheira">Elevador Cremalheira</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Status Inicial</Label>
                <Select
                  value={novoStatus}
                  onValueChange={(v: StatusEquipamento) => setNovoStatus(v)}
                >
                  <SelectTrigger className="mt-1 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="em_obra">Em Obra</SelectItem>
                    <SelectItem value="em_manutencao">Em Manutenção</SelectItem>
                    <SelectItem value="parado">Parado no Pátio</SelectItem>
                    <SelectItem value="desmobilizado">Desmobilizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">
                  Horímetro Inicial (h)
                </Label>
                <Input
                  type="number"
                  value={novoHorimetro}
                  onChange={(e) => setNovoHorimetro(Number(e.target.value))}
                  placeholder="0"
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Capacidade de Carga</Label>
                <Input
                  value={novaCapacidade}
                  onChange={(e) => setNovaCapacidade(e.target.value)}
                  placeholder="Ex: 6.000 kg"
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold text-slate-700">Altura Máxima</Label>
                <Input
                  value={novaAltura}
                  onChange={(e) => setNovaAltura(e.target.value)}
                  placeholder="Ex: 48,5 m"
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs font-semibold text-slate-700">Ano Fabricação</Label>
                <Input
                  type="number"
                  value={novoAno}
                  onChange={(e) => setNovoAno(Number(e.target.value))}
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            {/* Proprietário do Equipamento (AltGruas / Construtora / Locadora) */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div>
                <Label className="text-xs font-semibold text-slate-800">
                  Proprietário do Equipamento *
                </Label>
                <p className="text-[11px] text-slate-500">
                  Define a propriedade da máquina: AltGruas (próprio), Construtora ou Locadora
                  parceira
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-[11px] font-semibold text-slate-700">
                    Tipo de Proprietário
                  </Label>
                  <Select
                    value={novoProprietarioTipo}
                    onValueChange={(v: TipoProprietarioEquipamento) => {
                      setNovoProprietarioTipo(v)
                      if (v === 'altgruas') {
                        setNovoProprietarioClienteId('')
                        setNovoProprietarioNome('AltGruas')
                      } else {
                        // Reseta ou pré-seleciona
                        setNovoProprietarioClienteId('')
                        setNovoProprietarioNome('')
                      }
                    }}
                  >
                    <SelectTrigger className="mt-1 text-xs bg-white">
                      <SelectValue placeholder="Selecione o tipo..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="altgruas">AltGruas (Frota Própria)</SelectItem>
                      <SelectItem value="construtora">Construtora</SelectItem>
                      <SelectItem value="locadora">Locadora</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {novoProprietarioTipo !== 'altgruas' && (
                  <div>
                    <Label className="text-[11px] font-semibold text-slate-700">
                      Empresa Proprietária (
                      {novoProprietarioTipo === 'locadora' ? 'Locadora' : 'Construtora'}) *
                    </Label>
                    <select
                      value={novoProprietarioClienteId}
                      onChange={(e) => {
                        const val = e.target.value
                        setNovoProprietarioClienteId(val)
                        const c = listaClientesUnificada.find((item) => item.id === val)
                        if (c) {
                          setNovoProprietarioNome(c.nomeFantasia || c.razaoSocial)
                        } else {
                          setNovoProprietarioNome('')
                        }
                      }}
                      className="mt-1 w-full h-9 rounded-md border border-slate-300 bg-white px-3 py-1 text-xs shadow-xs focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C] focus:outline-none"
                    >
                      <option value="">
                        Selecione{' '}
                        {novoProprietarioTipo === 'locadora' ? 'a locadora...' : 'a construtora...'}
                      </option>
                      {listaClientesUnificada
                        .filter((c) => c.tipo === novoProprietarioTipo)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nomeFantasia || c.razaoSocial} {c.cnpj ? `(${c.cnpj})` : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              {novoProprietarioTipo !== 'altgruas' && novoProprietarioNome && (
                <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200">
                  <strong>Proprietário Selecionado:</strong> {novoProprietarioNome}
                </div>
              )}
            </div>

            {/* Obra Atual com opção de criar rápida */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs font-semibold text-slate-800">Alocação em Obra</Label>
                  <p className="text-[11px] text-slate-500">
                    Selecione uma obra existente ou crie uma nova na hora
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMostrarCriarObraRapida((prev) => !prev)
                    if (!mostrarCriarObraRapida) {
                      setNovaObraId('')
                    }
                  }}
                  className="text-xs text-[#FF8C42] hover:underline font-semibold"
                >
                  {mostrarCriarObraRapida
                    ? '« Escolher obra existente'
                    : '+ Criar nova obra rapidamente'}
                </button>
              </div>

              {!mostrarCriarObraRapida ? (
                <div className="space-y-2">
                  {/* Campo de filtro rápido caso haja várias obras */}
                  {obras.length > 5 && (
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <Input
                        value={buscaObraSelect}
                        onChange={(e) => setBuscaObraSelect(e.target.value)}
                        placeholder="Buscar por nome da obra ou construtora..."
                        className="pl-8 text-xs bg-white h-8"
                      />
                    </div>
                  )}

                  <select
                    value={novaObraId}
                    onChange={(e) => setNovaObraId(e.target.value)}
                    className="w-full h-9 rounded-md border border-slate-300 bg-white px-3 py-1 text-xs shadow-xs focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C] focus:outline-none"
                  >
                    <option value="">Sem obra vinculada (Pátio AltGruas / Não alocado)</option>
                    {obras
                      .filter((ob) => {
                        if (!buscaObraSelect.trim()) return true
                        const term = buscaObraSelect.toLowerCase()
                        return (
                          ob.nome.toLowerCase().includes(term) ||
                          (ob.cliente && ob.cliente.toLowerCase().includes(term))
                        )
                      })
                      .map((ob) => (
                        <option key={ob.id} value={ob.id}>
                          {ob.nome} — {ob.cliente || 'Sem construtora'}
                        </option>
                      ))}
                  </select>

                  {novaObraId && (
                    <div className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200 space-y-0.5">
                      {(() => {
                        const o = obras.find((x) => x.id === novaObraId)
                        if (!o) return null
                        return (
                          <>
                            <p>
                              <strong>Obra Selecionada:</strong> {o.nome}
                            </p>
                            <p>
                              <strong>Construtora/Cliente:</strong> {o.cliente || 'Não vinculada'}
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
              ) : (
                <div className="space-y-2.5 pt-1 bg-white p-3 rounded-lg border border-slate-200">
                  <div className="border-b border-slate-100 pb-2">
                    <span className="text-[11px] font-bold text-[#0F4C5C] uppercase tracking-wide">
                      Cadastro Rápido da Nova Obra
                    </span>
                    <p className="text-[10px] text-slate-500">
                      Esta obra será cadastrada e vinculada automaticamente ao equipamento
                    </p>
                  </div>

                  <div>
                    <Label className="text-[11px] font-semibold text-slate-700">
                      Nome da Nova Obra *
                    </Label>
                    <Input
                      value={nomeNovaObra}
                      onChange={(e) => setNomeNovaObra(e.target.value)}
                      placeholder="Ex: DI PADUA / Edifício Residencial"
                      className="text-xs bg-slate-50 h-8 mt-0.5"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <Label className="text-[11px] font-semibold text-slate-700">
                        Construtora Cadastrada
                      </Label>
                      <span className="text-[10px] text-slate-400">Vínculo para o Portal</span>
                    </div>
                    <select
                      value={construtoraNovaObraId}
                      onChange={(e) => {
                        const val = e.target.value
                        setConstrutoraNovaObraId(val)
                        const c = construtoras.find((item) => item.id === val)
                        if (c) {
                          setClienteNovaObra(c.nome)
                        }
                      }}
                      className="mt-0.5 w-full h-8 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-xs shadow-xs focus:border-[#0F4C5C] focus:outline-none"
                    >
                      <option value="">Selecione construtora existente ou digite abaixo...</option>
                      {construtoras.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[11px] font-semibold text-slate-700">
                        Nome da Construtora / Cliente *
                      </Label>
                      <Input
                        value={clienteNovaObra}
                        onChange={(e) => setClienteNovaObra(e.target.value)}
                        placeholder="Ex: TREZE INCORPORADORA"
                        className="text-xs bg-slate-50 h-8 mt-0.5"
                      />
                    </div>
                    <div>
                      <Label className="text-[11px] font-semibold text-slate-700">
                        Endereço da Obra
                      </Label>
                      <Input
                        value={enderecoNovaObra}
                        onChange={(e) => setEnderecoNovaObra(e.target.value)}
                        placeholder="Ex: Rua Simeão Eseramldino de Menezes, 1108"
                        className="text-xs bg-slate-50 h-8 mt-0.5"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Responsável Técnico</Label>
              <Input
                value={novoResponsavel}
                onChange={(e) => setNovoResponsavel(e.target.value)}
                placeholder="Nome do engenheiro / gestor"
                className="mt-1 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setModalNovoOpen(false)
                setEquipamentoEmEdicao(null)
                setEquipamentoCompletandoCadastro(null)
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={salvandoEquipamento}
              onClick={handleCriarEquipamento}
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold"
            >
              {salvandoEquipamento
                ? 'Salvando equipamento...'
                : equipamentoEmEdicao
                  ? 'Salvar Alterações'
                  : 'Salvar Equipamento'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL GERENCIAR FABRICANTES */}
      <Dialog open={modalFabricantesOpen} onOpenChange={setModalFabricantesOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
              <Factory className="w-5 h-5 text-[#FF8C42]" />
              Fabricantes de Equipamentos
            </DialogTitle>
            <DialogDescription>
              Cadastre e gerencie as marcas homologadas de gruas e elevadores de cremalheira
              (Potain, Liebherr, Alemac, Geda, etc.).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Formulário de novo fabricante */}
            <form onSubmit={handleCriarFabricanteModal} className="flex gap-2">
              <Input
                value={nomeNovoFabModal}
                onChange={(e) => setNomeNovoFabModal(e.target.value)}
                placeholder="Nome do novo fabricante (ex: Jaso, Comansa)..."
                className="text-xs h-9 flex-1"
                disabled={salvandoFab}
              />
              <Button
                type="submit"
                disabled={salvandoFab}
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold h-9 shrink-0"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar
              </Button>
            </form>

            {/* Lista de fabricantes cadastrados */}
            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1 border border-slate-200/80 rounded-xl p-2 bg-slate-50/50">
              {fabricantes.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4 italic">
                  Nenhum fabricante cadastrado.
                </p>
              ) : (
                fabricantes.map((fab) => {
                  const qtdEqs = equipamentos.filter(
                    (eq) => eq.fabricante.toLowerCase() === fab.nome.toLowerCase(),
                  ).length

                  return (
                    <div
                      key={fab.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200/60 shadow-xs hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#FF8C42]" />
                        <span className="text-xs font-bold text-slate-800">{fab.nome}</span>
                        {qtdEqs > 0 && (
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-slate-50 text-slate-500 font-medium border-slate-200"
                          >
                            {qtdEqs} eq.
                          </Badge>
                        )}
                      </div>

                      {canManageFleet && (
                        <button
                          type="button"
                          onClick={() => handleExcluirFabricante(fab)}
                          className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors"
                          title="Excluir fabricante"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>

            <p className="text-[11px] text-slate-500 italic">
              💡 Os fabricantes cadastrados alimentam o formulário de equipamentos e os relatórios
              de confiabilidade da frota.
            </p>
          </div>

          <DialogFooter className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalFabricantesOpen(false)}
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DE EXCLUSÃO EXPLÍCITA A PARTIR DA LISTA DE EQUIPAMENTOS */}
      <Dialog
        open={modalExcluirListaOpen}
        onOpenChange={(open) => {
          if (!excluindoLista) {
            setModalExcluirListaOpen(open)
            if (!open) {
              setEquipamentoParaExcluir(null)
              setConfirmacaoTextoLista('')
            }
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

          {equipamentoParaExcluir && (
            <div className="space-y-4 pt-2 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#002B49] text-sm">
                    {equipamentoParaExcluir.fabricante} {equipamentoParaExcluir.modelo}
                  </span>
                  <Badge variant="outline" className="font-mono text-[11px] font-bold">
                    Série: {equipamentoParaExcluir.numeroSerie}
                  </Badge>
                </div>
              </div>

              <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-3 text-amber-900 space-y-2">
                <p className="font-bold flex items-center gap-1.5 text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                  Tratamento seguro de vínculos:
                </p>
                <p className="text-slate-700 text-[11px] leading-relaxed">
                  Os eventos técnicos, laudos, fotos e documentos vinculados a este equipamento
                  serão excluídos em cascata. Solicitações de serviço prévias serão mantidas no
                  histórico desatreladas com segurança.
                </p>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="input-confirma-serie-lista"
                  className="text-xs font-bold text-slate-800"
                >
                  Para confirmar, digite o número de série{' '}
                  <span className="font-mono bg-slate-200 px-1.5 py-0.5 rounded text-slate-900 select-all">
                    {equipamentoParaExcluir.numeroSerie}
                  </span>{' '}
                  ou o modelo{' '}
                  <span className="font-mono bg-slate-200 px-1.5 py-0.5 rounded text-slate-900 select-all">
                    {equipamentoParaExcluir.modelo}
                  </span>
                  :
                </Label>
                <Input
                  id="input-confirma-serie-lista"
                  value={confirmacaoTextoLista}
                  onChange={(e) => setConfirmacaoTextoLista(e.target.value)}
                  placeholder={`Digite ${equipamentoParaExcluir.numeroSerie} para confirmar`}
                  disabled={excluindoLista}
                  className="text-xs font-mono border-slate-300 focus-visible:ring-rose-500"
                  autoComplete="off"
                />
              </div>
            </div>
          )}

          <DialogFooter className="border-t pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={excluindoLista}
              onClick={() => {
                setModalExcluirListaOpen(false)
                setEquipamentoParaExcluir(null)
                setConfirmacaoTextoLista('')
              }}
              className="text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={
                !equipamentoParaExcluir ||
                excluindoLista ||
                (confirmacaoTextoLista.trim().toLowerCase() !==
                  (equipamentoParaExcluir.numeroSerie || '').trim().toLowerCase() &&
                  confirmacaoTextoLista.trim().toLowerCase() !==
                    (equipamentoParaExcluir.modelo || '').trim().toLowerCase() &&
                  confirmacaoTextoLista.trim().toLowerCase() !==
                    `${equipamentoParaExcluir.fabricante} ${equipamentoParaExcluir.modelo}`
                      .trim()
                      .toLowerCase())
              }
              onClick={async () => {
                if (!equipamentoParaExcluir) return
                setExcluindoLista(true)
                try {
                  const res = await removerEquipamento(equipamentoParaExcluir.id)
                  if (res.ok) {
                    toast.success(
                      `Equipamento ${equipamentoParaExcluir.fabricante} ${equipamentoParaExcluir.modelo} excluído com sucesso!`,
                    )
                    setModalExcluirListaOpen(false)
                    setEquipamentoParaExcluir(null)
                    setConfirmacaoTextoLista('')
                  } else {
                    toast.error(res.error || 'Não foi possível excluir o equipamento')
                  }
                } catch (err: any) {
                  toast.error(err?.message || 'Erro inesperado ao excluir equipamento')
                } finally {
                  setExcluindoLista(false)
                }
              }}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              {excluindoLista ? (
                <>Excluindo equipamento...</>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Confirmar Exclusão
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
