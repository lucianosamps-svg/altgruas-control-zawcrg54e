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
import { ModalRegistroEvento } from '@/components/ModalRegistroEvento'
import { CompartilharAppCard } from '@/components/CompartilharAppCard'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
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
  const { profile, isAdmin, isGestor, canRegistrarEventos } = useAuth()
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
    const COLORS = ['#0F4C5C', '#FF8C42', '#2A9D8F', '#F4A261', '#9B5DE5', '#E76F51']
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
    return alertasAtivos.slice(0, 5).map((alerta) => {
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

  return (
    <div className="space-y-8 animate-fade-in">
      {/* CABEÇALHO BOAS-VINDAS */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#0F4C5C] tracking-tight">
            {profile?.nome ? `${profile.nome} 👋` : `Olá, ${primeiroNome} 👋`}
          </h2>
          <p className="text-xs md:text-sm text-slate-500 capitalize mt-0.5">{dataExtenso}</p>
          <p className="text-sm md:text-base font-medium text-slate-700 mt-1">
            Aqui está o resumo da sua frota hoje.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canRegistrarEventos && (
            <Button
              onClick={() => setModalEventoOpen(true)}
              className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold shadow-md hover:shadow-lg transition-all"
            >
              <PlusCircle className="w-4 h-4 mr-2" />
              Registrar Serviço
            </Button>
          )}
          <Button
            asChild
            variant="outline"
            className="border-slate-300 text-[#0F4C5C] hover:bg-slate-100"
          >
            <Link to="/relatorios">Gerar Relatório</Link>
          </Button>
        </div>
      </div>

      {/* CARD DE COMPARTILHAMENTO DO APP (VISÍVEL PARA GESTOR/ADMIN) */}
      {(isAdmin || isGestor) && <CompartilharAppCard />}

      {/* 4 CARDS DE INDICADORES (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {/* Card 1: Frota Total */}
        <Card className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden group">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Frota Total
              </span>
              <div className="w-10 h-10 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center group-hover:scale-110 transition-transform">
                <Layers className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#0F4C5C]">{totalEquipamentos}</span>
              <span className="text-xs font-medium text-slate-500">equipamentos</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
              <ArrowUpRight className="w-4 h-4" />
              <span>100% rastreados no sistema</span>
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
              <span className="text-xs font-medium text-slate-500">alocados</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-amber-600">
              <span className="inline-block w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              <span>{emManutencao} em manutenção</span>
              <span className="text-slate-400">· {parados} pátio</span>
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
              <span className="text-xs font-medium text-slate-500">alertas</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold">
              <Link to="/alertas" className="text-[#FF8C42] hover:underline flex items-center">
                Verificar central de alertas e controles
                <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* GRÁFICOS: BARRAS HORAS DE USO & DONUT CUSTO DE MANUTENÇÃO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Gráfico 1: Horas de uso por equipamento (Col 7) */}
        <Card className="lg:col-span-7 border border-slate-200/80 shadow-sm rounded-2xl">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-[#0F4C5C]">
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
                  <Button
                    asChild
                    size="sm"
                    className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs mt-2"
                  >
                    <Link to="/equipamentos">Cadastrar Equipamento</Link>
                  </Button>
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
                              <p className="text-[#0F4C5C] font-semibold">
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
                      fill="#0F4C5C"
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
                <CardTitle className="text-base font-bold text-[#0F4C5C]">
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
            <CardTitle className="text-base font-bold text-[#0F4C5C] flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#FF8C42]" />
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
            className="text-xs font-bold text-[#FF8C42] hover:text-[#E6782E] hover:bg-slate-100"
          >
            <Link to="/equipamentos">
              Ver todos os equipamentos <ChevronRight className="w-4 h-4 ml-1" />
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
                          <span className="font-bold text-slate-900 block group-hover:text-[#0F4C5C]">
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
                            className="text-[#0F4C5C] hover:bg-slate-200 text-xs font-semibold"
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
