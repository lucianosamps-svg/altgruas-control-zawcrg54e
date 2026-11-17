import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Wrench,
  Truck,
  CheckCircle2,
  AlertCircle,
  Calendar as CalendarIcon,
  Plus,
  RefreshCw,
  ExternalLink,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/use-auth'
import { carregarMinhaAgenda, carregarAgenda } from '@/services/atendimentoService'
import type { Agendamento } from '@/types/atendimento'
import { formatarData, STATUS_AGENDAMENTO_LABEL, PRIORIDADE_LABEL } from '@/types/atendimento'
import {
  ModalEditarAgendamento,
  ModalCancelarAgendamento,
} from '@/components/ModalAcoesAgendamento'
import { carregarObrasParaAgenda, carregarTecnicos } from '@/services/atendimentoService'
import { carregarEquipamentosSimples, type EquipamentoSimples } from '@/services/locacoesService'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreVertical, Pencil, XSquare } from 'lucide-react'
import { toast } from 'sonner'

type ModoVisao = 'dia' | 'semana' | 'mes'

const formatarDataYMD = (d: Date): string => {
  const ano = d.getFullYear()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

const parseDataYMD = (str: string): Date => {
  if (!str) return new Date()
  const [ano, mes, dia] = str.split('-').map(Number)
  if (!ano || !mes || !dia) return new Date(str)
  return new Date(ano, mes - 1, dia)
}

const corStatus = (s: string) => {
  const v = (s || '').toLowerCase()
  if (v === 'finalizado') return 'bg-emerald-100 text-emerald-800 border-emerald-200'
  if (v === 'em atendimento') return 'bg-blue-100 text-blue-800 border-blue-200 animate-pulse'
  if (v === 'em deslocamento') return 'bg-amber-100 text-amber-800 border-amber-200'
  if (v === 'cancelado') return 'bg-rose-100 text-rose-800 border-rose-200'
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

export function CalendarioAgendaTecnico({ tecnicoId }: { tecnicoId?: string }) {
  const navigate = useNavigate()
  const { user, profile, isTecnico, isAdmin, isGestor } = useAuth()
  const [modo, setModo] = useState<ModoVisao>('dia')
  const [dataReferencia, setDataReferencia] = useState<Date>(() => new Date())
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([])
  const [carregando, setCarregando] = useState(true)

  const carregarDados = async () => {
    setCarregando(true)
    try {
      // Se for técnico, busca os dele; se não encontrar ou for admin testando, busca geral.
      // tecnicoId explícito (admin vendo o perfil de um técnico) tem prioridade.
      let items: Agendamento[] = []
      const alvoId = tecnicoId || user?.id
      if (alvoId) {
        items = await carregarMinhaAgenda(alvoId)
      }
      if (items.length === 0) {
        items = await carregarAgenda()
      }
      setAgendamentos(items)
    } catch (err) {
      console.error('Erro ao carregar atendimentos para agenda:', err)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarDados()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, tecnicoId])

  // Ações de manutenção (editar/cancelar) — permitidas a Admin e Gestor
  const podeGerenciar = isAdmin || isGestor
  const [agendamentoEdicao, setAgendamentoEdicao] = useState<Agendamento | null>(null)
  const [agendamentoCancelamento, setAgendamentoCancelamento] = useState<Agendamento | null>(null)
  const [listas, setListas] = useState<{
    obras: Awaited<ReturnType<typeof carregarObrasParaAgenda>>
    tecnicos: Awaited<ReturnType<typeof carregarTecnicos>>
    equipamentos: EquipamentoSimples[]
  }>({ obras: [], tecnicos: [], equipamentos: [] })

  const prepararEdicao = async (ag: Agendamento) => {
    setAgendamentoEdicao(ag)
    if (listas.obras.length === 0) {
      try {
        const [obrasLista, tecnicosLista, equipamentosLista] = await Promise.all([
          carregarObrasParaAgenda(),
          carregarTecnicos(),
          carregarEquipamentosSimples(),
        ])
        setListas({ obras: obrasLista, tecnicos: tecnicosLista, equipamentos: equipamentosLista })
      } catch {
        // O modal ainda abre com o que já existe em memória.
      }
    }
  }

  // Reflete no calendário o resultado real do banco, sem dado fantasma.
  const aplicarAtualizacao = (atualizado: Agendamento) => {
    setAgendamentos((prev) => prev.map((a) => (a.id === atualizado.id ? atualizado : a)))
    setAgendamentoEdicao(null)
    setAgendamentoCancelamento(null)
    if ((atualizado.status || '').toLowerCase() === 'cancelado') {
      toast.success('Agendamento cancelado — a agenda já foi atualizada.')
    }
  }

  // Navegação de datas
  const avancar = () => {
    setDataReferencia((prev) => {
      const proxima = new Date(prev)
      if (modo === 'dia') proxima.setDate(prev.getDate() + 1)
      else if (modo === 'semana') proxima.setDate(prev.getDate() + 7)
      else proxima.setMonth(prev.getMonth() + 1)
      return proxima
    })
  }

  const voltar = () => {
    setDataReferencia((prev) => {
      const anterior = new Date(prev)
      if (modo === 'dia') anterior.setDate(prev.getDate() - 1)
      else if (modo === 'semana') anterior.setDate(prev.getDate() - 7)
      else anterior.setMonth(prev.getMonth() - 1)
      return anterior
    })
  }

  const irParaHoje = () => {
    setDataReferencia(new Date())
  }

  // Período visível calculado
  const dataHojeStr = useMemo(() => formatarDataYMD(new Date()), [])
  const dataRefStr = useMemo(() => formatarDataYMD(dataReferencia), [dataReferencia])

  // Dias da semana atual (segunda a domingo)
  const diasSemana = useMemo(() => {
    const d = new Date(dataReferencia)
    const diaSemana = d.getDay() // 0 = dom, 1 = seg ...
    // Queremos começar na segunda (offset: seg=0, ter=1 ... dom=6)
    const diffParaSegunda = (diaSemana + 6) % 7
    const segunda = new Date(d)
    segunda.setDate(d.getDate() - diffParaSegunda)

    const dias: { data: Date; ymd: string; label: string; diaNumero: number }[] = []
    for (let i = 0; i < 7; i++) {
      const cur = new Date(segunda)
      cur.setDate(segunda.getDate() + i)
      const nomes = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
      dias.push({
        data: cur,
        ymd: formatarDataYMD(cur),
        label: nomes[i],
        diaNumero: cur.getDate(),
      })
    }
    return dias
  }, [dataReferencia])

  // Matriz do mês atual (grid 7 colunas)
  const diasMes = useMemo(() => {
    const ano = dataReferencia.getFullYear()
    const mes = dataReferencia.getMonth()
    const primeiroDia = new Date(ano, mes, 1)
    const ultimoDia = new Date(ano, mes + 1, 0)
    const totalDias = ultimoDia.getDate()

    // Dia da semana do 1º dia (seg=0 ... dom=6)
    const inicioOffset = (primeiroDia.getDay() + 6) % 7

    const lista: { ymd: string; diaNumero: number; mesAtual: boolean }[] = []

    // Dias do mês anterior para completar o grid
    const mesAnteriorUltimo = new Date(ano, mes, 0).getDate()
    for (let i = inicioOffset - 1; i >= 0; i--) {
      const num = mesAnteriorUltimo - i
      const d = new Date(ano, mes - 1, num)
      lista.push({ ymd: formatarDataYMD(d), diaNumero: num, mesAtual: false })
    }

    // Dias do mês atual
    for (let d = 1; d <= totalDias; d++) {
      const cur = new Date(ano, mes, d)
      lista.push({ ymd: formatarDataYMD(cur), diaNumero: d, mesAtual: true })
    }

    // Completar até múltiplo de 7 (fim do grid)
    const restantes = (7 - (lista.length % 7)) % 7
    for (let i = 1; i <= restantes; i++) {
      const d = new Date(ano, mes + 1, i)
      lista.push({ ymd: formatarDataYMD(d), diaNumero: i, mesAtual: false })
    }

    return lista
  }, [dataReferencia])

  // Agrupamento de agendamentos por data YMD
  const mapaPorData = useMemo(() => {
    const map = new Map<string, Agendamento[]>()
    for (const ag of agendamentos) {
      const chave = ag.data ? ag.data.substring(0, 10) : ''
      if (!chave) continue
      const lista = map.get(chave) || []
      lista.push(ag)
      map.set(chave, lista)
    }
    // Ordena por horário dentro de cada dia
    map.forEach((lista) => {
      lista.sort((a, b) => (a.horario || '').localeCompare(b.horario || ''))
    })
    return map
  }, [agendamentos])

  // Itens do dia selecionado
  const itensDia = useMemo(() => {
    return mapaPorData.get(dataRefStr) || []
  }, [mapaPorData, dataRefStr])

  // Título do cabeçalho conforme o modo
  const tituloPeriodo = useMemo(() => {
    const meses = [
      'Janeiro',
      'Fevereiro',
      'Março',
      'Abril',
      'Maio',
      'Junho',
      'Julho',
      'Agosto',
      'Setembro',
      'Outubro',
      'Novembro',
      'Dezembro',
    ]
    if (modo === 'dia') {
      const d = dataReferencia
      const diaSemana = [
        'Domingo',
        'Segunda-feira',
        'Terça-feira',
        'Quarta-feira',
        'Quinta-feira',
        'Sexta-feira',
        'Sábado',
      ][d.getDay()]
      return `${diaSemana}, ${d.getDate()} de ${meses[d.getMonth()]} de ${d.getFullYear()}`
    }
    if (modo === 'semana') {
      const d1 = diasSemana[0].data
      const d2 = diasSemana[6].data
      if (d1.getMonth() === d2.getMonth()) {
        return `${d1.getDate()} a ${d2.getDate()} de ${meses[d1.getMonth()]} de ${d1.getFullYear()}`
      }
      return `${d1.getDate()} de ${meses[d1.getMonth()]} a ${d2.getDate()} de ${meses[d2.getMonth()]} de ${d2.getFullYear()}`
    }
    return `${meses[dataReferencia.getMonth()]} de ${dataReferencia.getFullYear()}`
  }, [modo, dataReferencia, diasSemana])

  return (
    <Card className="border border-slate-200/90 shadow-sm rounded-3xl overflow-hidden bg-white">
      {/* Cabeçalho do Card */}
      <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-blue-50/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#004A99] text-white flex items-center justify-center shadow-sm shrink-0">
              <CalendarDays className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base sm:text-lg font-black text-[#002B49] tracking-tight">
                  Minha Agenda de Atendimentos
                </CardTitle>
                <Badge
                  variant="secondary"
                  className="text-[10px] bg-blue-100 text-blue-900 font-bold"
                >
                  Técnico
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Serviços, manutenções e chamados agendados por obra e equipamento
              </p>
            </div>
          </div>

          {/* Alternância DIA / SEMANA / MÊS + Botão Hoje */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-slate-100 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => setModo('dia')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                modo === 'dia'
                  ? 'bg-white text-[#004A99] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dia
            </button>
            <button
              type="button"
              onClick={() => setModo('semana')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                modo === 'semana'
                  ? 'bg-white text-[#004A99] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semana
            </button>
            <button
              type="button"
              onClick={() => setModo('mes')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all ${
                modo === 'mes'
                  ? 'bg-white text-[#004A99] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Mês
            </button>
          </div>
        </div>

        {/* Barra de Navegação de Datas */}
        <div className="flex items-center justify-between pt-3 gap-2">
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              onClick={voltar}
              className="h-8 w-8 rounded-xl border-slate-200"
              title="Período anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={avancar}
              className="h-8 w-8 rounded-xl border-slate-200"
              title="Próximo período"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={irParaHoje}
              className="h-8 px-2.5 text-xs font-bold text-[#004A99] hover:bg-blue-50 rounded-xl"
            >
              Hoje
            </Button>
          </div>

          <span className="text-xs sm:text-sm font-bold text-slate-800 text-right truncate">
            {tituloPeriodo}
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        {/* ======================= MODO DIA ======================= */}
        {modo === 'dia' && (
          <div className="space-y-3">
            {carregando ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Carregando atendimentos...
              </div>
            ) : itensDia.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200 space-y-2">
                <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">
                  Nenhum atendimento agendado para este dia
                </p>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  Quando uma ordem de serviço ou manutenção for designada para você, ela aparecerá
                  aqui com o horário, a obra e o equipamento.
                </p>
                <div className="pt-2">
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="text-xs font-bold text-[#004A99] border-slate-300 rounded-xl"
                  >
                    <Link to="/atendimentos">Ver todos os atendimentos</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {itensDia.map((ag) => {
                  const finalizado = (ag.status || '').toLowerCase() === 'finalizado'
                  return (
                    <div
                      key={ag.id}
                      onClick={() => navigate(`/atendimentos/${ag.id}`)}
                      className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/90 hover:border-[#004A99] hover:shadow-md transition-all cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-blue-50 text-[#004A99] border border-blue-200">
                            {ag.horario || '08:30'}
                          </span>
                          <Badge className={`text-[10px] font-bold ${corStatus(ag.status)}`}>
                            {ag.status || 'Agendado'}
                          </Badge>
                          {ag.prioridade && ag.prioridade !== 'normal' && (
                            <Badge
                              variant="secondary"
                              className={`text-[10px] ${
                                ag.prioridade === 'urgente'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-500 text-white'
                              }`}
                            >
                              {PRIORIDADE_LABEL[ag.prioridade] || ag.prioridade}
                            </Badge>
                          )}
                          <span className="text-[11px] text-slate-400 font-mono">{ag.codigo}</span>
                        </div>

                        <h4 className="font-bold text-sm text-slate-900 group-hover:text-[#004A99] transition-colors truncate">
                          {ag.tipoServico || 'Atendimento Técnico em Campo'}
                        </h4>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          {ag.obraNome && (
                            <span className="flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#F48024] shrink-0" />
                              <strong className="text-slate-800">{ag.obraNome}</strong>
                              {ag.obraEndereco && (
                                <span className="text-slate-500 hidden sm:inline">
                                  — {ag.obraEndereco}
                                </span>
                              )}
                            </span>
                          )}
                          {ag.equipamentoCodigo && (
                            <span className="flex items-center gap-1">
                              <Wrench className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span className="font-medium text-slate-700">
                                {ag.equipamentoCodigo}
                              </span>
                            </span>
                          )}
                        </div>

                        {ag.obraEndereco && (
                          <p className="text-[11px] text-slate-500 sm:hidden truncate">
                            {ag.obraEndereco}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        {ag.checkin?.hora && (
                          <div className="text-[10px] text-slate-500 text-left sm:text-right">
                            <div>início: {ag.checkin.hora}</div>
                            {ag.checkout?.hora && <div>fim: {ag.checkout.hora}</div>}
                          </div>
                        )}
                        {podeGerenciar && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 rounded-xl border-slate-200 shrink-0"
                                title="Ações do agendamento"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem onClick={() => prepararEdicao(ag)}>
                                <Pencil className="w-4 h-4 mr-2" /> Editar agendamento
                              </DropdownMenuItem>
                              {!finalizado && (
                                <DropdownMenuItem
                                  onClick={() => setAgendamentoCancelamento(ag)}
                                  className="text-red-600 focus:text-red-700"
                                >
                                  <XSquare className="w-4 h-4 mr-2" /> Cancelar agendamento
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                        <Button
                          size="sm"
                          variant={finalizado ? 'outline' : 'default'}
                          className={`h-8 px-3 rounded-xl text-xs font-bold gap-1 ${
                            finalizado
                              ? 'border-slate-300 text-slate-700'
                              : 'bg-[#F48024] hover:bg-[#E06F16] text-white'
                          }`}
                        >
                          <span>{finalizado ? 'Ver Relatório' : 'Abrir Atendimento'}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================= MODO SEMANA ======================= */}
        {modo === 'semana' && (
          <div className="space-y-3">
            {/* Header da semana: botões rápidos para focar em um dia */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {diasSemana.map((d) => {
                const itens = mapaPorData.get(d.ymd) || []
                const isHoje = d.ymd === dataHojeStr
                const isSelecionado = d.ymd === dataRefStr

                return (
                  <button
                    key={d.ymd}
                    type="button"
                    onClick={() => setDataReferencia(new Date(d.data))}
                    className={`p-2 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                      isSelecionado
                        ? 'bg-[#004A99] text-white border-[#004A99] shadow-sm'
                        : isHoje
                          ? 'bg-blue-50/70 border-blue-300 text-blue-950 font-bold'
                          : 'bg-white border-slate-200/80 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold tracking-wider">
                      {d.label}
                    </span>
                    <span className="text-sm sm:text-base font-extrabold">{d.diaNumero}</span>
                    {itens.length > 0 ? (
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded-full font-black ${
                          isSelecionado ? 'bg-white/20 text-white' : 'bg-[#F48024] text-white'
                        }`}
                      >
                        {itens.length}
                      </span>
                    ) : (
                      <span className="text-[9px] opacity-30">—</span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Lista dos atendimentos do dia selecionado na semana */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700">
                  Compromissos para {diasSemana.find((d) => d.ymd === dataRefStr)?.label},{' '}
                  {parseDataYMD(dataRefStr).toLocaleDateString('pt-BR')}:
                </span>
                <span className="text-[11px] text-slate-500">{itensDia.length} atendimento(s)</span>
              </div>

              {itensDia.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-slate-50 text-xs text-slate-500 border border-dashed border-slate-200">
                  Nenhum compromisso agendado para este dia da semana.
                </div>
              ) : (
                <div className="space-y-2">
                  {itensDia.map((ag) => (
                    <div
                      key={ag.id}
                      onClick={() => navigate(`/atendimentos/${ag.id}`)}
                      className="p-3 rounded-2xl bg-white border border-slate-200 hover:border-[#004A99] hover:shadow-sm transition-all cursor-pointer flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-[#004A99]">
                            {ag.horario || '08:30'}
                          </span>
                          <span className="font-bold text-slate-900 truncate">
                            {ag.tipoServico}
                          </span>
                          <Badge className={`text-[9px] py-0 px-1.5 ${corStatus(ag.status)}`}>
                            {ag.status}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {ag.obraNome} {ag.equipamentoCodigo ? `· ${ag.equipamentoCodigo}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {podeGerenciar && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 rounded-lg"
                                title="Ações do agendamento"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem onClick={() => prepararEdicao(ag)}>
                                <Pencil className="w-4 h-4 mr-2" /> Editar agendamento
                              </DropdownMenuItem>
                              {(ag.status || '').toLowerCase() !== 'finalizado' && (
                                <DropdownMenuItem
                                  onClick={() => setAgendamentoCancelamento(ag)}
                                  className="text-red-600 focus:text-red-700"
                                >
                                  <XSquare className="w-4 h-4 mr-2" /> Cancelar agendamento
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                        <span className="text-[11px] font-bold text-[#F48024] shrink-0">
                          Abrir &rarr;
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================= MODO MÊS ======================= */}
        {modo === 'mes' && (
          <div className="space-y-3">
            {/* Cabeçalho dos dias da semana (Seg..Dom) */}
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400 uppercase tracking-wider pb-1">
              <span>Seg</span>
              <span>Ter</span>
              <span>Qua</span>
              <span>Qui</span>
              <span>Sex</span>
              <span>Sáb</span>
              <span>Dom</span>
            </div>

            {/* Grid do mês */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {diasMes.map((cell, idx) => {
                const itens = mapaPorData.get(cell.ymd) || []
                const isHoje = cell.ymd === dataHojeStr
                const isSelecionado = cell.ymd === dataRefStr

                return (
                  <button
                    key={`${cell.ymd}-${idx}`}
                    type="button"
                    onClick={() => {
                      setDataReferencia(parseDataYMD(cell.ymd))
                    }}
                    className={`min-h-[56px] sm:min-h-[68px] p-1.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                      isSelecionado
                        ? 'bg-[#004A99] text-white border-[#004A99] shadow-sm'
                        : isHoje
                          ? 'bg-blue-50/80 border-blue-400 text-blue-950 font-bold'
                          : cell.mesAtual
                            ? 'bg-white border-slate-200/80 hover:bg-slate-50 text-slate-800'
                            : 'bg-slate-50/50 border-slate-100 text-slate-300'
                    }`}
                  >
                    <span className="text-xs font-bold leading-none">{cell.diaNumero}</span>

                    {itens.length > 0 && (
                      <div className="mt-1 flex flex-col gap-0.5 w-full">
                        <span
                          className={`text-[9px] px-1 py-0.5 rounded font-bold truncate text-center ${
                            isSelecionado
                              ? 'bg-white/20 text-white'
                              : 'bg-orange-100 text-[#EA6A1E]'
                          }`}
                        >
                          {itens.length} {itens.length === 1 ? 'sv' : 'svs'}
                        </span>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Detalhe do dia selecionado sob o grid do mês */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700">
                  Atendimentos em {parseDataYMD(dataRefStr).toLocaleDateString('pt-BR')}:
                </span>
                <span className="text-[11px] text-slate-500">{itensDia.length} agendamento(s)</span>
              </div>

              {itensDia.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  Nenhum atendimento na data selecionada. Toque em outro dia no calendário acima.
                </p>
              ) : (
                <div className="space-y-2">
                  {itensDia.map((ag) => (
                    <div
                      key={ag.id}
                      onClick={() => navigate(`/atendimentos/${ag.id}`)}
                      className="p-2.5 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[#004A99]">{ag.horario}</span>
                          <span className="font-bold text-slate-900 truncate">
                            {ag.tipoServico}
                          </span>
                          <Badge className={`text-[9px] py-0 px-1.5 ${corStatus(ag.status)}`}>
                            {ag.status}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {ag.obraNome} · {ag.equipamentoCodigo || 'Sem equipamento'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {podeGerenciar && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7 rounded-lg"
                                title="Ações do agendamento"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem onClick={() => prepararEdicao(ag)}>
                                <Pencil className="w-4 h-4 mr-2" /> Editar agendamento
                              </DropdownMenuItem>
                              {(ag.status || '').toLowerCase() !== 'finalizado' && (
                                <DropdownMenuItem
                                  onClick={() => setAgendamentoCancelamento(ag)}
                                  className="text-red-600 focus:text-red-700"
                                >
                                  <XSquare className="w-4 h-4 mr-2" /> Cancelar agendamento
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                        <span className="text-[11px] font-bold text-[#F48024]">Abrir &rarr;</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>

      {/* Ações de manutenção do agendamento (Admin/Gestor) */}
      <ModalEditarAgendamento
        agendamento={agendamentoEdicao}
        listas={listas}
        onClose={() => setAgendamentoEdicao(null)}
        onSalvo={aplicarAtualizacao}
      />
      <ModalCancelarAgendamento
        agendamento={agendamentoCancelamento}
        onClose={() => setAgendamentoCancelamento(null)}
        onConfirmado={aplicarAtualizacao}
      />
    </Card>
  )
}
