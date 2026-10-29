import React, { useMemo, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Building2,
  Wrench,
  AlertTriangle,
  Clock,
  Layers,
  FileText,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileCheck,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Compass,
  ExternalLink,
  HardHat,
  Info,
} from 'lucide-react'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BannerComercialPortal } from '@/components/portal/BannerComercialPortal'
import { BannerModoDemoPortal } from '@/components/portal/BannerModoDemoPortal'
import { avaliarStatusConstrutora, CONTATO_PLANTAO_ALTGRUAS } from '@/services/politicaUsoService'
import { Lock, Sparkles } from 'lucide-react'

export default function PortalDashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  const { equipamentos, obras, alertasAtivos, construtoras } = useApp()
  const {
    profile,
    canSolicitarAtendimento,
    canSolicitarCotacao,
    canSolicitarServico,
    canAcessarModulo,
  } = useAuth()

  // O banner comercial aparece APENAS para o perfil de gestor com canSolicitarCotacao (nunca para técnicos ou perfis sem permissão)
  const isGestorComercial = Boolean(canSolicitarCotacao)

  // Se a rota tiver hash #obras, rolar suavemente até a seção
  useEffect(() => {
    if (location.hash === '#obras') {
      const el = document.getElementById('obras')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }, [location.hash])

  // Construtora vinculada ao perfil logado
  const construtoraVinculada = useMemo(() => {
    if (!profile?.construtoraId) return null
    return construtoras.find((c) => c.id === profile.construtoraId) || null
  }, [construtoras, profile?.construtoraId])

  const construtoraNome =
    construtoraVinculada?.nome ||
    profile?.construtoraNome ||
    (profile?.construtoraId ? 'Sua Construtora' : 'Construtora Parceira')

  // Obras da construtora
  const empresaId = profile?.clienteId || profile?.construtoraId
  const minhasObras = useMemo(() => {
    if (!empresaId) return obras
    return obras.filter((o) => o.construtoraId === empresaId || o.clienteId === empresaId)
  }, [obras, empresaId])

  const obrasIds = useMemo(() => new Set(minhasObras.map((o) => o.id)), [minhasObras])

  // Equipamentos da construtora (alocados nas obras dela ou de sua propriedade)
  const meusEquipamentos = useMemo(() => {
    return equipamentos.filter(
      (eq) => obrasIds.has(eq.obraId) || (empresaId && eq.proprietarioClienteId === empresaId),
    )
  }, [equipamentos, obrasIds, empresaId])

  // Avaliação da política de uso
  const estadoDemo = useMemo(() => {
    return avaliarStatusConstrutora(construtoraVinculada, meusEquipamentos.length)
  }, [construtoraVinculada, meusEquipamentos.length])

  const meusEquipamentosIds = useMemo(
    () => new Set(meusEquipamentos.map((e) => e.id)),
    [meusEquipamentos],
  )

  // Alertas pertinentes apenas aos equipamentos desta construtora
  const meusAlertas = useMemo(() => {
    return alertasAtivos.filter((a) => meusEquipamentosIds.has(a.equipamentoId))
  }, [alertasAtivos, meusEquipamentosIds])

  // Métricas
  const totalEquipamentos = meusEquipamentos.length
  const emOperacao = meusEquipamentos.filter((e) => e.status === 'em_obra').length
  const emManutencao = meusEquipamentos.filter((e) => e.status === 'em_manutencao').length
  const parados = meusEquipamentos.filter((e) => e.status === 'parado').length

  const obrasMap = useMemo(() => new Map(obras.map((o) => [o.id, o])), [obras])

  return (
    <div className="space-y-8 animate-fade-in">
      {/* BANNER DE STATUS DA POLÍTICA DE USO (DEMO / CLIENTE / SUSPENSO) */}
      <BannerModoDemoPortal
        estadoDemo={estadoDemo}
        construtoraNome={construtoraNome}
        totalEquipamentos={totalEquipamentos}
      />

      {/* BANNER COMERCIAL CONSULTIVO: estritamente ao gestor com canSolicitarCotacao */}
      {isGestorComercial && estadoDemo.isCliente && <BannerComercialPortal />}

      {/* ATALHO RÁPIDO PARA O MÓDULO DE DOCUMENTOS & CONTRATO (apenas se perfil tiver acesso ao módulo) */}
      {canAcessarModulo('Documentos & Contrato') && (
        <Card className="border border-slate-200/80 bg-white shadow-sm p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#004A99]/10 text-[#004A99] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-900">
                Documentos da AltGruas, Técnicos & Contrato Vigente
              </h4>
              <p className="text-xs text-slate-500">
                Acesse e baixe certidões, ARTs, apólices, contratos sociais e perfis dos técnicos
                vinculados à sua obra em até 2 cliques.
              </p>
            </div>
          </div>
          <Link
            to="/portal/documentos"
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold transition-colors shadow-sm"
          >
            <span>Acessar Documentos</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </Card>
      )}

      {/* CABEÇALHO DO PORTAL DO CLIENTE */}
      <div className="bg-gradient-to-r from-[#0F4C5C] to-[#176B82] rounded-3xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-bold tracking-wide uppercase">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF8C42]" />
              Portal do Cliente · Somente Leitura
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight">{construtoraNome}</h2>
            <p className="text-xs md:text-sm text-white/80 max-w-xl">
              Acompanhamento em tempo real de controles operacionais conforme NR-18/NR-35,
              manutenções técnicas e documentos rastreados das gruas e elevadores alocados nos seus
              canteiros.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
            {(canSolicitarAtendimento || canSolicitarServico) && (
              <Button
                asChild
                className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold text-xs h-10 shadow-md"
              >
                <Link to="/portal/solicitacoes">
                  <Wrench className="w-4 h-4 mr-1.5" />
                  Nova Solicitação / Atendimento
                </Link>
              </Button>
            )}

            {canSolicitarCotacao && (
              <Button
                asChild
                variant="outline"
                className="bg-white/10 hover:bg-white/20 text-white border-white/30 font-bold text-xs h-10 shadow-md"
              >
                <Link to="/portal/solicitacoes?tipo=orcamento">
                  <Sparkles className="w-4 h-4 mr-1.5 text-[#FF8C42]" />
                  Solicitar Cotação / Orçamento
                </Link>
              </Button>
            )}

            {canAcessarModulo('Relatórios NR 18/35') && (
              <Button
                asChild
                variant="outline"
                className="bg-white/10 hover:bg-white/20 text-white border-white/30 font-bold text-xs h-10 shadow-md"
              >
                <Link to="/portal/relatorios">
                  <FileText className="w-4 h-4 mr-1.5" />
                  Relatórios & Laudos NR 18/35
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* CARD EM DESTAQUE: DADOS DA CONSTRUTORA */}
      <Card className="border border-slate-200/80 shadow-sm rounded-3xl overflow-hidden bg-white">
        <CardHeader className="bg-slate-50/70 border-b border-slate-100 p-5 md:px-7 md:py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-[#0F4C5C]">
                  Dados da Construtora
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Ficha cadastral da sua empresa registrada na AltGruas
                </CardDescription>
              </div>
            </div>

            <Badge
              variant="outline"
              className="text-[11px] font-semibold text-slate-600 bg-white border-slate-200 self-start sm:self-auto"
            >
              Somente Leitura
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-5 md:p-7">
          {construtoraVinculada ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 text-xs">
                {/* Razão Social / Nome */}
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    Razão Social / Nome Fantasia
                  </span>
                  <p className="text-sm font-bold text-slate-900 break-words">
                    {construtoraVinculada.nome || '—'}
                  </p>
                </div>

                {/* CNPJ */}
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCheck className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    CNPJ
                  </span>
                  <p className="text-sm font-mono font-bold text-slate-900">
                    {construtoraVinculada.cnpj || '—'}
                  </p>
                </div>

                {/* Contato / Engenheiro Responsável */}
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    Contato / Responsável
                  </span>
                  <p className="text-sm font-semibold text-slate-900 break-words">
                    {construtoraVinculada.contato || '—'}
                  </p>
                </div>

                {/* E-mail */}
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#FF8C42]" />
                    E-mail
                  </span>
                  <p className="text-sm text-slate-800 break-all font-medium">
                    {construtoraVinculada.email ? (
                      <a
                        href={`mailto:${construtoraVinculada.email}`}
                        className="hover:text-[#0F4C5C] hover:underline"
                      >
                        {construtoraVinculada.email}
                      </a>
                    ) : (
                      '—'
                    )}
                  </p>
                </div>

                {/* Telefone */}
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#FF8C42]" />
                    Telefone
                  </span>
                  <p className="text-sm font-mono text-slate-900 font-semibold">
                    {construtoraVinculada.telefone ? (
                      <a
                        href={`tel:${construtoraVinculada.telefone}`}
                        className="hover:text-[#0F4C5C]"
                      >
                        {construtoraVinculada.telefone}
                      </a>
                    ) : (
                      '—'
                    )}
                  </p>
                </div>

                {/* Endereço */}
                <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FF8C42]" />
                    Endereço
                  </span>
                  <p className="text-sm text-slate-800 break-words">
                    {construtoraVinculada.endereco || '—'}
                  </p>
                </div>
              </div>
            </div>
          ) : profile?.construtoraId ? (
            /* Construtora vinculada pelo ID mas ainda carregando ou não encontrada na lista */
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Razão Social / Nome
                  </span>
                  <p className="text-sm font-bold text-slate-900">
                    {profile.construtoraNome || 'Sua Construtora'}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    E-mail do Usuário
                  </span>
                  <p className="text-sm text-slate-800">{profile.email || '—'}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Status do Vínculo
                  </span>
                  <p className="text-xs font-semibold text-emerald-700">
                    ✓ Conectado à base AltGruas
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Estado vazio amigável se o usuário não tiver construtora vinculada */
            <div className="p-6 text-center rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
              <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center mx-auto">
                <Info className="w-5 h-5 text-slate-500" />
              </div>
              <h4 className="text-sm font-bold text-slate-800">
                Nenhuma construtora vinculada à sua conta
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                O seu perfil ainda não foi associado a uma empresa cadastrada. Solicite à equipe de
                administração da AltGruas a vinculação do seu cadastro.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* CARDS DE INDICADORES (KPIs DA CONSTRUTORA) — Bloqueados ou restritos na Demonstração (Seção 4.3) */}
      {estadoDemo.recursosBloqueados.indicadoresAvancados ? (
        <Card className="border border-amber-200 bg-amber-50/40 shadow-sm rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-amber-950">
                    Indicadores Avançados e Gestão Integrada NeRo
                  </h4>
                  <Badge
                    variant="outline"
                    className="text-[10px] bg-amber-100 text-amber-800 border-amber-300"
                  >
                    Exclusivo Clientes
                  </Badge>
                </div>
                <p className="text-xs text-amber-900 mt-0.5">
                  Painel de indicadores gerenciais, telemetria e matriz NeRo reservados aos perfis
                  de Cliente da Base e Cliente NeRo (Seção 4.3 da Política).
                </p>
              </div>
            </div>
            <div className="text-xs font-semibold text-amber-900">
              Frota atual: <strong>{totalEquipamentos}/1 equipamento</strong>
            </div>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          <Card className="border border-slate-200/80 shadow-sm rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Equipamentos em Canteiro
                </span>
                <div className="w-10 h-10 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#0F4C5C]">{totalEquipamentos}</span>
                <span className="text-xs font-medium text-slate-500">unidades</span>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                Alocados em {minhasObras.length} obra(s)
              </p>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/80 shadow-sm rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Em Operação Normal
                </span>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-emerald-700">{emOperacao}</span>
                <span className="text-xs font-medium text-slate-500">ativos</span>
              </div>
              <p className="mt-3 text-xs text-emerald-600 font-semibold">
                Disponíveis para os trabalhos
              </p>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/80 shadow-sm rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Em Manutenção / Revisão
                </span>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Wrench className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-amber-600">{emManutencao}</span>
                <span className="text-xs font-medium text-slate-500">unidade(s)</span>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {parados > 0 ? `${parados} parada(s) preventiva` : 'Revisões da AltGruas'}
              </p>
            </CardContent>
          </Card>

          <Card
            className={`border shadow-sm rounded-2xl ${
              meusAlertas.length > 0 ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200/80'
            }`}
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Alertas de Validade
                </span>
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    meusAlertas.length > 0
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
                    meusAlertas.length > 0 ? 'text-[#E76F51]' : 'text-emerald-700'
                  }`}
                >
                  {meusAlertas.length}
                </span>
                <span className="text-xs font-medium text-slate-500">pendências</span>
              </div>
              {canAcessarModulo('Alertas') ? (
                <p className="mt-3 text-xs font-semibold">
                  <Link
                    to="/portal/alertas"
                    className="text-[#FF8C42] hover:underline flex items-center"
                  >
                    Central de Alertas & Vencimentos <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </Link>
                </p>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  {meusAlertas.length > 0 ? `${meusAlertas.length} pendência(s)` : 'Sem pendências'}
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* SEÇÃO: NOSSAS OBRAS */}
      <div id="obras" className="space-y-4 scroll-mt-20">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#FF8C42]" />
              Nossas Obras
            </h3>
            <p className="text-xs text-slate-500">
              Canteiros ativos com equipamentos sob gestão e acompanhamento da AltGruas
            </p>
          </div>

          <Badge
            variant="outline"
            className="text-xs font-semibold text-slate-600 bg-white border-slate-200"
          >
            {minhasObras.length} obra(s) cadastrada(s)
          </Badge>
        </div>

        {estadoDemo.isDemo && minhasObras.length > 1 ? (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs mb-3 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#FF8C42]" />
              Gestão Multiobra Reservada (Seção 4.3 da Política de Uso)
            </div>
            <p className="text-[11px] text-amber-900 leading-relaxed">
              No Modo Demonstração, o acesso concentra-se em 1 equipamento alocado. O painel
              unificado multiobra é reservado aos clientes da base e pacotes NeRo.
            </p>
          </div>
        ) : null}

        {minhasObras.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mx-auto">
              <Building2 className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-800">
              Nenhuma obra vinculada à sua construtora
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Assim que a equipe da AltGruas cadastrar ou associar seus canteiros de obras, eles
              aparecerão aqui com o status, endereço, responsáveis e equipamentos alocados.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {minhasObras.slice(0, estadoDemo.isDemo ? 1 : undefined).map((obra) => {
              const eqsObra = equipamentos.filter((e) => e.obraId === obra.id)
              const eqsIds = new Set(eqsObra.map((e) => e.id))
              const pendenciasObra = alertasAtivos.filter((a) => eqsIds.has(a.equipamentoId))

              return (
                <Card
                  key={obra.id}
                  onClick={() => navigate(`/portal/obras/${obra.id}`)}
                  className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden cursor-pointer group flex flex-col justify-between bg-white"
                >
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF8C42] truncate">
                        {obra.cliente || construtoraNome}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-slate-50 text-slate-700 font-semibold shrink-0"
                      >
                        {eqsObra.length} eq. alocado{eqsObra.length !== 1 ? 's' : ''}
                      </Badge>
                    </div>

                    <div>
                      <h4 className="text-base md:text-lg font-bold text-slate-900 group-hover:text-[#0F4C5C] transition-colors line-clamp-1">
                        {obra.nome}
                      </h4>
                      <div className="text-xs text-slate-500 mt-1 space-y-1.5">
                        <p className="flex items-start gap-1.5 line-clamp-2">
                          <MapPin className="w-3.5 h-3.5 text-[#FF8C42] shrink-0 mt-0.5" />
                          <span>{obra.endereco || 'Endereço não informado'}</span>
                        </p>
                        {obra.endereco && (
                          <div className="pt-0.5">
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                obra.endereco,
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#004A99] hover:text-[#002B49] text-[11px] font-bold transition-colors border border-blue-200"
                              title="Abrir localização no Google Maps"
                            >
                              <Compass className="w-3.5 h-3.5 text-[#004A99]" />
                              <span>Ver no mapa (Google Maps)</span>
                              <ExternalLink className="w-3 h-3 opacity-70" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                      <p className="flex items-center gap-1.5 truncate">
                        <Building2 className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
                        <span className="truncate">
                          Construtora:{' '}
                          <strong className="text-slate-800">
                            {obra.cliente || construtoraNome}
                          </strong>
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 truncate">
                        <HardHat className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
                        <span className="truncate">
                          Responsável Técnico: <strong>{obra.responsavelTecnico || '—'}</strong>
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 truncate">
                        <Phone className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                        <span className="truncate">
                          Contato (Tel/WhatsApp):{' '}
                          <strong className="text-slate-900">{obra.contato || '—'}</strong>
                        </span>
                      </p>
                      {obra.dataInicio && (
                        <p className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
                          <span>
                            Início da Obra:{' '}
                            <strong>{new Date(obra.dataInicio).toLocaleDateString('pt-BR')}</strong>
                          </span>
                        </p>
                      )}
                    </div>

                    {/* Resumo de equipamentos */}
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                        Equipamentos alocados:
                      </span>
                      {eqsObra.length === 0 ? (
                        <span className="text-xs text-slate-400 italic">
                          Nenhum equipamento alocado
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {eqsObra.slice(0, 3).map((eq) => (
                            <span
                              key={eq.id}
                              className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700"
                            >
                              {eq.fabricante} {eq.modelo}
                            </span>
                          ))}
                          {eqsObra.length > 3 && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-600">
                              +{eqsObra.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {pendenciasObra.length > 0 ? (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#FF8C42] shrink-0" />
                        <span className="truncate font-medium">{pendenciasObra[0].titulo}</span>
                      </div>
                    ) : (
                      <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 text-[11px] font-semibold text-center">
                        ✓ Controles NR-18 em dia
                      </div>
                    )}
                  </CardContent>

                  <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0F4C5C] group-hover:bg-slate-100 transition-colors">
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#FF8C42]" /> Acessar Ficha da Obra
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#FF8C42] group-hover:translate-x-1 transition-transform" />
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* EQUIPAMENTOS DA CONSTRUTORA */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#0F4C5C]">
              Equipamentos Alocados nos Seus Canteiros
            </h3>
            <p className="text-xs text-slate-500">
              Gruas de torre e elevadores de cremalheira atendidos pela AltGruas
            </p>
          </div>

          {canAcessarModulo('Equipamentos') && (
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-xs font-bold text-[#FF8C42] hover:text-[#E6782E]"
            >
              <Link to="/portal/equipamentos">
                Ver lista completa <ChevronRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>
          )}
        </div>

        {meusEquipamentos.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mx-auto">
              <Building2 className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-800">
              Nenhum equipamento alocado no momento
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Assim que a equipe técnica da AltGruas alocar uma grua ou elevador de cremalheira para
              as suas obras, a ficha técnica e os laudos aparecerão aqui automaticamente.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {meusEquipamentos.slice(0, 6).map((eq) => {
              const obra = obrasMap.get(eq.obraId)
              const alertasDeste = meusAlertas.filter((a) => a.equipamentoId === eq.id)

              return (
                <Card
                  key={eq.id}
                  onClick={() => navigate(`/portal/equipamentos/${eq.id}`)}
                  className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden cursor-pointer group flex flex-col justify-between bg-white"
                >
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-start justify-between">
                      <span className="text-[11px] font-mono font-bold text-slate-500">
                        SÉRIE: {eq.numeroSerie}
                      </span>
                      <Badge
                        className={`text-[10px] font-bold ${
                          eq.status === 'em_obra'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : eq.status === 'em_manutencao'
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {eq.status.replace('_', ' ')}
                      </Badge>
                    </div>

                    <div>
                      <h4 className="text-base font-bold text-slate-900 group-hover:text-[#0F4C5C] transition-colors">
                        {eq.fabricante} {eq.modelo}
                      </h4>
                      <p className="text-xs text-slate-500 capitalize">
                        {eq.tipo.replace(/_/g, ' ')}
                      </p>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                      <p className="flex items-center gap-1.5 truncate">
                        <Building2 className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                        <span className="truncate">Obra: {obra ? obra.nome : 'Pátio'}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
                        <span>Horímetro atual: {eq.horasUso}h</span>
                      </p>
                    </div>

                    {alertasDeste.length > 0 ? (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#FF8C42] shrink-0" />
                        <span className="truncate font-medium">{alertasDeste[0].titulo}</span>
                      </div>
                    ) : (
                      <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 text-[11px] font-semibold text-center">
                        ✓ Controles e documentos em dia
                      </div>
                    )}
                  </CardContent>

                  <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0F4C5C] group-hover:bg-slate-100 transition-colors">
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#FF8C42]" /> Ficha do Equipamento
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#FF8C42] group-hover:translate-x-1 transition-transform" />
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* AVISO REGULATÓRIO / DISCLAIMER PORTAL */}
      <DisclaimerConformidade variant="box" />

      {/* BOX SEÇÃO 11 — TEXTO RESUMIDO DA POLÍTICA DE USO NO PORTAL */}
      <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 text-xs text-amber-950 space-y-2">
        <div className="font-bold text-amber-900 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#FF8C42]" />
          <span>Política de Uso do AltGruas Control (Versão 1.1 — 18 de outubro de 2026)</span>
        </div>
        <p className="text-[11px] leading-relaxed italic text-amber-950">
          "O AltGruas Control é o prontuário digital da AltGruas para gruas e elevadores de
          cremalheira. Clientes da base e clientes NeRo usam gratuitamente, sem limite de
          equipamentos. Não clientes podem testar por 30 dias com 1 equipamento; depois, continuam
          com acesso de consulta e exportação até contratar ou assinar. O app registra e organiza
          informações; não substitui entrega técnica, laudo, ART ou avaliação de profissional
          habilitado, e não aprova operações ou equipamentos. Seus registros pertencem à sua empresa
          e podem ser exportados a qualquer momento."
        </p>
        <p className="text-[10px] text-amber-900 font-medium">
          Dúvidas ou conversão comercial: {CONTATO_PLANTAO_ALTGRUAS.textoContato}
        </p>
      </div>

      {/* RODAPÉ DO PORTAL COM LINK PARA OS TERMOS DE USO */}
      <div className="pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          © {new Date().getFullYear()} AltGruas Control — Portal da Construtora (AltGruas & Fator 4)
        </span>
        <Link
          to="/termos?modo=leitura"
          className="text-[#0F4C5C] hover:text-[#FF8C42] hover:underline font-semibold flex items-center gap-1.5"
        >
          <FileCheck className="w-3.5 h-3.5 text-[#0F4C5C]" />
          <span>Política de Uso & Termos</span>
        </Link>
      </div>
    </div>
  )
}
