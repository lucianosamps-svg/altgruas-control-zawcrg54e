import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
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
  Edit3,
  Calendar,
  Save,
  FileText,
  ChevronRight,
  ExternalLink,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { PopNeRoItem } from '@/types/prontuario'
import { CATEGORIAS_POP, TIPOS_REGISTRO_NERO } from '@/data/matrizPopNeroData'
import { normalizarTipoRegistroSlug } from '@/data/modelosRegistroData'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { atualizarRevisaoPop } from '@/services/popNeroService'
import logoNeRo from '@/assets/logo-nero-c9b53.png'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { toast } from 'sonner'

export default function MatrizPopNero() {
  const { popsNeRo, recarregarPopsNeRo } = useApp()
  const { canAcessarMatrizPop, canManageFleet } = useAuth()

  // Estado para modal de edição de revisão (Admin / Gestor)
  const [popEditando, setPopEditando] = useState<PopNeRoItem | null>(null)
  const [revisaoInput, setRevisaoInput] = useState('')
  const [dataRevisaoInput, setDataRevisaoInput] = useState('')
  const [salvandoRevisao, setSalvandoRevisao] = useState(false)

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

  const handleAbrirEditarRevisao = (pop: PopNeRoItem) => {
    setPopEditando(pop)
    setRevisaoInput(pop.revisao || 'Rev. 01')
    setDataRevisaoInput(pop.dataRevisao || new Date().toISOString().split('T')[0])
  }

  const handleSalvarRevisao = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!popEditando) return
    if (!revisaoInput.trim()) {
      toast.error('Informe o código de revisão (ex: Rev. 02)')
      return
    }

    setSalvandoRevisao(true)
    try {
      const { sucesso, erro } = await atualizarRevisaoPop(
        popEditando.id,
        revisaoInput.trim(),
        dataRevisaoInput || new Date().toISOString().split('T')[0],
      )

      if (!sucesso) {
        toast.error('Erro ao salvar revisão do POP', { description: erro })
        return
      }

      toast.success('Revisão do POP atualizada com sucesso!', {
        description: `${popEditando.codigo} agora está em ${revisaoInput} (${dataRevisaoInput}).`,
      })
      await recarregarPopsNeRo()
      setPopEditando(null)
    } catch (err: any) {
      toast.error('Falha ao atualizar revisão do POP')
    } finally {
      setSalvandoRevisao(false)
    }
  }

  const formatarDataBr = (dataIso?: string) => {
    if (!dataIso) return ''
    try {
      const [ano, mes, dia] = dataIso.split('-')
      if (ano && mes && dia) return `${dia}/${mes}/${ano}`
      return new Date(dataIso).toLocaleDateString('pt-BR')
    } catch {
      return dataIso
    }
  }

  if (!canAcessarMatrizPop) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto my-12 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">Acesso Restrito à Matriz NeRo</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            A consulta e gestão da Matriz POP NeRo (56 POPs com Potencial de Acidente) é reservada a
            Técnicos de Diagnóstico e Avaliação de Risco, Gestores de Frota e Administradores.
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
                  <span className="p-1 rounded-md bg-[#0F4C5C]/10 text-[#0F4C5C]">
                    <Layers className="w-4 h-4" />
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#0F4C5C] tracking-tight">
                    Matriz POP NeRo × Registro
                  </h2>
                </div>
                <p className="text-xs text-[#0F4C5C] font-semibold mt-0.5 tracking-wider uppercase">
                  Núcleo Estratégico de Risco Operacional &bull; Prevenção &bull; Organização
                  Operacional
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                  Catálogo oficial dos 56 Procedimentos Operacionais com Potencial de Acidente
                  mapeados aos 10 tipos de registro do aplicativo.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end flex-wrap">
              <Link to="/pops-nero">
                <Button
                  size="sm"
                  className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold h-9 gap-1.5 shadow-sm"
                >
                  <FileText className="w-3.5 h-3.5 text-[#FF8C42]" />
                  <span>Consultar POPs NeRo (Conteúdo)</span>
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

      {/* GUIA RESUMIDO DOS 10 TIPOS DE REGISTRO (COLAPSADO EM ACORDEÃO - Item 11 UX) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm">
        <Accordion type="single" collapsible defaultValue="">
          <AccordionItem value="tipos-registro" className="border-none">
            <AccordionTrigger className="py-1 hover:no-underline">
              <div className="flex items-center justify-between w-full pr-3 text-left">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#FF8C42]" /> 10 Tipos de Registro do
                  Ecossistema NeRo
                  {tipoRegistroFiltro !== 'todos' && (
                    <Badge
                      variant="outline"
                      className="text-[10px] border-[#0D3B45] text-[#0D3B45] bg-[#0D3B45]/5"
                    >
                      Filtro ativo: {tipoRegistroFiltro}
                    </Badge>
                  )}
                </h3>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  Clique para abrir/fechar o catálogo dos 10 tipos
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-3 pb-1">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {TIPOS_REGISTRO_NERO.map((item) => {
                  const isSelected = tipoRegistroFiltro === item.tipo
                  return (
                    <button
                      key={item.tipo}
                      type="button"
                      onClick={() => setTipoRegistroFiltro(isSelected ? 'todos' : item.tipo)}
                      className={`p-2 rounded-xl text-left border transition-all text-xs flex flex-col justify-between ${
                        isSelected
                          ? 'border-[#0D3B45] bg-[#0D3B45]/5 shadow-sm ring-1 ring-[#0D3B45]'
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
                        <span className="text-[10px] font-bold text-[#0D3B45] mt-1.5 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Filtrando
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      {/* BARRA UNIFICADA: CHIPS PRIMÁRIOS + BUSCA COMO REFINAMENTO (Item 2 UX - Dropdowns removidos) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
        {/* Chips de categoria como filtro primário */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Categorias (filtro primário)
            </span>
            <span className="text-xs font-semibold text-[#0D3B45]">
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
            placeholder="Refinar busca por número (ex: 01, 14), título, situação ou palavra-chave..."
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
                  {/* Topo do Card: Código, Revisão & Categoria */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-black text-xs px-2.5 py-1 rounded-lg bg-[#0F4C5C] text-white shadow-sm">
                        {pop.codigo}
                      </span>
                      {/* Badge discreto de Versão e Data da Revisão */}
                      <span
                        className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 shadow-2xs"
                        title={`Versão de governança: ${pop.revisao || 'Rev. 01'} de ${formatarDataBr(pop.dataRevisao) || '15/01/2026'}`}
                      >
                        {pop.revisao || 'Rev. 01'}
                        {pop.dataRevisao && (
                          <span className="text-amber-700/80 font-normal ml-1 hidden sm:inline">
                            · {formatarDataBr(pop.dataRevisao)}
                          </span>
                        )}
                      </span>
                    </div>

                    <Badge
                      variant="secondary"
                      className="text-[10px] font-semibold bg-slate-100 text-slate-700 shrink-0"
                    >
                      {pop.categoria}
                    </Badge>
                  </div>

                  {/* Situação com Potencial de Acidente (link direto ao detalhe do POP) */}
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                      Potencial de Acidente (Diagnóstico):
                    </span>
                    <Link
                      to={`/pops-nero/${pop.numero}`}
                      className="font-bold text-slate-900 hover:text-[#0F4C5C] text-sm leading-snug mt-0.5 block hover:underline transition-colors"
                      title="Ver Diagnóstico, Avaliação de Risco e Solução deste POP"
                    >
                      {pop.titulo}
                    </Link>
                  </div>

                  {/* Tipos de Registro Associados */}
                  <div className="space-y-1.5 pt-1 border-t border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Modelos de Registro / Checklists:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {pop.tiposRegistro.map((tr, i) => {
                        const slug = normalizarTipoRegistroSlug(tr)
                        return (
                          <Link
                            key={i}
                            to={`/modelos-registro?tipo=${slug}&pop=${pop.numero}`}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200 hover:bg-blue-100 hover:border-blue-400 transition-colors"
                            title={`Consultar modelo de referência de "${tr}" para o ${pop.codigo}`}
                          >
                            <FileCheck2 className="w-3 h-3 text-blue-600" />
                            <span>{tr}</span>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Rodapé do Card: Quando Registrar e Ações (Ver POP + Revisão) */}
                <div className="bg-slate-50/80 px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 gap-2">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                    <Clock className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                    <span className="truncate">
                      Quando:{' '}
                      <strong className="text-slate-800 font-semibold">
                        {pop.quandoRegistrar}
                      </strong>
                    </span>
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <Link
                      to={`/pops-nero/${pop.numero}`}
                      className="h-6 px-2 text-[10px] font-bold text-[#0F4C5C] hover:bg-[#0F4C5C]/10 rounded flex items-center gap-0.5 transition-colors"
                      title="Abrir procedimento completo com risco e solução"
                    >
                      <span>Ver POP</span>
                      <ChevronRight className="w-3 h-3 text-[#FF8C42]" />
                    </Link>

                    {canManageFleet && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleAbrirEditarRevisao(pop)}
                        className="h-6 px-1.5 text-[10px] font-semibold text-slate-600 hover:text-[#0F4C5C] hover:bg-[#0F4C5C]/10 shrink-0 gap-1"
                        title="Atualizar revisão deste POP"
                      >
                        <Edit3 className="w-3 h-3 text-[#FF8C42]" />
                        <span className="hidden lg:inline">Revisão</span>
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* MODAL PARA ATUALIZAR REVISÃO DO POP (GESTORES / ADMINS) */}
      <Dialog open={!!popEditando} onOpenChange={(open) => !open && setPopEditando(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-[#0F4C5C]">
              <FileText className="w-5 h-5 text-[#FF8C42]" />
              <DialogTitle className="text-lg font-bold text-[#0F4C5C]">
                Governança Documental — {popEditando?.codigo}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Atualize a revisão e data de vigência técnica deste procedimento. A versão ficará
              gravada imutavelmente nos novos registros realizados.
            </DialogDescription>
          </DialogHeader>

          {popEditando && (
            <form onSubmit={handleSalvarRevisao} className="space-y-4 py-2 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <span className="font-bold text-slate-900 block text-xs">
                  {popEditando.codigo} — {popEditando.titulo}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Categoria: {popEditando.categoria}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Número da Revisão *
                  </Label>
                  <Input
                    value={revisaoInput}
                    onChange={(e) => setRevisaoInput(e.target.value)}
                    placeholder="Ex: Rev. 02"
                    className="mt-1 h-9 text-xs"
                    required
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Padrão: Rev. 01, Rev. 02...
                  </span>
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Data da Revisão *</Label>
                  <Input
                    type="date"
                    value={dataRevisaoInput}
                    onChange={(e) => setDataRevisaoInput(e.target.value)}
                    className="mt-1 h-9 text-xs"
                    required
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Data de emissão/aprovação
                  </span>
                </div>
              </div>

              <div className="p-2.5 bg-amber-50/70 border border-amber-200 rounded-lg text-[11px] text-amber-900 leading-relaxed">
                <strong>Rastreabilidade NeRo:</strong> alterações de revisão valem para novos
                registros. Registros passados mantêm imutável a versão utilizada na data do serviço.
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPopEditando(null)}
                  disabled={salvandoRevisao}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={salvandoRevisao}
                  className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold"
                >
                  <Save className="w-3.5 h-3.5 mr-1" />
                  {salvandoRevisao ? 'Salvando...' : 'Salvar Revisão'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
