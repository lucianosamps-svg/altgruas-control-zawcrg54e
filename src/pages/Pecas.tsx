import React, { useEffect, useMemo, useState } from 'react'
import {
  Package,
  Search,
  Truck,
  Wrench,
  ShieldAlert,
  Plus,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Building2,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/use-auth'
import {
  getFornecedores,
  getPecas,
  getPecaFornecedores,
  getTrocas,
  getModelos,
  getEquipamentos,
  registrarTroca,
  criarPeca,
  atualizarPeca,
  criarFornecedor,
  atualizarFornecedor,
  cruzarVencimento,
  formatarPreco,
  formatarData,
  ORDEM_CATEGORIA,
  ROTULO_CATEGORIA,
  type Fornecedor,
  type Peca,
  type PecaFornecedor,
  type TrocaPeca,
  type ModeloEquipamento,
  type EquipamentoResumo,
  type CategoriaPeca,
} from '@/services/pecasService'

// ============================================================================
// PEÇAS E REPOSIÇÃO
//
// O que esta tela resolve, na ordem em que o problema aparece:
//   1. "Esta peça serve no meu equipamento?"     → catálogo por modelo
//   2. "Quem tem essa peça e quanto custa?"      → fornecedores vinculados
//   3. "Quando troquei isso pela última vez?"    → registro de troca
//   4. "O que está vencido nesta máquina?"       → cruzamento com a periodicidade
//
// O item 3 alimenta o 4. Sem registrar troca, a tela de vencimento fica vazia —
// e é de propósito: o app não inventa que uma peça está em dia só porque nunca
// foi trocada.
// ============================================================================

export default function Pecas() {
  const [pecas, setPecas] = useState<Peca[]>([])
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [vinculos, setVinculos] = useState<PecaFornecedor[]>([])
  const [trocas, setTrocas] = useState<TrocaPeca[]>([])
  const [modelos, setModelos] = useState<ModeloEquipamento[]>([])
  const [equipamentos, setEquipamentos] = useState<EquipamentoResumo[]>([])
  const [carregando, setCarregando] = useState(true)

  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState<'todas' | CategoriaPeca>('todas')
  const [modeloFiltro, setModeloFiltro] = useState<'todos' | string>('todos')
  const [aba, setAba] = useState<'catalogo' | 'vencidas' | 'fornecedores'>('catalogo')

  const [modalTroca, setModalTroca] = useState(false)
  const [trocaEquip, setTrocaEquip] = useState('')
  const [trocaPeca, setTrocaPeca] = useState('')
  const [trocaData, setTrocaData] = useState(new Date().toISOString().slice(0, 10))
  const [trocaQtd, setTrocaQtd] = useState('1')
  const [trocaPreco, setTrocaPreco] = useState('')
  const [trocaMotivo, setTrocaMotivo] = useState('desgaste')
  const [salvando, setSalvando] = useState(false)

  // Cadastro e edição — só o administrador vê os botões. O banco também barra
  // (RLS), mas esconder o botão evita a pessoa preencher formulário à toa.
  const { perfilEfetivoId } = useAuth()
  const podeEditar = perfilEfetivoId === 'admin'

  const [modalFornecedor, setModalFornecedor] = useState(false)
  const [editandoForn, setEditandoForn] = useState<Fornecedor | null>(null)
  const [fNome, setFNome] = useState('')
  const [fTipo, setFTipo] = useState('fabricante')
  const [fUf, setFUf] = useState('')
  const [fCidade, setFCidade] = useState('')
  const [fSite, setFSite] = useState('')
  const [fTelefone, setFTelefone] = useState('')
  const [fEmail, setFEmail] = useState('')
  const [fObs, setFObs] = useState('')

  const [modalPeca, setModalPeca] = useState(false)
  const [editandoPeca, setEditandoPeca] = useState<Peca | null>(null)
  const [pNome, setPNome] = useState('')
  const [pModelo, setPModelo] = useState('')
  const [pCategoria, setPCategoria] = useState<CategoriaPeca>('outros')
  const [pCodigo, setPCodigo] = useState('')
  const [pEspec, setPEspec] = useState('')
  const [pPeriodo, setPPeriodo] = useState('')
  const [pCritica, setPCritica] = useState(false)

  function abrirFornecedor(f?: Fornecedor) {
    setEditandoForn(f || null)
    setFNome(f?.nome || '')
    setFTipo(f?.tipo || 'fabricante')
    setFUf(f?.uf || '')
    setFCidade(f?.cidade || '')
    setFSite(f?.site || '')
    setFTelefone(f?.telefone || '')
    setFEmail(f?.email || '')
    setFObs(f?.observacoes || '')
    setModalFornecedor(true)
  }

  function abrirPeca(p?: Peca) {
    setEditandoPeca(p || null)
    setPNome(p?.nome || '')
    setPModelo(p?.modelo_id || '')
    setPCategoria((p?.categoria as CategoriaPeca) || 'outros')
    setPCodigo(p?.codigo || '')
    setPEspec(p?.especificacao || '')
    setPPeriodo(p?.periodicidade_meses ? String(p.periodicidade_meses) : '')
    setPCritica(Boolean(p?.critica))
    setModalPeca(true)
  }

  async function salvarFornecedor() {
    if (!fNome.trim()) {
      toast.error('Informe o nome do fornecedor.')
      return
    }
    setSalvando(true)
    const dados = {
      nome: fNome,
      tipo: fTipo,
      uf: fUf || null,
      cidade: fCidade || null,
      site: fSite || null,
      telefone: fTelefone || null,
      email: fEmail || null,
      observacoes: fObs || null,
    }
    const r = editandoForn
      ? await atualizarFornecedor(editandoForn.id, { ...dados, ativo: editandoForn.ativo ?? true })
      : await criarFornecedor(dados)
    setSalvando(false)
    if (!r.ok) {
      toast.error(r.erro || 'Não foi possível salvar.')
      return
    }
    toast.success(editandoForn ? 'Fornecedor atualizado.' : 'Fornecedor cadastrado.')
    setModalFornecedor(false)
    setFornecedores(await getFornecedores())
  }

  async function salvarPeca() {
    if (!pNome.trim()) {
      toast.error('Informe o nome da peça.')
      return
    }
    setSalvando(true)
    const dados = {
      nome: pNome,
      modelo_id: pModelo || null,
      categoria: pCategoria,
      codigo: pCodigo || null,
      especificacao: pEspec || null,
      periodicidade_meses: pPeriodo ? Number(pPeriodo) : null,
      critica: pCritica,
    }
    const r = editandoPeca
      ? await atualizarPeca(editandoPeca.id, { ...dados, ativo: editandoPeca.ativo ?? true })
      : await criarPeca(dados)
    setSalvando(false)
    if (!r.ok) {
      toast.error(r.erro || 'Não foi possível salvar.')
      return
    }
    toast.success(editandoPeca ? 'Peça atualizada.' : 'Peça cadastrada.')
    setModalPeca(false)
    setPecas(await getPecas())
  }

  useEffect(() => {
    let ativo = true
    ;(async () => {
      setCarregando(true)
      const [p, f, v, t, m, e] = await Promise.all([
        getPecas(),
        getFornecedores(),
        getPecaFornecedores(),
        getTrocas(),
        getModelos(),
        getEquipamentos(),
      ])
      if (!ativo) return
      setPecas(p)
      setFornecedores(f)
      setVinculos(v)
      setTrocas(t)
      setModelos(m)
      setEquipamentos(e)
      setCarregando(false)
    })()
    return () => {
      ativo = false
    }
  }, [])

  const nomeModelo = (id?: string | null) => {
    if (!id) return 'Todos os modelos'
    const m = modelos.find((x) => x.id === id)
    return m ? `${m.fabricante} ${m.modelo_comercial}` : 'Modelo'
  }

  const filtradas = useMemo(() => {
    const q = busca.toLowerCase().trim()
    return pecas.filter((p) => {
      if (categoria !== 'todas' && p.categoria !== categoria) return false
      if (modeloFiltro !== 'todos' && p.modelo_id !== modeloFiltro) return false
      if (!q) return true
      return (
        p.nome.toLowerCase().includes(q) ||
        (p.codigo ?? '').toLowerCase().includes(q) ||
        (p.especificacao ?? '').toLowerCase().includes(q)
      )
    })
  }, [pecas, busca, categoria, modeloFiltro])

  const fornecedoresDaPeca = (pecaId: string) => vinculos.filter((v) => v.peca_id === pecaId)

  const vencidas = useMemo(() => cruzarVencimento(pecas, trocas), [pecas, trocas])
  const vencidasDeVerdade = vencidas.filter((v) => v.vencida)
  const pertoDeVencer = vencidas.filter((v) => !v.vencida && v.mesesRestantes <= 3)

  async function salvarTroca() {
    if (!trocaPeca) {
      toast.error('Escolha a peça trocada.')
      return
    }
    const peca = pecas.find((p) => p.id === trocaPeca)
    setSalvando(true)
    const r = await registrarTroca({
      equipamento_id: trocaEquip || null,
      peca_id: trocaPeca || null,
      nome_peca: peca?.nome || 'Peça',
      quantidade: Math.max(1, Number(trocaQtd) || 1),
      data_troca: trocaData,
      preco_pago: trocaPreco ? Number(trocaPreco.replace(',', '.')) : null,
      motivo: trocaMotivo,
    })
    setSalvando(false)
    if (!r.ok) {
      toast.error(r.erro || 'Não foi possível registrar.')
      return
    }
    toast.success('Troca registrada.')
    setModalTroca(false)
    setTrocaPeca('')
    setTrocaPreco('')
    setTrocaQtd('1')
    setTrocas(await getTrocas())
  }

  const stats = [
    { rotulo: 'Peças no catálogo', valor: pecas.length, icone: Package, cor: 'text-[#004A99]' },
    { rotulo: 'Fornecedores', valor: fornecedores.length, icone: Truck, cor: 'text-[#004A99]' },
    { rotulo: 'Trocas registradas', valor: trocas.length, icone: Wrench, cor: 'text-[#004A99]' },
    {
      rotulo: 'Peças vencidas',
      valor: vencidasDeVerdade.length,
      icone: ShieldAlert,
      cor: vencidasDeVerdade.length > 0 ? 'text-rose-600' : 'text-emerald-600',
    },
  ]

  return (
    <div className="space-y-4 max-w-6xl mx-auto pb-16">
      {/* cabeçalho */}
      <div className="bg-[#002B49] text-white p-5 sm:p-6 rounded-2xl shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-[#EA6A1E] text-white text-[10px] font-bold px-2 py-0.5 rounded tracking-wide uppercase">
                Peças e reposição
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black mt-1.5">Peças, fornecedores e trocas</h1>
            <p className="text-white/85 text-xs sm:text-sm max-w-2xl mt-1 leading-relaxed">
              Saiba qual peça serve no seu equipamento, quem fornece e quando foi a última troca.
              Cada troca registrada alimenta o histórico da máquina.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {podeEditar && (
              <>
                <Button
                  onClick={() => abrirFornecedor()}
                  variant="outline"
                  className="bg-white/15 hover:bg-white/25 text-white border-white/30 font-bold text-xs"
                >
                  <Building2 className="w-4 h-4 mr-1.5" />
                  Novo fornecedor
                </Button>
                <Button
                  onClick={() => abrirPeca()}
                  variant="outline"
                  className="bg-white/15 hover:bg-white/25 text-white border-white/30 font-bold text-xs"
                >
                  <Package className="w-4 h-4 mr-1.5" />
                  Nova peça
                </Button>
              </>
            )}
            <Button
              onClick={() => setModalTroca(true)}
              className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Registrar troca
            </Button>
          </div>
        </div>
      </div>

      {/* números */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {stats.map((s) => {
          const Icone = s.icone
          return (
            <Card key={s.rotulo} className="border-slate-200">
              <CardContent className="p-3 flex items-center gap-2.5">
                <Icone className={`w-5 h-5 ${s.cor} shrink-0`} />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-wider font-bold text-slate-500 truncate">
                    {s.rotulo}
                  </p>
                  <p className="text-lg font-black text-slate-900 leading-none mt-0.5">{s.valor}</p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* abas */}
      <div className="flex gap-1.5 flex-wrap">
        {(
          [
            ['catalogo', 'Catálogo'],
            [
              'vencidas',
              `Troca vencida${vencidasDeVerdade.length ? ` (${vencidasDeVerdade.length})` : ''}`,
            ],
            ['fornecedores', 'Fornecedores'],
          ] as const
        ).map(([id, rotulo]) => (
          <button
            key={id}
            onClick={() => setAba(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
              aba === id
                ? 'border-[#004A99] bg-[#004A99] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {aba === 'catalogo' && (
        <>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Buscar por nome, código ou especificação…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-9 text-sm"
              />
            </div>
            <Select value={modeloFiltro} onValueChange={setModeloFiltro}>
              <SelectTrigger className="w-full sm:w-64 text-xs">
                <SelectValue placeholder="Modelo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os modelos</SelectItem>
                {modelos.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.fabricante} {m.modelo_comercial}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setCategoria('todas')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                categoria === 'todas'
                  ? 'border-[#004A99] bg-[#004A99]/10 text-[#004A99]'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              Todas
            </button>
            {ORDEM_CATEGORIA.map((c) => {
              const n = pecas.filter((p) => p.categoria === c).length
              if (n === 0) return null
              return (
                <button
                  key={c}
                  onClick={() => setCategoria(c)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                    categoria === c
                      ? 'border-[#004A99] bg-[#004A99]/10 text-[#004A99]'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {ROTULO_CATEGORIA[c]} {n}
                </button>
              )
            })}
          </div>

          {carregando ? (
            <Card className="border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">Carregando o catálogo…</p>
            </Card>
          ) : filtradas.length === 0 ? (
            <Card className="border-dashed p-8 text-center">
              <p className="text-sm text-muted-foreground">Nenhuma peça encontrada.</p>
            </Card>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {filtradas.map((p) => {
                const forns = fornecedoresDaPeca(p.id)
                return (
                  <Card key={p.id} className="border-slate-200">
                    <CardContent className="p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 leading-tight">{p.nome}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {nomeModelo(p.modelo_id)}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {p.critica && (
                            <Badge className="bg-rose-100 text-rose-800 border-0 text-[9px] font-bold">
                              Para a obra
                            </Badge>
                          )}
                          <div className="flex items-center gap-1">
                            <Badge variant="outline" className="text-[9px] font-bold">
                              {ROTULO_CATEGORIA[p.categoria] || p.categoria}
                            </Badge>
                            {podeEditar && (
                              <button
                                type="button"
                                onClick={() => abrirPeca(p)}
                                className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-[#004A99]"
                                title="Editar peça"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-600">
                        {p.codigo && (
                          <span>
                            <strong className="text-slate-800">Código:</strong> {p.codigo}
                          </span>
                        )}
                        {p.periodicidade_meses && (
                          <span>
                            <strong className="text-slate-800">Troca a cada:</strong>{' '}
                            {p.periodicidade_meses} meses
                          </span>
                        )}
                      </div>

                      {p.especificacao && (
                        <p className="text-[11px] text-slate-600 leading-snug">{p.especificacao}</p>
                      )}

                      <div className="pt-1.5 border-t border-slate-100">
                        {forns.length === 0 ? (
                          <p className="text-[10px] text-slate-400 italic">
                            Nenhum fornecedor vinculado ainda.
                          </p>
                        ) : (
                          <div className="space-y-1">
                            {forns.map((v) => (
                              <div
                                key={v.id}
                                className="flex items-center justify-between gap-2 text-[11px]"
                              >
                                <span className="text-slate-700 font-semibold truncate">
                                  {v.fornecedor?.nome || 'Fornecedor'}
                                  {v.fornecedor?.uf ? ` · ${v.fornecedor.uf}` : ''}
                                </span>
                                <span className="flex items-center gap-2 shrink-0">
                                  <span className="text-slate-600 font-bold">
                                    {formatarPreco(v.preco_referencia)}
                                  </span>
                                  {v.link_produto && (
                                    <a
                                      href={v.link_produto}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[#004A99] hover:underline"
                                      title="Abrir página do fornecedor"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </>
      )}

      {aba === 'vencidas' && (
        <div className="space-y-2">
          {vencidasDeVerdade.length === 0 && pertoDeVencer.length === 0 ? (
            <Card className="border-dashed p-8 text-center space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-slate-800">Nada vencido</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Isso vale para as peças que já têm troca registrada. Peça sem nenhum registro
                aparece aqui só depois da primeira troca — o app não supõe que está em dia.
              </p>
            </Card>
          ) : (
            <>
              {vencidasDeVerdade.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider font-extrabold text-rose-700">
                    Vencidas
                  </p>
                  {vencidasDeVerdade.map((v) => (
                    <Card key={v.peca.id} className="border-rose-200 bg-rose-50/40">
                      <CardContent className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900">{v.peca.nome}</p>
                          <p className="text-[11px] text-slate-600">
                            Última troca em {formatarData(v.ultimaTroca)} · {v.mesesDesde} meses
                            atrás (previsto {v.peca.periodicidade_meses})
                          </p>
                        </div>
                        <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {pertoDeVencer.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <p className="text-[11px] uppercase tracking-wider font-extrabold text-amber-700">
                    Vence em até 3 meses
                  </p>
                  {pertoDeVencer.map((v) => (
                    <Card key={v.peca.id} className="border-amber-200 bg-amber-50/40">
                      <CardContent className="p-3">
                        <p className="text-sm font-bold text-slate-900">{v.peca.nome}</p>
                        <p className="text-[11px] text-slate-600">
                          Última troca em {formatarData(v.ultimaTroca)} · faltam {v.mesesRestantes}{' '}
                          meses
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {aba === 'fornecedores' && (
        <div className="grid gap-2 sm:grid-cols-2">
          {fornecedores.map((f) => (
            <Card key={f.id} className="border-slate-200">
              <CardContent className="p-3 space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{f.nome}</p>
                  <div className="flex items-center gap-1 shrink-0">
                    <Badge variant="outline" className="text-[9px] font-bold capitalize">
                      {f.tipo}
                    </Badge>
                    {podeEditar && (
                      <button
                        type="button"
                        onClick={() => abrirFornecedor(f)}
                        className="p-1 rounded hover:bg-slate-100 text-slate-500 hover:text-[#004A99]"
                        title="Editar fornecedor"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                {(f.cidade || f.uf) && (
                  <p className="text-[11px] text-slate-500">
                    {[f.cidade, f.uf].filter(Boolean).join(' · ')}
                  </p>
                )}
                {f.telefone && (
                  <p className="text-[11px] text-slate-600">
                    <strong>Tel:</strong> {f.telefone}
                  </p>
                )}
                {f.observacoes && (
                  <p className="text-[11px] text-slate-600 leading-snug">{f.observacoes}</p>
                )}
                {f.site && (
                  <a
                    href={f.site}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-[#004A99] font-bold hover:underline inline-flex items-center gap-1"
                  >
                    Abrir site <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* modal: registrar troca */}
      <Dialog open={modalTroca} onOpenChange={setModalTroca}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">Registrar troca de peça</DialogTitle>
            <DialogDescription className="text-xs">
              Cada registro alimenta o histórico do equipamento e passa a valer no alerta de
              vencimento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700">Equipamento</label>
              <Select value={trocaEquip} onValueChange={setTrocaEquip}>
                <SelectTrigger className="text-xs mt-1">
                  <SelectValue placeholder="Escolha o equipamento" />
                </SelectTrigger>
                <SelectContent>
                  {equipamentos.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.numero_serie || e.id.slice(0, 8)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700">Peça</label>
              <Select value={trocaPeca} onValueChange={setTrocaPeca}>
                <SelectTrigger className="text-xs mt-1">
                  <SelectValue placeholder="Escolha a peça" />
                </SelectTrigger>
                <SelectContent>
                  {pecas.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Data</label>
                <Input
                  type="date"
                  value={trocaData}
                  onChange={(e) => setTrocaData(e.target.value)}
                  className="text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700">Quantidade</label>
                <Input
                  type="number"
                  min="1"
                  value={trocaQtd}
                  onChange={(e) => setTrocaQtd(e.target.value)}
                  className="text-xs mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-700">
                  Preço pago <span className="text-slate-400 font-normal">(opcional)</span>
                </label>
                <Input
                  inputMode="decimal"
                  placeholder="0,00"
                  value={trocaPreco}
                  onChange={(e) => setTrocaPreco(e.target.value)}
                  className="text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700">Motivo</label>
                <Select value={trocaMotivo} onValueChange={setTrocaMotivo}>
                  <SelectTrigger className="text-xs mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="desgaste">Desgaste</SelectItem>
                    <SelectItem value="quebra">Quebra</SelectItem>
                    <SelectItem value="preventiva">Preventiva</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setModalTroca(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={salvarTroca} disabled={salvando}>
              {salvando ? 'Salvando…' : 'Registrar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* modal: cadastrar/editar fornecedor */}
      <Dialog open={modalFornecedor} onOpenChange={setModalFornecedor}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">
              {editandoForn ? 'Editar fornecedor' : 'Novo fornecedor'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Fabricante, distribuidor ou revenda de peças. Depois de cadastrar, vincule as peças
              que ele fornece no catálogo.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700">Nome *</label>
              <Input
                value={fNome}
                onChange={(e) => setFNome(e.target.value)}
                placeholder="Ex.: Falmag Engenharia"
                className="text-xs mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Tipo</label>
                <Select value={fTipo} onValueChange={setFTipo}>
                  <SelectTrigger className="text-xs mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fabricante">Fabricante</SelectItem>
                    <SelectItem value="distribuidor">Distribuidor</SelectItem>
                    <SelectItem value="revenda">Revenda</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700">UF</label>
                <Input
                  value={fUf}
                  onChange={(e) => setFUf(e.target.value.toUpperCase().slice(0, 2))}
                  placeholder="SC"
                  maxLength={2}
                  className="text-xs mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Cidade</label>
                <Input
                  value={fCidade}
                  onChange={(e) => setFCidade(e.target.value)}
                  className="text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700">Telefone</label>
                <Input
                  value={fTelefone}
                  onChange={(e) => setFTelefone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="text-xs mt-1"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700">E-mail</label>
              <Input
                type="email"
                value={fEmail}
                onChange={(e) => setFEmail(e.target.value)}
                className="text-xs mt-1"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700">Site</label>
              <Input
                value={fSite}
                onChange={(e) => setFSite(e.target.value)}
                placeholder="https://"
                className="text-xs mt-1"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700">Observações</label>
              <Input
                value={fObs}
                onChange={(e) => setFObs(e.target.value)}
                placeholder="Ex.: autorizado para manutenção Soima"
                className="text-xs mt-1"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setModalFornecedor(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={salvarFornecedor} disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* modal: cadastrar/editar peça */}
      <Dialog open={modalPeca} onOpenChange={setModalPeca}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">
              {editandoPeca ? 'Editar peça' : 'Nova peça'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              A periodicidade, quando preenchida, alimenta o alerta de troca vencida assim que
              houver a primeira troca registrada.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold text-slate-700">Nome da peça *</label>
              <Input
                value={pNome}
                onChange={(e) => setPNome(e.target.value)}
                placeholder="Ex.: Pinhão de acionamento"
                className="text-xs mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Modelo</label>
                <Select value={pModelo} onValueChange={setPModelo}>
                  <SelectTrigger className="text-xs mt-1">
                    <SelectValue placeholder="Serve em qual" />
                  </SelectTrigger>
                  <SelectContent>
                    {modelos.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.fabricante} {m.modelo_comercial}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700">Categoria</label>
                <Select value={pCategoria} onValueChange={(v) => setPCategoria(v as CategoriaPeca)}>
                  <SelectTrigger className="text-xs mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ORDEM_CATEGORIA.map((c) => (
                      <SelectItem key={c} value={c}>
                        {ROTULO_CATEGORIA[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-700">Código</label>
                <Input
                  value={pCodigo}
                  onChange={(e) => setPCodigo(e.target.value)}
                  className="text-xs mt-1"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-700">Troca a cada (meses)</label>
                <Input
                  type="number"
                  min="1"
                  value={pPeriodo}
                  onChange={(e) => setPPeriodo(e.target.value)}
                  placeholder="Ex.: 24"
                  className="text-xs mt-1"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-700">Especificação</label>
              <Input
                value={pEspec}
                onChange={(e) => setPEspec(e.target.value)}
                placeholder="Material, medida, observação técnica"
                className="text-xs mt-1"
              />
            </div>

            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={pCritica}
                onChange={(e) => setPCritica(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-[11px] text-slate-700 leading-snug">
                <strong>Peça que para a obra</strong> — se faltar, o equipamento não opera.
              </span>
            </label>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setModalPeca(false)}>
              Cancelar
            </Button>
            <Button size="sm" onClick={salvarPeca} disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
