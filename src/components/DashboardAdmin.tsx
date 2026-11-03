import React, { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  Users,
  HardHat,
  Truck,
  DollarSign,
  TrendingUp,
  PlusCircle,
  Wrench,
  Layers,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  UserPlus,
  Building,
  KeyRound,
  FileSpreadsheet,
  Info,
  Sparkles,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Cliente, TipoCliente, Equipamento } from '@/types/prontuario'
import { carregarClientes } from '@/services/clientesService'
import {
  carregarAssinaturasWhitelabel,
  type AssinaturaWhitelabel,
} from '@/services/whitelabelService'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { CardInstalacaoApp } from '@/components/CardInstalacaoApp'
import { CompartilharAppCard } from '@/components/CompartilharAppCard'

interface DashboardAdminProps {
  onAbrirCadastro?: (
    tipo?: 'usuario' | 'construtora' | 'locadora' | 'prestadora' | 'equipamento' | 'obra',
  ) => void
}

export function DashboardAdmin({ onAbrirCadastro }: DashboardAdminProps) {
  const navigate = useNavigate()
  const { equipamentos, obras, eventos, alertasAtivos } = useApp()
  const { profile } = useAuth()

  const [clientes, setClientes] = useState<Cliente[]>([])
  const [assinaturasWhitelabel, setAssinaturasWhitelabel] = useState<AssinaturaWhitelabel[]>([])
  const [loadingClientes, setLoadingClientes] = useState(true)
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas')
  const [buscaCliente, setBuscaCliente] = useState('')

  useEffect(() => {
    let ativo = true
    setLoadingClientes(true)
    Promise.all([carregarClientes(), carregarAssinaturasWhitelabel()])
      .then(([cls, ass]) => {
        if (ativo) {
          setClientes(cls)
          setAssinaturasWhitelabel(ass)
        }
      })
      .catch((err) => console.error('Erro ao carregar dados do dashboard admin:', err))
      .finally(() => {
        if (ativo) setLoadingClientes(false)
      })
    return () => {
      ativo = false
    }
  }, [])

  // Agrupamento de clientes por categoria
  const construtoras = useMemo(() => clientes.filter((c) => c.tipo === 'construtora'), [clientes])
  const locadoras = useMemo(() => clientes.filter((c) => c.tipo === 'locadora'), [clientes])
  const prestadoras = useMemo(
    () => clientes.filter((c) => c.tipo === 'prestadora_servico'),
    [clientes],
  )

  // Mapeamento de obras por cliente_id / construtora_id
  const obrasPorCliente = useMemo(() => {
    const map = new Map<string, number>()
    obras.forEach((o) => {
      const cid = o.clienteId || o.construtoraId
      if (cid) {
        map.set(cid, (map.get(cid) || 0) + 1)
      }
    })
    return map
  }, [obras])

  // Mapeamento de equipamentos por cliente (via obra vinculada ou proprietário)
  const equipamentosPorCliente = useMemo(() => {
    const map = new Map<string, number>()
    const obraIdToClienteId = new Map<string, string>()
    obras.forEach((o) => {
      const cid = o.clienteId || o.construtoraId
      if (cid) obraIdToClienteId.set(o.id, cid)
    })

    equipamentos.forEach((eq) => {
      let clienteAlvoId = eq.proprietarioClienteId
      if (!clienteAlvoId && eq.obraId) {
        clienteAlvoId = obraIdToClienteId.get(eq.obraId)
      }
      if (clienteAlvoId) {
        map.set(clienteAlvoId, (map.get(clienteAlvoId) || 0) + 1)
      }
    })
    return map
  }, [equipamentos, obras])

  // CÁLCULO DE FATURAMENTO / COBRANÇA
  // Política do usuário:
  // - Clientes da base e NeRo (cliente_base === true || cliente_nero === true): grátis sem limite
  // - Não clientes / pagantes:
  //   * ≤3 equipamentos: R$ 199/mês fixo
  //   * 4 a 10 equipamentos: R$ 59 / equipamento / mês
  //   * 10+ equipamentos: R$ 49 / equipamento / mês
  //   * Locadoras parceiras: R$ 39 a R$ 49 / equip / mês (média R$ 44)
  // - Cobrança no piloto: MANUAL
  const metricasFaturamento = useMemo(() => {
    let clientesBaseNeroGratis = 0
    let clientesPagantes = 0
    let faturamentoMensalEstimado = 0
    let totalEquipamentosAlocados = 0

    clientes.forEach((cli) => {
      const qteEquip = equipamentosPorCliente.get(cli.id) || 0
      totalEquipamentosAlocados += qteEquip

      // Se for cliente base/NeRo (gratuidade na política)
      if (cli.clienteBase || cli.clienteNero) {
        clientesBaseNeroGratis++
        // Valor monetário direto da assinatura = R$ 0,00 (benefício contratual AltGruas)
      } else {
        // Cliente terceiro / pagante
        clientesPagantes++
        if (cli.tipo === 'locadora') {
          faturamentoMensalEstimado += qteEquip > 0 ? qteEquip * 44 : 199
        } else {
          if (qteEquip <= 3) {
            faturamentoMensalEstimado += 199
          } else if (qteEquip <= 10) {
            faturamentoMensalEstimado += qteEquip * 59
          } else {
            faturamentoMensalEstimado += qteEquip * 49
          }
        }
      }
    })

    return {
      clientesBaseNeroGratis,
      clientesPagantes,
      faturamentoMensalEstimado,
      totalEquipamentosAlocados,
      totalClientes: clientes.length,
    }
  }, [clientes, equipamentosPorCliente])

  // Filtragem da lista para exibição
  const clientesFiltrados = useMemo(() => {
    return clientes.filter((c) => {
      const matchTipo = categoriaFiltro === 'todas' || c.tipo === categoriaFiltro
      const matchBusca =
        !buscaCliente.trim() ||
        c.razaoSocial.toLowerCase().includes(buscaCliente.toLowerCase()) ||
        (c.nomeFantasia && c.nomeFantasia.toLowerCase().includes(buscaCliente.toLowerCase())) ||
        (c.cnpj && c.cnpj.includes(buscaCliente)) ||
        (c.representanteLegal &&
          c.representanteLegal.toLowerCase().includes(buscaCliente.toLowerCase()))
      return matchTipo && matchBusca
    })
  }, [clientes, categoriaFiltro, buscaCliente])

  return (
    <div className="space-y-8 animate-fade-in">
      {/* CABEÇALHO DO DASHBOARD ADMIN */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-r from-[#002B49] via-[#003D7A] to-[#004A99] p-6 sm:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-80 h-80 bg-[#F48024]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2">
            <Badge className="bg-[#F48024] text-white hover:bg-[#F48024] border-none font-bold text-xs uppercase tracking-wider px-2.5 py-0.5">
              Painel do Administrador
            </Badge>
            <span className="text-xs text-white/80">AltGruas Control · Gestão Central</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Visão Geral de Clientes & Faturamento
          </h1>
          <p className="text-xs sm:text-sm text-white/80 max-w-2xl leading-relaxed">
            Acompanhe o número total de empresas parceiras divididas por segmento (construtoras,
            locadoras e prestadoras), status comercial e projeção de faturamento do aplicativo.
          </p>
        </div>

        {/* Ações rápidas do cabeçalho */}
        <div className="relative z-10 flex flex-wrap items-center gap-2">
          <Button
            onClick={() => (onAbrirCadastro ? onAbrirCadastro() : navigate('/cadastros'))}
            className="bg-[#F48024] hover:bg-[#E06F16] text-white font-bold text-xs h-10 px-4 rounded-xl shadow-md gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Central de Cadastros</span>
          </Button>

          <Button
            asChild
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-10 px-4 rounded-xl font-bold"
          >
            <Link to="/clientes">
              <Building2 className="w-4 h-4 mr-1.5" />
              <span>Gerenciar Clientes</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* BLOCO 1: CARDS DE CLIENTES POR CATEGORIA */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Clientes */}
        <div
          onClick={() => setCategoriaFiltro('todas')}
          className={`p-5 rounded-2xl bg-white border cursor-pointer transition-all shadow-sm ${
            categoriaFiltro === 'todas'
              ? 'ring-2 ring-[#004A99] border-[#004A99]'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total de Clientes
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#004A99]/10 text-[#004A99] flex items-center justify-center font-bold">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{clientes.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Empresas com contrato ou canteiro ativo</p>
        </div>

        {/* Construtoras */}
        <div
          onClick={() =>
            setCategoriaFiltro(categoriaFiltro === 'construtora' ? 'todas' : 'construtora')
          }
          className={`p-5 rounded-2xl bg-white border cursor-pointer transition-all shadow-sm ${
            categoriaFiltro === 'construtora'
              ? 'ring-2 ring-[#004A99] border-[#004A99]'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Construtoras
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#004A99]/10 text-[#004A99] flex items-center justify-center font-bold">
              <Building className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#004A99] mt-2">{construtoras.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Titulares de obras e canteiros</p>
        </div>

        {/* Locadoras */}
        <div
          onClick={() => setCategoriaFiltro(categoriaFiltro === 'locadora' ? 'todas' : 'locadora')}
          className={`p-5 rounded-2xl bg-white border cursor-pointer transition-all shadow-sm ${
            categoriaFiltro === 'locadora'
              ? 'ring-2 ring-[#F48024] border-[#F48024]'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Locadoras
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#F48024]/10 text-[#F48024] flex items-center justify-center font-bold">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-[#F48024] mt-2">{locadoras.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Proprietárias de frotas e maquinários</p>
        </div>

        {/* Prestadoras de Serviço */}
        <div
          onClick={() =>
            setCategoriaFiltro(
              categoriaFiltro === 'prestadora_servico' ? 'todas' : 'prestadora_servico',
            )
          }
          className={`p-5 rounded-2xl bg-white border cursor-pointer transition-all shadow-sm ${
            categoriaFiltro === 'prestadora_servico'
              ? 'ring-2 ring-emerald-600 border-emerald-600'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Prestadoras
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <HardHat className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-black text-emerald-600 mt-2">{prestadoras.length}</div>
          <p className="text-[11px] text-slate-500 mt-1">Empresas técnicas de montagem e suporte</p>
        </div>
      </div>

      {/* BLOCO 2: "QUANDO O APP TÁ FATURANDO" — INDICADOR DE FATURAMENTO E COBRANÇA */}
      <Card className="border border-slate-200/90 bg-gradient-to-br from-white via-slate-50/50 to-orange-50/30 shadow-sm rounded-3xl overflow-hidden">
        <CardHeader className="p-6 border-b border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-700 flex items-center justify-center shrink-0 shadow-sm">
                <DollarSign className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg font-black text-slate-900 tracking-tight">
                    Faturamento & Modelo de Cobrança do App
                  </CardTitle>
                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold">
                    Piloto: Cobrança Manual
                  </Badge>
                </div>
                <CardDescription className="text-xs text-slate-500 mt-0.5">
                  Previsão de receita mensal calculada conforme a política de precificação vigente
                  do AltGruas Control
                </CardDescription>
              </div>
            </div>

            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-slate-300 text-slate-700 hover:bg-white text-xs h-9 rounded-xl font-bold self-start sm:self-auto"
            >
              <Link to="/termos?modo=leitura">
                <Info className="w-3.5 h-3.5 mr-1 text-[#F48024]" />
                <span>Ver Política de Preços</span>
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Métricas do Faturamento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Clientes da Base AltGruas (Grátis) */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Clientes Base / NeRo
              </span>
              <div className="text-2xl font-black text-[#004A99]">
                {metricasFaturamento.clientesBaseNeroGratis}
              </div>
              <p className="text-[11px] text-slate-500">
                Acesso gratuito sem limite (benefício contratual)
              </p>
            </div>

            {/* Clientes Pagantes / Em Cobrança */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Clientes Pagantes Estimados
              </span>
              <div className="text-2xl font-black text-[#F48024]">
                {metricasFaturamento.clientesPagantes}
              </div>
              <p className="text-[11px] text-slate-500">
                Empresas fora da base ou locadoras parceiras
              </p>
            </div>

            {/* Faturamento Mensal Projetado (Frota + Whitelabel) */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Faturamento Mensal Estimado
              </span>
              <div className="text-2xl font-black text-emerald-600">
                {(
                  metricasFaturamento.faturamentoMensalEstimado +
                  assinaturasWhitelabel.filter((a) => a.status === 'ativa').length * 297
                ).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
              </div>
              <p className="text-[11px] text-slate-500">
                Frota + Whitelabel (R$ 297/mês por licença)
              </p>
            </div>

            {/* Equipamentos Alocados */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                Equipamentos em Operação
              </span>
              <div className="text-2xl font-black text-slate-900">{equipamentos.length}</div>
              <p className="text-[11px] text-slate-500">
                {obras.length} obras cadastradas nos canteiros
              </p>
            </div>
          </div>

          {/* Tabela Resumo da Política de Cobrança Manual + Card Whitelabel */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <strong className="text-slate-900 font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Regras de Cobrança Aplicadas na Versão Piloto:
              </strong>
              <span className="text-[11px] text-slate-500 font-mono">
                Decisão Permanente do Usuário
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 pt-1 text-[11px]">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="font-bold text-slate-800 block">Clientes Base e NeRo</span>
                <span className="text-slate-600">Grátis sem limite de equipamentos</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="font-bold text-slate-800 block">Não Clientes (≤3 equip.)</span>
                <span className="text-slate-600">R$ 199,00 / mês fixo</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="font-bold text-slate-800 block">Não Clientes (4 a 10 equip.)</span>
                <span className="text-slate-600">R$ 59,00 / equip. / mês (10+: R$ 49)</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="font-bold text-slate-800 block">Locadoras Parceiras</span>
                <span className="text-slate-600">R$ 39,00 a R$ 49,00 / equip. / mês</span>
              </div>
              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#004A99] block">Whitelabel</span>
                  <Badge className="bg-[#F48024] text-white text-[9px] px-1 py-0 h-4">
                    Marca Completa
                  </Badge>
                </div>
                <span className="text-slate-700 font-semibold block mt-0.5">R$ 297,00 / mês</span>
                <span className="text-[10px] text-slate-500">
                  {assinaturasWhitelabel.filter((a) => a.status === 'ativa').length} ativa(s)
                </span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200">
              <p className="text-[11px] text-slate-500 italic">
                * Nota: A cobrança no piloto é operada de forma manual pela administração da
                AltGruas (PIX/transferência com conciliação manual).
              </p>
              <Link
                to="/whitelabel"
                className="text-xs font-bold text-[#004A99] hover:text-[#002B49] flex items-center gap-1 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#F48024]" />
                <span>Gerenciar Assinantes Whitelabel &rarr;</span>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* CTA FIXO DE INSTALAÇÃO DO APP — aparece sempre, mesmo com o app já instalado (recuperação de atalho) */}
      <CardInstalacaoApp />

      {/* BLOCO 3: LISTA DOS CLIENTES (QUEM SÃO ELES, SEPARADOS POR CATEGORIA) */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#004A99]" />
              Quem são os Clientes ({clientesFiltrados.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Empresas cadastradas no banco de dados com seus respectivos canteiros e equipamentos
            </p>
          </div>

          {/* Busca rápida */}
          <div className="w-full sm:w-72">
            <Input
              value={buscaCliente}
              onChange={(e) => setBuscaCliente(e.target.value)}
              placeholder="Buscar por nome, razão ou CNPJ..."
              className="text-xs h-9 bg-slate-50 rounded-xl"
            />
          </div>
        </div>

        {/* Abas / Filtro rápido por categoria */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-100">
          <Button
            size="sm"
            variant={categoriaFiltro === 'todas' ? 'default' : 'outline'}
            onClick={() => setCategoriaFiltro('todas')}
            className={`text-xs h-8 rounded-lg ${
              categoriaFiltro === 'todas' ? 'bg-[#004A99] text-white' : ''
            }`}
          >
            Todos ({clientes.length})
          </Button>
          <Button
            size="sm"
            variant={categoriaFiltro === 'construtora' ? 'default' : 'outline'}
            onClick={() => setCategoriaFiltro('construtora')}
            className={`text-xs h-8 rounded-lg ${
              categoriaFiltro === 'construtora' ? 'bg-[#004A99] text-white' : ''
            }`}
          >
            Construtoras ({construtoras.length})
          </Button>
          <Button
            size="sm"
            variant={categoriaFiltro === 'locadora' ? 'default' : 'outline'}
            onClick={() => setCategoriaFiltro('locadora')}
            className={`text-xs h-8 rounded-lg ${
              categoriaFiltro === 'locadora' ? 'bg-[#F48024] text-white' : ''
            }`}
          >
            Locadoras ({locadoras.length})
          </Button>
          <Button
            size="sm"
            variant={categoriaFiltro === 'prestadora_servico' ? 'default' : 'outline'}
            onClick={() => setCategoriaFiltro('prestadora_servico')}
            className={`text-xs h-8 rounded-lg ${
              categoriaFiltro === 'prestadora_servico' ? 'bg-emerald-600 text-white' : ''
            }`}
          >
            Prestadoras ({prestadoras.length})
          </Button>
        </div>

        {/* Tabela dos Clientes */}
        {loadingClientes ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Carregando clientes cadastrados...
          </div>
        ) : clientesFiltrados.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Nenhum cliente encontrado para os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-3">Cliente / Empresa</th>
                  <th className="py-3 px-3">Categoria</th>
                  <th className="py-3 px-3">CNPJ</th>
                  <th className="py-3 px-3">Resp. Legal</th>
                  <th className="py-3 px-3 text-center">Obras</th>
                  <th className="py-3 px-3 text-center">Equipamentos</th>
                  <th className="py-3 px-3">Condição Comercial</th>
                  <th className="py-3 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clientesFiltrados.map((cli) => {
                  const qtdObras = obrasPorCliente.get(cli.id) || 0
                  const qtdEquip = equipamentosPorCliente.get(cli.id) || 0

                  return (
                    <tr key={cli.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        <div className="font-bold">{cli.nomeFantasia || cli.razaoSocial}</div>
                        {cli.nomeFantasia && cli.nomeFantasia !== cli.razaoSocial && (
                          <div className="text-[11px] text-slate-500 truncate max-w-xs font-normal">
                            {cli.razaoSocial}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {cli.tipo === 'construtora' ? (
                          <Badge className="bg-[#004A99] text-white border-none text-[10px] font-bold">
                            CONSTRUTORA
                          </Badge>
                        ) : cli.tipo === 'locadora' ? (
                          <Badge className="bg-[#F48024] text-white border-none text-[10px] font-bold">
                            LOCADORA
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-600 text-white border-none text-[10px] font-bold">
                            PRESTADORA
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600 text-[11px]">
                        {cli.cnpj || '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        {cli.representanteLegal || 'Não informado'}
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-800">{qtdObras}</td>
                      <td className="py-3 px-3 text-center font-bold text-[#004A99]">{qtdEquip}</td>
                      <td className="py-3 px-3">
                        {cli.clienteBase || cli.clienteNero ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Cliente Base (Grátis)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                            Cobrança Manual
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Button
                          asChild
                          variant="ghost"
                          size="sm"
                          className="text-xs font-bold text-[#004A99] hover:bg-blue-50 h-7 px-2"
                        >
                          <Link to="/clientes">
                            <span>Ver</span>
                            <ChevronRight className="w-3 h-3 ml-0.5" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* BLOCO 4: COMPARTILHAR APP */}
      <CompartilharAppCard />

      {/* BLOCO 5: DISCLAIMER NERO */}
      <DisclaimerConformidade variant="footer" />
    </div>
  )
}
