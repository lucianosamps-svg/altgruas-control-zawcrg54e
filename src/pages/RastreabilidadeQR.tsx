import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  QrCode,
  Calendar,
  FileText,
  Search,
  Plus,
  Play,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Printer,
  Download,
  Wifi,
  WifiOff,
  Camera,
  Layers,
  MapPin,
  UserCheck,
  CheckSquare,
  Square,
  FileCheck,
  Building2,
  Wrench,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  RotateCw,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { useOnboarding } from '@/context/OnboardingContext'
import { QRCodeSVG } from '@/components/QRCodeSVG'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import {
  AgendamentoServico,
  RelatorioAtendimento,
  ItemChecklistRastreabilidade,
  ITENS_CHECKLIST_PADRAO,
  TIPOS_SERVICO_AGENDA,
  TECNICOS_PADRAO,
} from '@/types/rastreabilidade'
import {
  carregarAgendamentos,
  salvarAgendamento,
  carregarRelatoriosAtendimento,
  salvarRelatorioAtendimento,
  sincronizarRastreabilidadeOffline,
} from '@/services/rastreabilidadeService'
import {
  Equipamento,
  TipoEquipamento,
  StatusEquipamento,
  Evento,
  EventoFoto,
} from '@/types/prontuario'
import { verificarNumeroSerieExistente } from '@/services/prontuarioService'
import { comprimirImagem, uploadFotoAtendimento } from '@/services/atendimentoFotosService'

