import React, { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Wrench,
  Search,
  Filter,
  Building2,
  Clock,
  Layers,
  ChevronRight,
  Eye,
  AlertTriangle,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TipoEquipamento, StatusEquipamento } from '@/types/prontuario'
import { BannerModoDemoPortal } from '@/components/portal/BannerModoDemoPortal'
import { avaliarStatusConstrutora } from '@/services/politicaUsoService'

export default function PortalEquipamentos() {
  const navigate = useNavigate()
  const { equipamentos, obras, alertasAtivos, construtoras } = useApp()
  const { profile } = useAuth()

  // Empresa da construtora/cliente logado
  const empresaId = profile?.clienteId || profile?.construtoraId

  // Obras da construtora logada
  const minhasObras = useMemo(() => {
    if (!empresaId) return obras
    return obras.filter((o) => o.construtoraId === empresaId || o.clienteId === empresaId)
  }, [obras, empresaId])

  const obrasIds = useMemo(() => new Set(minhasObras.map((o) => o.id)), [minhasObras])
  const obrasMap = useMemo(() => new Map(obras.map((o) => [o.id, o])), [obras])

  // Equipamentos da construtora (alocados em obras dela ou de sua propriedade)
  const meusEquipamentos = useMemo(() => {
    return equipamentos.filter(
      (eq) => obrasIds.has(eq.obraId) || (empresaId && eq.proprietarioClienteId === empresaId),
    )
  }, [equipamentos, obrasIds, empresaId])

  const construtoraVinculada = useMemo(() => {
    if (!profile?.construtoraId) return null
    return construtoras.find((c) => c.id === profile.construtoraId) || null
  }, [construtoras, profile?.construtoraId])

  const estadoDemo = useMemo(() => {
    return avaliarStatusConstrutora(construtoraVinculada, meusEquipamentos.length)
  }, [construtoraVinculada, meusEquipamentos.length])

  // Filtros
  const [busca, setBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<string>('todos')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [filtroObra, setFiltroObra] = useState<string>('todas')

  const equipamentosFiltrados = useMemo(() => {
    return meusEquipamentos.filter((eq) => {
      const matchBusca =
        !busca.trim() ||
        eq.numeroSerie.toLowerCase().includes(busca.toLowerCase()) ||
        eq.fabricante.toLowerCase().includes(busca.toLowerCase()) ||
        eq.modelo.toLowerCase().includes(busca.toLowerCase())

      const matchTipo = filtroTipo === 'todos' || eq.tipo === filtroTipo
      const matchStatus = filtroStatus === 'todos' || eq.status === filtroStatus
      const matchObra = filtroObra === 'todas' || eq.obraId === filtroObra

      return matchBusca && matchTipo && matchStatus && matchObra
    })
  }, [meusEquipamentos, busca, filtroTipo, filtroStatus, filtroObra])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* BANNER DEMO QUANDO APLICÁVEL OU CONFIRMAÇÃO PLENA */}
      <BannerModoDemoPortal
        estadoDemo={estadoDemo}
        construtoraNome={construtoraVinculada?.nome}
        totalEquipamentos={meusEquipamentos.length}
      />

      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#0F4C5C] tracking-tight flex items-center gap-2">
            <Wrench className="w-7 h-7 text-[#FF8C42]" />
            Equipamentos em Canteiro
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            Ficha técnica, horímetro e conformidade das gruas e elevadores alocados nas suas obras
          </p>
        </div>

        <div className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 self-start sm:self-auto">
          Total: {meusEquipamentos.length} unidade(s)
        </div>
      </div>

      {/* FILTROS E BUSCA */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por série, fabricante ou modelo..."
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div>
            <Select value={filtroTipo} onValueChange={setFiltroTipo}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Tipo de Equipamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Tipos</SelectItem>
                <SelectItem value="grua_torre_fixa">Grua Torre Fixa</SelectItem>
                <SelectItem value="grua_ascensional">Grua Ascensional</SelectItem>
                <SelectItem value="elevador_cremalheira">Elevador Cremalheira</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os Status</SelectItem>
                <SelectItem value="em_obra">Em Obra</SelectItem>
                <SelectItem value="em_manutencao">Em Manutenção</SelectItem>
                <SelectItem value="parado">Parado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select value={filtroObra} onValueChange={setFiltroObra}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Obra" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as Obras</SelectItem>
                {minhasObras.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* LISTAGEM DE EQUIPAMENTOS */}
      {equipamentosFiltrados.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">Nenhum equipamento encontrado</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Não há equipamentos correspondentes aos filtros informados.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {equipamentosFiltrados.map((eq) => {
            const obra = obrasMap.get(eq.obraId)
            const alertasDeste = alertasAtivos.filter((a) => a.equipamentoId === eq.id)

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
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0F4C5C] transition-colors">
                      {eq.fabricante} {eq.modelo}
                    </h3>
                    <p className="text-xs text-slate-500 capitalize">
                      {eq.tipo.replace(/_/g, ' ')} · Fabricado em {eq.anoFabricacao}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Capacidade:</span>
                      <strong className="text-slate-700">{eq.capacidadeCarga || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">Altura Trabalho:</span>
                      <strong className="text-slate-700">{eq.alturaMaxima || '—'}</strong>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                    <p className="flex items-center gap-1.5 truncate">
                      <Building2 className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                      <span className="truncate">Obra: {obra ? obra.nome : 'Pátio Central'}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
                      <span>
                        Horímetro atual: <strong>{eq.horasUso}h</strong>
                      </span>
                    </p>
                  </div>

                  {alertasDeste.length > 0 ? (
                    <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#FF8C42] shrink-0" />
                      <span className="truncate font-medium">{alertasDeste[0].titulo}</span>
                    </div>
                  ) : (
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 text-[11px] font-semibold text-center">
                      ✓ Ficha técnica e controles NR-18 em dia
                    </div>
                  )}
                </CardContent>

                <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0F4C5C] group-hover:bg-slate-100 transition-colors">
                  <span className="flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-[#FF8C42]" /> Visualizar Ficha Técnica
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#FF8C42] group-hover:translate-x-1 transition-transform" />
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
