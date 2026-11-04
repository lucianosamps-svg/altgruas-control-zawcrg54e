import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { useOnboarding } from '@/context/OnboardingContext'
import {
  TipoEvento,
  PecaSubstituida,
  EventoFoto,
  ItemChecklistPreenchido,
  StatusItemChecklist,
  PopAssociado,
} from '@/types/prontuario'
import { supabase } from '@/lib/supabase/client'
import { uploadArquivoSupabase } from '@/services/prontuarioService'
import { escolherVideo, uploadVideoAtendimento } from '@/services/atendimentoVideosService'
import { formatarBytes } from '@/services/formatarBytes'
import { instanciarChecklistInicial, calcularResumoChecklist } from '@/data/checklistsNR'
import {
  TIPOS_REGISTRO_NERO,
  mapearTipoEventoParaNeRo,
  sugerirPopsPorTipoRegistro,
} from '@/data/matrizPopNeroData'
import { toast } from 'sonner'
import {
  Wrench,
  Camera,
  Upload,
  Calendar,
  DollarSign,
  User,
  Clock,
  MapPin,
  AlertTriangle,
  WifiOff,
  CheckCircle,
  XCircle,
  FileCheck,
  CheckCircle2,
  Trash2,
  Plus,
  Loader2,
  CheckSquare,
  Layers,
  Search,
  Sparkles,
  UserCheck,
  ShieldAlert,
  Images,
  Video as VideoIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
interface ModalRegistroEventoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  equipamentoIdInicial?: string
  tipoRegistroNeRoInicial?: string
  popPreSelecionado?: PopAssociado | null
}

