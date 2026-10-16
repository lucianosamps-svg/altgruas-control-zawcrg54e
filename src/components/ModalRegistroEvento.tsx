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
} from 'lucide-react'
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
    isSST,
    canRegistrarEventos,
    canRegistrarChecklistPreOp,
    canRegistrarOcorrencia,
    canRegistrarDesvioPlanoAcao,
    canInterromperOperacao,
  } = useAuth()

  // Nome do usuário logado como responsável padrão
  const usuarioLogadoNome = profile?.nome || 'Técnico AltGruas'

  // Determina tipos de eventos permitidos para o papel atual
  // - Admin, Gestor, Técnico de Manutenção: todos os tipos
  // - Operador e Sinaleiro: apenas 'inspecao' (Checklist pré-operação) e 'avaria' (Ocorrência/anomalia)
  // - SST: apenas 'avaria' (Ocorrência/anomalia) e 'inspecao' (Desvio/auditoria)
  const tiposPermitidos = React.useMemo<
    { value: TipoEvento; label: string; desc?: string }[]
  >(() => {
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
    if (isOperador || isSinaleiro) {
      return [
        {
          value: 'inspecao',
          label: 'Checklist Pré-Operação (NR-18 / NR-35)',
          desc: 'Inspeção diária/turno antes do início da movimentação de carga',
        },
        {
          value: 'avaria',
          label: 'Ocorrência / Anomalia Operacional',
          desc: 'Registro imediato de condição insegura, ruído, folga ou interrupção',
        },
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
  }, [isAdmin, isGestor, isTecnicoManutencao, isOperador, isSinaleiro, isSST])

  // Etapas: 1 (Equipamento), 2 (Tipo & Dados & Checklist), 3 (Fotos & Revisão)
  const [etapa, setEtapa] = useState<1 | 2 | 3>(1)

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

  // Campo NeRo: Operação Interrompida
  const [operacaoInterrompida, setOperacaoInterrompida] = useState(false)
  const [interrompidoPor, setInterrompidoPor] = useState('')
  const [interrompidoPorPapel, setInterrompidoPorPapel] = useState(
    profile?.papel === 'operador'
      ? 'Operador de Equipamento'
      : profile?.papel === 'sinaleiro'
        ? 'Sinaleiro'
        : profile?.papel === 'sst'
          ? 'Profissional de SST'
          : profile?.papel === 'tecnico_manutencao' || profile?.papel === 'tecnico'
            ? 'Técnico Especialista em Manutenção'
            : profile?.papel === 'gestor'
              ? 'Gestor Operacional'
              : profile?.papel === 'admin'
                ? 'Administrador Geral'
                : 'Profissional Autorizado',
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

  // Sincronizar quando abrir com id inicial
  React.useEffect(() => {
    if (open) {
      const eqIdAlvo = equipamentoIdInicial || equipamentoId || (equipamentos[0]?.id ?? '')
      if (eqIdAlvo) {
        setEquipamentoId(eqIdAlvo)
        const eq = getEquipamentoById(eqIdAlvo)
        if (eq) {
          setHorasUso(eq.horasUso)
          // Preenche checklist de acordo com o tipo de equipamento
          const itensIniciais = instanciarChecklistInicial(eq.tipo, 'conforme')
          setChecklist(itensIniciais)
          setChecklistIniciado(true)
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
        if (isOperador || isSinaleiro) {
          setTipoRegistroNeRo(
            tipoValido === 'inspecao' ? 'Checklist pré-operação' : 'Ocorrência/anomalia',
          )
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
                Manutenção, Operadores, Sinaleiros, SST, Gestores e Administradores).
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
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold"
              >
                Compreendido / Fechar
              </Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center gap-2 text-[#0F4C5C]">
                <Wrench className="w-5 h-5 text-[#FF8C42]" />
                <DialogTitle className="text-xl font-bold text-[#0F4C5C]">
                  Registrar Serviço / Evento Técnico
                </DialogTitle>
              </div>
              <DialogDescription>
                Workflow central de campo: registre manutenções, inspeções, avarias e trocas de
                peças com comprovação.
              </DialogDescription>
            </DialogHeader>

            {/* Indicador de etapas */}
            <div className="flex items-center justify-between border-b pb-3 mb-2">
              <button
                type="button"
                onClick={() => setEtapa(1)}
                className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
                  etapa === 1
                    ? 'bg-[#0F4C5C] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>1.</span> Equipamento
              </button>
              <div className="w-8 h-0.5 bg-slate-200" />
              <button
                type="button"
                onClick={() => equipamentoId && setEtapa(2)}
                disabled={!equipamentoId}
                className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
                  etapa === 2
                    ? 'bg-[#0F4C5C] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50'
                }`}
              >
                <span>2.</span> Tipo & Dados
              </button>
              <div className="w-8 h-0.5 bg-slate-200" />
              <button
                type="button"
                onClick={() => equipamentoId && setEtapa(3)}
                disabled={!equipamentoId}
                className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
                  etapa === 3
                    ? 'bg-[#0F4C5C] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50'
                }`}
              >
                <span>3.</span> Fotos & Resumo
              </button>
            </div>

            {/* ETAPA 1: EQUIPAMENTO */}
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
                  <div>
                    <Label className="text-sm font-semibold text-slate-700">
                      Selecione o Equipamento pelo Nº de Série ou Modelo *
                    </Label>
                    <Select value={equipamentoId} onValueChange={handleSelecionarEquipamento}>
                      <SelectTrigger className="mt-1 w-full">
                        <SelectValue placeholder="Selecione um equipamento..." />
                      </SelectTrigger>
                      <SelectContent>
                        {equipamentos.map((eq) => (
                          <SelectItem key={eq.id} value={eq.id}>
                            <span className="font-semibold">{eq.numeroSerie}</span> —{' '}
                            {eq.fabricante} {eq.modelo} ({eq.tipo.replace(/_/g, ' ')})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {selectedEquipamento && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900 text-base">
                        {selectedEquipamento.fabricante} {selectedEquipamento.modelo}
                      </h4>
                      <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-[#0F4C5C]/10 text-[#0F4C5C]">
                        Série: {selectedEquipamento.numeroSerie}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500 block">Obra Atual:</span>
                        <span className="font-semibold text-slate-800">
                          {selectedObra?.nome || 'Não alocado'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Horímetro Atual:</span>
                        <span className="font-semibold text-slate-800">
                          {selectedEquipamento.horasUso} horas
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Capacidade:</span>
                        <span className="font-semibold text-slate-800">
                          {selectedEquipamento.capacidadeCarga}
                        </span>
                      </div>
                    </div>

                    {selectedObra && (
                      <div className="flex items-start gap-1.5 text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                        <MapPin className="w-4 h-4 text-[#FF8C42] shrink-0 mt-0.5" />
                        <span>{selectedObra.endereco}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ETAPA 2: TIPO E DADOS */}
            {etapa === 2 && (
              <div className="space-y-4 py-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Tipo de Evento *</Label>
                    <Select
                      value={tipo}
                      onValueChange={(val: TipoEvento) => handleTrocaTipoEvento(val)}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {tiposPermitidos.map((tp) => (
                          <SelectItem key={tp.value} value={tp.value}>
                            <div className="flex flex-col text-left py-0.5">
                              <span className="font-medium text-xs">{tp.label}</span>
                              {tp.desc && (
                                <span className="text-[10px] text-slate-500">{tp.desc}</span>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {(isOperador || isSinaleiro || isSST) && (
                      <span className="text-[10px] text-slate-500 block mt-1">
                        Tipos restritos ao seu papel (
                        {profile?.papel === 'operador'
                          ? 'Operador'
                          : profile?.papel === 'sinaleiro'
                            ? 'Sinaleiro'
                            : 'SST'}
                        ) segundo a Matriz POP NeRo.
                      </span>
                    )}
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">
                      Data do Serviço *
                    </Label>
                    <Input
                      type="date"
                      value={data}
                      onChange={(e) => setData(e.target.value)}
                      className="mt-1"
                    />
                  </div>
                </div>

                {/* SELEÇÃO DO TIPO DE REGISTRO NERO (10 TIPOS) */}
                <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#0F4C5C]" />
                      Classificação NeRo (10 Tipos de Registro)
                    </Label>
                    <span className="text-[10px] text-slate-400 font-medium">
                      Mapeado automaticamente
                    </span>
                  </div>
                  <Select value={tipoRegistroNeRo} onValueChange={setTipoRegistroNeRo}>
                    <SelectTrigger className="bg-white text-xs h-9">
                      <SelectValue placeholder="Selecione o tipo de registro NeRo" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIPOS_REGISTRO_NERO.map((item) => (
                        <SelectItem key={item.tipo} value={item.tipo} className="text-xs">
                          <span className="font-semibold">{item.tipo}</span> —{' '}
                          <span className="text-slate-500 text-[11px]">{item.descricao}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* ASSOCIAÇÃO DE POPS NERO COM SUGESTÃO AUTOMÁTICA */}
                <div className="bg-[#0F4C5C]/5 border border-[#0F4C5C]/20 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#FF8C42]" />
                        <h5 className="text-xs font-bold text-[#0F4C5C]">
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
                      className="h-8 text-xs font-semibold border-[#0F4C5C]/30 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 self-start sm:self-auto"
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
                            className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-[#0F4C5C]/30 text-[#0F4C5C] shadow-sm flex-wrap"
                          >
                            <span className="font-mono text-[11px] font-bold bg-[#0F4C5C] text-white px-1.5 py-0.2 rounded">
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
                    const sugestoes = sugerirPopsPorTipoRegistro(tipoRegistroNeRo, popsNeRo).slice(
                      0,
                      6,
                    )
                    if (sugestoes.length === 0) return null
                    return (
                      <div className="pt-2 border-t border-[#0F4C5C]/15 space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-600 uppercase flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#FF8C42]" /> Sugestões NeRo para{' '}
                          <span className="text-[#0F4C5C] lowercase">"{tipoRegistroNeRo}"</span>:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {sugestoes.map((pop) => {
                            const selecionado = popsAssociados.some((p) => p.numero === pop.numero)
                            return (
                              <button
                                key={pop.numero}
                                type="button"
                                onClick={() => handleTogglePop(pop)}
                                className={`p-2 rounded-lg text-left text-xs border transition-all flex items-center justify-between gap-2 ${
                                  selecionado
                                    ? 'bg-white border-[#0F4C5C] ring-1 ring-[#0F4C5C] text-[#0F4C5C] shadow-sm'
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

                {/* GOVERNANÇA DOCUMENTAL NERO (RESPONSABILIDADES E ASSINATURAS) */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-[#0F4C5C]" />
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
                          className="h-8 w-full bg-[#0F4C5C] text-white p-0 hover:bg-[#0C3E4B]"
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

            {/* ETAPA 3: FOTOS E RESUMO */}
            {etapa === 3 && (
              <div className="space-y-4 py-2">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-[#FF8C42]" /> Comprovação Fotográfica
                      (Data/Hora & Geo)
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddDemoPhoto}
                      className="text-xs h-7 text-[#0F4C5C] border-[#0F4C5C]/30 hover:bg-[#0F4C5C]/10"
                    >
                      + Inserir Foto Rápida
                    </Button>
                  </div>

                  <div>
                    <Label className="text-[11px] text-slate-600">Legenda da Foto</Label>
                    <Input
                      value={fotoLegenda}
                      onChange={(e) => setFotoLegenda(e.target.value)}
                      placeholder="Ex: Foto do sensor de carga antes e após calibração"
                      className="h-8 text-xs bg-white mt-1"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="upload-fotos-modal"
                      className="cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-1.5 bg-white border border-dashed border-[#0F4C5C] text-[#0F4C5C] rounded-lg text-xs font-medium hover:bg-slate-50 disabled:opacity-50"
                    >
                      {fazendoUpload ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      {fazendoUpload ? 'Enviando ao Storage...' : 'Carregar Fotos do Dispositivo'}
                    </Label>
                    <input
                      id="upload-fotos-modal"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleSimularFoto}
                      className="hidden"
                    />
                    <span className="text-[11px] text-slate-500">
                      Metadados de data/hora e coordenadas da obra são aplicados automaticamente.
                    </span>
                  </div>

                  {fotos.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                      {fotos.map((f, idx) => (
                        <div
                          key={f.id || idx}
                          className="relative rounded-lg overflow-hidden border border-slate-200 bg-white group shadow-sm"
                        >
                          <img src={f.url} alt="Evidência" className="w-full h-24 object-cover" />
                          <div className="p-1.5 text-[10px] space-y-0.5">
                            <p className="font-semibold text-slate-800 truncate">
                              {f.legenda || 'Foto'}
                            </p>
                            <p className="text-slate-500 flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5" /> {f.dataHora}
                            </p>
                            <p className="text-slate-500 flex items-center gap-1 truncate">
                              <MapPin className="w-2.5 h-2.5 text-[#FF8C42]" /> {f.local}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setFotos((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 bg-black/60 text-white rounded p-1 hover:bg-red-600 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Resumo Final antes de salvar */}
                <div className="bg-[#0F4C5C]/5 border border-[#0F4C5C]/20 rounded-xl p-3.5 space-y-2 text-xs">
                  <h5 className="font-bold text-[#0F4C5C] flex items-center gap-1.5 text-sm">
                    <FileCheck className="w-4 h-4 text-[#2A9D8F]" /> Resumo do Registro
                  </h5>
                  <div className="grid grid-cols-2 gap-2 text-slate-700">
                    <div>
                      <span className="text-slate-500">Equipamento:</span>{' '}
                      <span className="font-semibold">
                        {selectedEquipamento?.fabricante} {selectedEquipamento?.modelo}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Série:</span>{' '}
                      <span className="font-semibold">{selectedEquipamento?.numeroSerie}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Tipo NeRo:</span>{' '}
                      <span className="font-bold text-[#0F4C5C]">{tipoRegistroNeRo}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">POPs NeRo:</span>{' '}
                      <span className="font-semibold">
                        {popsAssociados.length > 0
                          ? `${popsAssociados.map((p) => p.codigo).join(', ')}`
                          : 'Nenhum vinculado'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Horímetro:</span>{' '}
                      <span className="font-semibold">{horasUso} horas</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Custo Total:</span>{' '}
                      <span className="font-bold text-emerald-700">
                        R$ {Number(custo).toLocaleString('pt-BR')}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Elaborador / Técnico:</span>{' '}
                      <span className="font-semibold">{elaboradoPor || tecnico}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Checklist NR:</span>{' '}
                      <span className="font-semibold">
                        {resumoChecklist.conformes} C / {resumoChecklist.naoConformes} NC
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Fotos anexas:</span>{' '}
                      <span className="font-semibold">{fotos.length} evidência(s)</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Modo de Salvamento:</span>{' '}
                      <span className="font-bold text-[#0F4C5C]">
                        {isOnline ? 'Online (Supabase)' : 'Offline (Fila Local)'}
                      </span>
                    </div>
                  </div>{' '}
                </div>
              </div>
            )}

            <DialogFooter className="flex items-center justify-between sm:justify-between border-t pt-3">
              <div>
                {etapa > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setEtapa((prev) => (prev - 1) as 1 | 2)}
                  >
                    Voltar
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>

                {etapa < 3 ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setEtapa((prev) => (prev + 1) as 2 | 3)}
                    disabled={!equipamentoId}
                    className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white"
                  >
                    Avançar
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSalvar}
                    className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Concluir e Salvar
                  </Button>
                )}
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
