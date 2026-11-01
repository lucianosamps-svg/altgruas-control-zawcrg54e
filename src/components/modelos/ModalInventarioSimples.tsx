import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  InventarioItem,
  CategoriaInventario,
  LocalizacaoInventario,
} from '@/types/modeloEquipamento'
import {
  salvarInventarioItem,
  excluirOuInativarInventarioItem,
} from '@/services/modeloEquipamentoService'
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Boxes,
  Loader2,
  ShieldCheck,
  Wrench,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'

interface ModalInventarioSimplesProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  itens: InventarioItem[]
  onAtualizado: () => void
  podeEditar: boolean
}

export function ModalInventarioSimples({
  open,
  onOpenChange,
  itens,
  onAtualizado,
  podeEditar,
}: ModalInventarioSimplesProps) {
  const [busca, setBusca] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState<string>('todos')
  const [filtroAlerta, setFiltroAlerta] = useState(false)

  // Formulário de novo/edição de item
  const [modoForm, setModoForm] = useState(false)
  const [itemIdEdicao, setItemIdEdicao] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [categoria, setCategoria] = useState<CategoriaInventario>('ferramenta')
  const [unidade, setUnidade] = useState('un')
  const [saldoAtual, setSaldoAtual] = useState<number>(1)
  const [saldoMinimo, setSaldoMinimo] = useState<number>(1)
  const [localizacao, setLocalizacao] = useState<LocalizacaoInventario>('almoxarifado')
  const [ca, setCa] = useState('')
  const [observacao, setObservacao] = useState('')
  const [ativo, setAtivo] = useState(true)
  const [salvando, setSalvando] = useState(false)

  const abrirNovo = () => {
    setItemIdEdicao(null)
    setNome('')
    setCategoria('ferramenta')
    setUnidade('un')
    setSaldoAtual(1)
    setSaldoMinimo(1)
    setLocalizacao('almoxarifado')
    setCa('')
    setObservacao('')
    setAtivo(true)
    setModoForm(true)
  }

  const abrirEdicao = (it: InventarioItem) => {
    setItemIdEdicao(it.id)
    setNome(it.nome)
    setCategoria(it.categoria)
    setUnidade(it.unidade || 'un')
    setSaldoAtual(it.saldoAtual)
    setSaldoMinimo(it.saldoMinimo)
    setLocalizacao(it.localizacao)
    setCa(it.ca || '')
    setObservacao(it.observacao || '')
    setAtivo(it.ativo)
    setModoForm(true)
  }

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) {
      toast.error('Informe o nome do item')
      return
    }

    setSalvando(true)
    try {
      await salvarInventarioItem({
        id: itemIdEdicao || undefined,
        nome: nome.trim(),
        categoria,
        unidade: unidade.trim() || 'un',
        saldoAtual: Math.max(0, Number(saldoAtual) || 0),
        saldoMinimo: Math.max(0, Number(saldoMinimo) || 0),
        localizacao,
        ca: categoria === 'epi' ? ca.trim() : undefined,
        observacao: observacao.trim(),
        ativo,
      })

      toast.success(
        itemIdEdicao ? 'Item atualizado com sucesso!' : 'Item cadastrado no inventário!',
      )
      setModoForm(false)
      onAtualizado()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar item')
    } finally {
      setSalvando(false)
    }
  }

  const handleRemover = async (id: string, nomeItem: string) => {
    if (
      !confirm(
        `Deseja inativar/remover o item "${nomeItem}"? O histórico de uso no sistema será mantido.`,
      )
    ) {
      return
    }

    try {
      const res = await excluirOuInativarInventarioItem(id)
      if (res.inativado) {
        toast.info(`Item "${nomeItem}" inativado com sucesso (histórico de modelos preservado).`)
      } else {
        toast.success(`Item "${nomeItem}" removido com sucesso.`)
      }
      onAtualizado()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao remover item')
    }
  }

  // Itens filtrados
  const itensFiltrados = itens.filter((it) => {
    const matchBusca =
      !busca.trim() ||
      it.nome.toLowerCase().includes(busca.toLowerCase()) ||
      (it.ca && it.ca.includes(busca))
    const matchCat = filtroCategoria === 'todos' || it.categoria === filtroCategoria
    const matchAlerta = !filtroAlerta || it.saldoAtual < it.saldoMinimo
    return matchBusca && matchCat && matchAlerta
  })

  const itensAbaixoDoMinimoCount = itens.filter(
    (it) => it.ativo && it.saldoAtual < it.saldoMinimo,
  ).length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Boxes className="w-5 h-5 text-[#004A99]" />
              <DialogTitle className="text-base font-black text-slate-900 uppercase tracking-tight">
                Inventário de Materiais (Saldo Simples)
              </DialogTitle>
            </div>
            {podeEditar && !modoForm && (
              <Button
                size="sm"
                onClick={abrirNovo}
                className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-8 px-3 rounded-lg gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Novo Item
              </Button>
            )}
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Controle de saldo para ferramentas e EPIs dos modelos. Objetivo: não perder nem
            extraviar material nas obras e montagens.
          </DialogDescription>
        </DialogHeader>

        {/* Card de Aviso / Pendências de Saldo Mínimo */}
        {itensAbaixoDoMinimoCount > 0 && !modoForm && (
          <div
            onClick={() => setFiltroAlerta((v) => !v)}
            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
              filtroAlerta
                ? 'bg-amber-100 border-amber-400 text-amber-900'
                : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/70'
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-xs font-bold">
                {itensAbaixoDoMinimoCount} item(ns) com saldo abaixo do mínimo no almoxarifado
              </span>
            </div>
            <span className="text-[11px] font-semibold underline">
              {filtroAlerta ? 'Mostrar todos' : 'Filtrar pendentes'}
            </span>
          </div>
        )}

        {modoForm ? (
          /* FORMULÁRIO DE ITEM */
          <form
            onSubmit={handleSalvar}
            className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h4 className="font-bold text-slate-900 text-sm">
                {itemIdEdicao ? 'Editar Item do Inventário' : 'Novo Item no Inventário'}
              </h4>
              <button
                type="button"
                onClick={() => setModoForm(false)}
                className="text-xs text-slate-500 hover:underline"
              >
                Voltar à listagem
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold text-slate-700">Categoria *</Label>
                <Select
                  value={categoria}
                  onValueChange={(v: CategoriaInventario) => setCategoria(v)}
                >
                  <SelectTrigger className="h-9 text-xs bg-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="ferramenta">Ferramenta</SelectItem>
                    <SelectItem value="epi">EPI (Equipamento de Proteção)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-bold text-slate-700">Nome do Item *</Label>
                <Input
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Torquímetro 1/2 ou Cinto Paraquedista"
                  className="h-9 text-xs bg-white mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <Label className="text-xs font-bold text-slate-700">Unidade</Label>
                <Input
                  value={unidade}
                  onChange={(e) => setUnidade(e.target.value)}
                  placeholder="un, par, m..."
                  className="h-9 text-xs bg-white mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-bold text-slate-700">Saldo Atual *</Label>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={saldoAtual}
                  onChange={(e) => setSaldoAtual(Number(e.target.value))}
                  className="h-9 text-xs bg-white mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-bold text-slate-700">Saldo Mínimo *</Label>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={saldoMinimo}
                  onChange={(e) => setSaldoMinimo(Number(e.target.value))}
                  className="h-9 text-xs bg-white mt-1"
                />
              </div>

              <div>
                <Label className="text-xs font-bold text-slate-700">Localização</Label>
                <Select
                  value={localizacao}
                  onValueChange={(v: LocalizacaoInventario) => setLocalizacao(v)}
                >
                  <SelectTrigger className="h-9 text-xs bg-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="almoxarifado">Almoxarifado Central</SelectItem>
                    <SelectItem value="obra">Obra / Campo</SelectItem>
                    <SelectItem value="veiculo">Veículo Técnico</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {categoria === 'epi' && (
              <div>
                <Label className="text-xs font-bold text-slate-700">
                  Certificado de Aprovação (CA)
                </Label>
                <Input
                  value={ca}
                  onChange={(e) => setCa(e.target.value)}
                  placeholder="Ex: 36.852"
                  className="h-9 text-xs bg-white mt-1"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Apoio à rastreabilidade e organização de controles conforme NR-18/NR-35.
                </p>
              </div>
            )}

            <div>
              <Label className="text-xs font-bold text-slate-700">Observações</Label>
              <Textarea
                rows={2}
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Detalhes técnicos, calibração, marcação..."
                className="text-xs bg-white mt-1"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                  className="rounded border-slate-300 text-[#004A99]"
                />
                Item ativo no inventário
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModoForm(false)}
                className="h-8 text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={salvando}
                size="sm"
                className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-8 px-4"
              >
                {salvando ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                )}
                Salvar Item
              </Button>
            </div>
          </form>
        ) : (
          /* LISTAGEM DE ITENS */
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <Input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar material por nome ou CA..."
                  className="pl-8 h-8 text-xs bg-slate-50 border-slate-200"
                />
              </div>

              <div className="flex gap-2">
                <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
                  <SelectTrigger className="h-8 text-xs w-[130px] bg-slate-50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="todos">Todas categorias</SelectItem>
                    <SelectItem value="ferramenta">Ferramentas</SelectItem>
                    <SelectItem value="epi">EPIs</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100 text-xs">
                {itensFiltrados.length === 0 ? (
                  <div className="p-8 text-center text-slate-400">
                    Nenhum item encontrado no inventário com os filtros atuais.
                  </div>
                ) : (
                  itensFiltrados.map((it) => {
                    const abaixoMinimo = it.saldoAtual < it.saldoMinimo
                    return (
                      <div
                        key={it.id}
                        className="p-3 flex items-center justify-between hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2 rounded-lg mt-0.5 ${
                              it.categoria === 'ferramenta'
                                ? 'bg-blue-50 text-[#004A99]'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {it.categoria === 'ferramenta' ? (
                              <Wrench className="w-4 h-4" />
                            ) : (
                              <ShieldCheck className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800">{it.nome}</span>
                              {!it.ativo && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 font-bold">
                                  Inativo
                                </span>
                              )}
                              {it.ca && (
                                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-mono font-bold">
                                  CA {it.ca}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                              <span className="capitalize">{it.categoria}</span>
                              <span>•</span>
                              <span>Local: {it.localizacao}</span>
                              {it.observacao && (
                                <>
                                  <span>•</span>
                                  <span className="truncate max-w-[200px]">{it.observacao}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="flex items-center justify-end gap-1 font-bold">
                              <span
                                className={`text-sm ${
                                  abaixoMinimo ? 'text-amber-700' : 'text-slate-800'
                                }`}
                              >
                                {it.saldoAtual}
                              </span>
                              <span className="text-[11px] text-slate-500 font-normal">
                                {it.unidade}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Mínimo: {it.saldoMinimo} {it.unidade}
                            </div>
                            {abaixoMinimo && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                <AlertTriangle className="w-2.5 h-2.5" /> Abaixo do mín.
                              </span>
                            )}
                          </div>

                          {podeEditar && (
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => abrirEdicao(it)}
                                className="h-7 text-xs px-2 text-slate-600 hover:text-slate-900"
                              >
                                Editar
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRemover(it.id, it.nome)}
                                className="h-7 w-7 p-0 text-slate-400 hover:text-rose-600"
                                title="Inativar ou remover"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
