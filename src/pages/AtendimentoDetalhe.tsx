import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import {
  carregarAgendamento,
  carregarRelatorio,
  iniciarAtendimento,
  marcarEmDeslocamento,
  salvarRascunhoAtendimento,
  finalizarAtendimento,
  carregarObrasParaAgenda,
  carregarTecnicos,
  type ObraParaAgenda,
  type TecnicoParaAgenda,
} from '@/services/atendimentoService'
import {
  ModalEditarAgendamento,
  ModalCancelarAgendamento,
} from '@/components/ModalAcoesAgendamento'
import { ModalEditarDataHoraAtendimento } from '@/components/ModalEditarDataHoraAtendimento'
import { useAuth } from '@/hooks/use-auth'
import { carregarEquipamentosSimples, type EquipamentoSimples } from '@/services/locacoesService'
import {
  escolherFotos,
  uploadFotoAtendimento,
  type ModoCapturaFoto,
} from '@/services/atendimentoFotosService'
import { escolherVideo, uploadVideoAtendimento } from '@/services/atendimentoVideosService'
import {
  anexarMidiasAoAtendimento,
  type AlvoAnexoMidiaRef,
} from '@/services/anexarMidiasAtendimento'

import {
  getChecklistTemplatePorTipo,
  instanciarChecklistInicial,
  calcularResumoChecklist,
} from '@/data/checklistsNR'
import type { Agendamento } from '@/types/atendimento'
import { calcularDuracao, formatarData, horaAgora, PRIORIDADE_LABEL } from '@/types/atendimento'
import type {
  ItemChecklistPreenchido,
  StatusItemChecklist,
  TipoEquipamento,
  EventoFoto,
} from '@/types/prontuario'
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Play,
  Save,
  Trash2,
  Truck,
  Wrench,
  XCircle,
  Pencil,
  XSquare,
  Images,
  Video as VideoIcon,
} from 'lucide-react'

