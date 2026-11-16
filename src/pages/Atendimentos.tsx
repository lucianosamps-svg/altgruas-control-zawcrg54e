import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import {
  carregarAgenda,
  criarAgendamento,
  carregarObrasParaAgenda,
  carregarTecnicos,
  type ObraParaAgenda,
  type TecnicoParaAgenda,
} from '@/services/atendimentoService'
import {
  ModalEditarAgendamento,
  ModalCancelarAgendamento,
  ModalExcluirAgendamento,
} from '@/components/ModalAcoesAgendamento'
import SeletorTecnicosEquipes from '@/components/SeletorTecnicosEquipes'
import { useAuth } from '@/hooks/use-auth'
import { carregarEquipamentosSimples, type EquipamentoSimples } from '@/services/locacoesService'
import type { Agendamento, PrioridadeAgendamento } from '@/types/atendimento'
import {
  STATUS_AGENDAMENTO_LABEL,
  PRIORIDADE_LABEL,
  TIPOS_SERVICO_CAMPO,
  dataHoje,
  formatarData,
} from '@/types/atendimento'
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  Truck,
  Wrench,
  XCircle,
  XSquare,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const corStatus = (s: string) => {
  const v = (s || '').toLowerCase()
  if (v === 'finalizado') return 'bg-green-100 text-green-800 border-green-200'
  if (v === 'em atendimento') return 'bg-blue-100 text-blue-800 border-blue-200'
  if (v === 'em deslocamento') return 'bg-amber-100 text-amber-800 border-amber-200'
  if (v === 'cancelado') return 'bg-red-100 text-red-800 border-red-200'
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

const corPrioridade = (p: string) => {
  if (p === 'urgente') return 'bg-red-600 text-white'
  if (p === 'alta') return 'bg-orange-500 text-white'
  if (p === 'baixa') return 'bg-slate-200 text-slate-700'
  return 'bg-slate-100 text-slate-600'
}

export default function Atendimentos() {
  const { isAdmin, isGestor } = useAuth()
  const [agenda, setAgenda] = useState<Agendamento[]>([])
  const [obras, setObras] = useState<ObraParaAgenda[]>([])
  const [tecnicos, setTecnicos] = useState<TecnicoParaAgenda[]>([])
  const [equipamentos, setEquipamentos] = useState<EquipamentoSimples[]>([])
  const [carregando, setCarregando] = useState(true)

  const [filtroData, setFiltroData] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [busca, setBusca] = useState('')

  // Formulário de novo agendamento
  const [aberto, setAberto] = useState(false)
  // Ações por agendamento (editar / cancelar / excluir)
  const [emEdicao, setEmEdicao] = useState<Agendamento | null>(null)
  const [emCancelamento, setEmCancelamento] = useState<Agendamento | null>(null)
  const [emExclusao, setEmExclusao] = useState<Agendamento | null>(null)
  const [data, setData] = useState(dataHoje())
  const [horario, setHorario] = useState('08:30')
  const [tipoServico, setTipoServico] = useState<string>(TIPOS_SERVICO_CAMPO[0])
  const [obraId, setObraId] = useState('')
  const [equipamentoId, setEquipamentoId] = useState('nenhum')
  const [tecnicosIds, setTecnicosIds] = useState<string[]>([])
  const [equipesIds, setEquipesIds] = useState<string[]>([])
  const [prioridade, setPrioridade] = useState<PrioridadeAgendamento>('normal')
  const [observacoes, setObservacoes] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = async () => {
    setCarregando(true)
    const [ags, obs, tecs, eqs] = await Promise.all([
      carregarAgenda(),
      carregarObrasParaAgenda(),
      carregarTecnicos(),
      carregarEquipamentosSimples(),
    ])
    setAgenda(ags)
    setObras(obs)
    setTecnicos(tecs)
    setEquipamentos(eqs)
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  const resumo = useMemo(() => {
    const normalize = (s: string) => (s || '').toLowerCase()
    return {
      agendados: agenda.filter((a) => normalize(a.status) === 'agendado').length,
      emAtendimento: agenda.filter((a) => normalize(a.status) === 'em atendimento').length,
      finalizados: agenda.filter((a) => normalize(a.status) === 'finalizado').length,
      total: agenda.length,
    }
  }, [agenda])

  const lista = useMemo(() => {
    return agenda.filter((a) => {
      if (filtroData && a.data !== filtroData) return false
      if (filtroStatus !== 'todos' && (a.status || '').toLowerCase() !== filtroStatus) return false
      const q = busca.trim().toLowerCase()
      if (!q) return true
      return (
        (a.obraNome || '').toLowerCase().includes(q) ||
        (a.tecnico || '').toLowerCase().includes(q) ||
        (a.equipamentoCodigo || '').toLowerCase().includes(q) ||
        (a.codigo || '').toLowerCase().includes(q) ||
        (a.tipoServico || '').toLowerCase().includes(q)
      )
    })
  }, [agenda, filtroData, filtroStatus, busca])

  const abrirNovo = () => {
    setData(dataHoje())
    setHorario('08:30')
    setTipoServico(TIPOS_SERVICO_CAMPO[0])
    setObraId('')
    setEquipamentoId('nenhum')
    setTecnicosIds([])
    setEquipesIds([])
    setPrioridade('normal')
    setObservacoes('')
    setAberto(true)
  }

  const salvar = async () => {
    if (!obraId) {
      toast.error('Selecione a obra — o técnico precisa do endereço.')
      return
    }
    if (tecnicosIds.length === 0 && equipesIds.length === 0) {
      toast.error('Selecione ao menos um técnico ou uma equipe.')
      return
    }
    const obra = obras.find((o) => o.id === obraId)
    const tecnicosEscalados = tecnicos.filter((t) => tecnicosIds.includes(t.id))
    const tecnicoPrincipal = tecnicosEscalados[0]
    const equipamento = equipamentos.find((e) => e.id === equipamentoId)

    setSalvando(true)
    try {
      await criarAgendamento({
        data,
        horario,
        tipoServico,
        obraId,
        obraNome: obra?.nome || '',
        obraEndereco: obra?.endereco || '',
        obraContato: obra?.contato || '',
        obraResponsavel: obra?.responsavel || '',
        equipamentoId: equipamentoId === 'nenhum' ? null : equipamentoId,
        equipamentoCodigo: equipamento ? `${equipamento.fabricante} ${equipamento.modelo}` : '',
        tecnico: tecnicoPrincipal?.nome || '',
        tecnicoId: tecnicoPrincipal?.id || null,
        tecnicosIds,
        tecnicosNomes: tecnicosEscalados.map((t) => t.nome),
        equipeIds: equipesIds,
        prioridade,
        observacoesIniciais: observacoes,
      })
      toast.success('Agendamento criado. O técnico já vê na agenda dele.')
      setAberto(false)
      await carregar()
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível criar o agendamento.')
    } finally {
      setSalvando(false)
    }
  }

  // Reflete no estado o resultado real do banco, sem dado fantasma.
  const aplicarAtualizacao = (atualizado: Agendamento) => {
    setAgenda((prev) => prev.map((a) => (a.id === atualizado.id ? atualizado : a)))
    setEmEdicao(null)
    setEmCancelamento(null)
  }

  const aplicarExclusao = (idExcluido: string) => {
    setAgenda((prev) => prev.filter((a) => a.id !== idExcluido))
    setEmExclusao(null)
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-blue-600" />
            Atendimentos de campo
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Agenda dos técnicos, check-in na obra e relatório com hora de chegada e saída.
          </p>
        </div>
        <Button onClick={abrirNovo} className="gap-2">
          <Plus className="h-4 w-4" />
          Novo agendamento
        </Button>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
              <CalendarDays className="h-4 w-4" /> AGENDADOS
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">{resumo.agendados}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-blue-600 text-xs font-medium">
              <Wrench className="h-4 w-4" /> EM ATENDIMENTO
            </div>
            <p className="text-2xl font-bold text-blue-700 mt-1">{resumo.emAtendimento}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-green-600 text-xs font-medium">
              <CheckCircle2 className="h-4 w-4" /> FINALIZADOS
            </div>
            <p className="text-2xl font-bold text-green-700 mt-1">{resumo.finalizados}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
              <Clock className="h-4 w-4" /> TOTAL
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1">{resumo.total}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por obra, técnico, equipamento ou código..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="pl-9"
          />
        </div>
        <Input
          type="date"
          value={filtroData}
          onChange={(e) => setFiltroData(e.target.value)}
          className="sm:w-44"
        />
        <Select value={filtroStatus} onValueChange={setFiltroStatus}>
          <SelectTrigger className="sm:w-48">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os status</SelectItem>
            <SelectItem value="agendado">Agendado</SelectItem>
            <SelectItem value="em deslocamento">Em deslocamento</SelectItem>
            <SelectItem value="em atendimento">Em atendimento</SelectItem>
            <SelectItem value="finalizado">Finalizado</SelectItem>
            <SelectItem value="cancelado">Cancelado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Lista */}
      {carregando ? (
        <Card>
          <CardContent className="py-10 text-center text-slate-500">
            Carregando agenda...
          </CardContent>
        </Card>
      ) : lista.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <CalendarDays className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="text-slate-600 font-medium">Nenhum atendimento encontrado</p>
            <p className="text-sm text-slate-500">
              Crie o primeiro agendamento — o técnico recebe com o endereço da obra.
            </p>
            <Button onClick={abrirNovo} variant="outline" className="gap-2">
              <Plus className="h-4 w-4" /> Novo agendamento
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {lista.map((a) => {
            const finalizado = (a.status || '').toLowerCase() === 'finalizado'
            return (
              <Card key={a.id} className="hover:border-blue-300 transition-colors">
                <CardContent className="p-4">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={corStatus(a.status)}>{a.status}</Badge>
                        <Badge className={corPrioridade(a.prioridade)}>
                          {PRIORIDADE_LABEL[a.prioridade] || a.prioridade}
                        </Badge>
                        <span className="text-xs text-slate-400 font-mono">{a.codigo}</span>
                      </div>
                      <p className="font-semibold text-slate-900 truncate">{a.tipoServico}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {formatarData(a.data)} · {a.horario}
                        </span>
                        <span className="flex items-center gap-1">
                          <Truck className="h-3.5 w-3.5" />
                          {[
                            ...new Set([
                              ...(a.tecnicosNomes || []),
                              ...(a.tecnico ? [a.tecnico] : []),
                            ]),
                          ].join(', ') || 'sem técnico'}
                        </span>
                        {a.equipamentoCodigo && (
                          <span className="flex items-center gap-1">
                            <Wrench className="h-3.5 w-3.5" />
                            {a.equipamentoCodigo}
                          </span>
                        )}
                      </div>
                      {a.obraNome && (
                        <div className="flex items-start gap-1 text-sm text-slate-600">
                          <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                          <span className="truncate">
                            {a.obraNome}
                            {a.obraEndereco ? ` — ${a.obraEndereco}` : ''}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {a.checkin?.hora && (
                        <div className="text-xs text-slate-500 text-right">
                          <div>entrada {a.checkin.hora}</div>
                          {a.checkout?.hora && <div>saída {a.checkout.hora}</div>}
                        </div>
                      )}
                      <Button asChild size="sm" variant={finalizado ? 'outline' : 'default'}>
                        <Link to={`/atendimentos/${a.id}`}>
                          {finalizado ? 'Ver relatório' : 'Abrir'}
                        </Link>
                      </Button>
                      {(isAdmin || isGestor) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-9 w-9 shrink-0"
                              title="Ações do agendamento"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {!finalizado && (
                              <DropdownMenuItem onClick={() => setEmEdicao(a)}>
                                <Pencil className="h-4 w-4 mr-2" /> Editar
                              </DropdownMenuItem>
                            )}
                            {!finalizado && (
                              <DropdownMenuItem onClick={() => setEmCancelamento(a)}>
                                <XSquare className="h-4 w-4 mr-2" /> Cancelar agendamento
                              </DropdownMenuItem>
                            )}
                            {!finalizado && isAdmin && (
                              <DropdownMenuItem
                                onClick={() => setEmExclusao(a)}
                                className="text-red-600 focus:text-red-700"
                              >
                                <Trash2 className="h-4 w-4 mr-2" /> Excluir
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <DisclaimerConformidade />

      {/* Modal de novo agendamento */}
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Novo agendamento</DialogTitle>
            <DialogDescription>
              O técnico recebe com o endereço da obra e o equipamento do atendimento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="data">Data</Label>
                <Input
                  id="data"
                  type="date"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="hora">Horário</Label>
                <Input
                  id="hora"
                  type="time"
                  value={horario}
                  onChange={(e) => setHorario(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label>Tipo de serviço</Label>
              <Select value={tipoServico} onValueChange={setTipoServico}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_SERVICO_CAMPO.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Obra (o endereço vai junto)</Label>
              <Select value={obraId} onValueChange={setObraId}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a obra" />
                </SelectTrigger>
                <SelectContent>
                  {obras.length === 0 ? (
                    <SelectItem value="__vazio" disabled>
                      Nenhuma obra cadastrada
                    </SelectItem>
                  ) : (
                    obras.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.nome}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              {obraId && obras.find((o) => o.id === obraId)?.endereco && (
                <p className="text-xs text-slate-500 mt-1 flex items-start gap-1">
                  <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                  {obras.find((o) => o.id === obraId)?.endereco}
                </p>
              )}
            </div>

            <div>
              <Label>Equipamento</Label>
              <Select value={equipamentoId} onValueChange={setEquipamentoId}>
                <SelectTrigger>
                  <SelectValue placeholder="Nenhum" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nenhum">Nenhum / não se aplica</SelectItem>
                  {equipamentos.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.fabricante} {e.modelo} · {e.numeroSerie}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <SeletorTecnicosEquipes
              tecnicos={tecnicos}
              selecionados={tecnicosIds}
              onSelecionadosChange={setTecnicosIds}
              equipesSelecionadas={equipesIds}
              onEquipesSelecionadasChange={setEquipesIds}
            />

            <div>
              <Label>Prioridade</Label>
              <Select
                value={prioridade}
                onValueChange={(v) => setPrioridade(v as PrioridadeAgendamento)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="baixa">Baixa</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="alta">Alta</SelectItem>
                  <SelectItem value="urgente">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="obs">Observações para o técnico</Label>
              <Textarea
                id="obs"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex.: levar cabo de aço 10mm; portaria libera a partir das 7h."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)} disabled={salvando}>
              Cancelar
            </Button>
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? 'Salvando...' : 'Agendar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ações por agendamento: editar / cancelar / excluir */}
      <ModalEditarAgendamento
        agendamento={emEdicao}
        listas={{ obras, tecnicos, equipamentos }}
        onClose={() => setEmEdicao(null)}
        onSalvo={aplicarAtualizacao}
      />
      <ModalCancelarAgendamento
        agendamento={emCancelamento}
        onClose={() => setEmCancelamento(null)}
        onConfirmado={aplicarAtualizacao}
      />
      <ModalExcluirAgendamento
        agendamento={emExclusao}
        onClose={() => setEmExclusao(null)}
        onExcluido={aplicarExclusao}
      />
    </div>
  )
}
