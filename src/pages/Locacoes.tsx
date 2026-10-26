import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  carregarLocacoes,
  criarLocacao,
  encerrarLocacao,
  cancelarLocacao,
  carregarEquipamentosSimples,
  carregarClientesSimples,
  carregarObrasSimples,
  type EquipamentoSimples,
  type ClienteSimples,
  type ObraSimples,
} from '@/services/locacoesService'
import type { Locacao } from '@/types/locacoes'
import { STATUS_LOCACAO_LABEL } from '@/types/locacoes'
import { KeyRound, Plus, Search, XCircle } from 'lucide-react'

const corStatus = (s: string) =>
  s === 'ativa'
    ? 'bg-green-100 text-green-800'
    : s === 'encerrada'
      ? 'bg-slate-100 text-slate-700'
      : 'bg-red-100 text-red-700'

export default function Locacoes() {
  const [locacoes, setLocacoes] = useState<Locacao[]>([])
  const [equipamentos, setEquipamentos] = useState<EquipamentoSimples[]>([])
  const [clientes, setClientes] = useState<ClienteSimples[]>([])
  const [obras, setObras] = useState<ObraSimples[]>([])
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<string>('todas')
  const [carregando, setCarregando] = useState(true)

  // Formulário
  const [aberto, setAberto] = useState(false)
  const [equipamentoId, setEquipamentoId] = useState('')
  const [clienteId, setClienteId] = useState('')
  const [obraId, setObraId] = useState('nenhuma')
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().slice(0, 10))
  const [dataFimPrevista, setDataFimPrevista] = useState('')
  const [responsavel, setResponsavel] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = async () => {
    setCarregando(true)
    const [locs, eqs, cls, obs] = await Promise.all([
      carregarLocacoes(),
      carregarEquipamentosSimples(),
      carregarClientesSimples(),
      carregarObrasSimples(),
    ])
    setLocacoes(locs)
    setEquipamentos(eqs)
    setClientes(cls)
    setObras(obs)
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  const getEquipamento = (id: string) => {
    return equipamentos.find((e) => e.id === id)
  }
  const nomeEquipamento = (id: string) => {
    const eq = getEquipamento(id)
    return eq ? `${eq.fabricante} ${eq.modelo} · ${eq.numeroSerie}` : 'Equipamento'
  }
  const nomeLocatario = (id: string) => {
    const c = clientes.find((x) => x.id === id)
    return c?.nomeFantasia || c?.razaoSocial || 'Locatária'
  }
  const nomeObra = (id?: string | null) => {
    if (!id) return null
    const o = obras.find((x) => x.id === id)
    return o?.nome || null
  }

  const listaFiltrada = locacoes.filter((l) => {
    if (filtroStatus !== 'todas' && l.status !== filtroStatus) return false
    const q = busca.trim().toLowerCase()
    if (!q) return true
    return (
      nomeEquipamento(l.equipamentoId).toLowerCase().includes(q) ||
      nomeLocatario(l.clienteLocatarioId).toLowerCase().includes(q) ||
      (nomeObra(l.obraId) || '').toLowerCase().includes(q)
    )
  })

  const ativas = locacoes.filter((l) => l.status === 'ativa').length
  const equipamentosLivres =
    equipamentos.length - locacoes.filter((l) => l.status === 'ativa').length

  const handleCriar = async () => {
    if (!equipamentoId || !clienteId || !dataInicio) {
      toast.error('Informe equipamento, locatária e data de início.')
      return
    }
    setSalvando(true)
    try {
      await criarLocacao({
        equipamentoId,
        clienteLocatarioId: clienteId,
        obraId: obraId === 'nenhuma' ? null : obraId,
        dataInicio,
        dataFimPrevista: dataFimPrevista || null,
        responsavelTecnico: responsavel,
        observacoes,
      })
      toast.success('Locação criada — registros de campo passam a vincular a esta locação.')
      setAberto(false)
      setEquipamentoId('')
      setClienteId('')
      setObraId('nenhuma')
      setDataFimPrevista('')
      setResponsavel('')
      setObservacoes('')
      await carregar()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao criar locação.')
    } finally {
      setSalvando(false)
    }
  }

  const handleEncerrar = async (id: string) => {
    if (
      !confirm(
        'Encerrar esta locação? O histórico permanece vinculado e o equipamento fica livre para nova locação.',
      )
    )
      return
    try {
      await encerrarLocacao(id)
      toast.success('Locação encerrada — histórico preservado.')
      await carregar()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao encerrar locação.')
    }
  }

  const handleCancelar = async (id: string) => {
    if (!confirm('Cancelar esta locação? Use apenas se ela não aconteceu.')) return
    try {
      await cancelarLocacao(id)
      toast.success('Locação cancelada.')
      await carregar()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao cancelar locação.')
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#0F4C5C]">Locações</h1>
            <p className="text-sm text-slate-500">
              Equipamento × locatária × obra × período — o vínculo que conecta a frota às obras.
            </p>
          </div>
          <Dialog open={aberto} onOpenChange={setAberto}>
            <DialogTrigger asChild>
              <Button className="bg-[#FF8C42] hover:bg-[#e67d36] text-white">
                <Plus className="w-4 h-4 mr-2" /> Nova locação
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-[#0F4C5C]">Nova locação</DialogTitle>
                <DialogDescription>
                  Um equipamento só pode ter UMA locação ativa por vez.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-2">
                <div className="space-y-1">
                  <Label>Equipamento *</Label>
                  <Select value={equipamentoId} onValueChange={setEquipamentoId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o equipamento" />
                    </SelectTrigger>
                    <SelectContent>
                      {equipamentos.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.fabricante} {e.modelo} · {e.numeroSerie}
                          {e.proprietarioTipo && e.proprietarioTipo !== 'altgruas'
                            ? ` (${e.proprietarioNome || e.proprietarioTipo})`
                            : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Locatária (construtora) *</Label>
                  <Select value={clienteId} onValueChange={setClienteId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a construtora" />
                    </SelectTrigger>
                    <SelectContent>
                      {clientes
                        .filter((c) => c.tipo === 'construtora')
                        .map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.nomeFantasia || c.razaoSocial}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Obra</Label>
                  <Select value={obraId} onValueChange={setObraId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Opcional" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nenhuma">Sem obra vinculada</SelectItem>
                      {obras.map((o) => (
                        <SelectItem key={o.id} value={o.id}>
                          {o.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Início *</Label>
                    <Input
                      type="date"
                      value={dataInicio}
                      onChange={(e) => setDataInicio(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Fim previsto</Label>
                    <Input
                      type="date"
                      value={dataFimPrevista}
                      onChange={(e) => setDataFimPrevista(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Responsável técnico</Label>
                  <Input
                    value={responsavel}
                    onChange={(e) => setResponsavel(e.target.value)}
                    placeholder="Ex.: Eng. Luciano Sampaio (CREA-SC)"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Observações</Label>
                  <Textarea
                    rows={2}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAberto(false)}>
                  Cancelar
                </Button>
                <Button
                  className="bg-[#FF8C42] hover:bg-[#e67d36] text-white"
                  onClick={handleCriar}
                  disabled={salvando}
                >
                  {salvando ? 'Salvando...' : 'Criar locação'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Resumo */}
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-medium text-slate-500">Locações ativas</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-700">{ativas}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-medium text-slate-500">
                Equipamentos livres
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#0F4C5C]">
                {equipamentosLivres < 0 ? 0 : equipamentosLivres}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-medium text-slate-500">
                Total no histórico
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-700">{locacoes.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filtros */}
        <div className="flex flex-col gap-2 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Buscar por equipamento, locatária ou obra..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <Select value={filtroStatus} onValueChange={setFiltroStatus}>
            <SelectTrigger className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todos os status</SelectItem>
              <SelectItem value="ativa">Ativas</SelectItem>
              <SelectItem value="encerrada">Encerradas</SelectItem>
              <SelectItem value="cancelada">Canceladas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Lista */}
        {carregando ? (
          <Card>
            <CardContent className="py-10 text-center text-slate-500">
              Carregando locações...
            </CardContent>
          </Card>
        ) : listaFiltrada.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-slate-500">
              <KeyRound className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              Nenhuma locação encontrada. Crie a primeira para vincular equipamentos às obras.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {listaFiltrada.map((l) => (
              <Card key={l.id}>
                <CardContent className="py-3">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[#0F4C5C]">
                          {nomeEquipamento(l.equipamentoId)}
                        </span>
                        {(() => {
                          const eq = getEquipamento(l.equipamentoId)
                          if (!eq) return null
                          if (eq.proprietarioTipo === 'locadora') {
                            return (
                              <Badge
                                variant="outline"
                                className="text-purple-700 border-purple-200 bg-purple-50 text-[11px]"
                              >
                                Locadora: {eq.proprietarioNome || 'Parceira'}
                              </Badge>
                            )
                          }
                          if (eq.proprietarioTipo === 'construtora') {
                            return (
                              <Badge
                                variant="outline"
                                className="text-blue-700 border-blue-200 bg-blue-50 text-[11px]"
                              >
                                Construtora: {eq.proprietarioNome}
                              </Badge>
                            )
                          }
                          return (
                            <Badge
                              variant="outline"
                              className="text-slate-600 border-slate-200 bg-slate-50 text-[11px]"
                            >
                              AltGruas Frota
                            </Badge>
                          )
                        })()}
                        <Badge className={corStatus(l.status)}>
                          {STATUS_LOCACAO_LABEL[l.status]}
                        </Badge>
                      </div>
                      <div className="text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Locatária:</span>{' '}
                        {nomeLocatario(l.clienteLocatarioId)}
                        {nomeObra(l.obraId) ? ` · Obra: ${nomeObra(l.obraId)}` : ''}
                      </div>
                      <div className="text-xs text-slate-400">
                        {l.dataInicio}
                        {l.dataFimPrevista ? ` → ${l.dataFimPrevista} (previsto)` : ''}
                        {l.dataFimReal ? ` → encerrada em ${l.dataFimReal}` : ''}
                        {l.responsavelTecnico ? ` · Resp.: ${l.responsavelTecnico}` : ''}
                      </div>
                    </div>
                    {l.status === 'ativa' && (
                      <div className="flex gap-2 md:shrink-0">
                        <Button size="sm" variant="outline" onClick={() => handleEncerrar(l.id)}>
                          <XCircle className="w-4 h-4 mr-1" /> Encerrar
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <p className="text-xs text-slate-400 pb-4">
          O Control Frota oferece apoio à rastreabilidade e à organização de controles conforme as
          diretrizes NR-18 e NR-35. Não emite conformidade nem aprova operações: a liberação do
          equipamento depende de avaliação e responsabilidade de profissional legalmente habilitado.
        </p>
      </div>
    </div>
  )
}