const corStatus = (s: string) => {
  const v = (s || '').toLowerCase()
  if (v === 'finalizado') return 'bg-green-100 text-green-800 border-green-200'
  if (v === 'em atendimento') return 'bg-blue-100 text-blue-800 border-blue-200'
  if (v === 'em deslocamento') return 'bg-amber-100 text-amber-800 border-amber-200'
  if (v === 'cancelado') return 'bg-red-100 text-red-800 border-red-200'
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

export default function AtendimentoDetalhe() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, isAdmin, isGestor, isLadoCliente } = useAuth()

  const [ag, setAg] = useState<Agendamento | null>(null)
  const [tipoEquipamento, setTipoEquipamento] = useState<TipoEquipamento>('grua_torre_fixa')
  const [checklist, setChecklist] = useState<ItemChecklistPreenchido[]>([])
  // Espelho do checklist em ref: o auto-save das fotos acontece dentro de um
  // callback que pode rodar com o `checklist` de um render anterior. Sem a ref,
  // salvar as fotos regravava um checklist desatualizado por cima do que o
  // técnico acabou de preencher.
  const checklistRef = useRef<ItemChecklistPreenchido[]>([])
  useEffect(() => {
    checklistRef.current = checklist
  }, [checklist])
  const [fotos, setFotos] = useState<EventoFoto[]>([])
  const [observacoes, setObservacoes] = useState('')
  const [responsavelObra, setResponsavelObra] = useState('')
  const [novaFotoLegenda, setNovaFotoLegenda] = useState('')
  const [enviandoFoto, setEnviandoFoto] = useState(false)
  const [enviandoVideo, setEnviandoVideo] = useState(false)
  const [anexandoDepois, setAnexandoDepois] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [processando, setProcessando] = useState(false)
  const [tempoDecorrido, setTempoDecorrido] = useState('—')

  // Modal de finalização
  const [modalFinalizar, setModalFinalizar] = useState(false)
  const [assinatura, setAssinatura] = useState('')

  // Ações de manutenção do agendamento (editar / cancelar)
  const [modalEditar, setModalEditar] = useState(false)
  const [modalCancelar, setModalCancelar] = useState(false)
  const [listas, setListas] = useState<{
    obras: ObraParaAgenda[]
    tecnicos: TecnicoParaAgenda[]
    equipamentos: EquipamentoSimples[]
  }>({ obras: [], tecnicos: [], equipamentos: [] })

  useEffect(() => {
    const carregar = async () => {
      if (!id) return
      setCarregando(true)
      const dados = await carregarAgendamento(id)
      setAg(dados)
      if (dados) {
        setObservacoes(dados.observacoesIniciais || '')
        setResponsavelObra(dados.obraResponsavel || '')

        // Se houver relatório finalizado vinculado, prioriza fotos do relatório caso agendamento não tenha
        let fotosIniciais = dados.fotos || []
        if (dados.relatorioId && fotosIniciais.length === 0) {
          try {
            const rel = await carregarRelatorio(dados.relatorioId)
            if (rel?.fotos && rel.fotos.length > 0) {
              fotosIniciais = rel.fotos
            }
          } catch (errRel) {
            console.warn('Erro ao carregar fotos do relatório vinculado:', errRel)
          }
        }
        setFotos(fotosIniciais)

        // Descobre o tipo do equipamento para escolher o checklist certo
        let tipo: TipoEquipamento = 'grua_torre_fixa'
        if (dados.equipamentoId) {
          const eqs = await carregarEquipamentosSimples()
          const eq = eqs.find((e) => e.id === dados.equipamentoId)
          if (eq) {
            const fabricante = (eq.fabricante || '').toLowerCase()
            void fabricante
          }
        }
        setTipoEquipamento(tipo)

        // Se já existe checklist salvo, usa; senão instancia o template
        if (dados.checklist && dados.checklist.length > 0) {
          setChecklist(dados.checklist)
        } else {
          setChecklist(instanciarChecklistInicial(tipo, 'conforme'))
        }
      }
      setCarregando(false)
    }
    carregar()
  }, [id])

  // Cronômetro vivo desde o check-in
  useEffect(() => {
    if (!ag?.checkin?.hora) {
      setTempoDecorrido('—')
      return
    }
    const atualizar = () => {
      setTempoDecorrido(calcularDuracao(ag.checkin!.hora, horaAgora()))
    }
    atualizar()
    const t = setInterval(atualizar, 30000)
    return () => clearInterval(t)
  }, [ag?.checkin?.hora])

  const resumo = useMemo(() => calcularResumoChecklist(checklist), [checklist])
  const statusNorm = (ag?.status || '').toLowerCase()
  const emAtendimento = statusNorm === 'em atendimento'
  const finalizado = statusNorm === 'finalizado'

  // Anexar mídias depois da conclusão: SOMENTE o admin (regra geral
  // pós-conclusão v0.0.221). Gestor, técnico participante e lado cliente
  // (representante legal) apenas visualizam o atendimento concluído.
  const podeAnexar = isAdmin && !isLadoCliente

  // Editar data/hora de atendimento JÁ FINALIZADO: exclusivo do admin.
  const podeEditarDataHora = isAdmin && finalizado
  const [modalEditarDataHora, setModalEditarDataHora] = useState(false)

  // Carrega as listas de apoio só quando um modal de edição vai abrir (leve).
  const abrirEdicao = async () => {
    if (!ag) return
    setModalEditar(true)
    if (listas.obras.length === 0) {
      try {
        const [obrasLista, tecnicosLista, equipamentosLista] = await Promise.all([
          carregarObrasParaAgenda(),
          carregarTecnicos(),
          carregarEquipamentosSimples(),
        ])
        setListas({ obras: obrasLista, tecnicos: tecnicosLista, equipamentos: equipamentosLista })
      } catch {
        // Se falhar, o modal ainda abre com o que já existe em memória.
      }
    }
  }

  const templateItens = useMemo(() => {
    const t = getChecklistTemplatePorTipo(tipoEquipamento)
    const porCategoria = new Map<string, typeof t>()
    t.forEach((item) => {
      const lista = porCategoria.get(item.categoria) || []
      lista.push(item)
      porCategoria.set(item.categoria, lista)
    })
    return Array.from(porCategoria.entries())
  }, [tipoEquipamento])

  const atualizarItem = (itemId: string, status: StatusItemChecklist) => {
    setChecklist((prev) => prev.map((i) => (i.id === itemId ? { ...i, status } : i)))
  }

  const atualizarObservacaoItem = (itemId: string, texto: string) => {
    setChecklist((prev) => prev.map((i) => (i.id === itemId ? { ...i, observacao: texto } : i)))
  }

  const doCheckin = async () => {
    if (!ag) return
    setProcessando(true)
    try {
      let coords: { latitude?: number; longitude?: number; local?: string } = {}
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        coords = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) =>
              resolve({
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                local: ag.obraNome || '',
              }),
            () => resolve({ local: ag.obraNome || '' }),
            { timeout: 8000 },
          )
        })
      }
      const atualizado = await iniciarAtendimento(ag.id, coords)
      setAg(atualizado)
      toast.success(`Atendimento iniciado às ${atualizado.checkin?.hora}.`)
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível iniciar o atendimento.')
    } finally {
      setProcessando(false)
    }
  }

  const doDeslocamento = async () => {
    if (!ag) return
    setProcessando(true)
    try {
      await marcarEmDeslocamento(ag.id)
      setAg({ ...ag, status: 'Em deslocamento' })
      toast.success('Técnico marcado em deslocamento.')
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível atualizar o status.')
    } finally {
      setProcessando(false)
    }
  }

  const salvarRascunho = async (silencioso = false) => {
    if (!ag) return
    setProcessando(true)
    try {
      const r = await salvarRascunhoAtendimento(ag.id, checklist, fotos)
      if (!r.ok) {
        toast.error(`Não foi possível salvar o progresso: ${r.erro || 'erro desconhecido'}`)
      } else if (!silencioso) {
        toast.success('Progresso salvo. Pode fechar o app sem perder.')
      }
    } finally {
      setProcessando(false)
    }
  }

  const anexarFotos = async (modo: ModoCapturaFoto) => {
    if (!ag) return
    const arquivos = await escolherFotos(10, modo)
    if (arquivos.length === 0) return

    setEnviandoFoto(true)
    try {
      const novas: EventoFoto[] = []
      let errosQtd = 0
      for (let i = 0; i < arquivos.length; i++) {
        try {
          const { foto, aviso } = await uploadFotoAtendimento(arquivos[i], {
            agendamentoId: ag.id,
            legenda: arquivos.length === 1 ? novaFotoLegenda.trim() : '',
            local: ag.obraNome || '',
            latitude: ag.checkin?.latitude,
            longitude: ag.checkin?.longitude,
          })
          novas.push(foto)
          if (aviso) console.info(aviso)
        } catch (errFoto: any) {
          errosQtd++
          console.error(`Erro ao enviar foto "${arquivos[i].name}":`, errFoto)
          toast.error(
            `Falha no upload de "${arquivos[i].name}": ${errFoto?.message || 'erro de rede'}`,
          )
        }
      }
      if (novas.length > 0) {
        const fotosAtualizadas = [...fotos, ...novas]
        setFotos(fotosAtualizadas)
        setNovaFotoLegenda('')

        // Persiste imediatamente no agendamento para não perder se o técnico sair da tela.
        // Se falhar, o técnico PRECISA saber: a foto já subiu para o servidor, mas ainda
        // não está vinculada ao atendimento — e sem o vínculo ela não entra no relatório.
        // Usa o estado mais recente do checklist via ref para não gravar checklist velho.
        const r = await salvarRascunhoAtendimento(ag.id, checklistRef.current, fotosAtualizadas)

        if (!r.ok) {
          toast.error(
            `${novas.length} foto(s) enviadas, mas NÃO foram vinculadas ao atendimento. ` +
              'Toque em "Salvar progresso" antes de fechar o app — se o erro repetir, avise o suporte.',
          )
        } else {
          toast.success(
            novas.length === 1
              ? 'Foto anexada e salva no atendimento.'
              : `${novas.length} fotos anexadas e salvas.`,
          )
        }
      } else if (errosQtd > 0) {
        toast.error('Nenhuma foto pôde ser enviada. Verifique sua conexão e tente novamente.')
      }
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível processar o envio das fotos.')
    } finally {
      setEnviandoFoto(false)
    }
  }

  // Anexar mídias DEPOIS da conclusão: mesma via do fluxo novo (bucket "fotos",
  // URL pública), gravado com MERGE — não apaga nem sobrescreve o que já existia.
  // Tenta gravar no relatório vinculado e no agendamento, para a galeria do
  // relatório e as telas que leem o jsonb do agendamento mostrarem as novas fotos.
  // UM único seletor, UM único upload por arquivo — o serviço aplica o merge no
  // agendamento e no relatório vinculado numa única passada (sem re-upload).
  const anexarDepois = async (modo: ModoCapturaFoto | 'video') => {
    if (!ag) return
    setAnexandoDepois(true)
    try {
      const alvos: AlvoAnexoMidiaRef[] = [{ alvo: 'agendamento', idAlvo: ag.id }]
      if (ag.relatorioId) alvos.push({ alvo: 'relatorio', idAlvo: ag.relatorioId })

      const { adicionadas, avisos } = await anexarMidiasAoAtendimento({
        alvos,
        idAgendamento: ag.id,
        modo,
        legenda: novaFotoLegenda,
        anexadoPorNome: user?.user_metadata?.nome || user?.email || undefined,
      })
      avisos.forEach((av) => console.info(av))

      // Recarrega do banco para refletir o merge (antigas + novas).
      const atualizado = await carregarAgendamento(ag.id)
      if (atualizado) setAg(atualizado)
      let fotosAtualizadas = atualizado?.fotos || []
      if (ag.relatorioId && fotosAtualizadas.length === 0) {
        const rel = await carregarRelatorio(ag.relatorioId)
        if (rel?.fotos?.length) fotosAtualizadas = rel.fotos
      }
      setFotos(fotosAtualizadas)
      setNovaFotoLegenda('')

      if (adicionadas > 0) {
        toast.success(
          modo === 'video'
            ? 'Vídeo anexado ao atendimento.'
            : adicionadas === 1
              ? 'Foto anexada ao atendimento.'
              : `${adicionadas} fotos anexadas ao atendimento.`,
        )
      }
    } catch (err: any) {
      console.error('Erro ao anexar mídia ao atendimento concluído:', err)
      toast.error(err?.message || 'Não foi possível anexar a mídia ao atendimento.')
    } finally {
      setAnexandoDepois(false)
    }
  }

  const anexarVideoDepois = () => anexarDepois('video')

  const removerFoto = async (fotoId: string) => {
    const atualizadas = fotos.filter((f) => f.id !== fotoId)
    setFotos(atualizadas)
    if (ag) {
      try {
        await salvarRascunhoAtendimento(ag.id, checklist, atualizadas)
      } catch (errDraft) {
        console.warn('Erro ao atualizar rascunho após remover foto:', errDraft)
      }
    }
  }

  const anexarVideo = async () => {
    if (!ag) return
    const arquivo = await escolherVideo()
    if (!arquivo) return

    setEnviandoVideo(true)
    try {
      const { foto, aviso } = await uploadVideoAtendimento(arquivo, {
        agendamentoId: ag.id,
        legenda: novaFotoLegenda.trim() || `Vídeo da inspeção (${arquivo.name})`,
        local: ag.obraNome || '',
        latitude: ag.checkin?.latitude,
        longitude: ag.checkin?.longitude,
      })
      const fotosAtualizadas = [...fotos, foto]
      setFotos(fotosAtualizadas)
      setNovaFotoLegenda('')
      if (aviso) console.info(aviso)

      // Persiste imediatamente no agendamento
      try {
        await salvarRascunhoAtendimento(ag.id, checklist, fotosAtualizadas)
      } catch (errDraft) {
        console.warn('Erro ao salvar rascunho de vídeo no agendamento:', errDraft)
      }

      toast.success('Vídeo anexado e salvo no atendimento.')
    } catch (err: any) {
      console.error('Erro no upload de vídeo:', err)
      toast.error(err?.message || 'Não foi possível enviar o vídeo.')
    } finally {
      setEnviandoVideo(false)
    }
  }

  const abrirFinalizar = () => {
    if (resumo.naoConformes > 0 && !observacoes.trim()) {
      toast.error('Há itens não conformes — descreva a observação antes de finalizar.')
      return
    }
    setAssinatura(ag?.obraResponsavel || '')
    setModalFinalizar(true)
  }

  const doFinalizar = async () => {
    if (!ag) return
    setProcessando(true)
    try {
      const relatorio = await finalizarAtendimento({
        agendamentoId: ag.id,
        checklist,
        fotos,
        observacoes,
        responsavelObra,
        assinaturaResponsavelObra: assinatura,
        houveNaoConformidade: resumo.naoConformes > 0,
        resumoChecklist: resumo,
        tipoChecklist: tipoEquipamento,
      })
      toast.success('Atendimento finalizado e relatório gerado.')
      setModalFinalizar(false)
      navigate(`/atendimentos/${ag.id}/relatorio`)
      void relatorio
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível finalizar o atendimento.')
    } finally {
      setProcessando(false)
    }
  }

  if (carregando) {
    return (
      <div className="container mx-auto px-4 py-10 text-center text-slate-500">
        Carregando atendimento...
      </div>
    )
  }

  if (!ag) {
    return (
      <div className="container mx-auto px-4 py-10 text-center space-y-3">
        <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
        <p className="font-medium text-slate-700">Atendimento não encontrado.</p>
        <Button asChild variant="outline">
          <Link to="/atendimentos">Voltar para a agenda</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-5 max-w-4xl">
      {/* Cabeçalho */}
      <div className="flex items-start gap-3">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link to="/atendimentos">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className={corStatus(ag.status)}>{ag.status}</Badge>
            <span className="text-xs text-slate-400 font-mono">{ag.codigo}</span>
            {(isAdmin || isGestor) && statusNorm === 'agendado' && (
              <div className="ml-auto flex gap-2">
                <Button size="sm" variant="outline" onClick={abrirEdicao} className="gap-1.5">
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setModalCancelar(true)}
                  className="gap-1.5 text-red-600 hover:text-red-700"
                >
                  <XSquare className="h-3.5 w-3.5" /> Cancelar
                </Button>
              </div>
            )}
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">{ag.tipoServico}</h1>
          <p className="text-sm text-slate-600">
            {formatarData(ag.data)} · {ag.horario} · {ag.tecnico || 'sem técnico'}
          </p>
        </div>
      </div>

      {/* Dados da obra */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4 text-blue-600" />
            Onde é o atendimento
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5 text-sm">
          <p className="font-medium text-slate-900">{ag.obraNome || 'Obra não informada'}</p>
          {ag.obraEndereco && <p className="text-slate-600">{ag.obraEndereco}</p>}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-slate-600">
            {ag.obraContato && <span>Contato: {ag.obraContato}</span>}
            {ag.obraResponsavel && <span>Responsável: {ag.obraResponsavel}</span>}
          </div>
          {ag.equipamentoCodigo && (
            <p className="flex items-center gap-1.5 text-slate-600 pt-1">
              <Wrench className="h-3.5 w-3.5" />
              {ag.equipamentoCodigo}
            </p>
          )}
          {ag.observacoesIniciais && (
            <p className="text-slate-600 bg-slate-50 rounded p-2 mt-2 border-l-2 border-blue-400">
              {ag.observacoesIniciais}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Check-in / cronômetro */}
      <Card className={emAtendimento ? 'border-blue-300 bg-blue-50/40' : ''}>
        <CardContent className="p-4">
          {!ag.checkin?.hora ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-medium text-slate-900">Técnico ainda não fez o check-in</p>
                <p className="text-sm text-slate-600">
                  Ao iniciar, o app grava a hora de chegada e a localização.
                </p>
              </div>
              <div className="flex gap-2">
                {statusNorm === 'agendado' && (
                  <Button
                    variant="outline"
                    onClick={doDeslocamento}
                    disabled={processando}
                    className="gap-2"
                  >
                    <Truck className="h-4 w-4" /> Em deslocamento
                  </Button>
                )}
                <Button onClick={doCheckin} disabled={processando} className="gap-2">
                  <Play className="h-4 w-4" /> Iniciar atendimento
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-xs text-slate-500 uppercase font-medium">Entrada</p>
                  <p className="text-xl font-bold text-slate-900">{ag.checkin.hora}</p>
                </div>
                {ag.checkout?.hora && (
                  <>
                    <div className="text-slate-300">→</div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">Saída</p>
                      <p className="text-xl font-bold text-slate-900">{ag.checkout.hora}</p>
                    </div>
                  </>
                )}
                <div>
                  <p className="text-xs text-slate-500 uppercase font-medium">
                    {finalizado ? 'Duração' : 'No local há'}
                  </p>
                  <p className="text-xl font-bold text-blue-700">
                    {finalizado
                      ? calcularDuracao(ag.checkin.hora, ag.checkout?.hora || horaAgora())
                      : tempoDecorrido}
                  </p>
                </div>
              </div>
              {!finalizado && !ag.checkout?.hora && (
                <Button onClick={abrirFinalizar} disabled={processando} className="gap-2">
                  <CheckCircle2 className="h-4 w-4" /> Finalizar atendimento
                </Button>
              )}
              {finalizado && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <Button asChild variant="outline" className="gap-2">
                    <Link to={`/atendimentos/${ag.id}/relatorio`}>
                      <FileText className="h-4 w-4" /> Ver relatório
                    </Link>
                  </Button>
                  {podeEditarDataHora && (
                    <Button
                      variant="outline"
                      onClick={() => setModalEditarDataHora(true)}
                      className="gap-2"
                    >
                      <Clock className="h-4 w-4" /> Editar data/hora
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Checklist */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-base">Checklist do atendimento</CardTitle>
            <Badge variant="outline" className="font-normal">
              {resumo.conformes}/{resumo.total} conformes
            </Badge>
          </div>
          <div className="pt-2">
            <Progress value={resumo.percentualConforme} className="h-2" />
            {resumo.naoConformes > 0 && (
              <p className="text-xs text-red-600 mt-1.5 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {resumo.naoConformes} item(ns) não conforme(s)
              </p>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {!emAtendimento && !finalizado && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-3">
              Inicie o atendimento para preencher o checklist.
            </p>
          )}

          {templateItens.map(([categoria, itens]) => (
            <div key={categoria} className="space-y-2">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                {categoria}
              </p>
              <div className="space-y-2">
                {itens.map((item) => {
                  const preenchido = checklist.find((c) => c.id === item.id)
                  const status = preenchido?.status || 'conforme'
                  return (
                    <div key={item.id} className="border rounded-lg p-3 space-y-2 bg-white">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-slate-800 leading-snug">{item.item}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{item.norma}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            ['conforme', 'Conforme', 'bg-green-600'],
                            ['nao_conforme', 'Não conforme', 'bg-red-600'],
                            ['nao_se_aplica', 'N/A', 'bg-slate-400'],
                          ] as [StatusItemChecklist, string, string][]
                        ).map(([valor, label, cor]) => (
                          <button
                            key={valor}
                            type="button"
                            disabled={!emAtendimento}
                            onClick={() => atualizarItem(item.id, valor)}
                            className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors disabled:opacity-50 ${
                              status === valor
                                ? `${cor} text-white`
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {status === 'nao_conforme' && emAtendimento && (
                        <Input
                          placeholder="Descreva a não conformidade..."
                          value={preenchido?.observacao || ''}
                          onChange={(e) => atualizarObservacaoItem(item.id, e.target.value)}
                          className="text-sm"
                        />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Fotos */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Camera className="h-4 w-4 text-blue-600" />
            Fotos e vídeos do atendimento
            <Badge variant="outline" className="font-normal ml-1">
              {fotos.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Anexar depois: o atendimento já foi concluído, mas ficou sem foto/vídeo
              (ex.: bug antigo do fluxo QR). Exclusivo do admin (v0.0.221). */}
          {finalizado && podeAnexar && (
            <div className="space-y-2 p-3 bg-blue-50/60 border border-blue-200 rounded-lg">
              <p className="text-xs font-medium text-blue-800">
                Anexar evidências ao atendimento concluído
              </p>
              <Input
                placeholder="Legenda das próximas mídias (opcional)"
                value={novaFotoLegenda}
                onChange={(e) => setNovaFotoLegenda(e.target.value)}
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={() => anexarDepois('camera')}
                  disabled={anexandoDepois}
                  className="w-full gap-2 flex-1"
                >
                  <Camera className="h-5 w-5" />
                  {anexandoDepois ? 'Enviando foto...' : 'Tirar foto'}
                </Button>
                <Button
                  onClick={() => anexarDepois('galeria')}
                  disabled={anexandoDepois}
                  variant="outline"
                  className="w-full gap-2 flex-1"
                >
                  <Images className="h-5 w-5" />
                  {anexandoDepois ? 'Aguarde...' : 'Escolher da galeria'}
                </Button>
                <Button
                  onClick={anexarVideoDepois}
                  disabled={anexandoDepois}
                  variant="outline"
                  className="w-full gap-2 flex-1"
                >
                  <VideoIcon className="h-5 w-5" />
                  {anexandoDepois ? 'Enviando vídeo...' : 'Escolher vídeo'}
                </Button>
              </div>
              <p className="text-xs text-slate-500 text-center">
                Mídia anexada depois entra no relatório do atendimento e não altera o que já estava
                registrado.
              </p>
            </div>
          )}

          {emAtendimento && (
            <div className="space-y-2 p-3 bg-slate-50 rounded-lg">
              <Input
                placeholder="Legenda da próxima foto (opcional)"
                value={novaFotoLegenda}
                onChange={(e) => setNovaFotoLegenda(e.target.value)}
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={() => anexarFotos('camera')}
                  disabled={enviandoFoto}
                  className="w-full gap-2 flex-1"
                  size="lg"
                >
                  <Camera className="h-5 w-5" />
                  {enviandoFoto ? 'Enviando foto...' : 'Tirar foto'}
                </Button>
                <Button
                  onClick={() => anexarFotos('galeria')}
                  disabled={enviandoFoto}
                  variant="outline"
                  className="w-full gap-2 flex-1"
                  size="lg"
                >
                  <Images className="h-5 w-5" />
                  {enviandoFoto ? 'Aguarde...' : 'Escolher da galeria'}
                </Button>
                <Button
                  onClick={anexarVideo}
                  disabled={enviandoVideo || enviandoFoto}
                  variant="outline"
                  className="w-full gap-2 flex-1"
                  size="lg"
                >
                  <VideoIcon className="h-5 w-5" />
                  {enviandoVideo ? 'Enviando vídeo...' : 'Escolher vídeo'}
                </Button>
              </div>
              <p className="text-xs text-slate-500 text-center">
                A foto é reduzida no celular antes do envio — funciona com sinal fraco na obra.
                Vídeo vai do jeito que foi gravado (até 100 MB) e pode demorar mais.
              </p>
            </div>
          )}

          {fotos.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">
              Nenhuma foto ou vídeo anexado ainda.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {fotos.map((f) => (
                <div key={f.id} className="relative group border rounded-lg overflow-hidden">
                  {f.tipoMidia === 'video' ? (
                    <video
                      src={f.url}
                      controls
                      preload="metadata"
                      className="w-full aspect-video object-cover bg-black"
                    />
                  ) : (
                    <img
                      src={f.url}
                      alt={f.legenda || 'Foto do atendimento'}
                      className="w-full aspect-video object-cover bg-slate-100"
                    />
                  )}
                  {f.anexadoDepois && (
                    <span className="absolute top-1 left-1 bg-blue-600/90 text-white text-[10px] px-1.5 py-0.5 rounded">
                      Anexada depois
                    </span>
                  )}
                  {f.legenda && (
                    <p className="text-xs text-slate-600 p-1.5 truncate">{f.legenda}</p>
                  )}
                  {emAtendimento && (
                    <button
                      type="button"
                      onClick={() => removerFoto(f.id)}
                      className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Remover foto"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Observações */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Observações do atendimento</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            disabled={!emAtendimento}
            placeholder={
              emAtendimento
                ? 'O que foi feito, o que encontrou, o que precisa voltar...'
                : undefined
            }
            rows={4}
          />
          {!emAtendimento && !observacoes.trim() && (
            <p className="text-sm text-slate-400 mt-1.5">—</p>
          )}
          {emAtendimento && (
            <div className="flex justify-end mt-3">
              <Button
                variant="outline"
                onClick={() => salvarRascunho()}
                disabled={processando}
                className="gap-2"
              >
                <Save className="h-4 w-4" /> Salvar progresso
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <DisclaimerConformidade />

      {/* Ações de manutenção do agendamento */}
      {(isAdmin || isGestor) && ag && (
        <>
          <ModalEditarDataHoraAtendimento
            agendamento={modalEditarDataHora ? ag : null}
            isAdmin={isAdmin}
            onClose={() => setModalEditarDataHora(false)}
            onSalvo={async (atualizado) => {
              setModalEditarDataHora(false)
              setAg(atualizado)
              // Recarrega o atendimento e o relatório vinculado do banco para
              // refletir a nova data/hora em tudo (duração, agenda, relatório).
              if (id) {
                const dados = await carregarAgendamento(id)
                if (dados) {
                  setAg(dados)
                  setObservacoes(dados.observacoesIniciais || '')
                }
              }
            }}
          />
          <ModalEditarAgendamento
            agendamento={modalEditar ? ag : null}
            listas={listas}
            onClose={() => setModalEditar(false)}
            onSalvo={(atualizado) => {
              setAg(atualizado)
              setModalEditar(false)
            }}
          />
          <ModalCancelarAgendamento
            agendamento={modalCancelar ? ag : null}
            onClose={() => setModalCancelar(false)}
            onConfirmado={(atualizado) => {
              setAg(atualizado)
              setModalCancelar(false)
            }}
          />
        </>
      )}

      {/* Modal de finalização */}
      <div
        className={`fixed inset-0 z-50 ${modalFinalizar ? 'block' : 'hidden'}`}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="absolute inset-0 bg-black/50"
          onClick={() => !processando && setModalFinalizar(false)}
        />
        <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-md bg-white rounded-xl shadow-xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-slate-900">Finalizar atendimento</h3>
              <p className="text-sm text-slate-600">Registra a hora de saída e gera o relatório.</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-sm bg-slate-50 rounded-lg p-3">
            <div>
              <p className="text-xs text-slate-500">Entrada</p>
              <p className="font-bold">{ag.checkin?.hora || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Saída</p>
              <p className="font-bold">{horaAgora()}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Duração</p>
              <p className="font-bold text-blue-700">
                {ag.checkin?.hora ? calcularDuracao(ag.checkin.hora, horaAgora()) : '—'}
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="responsavel">Responsável na obra</Label>
            <Input
              id="responsavel"
              value={responsavelObra}
              onChange={(e) => setResponsavelObra(e.target.value)}
              placeholder="Quem recebeu o serviço"
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="assinatura">Assinatura (nome de quem recebeu)</Label>
            <Input
              id="assinatura"
              value={assinatura}
              onChange={(e) => setAssinatura(e.target.value)}
              placeholder="Nome do responsável que confirma o atendimento"
            />
          </div>

          <div className="text-xs text-slate-500 bg-slate-50 rounded p-2">
            Checklist: {resumo.conformes} conformes · {resumo.naoConformes} não conformes ·{' '}
            {fotos.length} foto(s)
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => setModalFinalizar(false)}
              disabled={processando}
            >
              <XCircle className="h-4 w-4 mr-1" /> Voltar
            </Button>
            <Button onClick={doFinalizar} disabled={processando} className="gap-2">
              {processando ? 'Finalizando...' : 'Confirmar e finalizar'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
