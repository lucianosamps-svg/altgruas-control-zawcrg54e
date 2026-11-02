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
import { CardListagemPadrao, CorBadgeCard } from '@/components/CardListagemPadrao'
import { BadgeProprietarioEquipamento } from '@/components/BadgeProprietarioEquipamento'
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

  // Obras da construtora logada (se perfil cliente sem construtora vinculada, não vaza outras obras)
  const minhasObras = useMemo(() => {
    if (!empresaId) return []
    return obras.filter((o) => o.construtoraId === empresaId || o.clienteId === empresaId)
  }, [obras, empresaId])

  const obrasIds = useMemo(() => new Set(minhasObras.map((o) => o.id)), [minhasObras])
  const obrasMap = useMemo(() => new Map(obras.map((o) => [o.id, o])), [obras])

  // Equipamentos da construtora: estritamente vinculados à empresa do usuário logado
  // (alocados em obras da construtora OU de propriedade da construtora).
  // Se o usuário não tiver empresaId vinculado, a lista permanece estritamente vazia ([]).
  const meusEquipamentos = useMemo(() => {
    if (!empresaId) return []
    return equipamentos.filter(
      (eq) => obrasIds.has(eq.obraId) || eq.proprietarioClienteId === empresaId,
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

  const getTipoLabelPortal = (tipo: TipoEquipamento): string => {
    switch (tipo) {
      case 'grua_torre_fixa':
        return 'Grua Torre Fixa'
      case 'grua_ascensional':
        return 'Grua Ascensional'
      case 'elevador_cremalheira':
        return 'Elevador Cremalheira'
    }
  }

  const getTipoCorPortal = (tipo: TipoEquipamento): CorBadgeCard => {
    switch (tipo) {
      case 'grua_torre_fixa':
        return 'azul'
      case 'grua_ascensional':
        return 'verde'
      case 'elevador_cremalheira':
        return 'laranja'
    }
  }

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
          <h2 className="text-2xl font-extrabold text-[#004A99] tracking-tight flex items-center gap-2">
            <Wrench className="w-7 h-7 text-[#004A99]" />
            Equipamentos em Canteiro
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            Ficha técnica, horímetro e controles das gruas e elevadores alocados nas suas obras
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

      {/* LISTAGEM DE EQUIPAMENTOS NO PADRÃO CENTRAL DE CADASTROS */}
      {equipamentosFiltrados.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#004A99] flex items-center justify-center mx-auto">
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
            const varianteCor = getTipoCorPortal(eq.tipo)

            return (
              <CardListagemPadrao
                key={eq.id}
                icone={<Wrench className="w-6 h-6 stroke-[2.2]" />}
                varianteCor={varianteCor}
                badgeTexto={getTipoLabelPortal(eq.tipo)}
                titulo={`${eq.fabricante} ${eq.modelo}`}
                subtitulo={
                  <div className="space-y-1">
                    <div>SÉRIE: {eq.numeroSerie}</div>
                    <div className="pt-0.5">
                      <BadgeProprietarioEquipamento
                        tipo={eq.proprietarioTipo}
                        nome={eq.proprietarioNome}
                        tamanho="sm"
                      />
                    </div>
                  </div>
                }
                descricao={
                  <span className="block text-xs text-slate-600 space-y-1">
                    <span className="block">
                      📍 <strong>Obra:</strong> {obra ? obra.nome : 'Pátio Central'}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Horímetro: <strong className="text-slate-800">{eq.horasUso || 0}h</strong>
                      {eq.capacidadeCarga && ` · Cap.: ${eq.capacidadeCarga}`}
                    </span>
                  </span>
                }
                conteudoExtra={
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[11px] font-bold capitalize px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {eq.status.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {eq.anoFabricacao ? `Ano ${eq.anoFabricacao}` : ''}
                      </span>
                    </div>

                    {alertasDeste.length > 0 ? (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#F48024] shrink-0" />
                        <span className="truncate text-[11px] font-medium">
                          {alertasDeste[0].titulo}
                        </span>
                      </div>
                    ) : (
                      <div className="p-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-[10px] font-semibold text-center border border-emerald-200/60">
                        ✓ Ficha técnica e controles em dia
                      </div>
                    )}
                  </div>
                }
                botaoRotulo="Abrir Ficha"
                botaoIcone={<Eye className="w-4 h-4" />}
                onAcaoPrincipal={() => navigate(`/portal/equipamentos/${eq.id}`)}
                onClickCard={() => navigate(`/portal/equipamentos/${eq.id}`)}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
