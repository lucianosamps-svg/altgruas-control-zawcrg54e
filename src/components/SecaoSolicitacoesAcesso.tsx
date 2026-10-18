import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  UserCheck,
  UserPlus,
  Mail,
  Phone,
  Building,
  MapPin,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Share2,
  Clock,
  Search,
  Filter,
  RefreshCw,
  Trash2,
  ShieldAlert,
} from 'lucide-react'
import {
  SolicitacaoAcesso,
  StatusSolicitacaoAcesso,
  PapelUsuario,
  Construtora,
} from '@/types/prontuario'
import {
  carregarSolicitacoesAcesso,
  atualizarStatusSolicitacaoAcesso,
  excluirSolicitacaoAcesso,
} from '@/services/solicitacoesAcessoService'
import {
  PAPEL_PRETENDIDO_ACESSO_MAP,
  STATUS_SOLICITACAO_ACESSO_MAP,
  CONTATO_FIXO_ALTGRUAS,
} from '@/data/contatoAltGruasData'
import { ModalNovoUsuario, UsuarioCriadoSucessoInfo } from '@/components/ModalNovoUsuario'
import { ModalConviteUsuario, ConviteUsuarioTarget } from '@/components/ModalConviteUsuario'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { useAuth } from '@/hooks/use-auth'
import { useApp } from '@/context/AppContext'

