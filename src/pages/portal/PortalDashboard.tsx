import React, { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

export default function PortalDashboard() {
  const navigate = useNavigate()
  const { equipamentos, obras, alertasAtivos } = useApp()
  const { profile } = useAuth()

  const construtoraNome =
    profile?.construtoraNome ||
    (profile?.construtoraId ? 'Sua Construtora' : 'Construtora Parceira')

  // Obras da construtora
  const minhasObras = useMemo(() => {
    if (!profile?.construtoraId) return obras
    return obras.filter((o) => o.construtoraId === profile.construtoraId)
  }, [obras, profile?.construtoraId])

  const obrasIds = useMemo(() => new Set(minhasObras.map((o) => o.id)), [minhasObras])

  // Equipamentos da construtora (alocados nas obras dela)
  const meusEquipamentos = useMemo(() => {
    return equipamentos.filter((eq) => obrasIds.has(eq.obraId))
  }, [equipamentos, obrasIds])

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
              Acompanhamento em tempo real da conformidade NR-18/NR-35, manutenções técnicas e
              documentos válidos das gruas e elevadores alocados nos seus canteiros.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <Button
              asChild
              className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold text-xs h-10 shadow-md"
            >
              <Link to="/portal/relatorios">
                <FileText className="w-4 h-4 mr-1.5" />
                Laudos & Relatórios
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* CARDS DE INDICADORES (KPIs DA CONSTRUTORA) */}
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
            <p className="mt-3 text-xs text-slate-500">Alocados em {minhasObras.length} obra(s)</p>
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
            <p className="mt-3 text-xs font-semibold">
              <Link
                to="/portal/alertas"
                className="text-[#FF8C42] hover:underline flex items-center"
              >
                Ver prazos e laudos <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </Link>
            </p>
          </CardContent>
        </Card>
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
                        ✓ Documentação e NR-18 conformes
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
    </div>
  )
}