export function RastreabilidadeQR() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { equipamentos, obras, eventos, adicionarEquipamento, adicionarEvento, carregando } =
    useApp()
  const {
    profile,
    isAdmin,
    isGestor,
    canRegistrarEventos,
    canManageFleet,
    isMestreObra,
    isEngenheiro,
    canCheckinCheckoutRelatorio,
    canAssinarRecebimentoMestre,
    canValidarAssinarRelatoriosEngenheiro,
  } = useAuth()
  const { dispararDicaContextual } = useOnboarding()

  // Aba ativa: 'equipamentos' | 'agenda' | 'relatorios'
  const tabAtiva = searchParams.get('tab') || 'equipamentos'
  const setTabAtiva = (tab: string) => {
    setSearchParams({ tab })
  }

  // Toggle de simulação Online / Offline
  const [modoOfflineSimulado, setModoOfflineSimulado] = useState(false)

  // Estado dos Agendamentos e Relatórios
  const [agendamentos, setAgendamentos] = useState<AgendamentoServico[]>([])
  const [relatorios, setRelatorios] = useState<RelatorioAtendimento[]>([])
  const [loadingDados, setLoadingDados] = useState(true)

  // Filtros aba Equipamentos
  const [buscaEquip, setBuscaEquip] = useState('')
  const [filtroStatusEquip, setFiltroStatusEquip] = useState('todos')

  // Filtros aba Agenda
  const [filtroTecnicoAgenda, setFiltroTecnicoAgenda] = useState('todos')
  const [filtroPeriodoAgenda, setFiltroPeriodoAgenda] = useState('todos')

  // Filtros aba Relatórios
  const [buscaRelatorio, setBuscaRelatorio] = useState('')
  const [filtroEquipRelatorio, setFiltroEquipRelatorio] = useState('todos')

  // Modais
  const [modalNovoEquipamentoAberto, setModalNovoEquipamentoAberto] = useState(false)
  const [modalFichaEquipamentoId, setModalFichaEquipamentoId] = useState<string | null>(null)
  const [modalEtiquetaEquipamento, setModalEtiquetaEquipamento] = useState<Equipamento | null>(null)
  const [modalScannerAberto, setModalScannerAberto] = useState(false)
  const [scannerSelectedCode, setScannerSelectedCode] = useState('')
  const [modalNovoAgendamentoAberto, setModalNovoAgendamentoAberto] = useState(false)
  const [modalExecucaoAgendamento, setModalExecucaoAgendamento] =
    useState<AgendamentoServico | null>(null)
  const [modalRelatorioDetalhe, setModalRelatorioDetalhe] = useState<RelatorioAtendimento | null>(
    null,
  )

  // Form Novo Equipamento
  const [formNovoCodigo, setFormNovoCodigo] = useState('')
  const [formNovoTipo, setFormNovoTipo] = useState<TipoEquipamento>('grua_torre_fixa')
  const [formNovoObraId, setFormNovoObraId] = useState('')
  const [formNovoObraNomeManual, setFormNovoObraNomeManual] = useState('')
  const [formNovoResponsavel, setFormNovoResponsavel] = useState('')
  const [formNovoStatus, setFormNovoStatus] = useState<StatusEquipamento>('em_obra')

  // Form Novo Agendamento
  const [formAptData, setFormAptData] = useState(new Date().toISOString().split('T')[0])
  const [formAptHorario, setFormAptHorario] = useState('08:30')
  const [formAptTipoServico, setFormAptTipoServico] = useState('Manutenção preventiva')
  const [formAptEquipamentoId, setFormAptEquipamentoId] = useState('')
  const [formAptObraNome, setFormAptObraNome] = useState('')
  const [formAptTecnico, setFormAptTecnico] = useState<string>(TECNICOS_PADRAO[0])
  const [formAptObs, setFormAptObs] = useState('')

  // Estado da Execução em Obra
  const [execChecklist, setExecChecklist] = useState<{ [key: string]: boolean }>({})
  const [execObs, setExecObs] = useState('')
  const [execResponsavelObra, setExecResponsavelObra] = useState('')
  const [execFotos, setExecFotos] = useState<EventoFoto[]>([])
  const [enviandoFotos, setEnviandoFotos] = useState(false)
  const [tempoDecorridoSec, setTempoDecorridoSec] = useState(0)
  const timerRef = useRef<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Form inline para adicionar evento na Ficha
  const [boxAddEventoAberto, setBoxAddEventoAberto] = useState(false)
  const [formEvTipo, setFormEvTipo] = useState('Inspeção')
  const [formEvData, setFormEvData] = useState(new Date().toISOString().split('T')[0])
  const [formEvTecnico, setFormEvTecnico] = useState('')
  const [formEvStatus, setFormEvStatus] = useState('Concluído')
  const [formEvObs, setFormEvObs] = useState('')

  // Carregar agendamentos e relatórios ao montar
  useEffect(() => {
    async function carregar() {
      setLoadingDados(true)
      try {
        const [ag, rel] = await Promise.all([
          carregarAgendamentos(),
          carregarRelatoriosAtendimento(),
        ])
        setAgendamentos(ag)
        setRelatorios(rel)
      } finally {
        setLoadingDados(false)
      }
    }
    carregar()
  }, [])

  // Atualizar seleção do simulador de QR caso haja equipamentos
  useEffect(() => {
    if (equipamentos.length > 0 && !scannerSelectedCode) {
      setScannerSelectedCode(equipamentos[0].numeroSerie)
    }
  }, [equipamentos, scannerSelectedCode])

  // Cronômetro ao vivo na execução
  useEffect(() => {
    if (modalExecucaoAgendamento) {
      const inicio = modalExecucaoAgendamento.checkin?.timestamp || Date.now() - 5 * 60 * 1000 // 5 min default se ausente
      setTempoDecorridoSec(Math.floor((Date.now() - inicio) / 1000))

      timerRef.current = setInterval(() => {
        setTempoDecorridoSec(Math.floor((Date.now() - inicio) / 1000))
      }, 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [modalExecucaoAgendamento])

  // Formatação do tempo de execução
  const formatTimer = (totalSeconds: number) => {
    const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0')
    const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0')
    const s = String(totalSeconds % 60).padStart(2, '0')
    return `${h}:${m}:${s}`
  }

  // Alternar modo online / offline simulado com sincronização automática
  const toggleModoOffline = async () => {
    const novoModo = !modoOfflineSimulado
    setModoOfflineSimulado(novoModo)

    if (!novoModo) {
      // Voltando para online: sincronizar
      toast.info('Reconectando e sincronizando registros de campo...')
      try {
        const { agendamentosSincronizados, relatoriosSincronizados } =
          await sincronizarRastreabilidadeOffline()
        const total = agendamentosSincronizados + relatoriosSincronizados

        // Recarregar dados atualizados
        const [agAtualizados, relAtualizados] = await Promise.all([
          carregarAgendamentos(),
          carregarRelatoriosAtendimento(),
        ])
        setAgendamentos(agAtualizados)
        setRelatorios(relAtualizados)

        if (total > 0) {
          toast.success(`${total} registro(s) sincronizado(s) com a base central!`)
        } else {
          toast.success('Modo Online ativo. Tudo sincronizado!')
        }
      } catch (err) {
        toast.error('Erro ao sincronizar dados com o servidor.')
      }
    } else {
      toast.warning('Modo Offline Ativo. Check-outs serão salvos localmente.')
    }
  }

  // KPIs
  const kpis = useMemo(() => {
    const total = equipamentos.length
    const alerta = equipamentos.filter((e) => e.status === 'parado').length
    const manutencao = equipamentos.filter((e) => e.status === 'em_manutencao').length
    return { total, alerta, manutencao }
  }, [equipamentos])

  // Helpers de display
  const getObraNome = useCallback(
    (obraId?: string) => {
      if (!obraId) return 'Sem obra vinculada'
      const ob = obras.find((o) => o.id === obraId)
      return ob ? ob.nome : 'Obra em andamento'
    },
    [obras],
  )

  const formatTipoEquipamento = (tipo: TipoEquipamento | string) => {
    if (tipo === 'grua_torre_fixa') return 'Grua de Torre Fixa'
    if (tipo === 'grua_ascensional') return 'Grua Ascensional'
    if (tipo === 'elevador_cremalheira') return 'Elevador de Cremalheira'
    return tipo
  }

  const formatStatusEquipamento = (status: StatusEquipamento | string) => {
    if (status === 'em_obra') return 'Ativo'
    if (status === 'em_manutencao') return 'Em manutenção'
    if (status === 'parado') return 'Alerta'
    if (status === 'desmobilizado') return 'Desmobilizado'
    return status
  }

  const getStatusBadgeVariant = (status: StatusEquipamento | string) => {
    if (status === 'em_obra' || status === 'Ativo') {
      return 'bg-emerald-50 text-emerald-800 border-emerald-300'
    }
    if (status === 'em_manutencao' || status === 'Em manutenção') {
      return 'bg-amber-50 text-amber-800 border-amber-300'
    }
    if (status === 'parado' || status === 'Alerta') {
      return 'bg-rose-50 text-rose-800 border-rose-300'
    }
    return 'bg-slate-100 text-slate-700 border-slate-300'
  }

  // Filtragem de equipamentos
  const equipamentosFiltrados = useMemo(() => {
    const q = buscaEquip.toLowerCase().trim()
    return equipamentos.filter((eq) => {
      const obra = getObraNome(eq.obraId).toLowerCase()
      const matchTexto =
        !q ||
        eq.numeroSerie.toLowerCase().includes(q) ||
        eq.modelo.toLowerCase().includes(q) ||
        eq.fabricante.toLowerCase().includes(q) ||
        eq.responsavelTecnico.toLowerCase().includes(q) ||
        obra.includes(q)

      const statusFmt = formatStatusEquipamento(eq.status)
      const matchStatus = filtroStatusEquip === 'todos' || statusFmt === filtroStatusEquip

      return matchTexto && matchStatus
    })
  }, [equipamentos, buscaEquip, filtroStatusEquip, getObraNome])

  // Filtragem de agendamentos e agrupamento (Hoje, Amanhã, Próximos)
  const agendaAgrupada = useMemo(() => {
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    const hojeStr = hoje.toISOString().split('T')[0]

    const amanha = new Date(hoje)
    amanha.setDate(amanha.getDate() + 1)
    const amanhaStr = amanha.toISOString().split('T')[0]

    const filtrados = agendamentos.filter((apt) => {
      if (filtroTecnicoAgenda !== 'todos' && apt.tecnico !== filtroTecnicoAgenda) return false
      if (filtroPeriodoAgenda === 'hoje' && apt.data !== hojeStr) return false
      if (filtroPeriodoAgenda === 'amanha' && apt.data !== amanhaStr) return false
      if (filtroPeriodoAgenda === 'proximos' && apt.data <= amanhaStr) return false
      return true
    })

    const grupos: { key: string; titulo: string; itens: AgendamentoServico[] }[] = [
      { key: 'hoje', titulo: 'Hoje', itens: [] },
      { key: 'amanha', titulo: 'Amanhã', itens: [] },
      { key: 'proximos', titulo: 'Próximos dias', itens: [] },
    ]

    filtrados.forEach((apt) => {
      if (apt.data === hojeStr) {
        grupos[0].itens.push(apt)
      } else if (apt.data === amanhaStr) {
        grupos[1].itens.push(apt)
      } else {
        grupos[2].itens.push(apt)
      }
    })

    return grupos
  }, [agendamentos, filtroTecnicoAgenda, filtroPeriodoAgenda])

  // Filtragem de relatórios
  const relatoriosFiltrados = useMemo(() => {
    const q = buscaRelatorio.toLowerCase().trim()
    return relatorios.filter((r) => {
      if (filtroEquipRelatorio !== 'todos' && r.equipamentoCodigo !== filtroEquipRelatorio) {
        return false
      }
      if (!q) return true
      return (
        r.id.toLowerCase().includes(q) ||
        r.equipamentoCodigo.toLowerCase().includes(q) ||
        r.obraNome.toLowerCase().includes(q) ||
        r.tecnico.toLowerCase().includes(q) ||
        r.tipoServico.toLowerCase().includes(q)
      )
    })
  }, [relatorios, buscaRelatorio, filtroEquipRelatorio])

  // ============================================
  // AÇÕES: CADASTRO DE EQUIPAMENTO
  // ============================================
  const handleCadastrarEquipamento = async (e: React.FormEvent) => {
    e.preventDefault()
    const codigo = formNovoCodigo.trim().toUpperCase()
    if (!codigo) {
      toast.error('Informe o código do equipamento (ex: GRU-001)')
      return
    }

    // Verificar se código já existe no banco real
    try {
      const checagem = await verificarNumeroSerieExistente(codigo)
      if (checagem.existe) {
        toast.error(`O código/série "${codigo}" já está cadastrado no banco de dados.`)
        return
      }
    } catch (errCheck: any) {
      toast.error(errCheck?.message || 'Erro ao validar número de série no banco.')
      return
    }

    let obraIdFinal = formNovoObraId
    let obraNomeFinal = ''
    if (formNovoObraId && formNovoObraId !== 'nova') {
      const ob = obras.find((o) => o.id === formNovoObraId)
      if (ob) obraNomeFinal = ob.nome
    } else if (formNovoObraNomeManual.trim()) {
      obraNomeFinal = formNovoObraNomeManual.trim()
    }

    const novoEq: Omit<Equipamento, 'id'> = {
      numeroSerie: codigo,
      tipo: formNovoTipo,
      fabricante: 'AltGruas Frota',
      modelo: formatTipoEquipamento(formNovoTipo),
      capacidadeCarga: '6.000 kg',
      alturaMaxima: '45 m',
      anoFabricacao: new Date().getFullYear(),
      status: formNovoStatus,
      obraId: obraIdFinal || '',
      responsavelTecnico: formNovoResponsavel.trim() || profile?.nome || 'Equipe AltGruas',
      horasUso: 0,
      dataAquisicao: new Date().toISOString().split('T')[0],
    }

    const criado = await adicionarEquipamento(novoEq)
    toast.success(`Equipamento ${codigo} cadastrado com sucesso!`)

    // Registrar evento inicial de cadastro na timeline
    try {
      await adicionarEvento({
        equipamentoId: criado.id,
        tipo: 'montagem',
        titulo: 'Cadastro no AltGruas Control — Rastreabilidade QR',
        data: new Date().toISOString().split('T')[0],
        descricao: `Equipamento registrado na base com tag QR gerada. Obra: ${obraNomeFinal || 'Em pátio'}.`,
        tecnico: profile?.nome || 'AltGruas Control',
        horasUso: 0,
        custo: 0,
        elaboradoPor: profile?.nome || 'AltGruas',
      })
    } catch {
      // ignora
    }

    // Resetar form e abrir diretamente a etiqueta
    setFormNovoCodigo('')
    setFormNovoObraNomeManual('')
    setFormNovoResponsavel('')
    setModalNovoEquipamentoAberto(false)
    setModalEtiquetaEquipamento(criado)
  }

  // ============================================
  // AÇÕES: NOVO AGENDAMENTO
  // ============================================
  const handleCriarAgendamento = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formAptEquipamentoId) {
      toast.error('Selecione um equipamento para o serviço')
      return
    }

    const eq = equipamentos.find((e) => e.id === formAptEquipamentoId)
    if (!eq) return

    const novoApt: AgendamentoServico = {
      id: `local-${Date.now()}`,
      codigo: `APT-${String(agendamentos.length + 101).padStart(3, '0')}`,
      data: formAptData,
      horario: formAptHorario,
      tipoServico: formAptTipoServico,
      equipamentoId: eq.id,
      equipamentoCodigo: eq.numeroSerie,
      obraId: eq.obraId || undefined,
      obraNome: formAptObraNome || getObraNome(eq.obraId),
      tecnico: formAptTecnico,
      status: 'Agendado',
      observacoesIniciais: formAptObs,
      checkin: null,
      checkout: null,
      checklist: ITENS_CHECKLIST_PADRAO.map((i) => ({ item: i, status: 'Conforme' })),
      fotos: [],
      relatorioId: null,
      criadoOffline: modoOfflineSimulado,
    }

    const salvo = await salvarAgendamento(novoApt, modoOfflineSimulado)
    setAgendamentos((prev) => [salvo, ...prev])
    toast.success('Agendamento de serviço cadastrado com sucesso!')
    setModalNovoAgendamentoAberto(false)
    setFormAptObs('')
  }

  // Auto-preencher obra ao selecionar equipamento no agendamento
  const handleSelectEquipamentoAgenda = (eqId: string) => {
    setFormAptEquipamentoId(eqId)
    const eq = equipamentos.find((e) => e.id === eqId)
    if (eq) {
      setFormAptObraNome(getObraNome(eq.obraId))
    }
  }

  // ============================================
  // FLUXO DE EXECUÇÃO: CHECK-IN
  // ============================================
  const handleFazerCheckin = async (apt: AgendamentoServico) => {
    const agora = new Date()
    const hh = String(agora.getHours()).padStart(2, '0')
    const mm = String(agora.getMinutes()).padStart(2, '0')
    const hojeStr = agora.toISOString().split('T')[0]

    const aptAtualizado: AgendamentoServico = {
      ...apt,
      status: 'Em execução',
      checkin: {
        data: hojeStr,
        hora: `${hh}:${mm}`,
        timestamp: Date.now(),
        local: `Obra — ${apt.obraNome} (GPS: -23.5505, -46.6333)`,
      },
      checklist:
        apt.checklist && apt.checklist.length > 0
          ? apt.checklist
          : ITENS_CHECKLIST_PADRAO.map((i) => ({ item: i, status: 'Conforme' })),
      fotos: apt.fotos || [],
    }

    const salvo = await salvarAgendamento(aptAtualizado, modoOfflineSimulado)
    setAgendamentos((prev) => prev.map((a) => (a.id === apt.id ? salvo : a)))
    toast.success(`Check-in confirmado às ${hh}:${mm}!`)

    // DICA CONTEXTUAL: Primeiro check-in (técnicos AltGruas)
    dispararDicaContextual('checkin_tecnico')

    // Abrir modal de execução
    abrirModalExecucao(salvo)
  }

  const abrirModalExecucao = (apt: AgendamentoServico) => {
    setModalExecucaoAgendamento(apt)
    // Inicializar checklist (todos conformes por padrão)
    const initialMap: { [key: string]: boolean } = {}
    ITENS_CHECKLIST_PADRAO.forEach((item) => {
      const match = apt.checklist?.find((c) => c.item === item)
      initialMap[item] = match ? match.status === 'Conforme' : true
    })
    setExecChecklist(initialMap)
    setExecObs(apt.checkout?.observacoes || apt.observacoesIniciais || '')
    setExecResponsavelObra(apt.checkout?.responsavelObra || 'Eng. Responsável da Obra')
    setExecFotos(apt.fotos || [])
  }

  // Checkbox checklist toggle
  const toggleChecklistItem = (item: string) => {
    setExecChecklist((prev) => ({
      ...prev,
      [item]: !prev[item],
    }))
  }

  const handleMarcarTodosChecklist = () => {
    const todosMarcados = ITENS_CHECKLIST_PADRAO.every((i) => execChecklist[i])
    const novoValor = !todosMarcados
    const novoMap: { [key: string]: boolean } = {}
    ITENS_CHECKLIST_PADRAO.forEach((i) => {
      novoMap[i] = novoValor
    })
    setExecChecklist(novoMap)
  }

  // Upload real de fotos de execução: sobe para o bucket `fotos` do Supabase Storage
  // (mesma via do fluxo principal de atendimento) e guarda só a URL no jsonb.
  // Sem agendamento real no banco (registro local/offline), cai na pasta `eventos`.
  const handleUploadFotoExecucao = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    const apt = modalExecucaoAgendamento
    const podeEnviar =
      !!apt && !modoOfflineSimulado && navigator.onLine && !apt.id.startsWith('local-')

    if (!podeEnviar) {
      // Sem conexão/registro local: mantém o comportamento offline — a foto fica
      // no registro local e sobe na sincronização (sem base64 no jsonb do banco).
      toast.warning(
        'Sem conexão com o servidor: a foto fica registrada localmente e sobe na sincronização.',
      )
    }

    setEnviandoFotos(true)
    try {
      for (const file of files) {
        try {
          if (podeEnviar) {
            const { foto, aviso } = await uploadFotoAtendimento(file, {
              agendamentoId: apt!.id,
              legenda: `Evidência de execução — ${apt!.codigo || apt!.obraNome}`,
            })
            setExecFotos((prev) => [...prev, foto])
            if (aviso) toast.info(aviso)
          } else {
            // Offline/registro local: comprime e usa dataURL só no cache local,
            // sem gravar base64 no banco quando sincronizar.
            const blob = await comprimirImagem(file)
            const dataUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = () => resolve(reader.result as string)
              reader.onerror = () => reject(new Error('Falha ao ler a imagem.'))
              reader.readAsDataURL(blob)
            })
            const fotoLocal: EventoFoto = {
              id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              url: dataUrl,
              dataHora: new Date().toISOString(),
              latitude: 0,
              longitude: 0,
              local: '',
              tipoMidia: 'foto',
              nomeArquivo: file.name,
              tamanhoBytes: blob.size,
            }
            setExecFotos((prev) => [...prev, fotoLocal])
          }
          // DICA CONTEXTUAL: Primeira foto anexada (técnicos AltGruas)
          dispararDicaContextual('foto_anexada_tecnico')
        } catch (err: any) {
          console.error('Falha no upload de foto de execução:', err)
          toast.error(err?.message || `Não foi possível enviar a foto "${file.name}".`)
        }
      }
    } finally {
      setEnviandoFotos(false)
    }
  }

  // ============================================
  // FLUXO DE EXECUÇÃO: CHECK-OUT & GERAR RELATÓRIO
  // ============================================
  const handleFazerCheckout = async () => {
    if (!modalExecucaoAgendamento) return
    const apt = modalExecucaoAgendamento

    if (!execObs.trim()) {
      toast.error('Preencha as observações e ocorrências do atendimento técnico.')
      return
    }

    const agora = new Date()
    const hh = String(agora.getHours()).padStart(2, '0')
    const mm = String(agora.getMinutes()).padStart(2, '0')
    const hojeStr = agora.toISOString().split('T')[0]

    const inicio = apt.checkin?.timestamp || Date.now() - 3600 * 1000
    const elapsedSec = Math.floor((Date.now() - inicio) / 1000)
    const hours = Math.floor(elapsedSec / 3600)
    const mins = Math.floor((elapsedSec % 3600) / 60)
    const duracaoStr = `${hours > 0 ? hours + 'h ' : ''}${Math.max(1, mins)}min`

    const checklistResult: ItemChecklistRastreabilidade[] = ITENS_CHECKLIST_PADRAO.map((item) => ({
      item,
      status: execChecklist[item] ? 'Conforme' : 'Não conforme',
    }))

    const isOffline = modoOfflineSimulado || !navigator.onLine
    const finalStatus = isOffline ? 'Pendente de sincronização' : 'Concluído'
    const reportId = `REL-${agora.getFullYear()}-${String(relatorios.length + 1).padStart(4, '0')}`

    const checkoutData = {
      data: hojeStr,
      hora: `${hh}:${mm}`,
      duracao: duracaoStr,
      observacoes: execObs.trim(),
      responsavelObra: execResponsavelObra.trim() || 'Responsável da Obra',
    }

    const aptFinal: AgendamentoServico = {
      ...apt,
      status: finalStatus,
      checkout: checkoutData,
      checklist: checklistResult,
      fotos: execFotos,
      relatorioId: reportId,
      criadoOffline: isOffline,
    }

    const novoRelatorio: RelatorioAtendimento = {
      id: reportId,
      agendamentoId: apt.id,
      equipamentoId: apt.equipamentoId,
      equipamentoCodigo: apt.equipamentoCodigo,
      tipoServico: apt.tipoServico,
      obraId: apt.obraId,
      obraNome: apt.obraNome,
      tecnico: apt.tecnico,
      tecnicoId: apt.tecnicoId,
      data: hojeStr,
      checkinHora: apt.checkin?.hora || '08:00',
      checkoutHora: `${hh}:${mm}`,
      duracao: duracaoStr,
      localizacao: apt.checkin?.local || `Obra — ${apt.obraNome}`,
      checklist: checklistResult,
      fotos: execFotos,
      qtdFotos: execFotos.length,
      observacoes: execObs.trim(),
      responsavelObra: execResponsavelObra.trim() || 'Responsável da Obra',
      criadoOffline: isOffline,
    }

    // Salvar no estado e Supabase/Local
    const aptSalvo = await salvarAgendamento(aptFinal, isOffline)
    const relSalvo = await salvarRelatorioAtendimento(novoRelatorio, isOffline)

    setAgendamentos((prev) => prev.map((a) => (a.id === apt.id ? aptSalvo : a)))
    setRelatorios((prev) => [relSalvo, ...prev])

    // ============================================
    // INTEGRAÇÃO AUTOMÁTICA COM A FICHA DO EQUIPAMENTO
    // Adiciona evento na timeline vertical do equipamento
    // ============================================
    if (apt.equipamentoId) {
      try {
        await adicionarEvento({
          equipamentoId: apt.equipamentoId,
          tipo: 'preventiva',
          titulo: `${apt.tipoServico} — Relatório ${reportId}`,
          data: hojeStr,
          descricao: `${execObs.trim()} (Duração: ${duracaoStr}). Check-in: ${apt.checkin?.hora} | Check-out: ${hh}:${mm}. Técnico: ${apt.tecnico}.`,
          tecnico: `Téc. ${apt.tecnico}`,
          horasUso: 0,
          custo: 0,
          elaboradoPor: apt.tecnico,
        })
      } catch (err) {
        console.warn('Falha ao gravar evento de atendimento na ficha do equipamento:', err)
      }
    }

    setModalExecucaoAgendamento(null)
    toast.success(`Check-out concluído! Relatório ${reportId} emitido com sucesso.`)
    setModalRelatorioDetalhe(relSalvo)
  }

  // ============================================
  // ADICIONAR EVENTO INLINE NA FICHA DO EQUIPAMENTO
  // ============================================
  const handleAdicionarEventoInline = async () => {
    if (!modalFichaEquipamentoId) return
    if (!formEvObs.trim()) {
      toast.error('Descreva o evento técnico.')
      return
    }

    const eq = equipamentos.find((e) => e.id === modalFichaEquipamentoId)
    if (!eq) return

    await adicionarEvento({
      equipamentoId: eq.id,
      tipo: formEvTipo.toLowerCase().includes('preventiva')
        ? 'preventiva'
        : formEvTipo.toLowerCase().includes('corretiva')
          ? 'corretiva'
          : formEvTipo.toLowerCase().includes('montagem')
            ? 'montagem'
            : 'inspecao',
      titulo: `${formEvTipo} — ${formEvStatus}`,
      data: formEvData,
      descricao: formEvObs.trim(),
      tecnico: formEvTecnico.trim() || profile?.nome || 'Equipe AltGruas',
      horasUso: eq.horasUso || 0,
      custo: 0,
      elaboradoPor: profile?.nome || 'Técnico AltGruas',
    })

    toast.success('Evento registrado na ficha do equipamento!')
    setFormEvObs('')
    setBoxAddEventoAberto(false)
  }

  // ============================================
  // DOWNLOAD DA ETIQUETA QR EM CANVAS PNG (460x560)
  // Paleta oficial: #002B49 e #EA6A1E
  // ============================================
  const handleDownloadEtiquetaPNG = (eq: Equipamento) => {
    const url = `https://app.altgruas.com.br/e/${encodeURIComponent(eq.numeroSerie)}`
    const canvas = document.createElement('canvas')
    canvas.width = 460
    canvas.height = 560
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Fundo branco com borda sólida azul marinho oficial
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = '#002B49'
    ctx.lineWidth = 14
    ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14)

    // Barra superior institucional
    ctx.fillStyle = '#002B49'
    ctx.fillRect(14, 14, canvas.width - 28, 75)

    // Título institucional
    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('▲ ALTGRUAS CONTROL', canvas.width / 2, 48)

    ctx.font = '12px system-ui, -apple-system, sans-serif'
    ctx.fillStyle = '#EA6A1E'
    ctx.fillText('RASTREABILIDADE DE EQUIPAMENTO', canvas.width / 2, 70)

    // Código do Equipamento em destaque
    ctx.fillStyle = '#002B49'
    ctx.font = 'bold 36px monospace'
    ctx.fillText(eq.numeroSerie, canvas.width / 2, 138)

    // Tipo do Equipamento
    ctx.fillStyle = '#334155'
    ctx.font = '600 14px system-ui, -apple-system, sans-serif'
    ctx.fillText(formatTipoEquipamento(eq.tipo).toUpperCase(), canvas.width / 2, 162)

    // Renderizar o QR Code no canvas
    const svgEl = document.querySelector(`#etiqueta-qr-svg-${eq.numeroSerie} svg`)
    const qrSize = 210
    const qrX = (canvas.width - qrSize) / 2
    const qrY = 180

    const finalizarDownload = (imgSource?: HTMLImageElement) => {
      if (imgSource) {
        ctx.drawImage(imgSource, qrX, qrY, qrSize, qrSize)
      }

      // Local / Obra
      ctx.fillStyle = '#0F172A'
      ctx.font = 'bold 14px system-ui, -apple-system, sans-serif'
      const obraTxt = getObraNome(eq.obraId)
      ctx.fillText(
        obraTxt.length > 38 ? obraTxt.slice(0, 36) + '...' : obraTxt,
        canvas.width / 2,
        432,
      )

      // URL de Acesso
      ctx.fillStyle = '#64748B'
      ctx.font = '11px monospace'
      ctx.fillText(url, canvas.width / 2, 458)

      // Faixa de segurança inferior (laranja do gancho #EA6A1E)
      ctx.fillStyle = '#EA6A1E'
      ctx.fillRect(14, 482, canvas.width - 28, 36)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = 'bold 12px system-ui, -apple-system, sans-serif'
      ctx.fillText('USO OBRIGATÓRIO NR-18 • NÃO REMOVER', canvas.width / 2, 505)

      // Trigger download
      const link = document.createElement('a')
      link.download = `Etiqueta_Rastreabilidade_${eq.numeroSerie}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      toast.success(`Etiqueta de ${eq.numeroSerie} baixada com sucesso!`)
    }

    if (svgEl) {
      const xml = new XMLSerializer().serializeToString(svgEl)
      const svg64 = btoa(unescape(encodeURIComponent(xml)))
      const b64Start = 'data:image/svg+xml;base64,'
      const image64 = b64Start + svg64

      const img = new Image()
      img.onload = () => finalizarDownload(img)
      img.onerror = () => finalizarDownload()
      img.src = image64
    } else {
      finalizarDownload()
    }
  }

  // ============================================
  // SCANNER DE QR CODE (SIMULAÇÃO)
  // ============================================
  const handleReconhecerTagScanner = () => {
    if (!scannerSelectedCode) {
      toast.error('Selecione ou escaneie uma etiqueta física')
      return
    }
    const eq = equipamentos.find(
      (e) => e.numeroSerie.toUpperCase() === scannerSelectedCode.toUpperCase(),
    )
    if (!eq) {
      toast.error(`Equipamento ${scannerSelectedCode} não encontrado.`)
      return
    }

    setModalScannerAberto(false)
    toast.success(`Tag ${eq.numeroSerie} reconhecida com sucesso!`)
    setModalFichaEquipamentoId(eq.id)
  }

  // Equipamento selecionado para a Ficha
  const equipFichaSelecionado = useMemo(() => {
    if (!modalFichaEquipamentoId) return null
    return equipamentos.find((e) => e.id === modalFichaEquipamentoId) || null
  }, [equipamentos, modalFichaEquipamentoId])

  // Eventos do equipamento da ficha
  const eventosFicha = useMemo(() => {
    if (!modalFichaEquipamentoId) return []
    return eventos.filter((ev) => ev.equipamentoId === modalFichaEquipamentoId)
  }, [eventos, modalFichaEquipamentoId])

  return (
    <div className="space-y-6">
      {/* Top Banner & Header de Ação */}
      <div className="bg-gradient-to-r from-[#002B49] to-[#001E33] rounded-2xl p-6 text-white shadow-lg border border-[#001E33] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[#EA6A1E] text-white flex items-center justify-center font-black text-sm shadow">
              ▲
            </span>
            <h2 className="text-xl md:text-2xl font-black tracking-tight uppercase">
              Rastreabilidade por QR Code
            </h2>
          </div>
          <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-2xl">
            Apoio à rastreabilidade e organização de controles em conformidade com as diretrizes da
            NR-18 e NR-35. Gestão de frota, agendas e relatórios de campo.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Toggle Online / Offline */}
          <button
            type="button"
            onClick={toggleModoOffline}
            title="Alternar simulação de conexão com/sem sinal na obra"
            className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold transition-all shadow-sm border ${
              modoOfflineSimulado
                ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-400 ring-2 ring-rose-400/50 animate-pulse'
                : 'bg-white/10 hover:bg-white/20 text-white border-white/25'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                modoOfflineSimulado ? 'bg-amber-300 shadow-sm' : 'bg-emerald-400'
              }`}
            />
            {modoOfflineSimulado ? (
              <span className="flex items-center gap-1.5">
                <WifiOff className="w-3.5 h-3.5" /> Offline (obra sem sinal)
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Wifi className="w-3.5 h-3.5" /> Modo Online
              </span>
            )}
          </button>

          {/* Botão Escanear QR */}
          <Button
            onClick={() => setModalScannerAberto(true)}
            className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-9 px-4 rounded-full shadow-md flex items-center gap-2"
          >
            <QrCode className="w-4 h-4" />
            <span>Escanear QR</span>
          </Button>
        </div>
      </div>

      {/* Aviso quando modo offline ativado */}
      {modoOfflineSimulado && (
        <div className="bg-amber-50 border-l-4 border-[#EA6A1E] p-3.5 rounded-xl text-amber-900 text-xs font-semibold flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#EA6A1E] shrink-0" />
            <span>
              <strong>Modo Offline Ativo:</strong> Obra sem sinal de internet. Check-in, checklist e
              check-out ficam salvos localmente e serão sincronizados automaticamente ao reconectar
              ao modo online.
            </span>
          </div>
          <Badge className="bg-amber-200 text-amber-900 border-none font-bold text-[10px]">
            Simulação de Campo
          </Badge>
        </div>
      )}

      {/* Abas de Navegação Interna */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto bg-white p-1 rounded-xl shadow-sm">
        <button
          onClick={() => setTabAtiva('equipamentos')}
          className={`flex items-center gap-2.5 px-5 py-3 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            tabAtiva === 'equipamentos'
              ? 'bg-[#002B49] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Equipamentos</span>
          <span
            className={`px-2 py-0.5 text-xs font-black rounded-full ${
              tabAtiva === 'equipamentos'
                ? 'bg-[#EA6A1E] text-white'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {equipamentos.length}
          </span>
        </button>

        <button
          onClick={() => setTabAtiva('agenda')}
          className={`flex items-center gap-2.5 px-5 py-3 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            tabAtiva === 'agenda'
              ? 'bg-[#002B49] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Agenda de Serviços</span>
          <span
            className={`px-2 py-0.5 text-xs font-black rounded-full ${
              tabAtiva === 'agenda' ? 'bg-[#EA6A1E] text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {agendamentos.length}
          </span>
        </button>

        <button
          onClick={() => setTabAtiva('relatorios')}
          className={`flex items-center gap-2.5 px-5 py-3 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
            tabAtiva === 'relatorios'
              ? 'bg-[#002B49] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Relatórios de Atendimento</span>
          <span
            className={`px-2 py-0.5 text-xs font-black rounded-full ${
              tabAtiva === 'relatorios' ? 'bg-[#EA6A1E] text-white' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {relatorios.length}
          </span>
        </button>
      </div>

      {/* =========================================================
          ABA 1: EQUIPAMENTOS
         ========================================================= */}
      {tabAtiva === 'equipamentos' && (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border-l-4 border-[#002B49] p-4 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-slate-500">Total de Equipamentos</p>
                <p className="text-2xl font-black font-mono text-slate-900 mt-1">{kpis.total}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#002B49] flex items-center justify-center font-bold">
                <Wrench className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border-l-4 border-rose-500 p-4 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-slate-500">Alertas de Vencimento</p>
                <p className="text-2xl font-black font-mono text-rose-600 mt-1">{kpis.alerta}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border-l-4 border-[#EA6A1E] p-4 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-bold text-slate-500">Manutenções Próximas</p>
                <p className="text-2xl font-black font-mono text-[#EA6A1E] mt-1">
                  {kpis.manutencao}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#EA6A1E] flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Barra de Filtros & Ação */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={buscaEquip}
                  onChange={(e) => setBuscaEquip(e.target.value)}
                  placeholder="Buscar por código, obra ou responsável..."
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <select
                value={filtroStatusEquip}
                onChange={(e) => setFiltroStatusEquip(e.target.value)}
                className="h-9 px-3 rounded-md border border-slate-200 text-xs font-semibold bg-white text-slate-700"
              >
                <option value="todos">Todos Status</option>
                <option value="Ativo">Ativo</option>
                <option value="Alerta">Alerta</option>
                <option value="Em manutenção">Em Manutenção</option>
              </select>
            </div>
          </div>

          {/* Grid de Cards de Equipamento */}
          {equipamentosFiltrados.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
              <Wrench className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-bold text-slate-800 text-base">
                Nenhum equipamento encontrado na frota
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
                Comece cadastrando o primeiro equipamento da sua frota para gerar a etiqueta com QR
                Code de rastreabilidade.
              </p>
              {canManageFleet && (
                <p className="text-xs text-[#002B49] font-semibold mt-2">
                  Para cadastrar novos equipamentos na frota, acesse a{' '}
                  <strong>Central de Cadastros</strong>.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {equipamentosFiltrados.map((eq) => {
                const obraNome = getObraNome(eq.obraId)
                const statusFmt = formatStatusEquipamento(eq.status)
                const urlTag = `https://app.altgruas.com.br/e/${encodeURIComponent(eq.numeroSerie)}`

                return (
                  <div
                    key={eq.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
                  >
                    <div>
                      {/* Topo do card: Código, Tipo e Badge de Status */}
                      <div className="flex items-start justify-between pb-3 border-b border-slate-100">
                        <div>
                          <span className="font-mono text-lg font-black text-[#002B49]">
                            {eq.numeroSerie}
                          </span>
                          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            {formatTipoEquipamento(eq.tipo)}
                          </p>
                        </div>
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold px-2 py-0.5 ${getStatusBadgeVariant(
                            statusFmt,
                          )}`}
                        >
                          {statusFmt}
                        </Badge>
                      </div>

                      {/* Corpo do card: QR Code real clicável + Detalhes */}
                      <div className="flex items-center gap-3 mt-3">
                        <div
                          onClick={() => setModalEtiquetaEquipamento(eq)}
                          id={`etiqueta-qr-svg-${eq.numeroSerie}`}
                          title="Clique para ampliar e baixar etiqueta"
                          className="bg-white p-2 border border-slate-200 rounded-lg shrink-0 cursor-pointer hover:border-[#002B49] transition-colors relative group"
                        >
                          <QRCodeSVG value={urlTag} size={84} fgColor="#002B49" bgColor="#FFFFFF" />
                          <span className="absolute inset-0 bg-[#002B49]/80 text-white text-[9px] font-bold rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            Ampliar
                          </span>
                        </div>

                        <div className="text-xs space-y-1.5 min-w-0">
                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">
                              Localização / Obra
                            </span>
                            <span
                              className="font-bold text-slate-800 truncate block"
                              title={obraNome}
                            >
                              {obraNome}
                            </span>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">
                              Responsável Técnico
                            </span>
                            <span
                              className="font-medium text-slate-700 truncate block text-[11px]"
                              title={eq.responsavelTecnico}
                            >
                              {eq.responsavelTecnico || 'AltGruas Control'}
                            </span>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">
                              Próxima Manutenção
                            </span>
                            <span className="font-bold text-[#002B49] text-[11px]">
                              {eq.status === 'em_manutencao' ? 'Em andamento' : 'Em 30 dias'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Rodapé: Botões "Ficha" e "Baixar Etiqueta" */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setModalFichaEquipamentoId(eq.id)}
                        className="text-xs font-bold text-[#002B49] border-[#002B49]/30 hover:bg-slate-50"
                      >
                        📜 Ficha
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => setModalEtiquetaEquipamento(eq)}
                        className="text-xs font-bold bg-[#EA6A1E] hover:bg-[#DD5D12] text-white shadow-sm"
                      >
                        🏷️ Etiqueta
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          ABA 2: AGENDA DE SERVIÇOS
         ========================================================= */}
      {tabAtiva === 'agenda' && (
        <div className="space-y-6">
          {/* Barra de Filtros & Ação da Agenda */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <select
                value={filtroTecnicoAgenda}
                onChange={(e) => setFiltroTecnicoAgenda(e.target.value)}
                className="h-9 px-3 rounded-md border border-slate-200 text-xs font-semibold bg-white text-slate-700"
              >
                <option value="todos">Todos os Técnicos</option>
                {TECNICOS_PADRAO.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={filtroPeriodoAgenda}
                onChange={(e) => setFiltroPeriodoAgenda(e.target.value)}
                className="h-9 px-3 rounded-md border border-slate-200 text-xs font-semibold bg-white text-slate-700"
              >
                <option value="todos">Todas as Datas</option>
                <option value="hoje">Hoje</option>
                <option value="amanha">Amanhã</option>
                <option value="proximos">Próximos dias</option>
              </select>
            </div>

            {canRegistrarEventos && (
              <Button
                onClick={() => setModalNovoAgendamentoAberto(true)}
                className="w-full sm:w-auto bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-9 px-4 rounded-lg shadow-sm flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Agendamento</span>
              </Button>
            )}
          </div>

          {/* Lista agrupada da agenda */}
          {agendaAgrupada.every((g) => g.itens.length === 0) ? (
            <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-bold text-slate-800 text-base">
                Nenhum serviço agendado. Crie um agendamento para começar.
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
                Agende manutenções preventivas, corretivas, montagens ou laudos para organizar o
                fluxo da equipe técnica.
              </p>
              {canRegistrarEventos && (
                <Button
                  onClick={() => setModalNovoAgendamentoAberto(true)}
                  className="bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold"
                >
                  <Plus className="w-4 h-4 mr-1.5" /> Novo agendamento
                </Button>
              )}{' '}
            </div>
          ) : (
            <div className="space-y-6">
              {agendaAgrupada.map((grupo) => {
                if (grupo.itens.length === 0) return null
                return (
                  <div key={grupo.key} className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-black uppercase text-[#002B49] tracking-wider">
                        📅 {grupo.titulo} ({grupo.itens.length})
                      </span>
                      <div className="flex-1 h-px bg-slate-200" />
                    </div>

                    <div className="space-y-2.5">
                      {grupo.itens.map((apt) => {
                        const [y, m, d] = apt.data.split('-')
                        const dataFmt = `${d}/${m}/${y}`

                        return (
                          <div
                            key={apt.id}
                            className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="flex items-start md:items-center gap-4">
                              {/* Caixa de horário */}
                              <div className="border-r border-slate-100 pr-4 shrink-0 min-w-[90px]">
                                <span className="font-mono text-xl font-black text-[#002B49] block leading-none">
                                  {apt.horario}
                                </span>
                                <span className="text-[11px] font-semibold text-slate-500 mt-1 block">
                                  {dataFmt}
                                </span>
                              </div>

                              {/* Detalhes do serviço */}
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-slate-900 text-sm">
                                    {apt.tipoServico}
                                  </span>
                                  <Badge className="bg-slate-100 text-[#002B49] font-mono font-bold text-xs hover:bg-slate-200 border border-slate-200">
                                    {apt.equipamentoCodigo}
                                  </Badge>

                                  <Badge
                                    className={`text-[10px] font-bold ${
                                      apt.status === 'Em execução'
                                        ? 'bg-[#EA6A1E] text-white animate-pulse'
                                        : apt.status === 'Concluído'
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : apt.status === 'Pendente de sincronização'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-blue-100 text-[#002B49]'
                                    }`}
                                  >
                                    {apt.status}
                                  </Badge>
                                </div>

                                <div className="flex items-center gap-4 text-xs text-slate-600 flex-wrap">
                                  <span>
                                    <strong>Obra:</strong> {apt.obraNome}
                                  </span>
                                  <span>
                                    <strong>Técnico:</strong> 👷 {apt.tecnico}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Botão Contextual de Ação */}
                            <div className="flex items-center justify-end gap-2 shrink-0">
                              {(apt.status === 'Agendado' || apt.status === 'Em rota') &&
                                canCheckinCheckoutRelatorio && (
                                  <Button
                                    onClick={() => handleFazerCheckin(apt)}
                                    className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-9 px-4 rounded-lg shadow"
                                  >
                                    <MapPin className="w-3.5 h-3.5 mr-1.5" /> Fazer check-in
                                  </Button>
                                )}

                              {apt.status === 'Em execução' && canCheckinCheckoutRelatorio && (
                                <Button
                                  onClick={() => abrirModalExecucao(apt)}
                                  className="bg-[#DD5D12] hover:bg-[#C2410C] text-white font-bold text-xs h-9 px-4 rounded-lg shadow animate-pulse"
                                >
                                  <Clock className="w-3.5 h-3.5 mr-1.5" /> Continuar / Check-out
                                </Button>
                              )}

                              {apt.status !== 'Agendado' &&
                                apt.status !== 'Em rota' &&
                                apt.status !== 'Em execução' && (
                                  <Button
                                    variant="outline"
                                    onClick={() => {
                                      const rel = relatorios.find((r) => r.id === apt.relatorioId)
                                      if (rel) {
                                        setModalRelatorioDetalhe(rel)
                                      } else {
                                        toast.info('Relatório associado não encontrado.')
                                      }
                                    }}
                                    className="text-xs font-bold text-[#002B49] border-[#002B49]/30"
                                  >
                                    <FileText className="w-3.5 h-3.5 mr-1.5" /> Ver Relatório
                                  </Button>
                                )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          ABA 3: RELATÓRIOS DE ATENDIMENTO
         ========================================================= */}
      {tabAtiva === 'relatorios' && (
        <div className="space-y-6">
          {/* Filtros de Relatórios */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={buscaRelatorio}
                  onChange={(e) => setBuscaRelatorio(e.target.value)}
                  placeholder="Buscar por ID, obra ou equipamento..."
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <select
                value={filtroEquipRelatorio}
                onChange={(e) => setFiltroEquipRelatorio(e.target.value)}
                className="h-9 px-3 rounded-md border border-slate-200 text-xs font-semibold bg-white text-slate-700"
              >
                <option value="todos">Todos Equipamentos</option>
                {equipamentos.map((eq) => (
                  <option key={eq.id} value={eq.numeroSerie}>
                    {eq.numeroSerie}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lista de Relatórios */}
          {relatoriosFiltrados.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center">
              <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-bold text-slate-800 text-base">
                Nenhum relatório ainda. Ele aparece aqui após o primeiro check-out.
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Execute atendimentos e checklists na aba Agenda para gerar automaticamente
                relatórios técnicos rastreáveis.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {relatoriosFiltrados.map((rep) => {
                const [y, m, d] = rep.data.split('-')
                const dataFmt = `${d}/${m}/${y}`

                return (
                  <div
                    key={rep.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-base font-black text-[#002B49]">
                          {rep.id}
                        </span>
                        <Badge className="bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          Atendimento Concluído
                        </Badge>
                        {rep.criadoOffline && (
                          <Badge className="bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Offline Sync
                          </Badge>
                        )}
                      </div>

                      <p className="text-sm font-bold text-slate-800">
                        {rep.tipoServico} •{' '}
                        <span className="font-mono text-[#002B49]">{rep.equipamentoCodigo}</span>
                      </p>

                      <p className="text-xs text-slate-600">
                        📍 {rep.obraNome} • 👷 Técnico: {rep.tecnico}
                      </p>

                      <p className="text-[11px] text-slate-500">
                        Data: {dataFmt} • Horário: {rep.checkinHora} às {rep.checkoutHora} (
                        {rep.duracao}) • 📸 {rep.qtdFotos} foto(s)
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => setModalRelatorioDetalhe(rep)}
                        className="bg-[#002B49] hover:bg-[#001E33] text-white font-bold text-xs h-9 px-4 rounded-lg shadow-sm"
                      >
                        🔍 Ver Detalhes
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          const eq = equipamentos.find(
                            (e) =>
                              e.id === rep.equipamentoId || e.numeroSerie === rep.equipamentoCodigo,
                          )
                          if (eq) setModalFichaEquipamentoId(eq.id)
                        }}
                        className="text-xs font-bold text-[#002B49] border-[#002B49]/30 h-9"
                      >
                        📜 Ver na Ficha
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          MODAL 1: CADASTRAR NOVO EQUIPAMENTO
         ========================================================= */}
      <Dialog open={modalNovoEquipamentoAberto} onOpenChange={setModalNovoEquipamentoAberto}>
        <DialogContent className="max-w-md bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black uppercase text-[#002B49]">
              Cadastrar Novo Equipamento
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCadastrarEquipamento} className="space-y-4 text-xs mt-2">
            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Código do Equipamento *
              </label>
              <Input
                required
                value={formNovoCodigo}
                onChange={(e) => setFormNovoCodigo(e.target.value.toUpperCase())}
                placeholder="Ex.: GRU-005 ou ELV-002"
                className="font-mono text-sm uppercase"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Tipo de Equipamento *
              </label>
              <select
                value={formNovoTipo}
                onChange={(e) => setFormNovoTipo(e.target.value as TipoEquipamento)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-medium bg-white"
              >
                <option value="grua_torre_fixa">Grua de Torre Fixa</option>
                <option value="grua_ascensional">Grua Ascensional</option>
                <option value="elevador_cremalheira">Elevador de Cremalheira</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Obra / Local *
              </label>
              {obras.length > 0 && (
                <select
                  value={formNovoObraId}
                  onChange={(e) => setFormNovoObraId(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-medium bg-white mb-2"
                >
                  <option value="">Selecione uma obra cadastrada...</option>
                  {obras.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.nome}
                    </option>
                  ))}
                  <option value="nova">+ Informar nome de obra manualmente</option>
                </select>
              )}
              {(!formNovoObraId || formNovoObraId === 'nova' || obras.length === 0) && (
                <Input
                  required={!formNovoObraId || formNovoObraId === 'nova'}
                  value={formNovoObraNomeManual}
                  onChange={(e) => setFormNovoObraNomeManual(e.target.value)}
                  placeholder="Ex.: Residencial Horizon - Torre B"
                />
              )}
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Responsável Técnico / Operador *
              </label>
              <Input
                required
                value={formNovoResponsavel}
                onChange={(e) => setFormNovoResponsavel(e.target.value)}
                placeholder="Ex.: Eng. Carlos Mendes (CREA 48291)"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Status Operacional Inicial
              </label>
              <select
                value={formNovoStatus}
                onChange={(e) => setFormNovoStatus(e.target.value as StatusEquipamento)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-medium bg-white"
              >
                <option value="em_obra">Ativo (Operação Liberada)</option>
                <option value="parado">Alerta (Documento/Laudo Pendente)</option>
                <option value="em_manutencao">Em Manutenção</option>
              </select>
            </div>

            <DialogFooter className="pt-2 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalNovoEquipamentoAberto(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-[#002B49] hover:bg-[#001E33] text-white font-bold"
              >
                Salvar & Gerar QR Code
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* =========================================================
          MODAL 2: FICHA DO EQUIPAMENTO — RASTREABILIDADE
         ========================================================= */}
      <Dialog
        open={!!modalFichaEquipamentoId}
        onOpenChange={(open) => !open && setModalFichaEquipamentoId(null)}
      >
        <DialogContent className="max-w-2xl bg-white p-6 max-h-[90vh] overflow-y-auto">
          {equipFichaSelecionado && (
            <div className="space-y-5">
              <DialogHeader>
                <DialogTitle className="text-base font-black uppercase text-[#002B49]">
                  Ficha do Equipamento — Rastreabilidade
                </DialogTitle>
              </DialogHeader>

              {/* Banner com código, tipo, obra e URL de acesso */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <span className="font-mono text-2xl font-black text-[#002B49]">
                    {equipFichaSelecionado.numeroSerie}
                  </span>
                  <p className="text-xs font-bold text-slate-800">
                    {formatTipoEquipamento(equipFichaSelecionado.tipo)}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    📍 {getObraNome(equipFichaSelecionado.obraId)}
                  </p>
                </div>

                <div className="text-right flex flex-col items-end">
                  <Badge
                    variant="outline"
                    className={`text-xs font-bold px-2.5 py-0.5 ${getStatusBadgeVariant(
                      formatStatusEquipamento(equipFichaSelecionado.status),
                    )}`}
                  >
                    {formatStatusEquipamento(equipFichaSelecionado.status)}
                  </Badge>
                  <span className="text-[11px] text-slate-400 mt-2 block">URL de Acesso:</span>
                  <span className="font-mono text-[11px] text-[#002B49] font-bold">
                    app.altgruas.com.br/e/{equipFichaSelecionado.numeroSerie}
                  </span>
                </div>
              </div>

              {/* Cabeçalho da Timeline + Botão Adicionar Evento */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wider">
                  Histórico Técnico e Eventos
                </h4>
                <Button
                  size="sm"
                  onClick={() => setBoxAddEventoAberto(!boxAddEventoAberto)}
                  className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white text-xs font-bold h-8"
                >
                  + Adicionar Evento
                </Button>
              </div>

              {/* Formulário inline para adicionar evento */}
              {boxAddEventoAberto && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-bold text-[#002B49] uppercase">
                    Novo Registro de Evento na Ficha
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Tipo (ex: Laudo, Ascensão, Inspeção)"
                      value={formEvTipo}
                      onChange={(e) => setFormEvTipo(e.target.value)}
                      className="text-xs h-8"
                    />
                    <Input
                      type="date"
                      value={formEvData}
                      onChange={(e) => setFormEvData(e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Responsável Técnico"
                      value={formEvTecnico}
                      onChange={(e) => setFormEvTecnico(e.target.value)}
                      className="text-xs h-8"
                    />
                    <select
                      value={formEvStatus}
                      onChange={(e) => setFormEvStatus(e.target.value)}
                      className="h-8 px-2 rounded-md border border-slate-200 text-xs font-medium bg-white"
                    >
                      <option value="Concluído">Concluído</option>
                      <option value="Aprovado">Aprovado</option>
                      <option value="Emitido">Emitido</option>
                      <option value="Vencido">Vencido</option>
                      <option value="Em Andamento">Em Andamento</option>
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    value={formEvObs}
                    onChange={(e) => setFormEvObs(e.target.value)}
                    placeholder="Observações e apontamentos técnicos..."
                    className="w-full p-2 rounded-md border border-slate-200 text-xs"
                  />

                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setBoxAddEventoAberto(false)}
                      className="text-xs h-8"
                    >
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleAdicionarEventoInline}
                      className="bg-[#002B49] text-white font-bold text-xs h-8"
                    >
                      Salvar na Ficha
                    </Button>
                  </div>
                </div>
              )}

              {/* Linha do tempo vertical com dots coloridos */}
              <div className="relative pl-6 space-y-4 border-l-2 border-slate-200 ml-2">
                {eventosFicha.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">Nenhum evento registrado ainda.</p>
                ) : (
                  eventosFicha.map((ev) => {
                    const isVencido =
                      ev.descricao?.toLowerCase().includes('vencid') ||
                      ev.titulo?.toLowerCase().includes('vencid')
                    const isAndamento =
                      ev.descricao?.toLowerCase().includes('andamento') ||
                      ev.titulo?.toLowerCase().includes('andamento')

                    return (
                      <div key={ev.id} className="relative">
                        {/* Dot da timeline */}
                        <div
                          className={`absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow ${
                            isVencido
                              ? 'bg-rose-600 ring-2 ring-rose-400'
                              : isAndamento
                                ? 'bg-[#EA6A1E] ring-2 ring-[#EA6A1E]/40'
                                : 'bg-[#002B49] ring-2 ring-[#002B49]/40'
                          }`}
                        />

                        {/* Card do evento */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#002B49] uppercase">
                              {ev.titulo || ev.tipo}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono font-semibold">
                              {ev.data}
                            </span>
                          </div>

                          <p className="text-slate-600 text-[11px]">
                            <strong>Responsável:</strong> {ev.tecnico || 'Equipe AltGruas'}
                          </p>

                          {ev.descricao && (
                            <p className="p-2 bg-white rounded border border-slate-200 text-slate-700 mt-1">
                              {ev.descricao}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Botões do rodapé da Ficha */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs">
                <span className="text-slate-500">
                  Responsável: <strong>{equipFichaSelecionado.responsavelTecnico}</strong>
                </span>
                <Button
                  variant="outline"
                  onClick={() => window.print()}
                  className="text-xs font-bold text-[#002B49]"
                >
                  <Printer className="w-3.5 h-3.5 mr-1.5" /> Imprimir Ficha
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* =========================================================
          MODAL 3: ETIQUETA DE RASTREABILIDADE (PREVIEW & PNG)
         ========================================================= */}
      <Dialog
        open={!!modalEtiquetaEquipamento}
        onOpenChange={(open) => !open && setModalEtiquetaEquipamento(null)}
      >
        <DialogContent className="max-w-md bg-white p-6 text-center">
          {modalEtiquetaEquipamento && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-base font-black uppercase text-[#002B49]">
                  Etiqueta de Rastreabilidade
                </DialogTitle>
              </DialogHeader>

              <p className="text-xs text-slate-500">
                Etiqueta oficial impermeável padrão ABNT / NR-18. Pronta para afixação na cabine ou
                mastro do equipamento.
              </p>

              {/* Card da Etiqueta com design oficial */}
              <div
                id="etiqueta-preview-box"
                className="max-w-[280px] mx-auto bg-white border-4 border-[#002B49] rounded-xl overflow-hidden shadow-xl"
              >
                {/* Faixa Superior Azul Marinho */}
                <div className="bg-[#002B49] text-white py-2.5 px-3 text-center">
                  <p className="font-black text-xs tracking-wider">▲ ALTGRUAS CONTROL</p>
                  <p className="text-[9px] text-[#EA6A1E] font-bold uppercase tracking-tight">
                    Rastreabilidade de Equipamento
                  </p>
                </div>

                <div className="p-4 space-y-2">
                  <p className="font-mono text-2xl font-black text-[#002B49] leading-none">
                    {modalEtiquetaEquipamento.numeroSerie}
                  </p>
                  <p className="text-[10px] font-bold text-slate-600 uppercase">
                    {formatTipoEquipamento(modalEtiquetaEquipamento.tipo)}
                  </p>

                  <div className="flex justify-center py-2">
                    <QRCodeSVG
                      value={`https://app.altgruas.com.br/e/${encodeURIComponent(
                        modalEtiquetaEquipamento.numeroSerie,
                      )}`}
                      size={140}
                      fgColor="#002B49"
                      bgColor="#FFFFFF"
                    />
                  </div>

                  <p className="text-[11px] font-bold text-slate-800 truncate px-2">
                    {getObraNome(modalEtiquetaEquipamento.obraId)}
                  </p>
                  <p className="font-mono text-[9px] text-slate-500 break-all">
                    https://app.altgruas.com.br/e/{modalEtiquetaEquipamento.numeroSerie}
                  </p>
                </div>

                {/* Faixa Inferior Laranja de Segurança */}
                <div className="bg-[#EA6A1E] text-white py-1.5 px-2 text-[10px] font-black uppercase tracking-wider">
                  USO OBRIGATÓRIO NR-18 • NÃO REMOVER
                </div>
              </div>

              {/* Botões de Ação */}
              <div className="flex items-center justify-center gap-2 pt-2">
                <Button
                  onClick={() => handleDownloadEtiquetaPNG(modalEtiquetaEquipamento)}
                  className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-9 px-4 rounded-lg shadow"
                >
                  <Download className="w-4 h-4 mr-1.5" /> Baixar Etiqueta PNG
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.print()}
                  className="text-xs font-bold text-[#002B49]"
                >
                  <Printer className="w-4 h-4 mr-1.5" /> Imprimir
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* =========================================================
          MODAL 4: SIMULADOR DE LEITURA QR NA OBRA
         ========================================================= */}
      <Dialog open={modalScannerAberto} onOpenChange={setModalScannerAberto}>
        <DialogContent className="max-w-md bg-white p-6 text-center">
          <DialogHeader>
            <DialogTitle className="text-base font-black uppercase text-[#002B49]">
              Simulador de Leitura QR Code
            </DialogTitle>
          </DialogHeader>

          <p className="text-xs text-slate-600">
            Simula o operador, técnico ou fiscal apontando a câmera do celular para a placa física
            na grua:
          </p>

          {/* Viewfinder animado com laser */}
          <div className="w-56 h-56 mx-auto my-3 rounded-2xl bg-[#001E33] border-4 border-dashed border-[#002B49] relative overflow-hidden flex items-center justify-center shadow-inner">
            <div className="w-full h-0.5 bg-[#EA6A1E] shadow-[0_0_12px_#EA6A1E] absolute top-1/4 animate-bounce" />
            <div className="text-center space-y-1">
              <Camera className="w-8 h-8 text-white/40 mx-auto" />
              <span className="font-mono text-[10px] text-white/60 tracking-wider">
                [ CÂMERA ATIVA ]
              </span>
            </div>
          </div>

          <div className="text-left space-y-1.5 my-2">
            <label className="text-[11px] font-bold text-slate-700 uppercase">
              Selecione a etiqueta física detectada:
            </label>
            <select
              value={scannerSelectedCode}
              onChange={(e) => setScannerSelectedCode(e.target.value)}
              className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-semibold bg-white"
            >
              {equipamentos.map((eq) => (
                <option key={eq.id} value={eq.numeroSerie}>
                  {eq.numeroSerie} — {formatTipoEquipamento(eq.tipo)} ({getObraNome(eq.obraId)})
                </option>
              ))}
            </select>
          </div>

          <DialogFooter className="pt-2">
            <Button
              onClick={handleReconhecerTagScanner}
              className="w-full bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-10 shadow"
            >
              ⚡ Reconhecer Tag & Acessar Ficha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* =========================================================
          MODAL 5: NOVO AGENDAMENTO
         ========================================================= */}
      <Dialog open={modalNovoAgendamentoAberto} onOpenChange={setModalNovoAgendamentoAberto}>
        <DialogContent className="max-w-md bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-black uppercase text-[#002B49]">
              Novo Agendamento de Serviço
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCriarAgendamento} className="space-y-3.5 text-xs mt-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-bold text-slate-700 block mb-1 uppercase">
                  Data do Serviço *
                </label>
                <Input
                  type="date"
                  required
                  value={formAptData}
                  onChange={(e) => setFormAptData(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1 uppercase">
                  Horário Previsto *
                </label>
                <Input
                  type="time"
                  required
                  value={formAptHorario}
                  onChange={(e) => setFormAptHorario(e.target.value)}
                  className="text-xs h-9"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Tipo de Serviço *
              </label>
              <select
                value={formAptTipoServico}
                onChange={(e) => setFormAptTipoServico(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-medium bg-white"
              >
                {TIPOS_SERVICO_AGENDA.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">Equipamento *</label>
              <select
                required
                value={formAptEquipamentoId}
                onChange={(e) => handleSelectEquipamentoAgenda(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-medium bg-white"
              >
                <option value="">Selecione o equipamento...</option>
                {equipamentos.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.numeroSerie} — {formatTipoEquipamento(eq.tipo)} ({getObraNome(eq.obraId)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Obra / Local *
              </label>
              <Input
                required
                value={formAptObraNome}
                onChange={(e) => setFormAptObraNome(e.target.value)}
                placeholder="Ex.: Residencial Horizon - Torre B"
                className="text-xs h-9"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Técnico Responsável *
              </label>
              <select
                value={formAptTecnico}
                onChange={(e) => setFormAptTecnico(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs font-medium bg-white"
              >
                {TECNICOS_PADRAO.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1 uppercase">
                Observações Iniciais
              </label>
              <textarea
                rows={2}
                value={formAptObs}
                onChange={(e) => setFormAptObs(e.target.value)}
                placeholder="Instruções adicionais ou peças a levar..."
                className="w-full p-2 rounded-md border border-slate-200 text-xs"
              />
            </div>

            <DialogFooter className="pt-2 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalNovoAgendamentoAberto(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold"
              >
                Salvar Agendamento
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* =========================================================
          MODAL 6: EXECUÇÃO EM OBRA (CHECK-IN, CHECKLIST & CHECK-OUT)
         ========================================================= */}
      <Dialog
        open={!!modalExecucaoAgendamento}
        onOpenChange={(open) => !open && setModalExecucaoAgendamento(null)}
      >
        <DialogContent className="max-w-2xl bg-white p-6 max-h-[90vh] overflow-y-auto">
          {modalExecucaoAgendamento && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-base font-black uppercase text-[#002B49]">
                  Execução em Obra & Checklist
                </DialogTitle>
              </DialogHeader>

              {/* Banner de Check-in e Cronômetro */}
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-black uppercase text-[#EA6A1E] tracking-wider block">
                    Check-in Confirmado
                  </span>
                  <p className="font-bold text-slate-900 text-sm">
                    📍{' '}
                    {modalExecucaoAgendamento.checkin?.local || modalExecucaoAgendamento.obraNome}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong>Equipamento:</strong> {modalExecucaoAgendamento.equipamentoCodigo} |{' '}
                    <strong>Técnico:</strong> {modalExecucaoAgendamento.tecnico} |{' '}
                    <strong>Entrada:</strong> {modalExecucaoAgendamento.checkin?.hora}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">
                    Tempo em Execução
                  </span>
                  <div className="font-mono text-2xl font-black text-[#EA6A1E] bg-white px-3 py-1 rounded-lg border border-orange-200 inline-block shadow-sm">
                    {formatTimer(tempoDecorridoSec)}
                  </div>
                </div>
              </div>

              {/* Checklist Obrigatório de 8 Itens */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-black text-xs uppercase text-slate-800">
                    Checklist Obrigatório de Segurança & Manutenção
                  </h4>
                  <button
                    type="button"
                    onClick={handleMarcarTodosChecklist}
                    className="text-xs font-bold text-[#002B49] hover:underline"
                  >
                    Marcar todos
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ITENS_CHECKLIST_PADRAO.map((item) => (
                    <label
                      key={item}
                      onClick={() => toggleChecklistItem(item)}
                      className={`flex items-center gap-2.5 p-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        execChecklist[item]
                          ? 'bg-white border-[#002B49] text-slate-900 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      {execChecklist[item] ? (
                        <CheckSquare className="w-4 h-4 text-[#002B49] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Zona de Anexo de Fotos */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase block">
                  Evidências Fotográficas do Serviço
                </label>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:border-[#002B49] hover:bg-slate-50 transition-colors"
                >
                  <Camera className="w-6 h-6 text-[#002B49] mx-auto mb-1" />
                  <p className="font-bold text-xs text-[#002B49]">
                    + Anexar Foto da Obra (Câmera / Arquivo)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {execFotos.length} foto(s) registradas no atendimento
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadFotoExecucao}
                    className="hidden"
                  />
                </div>

                {execFotos.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {execFotos.map((foto, idx) => (
                      <div
                        key={foto.id || idx}
                        className="w-16 h-16 rounded-lg overflow-hidden border border-slate-200 relative group shrink-0"
                      >
                        {foto.tipoMidia === 'video' ? (
                          <video
                            src={foto.url}
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src={foto.url}
                            alt={`Evidência ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setExecFotos((prev) => prev.filter((f) => f.id !== foto.id))
                          }
                          className="absolute inset-0 bg-rose-900/70 text-white font-bold text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          Remover
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Observações e Responsável */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                    Observações & Ocorrências do Atendimento *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={execObs}
                    onChange={(e) => setExecObs(e.target.value)}
                    placeholder="Descreva os serviços executados, peças inspecionadas e eventuais ajustes..."
                    className="w-full p-2.5 rounded-md border border-slate-200 text-xs font-normal"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                    Nome do Responsável da Obra (para assinatura) *
                  </label>
                  <Input
                    required
                    value={execResponsavelObra}
                    onChange={(e) => setExecResponsavelObra(e.target.value)}
                    placeholder="Ex.: Eng. Marcos Silveira ou Mestre Paulo"
                    className="text-xs h-9"
                  />
                </div>
              </div>

              {/* Ações do Rodapé da Execução */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalExecucaoAgendamento(null)}
                  className="text-xs"
                >
                  Salvar Parcial
                </Button>

                {canCheckinCheckoutRelatorio && (
                  <Button
                    onClick={handleFazerCheckout}
                    className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-10 px-5 rounded-lg shadow"
                  >
                    🏁 Fazer Check-out & Gerar Relatório
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* =========================================================
          MODAL 7: RELATÓRIO DE ATENDIMENTO COMPLETO IMPRIMÍVEL
         ========================================================= */}
      <Dialog
        open={!!modalRelatorioDetalhe}
        onOpenChange={(open) => !open && setModalRelatorioDetalhe(null)}
      >
        <DialogContent className="max-w-2xl bg-white p-6 max-h-[90vh] overflow-y-auto">
          {modalRelatorioDetalhe && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle className="text-base font-black uppercase text-[#002B49]">
                  Relatório de Atendimento Técnico
                </DialogTitle>
              </DialogHeader>

              {/* Folha do Relatório */}
              <div
                id="printable-report-sheet"
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm"
              >
                {/* Header oficial */}
                <div className="flex items-start justify-between border-b-2 border-[#002B49] pb-3">
                  <div>
                    <span className="font-black text-lg text-[#002B49] tracking-tight block">
                      ▲ ALTGRUAS CONTROL
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Relatório de Atendimento Técnico — apoio à rastreabilidade NR-18/NR-35
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-base font-black text-slate-900 block">
                      {modalRelatorioDetalhe.id}
                    </span>
                    <span className="text-[11px] text-slate-500 font-semibold">
                      Data: {modalRelatorioDetalhe.data}
                    </span>
                  </div>
                </div>

                {/* Dados do Equipamento e Obra */}
                <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Equipamento
                    </span>
                    <span className="font-mono font-bold text-sm text-[#002B49] block">
                      {modalRelatorioDetalhe.equipamentoCodigo}
                    </span>
                    <span className="text-slate-600 block mt-0.5">
                      <strong>Serviço:</strong> {modalRelatorioDetalhe.tipoServico}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Obra / Local
                    </span>
                    <span className="font-bold text-slate-900 block">
                      {modalRelatorioDetalhe.obraNome}
                    </span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      {modalRelatorioDetalhe.localizacao}
                    </span>
                  </div>
                </div>

                {/* Métricas de Tempo */}
                <div className="grid grid-cols-3 gap-2 bg-blue-50/60 border border-blue-100 rounded-lg p-2.5 text-center text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Check-in
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {modalRelatorioDetalhe.checkinHora}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Check-out
                    </span>
                    <span className="font-mono font-bold text-slate-900">
                      {modalRelatorioDetalhe.checkoutHora}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">
                      Duração
                    </span>
                    <span className="font-mono font-bold text-[#002B49]">
                      {modalRelatorioDetalhe.duracao}
                    </span>
                  </div>
                </div>

                {/* Itens do Checklist */}
                <div>
                  <h5 className="font-black text-xs uppercase text-slate-800 mb-2">
                    Itens do Checklist de Manutenção
                  </h5>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                      <tbody>
                        {modalRelatorioDetalhe.checklist?.map((c, i) => (
                          <tr
                            key={i}
                            className="border-b border-slate-100 last:border-b-0 odd:bg-slate-50/50"
                          >
                            <td className="p-2 font-medium text-slate-800">{c.item}</td>
                            <td className="p-2 text-right">
                              <Badge
                                variant="outline"
                                className={`text-[10px] font-bold ${
                                  c.status === 'Conforme'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                    : 'bg-rose-50 text-rose-700 border-rose-300'
                                }`}
                              >
                                {c.status === 'Conforme' ? '✔ CONFORME' : '✖ NÃO CONFORME'}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Observações */}
                <div>
                  <h5 className="font-black text-xs uppercase text-slate-800 mb-1">
                    Observações & Ocorrências Registradas
                  </h5>
                  <div className="bg-amber-50/60 border-l-4 border-[#EA6A1E] p-3 rounded-r-lg text-xs text-slate-800">
                    {modalRelatorioDetalhe.observacoes}
                  </div>
                </div>

                {/* Fotos */}
                {modalRelatorioDetalhe.fotos && modalRelatorioDetalhe.fotos.length > 0 && (
                  <div>
                    <h5 className="font-black text-xs uppercase text-slate-800 mb-1.5">
                      Evidências Fotográficas ({modalRelatorioDetalhe.fotos.length})
                    </h5>
                    <div className="flex items-center gap-2 flex-wrap">
                      {modalRelatorioDetalhe.fotos.map((foto, i) => (
                        <div
                          key={foto.id || i}
                          className="w-16 h-16 object-cover rounded-lg border border-slate-200 overflow-hidden"
                        >
                          {foto.tipoMidia === 'video' ? (
                            <video
                              src={foto.url}
                              controls
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <img
                              src={foto.url}
                              alt={`Evidência ${i + 1}`}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Assinaturas */}
                <div className="grid grid-cols-2 gap-8 pt-8">
                  <div className="border-t border-slate-400 pt-2 text-center text-xs">
                    <p className="font-bold text-slate-900">{modalRelatorioDetalhe.tecnico}</p>
                    <p className="text-[10px] text-slate-500">Técnico Responsável AltGruas</p>
                  </div>

                  <div className="border-t border-slate-400 pt-2 text-center text-xs">
                    <p className="font-bold text-slate-900">
                      {modalRelatorioDetalhe.responsavelObra}
                    </p>
                    <p className="text-[10px] text-slate-500">Responsável da Obra</p>
                    {modalRelatorioDetalhe.mestreObraAssinadoEm ? (
                      <span className="inline-block mt-1 text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Recebimento assinado em{' '}
                        {new Date(modalRelatorioDetalhe.mestreObraAssinadoEm).toLocaleDateString(
                          'pt-BR',
                        )}
                      </span>
                    ) : (
                      canAssinarRecebimentoMestre && (
                        <button
                          type="button"
                          onClick={async () => {
                            dispararDicaContextual('assinatura_mestre')
                            const agoraIso = new Date().toISOString()
                            const relAtualizado: RelatorioAtendimento = {
                              ...modalRelatorioDetalhe,
                              mestreObraNome: profile?.nome || 'Mestre de Obra',
                              mestreObraAssinadoEm: agoraIso,
                              statusCadeiaAssinatura: modalRelatorioDetalhe.engenheiroAssinadoEm
                                ? 'concluido'
                                : modalRelatorioDetalhe.statusCadeiaAssinatura,
                            }
                            await salvarRelatorioAtendimento(relAtualizado, modoOfflineSimulado)
                            setRelatorios((prev) =>
                              prev.map((r) => (r.id === relAtualizado.id ? relAtualizado : r)),
                            )
                            setModalRelatorioDetalhe(relAtualizado)
                            toast.success('Recebimento do serviço assinado com sucesso!')
                          }}
                          className="mt-1.5 px-2.5 py-1 rounded-lg bg-[#004A99] hover:bg-[#003875] text-white font-bold text-[10px] transition-colors shadow-sm"
                        >
                          Assinar Recebimento
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* BLOCO DE VALIDAÇÃO TÉCNICA (ENGENHEIRO) */}
                <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 text-xs flex flex-col sm:flex-row items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-800 uppercase block text-[10px]">
                      Validação Técnica (Engenheiro Responsável)
                    </span>
                    <p className="text-slate-600 text-[11px]">
                      {modalRelatorioDetalhe.engenheiroAssinadoEm
                        ? `Validado por ${modalRelatorioDetalhe.engenheiroAprovadorNome || 'Engenheiro Responsável'} em ${new Date(modalRelatorioDetalhe.engenheiroAssinadoEm).toLocaleDateString('pt-BR')}`
                        : 'Aguardando conferência e validação técnica do engenheiro.'}
                    </p>
                  </div>
                  {!modalRelatorioDetalhe.engenheiroAssinadoEm &&
                    canValidarAssinarRelatoriosEngenheiro && (
                      <Button
                        size="sm"
                        onClick={async () => {
                          dispararDicaContextual('validacao_engenheiro')
                          const agoraIso = new Date().toISOString()
                          const relAtualizado: RelatorioAtendimento = {
                            ...modalRelatorioDetalhe,
                            engenheiroAprovadorNome: profile?.nome || 'Eng. Responsável',
                            engenheiroAssinadoEm: agoraIso,
                            statusCadeiaAssinatura: modalRelatorioDetalhe.mestreObraAssinadoEm
                              ? 'concluido'
                              : 'aguardando_mestre',
                          }
                          await salvarRelatorioAtendimento(relAtualizado, modoOfflineSimulado)
                          setRelatorios((prev) =>
                            prev.map((r) => (r.id === relAtualizado.id ? relAtualizado : r)),
                          )
                          setModalRelatorioDetalhe(relAtualizado)
                          toast.success('Validação técnica registrada com sucesso!')
                        }}
                        className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs shrink-0"
                      >
                        Validar Relatório
                      </Button>
                    )}
                </div>

                {/* Disclaimer NeRo */}
                <p className="text-[10px] text-slate-400 text-center pt-2">
                  Relatório de Atendimento Técnico emitido para apoio à rastreabilidade e
                  organização de controles. A liberação de operação depende de avaliação de
                  profissional habilitado.
                </p>
              </div>

              {/* Botões do Rodapé do Relatório */}
              <div className="flex items-center justify-between pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    const eq = equipamentos.find(
                      (e) =>
                        e.id === modalRelatorioDetalhe.equipamentoId ||
                        e.numeroSerie === modalRelatorioDetalhe.equipamentoCodigo,
                    )
                    if (eq) {
                      setModalRelatorioDetalhe(null)
                      setModalFichaEquipamentoId(eq.id)
                    }
                  }}
                  className="text-xs font-bold text-[#002B49]"
                >
                  📜 Ver na Ficha
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setModalRelatorioDetalhe(null)}
                    className="text-xs"
                  >
                    Fechar
                  </Button>
                  <Button
                    onClick={() => window.print()}
                    className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs"
                  >
                    <Printer className="w-4 h-4 mr-1.5" /> Baixar / Imprimir Relatório
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
export default RastreabilidadeQR
