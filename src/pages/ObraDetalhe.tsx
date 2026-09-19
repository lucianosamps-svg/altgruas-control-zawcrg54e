import React, { useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  MapPin,
  HardHat,
  Phone,
  Wrench,
  Calendar,
  ArrowLeft,
  ChevronRight,
  History,
  AlertTriangle,
  Clock,
  Layers,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export default function ObraDetalhe() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { getObraById, equipamentos, eventos, alertasAtivos } = useApp()

  const obra = id ? getObraById(id) : undefined

  // Equipamentos alocados nesta obra
  const equipamentosDaObra = useMemo(() => {
    if (!id) return []
    return equipamentos.filter((e) => e.obraId === id)
  }, [id, equipamentos])

  // Equipamentos IDs
  const eqIdsSet = useMemo(() => new Set(equipamentosDaObra.map((e) => e.id)), [equipamentosDaObra])

  // Linha do tempo de eventos agregados da obra
  const eventosAgregados = useMemo(() => {
    return eventos
      .filter((evt) => eqIdsSet.has(evt.equipamentoId))
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
  }, [eventos, eqIdsSet])

  // Alertas desta obra
  const alertasObra = useMemo(() => {
    return alertasAtivos.filter((a) => eqIdsSet.has(a.equipamentoId))
  }, [alertasAtivos, eqIdsSet])

  if (!obra) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Obra não encontrada</h2>
        <Button asChild className="bg-[#0F4C5C] text-white">
          <Link to="/obras">Voltar para a Lista de Obras</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* BOTÃO VOLTAR */}
      <Link
        to="/obras"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F4C5C] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Voltar para Obras
      </Link>

      {/* CABEÇALHO DA OBRA */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="text-xs font-bold text-[#FF8C42] uppercase tracking-wider block">
              Cliente: {obra.cliente}
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#0F4C5C] mt-1">{obra.nome}</h2>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#FF8C42] shrink-0" />
              {obra.endereco}
            </p>
          </div>

          <div className="text-xs space-y-1 md:text-right">
            <p className="text-slate-600">
              Responsável Técnico:{' '}
              <strong className="text-slate-900">{obra.responsavelTecnico}</strong>
            </p>
            <p className="text-slate-600">
              Contato do Canteiro: <strong className="text-slate-900">{obra.contato}</strong>
            </p>
            {obra.dataInicio && (
              <p className="text-slate-500 text-[11px]">
                Data de Início da Mobilização:{' '}
                {new Date(obra.dataInicio).toLocaleDateString('pt-BR')}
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
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] font-semibold text-slate-500 uppercase block">
              Eventos Realizados
            </span>
            <div className="text-2xl font-black text-slate-800 mt-1">
              {eventosAgregados.length} intervenções
            </div>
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
          </div>
        </div>
      </div>

      {/* SEÇÃO 1: EQUIPAMENTOS ALOCADOS NA OBRA */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
          <Wrench className="w-5 h-5 text-[#FF8C42]" />
          Equipamentos Alocados neste Canteiro
        </h3>

        {equipamentosDaObra.length === 0 ? (
          <div className="bg-white p-8 text-center rounded-2xl border border-slate-200 text-slate-400 text-xs">
            Nenhum equipamento alocado nesta obra atualmente.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {equipamentosDaObra.map((eq) => (
              <Card
                key={eq.id}
                onClick={() => navigate(`/equipamentos/${eq.id}`)}
                className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden cursor-pointer group"
              >
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2 py-0.5 rounded">
                        {eq.numeroSerie}
                      </span>
                      <h4 className="font-bold text-slate-900 group-hover:text-[#0F4C5C] text-base mt-1.5 transition-colors">
                        {eq.fabricante} {eq.modelo}
                      </h4>
                    </div>
                    <Badge
                      className={`text-[10px] ${
                        eq.status === 'em_obra'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {eq.status.replace('_', ' ')}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Capacidade:</span>
                      <span className="font-semibold text-slate-800">{eq.capacidadeCarga}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Horímetro:</span>
                      <span className="font-semibold text-slate-800">{eq.horasUso} horas</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#FF8C42]">
                    <span>Ver Prontuário Digital</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* SEÇÃO 2: TIMELINE COMPACTA DE EVENTOS AGREGADOS DA OBRA */}
      <div className="space-y-3 pt-2">
        <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
          <History className="w-5 h-5 text-[#0F4C5C]" />
          Histórico de Eventos e Serviços no Canteiro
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
                        {evt.tipo}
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
                      · Técnico: <strong>{evt.tecnico}</strong>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    {evt.custo > 0 && (
                      <span className="font-bold text-emerald-700 block">
                        R$ {evt.custo.toLocaleString('pt-BR')}
                      </span>
                    )}
                    <button
                      onClick={() => navigate(`/equipamentos/${evt.equipamentoId}`)}
                      className="text-[#0F4C5C] hover:text-[#FF8C42] font-semibold underline text-[11px]"
                    >
                      Acessar Prontuário
                    </button>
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
