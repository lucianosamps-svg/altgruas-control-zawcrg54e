import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  AlertTriangle,
  AlertCircle,
  Calendar,
  Clock,
  Building2,
  Wrench,
  CheckCircle2,
  ShieldCheck,
  ChevronRight,
  Filter,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function PortalAlertas() {
  const { equipamentos, obras, alertasAtivos } = useApp()
  const { profile } = useAuth()

  // Empresa da construtora/cliente logado
  const empresaId = profile?.clienteId || profile?.construtoraId

  // Obras da construtora logada
  const minhasObras = useMemo(() => {
    if (!empresaId) return obras
    return obras.filter((o) => o.construtoraId === empresaId || o.clienteId === empresaId)
  }, [obras, empresaId])

  const obrasIds = useMemo(() => new Set(minhasObras.map((o) => o.id)), [minhasObras])

  // Equipamentos da construtora (alocados em obras dela ou de sua propriedade)
  const meusEquipamentos = useMemo(() => {
    return equipamentos.filter(
      (eq) => obrasIds.has(eq.obraId) || (empresaId && eq.proprietarioClienteId === empresaId),
    )
  }, [equipamentos, obrasIds, empresaId])

  const meusEquipamentosIds = useMemo(
    () => new Set(meusEquipamentos.map((e) => e.id)),
    [meusEquipamentos],
  )

  // Alertas ativos dos equipamentos da construtora (somente leitura)
  const alertasConstrutora = useMemo(() => {
    return alertasAtivos.filter((a) => meusEquipamentosIds.has(a.equipamentoId))
  }, [alertasAtivos, meusEquipamentosIds])

  // Filtros
  const [filtroGravidade, setFiltroGravidade] = useState<string>('todos')
  const [filtroEquipamento, setFiltroEquipamento] = useState<string>('todos')

  const alertasFiltrados = useMemo(() => {
    return alertasConstrutora.filter((a) => {
      const matchGravidade = filtroGravidade === 'todos' || a.gravidade === filtroGravidade
      const matchEq = filtroEquipamento === 'todos' || a.equipamentoId === filtroEquipamento
      return matchGravidade && matchEq
    })
  }, [alertasConstrutora, filtroGravidade, filtroEquipamento])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#0F4C5C] tracking-tight flex items-center gap-2">
            <Bell className="w-7 h-7 text-[#FF8C42]" />
            Central de Alertas & Vencimentos
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            Acompanhamento em tempo real de laudos, ensaios, ARTs e revisões preventivas dos seus
            equipamentos
          </p>
        </div>

        <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-bold text-xs self-start sm:self-auto">
          Consulta Construtora · {alertasConstrutora.length} pendência(s)
        </Badge>
      </div>

      {/* AVISO EXPLICATIVO */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex items-start gap-3 text-xs text-slate-600">
        <ShieldCheck className="w-5 h-5 text-[#0F4C5C] shrink-0 mt-0.5" />
        <p>
          Os prazos e alertas exibidos aqui são monitorados pela equipe técnica da{' '}
          <strong>AltGruas</strong> como apoio à rastreabilidade e organização de controles conforme
          NR-18 e NR-35 em seu canteiro de obras. Todas as intervenções preventivas são planejadas
          antecipadamente.
        </p>
      </div>

      {/* FILTROS */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3 text-xs">
        <div className="w-full sm:w-64">
          <Select value={filtroGravidade} onValueChange={setFiltroGravidade}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Gravidade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas as Gravidades</SelectItem>
              <SelectItem value="critico">Crítico (Urgente / Vencido)</SelectItem>
              <SelectItem value="atencao">Atenção (Próximos 15 dias)</SelectItem>
              <SelectItem value="moderado">Moderado (Próximos 30 dias)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-72">
          <Select value={filtroEquipamento} onValueChange={setFiltroEquipamento}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Equipamento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os Equipamentos</SelectItem>
              {meusEquipamentos.map((eq) => (
                <SelectItem key={eq.id} value={eq.id}>
                  {eq.numeroSerie} — {eq.fabricante} {eq.modelo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* LISTA DE ALERTAS */}
      {alertasFiltrados.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">Nenhum alerta pendente no momento</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Todos os equipamentos em seus canteiros estão com relatórios, ensaios e manutenções
            dentro do prazo previsto de controle.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {alertasFiltrados.map((alerta) => {
            const isVencido = alerta.diasRestantes !== undefined && alerta.diasRestantes < 0

            return (
              <div
                key={alerta.id}
                className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs hover:border-slate-300 transition-colors"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      className={`text-[10px] font-bold ${
                        alerta.gravidade === 'critico'
                          ? 'bg-red-100 text-red-700 border-red-200'
                          : alerta.gravidade === 'atencao'
                            ? 'bg-amber-100 text-amber-800 border-amber-200'
                            : 'bg-blue-100 text-blue-800 border-blue-200'
                      }`}
                    >
                      {alerta.gravidade.toUpperCase()}
                    </Badge>
                    <span className="font-bold text-slate-900 text-sm">{alerta.titulo}</span>
                  </div>

                  <p className="text-slate-600 leading-relaxed">{alerta.descricao}</p>

                  <div className="flex items-center gap-3 text-slate-500 text-[11px] pt-1">
                    <span className="font-semibold text-[#0F4C5C]">
                      Equipamento: {alerta.equipamentoNome} ({alerta.equipamentoSerie})
                    </span>
                    <span>·</span>
                    <span>Obra: {alerta.obraNome}</span>
                    <span>·</span>
                    <span className="font-mono">Ref: {alerta.dataReferencia}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 self-start md:self-auto">
                  <div className="text-right">
                    {isVencido ? (
                      <span className="text-red-600 font-bold text-xs block">
                        Vencido há {Math.abs(alerta.diasRestantes!)} dias
                      </span>
                    ) : alerta.diasRestantes !== undefined ? (
                      <span className="text-slate-700 font-bold text-xs block">
                        Vence em {alerta.diasRestantes} dias
                      </span>
                    ) : alerta.horasRestantes !== undefined ? (
                      <span className="text-slate-700 font-bold text-xs block">
                        Faltam {alerta.horasRestantes}h
                      </span>
                    ) : null}
                    <span className="text-[10px] text-slate-400">Em monitoramento</span>
                  </div>

                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="text-xs text-[#0F4C5C] hover:bg-slate-100 font-semibold"
                  >
                    <Link to={`/portal/equipamentos/${alerta.equipamentoId}`}>
                      Ver Ficha <ChevronRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