export const ModalRegistroEvento: React.FC<ModalRegistroEventoProps> = ({
  open,
  onOpenChange,
  equipamentoIdInicial,
  tipoRegistroNeRoInicial,
  popPreSelecionado,
}) => {
  const {
    equipamentos,
    obras,
    adicionarEvento,
    getEquipamentoById,
    getObraById,
    popsNeRo,
    isOnline,
  } = useApp()
  const {
    profile,
    isAdmin,
    isGestor,
    isTecnicoManutencao,
    isOperador,
    isSinaleiro,
    isOperadorOuSinaleiro,
    isSST,
    canRegistrarEventos,
    canRegistrarChecklistPreOp,
    canRegistrarOcorrencia,
    canRegistrarDesvioPlanoAcao,
    canInterromperOperacao,
    isEngenheiro,
  } = useAuth()
  const { dispararDicaContextual } = useOnboarding()

  // Nome do usuário logado como responsável padrão
  const usuarioLogadoNome = profile?.nome || 'Técnico AltGruas'

  // Determina tipos de eventos permitidos para o papel atual
  // - Admin, Gestor, Técnico de Manutenção: todos os tipos
  // - Operador e Sinaleiro: exclusivamente 'inspecao' (Checklist Diário Pré-Operação NR-18/35) conforme regra do usuário:
  //   "Sinaleiro e operador acessam ao canteiro de obras ao equipamento, não acessa matriz POP nem POP, apenas checklist diário"
  // - SST: 'avaria' (Ocorrência/anomalia) e 'inspecao' (Desvio/auditoria)
  const tiposPermitidos = React.useMemo<
    { value: TipoEvento; label: string; desc?: string }[]
  >(() => {
    if (isOperadorOuSinaleiro) {
      return [
        {
          value: 'inspecao',
          label: 'Checklist Diário Pré-Operação (NR-18 / NR-35)',
          desc: 'Inspeção diária obrigatória antes do início do turno e da movimentação de cargas',
        },
      ]
    }
    if (isAdmin || isGestor || isTecnicoManutencao) {
      return [
        { value: 'inspecao', label: 'Inspeção Periódica / Checklist NR-18 / NR-35' },
        { value: 'preventiva', label: 'Manutenção Preventiva' },
        { value: 'corretiva', label: 'Manutenção Corretiva' },
        { value: 'laudo', label: 'Emissão de Laudo Técnico / Entrega Técnica' },
        { value: 'avaria', label: 'Ocorrência / Avaria / Incidente NeRo' },
        { value: 'troca_peca', label: 'Troca de Peça' },
        { value: 'montagem', label: 'Montagem / Ascensão (Frota)' },
      ]
    }
    if (isSST) {
      return [
        {
          value: 'avaria',
          label: 'Ocorrência / Anomalia de Segurança (SST)',
          desc: 'Desvio grave, quase-acidente ou paralisação de atividade',
        },
        {
          value: 'inspecao',
          label: 'Auditoria de Campo / Desvio e Plano de Ação',
          desc: 'Inspeção de conformidade normativa NR-18/NR-35',
        },
      ]
    }
    return []
  }, [
    isAdmin,
    isGestor,
    isTecnicoManutencao,
    isOperador,
    isSinaleiro,
    isOperadorOuSinaleiro,
    isSST,
  ])

  // Etapas: 1 (Equipamento), 2 (Tipo de Registro), 3 (Formulário de Campo & Checklist & Fotos)
  // Permite fluxo em até 3 toques: toque 1 (escolhe equipamento) -> toque 2 (escolhe tipo) -> toque 3 (abre direto o formulário pré-preenchido)
  const [etapa, setEtapa] = useState<1 | 2 | 3>(1)

  // Chave do rascunho automático em localStorage
  const DRAFT_KEY = 'altgruas_registro_draft_v1'

  // Estado do formulário
  const [equipamentoId, setEquipamentoId] = useState<string>(equipamentoIdInicial || '')
  const defaultTipo = tiposPermitidos[0]?.value || 'preventiva'
  const [tipo, setTipo] = useState<TipoEvento>(defaultTipo)
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [tecnico, setTecnico] = useState(usuarioLogadoNome)
  const [data, setData] = useState(new Date().toISOString().split('T')[0])
  const [horasUso, setHorasUso] = useState<number>(0)
  const [custo, setCusto] = useState<number>(0)
  const [hasDraft, setHasDraft] = useState(false)

  // Campo NeRo: Operação Interrompida
  const [operacaoInterrompida, setOperacaoInterrompida] = useState(false)
  const [interrompidoPor, setInterrompidoPor] = useState('')
  const [interrompidoPorPapel, setInterrompidoPorPapel] = useState(
    profile?.papel === 'operador'
      ? 'Operador de equipamento'
      : profile?.papel === 'sinaleiro'
        ? 'Sinaleiro'
        : profile?.papel === 'tecnico_seguranca' || profile?.papel === 'sst'
          ? 'Técnico de segurança do trabalho'
          : profile?.papel === 'mestre_obra'
            ? 'Mestre de obra'
            : profile?.papel === 'engenheiro'
              ? 'Engenheiro'
              : profile?.papel === 'representante_legal' ||
                  profile?.papel === 'gestor' ||
                  profile?.papel === 'construtora'
                ? 'Representante legal'
                : profile?.papel === 'tecnico_diagnostico'
                  ? 'Técnico de diagnóstico e avaliação de risco'
                  : profile?.papel === 'tecnico_manutencao' || profile?.papel === 'tecnico'
                    ? 'Técnico especialista de manutenção'
                    : profile?.papel === 'admin'
                      ? 'Administrador'
                      : 'Profissional autorizado',
  )
  const [usuariosCanteiro, setUsuariosCanteiro] = useState<
    { id: string; nome: string; papel: string }[]
  >([])

  // Governança Documental e Matriz POP NeRo
  const [tipoRegistroNeRo, setTipoRegistroNeRo] = useState<string>('Checklist pré-operação')
  const [popsAssociados, setPopsAssociados] = useState<PopAssociado[]>([])
  const [modalPopsAberto, setModalPopsAberto] = useState(false)
  const [buscaPop, setBuscaPop] = useState('')
  const [elaboradoPor, setElaboradoPor] = useState('')
  const [revisadoPor, setRevisadoPor] = useState('')
  const [validadoPor, setValidadoPor] = useState('')
  const [aprovadoPor, setAprovadoPor] = useState('')

  // Campos específicos
  const [problema, setProblema] = useState('')
  const [causa, setCausa] = useState('')
  const [solucao, setSolucao] = useState('')
  const [providencias, setProvidencias] = useState('')
  const [pecas, setPecas] = useState<PecaSubstituida[]>([])

  // Nova peça temporária
  const [pecaNome, setPecaNome] = useState('')
  const [pecaQtd, setPecaQtd] = useState(1)
  const [pecaValor, setPecaValor] = useState(0)

  // Checklist NR-18 / NR-35
  const [checklist, setChecklist] = useState<ItemChecklistPreenchido[]>([])
  const [checklistIniciado, setChecklistIniciado] = useState(false)
  const [filtroCategoriaChecklist, setFiltroCategoriaChecklist] = useState<string>('todas')

  // Fotos
  const [fotos, setFotos] = useState<EventoFoto[]>([])
  const [fotosLocaisBuffer, setFotosLocaisBuffer] = useState<
    {
      id: string
      nome: string
      dataUrl: string
      legenda?: string
      dataHora: string
      latitude: number
      longitude: number
      local: string
    }[]
  >([])
  const [fotoLegenda, setFotoLegenda] = useState('')
  const [enviandoVideo, setEnviandoVideo] = useState(false)

  // Carregar lista de usuários ativos para sugestão no canteiro (com fallback offline)
  React.useEffect(() => {
    let montado = true
    const carregarUsuariosAtivos = async () => {
      try {
        const { data: lista, error } = await supabase
          .from('profiles')
          .select('id, nome, papel')
          .order('nome')
        if (!error && lista && montado) {
          setUsuariosCanteiro(lista as any)
        }
      } catch {
        // Fallback em caso de erro/offline mantido silencioso
      }
    }
    if (open) {
      carregarUsuariosAtivos()
    }
    return () => {
      montado = false
    }
  }, [open])

  // Efeito de auto-salvamento de rascunho em background durante o preenchimento (campo sob sol e luvas)
  React.useEffect(() => {
    if (!open) return
    if (!equipamentoId && !descricao && !problema) return

    const timer = setTimeout(() => {
      try {
        const rascunho = {
          equipamentoId,
          tipo,
          tipoRegistroNeRo,
          titulo,
          descricao,
          tecnico,
          horasUso,
          custo,
          problema,
          causa,
          solucao,
          providencias,
          operacaoInterrompida,
          data,
          atualizadoEm: new Date().toISOString(),
        }
        localStorage.setItem(DRAFT_KEY, JSON.stringify(rascunho))
      } catch {
        // ignore
      }
    }, 1200)

    return () => clearTimeout(timer)
  }, [
    open,
    equipamentoId,
    tipo,
    tipoRegistroNeRo,
    titulo,
    descricao,
    tecnico,
    horasUso,
    custo,
    problema,
    causa,
    solucao,
    providencias,
    operacaoInterrompida,
    data,
  ])

  // Restaurar rascunho salvo
  const handleRestaurarRascunho = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const d = JSON.parse(raw)
        if (d.equipamentoId) setEquipamentoId(d.equipamentoId)
        if (d.tipo) setTipo(d.tipo)
        if (d.tipoRegistroNeRo) setTipoRegistroNeRo(d.tipoRegistroNeRo)
        if (d.titulo) setTitulo(d.titulo)
        if (d.descricao) setDescricao(d.descricao)
        if (d.horasUso) setHorasUso(d.horasUso)
        if (d.custo) setCusto(d.custo)
        if (d.problema) setProblema(d.problema)
        if (d.causa) setCausa(d.causa)
        if (d.solucao) setSolucao(d.solucao)
        if (d.providencias) setProvidencias(d.providencias)
        if (d.operacaoInterrompida !== undefined) setOperacaoInterrompida(d.operacaoInterrompida)
        toast.success('Rascunho restaurado com sucesso!')
        setEtapa(3)
      }
    } catch {
      toast.error('Erro ao restaurar rascunho')
    }
  }

  const handleDescartarRascunho = () => {
    localStorage.removeItem(DRAFT_KEY)
    setHasDraft(false)
    toast.info('Rascunho anterior descartado.')
  }

  // Sincronizar quando abrir com id inicial
  React.useEffect(() => {
    if (open) {
      // Checar se há rascunho salvo
      try {
        const rawDraft = localStorage.getItem(DRAFT_KEY)
        if (rawDraft) {
          setHasDraft(true)
        }
      } catch {
        // ignore
      }

      const eqIdAlvo = equipamentoIdInicial || equipamentoId || (equipamentos[0]?.id ?? '')
      if (eqIdAlvo) {
        setEquipamentoId(eqIdAlvo)
        const eq = getEquipamentoById(eqIdAlvo)
        if (eq) {
          setHorasUso(eq.horasUso)
          const itensIniciais = instanciarChecklistInicial(eq.tipo, 'conforme')
          setChecklist(itensIniciais)
          setChecklistIniciado(true)
        }
      }

      // DICA CONTEXTUAL: Primeiro checklist pré-operação (operador)
      if (isOperadorOuSinaleiro) {
        dispararDicaContextual('checklist_preop_operador')
      }
      // DICA CONTEXTUAL: Primeiro registro de desvio (TST e engenheiro)
      if (isSST || isEngenheiro) {
        if (
          tipoRegistroNeRoInicial?.includes('Desvio') ||
          tipoRegistroNeRoInicial?.includes('Ocorrência')
        ) {
          dispararDicaContextual('desvio_tst_engenheiro')
        }
      }
      if (usuarioLogadoNome) {
        setTecnico(usuarioLogadoNome)
        setElaboradoPor(usuarioLogadoNome)
        setInterrompidoPor(usuarioLogadoNome)
      }

      // Se veio tipo NeRo pré-definido via atalho de POP
      if (tipoRegistroNeRoInicial) {
        setTipoRegistroNeRo(tipoRegistroNeRoInicial)
        // Mapear de volta para o TipoEvento interno mais próximo
        const tLower = tipoRegistroNeRoInicial.toLowerCase()
        if (tLower.includes('checklist') || tLower.includes('inspeção')) {
          setTipo('inspecao')
        } else if (tLower.includes('manutenção')) {
          setTipo('preventiva')
        } else if (tLower.includes('ocorrência') || tLower.includes('anomalia')) {
          setTipo('avaria')
        } else if (tLower.includes('frota')) {
          setTipo('montagem')
        } else if (tLower.includes('entrega')) {
          setTipo('laudo')
        }
      } else {
        // Garantir que o tipo selecionado seja permitido para o papel atual
        const tipoValido = tiposPermitidos.some((t) => t.value === tipo)
          ? tipo
          : tiposPermitidos[0]?.value || 'inspecao'
        setTipo(tipoValido)

        // Atualizar classificação NeRo coerente com o papel
        if (isOperadorOuSinaleiro) {
          setTipo('inspecao')
          setTipoRegistroNeRo('Checklist pré-operação')
          setPopsAssociados([])
        } else if (isSST) {
          setTipoRegistroNeRo(
            tipoValido === 'inspecao' ? 'Desvio/plano de ação' : 'Ocorrência/anomalia',
          )
        } else {
          setTipoRegistroNeRo(mapearTipoEventoParaNeRo(tipoValido))
        }
      }

      // Pré-vincular o POP se fornecido
      if (popPreSelecionado) {
        setPopsAssociados([popPreSelecionado])
      }

      setEtapa(1)
    }
  }, [
    open,
    equipamentoIdInicial,
    tipoRegistroNeRoInicial,
    popPreSelecionado,
    equipamentos,
    getEquipamentoById,
    usuarioLogadoNome,
    tiposPermitidos,
    isOperador,
    isSinaleiro,
    isOperadorOuSinaleiro,
    isSST,
  ])

  const selectedEquipamento = getEquipamentoById(equipamentoId)
  const selectedObra = selectedEquipamento ? getObraById(selectedEquipamento.obraId) : undefined

  // Atualiza itens do checklist quando trocar de equipamento
  const handleSelecionarEquipamento = (eqId: string) => {
    setEquipamentoId(eqId)
    const eq = getEquipamentoById(eqId)
    if (eq) {
      setHorasUso(eq.horasUso)
      const itens = instanciarChecklistInicial(eq.tipo, 'conforme')
      setChecklist(itens)
      setChecklistIniciado(true)
    }
  }

  // Atualizar status de um item de checklist
  const handleAtualizarItemChecklist = (
    itemId: string,
    novoStatus: StatusItemChecklist,
    observacao?: string,
  ) => {
    setChecklist((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          return {
            ...item,
            status: novoStatus,
            observacao: observacao !== undefined ? observacao : item.observacao,
          }
        }
        return item
      }),
    )
  }

  // Atualizar observação de item
  const handleAtualizarObsChecklist = (itemId: string, observacao: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, observacao } : item)),
    )
  }

  // Categorias únicas do checklist atual
  const categoriasChecklist = React.useMemo(() => {
    const setCat = new Set<string>()
    checklist.forEach((item) => setCat.add(item.categoria))
    return Array.from(setCat)
  }, [checklist])

  // Resumo do checklist
  const resumoChecklist = React.useMemo(() => {
    return calcularResumoChecklist(checklist)
  }, [checklist])

  // Adicionar peça
  const handleAddPeca = () => {
    if (!pecaNome.trim()) return
    const nova: PecaSubstituida = {
      nome: pecaNome.trim(),
      quantidade: pecaQtd > 0 ? pecaQtd : 1,
      valorUnitario: pecaValor >= 0 ? pecaValor : 0,
    }
    const novasPecas = [...pecas, nova]
    setPecas(novasPecas)
    // Atualiza custo calculado
    const totalPecas = novasPecas.reduce((acc, p) => acc + p.quantidade * p.valorUnitario, 0)
    setCusto(totalPecas)
    setPecaNome('')
    setPecaQtd(1)
    setPecaValor(0)
  }

  const handleRemovePeca = (index: number) => {
    const novasPecas = pecas.filter((_, i) => i !== index)
    setPecas(novasPecas)
    const totalPecas = novasPecas.reduce((acc, p) => acc + p.quantidade * p.valorUnitario, 0)
    setCusto(totalPecas)
  }

  const [fazendoUpload, setFazendoUpload] = useState(false)

  // Upload real de foto com integração ao storage do Supabase e metadados
  // Suporte a captura OFFLINE: converte para dataUrl (base64) e salva no buffer IndexedDB se offline
  const handleSimularFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setFazendoUpload(true)
    const nowStr = new Date().toLocaleString('pt-BR')
    const localTexto = selectedObra
      ? `${selectedObra.nome} - Canteiro`
      : 'Canteiro da Obra AltGruas'
    const lat = -23.5505 + (Math.random() - 0.5) * 0.05
    const lng = -46.6333 + (Math.random() - 0.5) * 0.05

    try {
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx]
        const fotoId =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `foto-${Date.now()}-${idx}`

        // Ler arquivo como base64 / DataURL para suporte offline garantido
        const reader = new FileReader()
        const dataUrlPromise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string)
          reader.readAsDataURL(file)
        })
        const dataUrl = await dataUrlPromise

        if (!navigator.onLine) {
          // Modo Offline: armazena no buffer local
          const fotoLocal = {
            id: fotoId,
            nome: file.name,
            dataUrl,
            legenda: fotoLegenda.trim() || `Evidência de campo (${file.name})`,
            dataHora: nowStr,
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
            local: localTexto,
          }
          setFotosLocaisBuffer((prev) => [...prev, fotoLocal])

          // Adiciona à pré-visualização com a dataUrl local
          setFotos((prev) => [
            ...prev,
            {
              id: fotoId,
              url: dataUrl,
              legenda: fotoLocal.legenda,
              dataHora: nowStr,
              latitude: Number(lat.toFixed(6)),
              longitude: Number(lng.toFixed(6)),
              local: localTexto,
            },
          ])
          // DICA CONTEXTUAL: Primeira foto anexada
          dispararDicaContextual('foto_anexada_tecnico')
        } else {
          // Modo Online: tenta upload direto para o Supabase Storage
          const { url, error } = await uploadArquivoSupabase(file, 'fotos')
          const finalUrl = error ? dataUrl : url

          const novaFoto: EventoFoto = {
            id: fotoId,
            url: finalUrl,
            legenda: fotoLegenda.trim() || `Registro fotográfico (${file.name})`,
            dataHora: nowStr,
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
            local: localTexto,
          }
          // DICA CONTEXTUAL: Primeira foto anexada
          dispararDicaContextual('foto_anexada_tecnico')
          setFotos((prev) => [...prev, novaFoto])

          // Se deu erro de storage, guarda também no buffer local para resincronizar
          if (error) {
            setFotosLocaisBuffer((prev) => [
              ...prev,
              {
                id: fotoId,
                nome: file.name,
                dataUrl,
                legenda: novaFoto.legenda,
                dataHora: nowStr,
                latitude: novaFoto.latitude,
                longitude: novaFoto.longitude,
                local: localTexto,
              },
            ])
          }
        }
      }
      toast.success(
        !navigator.onLine
          ? 'Foto salva localmente no celular (será sincronizada ao voltar à internet)!'
          : 'Foto(s) carregada(s) com sucesso!',
      )
    } catch (err) {
      console.error('Erro no upload de fotos:', err)
      toast.error('Erro ao processar imagem')
    } finally {
      setFazendoUpload(false)
      setFotoLegenda('')
    }
  }

  // VÍDEO DA GALERIA: terceiro caminho de evidência de campo, com o mesmo
  // tratamento de prova das fotos (data/hora e local do momento do registro).
  // Online: sobe o arquivo original para o bucket `fotos`. Offline: guarda o
  // dataUrl base64 no mesmo buffer de fotos locais (sincronizado pelo motor
  // offline com upload de vídeo ao voltar a rede).
  const handleEscolherVideo = async () => {
    if (enviandoVideo) return
    const arquivo = await escolherVideo()
    if (!arquivo) return

    setEnviandoVideo(true)
    const nowStr = new Date().toLocaleString('pt-BR')
    const localTexto = selectedObra
      ? `${selectedObra.nome} - Canteiro`
      : 'Canteiro da Obra AltGruas'
    const lat = -23.5505 + (Math.random() - 0.5) * 0.05
    const lng = -46.6333 + (Math.random() - 0.5) * 0.05
    const videoId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `video-${Date.now()}`

    try {
      const reader = new FileReader()
      const dataUrlPromise = new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string)
        reader.readAsDataURL(arquivo)
      })
      const dataUrl = await dataUrlPromise

      if (!navigator.onLine) {
        const legendaVideo = `Evidência em vídeo (${arquivo.name})`
        setFotosLocaisBuffer((prev) => [
          ...prev,
          {
            id: videoId,
            nome: arquivo.name,
            dataUrl,
            legenda: legendaVideo,
            dataHora: nowStr,
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
            local: localTexto,
          },
        ])
        setFotos((prev) => [
          ...prev,
          {
            id: videoId,
            url: dataUrl,
            legenda: legendaVideo,
            dataHora: nowStr,
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
            local: localTexto,
            tipoMidia: 'video',
            nomeArquivo: arquivo.name,
            tamanhoBytes: arquivo.size,
          },
        ])
        toast.success('Vídeo salvo no celular (será sincronizado ao voltar à internet)!')
      } else {
        const { foto, aviso } = await uploadVideoAtendimento(arquivo, {
          legenda: `Evidência em vídeo (${arquivo.name})`,
          local: localTexto,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
        })
        setFotos((prev) => [...prev, foto])
        if (aviso) console.info(aviso)
        toast.success('Vídeo anexado ao registro!')
      }
    } catch (err: any) {
      console.error('Erro no upload de vídeo:', err)
      toast.error(err?.message || 'Não foi possível anexar o vídeo.')
    } finally {
      setEnviandoVideo(false)
    }
  }

  // Adicionar foto rápida demonstrativa sem precisar de arquivo do disco
  const handleAddDemoPhoto = () => {
    const demoKeywords = [
      'crane inspection',
      'construction equipment',
      'heavy machinery',
      'tower crane',
    ]
    const randomKeyword = demoKeywords[Math.floor(Math.random() * demoKeywords.length)]
    const nowStr = new Date().toLocaleString('pt-BR')
    const localTexto = selectedObra
      ? `${selectedObra.nome} - Frente de Trabalho`
      : 'Canteiro Central'

    const fotoId = `foto-demo-${Date.now()}`
    const demoUrl = `https://img.usecurling.com/p/600/400?q=${encodeURIComponent(randomKeyword)}&dpr=1`
    const novaFoto: EventoFoto = {
      id: fotoId,
      url: demoUrl,
      legenda: fotoLegenda.trim() || 'Verificação visual dos componentes estruturais',
      dataHora: nowStr,
      latitude: -23.6012,
      longitude: -46.7214,
      local: localTexto,
    }
    setFotos((prev) => [...prev, novaFoto])
    setFotoLegenda('')
  }

  // Atualiza automaticamente tipo NeRo ao mudar tipo de evento
  const handleTrocaTipoEvento = (novoTipo: TipoEvento) => {
    setTipo(novoTipo)
    if (isOperador || isSinaleiro) {
      setTipoRegistroNeRo(
        novoTipo === 'inspecao' ? 'Checklist pré-operação' : 'Ocorrência/anomalia',
      )
      return
    }
    if (isSST) {
      setTipoRegistroNeRo(novoTipo === 'inspecao' ? 'Desvio/plano de ação' : 'Ocorrência/anomalia')
      return
    }
    const adaptado = mapearTipoEventoParaNeRo(novoTipo)
    setTipoRegistroNeRo(adaptado)
  }

  // Toggle de seleção de POP NeRo (captura código, título, categoria, revisão e data da revisão vigente)
  const handleTogglePop = (pop: {
    numero: number
    codigo: string
    titulo: string
    categoria: string
    revisao?: string
    dataRevisao?: string
  }) => {
    setPopsAssociados((prev) => {
      const existe = prev.some((p) => p.numero === pop.numero)
      if (existe) {
        return prev.filter((p) => p.numero !== pop.numero)
      } else {
        return [
          ...prev,
          {
            numero: pop.numero,
            codigo: pop.codigo,
            titulo: pop.titulo,
            categoria: pop.categoria,
            revisao: pop.revisao || 'Rev. 01',
            dataRevisao: pop.dataRevisao || '2026-01-15',
          },
        ]
      }
    })
  }

  // Validação e Salvamento
  const handleSalvar = async () => {
    if (!canRegistrarEventos) {
      toast.error('Permissão negada', {
        description: 'Seu usuário não possui permissão para registrar eventos no sistema.',
      })
      return
    }

    // Verificação de restrições da Política de Uso (Modo Demonstração / Somente Leitura)
    if (selectedObra?.construtoraId) {
      try {
        const { carregarConstrutoras } = await import('@/services/prontuarioService')
        const listaConstrutoras = await carregarConstrutoras()
        const constrObra = listaConstrutoras.find((c) => c.id === selectedObra.construtoraId)
        if (constrObra) {
          const { avaliarStatusConstrutora, CONTATO_PLANTAO_ALTGRUAS } =
            await import('@/services/politicaUsoService')
          const status = avaliarStatusConstrutora(constrObra)
          if (!status.permiteNovosRegistros) {
            toast.error(
              `Período de demonstração encerrado: esta conta está em consulta e exportação permanentes. Novos registros estão bloqueados. Para retomar os registros, contrate a manutenção da AltGruas, um pacote NeRo ou fale com o ${CONTATO_PLANTAO_ALTGRUAS.textoContato}.`,
              { duration: 8000 },
            )
            return
          }
        }
      } catch (err) {
        console.warn('Erro ao avaliar status da construtora no registro:', err)
      }
    }

    // Validação estrita por papel NeRo:
    if ((isOperador || isSinaleiro) && tipo !== 'inspecao' && tipo !== 'avaria') {
      toast.error('Tipo de registro não autorizado', {
        description:
          'Operadores e Sinaleiros podem registrar apenas Checklist Pré-Operação e Ocorrências/Anomalias.',
      })
      return
    }

    if (isSST && tipo !== 'avaria' && tipo !== 'inspecao') {
      toast.error('Tipo de registro não autorizado', {
        description:
          'Profissionais de SST podem registrar apenas Ocorrências e Desvios/Planos de Ação.',
      })
      return
    }

    if (!equipamentoId) {
      toast.error('Selecione um equipamento válido')
      return
    }

    // Se o evento incluir checklist e houver itens não conformes sem observação
    const itensNaoConformesSemObs = checklist.filter(
      (i) => i.status === 'nao_conforme' && (!i.observacao || !i.observacao.trim()),
    )
    if (itensNaoConformesSemObs.length > 0) {
      toast.error('Itens Não Conformes exigem observação/motivo detalhado', {
        description: `Por favor descreva a não conformidade no item: "${itensNaoConformesSemObs[0].item.slice(0, 50)}..."`,
      })
      setEtapa(2)
      return
    }

    const ehInspecao = tipo === 'inspecao'
    const tituloFinal =
      titulo.trim() ||
      (ehInspecao
        ? `Inspeção NR-18/NR-35 (${resumoChecklist.conformes}/${resumoChecklist.total - resumoChecklist.naoSeAplica} conformes)`
        : tipo === 'preventiva'
          ? `Manutenção preventiva — ${horasUso}h`
          : tipo === 'corretiva'
            ? 'Manutenção corretiva emergencial'
            : tipo === 'laudo'
              ? 'Emissão de Laudo Técnico'
              : tipo === 'avaria'
                ? 'Registro de avaria mecânica/elétrica'
                : tipo === 'troca_peca'
                  ? 'Substituição de componentes'
                  : 'Operação de montagem / ascensão')

    const descricaoFinal =
      descricao.trim() ||
      (ehInspecao
        ? `Inspeção periódica de conformidade NR-18 e NR-35 realizada. Resultado: ${resumoChecklist.conformes} conformes, ${resumoChecklist.naoConformes} não conformes.`
        : 'Serviço técnico realizado conforme diretrizes do fabricante e normas vigentes.')

    try {
      await adicionarEvento(
        {
          equipamentoId,
          tipo,
          titulo: tituloFinal,
          data,
          descricao: descricaoFinal,
          tecnico: tecnico.trim() || usuarioLogadoNome || 'Técnico AltGruas',
          horasUso: Number(horasUso) || (selectedEquipamento?.horasUso ?? 0),
          custo: Number(custo) || 0,
          problema: problema.trim() || undefined,
          causa: causa.trim() || undefined,
          solucao: solucao.trim() || undefined,
          providencias: providencias.trim() || undefined,
          pecas: pecas.length > 0 ? pecas : undefined,
          fotos: fotos.length > 0 ? fotos : undefined,
          checklist: checklist && checklist.length > 0 ? checklist : undefined,
          popsAssociados: popsAssociados.length > 0 ? popsAssociados : undefined,
          popsVersoes: popsAssociados.length > 0 ? popsAssociados : undefined,
          tipoRegistroNeRo: tipoRegistroNeRo || undefined,
          elaboradoPor: elaboradoPor.trim() || tecnico.trim() || usuarioLogadoNome || undefined,
          revisadoPor: revisadoPor.trim() || undefined,
          validadoPor: validadoPor.trim() || undefined,
          aprovadoPor: aprovadoPor.trim() || undefined,
          operacaoInterrompida: tipo === 'avaria' ? operacaoInterrompida : false,
          interrompidoPor:
            tipo === 'avaria' && operacaoInterrompida
              ? interrompidoPor.trim() || usuarioLogadoNome
              : undefined,
          interrompidoPorPapel:
            tipo === 'avaria' && operacaoInterrompida
              ? interrompidoPorPapel.trim() || 'Profissional Autorizado'
              : undefined,
          interrompidoEm:
            tipo === 'avaria' && operacaoInterrompida ? new Date().toISOString() : undefined,
        },
        fotosLocaisBuffer,
      )

      if (!navigator.onLine) {
        toast.info('Registro salvo no modo OFFLINE!', {
          description: `O registro de "${tituloFinal}" foi armazenado no seu celular e sincronizará automaticamente assim que houver sinal.`,
        })
      } else {
        toast.success('Serviço registrado com sucesso!', {
          description: `${tituloFinal} cadastrado na ficha do equipamento.`,
        })
      }

      // DICA CONTEXTUAL: Primeiro registro de desvio concluído (TST e engenheiro)
      if (
        (isSST || isEngenheiro) &&
        (tipo === 'avaria' ||
          tipoRegistroNeRo?.includes('Desvio') ||
          tipoRegistroNeRo?.includes('Ocorrência'))
      ) {
        dispararDicaContextual('desvio_tst_engenheiro')
      }

      // Limpa rascunho após salvar com sucesso
      try {
        localStorage.removeItem(DRAFT_KEY)
        setHasDraft(false)
      } catch {
        // ignore
      }

      // Reset
      onOpenChange(false)
      setEtapa(1)
      setTitulo('')
      setDescricao('')
      setProblema('')
      setCausa('')
      setSolucao('')
      setProvidencias('')
      setPecas([])
      setFotos([])
      setPopsAssociados([])
      setFotosLocaisBuffer([])
      setOperacaoInterrompida(false)
    } catch (err: any) {
      console.error('Erro ao salvar evento:', err)
      toast.error('Erro ao salvar registro de serviço')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        {!canRegistrarEventos ? (
          <div className="py-8 px-4 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <DialogTitle className="text-lg font-bold text-slate-900">
                Acesso Restrito ao Registro de Serviços
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                O registro de serviços é restrito a perfis autorizados de campo (Técnicos de
                Manutenção, Operadores, Sinaleiros, SST, Representantes Legais e Administradores).
                <br />
                Seu perfil atual (
                {profile?.papel === 'tecnico_diagnostico'
                  ? 'Técnico de Diagnóstico e Avaliação de Risco'
                  : profile?.papel === 'construtora'
                    ? 'Usuário de Construtora (Somente Leitura)'
                    : 'somente leitura'}
                ) possui foco em consulta e auditoria.
              </DialogDescription>
            </div>
            <div className="pt-2">
              <Button
                type="button"
                onClick={() => onOpenChange(false)}
                className="bg-[#002B49] hover:bg-[#072433] text-white text-xs font-bold"
              >
                Compreendido / Fechar
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center gap-2 text-[#002B49]">
                <Wrench className="w-5 h-5 text-[#EA6A1E]" />
                <DialogTitle className="text-xl font-bold text-[#002B49]">
                  Registrar Serviço / Evento Técnico
                </DialogTitle>
              </div>
              <DialogDescription>
                Workflow central de campo: registre manutenções, inspeções, avarias e trocas de
                peças com comprovação.
              </DialogDescription>
            </DialogHeader>

            {/* Indicador de etapas — Fluxo 3 toques com alvos mínimos de 48px e alto contraste */}
            <div className="flex items-center justify-between border-b pb-3 mb-2">
              <button
                type="button"
                onClick={() => setEtapa(1)}
                className={`min-h-[44px] flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl transition-all ${
                  etapa === 1
                    ? 'bg-[#002B49] text-white shadow-sm ring-2 ring-[#002B49]/20'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">
                  1
                </span>
                <span>Equipamento</span>
              </button>
              {!isOperadorOuSinaleiro && (
                <>
                  <div className="w-4 sm:w-8 h-0.5 bg-slate-200" />
                  <button
                    type="button"
                    onClick={() => equipamentoId && setEtapa(2)}
                    disabled={!equipamentoId}
                    className={`min-h-[44px] flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl transition-all ${
                      etapa === 2
                        ? 'bg-[#002B49] text-white shadow-sm ring-2 ring-[#002B49]/20'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">
                      2
                    </span>
                    <span>Tipo de Registro</span>
                  </button>
                </>
              )}
              <div className="w-4 sm:w-8 h-0.5 bg-slate-200" />
              <button
                type="button"
                onClick={() => {
                  if (equipamentoId) {
                    if (isOperadorOuSinaleiro) {
                      setTipo('inspecao')
                      setTipoRegistroNeRo('Checklist pré-operação')
                      setPopsAssociados([])
                    }
                    setEtapa(3)
                  }
                }}
                disabled={!equipamentoId}
                className={`min-h-[44px] flex items-center gap-2 text-xs font-bold px-3.5 py-2 rounded-xl transition-all ${
                  etapa === 3
                    ? 'bg-[#002B49] text-white shadow-sm ring-2 ring-[#002B49]/20'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">
                  {isOperadorOuSinaleiro ? '2' : '3'}
                </span>
                <span>{isOperadorOuSinaleiro ? 'Checklist Diário' : 'Formulário de Campo'}</span>
              </button>
            </div>

            {/* Aviso de rascunho recuperável */}
            {hasDraft && etapa === 1 && (
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between text-xs text-amber-950 mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#EA6A1E] shrink-0" />
                  <span>Você tem um rascunho de serviço não finalizado salvo no celular.</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDescartarRascunho}
                    className="text-slate-500 hover:text-slate-800 underline text-[11px]"
                  >
                    Descartar
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleRestaurarRascunho}
                    className="bg-[#002B49] hover:bg-[#072433] text-white text-xs h-7 px-2.5"
                  >
                    Restaurar
                  </Button>
                </div>
              </div>
            )}

            {/* ETAPA 1: EQUIPAMENTO (Toque 1 — Seleção Rápida com Cartões Touch 48px) */}
            {etapa === 1 && (
              <div className="space-y-4 py-2">
                {!isOnline && (
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center gap-2 text-xs text-amber-900">
                    <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong>Trabalhando Offline:</strong> você pode registrar serviços, preencher
                      o checklist NR-18/35 e anexar fotos tiradas na obra. Nada será perdido.
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-bold text-slate-800">
                      Toque 1: Escolha o equipamento na obra *
                    </Label>
                    <span className="text-xs text-slate-500">{equipamentos.length} unidade(s)</span>
                  </div>

                  {equipamentos.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center space-y-2">
                      <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
                      <h4 className="text-sm font-bold text-slate-800">
                        Nenhum equipamento cadastrado
                      </h4>
                      <p className="text-xs text-slate-500">
                        Para registrar manutenções ou inspeções, primeiro cadastre um equipamento na
                        frota.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                      {equipamentos.map((eq) => {
                        const isSelected = eq.id === equipamentoId
                        const obraEq = getObraById(eq.obraId)
                        return (
                          <button
                            key={eq.id}
                            type="button"
                            onClick={() => {
                              handleSelecionarEquipamento(eq.id)
                              // Para Operador e Sinaleiro: tipo é fixado em checklist diário, avança direto para a etapa 3
                              if (isOperadorOuSinaleiro) {
                                setTipo('inspecao')
                                setTipoRegistroNeRo('Checklist pré-operação')
                                setPopsAssociados([])
                                setEtapa(3)
                              } else {
                                setEtapa(2)
                              }
                            }}
                            className={`min-h-[56px] p-3 rounded-2xl text-left border transition-all flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'bg-[#002B49]/5 border-[#002B49] ring-2 ring-[#002B49] shadow-sm'
                                : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                                  {eq.numeroSerie}
                                </span>
                                <span className="text-xs font-bold text-slate-900 truncate">
                                  {eq.fabricante} {eq.modelo}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                {obraEq?.nome || 'Pátio Central'} · {eq.horasUso}h de uso
                              </p>
                            </div>
                            <span className="shrink-0 text-xs font-bold text-[#EA6A1E]">
                              {isSelected ? '✓' : 'Selecionar &rarr;'}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                {selectedEquipamento && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        {selectedEquipamento.fabricante} {selectedEquipamento.modelo} (Série:{' '}
                        {selectedEquipamento.numeroSerie})
                      </span>
                      <span className="text-[#002B49] font-semibold">
                        {selectedObra?.nome || 'Canteiro'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>
                        Horímetro atual: <strong>{selectedEquipamento.horasUso}h</strong>
                      </span>
                      <span>
                        Capacidade: <strong>{selectedEquipamento.capacidadeCarga}</strong>
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ETAPA 2: TIPO DE REGISTRO (Toque 2 — Chips Rápidos com Alvo de Toque ≥48px) */}
            {etapa === 2 && (
              <div className="space-y-4 py-2">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-bold text-slate-800">
                      Toque 2: Qual tipo de registro você vai realizar? *
                    </Label>
                    <span className="text-xs text-slate-500">
                      {tiposPermitidos.length} opções disponíveis para seu papel
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {tiposPermitidos.map((tp) => {
                      const isSelected = tp.value === tipo
                      return (
                        <button
                          key={tp.value}
                          type="button"
                          onClick={() => {
                            handleTrocaTipoEvento(tp.value)
                            // Avança fluidamente para o Toque 3 (Formulário de Campo)
                            setEtapa(3)
                          }}
                          className={`min-h-[52px] p-3 rounded-2xl text-left border transition-all flex items-center justify-between gap-2.5 ${
                            isSelected
                              ? 'bg-[#002B49] text-white border-[#002B49] shadow-md ring-2 ring-[#002B49]/30'
                              : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-bold text-xs block leading-tight">
                              {tp.label}
                            </span>
                            {tp.desc && (
                              <span
                                className={`text-[11px] block mt-0.5 line-clamp-1 ${
                                  isSelected ? 'text-white/80' : 'text-slate-500'
                                }`}
                              >
                                {tp.desc}
                              </span>
                            )}
                          </div>
                          <span
                            className={`shrink-0 font-bold text-xs ${
                              isSelected ? 'text-[#EA6A1E]' : 'text-[#002B49]'
                            }`}
                          >
                            {isSelected ? '✓' : 'Avançar &rarr;'}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {isSST && (
                    <div className="mt-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-[#EA6A1E] shrink-0" />
                      <span>
                        Regra de perfis NeRo ativa: Técnico de Segurança registra Ocorrência e
                        Auditoria/Desvio de Campo.
                      </span>
                    </div>
                  )}
                </div>

                {/* Data e Classificação NeRo vinculada */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-100">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Data do Serviço</Label>
                    <Input
                      type="date"
                      value={data}
                      onChange={(e) => setData(e.target.value)}
                      className="mt-1 h-10 text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">
                      Classificação NeRo (10 Tipos)
                    </Label>
                    <Select value={tipoRegistroNeRo} onValueChange={setTipoRegistroNeRo}>
                      <SelectTrigger className="mt-1 h-10 text-xs bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIPOS_REGISTRO_NERO.map((item) => (
                          <SelectItem key={item.tipo} value={item.tipo} className="text-xs">
                            {item.tipo}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* ASSOCIAÇÃO DE POPS NERO COM SUGESTÃO AUTOMÁTICA (Oculto para Operador e Sinaleiro) */}
                {!isOperadorOuSinaleiro && (
                  <div className="bg-[#002B49]/5 border border-[#002B49]/20 rounded-xl p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-[#EA6A1E]" />
                          <h5 className="text-xs font-bold text-[#002B49]">
                            Matriz POP NeRo — Procedimentos com Potencial de Acidente
                          </h5>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Vincule os POPs aplicáveis a esta operação para rastreabilidade NR-18/35.
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setModalPopsAberto(!modalPopsAberto)}
                        className="h-8 text-xs font-semibold border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10 self-start sm:self-auto"
                      >
                        <Search className="w-3.5 h-3.5 mr-1" />
                        {modalPopsAberto ? 'Recolher Matriz' : 'Explorar Catálogo de 56 POPs'}
                      </Button>
                    </div>

                    {/* POPs selecionados atualmente */}
                    {popsAssociados.length > 0 ? (
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block">
                          POPs Vinculados ({popsAssociados.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {popsAssociados.map((pop) => (
                            <span
                              key={pop.numero}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-[#002B49]/30 text-[#002B49] shadow-sm flex-wrap"
                            >
                              <span className="font-mono text-[11px] font-bold bg-[#002B49] text-white px-1.5 py-0.2 rounded">
                                {pop.codigo}
                              </span>
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-900 border border-amber-200">
                                {pop.revisao || 'Rev. 01'}
                              </span>
                              <span className="max-w-[200px] truncate" title={pop.titulo}>
                                {pop.titulo}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleTogglePop(pop)}
                                className="hover:text-rose-600 ml-1 text-slate-400 font-bold"
                                title="Remover POP"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500 italic bg-white/70 p-2 rounded-lg border border-slate-200/60">
                        Nenhum POP vinculado até o momento. Selecione abaixo entre as sugestões ou
                        explore o catálogo.
                      </div>
                    )}

                    {/* Sugestões inteligentes para o tipo de registro selecionado */}
                    {(() => {
                      const sugestoes = sugerirPopsPorTipoRegistro(
                        tipoRegistroNeRo,
                        popsNeRo,
                      ).slice(0, 6)
                      if (sugestoes.length === 0) return null
                      return (
                        <div className="pt-2 border-t border-[#002B49]/15 space-y-1.5">
                          <span className="text-[10px] font-bold text-slate-600 uppercase flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-[#EA6A1E]" /> Sugestões NeRo para{' '}
                            <span className="text-[#002B49] lowercase">"{tipoRegistroNeRo}"</span>:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {sugestoes.map((pop) => {
                              const selecionado = popsAssociados.some(
                                (p) => p.numero === pop.numero,
                              )
                              return (
                                <button
                                  key={pop.numero}
                                  type="button"
                                  onClick={() => handleTogglePop(pop)}
                                  className={`p-2 rounded-lg text-left text-xs border transition-all flex items-center justify-between gap-2 ${
                                    selecionado
                                      ? 'bg-white border-[#002B49] ring-1 ring-[#002B49] text-[#002B49] shadow-sm'
                                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1">
                                      <span className="font-mono text-[10px] font-bold px-1 rounded bg-slate-100 text-slate-800">
                                        {pop.codigo}
                                      </span>
                                      <span className="font-mono text-[9px] font-bold px-1 rounded bg-amber-50 text-amber-900 border border-amber-200">
                                        {pop.revisao || 'Rev. 01'}
                                      </span>
                                      <span className="text-[10px] text-slate-400">
                                        {pop.categoria}
                                      </span>
                                    </div>
                                    <p className="truncate text-[11px] font-medium mt-0.5">
                                      {pop.titulo}
                                    </p>
                                  </div>
                                  <span className="shrink-0 text-xs font-bold">
                                    {selecionado ? '✓' : '+'}
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })()}

                    {/* Seletor expandido completo da matriz */}
                    {modalPopsAberto && (
                      <div className="bg-white rounded-xl border border-slate-300 p-3 space-y-2 mt-2 shadow-sm">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <Input
                            value={buscaPop}
                            onChange={(e) => setBuscaPop(e.target.value)}
                            placeholder="Buscar por código ou descrição do POP..."
                            className="text-xs pl-8 h-8 bg-slate-50"
                          />
                        </div>

                        <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
                          {popsNeRo
                            .filter((p) => {
                              if (!buscaPop.trim()) return true
                              const q = buscaPop.toLowerCase()
                              return (
                                p.codigo.toLowerCase().includes(q) ||
                                p.titulo.toLowerCase().includes(q) ||
                                p.categoria.toLowerCase().includes(q) ||
                                p.quandoRegistrar.toLowerCase().includes(q)
                              )
                            })
                            .map((pop) => {
                              const ativo = popsAssociados.some((p) => p.numero === pop.numero)
                              return (
                                <div
                                  key={pop.numero}
                                  onClick={() => handleTogglePop(pop)}
                                  className={`p-2 rounded-lg border text-xs cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                                    ativo
                                      ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                                      : 'hover:bg-slate-50 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <span className="font-mono text-[10px] font-black mr-1.5 px-1 rounded bg-slate-100 text-slate-800">
                                      {pop.codigo}
                                    </span>
                                    <span className="font-mono text-[9px] font-bold mr-1 px-1 rounded bg-amber-50 text-amber-900 border border-amber-200">
                                      {pop.revisao || 'Rev. 01'}
                                    </span>
                                    <span className="text-slate-400 text-[10px] mr-1">
                                      [{pop.categoria}]
                                    </span>
                                    <span>{pop.titulo}</span>
                                    <span className="text-[10px] text-slate-400 block mt-0.5">
                                      Quando: {pop.quandoRegistrar}
                                    </span>
                                  </div>
                                  <span className="text-xs shrink-0 font-bold">
                                    {ativo ? '✓ Vinculado' : '+ Vincular'}
                                  </span>
                                </div>
                              )
                            })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* GOVERNANÇA DOCUMENTAL NERO (RESPONSABILIDADES E ASSINATURAS) */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#002B49]" />
                      Governança Documental NeRo (Responsabilidades de Emissão)
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Exigido para relatórios técnicos e prontuário
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <Label className="text-[11px] font-semibold text-slate-700">
                        Elaborado por *
                      </Label>
                      <Input
                        value={elaboradoPor}
                        onChange={(e) => setElaboradoPor(e.target.value)}
                        placeholder="Nome do elaborador técnico"
                        className="h-8 text-xs bg-white mt-0.5"
                      />
                    </div>

                    <div>
                      <Label className="text-[11px] font-semibold text-slate-700">
                        Revisado por
                      </Label>
                      <Input
                        value={revisadoPor}
                        onChange={(e) => setRevisadoPor(e.target.value)}
                        placeholder="Nome do revisor / encarregado"
                        className="h-8 text-xs bg-white mt-0.5"
                      />
                    </div>

                    <div>
                      <Label className="text-[11px] font-semibold text-slate-700">
                        Validado por
                      </Label>
                      <Input
                        value={validadoPor}
                        onChange={(e) => setValidadoPor(e.target.value)}
                        placeholder="Coordenador ou responsável de obra"
                        className="h-8 text-xs bg-white mt-0.5"
                      />
                    </div>

                    <div>
                      <Label className="text-[11px] font-semibold text-slate-700">
                        Aprovado por (Engenharia / Gestão)
                      </Label>
                      <Input
                        value={aprovadoPor}
                        onChange={(e) => setAprovadoPor(e.target.value)}
                        placeholder="Engenheiro mecânico / responsável técnico"
                        className="h-8 text-xs bg-white mt-0.5"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">
                      Horímetro no Evento (h) *
                    </Label>
                    <Input
                      type="number"
                      value={horasUso}
                      onChange={(e) => setHorasUso(Number(e.target.value))}
                      className="mt-1"
                      placeholder="Ex: 1520"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">
                      Técnico Responsável
                    </Label>
                    <Input
                      value={tecnico}
                      onChange={(e) => setTecnico(e.target.value)}
                      className="mt-1"
                      placeholder="Nome do técnico"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Custo Total (R$)</Label>
                    <Input
                      type="number"
                      value={custo}
                      onChange={(e) => setCusto(Number(e.target.value))}
                      className="mt-1"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Título do Evento</Label>
                  <Input
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    placeholder="Ex: Revisão preventiva de 250h / Troca de óleo dos redutores"
                    className="mt-1"
                  />
                </div>

                {/* SEÇÃO CHECKLIST NR-18 / NR-35 (DISPONÍVEL SEMPRE QUE TIPO = 'inspecao' OU SE EXPANDIDO) */}
                {tipo === 'inspecao' && (
                  <div className="p-4 bg-emerald-50/70 border border-emerald-300 rounded-xl space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-emerald-200 pb-3">
                      <div className="flex items-center gap-2">
                        <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0" />
                        <div>
                          <h4 className="text-sm font-bold text-emerald-950">
                            Checklist Digital de Inspeção NR-18 e NR-35
                          </h4>
                          <p className="text-[11px] text-emerald-800">
                            Itens normativos aplicáveis a{' '}
                            {selectedEquipamento?.tipo.replace(/_/g, ' ')}. Marque cada item.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-semibold self-start sm:self-auto">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-700 text-white text-[11px]">
                          {resumoChecklist.conformes} Conformes
                        </span>
                        {resumoChecklist.naoConformes > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px]">
                            {resumoChecklist.naoConformes} Não Conformes
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[11px]">
                          {resumoChecklist.naoSeAplica} N/A
                        </span>
                      </div>
                    </div>

                    {/* Filtro por Categoria */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                      <span className="text-[11px] font-semibold text-emerald-900 shrink-0">
                        Filtrar categoria:
                      </span>
                      <button
                        type="button"
                        onClick={() => setFiltroCategoriaChecklist('todas')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                          filtroCategoriaChecklist === 'todas'
                            ? 'bg-emerald-800 text-white'
                            : 'bg-white text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        Todas ({checklist.length})
                      </button>
                      {categoriasChecklist.map((cat) => {
                        const totalCat = checklist.filter((i) => i.categoria === cat).length
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setFiltroCategoriaChecklist(cat)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                              filtroCategoriaChecklist === cat
                                ? 'bg-emerald-800 text-white'
                                : 'bg-white text-emerald-900 border border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            {cat} ({totalCat})
                          </button>
                        )
                      })}
                    </div>

                    {/* Lista de Itens do Checklist */}
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                      {checklist
                        .filter((item) =>
                          filtroCategoriaChecklist === 'todas'
                            ? true
                            : item.categoria === filtroCategoriaChecklist,
                        )
                        .map((item) => {
                          const ehNaoConforme = item.status === 'nao_conforme'

                          return (
                            <div
                              key={item.id}
                              className={`p-3 rounded-xl border bg-white transition-all space-y-2 text-xs ${
                                ehNaoConforme
                                  ? 'border-rose-300 ring-1 ring-rose-200 bg-rose-50/40'
                                  : item.status === 'conforme'
                                    ? 'border-emerald-200'
                                    : 'border-slate-200 bg-slate-50/50'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-mono font-bold text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                      {item.norma}
                                    </span>
                                    <span className="text-[10px] font-semibold text-slate-500 uppercase">
                                      {item.categoria}
                                    </span>
                                  </div>
                                  <p className="font-semibold text-slate-900 text-xs leading-snug pt-0.5">
                                    {item.item}
                                  </p>
                                </div>

                                {/* Botões Conforme / Não Conforme / N/A */}
                                <div className="flex items-center gap-1 shrink-0 self-start sm:self-auto">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAtualizarItemChecklist(item.id, 'conforme')
                                    }
                                    className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-colors ${
                                      item.status === 'conforme'
                                        ? 'bg-emerald-600 text-white shadow-sm'
                                        : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3 h-3" /> Conforme
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAtualizarItemChecklist(item.id, 'nao_conforme')
                                    }
                                    className={`px-2 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 transition-colors ${
                                      item.status === 'nao_conforme'
                                        ? 'bg-rose-600 text-white shadow-sm'
                                        : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700'
                                    }`}
                                  >
                                    <XCircle className="w-3 h-3" /> Não Conforme
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAtualizarItemChecklist(item.id, 'nao_se_aplica')
                                    }
                                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                                      item.status === 'nao_se_aplica'
                                        ? 'bg-slate-700 text-white shadow-sm'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                  >
                                    N/A
                                  </button>
                                </div>
                              </div>

                              {/* Campo de observação (obrigatório se não conforme) */}
                              <div>
                                <Input
                                  value={item.observacao || ''}
                                  onChange={(e) =>
                                    handleAtualizarObsChecklist(item.id, e.target.value)
                                  }
                                  placeholder={
                                    ehNaoConforme
                                      ? 'OBRIGATÓRIO: Descreva a não-conformidade detectada e providência exigida...'
                                      : 'Observação técnica opcional (ex: desgaste leve observado, ajuste executado)...'
                                  }
                                  className={`h-7 text-xs bg-white ${
                                    ehNaoConforme && !item.observacao?.trim()
                                      ? 'border-rose-400 focus:ring-rose-500 bg-rose-50'
                                      : 'border-slate-200'
                                  }`}
                                />
                                {ehNaoConforme && !item.observacao?.trim() && (
                                  <span className="text-[10px] text-rose-600 font-bold block mt-0.5">
                                    * Não conformidades geram pendência na ficha e exigem observação
                                    explicativa.
                                  </span>
                                )}
                              </div>
                            </div>
                          )
                        })}
                    </div>
                  </div>
                )}

                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Descrição dos Trabalhos / Observações Gerais
                  </Label>
                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Descreva as verificações realizadas, testes operacionais e condições gerais do equipamento..."
                    rows={3}
                    className="mt-1"
                  />
                </div>

                {/* Campos dinâmicos por tipo */}
                {tipo === 'corretiva' && (
                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2.5">
                    <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" /> Detalhamento da Corretiva
                    </div>
                    <div>
                      <Label className="text-xs text-amber-900 font-semibold">
                        Problema Detectado
                      </Label>
                      <Input
                        value={problema}
                        onChange={(e) => setProblema(e.target.value)}
                        placeholder="Sintomas, vibração, vazamento ou alarme de falha..."
                        className="mt-1 bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs text-amber-900 font-semibold">Causa Raiz</Label>
                        <Input
                          value={causa}
                          onChange={(e) => setCausa(e.target.value)}
                          placeholder="Origem do defeito"
                          className="mt-1 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-amber-900 font-semibold">
                          Solução Aplicada
                        </Label>
                        <Input
                          value={solucao}
                          onChange={(e) => setSolucao(e.target.value)}
                          placeholder="Procedimento corretivo realizado"
                          className="mt-1 bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {tipo === 'avaria' && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-3">
                    <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600" /> Registro de Avaria /
                      Ocorrência / Incidente
                    </div>
                    <div>
                      <Label className="text-xs text-rose-900 font-semibold">
                        Descrição do Ocorrido / Anomalia *
                      </Label>
                      <Input
                        value={problema}
                        onChange={(e) => setProblema(e.target.value)}
                        placeholder="O que aconteceu no canteiro? (ruído anormal, trava rompida, quase-acidente)"
                        className="mt-1 bg-white"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-rose-900 font-semibold">
                        Providências Imediatas Adotadas
                      </Label>
                      <Textarea
                        value={providencias}
                        onChange={(e) => setProvidencias(e.target.value)}
                        placeholder="Isolamento de área, trava de segurança, comunicação ao SST/Engenharia..."
                        rows={2}
                        className="mt-1 bg-white"
                      />
                    </div>

                    {/* Exigência NeRo: Operação Interrompida? */}
                    <div className="p-3 bg-white border border-rose-300 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-rose-600" />
                            Operação do equipamento interrompida? *
                          </Label>
                          <span className="text-[10px] text-slate-500 block">
                            Paralisação preventiva ou emergencial conforme NR-18 / NR-35 / NeRo.
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={operacaoInterrompida ? 'destructive' : 'outline'}
                            onClick={() => setOperacaoInterrompida(true)}
                            className="h-7 text-xs font-bold"
                          >
                            Sim (Interrompida)
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={!operacaoInterrompida ? 'secondary' : 'outline'}
                            onClick={() => setOperacaoInterrompida(false)}
                            className="h-7 text-xs font-medium"
                          >
                            Não
                          </Button>
                        </div>
                      </div>

                      {operacaoInterrompida && (
                        <div className="pt-2 border-t border-rose-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <div>
                            <Label className="text-[11px] font-semibold text-rose-950">
                              Interrompida por (Responsável) *
                            </Label>
                            <Input
                              value={interrompidoPor}
                              onChange={(e) => setInterrompidoPor(e.target.value)}
                              placeholder="Nome de quem determinou a paralisação"
                              className="h-8 text-xs bg-rose-50/50 border-rose-300 mt-1"
                              list="responsaveis-interrupcao-list"
                            />
                            <datalist id="responsaveis-interrupcao-list">
                              {usuariosCanteiro.map((u) => (
                                <option key={u.id} value={u.nome}>
                                  {u.nome} ({u.papel})
                                </option>
                              ))}
                            </datalist>
                            <span className="text-[9px] text-slate-500 block mt-0.5">
                              Sugestão de profissionais ativos no canteiro ou digitação livre se
                              offline.
                            </span>
                          </div>

                          <div>
                            <Label className="text-[11px] font-semibold text-rose-950">
                              Papel de quem interrompeu *
                            </Label>
                            <Input
                              value={interrompidoPorPapel}
                              onChange={(e) => setInterrompidoPorPapel(e.target.value)}
                              placeholder="Ex: Operador de Equipamento, SST, Sinaleiro"
                              className="h-8 text-xs bg-rose-50/50 border-rose-300 mt-1"
                            />
                            <span className="text-[9px] text-slate-500 block mt-0.5">
                              Preenchido automaticamente com seu papel e editável.
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Peças substituídas */}
                {(tipo === 'troca_peca' || tipo === 'preventiva' || tipo === 'corretiva') && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                    <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                      <span>Peças / Componentes Substituídos</span>
                      <span className="text-xs font-normal text-slate-500">
                        Total: R${' '}
                        {pecas
                          .reduce((acc, p) => acc + p.quantidade * p.valorUnitario, 0)
                          .toLocaleString('pt-BR')}
                      </span>
                    </div>

                    <div className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-12 sm:col-span-6">
                        <Label className="text-[11px] text-slate-600">Peça / Insumo</Label>
                        <Input
                          value={pecaNome}
                          onChange={(e) => setPecaNome(e.target.value)}
                          placeholder="Ex: Cabo de aço 10mm"
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <Label className="text-[11px] text-slate-600">Qtd</Label>
                        <Input
                          type="number"
                          min="1"
                          value={pecaQtd}
                          onChange={(e) => setPecaQtd(Number(e.target.value))}
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-3">
                        <Label className="text-[11px] text-slate-600">Valor Un. (R$)</Label>
                        <Input
                          type="number"
                          min="0"
                          value={pecaValor}
                          onChange={(e) => setPecaValor(Number(e.target.value))}
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-1">
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleAddPeca}
                          className="h-8 w-full bg-[#002B49] text-white p-0 hover:bg-[#072433]"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {pecas.length > 0 && (
                      <div className="space-y-1.5 max-h-36 overflow-y-auto">
                        {pecas.map((p, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                          >
                            <div>
                              <span className="font-semibold text-slate-800">{p.nome}</span>
                              <span className="text-slate-500 text-[11px] ml-2">
                                ({p.quantidade}x R$ {p.valorUnitario.toLocaleString('pt-BR')})
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-700">
                                R$ {(p.quantidade * p.valorUnitario).toLocaleString('pt-BR')}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemovePeca(idx)}
                                className="text-red-500 hover:text-red-700 p-0.5"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ETAPA 3: FORMULÁRIO MOBILE ENXUTO & DIRETO DE CAMPO (Primeira Dobra: Equipamento, Serviço, Fotos e Observações) */}
            {etapa === 3 && (
              <div className="space-y-3.5 py-1">
                {/* 1. PRIMEIRA DOBRA: RESUMO COMPACTO DE EQUIPAMENTO E SERVIÇO */}
                <div className="p-3 bg-gradient-to-r from-[#002B49]/10 via-[#002B49]/5 to-slate-50 border border-[#002B49]/20 rounded-2xl flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-black px-1.5 py-0.5 rounded bg-white text-slate-900 border border-slate-200">
                        {selectedEquipamento?.numeroSerie}
                      </span>
                      <strong className="text-slate-900 text-xs sm:text-sm truncate">
                        {selectedEquipamento?.fabricante} {selectedEquipamento?.modelo}
                      </strong>
                    </div>
                    <p className="text-slate-600 text-[11px] mt-0.5 truncate">
                      {selectedObra?.nome || 'Canteiro da Obra'} · {horasUso}h · RT:{' '}
                      {elaboradoPor || tecnico}
                    </p>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <Badge className="bg-[#002B49] text-white text-[11px] font-bold px-2 py-0.5">
                      {tiposPermitidos
                        .find((t) => t.value === tipo)
                        ?.label.split('(')[0]
                        .split('/')[0] || tipo}
                    </Badge>
                    <span className="text-[10px] text-slate-500 font-mono">{data}</span>
                  </div>
                </div>

                {/* 2. PRIMEIRA DOBRA: FOTOS E COMPROVAÇÃO DE CAMPO (EM DESTAQUE PARA O TÉCNICO) */}
                <div className="p-3 bg-white border border-slate-200/90 rounded-2xl space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-[#EA6A1E]" />
                      <span>Evidência / Foto de Campo</span>
                      <span className="text-[10px] text-slate-500 font-normal">
                        ({fotos.length} anexada{fotos.length === 1 ? '' : 's'})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddDemoPhoto}
                      className="text-[11px] font-bold text-[#002B49] hover:underline"
                    >
                      + Simular Foto
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="upload-fotos-modal-etapa3"
                      className="min-h-[46px] flex-1 cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 bg-[#002B49]/5 border border-dashed border-[#002B49] text-[#002B49] rounded-xl text-xs font-bold hover:bg-[#002B49]/10 transition-colors active:scale-98"
                    >
                      {fazendoUpload ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Camera className="w-4 h-4 text-[#EA6A1E]" />
                      )}
                      <span>Tirar Foto na Obra</span>
                    </Label>
                    <Label
                      htmlFor="upload-fotos-modal-etapa3-galeria"
                      className="min-h-[46px] flex-1 cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 bg-white border border-dashed border-slate-400 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors active:scale-98"
                    >
                      {fazendoUpload ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Images className="w-4 h-4 text-[#002B49]" />
                      )}
                      <span>Escolher da Galeria</span>
                    </Label>
                    <button
                      type="button"
                      onClick={handleEscolherVideo}
                      disabled={enviandoVideo}
                      className="min-h-[46px] flex-1 cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 bg-white border border-dashed border-slate-400 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors active:scale-98 disabled:opacity-60"
                    >
                      {enviandoVideo ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <VideoIcon className="w-4 h-4 text-[#002B49]" />
                      )}
                      <span>{enviandoVideo ? 'Enviando vídeo...' : 'Escolher Vídeo'}</span>
                    </button>
                    {/* Câmera: capture="environment" preserva o fluxo antigo (câmera traseira direto) */}
                    <input
                      id="upload-fotos-modal-etapa3"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleSimularFoto}
                      className="hidden"
                    />
                    {/* Galeria: input SEM capture — no celular abre o seletor nativo
                        que permite escolher da galeria/biblioteca de fotos. */}
                    <input
                      id="upload-fotos-modal-etapa3-galeria"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleSimularFoto}
                      className="hidden"
                    />
                  </div>

                  {fotos.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                      {fotos.map((f, idx) => (
                        <div
                          key={f.id || idx}
                          className="relative rounded-xl overflow-hidden border border-slate-200 bg-white shadow-2xs"
                        >
                          {f.tipoMidia === 'video' ? (
                            <video
                              src={f.url}
                              controls
                              preload="metadata"
                              className="w-full h-16 sm:h-20 object-cover bg-black"
                            />
                          ) : (
                            <img
                              src={f.url}
                              alt="Evidência"
                              className="w-full h-16 sm:h-20 object-cover"
                            />
                          )}
                          <div className="p-1 text-[10px] space-y-0.2">
                            <p className="font-semibold text-slate-800 truncate">
                              {f.legenda || 'Evidência de campo'}
                            </p>
                            <p className="text-slate-400 text-[9px] truncate">
                              {f.tipoMidia === 'video'
                                ? `${f.dataHora} · vídeo${f.tamanhoBytes ? ` · ${formatarBytes(f.tamanhoBytes)}` : ''}`
                                : f.dataHora}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setFotos((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 bg-black/60 text-white rounded p-1 hover:bg-rose-600 transition-colors"
                            title="Remover foto"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. PRIMEIRA DOBRA: OBSERVAÇÕES TÉCNICAS E CHIPS RÁPIDOS */}
                <div className="p-3 bg-white border border-slate-200/90 rounded-2xl space-y-2 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#EA6A1E]" />
                      Observação de Campo & Atalhos Rápidos
                    </span>
                    <span className="text-[10px] text-slate-500">1 toque preenche</span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {[
                      'Inspeção visual e teste de freios normais',
                      'Fins de curso e cabos em conformidade',
                      'Nível de óleo e lubrificação verificados',
                      'Operação liberada para o turno de trabalho',
                      'Ajuste das sapatas e roletes realizado',
                    ].map((frase) => (
                      <button
                        key={frase}
                        type="button"
                        onClick={() => {
                          setDescricao((prev) => (prev ? `${prev}. ${frase}` : frase))
                        }}
                        className="min-h-[36px] px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700 transition-colors text-left"
                      >
                        + {frase}
                      </button>
                    ))}
                  </div>

                  <Textarea
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Descreva as verificações técnicas realizadas no equipamento..."
                    rows={2}
                    className="text-xs bg-white mt-1 min-h-[56px]"
                  />
                </div>

                {/* 4. CHECKLIST DIGITAL NR-18/35 (QUANDO FOR INSPEÇÃO) */}
                {tipo === 'inspecao' && (
                  <div className="p-3.5 bg-emerald-50/70 border border-emerald-300 rounded-2xl space-y-2.5">
                    <div className="flex items-center justify-between border-b border-emerald-200 pb-2">
                      <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                        <CheckSquare className="w-4 h-4 text-emerald-700" />
                        Checklist NR-18 / NR-35
                      </h4>
                      <div className="flex items-center gap-1 text-[11px] font-bold">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-700 text-white">
                          {resumoChecklist.conformes} C
                        </span>
                        {resumoChecklist.naoConformes > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white">
                            {resumoChecklist.naoConformes} NC
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                          {resumoChecklist.naoSeAplica} N/A
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {checklist.map((item) => {
                        const ehNC = item.status === 'nao_conforme'
                        return (
                          <div
                            key={item.id}
                            className={`p-2.5 rounded-xl border bg-white transition-all space-y-1.5 text-xs ${
                              ehNC
                                ? 'border-rose-300 ring-1 ring-rose-200 bg-rose-50/40'
                                : 'border-slate-200'
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                              <span className="font-semibold text-slate-900 leading-snug text-xs">
                                {item.item}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleAtualizarItemChecklist(item.id, 'conforme')}
                                  className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                    item.status === 'conforme'
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
                                  }`}
                                >
                                  ✓ C
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAtualizarItemChecklist(item.id, 'nao_conforme')
                                  }
                                  className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                    item.status === 'nao_conforme'
                                      ? 'bg-rose-600 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-700 hover:bg-rose-50'
                                  }`}
                                >
                                  ✕ NC
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAtualizarItemChecklist(item.id, 'nao_se_aplica')
                                  }
                                  className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                    item.status === 'nao_se_aplica'
                                      ? 'bg-slate-700 text-white'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  N/A
                                </button>
                              </div>
                            </div>
                            {ehNC && (
                              <Input
                                value={item.observacao || ''}
                                onChange={(e) =>
                                  handleAtualizarObsChecklist(item.id, e.target.value)
                                }
                                placeholder="Descreva a não-conformidade observada..."
                                className="h-8 text-xs bg-rose-50 border-rose-300"
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <DialogFooter className="flex items-center justify-between sm:justify-between border-t pt-3">
              <div>
                {etapa > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isOperadorOuSinaleiro) {
                        setEtapa(1)
                      } else {
                        setEtapa((prev) => (prev - 1) as 1 | 2)
                      }
                    }}
                    className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 border border-slate-300 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    &larr; Voltar
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="min-h-[44px] px-3 py-2 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Cancelar
                </button>

                {etapa < 3 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (isOperadorOuSinaleiro) {
                        setTipo('inspecao')
                        setTipoRegistroNeRo('Checklist pré-operação')
                        setPopsAssociados([])
                        setEtapa(3)
                      } else {
                        setEtapa((prev) => (prev + 1) as 2 | 3)
                      }
                    }}
                    disabled={!equipamentoId}
                    className="min-h-[48px] px-4 py-2 bg-[#002B49] hover:bg-[#072433] text-white text-xs font-bold rounded-xl shadow-md transition-colors disabled:opacity-50"
                  >
                    {isOperadorOuSinaleiro ? 'Abrir Checklist Diário →' : 'Avançar →'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSalvar}
                    className="min-h-[48px] px-5 py-2.5 bg-[#EA6A1E] hover:bg-[#D55C15] text-white font-bold text-sm rounded-xl shadow-md transition-transform active:scale-95 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Concluir e Salvar</span>
                  </button>
                )}
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
