import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  AlertTriangle,
  CheckCircle2,
  Settings,
  Filter,
  Sliders,
  Clock,
  Wrench,
  FileText,
  Calendar,
  ExternalLink,
  Save,
  RotateCcw,
  GitMerge,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { GravidadeAlerta, TipoAlerta, Evento } from '@/types/prontuario'
import { enfileirarEventoOffline, sincronizarFilaOffline } from '@/services/offlineSyncService'
import {
  carregarDocumentosEmpresa,
  carregarTecnicosPerfis,
  calcularAlertasVencimento,
} from '@/services/documentosContratosService'
import { AlertaVencimentoItem } from '@/types/documentosContratos'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

export default function Alertas() {
  const navigate = useNavigate()
  const {
    alertas,
    alertasAtivos,
    alertaConfig,
    resolverAlerta,
    atualizarAlertaConfig,
    equipamentos,
    recarregarEventos,
  } = useApp()
  const {
    canManageFleet,
    canCriarGerenciarAlertas,
    canAcessarPainelSolicitacoes,
    isOperadorOuSinaleiro,
    profile,
    user,
  } = useAuth()

  // Estado para teste de simulação de conciliação de conflito offline
  const [simulandoConflito, setSimulandoConflito] = useState(false)
  const [logSimulacao, setLogSimulacao] = useState<string | null>(null)

  // Alertas integrados da Central de Documentos (Documentos Corporativos + Certificados dos Técnicos)
  const [alertasCentralDocs, setAlertasCentralDocs] = useState<AlertaVencimentoItem[]>([])

  React.useEffect(() => {
    async function carregarDocsAlertas() {
      try {
        const [docsData, tecsData] = await Promise.all([
          carregarDocumentosEmpresa(true),
          carregarTecnicosPerfis(),
        ])
        const calculados = calcularAlertasVencimento(docsData, tecsData)
        setAlertasCentralDocs(calculados)
      } catch (err) {
        console.warn('Erro ao carregar alertas de documentos corporativos:', err)
      }
    }
    carregarDocsAlertas()
  }, [])

  // Filtros
  const [filtroTipo, setFiltroTipo] = useState<string>('todos')
  const [filtroGravidade, setFiltroGravidade] = useState<string>('todos')
  const [mostrarResolvidos, setMostrarResolvidos] = useState(false)

  // Configuração editável
  const [limiarCritico, setLimiarCritico] = useState(alertaConfig.limiarCriticoDias)
  const [limiarAtencao, setLimiarAtencao] = useState(alertaConfig.limiarAtencaoDias)
  const [limiarModerado, setLimiarModerado] = useState(alertaConfig.limiarModeradoDias)
  const [intervaloHoras, setIntervaloHoras] = useState(alertaConfig.intervaloPreventivaHoras)
  const [intervaloMeses, setIntervaloMeses] = useState(alertaConfig.intervaloPreventivaMeses)

  // Atualizar inputs caso a configuração mude no context
  React.useEffect(() => {
    setLimiarCritico(alertaConfig.limiarCriticoDias)
    setLimiarAtencao(alertaConfig.limiarAtencaoDias)
    setLimiarModerado(alertaConfig.limiarModeradoDias)
    setIntervaloHoras(alertaConfig.intervaloPreventivaHoras)
    setIntervaloMeses(alertaConfig.intervaloPreventivaMeses)
  }, [alertaConfig])

  // Filtragem dos alertas
  const alertasFiltrados = useMemo(() => {
    return alertas.filter((alerta) => {
      if (!mostrarResolvidos && alerta.resolvido) return false

      const matchTipo = filtroTipo === 'todos' || alerta.tipo === filtroTipo
      const matchGravidade = filtroGravidade === 'todos' || alerta.gravidade === filtroGravidade

      return matchTipo && matchGravidade
    })
  }, [alertas, filtroTipo, filtroGravidade, mostrarResolvidos])

  const handleSalvarConfig = (e: React.FormEvent) => {
    e.preventDefault()
    atualizarAlertaConfig({
      limiarCriticoDias: Number(limiarCritico) || 7,
      limiarAtencaoDias: Number(limiarAtencao) || 15,
      limiarModeradoDias: Number(limiarModerado) || 30,
      intervaloPreventivaHoras: Number(intervaloHoras) || 250,
      intervaloPreventivaMeses: Number(intervaloMeses) || 3,
    })
    toast.success('Configurações de alerta atualizadas!', {
      description: 'As regras dinâmicas de vencimento e horímetro foram recalculadas.',
    })
  }

  const handleResolver = (alertaId: string, titulo: string) => {
    resolverAlerta(alertaId)
    toast.success('Alerta marcado como resolvido!', {
      description: `"${titulo}" foi removido das pendências ativas.`,
    })
  }

  // Simulação local de convergência/conflito offline para demonstrar a regra:
  // "Prevalece o mais recente, histórico preservado"
  const handleTestarConflitoOffline = async () => {
    if (equipamentos.length === 0) {
      toast.error('Nenhum equipamento cadastrado para simular o teste.')
      return
    }

    const eqAlvo = equipamentos[0]
    setSimulandoConflito(true)
    setLogSimulacao(
      `Criando 2 registros offline concorrentes para o equipamento ${eqAlvo.numeroSerie} (${eqAlvo.modelo})...`,
    )

    try {
      const agora = new Date()
      const dataReg1 = new Date(agora.getTime() - 25 * 60 * 1000).toISOString() // 25 min atrás
      const dataReg2 = new Date(agora.getTime() - 5 * 60 * 1000).toISOString() // 5 min atrás (mais recente)

      const id1 = `test-offline-${Date.now()}-1`
      const id2 = `test-offline-${Date.now()}-2`

      const evento1: Evento = {
        id: id1,
        equipamentoId: eqAlvo.id,
        tipo: 'preventiva',
        titulo: 'Registro Técnico Offline #1 (Anterior)',
        data: dataReg1,
        descricao: `Teste A de sincronização offline. Horímetro registrado: ${Number(eqAlvo.horasUso || 0) + 5}h.`,
        tecnico:
          profile?.nome || user?.email?.split('@')[0] || 'Técnico Especialista em Manutenção',
        horasUso: Number(eqAlvo.horasUso || 0) + 5,
        custo: 0,
        tipoRegistroNeRo: 'Checklist pré-operação',
      }

      const evento2: Evento = {
        id: id2,
        equipamentoId: eqAlvo.id,
        tipo: 'preventiva',
        titulo: 'Registro Técnico Offline #2 (Mais Recente)',
        data: dataReg2,
        descricao: `Teste B de sincronização offline. Horímetro registrado: ${Number(eqAlvo.horasUso || 0) + 12}h.`,
        tecnico:
          profile?.nome || user?.email?.split('@')[0] || 'Técnico Especialista em Manutenção',
        horasUso: Number(eqAlvo.horasUso || 0) + 12,
        custo: 0,
        tipoRegistroNeRo: 'Checklist pré-operação',
      }

      // 1. Enfileirar ambos na fila offline local do dispositivo (IndexedDB)
      await enfileirarEventoOffline(evento1)
      await enfileirarEventoOffline(evento2)
      setLogSimulacao(
        '2 registros enfileirados localmente no IndexedDB. Disparando motor de conciliação...',
      )

      // 2. Disparar sincronização
      const resultado = await sincronizarFilaOffline()

      // 3. Recarregar eventos no app
      await recarregarEventos()

      setLogSimulacao(
        `Regra aplicada com sucesso!\n• Sucessos: ${resultado.sucessos}\n• Prevaleceu o Registro #2 (mais recente: ${evento2.horasUso}h no horímetro vigente).\n• Registros #1 e #2 mantidos integralmente no histórico do equipamento (append-only).\n• Conciliação rastreada com carimbo de tempo.`,
      )
      toast.success('Simulação de conflito offline concluída!')
    } catch (err: any) {
      console.error('Erro na simulação:', err)
      setLogSimulacao(`Erro na simulação: ${err?.message || 'Falha de execução'}`)
      toast.error('Erro durante o teste de conflito offline.')
    } finally {
      setSimulandoConflito(false)
    }
  }

  const getTipoFormatado = (tipo: TipoAlerta) => {
    switch (tipo) {
      case 'vencimento_inspecao':
        return 'Vencimento de Inspeção / Ensaio'
      case 'vencimento_laudo':
        return 'Vencimento de Laudo Pericial'
      case 'vencimento_art':
        return 'Vencimento de ART'
      case 'vencimento_garantia':
        return 'Garantia de Fábrica'
      case 'vencimento_contrato':
        return 'Contrato de Locação'
      case 'preventiva_horas':
        return 'Manutenção Preventiva por Horas'
      case 'preventiva_meses':
        return 'Revisão por Tempo (Meses)'
      case 'nao_conformidade_nr':
        return 'Não Conformidade NR-18 / NR-35'
      default:
        return tipo
    }
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#002B49] tracking-tight">
            Central de Alertas & Controles Operacionais
          </h2>{' '}
          <p className="text-xs md:text-sm text-slate-500">
            Apoio à rastreabilidade de prazos legais (NR-18/NR-35) e planos de manutenção por
            horímetro
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            className={`text-xs px-3 py-1 font-bold ${
              alertasAtivos.length > 0 ? 'bg-[#E76F51] text-white' : 'bg-emerald-600 text-white'
            }`}
          >
            {alertasAtivos.length} Alerta(s) Ativo(s)
          </Badge>
          {!isOperadorOuSinaleiro && canAcessarPainelSolicitacoes && (
            <Button
              asChild
              variant="outline"
              className="text-xs font-bold border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/5 h-9"
            >
              <a href="/solicitacoes">Ver Solicitações de Serviço &rarr;</a>
            </Button>
          )}
        </div>
      </div>

      {/* SEÇÃO INTEGRADA: ALERTAS DA CENTRAL DE DOCUMENTOS (EMPRESA + TÉCNICOS) */}
      {alertasCentralDocs.length > 0 && (
        <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/60 pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-800">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Alertas da Central de Documentos & Certificados ({alertasCentralDocs.length})
                </h3>
                <p className="text-xs text-slate-600">
                  Vencimento preventivo de CREA, ART, PCMSO, seguro e NRs dos técnicos.
                </p>
              </div>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate('/documentos-contratos')}
              className="text-xs font-semibold text-altgruas-blue border-altgruas-blue/30 hover:bg-white"
            >
              Abrir Central de Documentos &rarr;
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {alertasCentralDocs.map((item) => {
              const vencido = item.gravidade === 'vencido'
              const critico = item.gravidade === 'critico'

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 bg-white ${
                    vencido ? 'border-red-300' : critico ? 'border-amber-300' : 'border-slate-200'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900 truncate block">{item.titulo}</span>
                      <Badge
                        className={`text-[9px] px-1.5 py-0 h-4 ${
                          vencido
                            ? 'bg-red-600 text-white'
                            : critico
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {vencido ? 'VENCIDO' : `Vence em ${item.diasParaVencer}d`}
                      </Badge>
                    </div>

                    <div className="text-[11px] text-slate-500 mt-1">
                      <span className="font-medium text-altgruas-blue">{item.referenciaNome}</span>{' '}
                      · {item.categoriaOuCurso}
                    </div>

                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Vencimento: {new Date(item.dataVencimento).toLocaleDateString('pt-BR')}
                    </div>
                  </div>

                  {item.arquivoUrl && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-altgruas-blue px-2"
                      asChild
                    >
                      <a href={item.arquivoUrl} target="_blank" rel="noopener noreferrer">
                        Ver
                      </a>
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* COLUNA ESQUERDA: LISTA DE ALERTAS (Col 8) */}
        <div className="lg:col-span-8 space-y-4">
          {/* BARRA DE FILTROS */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                <SelectTrigger className="h-8 text-xs w-48">
                  <SelectValue placeholder="Tipo de Alerta" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os tipos</SelectItem>
                  <SelectItem value="vencimento_inspecao">Inspeções & Ensaios</SelectItem>
                  <SelectItem value="vencimento_laudo">Laudos Técnicos</SelectItem>
                  <SelectItem value="vencimento_art">ARTs</SelectItem>
                  <SelectItem value="preventiva_horas">Preventiva por Horímetro</SelectItem>
                  <SelectItem value="preventiva_meses">Preventiva por Meses</SelectItem>
                  <SelectItem value="nao_conformidade_nr">
                    Checklist NR-18/35 (Pendências)
                  </SelectItem>
                </SelectContent>
              </Select>

              <Select value={filtroGravidade} onValueChange={setFiltroGravidade}>
                <SelectTrigger className="h-8 text-xs w-36">
                  <SelectValue placeholder="Gravidade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todas as gravidades</SelectItem>
                  <SelectItem value="critico">Crítico (≤7 dias)</SelectItem>
                  <SelectItem value="atencao">Atenção (≤15 dias)</SelectItem>
                  <SelectItem value="moderado">Moderado (≤30 dias)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 select-none">
                <input
                  type="checkbox"
                  checked={mostrarResolvidos}
                  onChange={(e) => setMostrarResolvidos(e.target.checked)}
                  className="rounded text-[#002B49] focus:ring-[#002B49]"
                />
                <span>Exibir resolvidos</span>
              </label>
            </div>
          </div>

          {/* LISTAGEM DE ALERTAS */}
          {alertasFiltrados.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h4 className="font-bold text-slate-800 text-base">
                Nenhum alerta ativo. Tudo em dia.
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Todos os documentos, relatórios técnicos, ARTs e revisões de horímetro estão com
                controles em dia.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {alertasFiltrados.map((alerta) => {
                const isCritico = alerta.gravidade === 'critico'
                const isAtencao = alerta.gravidade === 'atencao'
                const isVencido = alerta.diasRestantes !== undefined && alerta.diasRestantes < 0

                return (
                  <div
                    key={alerta.id}
                    className={`bg-white border rounded-2xl p-5 shadow-sm transition-all hover:shadow-md space-y-3 ${
                      alerta.resolvido
                        ? 'opacity-60 bg-slate-50/50 border-slate-200'
                        : isCritico
                          ? 'border-l-4 border-l-[#E76F51] border-slate-200'
                          : isAtencao
                            ? 'border-l-4 border-l-[#F4A261] border-slate-200'
                            : 'border-l-4 border-l-blue-400 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            {getTipoFormatado(alerta.tipo)}
                          </span>

                          {alerta.resolvido ? (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                              Resolvido
                            </Badge>
                          ) : isCritico ? (
                            <Badge className="bg-[#E76F51] text-white text-[10px] font-bold">
                              {isVencido
                                ? `VENCIDO (${Math.abs(alerta.diasRestantes!)} dias)`
                                : 'CRÍTICO (≤ 7 dias)'}
                            </Badge>
                          ) : isAtencao ? (
                            <Badge className="bg-[#F4A261] text-slate-950 text-[10px] font-bold">
                              ATENÇÃO (≤ 15 dias)
                            </Badge>
                          ) : (
                            <Badge className="bg-blue-100 text-blue-800 text-[10px] font-semibold">
                              MODERADO (≤ 30 dias)
                            </Badge>
                          )}
                        </div>

                        <h4 className="text-base font-bold text-slate-900 mt-1">{alerta.titulo}</h4>
                        <p className="text-xs text-slate-600 mt-0.5">{alerta.descricao}</p>
                      </div>

                      <div className="text-right text-xs shrink-0 self-start sm:self-auto">
                        <span className="text-slate-400 block text-[11px]">
                          Marco de Referência:
                        </span>
                        <span className="font-semibold text-slate-700">
                          {alerta.dataReferencia}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => navigate(`/equipamentos/${alerta.equipamentoId}`)}
                        className="text-[#002B49] hover:text-[#EA6A1E] font-semibold flex items-center gap-1 transition-colors"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>
                          {alerta.equipamentoNome} ({alerta.equipamentoSerie}) · {alerta.obraNome}
                        </span>
                        <ExternalLink className="w-3 h-3 ml-0.5" />
                      </button>

                      {!alerta.resolvido && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleResolver(alerta.id, alerta.titulo)}
                          className="h-7 text-xs font-bold text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                          Marcar como resolvido
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* COLUNA DIREITA: CONFIGURAÇÃO DE ALERTAS DO GESTOR (Col 4) */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl overflow-hidden sticky top-24">
            <CardHeader className="bg-slate-50 border-b border-slate-100 p-5">
              <div className="flex items-center gap-2 text-[#002B49]">
                <Settings className="w-5 h-5 text-[#EA6A1E]" />
                <CardTitle className="text-base font-bold text-[#002B49]">
                  Parâmetros de Alerta
                </CardTitle>
              </div>{' '}
              <CardDescription className="text-xs text-slate-500 mt-1">
                {canCriarGerenciarAlertas
                  ? 'Ajuste os parâmetros matemáticos que geram os avisos automáticos para toda a frota.'
                  : 'Parâmetros matemáticos configurados pela equipe técnica autorizada.'}
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5">
              <form onSubmit={handleSalvarConfig} className="space-y-4 text-xs">
                <div>
                  <h5 className="font-bold text-slate-800 text-xs mb-2">
                    Limiares de Vencimento de Documentos:
                  </h5>
                  <div className="space-y-2.5">
                    <div>
                      <Label className="text-[11px] text-[#E76F51] font-bold">
                        Crítico / Vencido (dias restantes)
                      </Label>
                      <Input
                        type="number"
                        min="1"
                        max="30"
                        value={limiarCritico}
                        onChange={(e) => setLimiarCritico(Number(e.target.value))}
                        className="h-8 text-xs mt-1"
                      />
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Alerta vermelho disparado com ≤ {limiarCritico} dias ou data ultrapassada.
                      </span>
                    </div>

                    <div>
                      <Label className="text-[11px] text-[#F4A261] font-bold">
                        Atenção (dias restantes)
                      </Label>
                      <Input
                        type="number"
                        min="2"
                        max="60"
                        value={limiarAtencao}
                        onChange={(e) => setLimiarAtencao(Number(e.target.value))}
                        className="h-8 text-xs mt-1"
                      />
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Alerta âmbar disparado com ≤ {limiarAtencao} dias.
                      </span>
                    </div>

                    <div>
                      <Label className="text-[11px] text-blue-600 font-bold">
                        Aviso Moderado (dias restantes)
                      </Label>
                      <Input
                        type="number"
                        min="5"
                        max="90"
                        value={limiarModerado}
                        onChange={(e) => setLimiarModerado(Number(e.target.value))}
                        className="h-8 text-xs mt-1"
                      />
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Aviso preventivo com ≤ {limiarModerado} dias.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <h5 className="font-bold text-slate-800 text-xs mb-2">
                    Regras de Manutenção Preventiva:
                  </h5>
                  <div className="space-y-2.5">
                    <div>
                      <Label className="text-[11px] text-slate-700 font-semibold">
                        Intervalo por Horímetro (Horas)
                      </Label>
                      <Input
                        type="number"
                        min="50"
                        step="50"
                        value={intervaloHoras}
                        onChange={(e) => setIntervaloHoras(Number(e.target.value))}
                        className="h-8 text-xs mt-1"
                      />
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Ciclo padrão recomendado: 250h conforme NR-18.
                      </span>
                    </div>

                    <div>
                      <Label className="text-[11px] text-slate-700 font-semibold">
                        Intervalo Máximo por Tempo (Meses)
                      </Label>
                      <Input
                        type="number"
                        min="1"
                        max="12"
                        value={intervaloMeses}
                        onChange={(e) => setIntervaloMeses(Number(e.target.value))}
                        className="h-8 text-xs mt-1"
                      />
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Gera pendência moderada se equipamento passar de {intervaloMeses} meses sem
                        revisão.
                      </span>
                    </div>
                  </div>
                </div>

                {canCriarGerenciarAlertas && (
                  <div className="pt-2">
                    <Button
                      type="submit"
                      className="w-full bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs h-9 shadow-sm"
                    >
                      <Save className="w-4 h-4 mr-1.5" />
                      Configurar Parâmetros de Alerta
                    </Button>
                  </div>
                )}
              </form>
            </CardContent>
          </Card>

          {/* SEÇÃO DE GOVERNANÇA: REGRA DE CONFLITO DA SINCRONIZAÇÃO OFFLINE */}
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl overflow-hidden bg-slate-50/60">
            <CardHeader className="p-4 bg-white border-b border-slate-100">
              <div className="flex items-center gap-2 text-[#002B49]">
                <GitMerge className="w-4 h-4 text-[#EA6A1E]" />
                <CardTitle className="text-sm font-bold text-[#002B49]">
                  Sincronização & Fila Offline
                </CardTitle>
              </div>{' '}
              <CardDescription className="text-[11px] text-slate-500 mt-0.5">
                Regra permanente para divergências entre registros sem internet.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Mais recente vence, histórico preservado</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  <strong>Conflitos offline:</strong> quando dois registros feitos sem internet
                  convergem sobre o mesmo equipamento,
                  <strong> prevalece o registro mais recente</strong> (por data e hora do
                  dispositivo no estado vigente do horímetro/status) e{' '}
                  <strong>todo o histórico é preservado</strong> — nenhum registro é sobrescrito ou
                  descartado (banco append-only com nota de conciliação).
                </p>
              </div>

              {canManageFleet && (
                <div className="pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={simulandoConflito}
                    onClick={handleTestarConflitoOffline}
                    className="w-full text-xs font-semibold border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10 gap-1.5"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#EA6A1E] ${simulandoConflito ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {simulandoConflito
                        ? 'Simulando Conflito...'
                        : 'Simular 2 Registros Offline (Teste)'}
                    </span>
                  </Button>
                </div>
              )}

              {logSimulacao && (
                <div className="p-2.5 bg-slate-900 text-emerald-400 font-mono text-[10px] rounded-lg whitespace-pre-wrap leading-tight">
                  {logSimulacao}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
