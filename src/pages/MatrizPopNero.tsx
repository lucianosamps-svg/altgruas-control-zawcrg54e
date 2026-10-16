import React, { useState, useMemo } from 'react'
import {
  ShieldAlert,
  Search,
  Filter,
  Layers,
  FileCheck2,
  Clock,
  Info,
  CheckCircle2,
  ArrowUpDown,
  BookOpen,
  Sparkles,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { PopNeRoItem } from '@/types/prontuario'
import { CATEGORIAS_POP, TIPOS_REGISTRO_NERO } from '@/data/matrizPopNeroData'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export default function MatrizPopNero() {
  const { popsNeRo } = useApp()
  const { isAdmin, isGestor } = useAuth()

  // Estados de Filtros e Busca
  const [busca, setBusca] = useState('')
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas')
  const [tipoRegistroFiltro, setTipoRegistroFiltro] = useState<string>('todos')
  const [visualizacao, setVisualizacao] = useState<'cards' | 'tabela'>('cards')

  // Filtro inteligente
  const popsFiltrados = useMemo(() => {
    return popsNeRo.filter((pop) => {
      // 1. Categoria
      if (categoriaFiltro !== 'todas' && pop.categoria !== categoriaFiltro) {
        return false
      }

      // 2. Tipo de Registro
      if (tipoRegistroFiltro !== 'todos') {
        const atendeTipo = pop.tiposRegistro.some((tr) =>
          tr.toLowerCase().includes(tipoRegistroFiltro.toLowerCase()),
        )
        if (!atendeTipo) return false
      }

      // 3. Busca por texto (código, número, título, quando registrar, categoria)
      if (busca.trim()) {
        const query = busca.toLowerCase()
        const textoCompleto =
          `${pop.codigo} ${pop.numero} ${pop.titulo} ${pop.categoria} ${pop.quandoRegistrar} ${pop.tiposRegistro.join(' ')}`.toLowerCase()
        if (!textoCompleto.includes(query)) return false
      }

      return true
    })
  }, [popsNeRo, categoriaFiltro, tipoRegistroFiltro, busca])

  // Contadores por categoria
  const contadoresPorCategoria = useMemo(() => {
    const mapa: Record<string, number> = {}
    popsNeRo.forEach((p) => {
      mapa[p.categoria] = (mapa[p.categoria] || 0) + 1
    })
    return mapa
  }, [popsNeRo])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO COM DISCLAIMER REGULATÓRIO */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#0F4C5C]/10 text-[#0F4C5C]">
                <Layers className="w-5 h-5" />
              </span>
              <h2 className="text-2xl font-black text-[#0F4C5C] tracking-tight">
                Matriz POP NeRo × Registro
              </h2>
            </div>
            <p className="text-xs md:text-sm text-slate-500 mt-1">
              Catálogo oficial dos 56 Procedimentos Operacionais com Potencial de Acidente mapeados
              aos 10 tipos de registro do aplicativo.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {popsFiltrados.length} de {popsNeRo.length} POPs
            </span>
          </div>
        </div>

        {/* Disclaimer NeRo de Apoio à Rastreabilidade */}
        <DisclaimerConformidade variant="box" />
      </div>

      {/* GUIA RESUMIDO DOS 10 TIPOS DE REGISTRO */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#FF8C42]" /> 10 Tipos de Registro do Ecossistema NeRo
          </h3>
          <span className="text-[11px] text-slate-400">
            Adaptação operacional 1:1 integrada ao AltGruas Control
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 pt-1">
          {TIPOS_REGISTRO_NERO.map((item) => {
            const isSelected = tipoRegistroFiltro === item.tipo
            return (
              <button
                key={item.tipo}
                type="button"
                onClick={() => setTipoRegistroFiltro(isSelected ? 'todos' : item.tipo)}
                className={`p-2 rounded-xl text-left border transition-all text-xs flex flex-col justify-between ${
                  isSelected
                    ? 'border-[#0F4C5C] bg-[#0F4C5C]/5 shadow-sm ring-1 ring-[#0F4C5C]'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div>
                  <span className="font-bold text-slate-900 block leading-tight text-[11px]">
                    {item.tipo}
                  </span>
                  <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                    {item.descricao}
                  </p>
                </div>
                {isSelected && (
                  <span className="text-[10px] font-bold text-[#0F4C5C] mt-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Filtrando
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* BARRA DE BUSCA E FILTROS */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Busca por texto */}
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por número (ex: 01, 14), título, situação ou palavra-chave..."
              className="pl-9 text-xs h-9 bg-slate-50 focus:bg-white"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                Limpar
              </button>
            )}
          </div>

          {/* Filtro por Categoria */}
          <div className="sm:col-span-3">
            <Select value={categoriaFiltro} onValueChange={setCategoriaFiltro}>
              <SelectTrigger className="h-9 text-xs bg-slate-50">
                <SelectValue placeholder="Todas as categorias" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as categorias ({popsNeRo.length})</SelectItem>
                {CATEGORIAS_POP.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat} ({contadoresPorCategoria[cat] || 0})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filtro por Tipo de Registro */}
          <div className="sm:col-span-3">
            <Select value={tipoRegistroFiltro} onValueChange={setTipoRegistroFiltro}>
              <SelectTrigger className="h-9 text-xs bg-slate-50">
                <SelectValue placeholder="Todos os tipos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os registros</SelectItem>
                {TIPOS_REGISTRO_NERO.map((item) => (
                  <SelectItem key={item.tipo} value={item.tipo}>
                    {item.tipo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Abas rápidas de Categoria */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 text-xs">
          <button
            type="button"
            onClick={() => setCategoriaFiltro('todas')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
              categoriaFiltro === 'todas'
                ? 'bg-[#0F4C5C] text-white shadow-sm'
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
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0F4C5C] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            )
          })}
        </div>
      </div>

      {/* LISTA / GRID DE POPS */}
      {popsFiltrados.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <Info className="w-8 h-8 text-slate-400 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">Nenhum POP encontrado</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Não foram encontrados procedimentos correspondentes aos filtros aplicados. Tente
            redefinir a busca ou a categoria.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setBusca('')
              setCategoriaFiltro('todas')
              setTipoRegistroFiltro('todos')
            }}
            className="text-xs"
          >
            Redefinir Filtros
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {popsFiltrados.map((pop) => {
            return (
              <Card
                key={pop.id || pop.codigo}
                className="border border-slate-200/90 rounded-2xl hover:shadow-md transition-all flex flex-col justify-between overflow-hidden bg-white"
              >
                <div className="p-4 space-y-3">
                  {/* Topo do Card: Código & Categoria */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-black text-xs px-2.5 py-1 rounded-lg bg-[#0F4C5C] text-white shadow-sm">
                      {pop.codigo}
                    </span>
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-semibold bg-slate-100 text-slate-700"
                    >
                      {pop.categoria}
                    </Badge>
                  </div>

                  {/* Situação com Potencial de Acidente */}
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                      Potencial de Acidente:
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm leading-snug mt-0.5">
                      {pop.titulo}
                    </h4>
                  </div>

                  {/* Tipos de Registro Associados */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Registro no app:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {pop.tiposRegistro.map((tr, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200"
                        >
                          <FileCheck2 className="w-3 h-3 text-blue-600" />
                          {tr}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Rodapé do Card: Quando Registrar */}
                <div className="bg-slate-50/80 px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#FF8C42]" /> Quando registrar:
                  </span>
                  <span className="font-bold text-slate-800 text-[11px]">
                    {pop.quandoRegistrar}
                  </span>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
