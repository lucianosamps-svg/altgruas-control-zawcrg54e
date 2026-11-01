import React, { useState, useEffect } from 'react'
import { useAuth } from '@/hooks/use-auth'
import {
  carregarModelosEquipamento,
  carregarInventarioItens,
  excluirModeloEquipamento,
} from '@/services/modeloEquipamentoService'
import { ModeloEquipamento, InventarioItem, getClassificacaoBadge } from '@/types/modeloEquipamento'
import { ModalFichaModelo } from '@/components/modelos/ModalFichaModelo'
import { ModalInventarioSimples } from '@/components/modelos/ModalInventarioSimples'
import { AcessoNegado } from '@/components/AcessoNegado'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Layers,
  Boxes,
  Plus,
  Search,
  Wrench,
  ShieldCheck,
  Award,
  AlertTriangle,
  Pencil,
  Trash2,
  Clock,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'

export function ModelosEquipamentoPage() {
  const { profile } = useAuth()
  const papel = profile?.papel || ''

  // REQUISITO 5: O item "Modelos" só aparece para os 3 perfis AltGruas:
  // - Administrador ('admin')
  // - Técnico especialista de manutenção ('tecnico_manutencao' ou 'tecnico')
  // - Técnico de diagnóstico e avaliação de risco ('tecnico_diagnostico')
  // Para os demais perfis: esconder em vez de falhar — sem item de menu, sem busca, rota responde inexistente.
  const isPerfilPermitido =
    papel === 'admin' ||
    papel === 'tecnico_manutencao' ||
    papel === 'tecnico_diagnostico' ||
    papel === 'tecnico'

  // Normalização do perfil para subcomponentes
  const perfilAltGruas: 'admin' | 'tecnico_manutencao' | 'tecnico_diagnostico' =
    papel === 'admin'
      ? 'admin'
      : papel === 'tecnico_diagnostico'
        ? 'tecnico_diagnostico'
        : 'tecnico_manutencao'

  // Todos os hooks devem ser chamados incondicionalmente no topo
  const [modelos, setModelos] = useState<ModeloEquipamento[]>([])
  const [inventarioItens, setInventarioItens] = useState<InventarioItem[]>([])
  const [carregando, setCarregando] = useState(true)

  // Filtros
  const [busca, setBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<string>('todos')
  const [filtroFabricante, setFiltroFabricante] = useState<string>('todos')

  // Modais
  const [modalModeloOpen, setModalModeloOpen] = useState(false)
  const [modeloSelecionado, setModeloSelecionado] = useState<ModeloEquipamento | null>(null)
  const [modalInventarioOpen, setModalInventarioOpen] = useState(false)

  const carregarDados = async () => {
    setCarregando(true)
    try {
      const [listaModelos, listaInv] = await Promise.all([
        carregarModelosEquipamento(),
        carregarInventarioItens(),
      ])
      setModelos(listaModelos)
      setInventarioItens(listaInv)
    } catch (err: any) {
      toast.error('Erro ao carregar modelos de equipamento')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    if (isPerfilPermitido) {
      carregarDados()
    }
  }, [isPerfilPermitido])

  if (!isPerfilPermitido) {
    return (
      <AcessoNegado
        moduloNome="Modelos de Equipamento"
        mensagem="O módulo de Modelos de Equipamento é restrito à equipe técnica AltGruas."
      />
    )
  }

  // Fabricantes únicos para filtro
  const fabricantesUnicos = Array.from(new Set(modelos.map((m) => m.fabricante))).filter(Boolean)

  // Modelos filtrados
  const modelosFiltrados = modelos.filter((m) => {
    const matchBusca =
      !busca.trim() ||
      m.modeloComercial.toLowerCase().includes(busca.toLowerCase()) ||
      m.fabricante.toLowerCase().includes(busca.toLowerCase()) ||
      (m.codigoInterno && m.codigoInterno.toLowerCase().includes(busca.toLowerCase()))

    const matchTipo = filtroTipo === 'todos' || m.tipo === filtroTipo
    const matchFab = filtroFabricante === 'todos' || m.fabricante === filtroFabricante

    return matchBusca && matchTipo && matchFab
  })

  // Ações
  const handleNovoModelo = () => {
    setModeloSelecionado(null)
    setModalModeloOpen(true)
  }

  const handleEditarModelo = (m: ModeloEquipamento) => {
    setModeloSelecionado(m)
    setModalModeloOpen(true)
  }

  const handleExcluirModelo = async (m: ModeloEquipamento) => {
    if (
      !confirm(
        `Deseja realmente excluir o modelo "${m.fabricante} ${m.modeloComercial}"? Caso existam equipamentos vinculados, altere o status para descontinuado.`,
      )
    ) {
      return
    }

    try {
      await excluirModeloEquipamento(m.id)
      toast.success('Modelo excluído com sucesso')
      carregarDados()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao excluir modelo')
    }
  }

  // Estatísticas de inventário
  const itensAbaixoDoMinimoCount = inventarioItens.filter(
    (it) => it.ativo && it.saldoAtual < it.saldoMinimo,
  ).length

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-6 h-6 text-[#004A99]" />
            <h2 className="text-xl md:text-2xl font-black uppercase text-[#1A1A1A] tracking-tight">
              Modelos de Equipamento
            </h2>
          </div>
          <p className="text-xs md:text-sm text-slate-500">
            Camada acima do equipamento físico: ranking de dificuldade técnica, ferramentas e EPIs
            por família.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Botão de Inventário */}
          <Button
            onClick={() => setModalInventarioOpen(true)}
            variant="outline"
            className="border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold shadow-xs text-xs h-9 gap-1.5"
          >
            <Boxes className="w-4 h-4 text-[#004A99]" />
            Inventário de Materiais
            {itensAbaixoDoMinimoCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-amber-500 text-white rounded-full text-[10px] font-bold">
                {itensAbaixoDoMinimoCount}
              </span>
            )}
          </Button>

          {/* Botão Novo Modelo (apenas admin pode criar novo modelo de equipamento) */}
          {perfilAltGruas === 'admin' && (
            <Button
              onClick={handleNovoModelo}
              className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-9 px-4 rounded-xl shadow-xs gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Novo Modelo
            </Button>
          )}
        </div>
      </div>

      {/* CARD DE ALERTA DE INVENTÁRIO (PENDÊNCIAS DO ALMOXARIFADO) */}
      {itensAbaixoDoMinimoCount > 0 && (
        <div
          onClick={() => setModalInventarioOpen(true)}
          className="p-3.5 bg-amber-50/90 border border-amber-300 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-amber-100/80 transition-all shadow-xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-bold text-amber-900 block">
                Alerta de Materiais: {itensAbaixoDoMinimoCount} item(ns) abaixo do estoque mínimo
              </span>
              <span className="text-[11px] text-amber-700">
                Itens obrigatórios com saldo insuficiente geram aviso na ficha do equipamento antes
                do check-in.
              </span>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-900 underline">Abrir inventário</span>
        </div>
      )}

      {/* FILTROS */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por modelo comercial, fabricante ou código..."
              className="pl-9 h-9 text-xs"
            />
          </div>

          <div>
            <Select value={filtroTipo} onValueChange={setFiltroTipo}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Tipo de Equipamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os tipos</SelectItem>
                <SelectItem value="grua_torre_fixa">Grua Torre Fixa</SelectItem>
                <SelectItem value="grua_ascensional">Grua Ascensional</SelectItem>
                <SelectItem value="elevador_cremalheira">Elevador Cremalheira</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Select value={filtroFabricante} onValueChange={setFiltroFabricante}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Fabricante" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os fabricantes</SelectItem>
                {fabricantesUnicos.map((fab) => (
                  <SelectItem key={fab} value={fab}>
                    {fab}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {(busca || filtroTipo !== 'todos' || filtroFabricante !== 'todos') && (
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
            <span>
              Exibindo <strong>{modelosFiltrados.length}</strong> de {modelos.length} modelos
            </span>
            <button
              onClick={() => {
                setBusca('')
                setFiltroTipo('todos')
                setFiltroFabricante('todos')
              }}
              className="text-[#004A99] hover:underline font-bold"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      {/* GRADE DE CARDS DOS MODELOS */}
      {carregando ? (
        <div className="p-12 text-center text-slate-400 text-xs">Carregando modelos...</div>
      ) : modelosFiltrados.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
          <Layers className="w-8 h-8 text-slate-300 mx-auto" />
          <h4 className="text-sm font-bold text-slate-700">Nenhum modelo encontrado</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Cadastre os modelos comerciais da sua frota (ex: GF 6020, SGT 3610) para definir o
            ranking de dificuldade e listas de materiais.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {modelosFiltrados.map((m) => {
            const rankingMont = m.rankings?.montagem
            const badgeMont = rankingMont
              ? getClassificacaoBadge(rankingMont.classificacaoDerivada)
              : null
            const temFerramentas = (m.ferramentas || []).length > 0
            const temEpis = (m.epis || []).length > 0

            return (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Topo do card: Fabricante + Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#004A99] bg-blue-50 px-2 py-0.5 rounded-md">
                        {m.fabricante}
                      </span>
                      <h3 className="text-base font-black text-slate-900 mt-1">
                        {m.modeloComercial}
                      </h3>
                      {m.familiaGeracao && (
                        <p className="text-[11px] text-slate-500">{m.familiaGeracao}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          m.status === 'ativo'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {m.status === 'ativo' ? 'Ativo' : 'Descontinuado'}
                      </span>
                      {m.codigoInterno && (
                        <span className="text-[10px] font-mono text-slate-400">
                          {m.codigoInterno}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Informações da Família Técnica */}
                  <div className="p-3 bg-slate-50 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Tipo:</span>
                      <span className="font-bold text-slate-700 capitalize">
                        {m.tipo.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Máquinas Físicas:</span>
                      <span className="font-bold text-[#004A99] bg-blue-100/60 px-2 py-0.5 rounded">
                        {m.equipamentosVinculadosQtd || 0} na frota
                      </span>
                    </div>

                    {/* Ranking de Montagem (Restrito AltGruas) */}
                    {rankingMont && badgeMont ? (
                      <div className="pt-2 border-t border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600 font-bold flex items-center gap-1 text-[11px]">
                            <Award className="w-3.5 h-3.5 text-amber-600" />
                            Montagem:
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-black border ${badgeMont.corBg} ${badgeMont.corTexto} ${badgeMont.corBorder}`}
                          >
                            {badgeMont.label} (Score {rankingMont.classificacaoDerivada})
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {rankingMont.tempoReferenciaHoras}h ref.
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" /> Mín. {rankingMont.equipeMinima} pessoas
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-200 text-[11px] text-amber-700 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Ranking pendente de revisão
                      </div>
                    )}
                  </div>

                  {/* Resumo de Materiais */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 bg-blue-50/60 border border-blue-100 rounded-xl flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-[#004A99]" />
                      <div>
                        <span className="text-[10px] text-slate-500 block">Ferramentas</span>
                        <span className="font-bold text-slate-800">
                          {(m.ferramentas || []).length} item(ns)
                        </span>
                      </div>
                    </div>

                    <div className="p-2.5 bg-emerald-50/60 border border-emerald-100 rounded-xl flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <div>
                        <span className="text-[10px] text-slate-500 block">
                          EPIs (visível cliente)
                        </span>
                        <span className="font-bold text-slate-800">
                          {(m.epis || []).length} item(ns)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Avisos de lista vazia */}
                  {(!temFerramentas || !temEpis) && (
                    <p className="text-[10px] text-amber-700 bg-amber-50 p-1.5 rounded-lg border border-amber-200">
                      Aviso: Modelo sem lista completa de materiais (
                      {!temFerramentas ? 'ferramentas' : ''}
                      {!temFerramentas && !temEpis ? ' e ' : ''}
                      {!temEpis ? 'EPIs' : ''} pendentes).
                    </p>
                  )}
                </div>

                {/* Rodapé do Card com Ações */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <Button
                    size="sm"
                    onClick={() => handleEditarModelo(m)}
                    className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-8 px-3 rounded-lg gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Abrir Ficha do Modelo
                  </Button>

                  {perfilAltGruas === 'admin' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleExcluirModelo(m)}
                      className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600"
                      title="Excluir modelo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* MODAL FICHA DO MODELO (IDENTIFICAÇÃO, RANKINGS, FERRAMENTAS, EPIS) */}
      <ModalFichaModelo
        open={modalModeloOpen}
        onOpenChange={setModalModeloOpen}
        modelo={modeloSelecionado}
        inventarioItens={inventarioItens}
        onSalvo={carregarDados}
        perfilAltGruas={perfilAltGruas}
      />

      {/* MODAL DE INVENTÁRIO SIMPLES */}
      <ModalInventarioSimples
        open={modalInventarioOpen}
        onOpenChange={setModalInventarioOpen}
        itens={inventarioItens}
        onAtualizado={carregarDados}
        podeEditar={perfilAltGruas === 'admin' || perfilAltGruas === 'tecnico_manutencao'}
      />
    </div>
  )
}
export default ModelosEquipamentoPage
