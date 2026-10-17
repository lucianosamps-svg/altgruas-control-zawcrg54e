import React, { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  FileText,
  Search,
  Filter,
  Layers,
  ArrowRight,
  ShieldAlert,
  FileCheck2,
  AlertTriangle,
  Lightbulb,
  FileDown,
  Sparkles,
  BookOpen,
  Clock,
  ChevronRight,
  ExternalLink,
  WifiOff,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { PopNeRoItem } from '@/types/prontuario'
import { CATEGORIAS_POP } from '@/data/matrizPopNeroData'
import { normalizarTipoRegistroSlug } from '@/data/modelosRegistroData'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import logoNeRo from '@/assets/logo-nero-c9b53.png'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'

export default function PopsNero() {
  const navigate = useNavigate()
  const { popsNeRo } = useApp()
  const { canAcessarMatrizPop } = useAuth()

  // Estados de Filtro e Busca
  const [busca, setBusca] = useState('')
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas')
  const [apenasComProcedimento, setApenasComProcedimento] = useState(false)

  // Filtro
  const popsFiltrados = useMemo(() => {
    return popsNeRo.filter((pop) => {
      // 1. Categoria
      if (categoriaFiltro !== 'todas' && pop.categoria !== categoriaFiltro) {
        return false
      }

      // 2. Apenas com procedimento/solução preenchida
      if (apenasComProcedimento) {
        const temSolucao = Boolean(
          pop.solucaoProcedimento && pop.solucaoProcedimento.trim().length > 0,
        )
        if (!temSolucao) return false
      }

      // 3. Busca por texto (número, código, título/diagnóstico, solução, categoria)
      if (busca.trim()) {
        const query = busca.toLowerCase()
        const textoCompleto = `${pop.codigo} ${pop.numero} ${pop.titulo} ${pop.categoria} ${
          pop.quandoRegistrar
        } ${pop.tiposRegistro.join(' ')} ${pop.avaliacaoRisco || ''} ${
          pop.solucaoProcedimento || ''
        }`.toLowerCase()
        if (!textoCompleto.includes(query)) return false
      }

      return true
    })
  }, [popsNeRo, categoriaFiltro, apenasComProcedimento, busca])

  // Agrupamento por Categoria (mantendo a ordem das 6 categorias oficiais)
  const popsAgrupadosPorCategoria = useMemo(() => {
    const mapa = new Map<string, PopNeRoItem[]>()
    CATEGORIAS_POP.forEach((cat) => mapa.set(cat, []))

    popsFiltrados.forEach((pop) => {
      const list = mapa.get(pop.categoria) || []
      list.push(pop)
      mapa.set(pop.categoria, list)
    })

    return Array.from(mapa.entries()).filter(([_, itens]) => itens.length > 0)
  }, [popsFiltrados])

  // Contadores por categoria
  const contadoresPorCategoria = useMemo(() => {
    const mapa: Record<string, number> = {}
    popsNeRo.forEach((p) => {
      mapa[p.categoria] = (mapa[p.categoria] || 0) + 1
    })
    return mapa
  }, [popsNeRo])

  if (!canAcessarMatrizPop) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto my-12 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">Acesso Restrito aos POPs NeRo</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            A consulta técnica aos Procedimentos Operacionais Padrão (Diagnóstico, Avaliação de
            Risco e Soluções NeRo) é restrita a Administradores, Gestores de Frota, Técnicos de
            Diagnóstico e Profissionais de SST.
          </p>
        </div>
        <Button
          onClick={() => window.history.back()}
          className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold"
        >
          Voltar para a página anterior
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO COM LOGOMARCA NERO & DISCLAIMER REGULATÓRIO */}
      <div className="space-y-4">
        {/* Banner Hero com Logomarca Oficial NeRo */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 text-center sm:text-left">
              {/* Bloco Logomarca NeRo Oficial */}
              <div className="w-20 sm:w-24 h-20 sm:h-24 p-1.5 rounded-2xl bg-slate-50 border border-slate-200/90 shadow-sm flex items-center justify-center shrink-0">
                <img
                  src={logoNeRo}
                  alt="NeRo - Prevenção · Organização Operacional"
                  className="w-full h-full object-contain rounded-xl drop-shadow-sm select-none"
                  loading="eager"
                />
              </div>

              <div>
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  <span className="p-1 rounded-md bg-[#FF8C42]/10 text-[#FF8C42]">
                    <BookOpen className="w-4 h-4 text-[#FF8C42]" />
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#0F4C5C] tracking-tight">
                    POPs NeRo — Procedimentos Operacionais Padrão
                  </h2>
                </div>
                <p className="text-xs text-[#0F4C5C] font-semibold mt-0.5 tracking-wider uppercase">
                  Núcleo Estratégico de Risco Operacional &bull; Prevenção &bull; Organização
                  Operacional
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                  Consulta técnica completa dos 56 POPs: diagnóstico do potencial de acidente,
                  avaliação de risco e procedimentos de prevenção com atalhos diretos aos
                  checklists.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end flex-wrap">
              <Link to="/matriz-pop">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 text-xs font-bold text-[#0F4C5C] border-[#0F4C5C]/30 hover:bg-[#0F4C5C]/5 gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  <span>Ver Matriz POP × Registro</span>
                </Button>
              </Link>

              <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {popsFiltrados.length} de {popsNeRo.length} POPs
              </span>
            </div>
          </div>
        </div>

        {/* Disclaimer NeRo de Apoio à Rastreabilidade */}
        <DisclaimerConformidade variant="box" />
      </div>

      {/* PAINEL INFORMATIVO DE FLUXO NE RO */}
      <div className="bg-gradient-to-r from-[#0F4C5C]/5 via-amber-500/5 to-white border border-[#0F4C5C]/20 rounded-2xl p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-white/70 border border-slate-100">
            <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 font-bold text-xs">
              1
            </div>
            <div>
              <span className="font-bold text-slate-900 block text-xs">DIAGNÓSTICO</span>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                A situação com potencial de acidente identificada na operação ou no planejamento.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-white/70 border border-slate-100">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 font-bold text-xs">
              2
            </div>
            <div>
              <span className="font-bold text-slate-900 block text-xs">AVALIAÇÃO DE RISCO</span>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Severidade, probabilidade e consequências técnicas avaliadas pela equipe técnica.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-white/70 border border-slate-100">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 font-bold text-xs">
              3
            </div>
            <div>
              <span className="font-bold text-slate-900 block text-xs">SOLUÇÃO & PROCEDIMENTO</span>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Passo a passo padronizado para execução segura com atalhos diretos ao checklist.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* BARRA UNIFICADA: CHIPS PRIMÁRIOS + BUSCA COMO REFINAMENTO (Item 2 UX) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
        {/* Chips de categoria como filtro primário */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Categorias (filtro primário)
            </span>
            <span className="text-xs font-semibold text-[#0F4C5C]">
              {popsFiltrados.length} {popsFiltrados.length === 1 ? 'de 56 POP' : 'de 56 POPs'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              type="button"
              onClick={() => setCategoriaFiltro('todas')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                categoriaFiltro === 'todas'
                  ? 'bg-[#0D3B45] text-white shadow-sm font-bold ring-2 ring-[#0D3B45]/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Todas ({popsNeRo.length})
            </button>
            {CATEGORIAS_POP.map((cat) => {
              const count = contadoresPorCategoria[cat] || 0
              const active = categoriaFiltro === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoriaFiltro(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                    active
                      ? 'bg-[#0D3B45] text-white shadow-sm font-bold ring-2 ring-[#0D3B45]/20'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat} ({count})
                </button>
              )
            })}
          </div>
        </div>

        {/* Busca por texto como refinamento */}
        <div className="relative pt-1 border-t border-slate-100">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-[calc(50%+2px)] -translate-y-1/2" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Refinar busca por número (01, 19), título, diagnóstico ou solução..."
            className="pl-9 pr-20 text-xs h-10 bg-slate-50 focus:bg-white rounded-xl"
          />
          {busca && (
            <button
              type="button"
              onClick={() => setBusca('')}
              className="absolute right-3 top-[calc(50%+2px)] -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-slate-600 bg-slate-200/60 px-2 py-0.5 rounded-md"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* LISTAGEM DOS POPS AGRUPADOS PELAS 6 CATEGORIAS */}
      {popsAgrupadosPorCategoria.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <AlertTriangle className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">Nenhum POP encontrado</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Não foram encontrados procedimentos correspondentes aos termos buscados. Tente redefinir
            a busca ou categoria.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setBusca('')
              setCategoriaFiltro('todas')
            }}
            className="text-xs"
          >
            Redefinir Filtros
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          {popsAgrupadosPorCategoria.map(([categoria, itens]) => (
            <div key={categoria} className="space-y-3">
              {/* Título da Categoria */}
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF8C42]" />
                  <h3 className="text-base font-black text-[#0F4C5C] tracking-tight">
                    {categoria}
                  </h3>
                  <Badge
                    variant="secondary"
                    className="text-[11px] font-semibold bg-slate-100 text-slate-700"
                  >
                    {itens.length} {itens.length === 1 ? 'procedimento' : 'procedimentos'}
                  </Badge>
                </div>
              </div>

              {/* Grid de Cards dos POPs desta categoria */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {itens.map((pop) => {
                  const temAvaliacao = Boolean(pop.avaliacaoRisco && pop.avaliacaoRisco.trim())
                  const temSolucao = Boolean(
                    pop.solucaoProcedimento && pop.solucaoProcedimento.trim(),
                  )
                  const temAnexo = Boolean(pop.anexoPdfUrl)

                  return (
                    <Card
                      key={pop.id || pop.codigo}
                      className="border border-slate-200/90 rounded-2xl hover:shadow-md transition-all flex flex-col justify-between overflow-hidden bg-white hover:border-[#0F4C5C]/40 group"
                    >
                      <div className="p-4 space-y-3">
                        {/* Topo do Card */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-black text-xs px-2.5 py-1 rounded-lg bg-[#0F4C5C] text-white shadow-sm">
                              {pop.codigo}
                            </span>
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                              {pop.revisao || 'Rev. 01'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {temAnexo && (
                              <span
                                className="p-1 rounded bg-rose-50 text-rose-700 border border-rose-200"
                                title="Possui PDF oficial anexado"
                              >
                                <FileDown className="w-3 h-3" />
                              </span>
                            )}
                            <Badge
                              variant="secondary"
                              className="text-[10px] font-semibold bg-slate-100 text-slate-700 shrink-0"
                            >
                              {pop.categoria}
                            </Badge>
                          </div>
                        </div>

                        {/* DIAGNÓSTICO (Situação de Risco) */}
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                            Diagnóstico / Potencial de Acidente:
                          </span>
                          <h4 className="font-bold text-slate-900 text-sm leading-snug mt-0.5">
                            {pop.titulo}
                          </h4>
                        </div>

                        {/* Status do Conteúdo Operacional */}
                        <div className="space-y-1.5 pt-1 border-t border-slate-100 text-xs">
                          {temAvaliacao ? (
                            <div className="bg-amber-50/60 border border-amber-200/60 rounded-lg p-2 text-[11px] text-amber-900 line-clamp-2">
                              <span className="font-bold block text-[10px] uppercase text-amber-800">
                                Avaliação de Risco:
                              </span>
                              {pop.avaliacaoRisco}
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400 italic bg-slate-50 p-2 rounded-lg border border-dashed border-slate-200">
                              Avaliação de risco aguardando preenchimento...
                            </div>
                          )}

                          {temSolucao ? (
                            <div className="bg-emerald-50/60 border border-emerald-200/60 rounded-lg p-2 text-[11px] text-emerald-900 line-clamp-2">
                              <span className="font-bold block text-[10px] uppercase text-emerald-800">
                                Solução / Procedimento:
                              </span>
                              {pop.solucaoProcedimento}
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400 italic bg-slate-50 p-2 rounded-lg border border-dashed border-slate-200">
                              Procedimento operacional padrão aguardando definição...
                            </div>
                          )}
                        </div>

                        {/* Tipos de Registro Relacionados (Navegação direta para modelo/referência) */}
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                            Modelos de Registro / Checklists Referência:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {pop.tiposRegistro.map((tr, i) => {
                              const slug = normalizarTipoRegistroSlug(tr)
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    navigate(`/modelos-registro?tipo=${slug}&pop=${pop.numero}`)
                                  }}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 hover:border-blue-400 transition-colors text-left group/btn"
                                  title={`Consultar modelo de referência de "${tr}" vinculado ao ${pop.codigo}`}
                                >
                                  <FileCheck2 className="w-3 h-3 text-blue-600 shrink-0" />
                                  <span>{tr}</span>
                                  <ChevronRight className="w-2.5 h-2.5 text-blue-400 opacity-60 group-hover/btn:opacity-100 group-hover/btn:translate-x-0.5 transition-all" />
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Rodapé do Card: Link para página de detalhe */}
                      <div className="bg-slate-50/80 px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                        <span className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                          <Clock className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                          <span className="truncate">{pop.quandoRegistrar}</span>
                        </span>

                        <Link
                          to={`/pops-nero/${pop.numero}`}
                          className="text-xs font-bold text-[#0F4C5C] hover:text-[#0C3E4B] flex items-center gap-1 group-hover:translate-x-0.5 transition-transform shrink-0"
                        >
                          <span>Ver POP Completo</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#FF8C42]" />
                        </Link>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
