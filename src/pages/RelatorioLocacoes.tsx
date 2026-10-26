import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  carregarLocacoes,
  carregarEquipamentosSimples,
  carregarClientesSimples,
  carregarObrasSimples,
  type EquipamentoSimples,
  type ClienteSimples,
  type ObraSimples,
} from '@/services/locacoesService'
import { carregarBrandPorCliente, type BrandPortal } from '@/services/whitelabelService'
import type { Locacao } from '@/types/locacoes'
import { STATUS_LOCACAO_LABEL } from '@/types/locacoes'
import { Printer, FileText } from 'lucide-react'

const corStatus = (s: string) =>
  s === 'ativa'
    ? 'bg-green-100 text-green-800'
    : s === 'encerrada'
      ? 'bg-slate-100 text-slate-700'
      : 'bg-red-100 text-red-700'

export default function RelatorioLocacoes() {
  const [locacoes, setLocacoes] = useState<Locacao[]>([])
  const [equipamentos, setEquipamentos] = useState<EquipamentoSimples[]>([])
  const [clientes, setClientes] = useState<ClienteSimples[]>([])
  const [obras, setObras] = useState<ObraSimples[]>([])
  const [carregando, setCarregando] = useState(true)

  // Filtros
  const [clienteId, setClienteId] = useState('todas')
  const [statusF, setStatusF] = useState('todas')
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')

  const [brand, setBrand] = useState<BrandPortal | null>(null)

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

  // Carrega marca do cliente selecionado (white-label no relatório)
  useEffect(() => {
    ;(async () => {
      if (clienteId && clienteId !== 'todas') {
        setBrand(await carregarBrandPorCliente(clienteId))
      } else {
        setBrand(null)
      }
    })()
  }, [clienteId])

  const nomeEquipamento = (id: string) => {
    const eq = equipamentos.find((e) => e.id === id)
    return eq ? `${eq.fabricante} ${eq.modelo} · ${eq.numeroSerie}` : 'Equipamento'
  }
  const nomeLocatario = (id: string) => {
    const c = clientes.find((x) => x.id === id)
    return c?.nomeFantasia || c?.razaoSocial || 'Locatária'
  }
  const nomeObra = (id?: string | null) => {
    if (!id) return '—'
    const o = obras.find((x) => x.id === id)
    return o?.nome || '—'
  }

  const lista = locacoes.filter((l) => {
    if (clienteId !== 'todas' && l.clienteLocatarioId !== clienteId) return false
    if (statusF !== 'todas' && l.status !== statusF) return false
    if (de && l.dataInicio < de) return false
    if (ate && l.dataInicio > ate) return false
    return true
  })

  const ativas = lista.filter((l) => l.status === 'ativa').length

  const corPrimaria = brand?.cor || '#0F4C5C'
  const tituloMarca = brand?.nome || 'Relatório de Locações'

  const imprimir = () => window.print()

  const hoje = new Date().toLocaleDateString('pt-BR')

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4 md:p-6 print:bg-white">
      <div className="mx-auto max-w-5xl space-y-4">
        {/* Barra de filtros (não imprime) */}
        <Card className="print:hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-[#0F4C5C] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#FF8C42]" /> Relatório de Locações
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label>Locatária</Label>
                <Select value={clienteId} onValueChange={setClienteId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas</SelectItem>
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nomeFantasia || c.razaoSocial}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={statusF} onValueChange={setStatusF}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todos</SelectItem>
                    <SelectItem value="ativa">Ativas</SelectItem>
                    <SelectItem value="encerrada">Encerradas</SelectItem>
                    <SelectItem value="cancelada">Canceladas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>De (início)</Label>
                <Input type="date" value={de} onChange={(e) => setDe(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Até (início)</Label>
                <Input type="date" value={ate} onChange={(e) => setAte(e.target.value)} />
              </div>
            </div>
            <Button className="bg-[#FF8C42] hover:bg-[#e67d36] text-white" onClick={imprimir}>
              <Printer className="w-4 h-4 mr-2" /> Gerar PDF (imprimir)
            </Button>
            <p className="text-xs text-slate-400">
              Selecione uma locatária com marca configurada para gerar o relatório com a marca dela.
            </p>
          </CardContent>
        </Card>

        {/* Documento imprimível */}
        <Card className="print:shadow-none print:border-0">
          <CardContent className="py-6">
            <div
              className="rounded-xl p-4 mb-4 flex items-center justify-between gap-3"
              style={{ background: corPrimaria }}
            >
              <div className="flex items-center gap-3">
                {brand?.logoUrl ? (
                  <img
                    src={brand.logoUrl}
                    alt={tituloMarca}
                    className="h-10 w-auto max-w-[180px] object-contain rounded bg-white/90 p-1"
                    onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                  />
                ) : null}
                <div>
                  <div className="text-white font-bold text-lg">{tituloMarca}</div>
                  <div className="text-white/80 text-xs">
                    Relatório de locações · emitido em {hoje}
                  </div>
                </div>
              </div>
              <div className="text-white text-sm text-right">
                <div>{lista.length} locação(ões)</div>
                <div className="text-white/80">{ativas} ativa(s)</div>
              </div>
            </div>

            {carregando ? (
              <p className="text-center text-slate-500 py-8">Carregando...</p>
            ) : lista.length === 0 ? (
              <p className="text-center text-slate-500 py-8">
                Nenhuma locação para os filtros escolhidos.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 border-b">
                      <th className="py-2 pr-3">Equipamento</th>
                      <th className="py-2 pr-3">Locatária</th>
                      <th className="py-2 pr-3">Obra</th>
                      <th className="py-2 pr-3">Período</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lista.map((l) => (
                      <tr key={l.id} className="border-b last:border-0 align-top">
                        <td className="py-2 pr-3 font-medium text-[#0F4C5C]">
                          {nomeEquipamento(l.equipamentoId)}
                        </td>
                        <td className="py-2 pr-3">{nomeLocatario(l.clienteLocatarioId)}</td>
                        <td className="py-2 pr-3">{nomeObra(l.obraId)}</td>
                        <td className="py-2 pr-3 whitespace-nowrap">
                          {l.dataInicio}
                          {l.dataFimPrevista ? ` → ${l.dataFimPrevista}` : ''}
                          {l.dataFimReal ? ` (enc. ${l.dataFimReal})` : ''}
                        </td>
                        <td className="py-2">
                          <Badge className={corStatus(l.status)}>
                            {STATUS_LOCACAO_LABEL[l.status]}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="text-[10px] text-slate-400 mt-6 leading-relaxed">
              O Control Frota oferece apoio à rastreabilidade e à organização de controles conforme
              as diretrizes NR-18 e NR-35. Não emite conformidade nem aprova operações: a liberação
              do equipamento depende de avaliação e responsabilidade de profissional legalmente
              habilitado.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