export function SecaoSolicitacoesAcesso() {
  const {
    profile,
    user,
    isAdmin,
    isGestor,
    canManageUsers,
    canAprovarSolicitacoesUsuariosEmpresa,
  } = useAuth()
  const podeAprovar = canAprovarSolicitacoesUsuariosEmpresa || canManageUsers || isAdmin || isGestor
  const { construtoras } = useApp()

  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoAcesso[]>([])
  const [carregando, setCarregando] = useState(false)
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')

  // Controle do Modal de Criar Usuário pré-preenchido
  const [modalNovoUsuarioOpen, setModalNovoUsuarioOpen] = useState(false)
  const [dadosPredefinidosUsuario, setDadosPredefinidosUsuario] = useState<{
    nome?: string
    email?: string
    papel?: PapelUsuario
    empresa?: string
    obra?: string
    telefone?: string
    solicitacaoAcessoId?: string
  } | null>(null)

  // Controle do Modal de Convite (ModalConviteUsuario)
  const [modalConviteOpen, setModalConviteOpen] = useState(false)
  const [conviteTarget, setConviteTarget] = useState<ConviteUsuarioTarget | null>(null)
  const [solicitacaoParaConvite, setSolicitacaoParaConvite] = useState<SolicitacaoAcesso | null>(
    null,
  )

  // Controle do Modal de Recusa
  const [modalRecusaOpen, setModalRecusaOpen] = useState(false)
  const [solicitacaoParaRecusar, setSolicitacaoParaRecusar] = useState<SolicitacaoAcesso | null>(
    null,
  )
  const [motivoRecusa, setMotivoRecusa] = useState('')
  const [processandoRecusa, setProcessandoRecusa] = useState(false)

  // Carregar dados
  const fetchSolicitacoes = useCallback(async () => {
    setCarregando(true)
    try {
      const lista = await carregarSolicitacoesAcesso()
      setSolicitacoes(lista)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    fetchSolicitacoes()
  }, [fetchSolicitacoes])

  // Escopo de construtora: se o usuário logado não for admin, filtra pela própria empresa
  const solicitacoesPorEscopo = useMemo(() => {
    if (isAdmin) return solicitacoes

    // Representante legal ou outro perfil vinculado à construtora
    const cId = profile?.construtoraId || profile?.clienteId
    const cObj = cId ? construtoras.find((c) => c.id === cId) : null
    const cNome = (profile?.construtoraNome || profile?.clienteNome || cObj?.nome || '')
      .trim()
      .toLowerCase()

    return solicitacoes.filter((sol) => {
      if (!cNome) return false
      const solEmpresa = (sol.empresa || '').trim().toLowerCase()
      return solEmpresa === cNome || solEmpresa.includes(cNome) || cNome.includes(solEmpresa)
    })
  }, [solicitacoes, isAdmin, profile, construtoras])

  // Filtragem
  const solicitacoesFiltradas = useMemo(() => {
    const termo = busca.toLowerCase().trim()
    return solicitacoesPorEscopo.filter((sol) => {
      if (filtroStatus !== 'todos' && sol.status !== filtroStatus) return false

      if (termo) {
        const nomeMatch = sol.nome.toLowerCase().includes(termo)
        const emailMatch = sol.email.toLowerCase().includes(termo)
        const telefoneMatch = sol.telefone.toLowerCase().includes(termo)
        const empresaMatch = sol.empresa.toLowerCase().includes(termo)
        const obraMatch = (sol.obra || '').toLowerCase().includes(termo)
        const papelMatch = (
          PAPEL_PRETENDIDO_ACESSO_MAP[sol.papelPretendido]?.label || sol.papelPretendido
        )
          .toLowerCase()
          .includes(termo)
        return nomeMatch || emailMatch || telefoneMatch || empresaMatch || obraMatch || papelMatch
      }
      return true
    })
  }, [solicitacoesPorEscopo, busca, filtroStatus])

  // Contadores operam sobre o escopo permitido
  const contadores = useMemo(() => {
    const pendentes = solicitacoesPorEscopo.filter((s) => s.status === 'pendente').length
    const aprovadas = solicitacoesPorEscopo.filter((s) => s.status === 'aprovada').length
    const convertidas = solicitacoesPorEscopo.filter((s) => s.status === 'convertida').length
    const recusadas = solicitacoesPorEscopo.filter((s) => s.status === 'recusada').length
    return { pendentes, aprovadas, convertidas, recusadas, total: solicitacoesPorEscopo.length }
  }, [solicitacoesPorEscopo])

  // Ação 1: Aprovar e Criar Usuário (Abre ModalNovoUsuario pré-preenchido)
  const handleAprovarECriar = (sol: SolicitacaoAcesso) => {
    // Mapear perfil pretendido para o perfil dos 9 da v2
    let papelAlvo: PapelUsuario = 'operador'
    const pret = sol.papelPretendido as string
    if (pret === 'admin') papelAlvo = 'admin'
    else if (pret === 'tecnico_manutencao') papelAlvo = 'tecnico_manutencao'
    else if (pret === 'tecnico_diagnostico') papelAlvo = 'tecnico_diagnostico'
    else if (pret === 'representante_legal' || pret === 'gestor') papelAlvo = 'representante_legal'
    else if (pret === 'engenheiro') papelAlvo = 'engenheiro'
    else if (pret === 'tecnico_seguranca' || pret === 'sst') papelAlvo = 'tecnico_seguranca'
    else if (pret === 'mestre_obra') papelAlvo = 'mestre_obra'
    else if (pret === 'operador') papelAlvo = 'operador'
    else if (pret === 'sinaleiro') papelAlvo = 'sinaleiro'

    setDadosPredefinidosUsuario({
      nome: sol.nome,
      email: sol.email,
      papel: papelAlvo,
      empresa: sol.empresa,
      obra: sol.obra,
      telefone: sol.telefone,
      solicitacaoAcessoId: sol.id,
    })
    setModalNovoUsuarioOpen(true)
  }

  // Callback ao criar usuário com sucesso
  const handleUsuarioCriadoSucesso = async (info: UsuarioCriadoSucessoInfo) => {
    const solicitacaoId = dadosPredefinidosUsuario?.solicitacaoAcessoId
    const nomeAlvo = dadosPredefinidosUsuario?.nome || info.nome

    if (solicitacaoId) {
      const respNome = profile?.nome || user?.email?.split('@')[0] || 'Admin AltGruas'
      const res = await atualizarStatusSolicitacaoAcesso({
        id: solicitacaoId,
        status: 'convertida',
        aprovadoPorId: user?.id,
        aprovadoPorNome: respNome,
        usuarioCriadoId: info.id,
      })

      if (res.ok) {
        toast.success(`Solicitação de ${nomeAlvo} aprovada e convertida em usuário com sucesso!`)
      } else {
        toast.error(
          `Usuário criado, mas houve falha ao atualizar o status da solicitação: ${res.error || 'Erro desconhecido'}.`,
        )
      }
      setDadosPredefinidosUsuario(null)
      await fetchSolicitacoes()
    }
  }

  // Ação 2: Enviar como Convite (Recurso Adicional Pedido pelo Usuário)
  const handleEnviarComoConvite = (sol: SolicitacaoAcesso) => {
    let papelAlvo: PapelUsuario = 'operador'
    const pret = sol.papelPretendido as string
    if (pret === 'admin') papelAlvo = 'admin'
    else if (pret === 'tecnico_manutencao') papelAlvo = 'tecnico_manutencao'
    else if (pret === 'tecnico_diagnostico') papelAlvo = 'tecnico_diagnostico'
    else if (pret === 'representante_legal' || pret === 'gestor') papelAlvo = 'representante_legal'
    else if (pret === 'engenheiro') papelAlvo = 'engenheiro'
    else if (pret === 'tecnico_seguranca' || pret === 'sst') papelAlvo = 'tecnico_seguranca'
    else if (pret === 'mestre_obra') papelAlvo = 'mestre_obra'
    else if (pret === 'operador') papelAlvo = 'operador'
    else if (pret === 'sinaleiro') papelAlvo = 'sinaleiro'

    setConviteTarget({
      nome: sol.nome,
      email: sol.email,
      telefone: sol.telefone,
      papel: papelAlvo,
      empresaNome: sol.empresa,
      obraNome: sol.obra,
    })
    setSolicitacaoParaConvite(sol)
    setModalConviteOpen(true)
  }

  // Concluir convite: marca como 'aprovada' (convite enviado)
  const handleConfirmarConviteEnviado = async () => {
    if (!solicitacaoParaConvite) return
    const respNome = profile?.nome || user?.email?.split('@')[0] || 'Admin AltGruas'
    const res = await atualizarStatusSolicitacaoAcesso({
      id: solicitacaoParaConvite.id,
      status: 'aprovada',
      aprovadoPorId: user?.id,
      aprovadoPorNome: respNome,
    })

    if (res.ok) {
      toast.success('Pedido marcado como "Aprovada / Convite Enviado"!')
      await fetchSolicitacoes()
    } else {
      toast.error(res.error || 'Erro ao atualizar status do pedido.')
    }
    setModalConviteOpen(false)
    setSolicitacaoParaConvite(null)
    setConviteTarget(null)
  }

  // Ação 3: Recusar solicitação
  const handleAbrirRecusa = (sol: SolicitacaoAcesso) => {
    setSolicitacaoParaRecusar(sol)
    setMotivoRecusa('')
    setModalRecusaOpen(true)
  }

  const handleConfirmarRecusa = async () => {
    if (!solicitacaoParaRecusar) return
    if (!motivoRecusa.trim()) {
      toast.error('Informe a justificativa da recusa (obrigatório).')
      return
    }

    setProcessandoRecusa(true)
    try {
      const respNome = profile?.nome || user?.email?.split('@')[0] || 'Admin AltGruas'
      const res = await atualizarStatusSolicitacaoAcesso({
        id: solicitacaoParaRecusar.id,
        status: 'recusada',
        motivoRecusa: motivoRecusa.trim(),
        aprovadoPorId: user?.id,
        aprovadoPorNome: respNome,
      })

      if (res.ok) {
        toast.success(`Solicitação de ${solicitacaoParaRecusar.nome} recusada e arquivada.`)
        setModalRecusaOpen(false)
        setSolicitacaoParaRecusar(null)
        setMotivoRecusa('')
        fetchSolicitacoes()
      } else {
        toast.error(res.error || 'Erro ao registrar recusa.')
      }
    } finally {
      setProcessandoRecusa(false)
    }
  }

  // Excluir (somente admin geral)
  const handleExcluir = async (id: string, nome: string) => {
    if (!confirm(`Deseja excluir permanentemente o registro de solicitação de "${nome}"?`)) {
      return
    }
    const res = await excluirSolicitacaoAcesso(id)
    if (res.ok) {
      toast.success('Solicitação excluída.')
      fetchSolicitacoes()
    } else {
      toast.error(res.error || 'Falha ao excluir registro.')
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* BANNER DE GOVERNANÇA */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#002B49] to-[#072433] text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EA6A1E]/20 text-[#EA6A1E] text-[11px] font-bold uppercase tracking-wider">
            <UserCheck className="w-3.5 h-3.5" />
            Controle de Cadastro AltGruas
          </div>
          <h3 className="text-lg md:text-xl font-black tracking-tight">
            Fila de Solicitações de Acesso ao App
          </h3>
          <p className="text-xs text-slate-200 max-w-2xl leading-relaxed">
            Pedidos recebidos pelo formulário público na tela de login. Conforme a regra de
            governança, <strong>nenhuma conta é criada automaticamente</strong>: a AltGruas avalia,
            cria o usuário pré-preenchido ou despacha o convite oficial.
          </p>
        </div>

        <Button
          onClick={fetchSolicitacoes}
          disabled={carregando}
          variant="outline"
          size="sm"
          className="bg-white/10 border-white/20 hover:bg-white/20 text-white font-bold text-xs gap-1.5 self-start md:self-auto shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />
          Atualizar Lista
        </Button>
      </div>

      {/* CARDS DE RESUMO POR STATUS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Pendentes */}
        <button
          type="button"
          onClick={() => setFiltroStatus(filtroStatus === 'pendente' ? 'todos' : 'pendente')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            filtroStatus === 'pendente'
              ? 'border-[#EA6A1E] bg-orange-50 ring-2 ring-[#EA6A1E]/30 shadow-sm'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">Aguardando Análise</span>
            {contadores.pendentes > 0 && (
              <span className="w-2.5 h-2.5 rounded-full bg-[#EA6A1E] animate-ping" />
            )}
          </div>
          <p className="text-2xl font-black text-[#002B49]">{contadores.pendentes}</p>{' '}
          <p className="text-[10px] text-slate-400 mt-0.5">Aguardando decisão</p>
        </button>

        {/* Convite Enviado / Aprovadas */}
        <button
          type="button"
          onClick={() => setFiltroStatus(filtroStatus === 'aprovada' ? 'todos' : 'aprovada')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            filtroStatus === 'aprovada'
              ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-300 shadow-sm'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <span className="text-xs text-slate-500 font-semibold mb-1 block">Convite Enviado</span>
          <p className="text-2xl font-black text-blue-700">{contadores.aprovadas}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Encaminhadas</p>
        </button>

        {/* Convertidas */}
        <button
          type="button"
          onClick={() => setFiltroStatus(filtroStatus === 'convertida' ? 'todos' : 'convertida')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            filtroStatus === 'convertida'
              ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-300 shadow-sm'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <span className="text-xs text-slate-500 font-semibold mb-1 block">Convertidas</span>
          <p className="text-2xl font-black text-emerald-700">{contadores.convertidas}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Usuário ativo</p>
        </button>

        {/* Recusadas */}
        <button
          type="button"
          onClick={() => setFiltroStatus(filtroStatus === 'recusada' ? 'todos' : 'recusada')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            filtroStatus === 'recusada'
              ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300 shadow-sm'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <span className="text-xs text-slate-500 font-semibold mb-1 block">Recusadas</span>
          <p className="text-2xl font-black text-rose-700">{contadores.recusadas}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">Arquivadas</p>
        </button>
      </div>

      {/* FILTROS E BUSCA */}
      <Card className="border border-slate-200 bg-white shadow-sm rounded-3xl overflow-hidden">
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Buscar por nome, e-mail, telefone, empresa, obra ou papel..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-9 text-xs h-9 rounded-xl"
              />
            </div>

            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger className="h-9 text-xs rounded-xl">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Status</SelectItem>
                <SelectItem value="pendente">Pendentes</SelectItem>
                <SelectItem value="aprovada">Aprovadas / Convite Enviado</SelectItem>
                <SelectItem value="convertida">Convertidas em Usuário</SelectItem>
                <SelectItem value="recusada">Recusadas</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {(busca || filtroStatus !== 'todos') && (
            <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
              <span>
                Mostrando <strong>{solicitacoesFiltradas.length}</strong> de{' '}
                <strong>{solicitacoesPorEscopo.length}</strong> solicitações de acesso
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setBusca('')
                  setFiltroStatus('todos')
                }}
                className="text-xs text-[#EA6A1E] hover:text-[#DD5D12] font-bold h-6 px-2"
              >
                Limpar filtros
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* LISTA DE SOLICITAÇÕES */}
      <div className="space-y-4">
        {solicitacoesFiltradas.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-slate-200 shadow-sm space-y-2">
            <UserCheck className="w-10 h-10 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-800">
              Nenhuma solicitação de acesso encontrada
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Quando alguém solicitar acesso pela tela de login, o pedido aparecerá aqui para
              análise e aprovação da coordenação.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {solicitacoesFiltradas.map((sol) => {
              const statusInfo = STATUS_SOLICITACAO_ACESSO_MAP[sol.status] || {
                label: sol.status,
                badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
              }
              const papelInfo = PAPEL_PRETENDIDO_ACESSO_MAP[sol.papelPretendido] || {
                label: sol.papelPretendido,
                descricao: '',
              }
              const isPendente = sol.status === 'pendente'
              const isConvertida = sol.status === 'convertida'
              const isRecusada = sol.status === 'recusada'

              return (
                <Card
                  key={sol.id}
                  className={`border rounded-3xl shadow-sm transition-all overflow-hidden bg-white ${
                    isPendente
                      ? 'border-amber-300 ring-1 ring-amber-300/40 bg-amber-50/10'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="p-5 md:p-6 space-y-4">
                    {/* Linha 1: Badges, papel pretendido e data */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isPendente && (
                          <Badge className="bg-[#EA6A1E] text-white font-black text-xs animate-pulse">
                            PENDENTE
                          </Badge>
                        )}
                        <Badge className={`${statusInfo.badgeClass} text-xs font-bold border`}>
                          {statusInfo.label}
                        </Badge>
                        <Badge className="bg-[#002B49]/10 text-[#002B49] border border-[#002B49]/20 text-xs font-bold">
                          Perfil pretendido: {papelInfo.label}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Recebido em {new Date(sol.createdAt).toLocaleString('pt-BR')}</span>
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleExcluir(sol.id, sol.nome)}
                            className="h-7 w-7 text-rose-500 hover:text-rose-700 hover:bg-rose-50 ml-1"
                            title="Excluir registro"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Linha 2: Dados cadastrais da solicitação */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Solicitante
                        </span>
                        <p className="font-bold text-slate-900 text-sm mt-0.5">{sol.nome}</p>
                        <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                          <Mail className="w-3 h-3 text-slate-400" />
                          {sol.email}
                        </p>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Telefone / WhatsApp
                        </span>
                        <a
                          href={`https://wa.me/55${sol.telefone.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 text-xs mt-1"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          {sol.telefone}
                        </a>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Empresa / Construtora
                        </span>
                        <p className="font-bold text-slate-800 text-xs mt-0.5 flex items-center gap-1">
                          <Building className="w-3.5 h-3.5 text-[#002B49]" />
                          {sol.empresa}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          Obra: {sol.obra || 'Não informada'}
                        </p>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Decisão / Responsável
                        </span>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {sol.aprovadoPorNome
                            ? `Por ${sol.aprovadoPorNome}`
                            : 'Pendente de análise'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {sol.updatedAt ? new Date(sol.updatedAt).toLocaleString('pt-BR') : '—'}
                        </p>
                      </div>
                    </div>

                    {/* Observação enviada */}
                    {sol.observacao && (
                      <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-slate-700 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Mensagem do Solicitante:
                        </span>
                        <p className="leading-relaxed whitespace-pre-wrap">{sol.observacao}</p>
                      </div>
                    )}

                    {/* Justificativa de Recusa se houver */}
                    {sol.status === 'recusada' && sol.motivoRecusa && (
                      <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-900 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block flex items-center gap-1">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Justificativa da Recusa:
                        </span>
                        <p className="leading-relaxed whitespace-pre-wrap">{sol.motivoRecusa}</p>
                      </div>
                    )}

                    {/* BOTÕES DE AÇÃO: Aprovar e Criar | Enviar como Convite | Recusar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          Contato Plantão AltGruas:{' '}
                          <strong>{CONTATO_FIXO_ALTGRUAS.telefoneFormatado}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Se já foi convertida, indicar status de conclusão e permitir reenvio de convite */}
                        {isConvertida ? (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Conta Ativa & Convertida
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleEnviarComoConvite(sol)}
                              className="border-emerald-600/30 text-emerald-800 hover:bg-emerald-50 font-semibold text-xs gap-1"
                              title="Reenviar dados de acesso ou link para o solicitante"
                            >
                              <Share2 className="w-3.5 h-3.5 text-[#EA6A1E]" />
                              <span>Reenviar Convite</span>
                            </Button>
                          </div>
                        ) : (
                          podeAprovar && (
                            <>
                              {/* Ação 1: Aprovar e Criar Usuário Direto */}
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleAprovarECriar(sol)}
                                className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs gap-1.5 shadow-sm"
                              >
                                <UserPlus className="w-3.5 h-3.5 text-white" />
                                <span>Aprovar e Criar Usuário</span>
                              </Button>

                              {/* Ação 2: Enviar como Convite */}
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleEnviarComoConvite(sol)}
                                className="border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10 font-bold text-xs gap-1.5"
                                title="Gera convite oficial via WhatsApp/cópia com senha padrão 123456"
                              >
                                <Share2 className="w-3.5 h-3.5 text-[#EA6A1E]" />
                                <span>Enviar como Convite</span>
                              </Button>

                              {/* Ação 3: Recusar */}
                              {!isRecusada && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleAbrirRecusa(sol)}
                                  className="text-rose-600 hover:text-rose-800 hover:bg-rose-50 font-semibold text-xs gap-1"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Recusar</span>
                                </Button>
                              )}
                            </>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* MODAL 1: NOVO USUÁRIO PRÉ-PREENCHIDO (REUTILIZAÇÃO DE ModalNovoUsuario) */}
      <ModalNovoUsuario
        open={modalNovoUsuarioOpen}
        onOpenChange={setModalNovoUsuarioOpen}
        construtoras={construtoras}
        isAdmin={isAdmin}
        dadosPredefinidos={dadosPredefinidosUsuario}
        onUsuarioCriado={handleUsuarioCriadoSucesso}
      />

      {/* MODAL 2: CONVITE DE USUÁRIO (REUTILIZAÇÃO DE ModalConviteUsuario) */}
      <ModalConviteUsuario
        open={modalConviteOpen}
        onOpenChange={(aberto) => {
          if (!aberto) {
            setModalConviteOpen(false)
            setConviteTarget(null)
            setSolicitacaoParaConvite(null)
          }
        }}
        usuario={conviteTarget}
        isAdmin={isAdmin}
        onConviteEnviado={handleConfirmarConviteEnviado}
      />

      {/* MODAL 3: RECUSA COM MOTIVO OBRIGATÓRIO */}
      <Dialog open={modalRecusaOpen} onOpenChange={setModalRecusaOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-rose-800 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-rose-600" />
              Recusar Solicitação de Acesso
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              A solicitação de <strong>{solicitacaoParaRecusar?.nome}</strong> (
              {solicitacaoParaRecusar?.empresa}) será arquivada como recusada.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 leading-relaxed text-[11px]">
              O motivo da recusa é de registro obrigatório para controle de conformidade e histórico
              cadastral da AltGruas.
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Motivo / Justificativa da Recusa *
              </Label>
              <Textarea
                required
                value={motivoRecusa}
                onChange={(e) => setMotivoRecusa(e.target.value)}
                placeholder="Ex: Construtora não possui contrato de locação ativo ou dados cadastrais não puderam ser verificados."
                rows={3}
                className="mt-1 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={processandoRecusa}
              onClick={() => setModalRecusaOpen(false)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={processandoRecusa}
              onClick={handleConfirmarRecusa}
              className="text-xs font-bold gap-1.5"
            >
              {processandoRecusa ? 'Arquivando...' : 'Confirmar Recusa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
