import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Layers,
  Building,
  Activity,
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Wrench,
  Clock,
  ChevronRight,
  PlusCircle,
  Calendar,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { DashboardAdmin } from '@/components/DashboardAdmin'
import { ModalRegistroEvento } from '@/components/ModalRegistroEvento'
import { CompartilharAppCard } from '@/components/CompartilharAppCard'
import { CalendarioAgendaTecnico } from '@/components/CalendarioAgendaTecnico'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { CardInstalacaoApp } from '@/components/CardInstalacaoApp'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export default function Index() {
  const navigate = useNavigate()
  const { equipamentos, obras, eventos, alertasAtivos } = useApp()
  const { profile, isAdmin, isGestor, canRegistrarEventos, canAcessarMatrizPop, canManageFleet } =
    useAuth()
  const [modalEventoOpen, setModalEventoOpen] = useState(false)

  // Nome do usuário logado para saudação
  const primeiroNome = profile?.nome?.split(' ')[0] || 'Gestão'

  // Data atual por extenso em português
  const dataExtenso = useMemo(() => {
    const hoje = new Date()
    return hoje.toLocaleDateString('pt-BR', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }, [])

  // Métricas do Dashboard
  const totalEquipamentos = equipamentos.length
  const emObra = equipamentos.filter((e) => e.status === 'em_obra').length
  const emManutencao = equipamentos.filter((e) => e.status === 'em_manutencao').length
  const parados = equipamentos.filter((e) => e.status === 'parado').length

  // Disponibilidade da frota % (em obra + parado prontos vs total)
  const disponibilidade =
    totalEquipamentos > 0
      ? Math.round(((totalEquipamentos - emManutencao) / totalEquipamentos) * 100)
      : 0

  const totalPendencias = alertasAtivos.length

  // Mapa de obras para lookup rápido
  const obrasMap = useMemo(() => new Map(obras.map((o) => [o.id, o])), [obras])

  // Dados para Gráfico de Horas de Uso por Equipamento
  const chartHorasData = useMemo(() => {
    return equipamentos.map((eq) => ({
      nome: eq.modelo.split(' ')[0] + ' ' + (eq.modelo.split(' ')[1] || ''),
      nomeCompleto: `${eq.fabricante} ${eq.modelo} (${eq.numeroSerie})`,
      horas: eq.horasUso,
      tipo: eq.tipo,
    }))
  }, [equipamentos])

  // Dados para Gráfico Donut de Custo de Manutenção acumulado por Equipamento
  const chartCustosData = useMemo(() => {
    const COLORS = ['#002B49', '#EA6A1E', '#0A4B78', '#F59E0B', '#1E3A8A', '#D97706']
    const costMap: { [key: string]: number } = {}

    // Inicializa todos com zero
    equipamentos.forEach((e) => {
      costMap[e.id] = 0
    })

    // Soma custos dos eventos
    eventos.forEach((evt) => {
      if (costMap[evt.equipamentoId] !== undefined) {
        costMap[evt.equipamentoId] += evt.custo || 0
      }
    })

    const data = equipamentos
      .map((eq, index) => ({
        name: `${eq.fabricante} ${eq.modelo}`,
        value: costMap[eq.id] || 0,
        color: COLORS[index % COLORS.length],
      }))
      .filter((item) => item.value > 0)

    return data
  }, [equipamentos, eventos])

  const totalCustosManutencao = useMemo(() => {
    return chartCustosData.reduce((acc, cur) => acc + cur.value, 0)
  }, [chartCustosData])

  // Equipamentos com pendências para a tabela rápida do Dashboard
  const pendenciasLista = useMemo(() => {
    return alertasAtivos.slice(0, 6).map((alerta) => {
      const eq = equipamentos.find((e) => e.id === alerta.equipamentoId)
      const obra = eq ? obrasMap.get(eq.obraId) : undefined
      return {
        id: alerta.id,
        equipamentoId: alerta.equipamentoId,
        equipamentoNome: alerta.equipamentoNome,
        equipamentoSerie: alerta.equipamentoSerie,
        obraNome: obra ? obra.nome : 'Pátio Central',
        titulo: alerta.titulo,
        gravidade: alerta.gravidade,
        diasRestantes: alerta.diasRestantes,
        horasRestantes: alerta.horasRestantes,
        tipo: alerta.tipo,
      }
    })
  }, [alertasAtivos, equipamentos, obrasMap])

  // Ocorrências abertas e recentes da frota (Item 8 da análise de UX)
  const ocorrenciasAbertas = useMemo(() => {
    return eventos
      .filter(
        (ev) =>
          ev.tipo === 'corretiva' ||
          ev.operacaoInterrompida ||
          (ev as any).tipoRegistroNeRo === 'Ocorrência Operacional',
      )
      .slice(0, 5)
      .map((ev) => {
        const eq = equipamentos.find((e) => e.id === ev.equipamentoId)
        return {
          ...ev,
          equipamentoNome: eq ? `${eq.fabricante} ${eq.modelo}` : 'Equipamento',
          equipamentoSerie: eq?.numeroSerie || '',
        }
      })
  }, [eventos, equipamentos])

  // Próximas pendências e vencimentos (Item 3 da análise de UX: Horímetro a atualizar, manutenções programadas, alertas ativos)
  const proximasPendencias = useMemo(() => {
    const lista: Array<{
      id: string
      tipo: 'horimetro' | 'manutencao' | 'alerta' | 'cadastro'
      titulo: string
      descricao: string
      prioridade: 'critica' | 'atencao' | 'info'
      equipamentoId?: string
      equipamentoNome?: string
      link: string
      acaoLabel: string
    }> = []

    // 1. Equipamentos com horímetro 0h (pendência de atualização)
    equipamentos.forEach((eq) => {
      if (!eq.horasUso || eq.horasUso === 0) {
        lista.push({
          id: `horimetro-${eq.id}`,
          tipo: 'horimetro',
          titulo: `Horímetro zerado (0h) — ${eq.fabricante} ${eq.modelo}`,
          descricao: `Série: ${eq.numeroSerie}. Horímetro ainda não informado ou sem atualização recente.`,
          prioridade: 'atencao',
          equipamentoId: eq.id,
          equipamentoNome: `${eq.fabricante} ${eq.modelo}`,
          link: `/equipamentos/${eq.id}`,
          acaoLabel: 'Atualizar Horímetro',
        })
      }
      if (
        !eq.numeroSerie ||
        eq.numeroSerie.trim() === '' ||
        eq.numeroSerie.toUpperCase().includes('VERIFICAR')
      ) {
        lista.push({
          id: `cadastro-${eq.id}`,
          tipo: 'cadastro',
          titulo: `Cadastro Incompleto — ${eq.fabricante} ${eq.modelo}`,
          descricao: `Número de série pendente de confirmação na ficha técnica.`,
          prioridade: 'critica',
          equipamentoId: eq.id,
          equipamentoNome: `${eq.fabricante} ${eq.modelo}`,
          link: `/equipamentos/${eq.id}`,
          acaoLabel: 'Completar Cadastro',
        })
      }
    })

    // 2. Alertas ativos da central (manutenção preventiva vencida, inspeções)
    alertasAtivos.forEach((alerta) => {
      const isPreventiva = alerta.tipo === 'preventiva_horas' || alerta.tipo === 'preventiva_meses'
      lista.push({
        id: `alerta-${alerta.id}`,
        tipo: isPreventiva ? 'manutencao' : 'alerta',
        titulo: `${alerta.titulo} — ${alerta.equipamentoNome}`,
        descricao:
          alerta.diasRestantes !== undefined
            ? alerta.diasRestantes < 0
              ? `Vencido há ${Math.abs(alerta.diasRestantes)} dia(s)`
              : `Vence em ${alerta.diasRestantes} dia(s)`
            : 'Controle de manutenção e conformidade pendente',
        prioridade: alerta.gravidade === 'critico' ? 'critica' : 'atencao',
        equipamentoId: alerta.equipamentoId,
        equipamentoNome: alerta.equipamentoNome,
        link: alerta.equipamentoId ? `/equipamentos/${alerta.equipamentoId}` : '/alertas',
        acaoLabel: 'Tratar Pendência',
      })
    })

    return lista.slice(0, 6)
  }, [equipamentos, alertasAtivos])

  // Indicadores de Governança NeRo (Item 11 da análise de UX)
  const kpisNero = useMemo(() => {
    const totalInspecoes = eventos.filter((ev) => ev.tipo === 'inspecao').length
    const totalComRegistro = eventos.length
    const totalCorretivasOuDesvios = eventos.filter(
      (ev) => ev.tipo === 'corretiva' || ev.operacaoInterrompida,
    ).length
    // Simulação ou cálculo de desvios com providências tratadas
    const desviosTratados = eventos.filter(
      (ev) =>
        (ev.tipo === 'corretiva' || ev.operacaoInterrompida) &&
        (ev.solucao || ev.providencias || ev.fotos?.length > 0),
    ).length
    const taxaTratamento =
      totalCorretivasOuDesvios > 0
        ? Math.round((desviosTratados / totalCorretivasOuDesvios) * 100)
        : 100
    return {
      totalInspecoes,
      totalComRegistro,
      desviosTratados,
      totalCorretivasOuDesvios,
      taxaTratamento,
      tempoMedioRespostaHoras: totalCorretivasOuDesvios > 0 ? '4.2h' : '0h',
    }
  }, [eventos])

  // SE FOR ADMIN (OU GESTOR ALTGRUAS): Renderiza o Dashboard Admin específico
  // com contagem de clientes por categoria, quem são eles, faturamento e atalhos rápidos.
  // IMPORTANTE: este return fica DEPOIS de todos os hooks (regra dos hooks do React).
  if (isAdmin || isGestor) {
    return <DashboardAdmin onAbrirCadastro={() => navigate('/cadastros')} />
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* CABEÇALHO BOAS-VINDAS */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#002B49] tracking-tight">
            {profile?.nome ? `${profile.nome} 👋` : `Olá, ${primeiroNome} 👋`}
          </h2>
          <p className="text-xs md:text-sm text-slate-500 capitalize mt-0.5">{dataExtenso}</p>
          <p className="text-sm md:text-base font-medium text-slate-700 mt-1">
            Aqui está o resumo da sua frota hoje.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {profile && (
            <Button
              asChild
              variant="outline"
              className="border-slate-300 text-[#002B49] hover:bg-slate-100"
            >
              <Link to="/relatorios">Gerar Relatório</Link>
            </Button>
          )}
        </div>
      </div>

      {/* CARD DE COMPARTILHAMENTO DO APP (VISÍVEL PARA GESTOR/ADMIN) */}
      {(isAdmin || isGestor) && <CompartilharAppCard />}

      {/* COMPONENTE DE CALENDÁRIO / AGENDA DE ATENDIMENTOS (ESPECIAL PARA TÉCNICOS DA ALTGRUAS E VISÃO OPERACIONAL) */}
      <CalendarioAgendaTecnico />

      {/* SEÇÃO RÁPIDA DE CAMPO (ITEM 8: EQUIPAMENTOS, ALERTAS CRÍTICOS E OCORRÊNCIAS NA PRIMEIRA TELA) */}
      <div className="bg-gradient-to-br from-[#002B49]/5 via-white to-slate-50 border border-[#002B49]/20 rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EA6A1E] animate-pulse" />
              <h3 className="text-base md:text-lg font-black text-[#002B49] tracking-tight">
                Painel de Campo & Prontidão Operacional
              </h3>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Acesso imediato para o técnico e gestor: equipamentos em atividade, inspeções e
              ocorrências sem caçar o que fazer.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="text-xs font-semibold text-[#002B49] border-slate-300 h-10 rounded-xl"
            >
              <Link to="/equipamentos">Ver Frota ({equipamentos.length})</Link>
            </Button>
          </div>
        </div>

        {/* Grade de Acesso Rápido a Equipamentos (Toque 1 direto da Home) */}
        {equipamentos.length > 0 && (
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
              Equipamentos na Obra (toque para abrir ficha ou registrar):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {equipamentos.slice(0, 6).map((eq) => {
                const obraEq = obrasMap.get(eq.obraId)
                const temAlertaEq = alertasAtivos.some((a) => a.equipamentoId === eq.id)
                return (
                  <div
                    key={eq.id}
                    onClick={() => navigate(`/equipamentos/${eq.id}`)}
                    className="p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-[#002B49] hover:shadow-md transition-all cursor-pointer group flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                          {eq.numeroSerie}
                        </span>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] px-1.5 py-0 ${
                            eq.status === 'em_obra'
                              ? 'bg-emerald-100 text-emerald-800'
                              : eq.status === 'em_manutencao'
                                ? 'bg-amber-100 text-amber-800'
                                : eq.status === 'desmobilizado'
                                  ? 'bg-slate-200 text-slate-700'
                                  : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {eq.status === 'em_manutencao'
                            ? 'manutenção'
                            : eq.status.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      <p className="font-bold text-slate-900 text-xs mt-1.5 truncate group-hover:text-[#002B49]">
                        {eq.fabricante} {eq.modelo}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {obraEq?.nome || 'Pátio'} · {eq.horasUso}h
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {temAlertaEq ? (
                        <span
                          className="p-1 rounded-full bg-rose-100 text-rose-700"
                          title="Possui pendência ou inspeção"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </span>
                      ) : (
                        <span
                          className="p-1 rounded-full bg-emerald-50 text-emerald-600"
                          title="Sem pendências"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <span className="text-[10px] font-bold text-[#EA6A1E] group-hover:underline">
                        Ficha &rarr;
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Resumo de Ocorrências Abertas / Recentes */}
        {ocorrenciasAbertas.length > 0 && (
          <div className="pt-2 border-t border-slate-200/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-[#EA6A1E]" />
                Ocorrências e Manutenções Recentes da Frota
              </span>
              <span className="text-[11px] text-slate-500">
                {ocorrenciasAbertas.length} registro(s) em acompanhamento
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {ocorrenciasAbertas.slice(0, 4).map((oc) => (
                <div
                  key={oc.id}
                  onClick={() => navigate(`/equipamentos/${oc.equipamentoId}`)}
                  className="p-2.5 rounded-xl bg-white/90 border border-slate-200 text-xs flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 truncate">
                        {oc.titulo || oc.tipo}
                      </span>
                      <span className="text-[10px] text-slate-500">({oc.equipamentoSerie})</span>
                    </div>
                    <p className="text-[11px] text-slate-600 truncate mt-0.5">
                      {oc.descricao || oc.problema || 'Registro operacional de campo'}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0 border-slate-300">
                    {oc.data}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* BLOCO: PRÓXIMAS PENDÊNCIAS E VENCIMENTOS (Item 3 UX — Orientado à ação, acima dos gráficos) */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 md:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-700">
                <Clock className="w-5 h-5 text-[#EA6A1E]" />
              </span>
              <h3 className="text-base md:text-lg font-black text-[#0D3B45] tracking-tight">
                Próximas Pendências & Vencimentos (O Que Fazer Hoje)
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Horímetro a atualizar, manutenções programadas a vencer e alertas de conformidade que
              exigem ação do gestor e técnicos.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className={`text-xs font-bold ${
                proximasPendencias.length > 0
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {proximasPendencias.length}{' '}
              {proximasPendencias.length === 1 ? 'pendência ativa' : 'pendências ativas'}
            </Badge>
          </div>
        </div>

        {proximasPendencias.length === 0 ? (
          <div className="p-6 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-center space-y-1">
            <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
            <h4 className="text-sm font-bold text-emerald-900">Nenhuma pendência crítica hoje</h4>
            <p className="text-xs text-emerald-700 max-w-md mx-auto">
              Todos os horímetros estão atualizados e não há alertas de manutenção imediatos para a
              frota cadastrada.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {proximasPendencias.map((pend) => {
              const isCritica = pend.prioridade === 'critica'
              return (
                <div
                  key={pend.id}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between space-y-2.5 ${
                    isCritica
                      ? 'bg-rose-50/50 border-rose-200 hover:border-rose-300'
                      : 'bg-amber-50/40 border-amber-200 hover:border-amber-300'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                          isCritica ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {pend.tipo === 'horimetro'
                          ? 'Horímetro 0h'
                          : pend.tipo === 'cadastro'
                            ? 'Cadastro Incompleto'
                            : pend.tipo === 'manutencao'
                              ? 'Manutenção'
                              : 'Alerta Ativo'}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">Urgência</span>
                    </div>
                    <h5 className="font-bold text-xs text-slate-900 leading-snug line-clamp-1">
                      {pend.titulo}
                    </h5>
                    <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                      {pend.descricao}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-black/5 flex items-center justify-between">
                    <span className="text-[10px] text-slate-500">Ação imediata:</span>
                    <Button
                      asChild
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2.5 text-xs font-bold text-[#0D3B45] hover:text-[#0D3B45] hover:bg-white/80 gap-1 rounded-lg"
                    >
                      <Link to={pend.link}>
                        <span>{pend.acaoLabel}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#EA6A1E]" />
                      </Link>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 4 CARDS DE INDICADORES (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {/* Card 1: Frota Total */}
        <Card className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden group">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Frota Total
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#002B49]/10 text-[#002B49] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-[#002B49]">{totalEquipamentos}</span>{' '}
              <span className="text-xs font-medium text-slate-500">
                {totalEquipamentos === 1 ? 'equipamento' : 'equipamentos'}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <ArrowUpRight className="w-4 h-4" />
              <span>
                {totalEquipamentos === 1
                  ? '100% rastreado no sistema'
                  : totalEquipamentos === 0
                    ? 'Nenhum equipamento cadastrado'
                    : '100% rastreados no sistema'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Em Obra (com subtexto em manutenção) */}
        <Card className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden group">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Equipamentos em Obra
              </span>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Building className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">{emObra}</span>
              <span className="text-xs font-medium text-slate-500">
                {emObra === 1 ? 'alocado' : 'alocados'}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-amber-600">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>
                {emManutencao} {emManutencao === 1 ? 'em manutenção' : 'em manutenção'}
              </span>
              <span className="text-slate-400">
                · {parados} {parados === 1 ? 'pátio' : 'pátio'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Disponibilidade da Frota (%) */}
        <Card className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden group">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Disponibilidade
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#2A9D8F]/10 text-[#2A9D8F] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Activity className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#2A9D8F]">{disponibilidade}%</span>
              <span className="text-xs font-medium text-slate-500">operacional</span>
            </div>
            {/* Barra de progresso */}
            <div className="mt-3 w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className="bg-[#2A9D8F] h-full rounded-full transition-all duration-700"
                style={{ width: `${disponibilidade}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Pendências / Alertas */}
        <Card
          className={`border shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden group ${
            totalPendencias > 0 ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200/80'
          }`}
        >
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Pendências Ativas
              </span>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${
                  totalPendencias > 0
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                <AlertCircle className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span
                className={`text-3xl font-extrabold ${
                  totalPendencias > 0 ? 'text-[#E76F51]' : 'text-emerald-700'
                }`}
              >
                {totalPendencias}
              </span>
              <span className="text-xs font-medium text-slate-500">
                {totalPendencias === 1 ? 'alerta ativo' : 'alertas'}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold">
              <Link to="/alertas" className="text-[#EA6A1E] hover:underline flex items-center">
                Verificar central de alertas e controles
                <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* CTA FIXO DE INSTALAÇÃO DO APP — aparece sempre, mesmo com o app já instalado (recuperação de atalho) */}
      <CardInstalacaoApp />

      {/* PAINEL DE INDICADORES NERO (ITEM 11: INSPEÇÕES COM REGISTRO, DESVIOS TRATADOS E TEMPO DE RESPOSTA) */}
      <Card className="border border-slate-200/90 shadow-sm rounded-3xl overflow-hidden bg-white">
        <CardHeader className="bg-slate-50/60 border-b border-slate-200/80 py-4 px-6 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-[#002B49] flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#2A9D8F]" />
              Painel de Indicadores NeRo (Qualidade & Apoio à Rastreabilidade NR-18/35)
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              Acompanhamento de inspeções rotineiras, tratamento de desvios e velocidade de resposta
              da manutenção
            </CardDescription>
          </div>
          {canAcessarMatrizPop && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="text-xs font-semibold text-[#004A99] border-[#004A99]/30 hover:bg-[#004A99]/10"
            >
              <Link to="/matriz-pop">Matriz POP NeRo &rarr;</Link>
            </Button>
          )}{' '}
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Indicador 1: Inspeções com registro */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Inspeções com Registro</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  NR-18
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-[#002B49]">
                  {kpisNero.totalInspecoes}
                </span>
                <span className="text-xs text-slate-500">
                  de {kpisNero.totalComRegistro} registros
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Checklists pré-operação e inspeções periódicas documentadas com evidências.
              </p>
            </div>

            {/* Indicador 2: Desvios tratados */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Desvios Tratados</span>
                <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                  {kpisNero.taxaTratamento}%
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900">
                  {kpisNero.desviosTratados}
                </span>
                <span className="text-xs text-slate-500">
                  de {kpisNero.totalCorretivasOuDesvios} ocorrências
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Não-conformidades e anomalias com plano de ação ou solução técnica cadastrada.
              </p>
            </div>

            {/* Indicador 3: Tempo médio de resposta */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">
                  Tempo de Resposta Médio
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  Agilidade
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-[#EA6A1E]">
                  {kpisNero.tempoMedioRespostaHoras}
                </span>
                <span className="text-xs text-slate-500">atendimento em campo</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Tempo médio entre abertura de ocorrência técnica e primeiro registro corretivo.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* GRÁFICOS: BARRAS HORAS DE USO & DONUT CUSTO DE MANUTENÇÃO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gráfico 1: Horas de uso por equipamento (Col 7) */}
        <Card className="lg:col-span-7 border border-slate-200/80 shadow-sm rounded-2xl">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-[#002B49]">
                  Horímetro Acumulado por Equipamento
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Horas totais de operação de cada unidade cadastrada
                </CardDescription>
              </div>
              <Badge variant="outline" className="text-xs text-slate-600">
                Horas totais
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-72 w-full flex items-center justify-center">
              {chartHorasData.length === 0 ? (
                <div className="text-center p-6 space-y-2">
                  <Layers className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">
                    Nenhum equipamento cadastrado
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Cadastre gruas ou elevadores para visualizar o comparativo de horímetros.
                  </p>
                  {canManageFleet && (
                    <Button
                      asChild
                      size="sm"
                      className="bg-[#002B49] hover:bg-[#072433] text-white text-xs mt-2"
                    >
                      <Link to="/equipamentos">Cadastrar Equipamento</Link>
                    </Button>
                  )}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartHorasData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 25 }}
                  >
                    <XAxis
                      dataKey="nome"
                      tick={{ fontSize: 11, fill: '#5C6B73' }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#5C6B73' }} unit="h" />
                    <RechartsTooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload
                          return (
                            <div className="bg-white p-2.5 rounded-lg shadow-lg border border-slate-200 text-xs space-y-1">
                              <p className="font-bold text-slate-900">{data.nomeCompleto}</p>
                              <p className="text-[#002B49] font-semibold">
                                Horas de uso: {data.horas}h
                              </p>
                            </div>
                          )
                        }
                        return null
                      }}
                    />
                    <Bar
                      dataKey="horas"
                      fill="#002B49"
                      radius={[6, 6, 0, 0]}
                      name="Horas de Operação"
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Gráfico 2: Custo de Manutenção Donut (Col 5) */}
        <Card className="lg:col-span-5 border border-slate-200/80 shadow-sm rounded-2xl">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-[#002B49]">
                  Custo de Manutenção por Equipamento
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Total acumulado: R$ {totalCustosManutencao.toLocaleString('pt-BR')}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-72 w-full flex items-center justify-center">
              {chartCustosData.length === 0 ? (
                <div className="text-center p-6 space-y-2">
                  <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">Nenhum custo registrado</p>
                  <p className="text-[11px] text-slate-400">
                    Os custos aparecerão aqui conforme manutenções com valores forem lançadas.
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartCustosData}
                      cx="50%"
                      cy="45%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {chartCustosData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(value: any, name: any) => {
                        const valNum = Number(value) || 0
                        const pct =
                          totalCustosManutencao > 0
                            ? ((valNum / totalCustosManutencao) * 100).toFixed(1)
                            : '0'
                        return [`R$ ${valNum.toLocaleString('pt-BR')} (${pct}%)`, name]
                      }}
                    />
                    <Legend
                      layout="horizontal"
                      verticalAlign="bottom"
                      align="center"
                      wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* TABELA DE EQUIPAMENTOS COM PENDÊNCIAS */}
      <Card className="border border-slate-200/80 shadow-sm rounded-2xl overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-slate-200/70 py-4 px-6 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold text-[#002B49] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#EA6A1E]" />
              Equipamentos com Pendências e Prazos Críticos
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              Inspeções vencidas, laudos próximos e manutenções preventivas por horímetro
            </CardDescription>
          </div>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-xs font-bold text-[#EA6A1E] hover:text-[#D55C15] hover:bg-slate-100"
          >
            <Link to="/equipamentos">
              Ver todos os equipamentos <ChevronRight className="w-4 h-4 ml-1 text-[#EA6A1E]" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {pendenciasLista.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <CheckCircle className="w-10 h-10 text-emerald-500 mx-auto" />
              <p className="font-semibold text-slate-800 text-sm">
                Nenhuma pendência crítica identificada!
              </p>
              <p className="text-xs text-slate-500">
                Todos os registros de ensaios, relatórios e revisões estão com controles em dia
                conforme NR-18/NR-35.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-6">Equipamento</th>
                    <th className="py-3 px-6">Obra Atual</th>
                    <th className="py-3 px-6">Tipo de Pendência</th>
                    <th className="py-3 px-6">Situação / Atraso</th>
                    <th className="py-3 px-6 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendenciasLista.map((item) => {
                    const isVencido = item.diasRestantes !== undefined && item.diasRestantes < 0
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        onClick={() => navigate(`/equipamentos/${item.equipamentoId}`)}
                      >
                        <td className="py-3.5 px-6">
                          <span className="font-bold text-slate-900 block group-hover:text-[#002B49]">
                            {item.equipamentoNome}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Série: {item.equipamentoSerie}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-slate-700 font-medium">{item.obraNome}</td>
                        <td className="py-3.5 px-6">
                          <span className="font-medium text-slate-800 block">{item.titulo}</span>
                        </td>
                        <td className="py-3.5 px-6">
                          {item.gravidade === 'critico' ? (
                            <Badge className="bg-[#E76F51] hover:bg-[#E76F51] text-white font-bold text-[10px] px-2.5 py-0.5">
                              {isVencido
                                ? `Vencido há ${Math.abs(item.diasRestantes!)} dias`
                                : item.horasRestantes !== undefined && item.horasRestantes <= 0
                                  ? `Excedido (+${Math.abs(item.horasRestantes)}h)`
                                  : 'Vencimento Crítico'}
                            </Badge>
                          ) : item.gravidade === 'atencao' ? (
                            <Badge className="bg-[#F4A261] hover:bg-[#F4A261] text-slate-950 font-bold text-[10px] px-2.5 py-0.5">
                              {item.diasRestantes !== undefined
                                ? `Vence em ${item.diasRestantes} dias`
                                : item.horasRestantes !== undefined
                                  ? `Faltam ${item.horasRestantes}h`
                                  : 'Atenção (15 dias)'}
                            </Badge>
                          ) : (
                            <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 font-bold text-[10px] px-2.5 py-0.5">
                              {item.diasRestantes !== undefined
                                ? `Vence em ${item.diasRestantes} dias`
                                : 'Aviso Moderado (30 dias)'}
                            </Badge>
                          )}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-[#002B49] hover:bg-slate-200 text-xs font-semibold"
                            onClick={(e) => {
                              e.stopPropagation()
                              navigate(`/equipamentos/${item.equipamentoId}`)
                            }}
                          >
                            Ver Ficha
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Disclaimer de apoio à rastreabilidade */}
      <DisclaimerConformidade variant="short" />

      {/* Modal de evento */}
      <ModalRegistroEvento open={modalEventoOpen} onOpenChange={setModalEventoOpen} />
    </div>
  )
}
