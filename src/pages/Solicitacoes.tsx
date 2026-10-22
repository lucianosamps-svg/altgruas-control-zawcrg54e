import React, { useState, useMemo, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ClipboardList,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building2,
  Wrench,
  DollarSign,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Calendar,
  User,
  UserPlus,
  Trash2,
  FileText,
  Link as LinkIcon,
  Phone,
  MessageCircle,
  Mail,
  Loader2,
  X,
  Plus,
} from 'lucide-react'
import { SecaoSolicitacoesAcesso } from '@/components/SecaoSolicitacoesAcesso'
import { carregarSolicitacoesAcesso } from '@/services/solicitacoesAcessoService'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import {
  SolicitacaoServico,
  StatusSolicitacao,
  TipoSolicitacaoServico,
  UrgenciaSolicitacao,
} from '@/types/prontuario'
import {
  TIPOS_SOLICITACAO_MAP,
  STATUS_SOLICITACAO_MAP,
  URGENCIA_MAP,
  CONTATO_FIXO_ALTGRUAS,
} from '@/data/contatoAltGruasData'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

export default function Solicitacoes() {
  const {
    solicitacoes,
    equipamentos,
    obras,
    construtoras,
    eventos,
    atualizarStatusSolicitacaoContext,
    removerSolicitacao,
  } = useApp()
  const {
    profile,
    user,
    isAdmin,
    isGestor,
    canManageUsers,
    canAprovarSolicitacoesUsuariosEmpresa,
    canSolicitarServico,
  } = useAuth()
  const podeGerenciarStatusSolicitacoes = isAdmin || isGestor || canSolicitarServico
  const podeAprovarAcessos =
    canAprovarSolicitacoesUsuariosEmpresa || canManageUsers || isAdmin || isGestor
  const [searchParams, setSearchParams] = useSearchParams()

  // Aba selecionada: 'servico' (padrão) ou 'acesso' (Fila de Solicitações de Acesso ao App)
  const tabInicial = searchParams.get('aba') === 'acesso' ? 'acesso' : 'servico'
  const [abaAtiva, setAbaAtiva] = useState<'servico' | 'acesso'>(tabInicial)
  const [totalAcessosPendentes, setTotalAcessosPendentes] = useState(0)

  // Atualizar query param quando a aba mudar
  const handleTrocarAba = (novaAba: 'servico' | 'acesso') => {
    setAbaAtiva(novaAba)
    if (novaAba === 'acesso') {
      searchParams.set('aba', 'acesso')
    } else {
      searchParams.delete('aba')
    }
    setSearchParams(searchParams, { replace: true })
  }

  // Carregar contagem de acessos pendentes
  useEffect(() => {
    if (isAdmin || isGestor) {
      carregarSolicitacoesAcesso().then((res) => {
        const pend = res.filter((r) => r.status === 'pendente').length
        setTotalAcessosPendentes(pend)
      })
    }
  }, [isAdmin, isGestor, abaAtiva])

  // Filtros
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [filtroTipo, setFiltroTipo] = useState<string>('todos')
  const [filtroUrgencia, setFiltroUrgencia] = useState<string>('todos')
  const [filtroFluxo, setFiltroFluxo] = useState<string>('todos')

  // Modal de Gestão / Mudança de Status
  const [solicitacaoSelecionada, setSolicitacaoSelecionada] = useState<SolicitacaoServico | null>(
    null,
  )
  const [novoStatus, setNovoStatus] = useState<StatusSolicitacao>('agendada')
  const [respostaOrcamento, setRespostaOrcamento] = useState('')
  const [valorOrcamentoStr, setValorOrcamentoStr] = useState('')
  const [eventoVinculadoId, setEventoVinculadoId] = useState<string>('')
  const [salvando, setSalvando] = useState(false)

  // Abrir modal de edição/gestão
  const handleAbrirGestao = (sol: SolicitacaoServico) => {
    setSolicitacaoSelecionada(sol)
    setNovoStatus(sol.status)
    setRespostaOrcamento(sol.respostaOrcamento || '')
    setValorOrcamentoStr(sol.valorOrcamento !== undefined ? String(sol.valorOrcamento) : '')
    setEventoVinculadoId(sol.eventoId || '')
  }

  // Filtragem da lista
  const solicitacoesFiltradas = useMemo(() => {
    const termo = busca.toLowerCase().trim()

    return solicitacoes.filter((s) => {
      if (filtroStatus !== 'todos' && s.status !== filtroStatus) return false
      if (filtroTipo !== 'todos' && s.tipo !== filtroTipo) return false
      if (filtroUrgencia !== 'todos' && s.urgencia !== filtroUrgencia) return false
      if (filtroFluxo !== 'todos' && s.tipoFluxo !== filtroFluxo) return false

      if (termo) {
        const descMatch = s.descricao.toLowerCase().includes(termo)
        const constrMatch = (s.construtoraNome || '').toLowerCase().includes(termo)
        const equipMatch = (s.equipamentoModelo || '').toLowerCase().includes(termo)
        const serieMatch = (s.equipamentoSerie || '').toLowerCase().includes(termo)
        const obraMatch = (s.obraNome || '').toLowerCase().includes(termo)
        const solicitanteMatch = (s.solicitanteNome || '').toLowerCase().includes(termo)
        return descMatch || constrMatch || equipMatch || serieMatch || obraMatch || solicitanteMatch
      }

      return true
    })
  }, [solicitacoes, busca, filtroStatus, filtroTipo, filtroUrgencia, filtroFluxo])

  // Contadores para os chips de resumo
  const totalRecebidas = useMemo(
    () => solicitacoes.filter((s) => s.status === 'recebida').length,
    [solicitacoes],
  )
  const totalAgendadas = useMemo(
    () => solicitacoes.filter((s) => s.status === 'agendada').length,
    [solicitacoes],
  )
  const totalEmExecucao = useMemo(
    () => solicitacoes.filter((s) => s.status === 'em_execucao').length,
    [solicitacoes],
  )
  const totalConcluidas = useMemo(
    () => solicitacoes.filter((s) => s.status === 'concluida').length,
    [solicitacoes],
  )
  const totalOrcamentos = useMemo(
    () => solicitacoes.filter((s) => s.tipoFluxo === 'orcamento').length,
    [solicitacoes],
  )
  const totalCotacoes = useMemo(
    () =>
      solicitacoes.filter(
        (s) =>
          s.tipo === 'cotacao_comercial' ||
          s.tipoFluxo === 'cotacao_comercial' ||
          s.origem === 'area_comercial_portal',
      ).length,
    [solicitacoes],
  )
  const totalUrgentes = useMemo(
    () => solicitacoes.filter((s) => s.urgencia === 'urgente' && s.status !== 'concluida').length,
    [solicitacoes],
  )

  // Eventos elegíveis para vínculo (ordens de serviço / relatórios do equipamento)
  const eventosDoEquipamento = useMemo(() => {
    if (!solicitacaoSelecionada?.equipamentoId) return []
    return eventos
      .filter((ev) => ev.equipamentoId === solicitacaoSelecionada.equipamentoId)
      .slice(0, 20)
  }, [eventos, solicitacaoSelecionada?.equipamentoId])

  // Salvar alteração de status/resposta de orçamento
  const handleSalvarGestao = async () => {
    if (!solicitacaoSelecionada) return

    setSalvando(true)
    try {
      const valorNum = valorOrcamentoStr ? parseFloat(valorOrcamentoStr) : undefined
      const nomeResponsavel = profile?.nome || user?.email?.split('@')[0] || 'Equipe AltGruas'

      const res = await atualizarStatusSolicitacaoContext({
        solicitacaoId: solicitacaoSelecionada.id,
        novoStatus,
        atualizadoPorNome: nomeResponsavel,
        respostaOrcamento: respostaOrcamento.trim(),
        valorOrcamento: isNaN(valorNum as number) ? undefined : valorNum,
        eventoId:
          eventoVinculadoId && eventoVinculadoId !== 'nenhum' ? eventoVinculadoId : undefined,
      })

      if (res.error) {
        toast.error('Erro ao atualizar solicitação. Tente novamente.')
        return
      }

      toast.success(`Solicitação atualizada para "${STATUS_SOLICITACAO_MAP[novoStatus]?.label}"!`)
      setSolicitacaoSelecionada(null)
    } catch (err) {
      toast.error('Falha ao processar atualização.')
    } finally {
      setSalvando(false)
    }
  }

  // Excluir solicitação (apenas admin/gestor)
  const handleExcluir = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (
      !confirm(
        'Deseja realmente excluir esta solicitação de serviço? Esta ação não pode ser desfeita.',
      )
    ) {
      return
    }

    const ok = await removerSolicitacao(id)
    if (ok) {
      toast.success('Solicitação removida com sucesso.')
    } else {
      toast.error('Erro ao remover solicitação.')
    }
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-[#004A99]" />
            <h2 className="text-xl md:text-2xl font-black uppercase text-[#1A1A1A] tracking-tight">
              SOLICITAÇÕES
            </h2>
          </div>
          <p className="text-xs md:text-sm text-slate-500">
            Fluxo v2: criada → em análise → aprovada / rejeitada. Gestão centralizada de cotações,
            chamados e ordens de serviço.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {totalUrgentes > 0 && abaAtiva === 'servico' && (
            <div className="bg-rose-50 border-2 border-rose-300 text-rose-800 px-3.5 py-2 rounded-2xl flex items-center gap-2 text-xs font-bold shadow-sm animate-pulse">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                {totalUrgentes} serviço{totalUrgentes > 1 ? 's' : ''} urgente
                {totalUrgentes > 1 ? 's' : ''}!
              </span>
            </div>
          )}

          {podeAprovarAcessos && totalAcessosPendentes > 0 && abaAtiva !== 'acesso' && (
            <button
              onClick={() => handleTrocarAba('acesso')}
              className="bg-amber-50 border-2 border-amber-400 text-amber-900 px-3.5 py-2 rounded-2xl flex items-center gap-2 text-xs font-bold shadow-sm hover:bg-amber-100 transition-colors"
            >
              <UserPlus className="w-4 h-4 text-[#FF8C42] shrink-0" />
              <span>{totalAcessosPendentes} acesso(s) aguardando aprovação</span>
            </button>
          )}
        </div>
      </div>

      {/* ABAS SUPERIORES: SOLICITAÇÕES DE SERVIÇO vs ACESSOS PENDENTES */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => handleTrocarAba('servico')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all ${
            abaAtiva === 'servico'
              ? 'bg-[#0F4C5C] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>Solicitações de Serviço & Cotações ({solicitacoes.length})</span>
        </button>

        {podeAprovarAcessos && (
          <button
            type="button"
            onClick={() => handleTrocarAba('acesso')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all relative ${
              abaAtiva === 'acesso'
                ? 'bg-[#0F4C5C] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Fila de Acessos ao App</span>
            {totalAcessosPendentes > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                  abaAtiva === 'acesso'
                    ? 'bg-[#FF8C42] text-white'
                    : 'bg-amber-500 text-white animate-pulse'
                }`}
              >
                {totalAcessosPendentes}
              </span>
            )}
          </button>
        )}
      </div>

      {/* RENDERIZAÇÃO CONDICIONAL DA ABA SELECIONADA */}
      {abaAtiva === 'acesso' ? (
        <SecaoSolicitacoesAcesso />
      ) : (
        <>
          {/* CHIPS DE CONTADORES E RESUMO */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            {/* Novas / Recebidas */}
            <button
              onClick={() => setFiltroStatus(filtroStatus === 'recebida' ? 'todos' : 'recebida')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                filtroStatus === 'recebida'
                  ? 'border-[#FF8C42] bg-orange-50 ring-2 ring-[#FF8C42]/30 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold mb-1">
                <span>Novas</span>
                <span className="w-2 h-2 rounded-full bg-[#FF8C42] animate-ping" />
              </div>
              <p className="text-2xl font-black text-[#0D3B45]">{totalRecebidas}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Aguardando análise</p>
            </button>

            {/* Agendadas */}
            <button
              onClick={() => setFiltroStatus(filtroStatus === 'agendada' ? 'todos' : 'agendada')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                filtroStatus === 'agendada'
                  ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-300 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="text-xs text-slate-500 font-semibold mb-1 block">Agendadas</span>
              <p className="text-2xl font-black text-blue-700">{totalAgendadas}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Programadas</p>
            </button>

            {/* Em Execução */}
            <button
              onClick={() =>
                setFiltroStatus(filtroStatus === 'em_execucao' ? 'todos' : 'em_execucao')
              }
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                filtroStatus === 'em_execucao'
                  ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-300 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="text-xs text-slate-500 font-semibold mb-1 block">Em Campo</span>
              <p className="text-2xl font-black text-amber-700">{totalEmExecucao}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Em execução</p>
            </button>

            {/* Concluídas */}
            <button
              onClick={() => setFiltroStatus(filtroStatus === 'concluida' ? 'todos' : 'concluida')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                filtroStatus === 'concluida'
                  ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-300 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="text-xs text-slate-500 font-semibold mb-1 block">Concluídas</span>
              <p className="text-2xl font-black text-emerald-700">{totalConcluidas}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Finalizadas</p>
            </button>

            {/* Orçamentos */}
            <button
              onClick={() => setFiltroFluxo(filtroFluxo === 'orcamento' ? 'todos' : 'orcamento')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                filtroFluxo === 'orcamento'
                  ? 'border-purple-500 bg-purple-50 ring-2 ring-purple-300 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="text-xs text-slate-500 font-semibold mb-1 block">Orçamentos</span>
              <p className="text-2xl font-black text-purple-700">{totalOrcamentos}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">Sem contrato</p>
            </button>

            {/* Cotação Comercial */}
            <button
              onClick={() =>
                setFiltroFluxo(filtroFluxo === 'cotacao_comercial' ? 'todos' : 'cotacao_comercial')
              }
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                filtroFluxo === 'cotacao_comercial'
                  ? 'border-orange-500 bg-orange-100 ring-2 ring-orange-400 shadow-sm'
                  : 'border-orange-200 bg-orange-50/50 hover:bg-orange-50'
              }`}
            >
              <span className="text-xs text-orange-800 font-bold mb-1 block flex items-center justify-between">
                <span>Cotações</span>
                <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
              </span>
              <p className="text-2xl font-black text-orange-800">{totalCotacoes}</p>
              <p className="text-[10px] text-orange-600 font-medium mt-0.5">Área Comercial</p>
            </button>

            {/* Urgentes */}
            <button
              onClick={() => setFiltroUrgencia(filtroUrgencia === 'urgente' ? 'todos' : 'urgente')}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                filtroUrgencia === 'urgente'
                  ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300 shadow-sm'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="text-xs text-rose-700 font-bold mb-1 block flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> Urgências
              </span>
              <p className="text-2xl font-black text-rose-700">{totalUrgentes}</p>
              <p className="text-[10px] text-rose-600 mt-0.5">Prioritárias</p>
            </button>
          </div>

          {/* BARRA DE FILTROS E PESQUISA */}
          <Card className="border border-slate-200 bg-white shadow-sm rounded-3xl overflow-hidden">
            <CardContent className="p-4 md:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {/* Campo de Busca Livre */}
                <div className="lg:col-span-2 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Buscar por descrição, construtora, obra ou série..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    className="pl-9 text-xs h-10 rounded-xl"
                  />
                </div>

                {/* Filtro Status */}
                <Select value={filtroStatus} onValueChange={setFiltroStatus}>
                  <SelectTrigger className="h-10 text-xs rounded-xl">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os Status</SelectItem>
                    <SelectItem value="recebida">Recebida (Nova)</SelectItem>
                    <SelectItem value="agendada">Agendada</SelectItem>
                    <SelectItem value="em_execucao">Em Execução</SelectItem>
                    <SelectItem value="concluida">Concluída</SelectItem>
                  </SelectContent>
                </Select>

                {/* Filtro Tipo de Serviço */}
                <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                  <SelectTrigger className="h-10 text-xs rounded-xl">
                    <SelectValue placeholder="Tipo de Serviço" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os Tipos</SelectItem>
                    {Object.entries(TIPOS_SOLICITACAO_MAP).map(([k, v]) => (
                      <SelectItem key={k} value={k} className="text-xs">
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Filtro Fluxo: OS vs Orçamento */}
                <Select value={filtroFluxo} onValueChange={setFiltroFluxo}>
                  <SelectTrigger className="h-10 text-xs rounded-xl">
                    <SelectValue placeholder="Fluxo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os Fluxos</SelectItem>
                    <SelectItem value="ordem_servico">Ordem de Serviço (Contrato)</SelectItem>
                    <SelectItem value="orcamento">Orçamento (Sem Contrato)</SelectItem>
                    <SelectItem value="cotacao_comercial">
                      Cotação Comercial (Frota / Venda)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(busca ||
                filtroStatus !== 'todos' ||
                filtroTipo !== 'todos' ||
                filtroUrgencia !== 'todos' ||
                filtroFluxo !== 'todos') && (
                <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                  <span>
                    Mostrando <strong>{solicitacoesFiltradas.length}</strong> de{' '}
                    <strong>{solicitacoes.length}</strong> solicitação(ões)
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setBusca('')
                      setFiltroStatus('todos')
                      setFiltroTipo('todos')
                      setFiltroUrgencia('todos')
                      setFiltroFluxo('todos')
                    }}
                    className="text-xs text-[#FF8C42] hover:text-[#E6782E] font-bold h-7 px-2"
                  >
                    Limpar todos os filtros
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* LISTA PRINCIPAL DE SOLICITAÇÕES */}
          <div className="space-y-4">
            {solicitacoesFiltradas.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mx-auto">
                  <ClipboardList className="w-6 h-6 text-[#FF8C42]" />
                </div>
                <h4 className="text-base font-bold text-slate-800">
                  Nenhuma solicitação. Use 'Nova solicitação' para pedir cotação ou atendimento.
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Nenhuma solicitação de serviço recebida com os filtros selecionados.
                </p>
                <div className="pt-2">
                  <Button
                    onClick={() => {
                      setBusca('')
                      setFiltroStatus('todos')
                      setFiltroTipo('todos')
                      setFiltroUrgencia('todos')
                      setFiltroFluxo('todos')
                    }}
                    className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs"
                  >
                    Limpar filtros
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {solicitacoesFiltradas.map((sol) => {
                  const tipoInfo = TIPOS_SOLICITACAO_MAP[sol.tipo] || {
                    label: sol.tipo,
                    badgeColor: 'bg-slate-100 text-slate-700',
                  }
                  const statusInfo = STATUS_SOLICITACAO_MAP[sol.status] || {
                    label: sol.status,
                    cor: 'bg-slate-100 text-slate-700',
                  }
                  const urgenciaInfo = URGENCIA_MAP[sol.urgencia] || {
                    label: sol.urgencia,
                    badge: 'bg-slate-100 text-slate-700',
                  }
                  const isUrgente = sol.urgencia === 'urgente' && sol.status !== 'concluida'
                  const isNova = sol.status === 'recebida'

                  return (
                    <Card
                      key={sol.id}
                      className={`border rounded-3xl shadow-sm transition-all overflow-hidden bg-white hover:border-[#0F4C5C]/40 ${
                        isUrgente
                          ? 'border-rose-300 ring-2 ring-rose-300/50 shadow-rose-100/50'
                          : isNova
                            ? 'border-amber-300 bg-amber-50/20'
                            : 'border-slate-200/90'
                      }`}
                    >
                      <div className="p-5 md:p-6 space-y-4">
                        {/* Linha superior: badges e horário */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            {isNova && (
                              <Badge className="bg-[#FF8C42] text-white font-black text-xs animate-pulse">
                                NOVA
                              </Badge>
                            )}

                            <Badge className={`${tipoInfo.badgeColor} text-xs font-bold`}>
                              {tipoInfo.label}
                            </Badge>

                            {/* Badge de Fluxo: Cotação Comercial vs Orçamento vs Ordem de Serviço */}
                            {sol.tipo === 'cotacao_comercial' ||
                            sol.tipoFluxo === 'cotacao_comercial' ||
                            sol.origem === 'area_comercial_portal' ? (
                              <Badge className="bg-orange-100 text-orange-900 border-orange-300 font-bold text-xs flex items-center gap-1 ring-1 ring-orange-400">
                                <DollarSign className="w-3 h-3 text-orange-700" />
                                Cotação Comercial
                              </Badge>
                            ) : sol.tipoFluxo === 'orcamento' ? (
                              <Badge className="bg-amber-100 text-amber-900 border-amber-300 font-bold text-xs flex items-center gap-1">
                                <DollarSign className="w-3 h-3 text-amber-700" />
                                Orçamento (Sem Contrato)
                              </Badge>
                            ) : (
                              <Badge className="bg-slate-100 text-slate-700 border-slate-300 font-semibold text-xs">
                                Ordem de Serviço
                              </Badge>
                            )}

                            <Badge className={`${urgenciaInfo.badge} text-xs uppercase`}>
                              {urgenciaInfo.label}
                            </Badge>

                            <Badge className={`${statusInfo.cor} text-xs font-bold`}>
                              Status: {statusInfo.label}
                            </Badge>
                          </div>

                          <div className="text-xs text-slate-500 flex items-center gap-2 self-start sm:self-auto">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              Recebida em {new Date(sol.recebidaEm).toLocaleString('pt-BR')}
                            </span>
                            {(isAdmin || isGestor) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => handleExcluir(sol.id, e)}
                                className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50 ml-1"
                                title="Excluir solicitação"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Dados da Construtora e Equipamento */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Cliente / Construtora
                            </span>
                            <p className="font-black text-slate-800 text-sm mt-0.5">
                              {sol.construtoraNome ||
                                sol.empresaSolicitante ||
                                'Construtora Cliente'}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {sol.origem === 'pagina_publica' ||
                              sol.origem === 'externo_landing' ? (
                                <>
                                  Origem: <strong>Página Pública (Anon)</strong>
                                </>
                              ) : (
                                <>
                                  Obra: <strong>{sol.obraNome || 'Não informada'}</strong>
                                </>
                              )}
                            </p>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              {sol.tipo === 'cotacao_comercial' ||
                              sol.tipoFluxo === 'cotacao_comercial'
                                ? 'Interesse Comercial'
                                : 'Equipamento Alvo'}
                            </span>
                            <p className="font-bold text-slate-800 text-sm mt-0.5">
                              {sol.interesseComercial ||
                                sol.equipamentoModelo ||
                                (sol.tipo === 'cotacao_comercial'
                                  ? 'Consulta de Frota'
                                  : 'Não vinculado a equipamento específico')}
                            </p>
                            {sol.equipamentoSerie ? (
                              <p className="font-mono text-[11px] text-slate-500">
                                Série: {sol.equipamentoSerie}
                              </p>
                            ) : sol.contatoTelefone ? (
                              <p className="text-[11px] text-orange-700 font-semibold flex items-center gap-1">
                                <Phone className="w-3 h-3" /> {sol.contatoTelefone}
                              </p>
                            ) : null}
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Solicitante
                            </span>
                            <p className="font-semibold text-slate-800 mt-0.5">
                              {sol.solicitanteNome || 'Solicitante'}
                              {sol.cargoSolicitante && (
                                <span className="text-slate-500 font-normal ml-1">
                                  ({sol.cargoSolicitante})
                                </span>
                              )}
                            </p>
                            {sol.solicitanteEmail && (
                              <p className="text-[11px] text-slate-500 truncate">
                                {sol.solicitanteEmail}
                              </p>
                            )}
                            {sol.contatoTelefone && (
                              <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3" /> {sol.contatoTelefone}
                              </p>
                            )}
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                              Última Atualização
                            </span>
                            <p className="font-semibold text-slate-800 mt-0.5">
                              {sol.atualizadoPorNome
                                ? `Por ${sol.atualizadoPorNome}`
                                : 'Pelo solicitante'}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {new Date(sol.updatedAt).toLocaleString('pt-BR')}
                            </p>
                          </div>
                        </div>

                        {/* Descrição e Foto */}
                        <div className="space-y-2">
                          <p className="text-xs md:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap bg-white p-3.5 rounded-xl border border-slate-200">
                            {sol.descricao}
                          </p>

                          {sol.fotoUrl && (
                            <div className="flex items-center gap-3 pt-1">
                              <a
                                href={sol.fotoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF8C42] hover:underline bg-orange-50 px-3 py-1.5 rounded-xl border border-orange-200"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Ver foto anexada pelo cliente
                              </a>
                            </div>
                          )}
                        </div>

                        {/* Resposta de Orçamento (se preenchida) */}
                        {(sol.respostaOrcamento || sol.valorOrcamento !== undefined) && (
                          <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-purple-950 flex items-center gap-1.5">
                                <DollarSign className="w-3.5 h-3.5 text-purple-700" />
                                Proposta / Resposta de Orçamento Registrada:
                              </span>
                              {sol.valorOrcamento !== undefined && (
                                <span className="font-black text-purple-900 bg-purple-200/80 px-2 py-0.5 rounded-md">
                                  R${' '}
                                  {sol.valorOrcamento.toLocaleString('pt-BR', {
                                    minimumFractionDigits: 2,
                                  })}
                                </span>
                              )}
                            </div>
                            {sol.respostaOrcamento && (
                              <p className="text-purple-900 leading-relaxed whitespace-pre-wrap">
                                {sol.respostaOrcamento}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Vínculo com Evento/Ordem de Serviço (se houver) */}
                        {sol.eventoId && (
                          <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                            <LinkIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>
                              Vinculada ao registro técnico / OS ID: <strong>{sol.eventoId}</strong>
                            </span>
                          </div>
                        )}

                        {/* Botões de Ação na Linha */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            <span>
                              Fluxo:{' '}
                              <strong>{STATUS_SOLICITACAO_MAP[sol.status]?.descricao}</strong>
                            </span>
                          </div>

                          {podeGerenciarStatusSolicitacoes && (
                            <Button
                              onClick={() => handleAbrirGestao(sol)}
                              className="bg-[#0F4C5C] hover:bg-[#124955] text-white font-bold text-xs h-10 px-5 rounded-xl shadow-sm flex items-center gap-2 self-start sm:self-auto min-h-[44px]"
                            >
                              <span>Gerenciar Atendimento</span>
                              <ChevronRight className="w-4 h-4 text-[#FF8C42]" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>

          {/* MODAL DE GESTÃO: MUDAR STATUS, RESPONDER ORÇAMENTO, VINCULAR EVENTO */}
          <Dialog
            open={Boolean(solicitacaoSelecionada)}
            onOpenChange={(open) => !open && setSolicitacaoSelecionada(null)}
          >
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-lg font-black text-[#0D3B45] flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-[#FF8C42]" />
                  Gerenciar Solicitação de Serviço
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Altere o status da solicitação, registre orçamentos e vincule ao histórico do
                  equipamento.
                </DialogDescription>
              </DialogHeader>

              {solicitacaoSelecionada && (
                <div className="space-y-6 py-2 text-xs">
                  {/* Resumo rápido do pedido */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                        {solicitacaoSelecionada.construtoraNome ||
                          solicitacaoSelecionada.empresaSolicitante ||
                          'Construtora Cliente'}
                      </span>
                      <Badge
                        className={`${URGENCIA_MAP[solicitacaoSelecionada.urgencia]?.badge} text-[10px]`}
                      >
                        {URGENCIA_MAP[solicitacaoSelecionada.urgencia]?.label}
                      </Badge>
                    </div>
                    <p className="font-bold text-slate-900 text-sm">
                      {TIPOS_SOLICITACAO_MAP[solicitacaoSelecionada.tipo]?.label} —{' '}
                      {solicitacaoSelecionada.equipamentoModelo || 'Equipamento não especificado'}
                    </p>
                    <p className="text-slate-600 bg-white p-3 rounded-xl border border-slate-200 text-xs">
                      {solicitacaoSelecionada.descricao}
                    </p>
                    {(solicitacaoSelecionada.solicitanteNome ||
                      solicitacaoSelecionada.contatoTelefone) && (
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                        <span>
                          Solicitante: <strong>{solicitacaoSelecionada.solicitanteNome}</strong>
                          {solicitacaoSelecionada.cargoSolicitante &&
                            ` (${solicitacaoSelecionada.cargoSolicitante})`}
                        </span>
                        {solicitacaoSelecionada.contatoTelefone && (
                          <span className="text-emerald-700 font-semibold flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {solicitacaoSelecionada.contatoTelefone}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* MUDANÇA DE STATUS (recebida → agendada → em_execucao → concluida) */}
                  <div className="space-y-2">
                    <Label htmlFor="novo-status" className="font-bold text-slate-800 text-xs">
                      Status do Atendimento *
                    </Label>
                    <Select
                      value={novoStatus}
                      onValueChange={(val) => setNovoStatus(val as StatusSolicitacao)}
                    >
                      <SelectTrigger id="novo-status" className="h-11 text-xs">
                        <SelectValue placeholder="Selecione o novo status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="recebida" className="text-xs">
                          1. Recebida (Aguardando análise da AltGruas)
                        </SelectItem>
                        <SelectItem value="agendada" className="text-xs">
                          2. Agendada (Equipe programada para ida ao canteiro)
                        </SelectItem>
                        <SelectItem value="em_execucao" className="text-xs">
                          3. Em Execução (Técnicos atuando no equipamento)
                        </SelectItem>
                        <SelectItem value="concluida" className="text-xs">
                          4. Concluída (Serviço executado com sucesso)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-slate-500">
                      {STATUS_SOLICITACAO_MAP[novoStatus]?.descricao}
                    </p>
                  </div>

                  {/* CAMPOS DE ORÇAMENTO (Se o fluxo for orcamento ou se quiser enviar proposta) */}
                  <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-[#FF8C42]" />
                        <Label className="font-bold text-amber-950 text-xs">
                          Proposta / Resposta de Orçamento
                        </Label>
                      </div>
                      <span className="text-[10px] uppercase font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                        Visível no Portal
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      Para clientes sem contrato ou serviços avulsos, defina os valores e prazos da
                      proposta técnica. A construtora verá este valor no portal.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label
                          htmlFor="valorOrcamento"
                          className="text-[11px] font-semibold text-slate-700"
                        >
                          Valor Estimado (R$)
                        </Label>
                        <Input
                          id="valorOrcamento"
                          type="number"
                          step="0.01"
                          placeholder="Ex: 2500.00"
                          value={valorOrcamentoStr}
                          onChange={(e) => setValorOrcamentoStr(e.target.value)}
                          className="h-10 text-xs bg-white"
                        />
                      </div>

                      <div className="sm:col-span-2 space-y-1">
                        <Label
                          htmlFor="respostaOrcamento"
                          className="text-[11px] font-semibold text-slate-700"
                        >
                          Descrição da Proposta Comercial
                        </Label>
                        <Textarea
                          id="respostaOrcamento"
                          rows={2}
                          placeholder="Ex: Inclui deslocamento, troca do contator principal e teste com carga de 1.000 kg."
                          value={respostaOrcamento}
                          onChange={(e) => setRespostaOrcamento(e.target.value)}
                          className="text-xs bg-white resize-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* VÍNCULO COM REGISTRO DE SERVIÇO / ORDEM DE SERVIÇO TÉCNICA */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="evento-vinculado"
                      className="font-bold text-slate-800 text-xs flex items-center gap-1.5"
                    >
                      <LinkIcon className="w-3.5 h-3.5 text-[#0F4C5C]" />
                      Vincular a um Registro Técnico Existente (Opcional ao Concluir)
                    </Label>
                    <Select value={eventoVinculadoId} onValueChange={setEventoVinculadoId}>
                      <SelectTrigger id="evento-vinculado" className="h-11 text-xs">
                        <SelectValue placeholder="Selecione um evento registrado no equipamento (opcional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nenhum" className="text-xs">
                          Nenhum registro vinculado
                        </SelectItem>
                        {eventosDoEquipamento.map((ev) => (
                          <SelectItem key={ev.id} value={ev.id} className="text-xs">
                            {new Date(ev.data).toLocaleDateString('pt-BR')} — {ev.titulo} ({ev.tipo}
                            )
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-slate-500">
                      Ao vincular, a construtora pode consultar o laudo/registro técnico formal
                      emitido pelo especialista AltGruas.
                    </p>
                  </div>
                </div>
              )}

              <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSolicitacaoSelecionada(null)}
                  disabled={salvando}
                  className="text-xs font-semibold h-10 px-4 min-h-[44px]"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  onClick={handleSalvarGestao}
                  disabled={salvando}
                  className="bg-[#0F4C5C] hover:bg-[#124955] text-white font-bold text-xs h-10 px-6 rounded-xl shadow-sm flex items-center gap-2 min-h-[44px]"
                >
                  {salvando ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#FF8C42]" />
                      <span>Atualizando...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#FF8C42]" />
                      <span>Salvar Alterações</span>
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <DisclaimerConformidade variant="box" />
        </>
      )}
    </div>
  )
}
