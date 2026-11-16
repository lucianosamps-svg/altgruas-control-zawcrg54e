import React, { useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  MapPin,
  HardHat,
  Phone,
  Wrench,
  Calendar,
  ChevronLeft,
  ChevronRight,
  History,
  AlertTriangle,
  Clock,
  Layers,
  Eye,
  AlertCircle,
  FileText,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ModuloObraPainel } from '@/components/ModuloObraPainel'

export default function PortalObraDetalhe() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { getObraById, equipamentos, eventos, alertasAtivos } = useApp()
  const { profile, isEngenheiro, isRepresentanteLegal, isMestreObra } = useAuth()

  const obra = id ? getObraById(id) : undefined

  // Quem cria a obra do lado da construtora também pode configurar a régua de prazo.
  const podeConfigurarPrazo = Boolean(isEngenheiro || isRepresentanteLegal || isMestreObra)

  // Validação de acesso da construtora logada
  const empresaId = profile?.clienteId || profile?.construtoraId
  const pertenceAEstaConstrutora = useMemo(() => {
    if (!empresaId) return true
    if (!obra) return false
    return obra.construtoraId === empresaId || obra.clienteId === empresaId
  }, [empresaId, obra])

  // Equipamentos alocados nesta obra
  const equipamentosDaObra = useMemo(() => {
    if (!id) return []
    return equipamentos.filter((e) => e.obraId === id)
  }, [id, equipamentos])

  const eqIdsSet = useMemo(() => new Set(equipamentosDaObra.map((e) => e.id)), [equipamentosDaObra])

  // Histórico de eventos e intervenções agregadas dos equipamentos desta obra
  const eventosAgregados = useMemo(() => {
    return eventos
      .filter((evt) => eqIdsSet.has(evt.equipamentoId))
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
  }, [eventos, eqIdsSet])

  // Alertas ativos dos equipamentos desta obra
  const alertasObra = useMemo(() => {
    return alertasAtivos.filter((a) => eqIdsSet.has(a.equipamentoId))
  }, [alertasAtivos, eqIdsSet])

  if (!obra || !pertenceAEstaConstrutora) {
    return (
      <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm max-w-xl mx-auto space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-800">Obra não encontrada</h3>
        <p className="text-xs text-slate-500">
          A obra solicitada não existe ou não está vinculada à sua construtora.
        </p>
        <Button asChild variant="outline" size="sm" className="text-xs">
          <Link to="/portal">
            <ChevronLeft className="w-4 h-4 mr-1" /> Voltar ao Painel
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* BOTÃO VOLTAR E BADGE SOMENTE LEITURA */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-xs font-semibold text-slate-600 hover:text-[#0F4C5C] self-start"
        >
          <Link to="/portal">
            <ChevronLeft className="w-4 h-4 mr-1" /> Voltar ao Painel
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-bold text-xs gap-1">
            <Eye className="w-3.5 h-3.5" /> Modo Consulta · Somente Leitura
          </Badge>
          <Button
            asChild
            size="sm"
            className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs h-8 shadow-sm"
          >
            <Link to="/portal/relatorios">
              <FileText className="w-3.5 h-3.5 mr-1.5" /> Laudos & Relatórios
            </Link>
          </Button>
        </div>
      </div>

      {/* CABEÇALHO DA OBRA (SOMENTE LEITURA) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold text-[#FF8C42] uppercase tracking-wider block">
              Construtora: {obra.cliente || profile?.construtoraNome || 'Sua Construtora'}
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#0F4C5C] mt-1">{obra.nome}</h2>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#FF8C42] shrink-0" />
              {obra.endereco || '—'}
            </p>
          </div>

          <div className="text-xs space-y-1 md:text-right">
            <p className="text-slate-600">
              Responsável Técnico:{' '}
              <strong className="text-slate-900">{obra.responsavelTecnico || '—'}</strong>
            </p>
            <p className="text-slate-600">
              Contato do Canteiro: <strong className="text-slate-900">{obra.contato || '—'}</strong>
            </p>
            {obra.dataInicio && (
              <p className="text-slate-500 text-[11px] flex items-center md:justify-end gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#0F4C5C]" />
                Início da Mobilização: {new Date(obra.dataInicio).toLocaleDateString('pt-BR')}
              </p>
            )}
          </div>
        </div>

        {/* INDICADORES DA OBRA */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Equipamentos no Canteiro
            </span>
            <div className="text-2xl font-black text-[#0F4C5C] mt-1">
              {equipamentosDaObra.length} unidades
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Alocados nesta obra</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Intervenções Técnicas
            </span>
            <div className="text-2xl font-black text-slate-800 mt-1">
              {eventosAgregados.length} registros
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Histórico pela AltGruas</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Alertas Ativos
            </span>
            <div
              className={`text-2xl font-black mt-1 ${
                alertasObra.length > 0 ? 'text-[#E76F51]' : 'text-emerald-700'
              }`}
            >
              {alertasObra.length} pendências
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {alertasObra.length === 0 ? 'Conformidade 100%' : 'Prazos em monitoramento'}
            </p>
          </div>
        </div>
      </div>

      {/* MÓDULO OBRA — PRAZO DA OBRA */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#FF8C42]" />
          Prazo da Obra
        </h3>
        <ModuloObraPainel obraId={obra.id} escopo="portal" podeConfigurar={podeConfigurarPrazo} />
      </div>

      {/* SEÇÃO 1: EQUIPAMENTOS ALOCADOS NA OBRA */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
            <Wrench className="w-5 h-5 text-[#FF8C42]" />
            Equipamentos Alocados nesta Obra
          </h3>
          <span className="text-xs text-slate-500">{equipamentosDaObra.length} equipamento(s)</span>
        </div>

        {equipamentosDaObra.length === 0 ? (
          <div className="bg-white p-8 text-center rounded-2xl border border-slate-200 text-slate-400 text-xs">
            Nenhum equipamento alocado nesta obra atualmente.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {equipamentosDaObra.map((eq) => {
              const alertasDeste = alertasObra.filter((a) => a.equipamentoId === eq.id)

              return (
                <Card
                  key={eq.id}
                  onClick={() => navigate(`/portal/equipamentos/${eq.id}`)}
                  className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden cursor-pointer group flex flex-col justify-between bg-white"
                >
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2 py-0.5 rounded">
                          SÉRIE: {eq.numeroSerie}
                        </span>
                        <h4 className="font-bold text-slate-900 group-hover:text-[#0F4C5C] text-base mt-1.5 transition-colors">
                          {eq.fabricante} {eq.modelo}
                        </h4>
                        <p className="text-xs text-slate-500 capitalize">
                          {eq.tipo.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <Badge
                        className={`text-[10px] ${
                          eq.status === 'em_obra'
                            ? 'bg-emerald-100 text-emerald-800'
                            : eq.status === 'em_manutencao'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {eq.status.replace('_', ' ')}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Capacidade:</span>
                        <span className="font-semibold text-slate-800">
                          {eq.capacidadeCarga || '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Horímetro:</span>
                        <span className="font-semibold text-slate-800">{eq.horasUso} horas</span>
                      </div>
                    </div>

                    {alertasDeste.length > 0 ? (
                      <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#FF8C42] shrink-0" />
                        <span className="truncate font-medium">{alertasDeste[0].titulo}</span>
                      </div>
                    ) : (
                      <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 text-[11px] font-semibold text-center">
                        ✓ Controles NR-18 em dia
                      </div>
                    )}
                  </CardContent>

                  <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0F4C5C] group-hover:bg-slate-100 transition-colors">
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#FF8C42]" /> Ver Ficha Técnica
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#FF8C42] group-hover:translate-x-1 transition-transform" />
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* SEÇÃO 2: HISTÓRICO DE SERVIÇOS NO CANTEIRO (SOMENTE LEITURA) */}
      <div className="space-y-3 pt-2">
        <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
          <History className="w-5 h-5 text-[#0F4C5C]" />
          Histórico de Serviços e Manutenções no Canteiro
        </h3>

        {eventosAgregados.length === 0 ? (
          <div className="bg-white p-8 text-center rounded-2xl border border-slate-200 text-slate-400 text-xs">
            Nenhum evento registrado nos equipamentos desta obra.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 divide-y divide-slate-100 space-y-4">
            {eventosAgregados.map((evt) => {
              const eq = equipamentos.find((e) => e.id === evt.equipamentoId)
              return (
                <div
                  key={evt.id}
                  className="pt-3 first:pt-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{evt.titulo}</span>
                      <Badge variant="outline" className="text-[10px] font-semibold text-slate-600">
                        {evt.tipo.replace(/_/g, ' ')}
                      </Badge>
                      <span className="text-slate-400 font-medium">
                        {new Date(evt.data).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <p className="text-slate-600 line-clamp-1">{evt.descricao}</p>
                    <div className="text-slate-500 text-[11px]">
                      Equipamento:{' '}
                      <strong className="text-slate-700">
                        {eq?.fabricante} {eq?.modelo} ({eq?.numeroSerie})
                      </strong>{' '}
                      · Horímetro: <strong>{evt.horasUso}h</strong> · Técnico:{' '}
                      <strong>{evt.tecnico}</strong>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <Button
                      asChild
                      variant="ghost"
                      size="sm"
                      className="text-[#0F4C5C] hover:text-[#FF8C42] font-semibold text-xs h-7 px-2"
                    >
                      <Link to={`/portal/equipamentos/${evt.equipamentoId}`}>
                        Ficha do Equipamento <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </Link>
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
