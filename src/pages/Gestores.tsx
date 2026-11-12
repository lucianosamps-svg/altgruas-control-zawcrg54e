import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { BadgeTerritorio } from '@/components/BadgeTerritorio'
import {
  carregarCanais,
  carregarCarteira,
  salvarCanalDoGestor,
  vincularClienteAoGestor,
} from '@/services/canaisService'
import {
  CANAL_DESCRICAO,
  CANAL_LABEL,
  formatarMoeda,
  type CanalResumo,
  type CanalTipo,
  type ClienteCarteira,
} from '@/types/canais'
import { Building2, Loader2, MapPin, Percent, TrendingUp, Users } from 'lucide-react'

const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
]

/**
 * Tela do administrador: todos os canais comerciais e suas carteiras.
 *
 * A lista é de CANAIS, não de gestores, porque a regra de dinheiro muda por
 * tipo: operação própria (SC) não tem repasse, o white label (Tec-Grua) recebe
 * mensalidade fixa e a construtora é 100% dele, e só o gestor comissionado tem
 * percentual sobre a recorrente.
 */
export default function Gestores() {
  const { toast } = useToast()
  const [canais, setCanais] = useState<CanalResumo[]>([])
  const [carteira, setCarteira] = useState<ClienteCarteira[]>([])
  const [carregando, setCarregando] = useState(true)
  const [salvandoId, setSalvandoId] = useState<string | null>(null)

  // edição de um canal
  const [editando, setEditando] = useState<CanalResumo | null>(null)
  const [regiao, setRegiao] = useState('')
  const [ufs, setUfs] = useState<string[]>([])
  const [tipo, setTipo] = useState<CanalTipo>('gestor')
  const [percentual, setPercentual] = useState('40')

  // vínculo de construtora
  const [clienteSel, setClienteSel] = useState('')

  const carregar = async () => {
    setCarregando(true)
    const [cs, ct] = await Promise.all([carregarCanais(), carregarCarteira()])
    setCanais(cs)
    setCarteira(ct)
    setCarregando(false)
  }

  useEffect(() => {
    carregar()
  }, [])

  const naoVinculadas = useMemo(() => carteira.filter((c) => !c.gestorParceiroId), [carteira])

  const totalMrr = canais.reduce((s, c) => s + c.mrrTerritorio, 0)
  const totalRepasse = canais.reduce((s, c) => s + c.repasseMensal, 0)

  const abrirEdicao = (canal: CanalResumo) => {
    setEditando(canal)
    setRegiao(canal.regiaoAtuacao)
    setUfs(canal.ufsAtuacao || [])
    setTipo(canal.canalTipo)
    setPercentual(String(canal.percentualComissao ?? 0))
  }

  const salvar = async () => {
    if (!editando) return
    setSalvandoId(editando.profileId)
    try {
      await salvarCanalDoGestor(editando.profileId, {
        regiaoAtuacao: regiao.trim().toUpperCase(),
        ufs,
        canalTipo: tipo,
        percentual: tipo === 'gestor' ? Number(percentual.replace(',', '.')) || 0 : 0,
      })
      toast({
        title: 'Canal atualizado',
        description: `${editando.nome} — ${regiao || 'sem território'}`,
      })
      setEditando(null)
      await carregar()
    } catch (e: any) {
      toast({
        title: 'Não foi possível salvar',
        description: e?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSalvandoId(null)
    }
  }

  const vincular = async (clienteId: string, gestorId: string) => {
    const canal = canais.find((c) => c.profileId === gestorId)
    if (!canal) return
    const atual = carteira.find((c) => c.clienteId === clienteId)
    try {
      await vincularClienteAoGestor(clienteId, gestorId, atual?.valorMensalServico || 0)
      toast({
        title: 'Construtora vinculada',
        description: `${atual?.razaoSocial} → ${canal.regiaoAtuacao}`,
      })
      await carregar()
    } catch (e: any) {
      toast({ title: 'Erro ao vincular', description: e?.message, variant: 'destructive' })
    }
  }

  const atualizarValorMensal = async (clienteId: string, valor: string) => {
    const cli = carteira.find((c) => c.clienteId === clienteId)
    if (!cli) return
    const n = Number(valor.replace(/\./g, '').replace(',', '.')) || 0
    try {
      await vincularClienteAoGestor(clienteId, cli.gestorParceiroId, n)
      await carregar()
    } catch {
      toast({ title: 'Erro ao salvar valor', variant: 'destructive' })
    }
  }

  if (carregando) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando canais...
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#0F4C5C] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#FF8C42]" /> Canais e territórios
            </h1>
            <p className="text-sm text-slate-500">
              Quem vende o Control em cada UF, quanto cada território gera e quanto é repassado.
            </p>
          </div>
          <div className="flex gap-2">
            <div className="rounded-xl bg-white border px-4 py-2">
              <div className="text-[11px] uppercase tracking-wide text-slate-400 font-bold">
                Recorrente dos territórios
              </div>
              <div className="text-lg font-extrabold text-[#0F4C5C]">{formatarMoeda(totalMrr)}</div>
            </div>
            <div className="rounded-xl bg-white border px-4 py-2">
              <div className="text-[11px] uppercase tracking-wide text-slate-400 font-bold">
                Repasse do mês
              </div>
              <div className="text-lg font-extrabold text-[#FF8C42]">
                {formatarMoeda(totalRepasse)}
              </div>
            </div>
          </div>
        </div>

        {/* Cartões por canal */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {canais.map((c) => (
            <Card
              key={c.profileId}
              className="border-t-4"
              style={{ borderTopColor: c.canalTipo === 'whitelabel' ? '#7C3AED' : '#0F4C5C' }}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-sm font-bold text-[#0F4C5C] truncate">
                      {c.nome}
                    </CardTitle>
                    <p className="text-[11px] text-slate-400 truncate">{c.email}</p>
                  </div>
                  <BadgeTerritorio canal={c} />
                </div>
              </CardHeader>
              <CardContent className="space-y-2 pt-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide">
                  <Badge
                    variant="outline"
                    className={
                      c.canalTipo === 'whitelabel'
                        ? 'bg-violet-50 text-violet-800 border-violet-300'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                    }
                  >
                    {CANAL_LABEL[c.canalTipo]}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">
                  {CANAL_DESCRICAO[c.canalTipo]}
                </p>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <div className="rounded-lg bg-slate-50 p-1.5 text-center">
                    <div className="text-[10px] text-slate-400 font-bold">CONSTR.</div>
                    <div className="text-sm font-extrabold text-slate-700">{c.construtoras}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-1.5 text-center">
                    <div className="text-[10px] text-slate-400 font-bold">MRR</div>
                    <div className="text-sm font-extrabold text-slate-700">
                      {formatarMoeda(c.mrrTerritorio)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-orange-50 p-1.5 text-center">
                    <div className="text-[10px] text-orange-400 font-bold">REPASSE</div>
                    <div className="text-sm font-extrabold text-[#FF8C42]">
                      {c.canalTipo === 'whitelabel' ? '—' : formatarMoeda(c.repasseMensal)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Percent className="w-3 h-3" />
                    {c.canalTipo === 'gestor'
                      ? `${c.percentualComissao}% da recorrente`
                      : c.canalTipo === 'whitelabel'
                        ? 'Mensalidade fixa'
                        : 'Sem repasse'}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px]"
                    onClick={() => abrirEdicao(c)}
                  >
                    Editar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Edição do canal */}
        {editando && (
          <Card className="border-l-4 border-l-[#FF8C42]">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-[#0F4C5C]">
                Editando canal — {editando.nome}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Rótulo do território</Label>
                  <Input
                    value={regiao}
                    onChange={(e) => setRegiao(e.target.value)}
                    placeholder="SP, RJ/MG, GO/DF/TO"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <Label className="text-xs">UFs atendidas</Label>
                  <div className="flex flex-wrap gap-1">
                    {UFS.map((u) => {
                      const on = ufs.includes(u)
                      return (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setUfs(on ? ufs.filter((x) => x !== u) : [...ufs, u])}
                          className={`px-1.5 py-0.5 rounded text-[11px] font-bold border transition-colors ${
                            on
                              ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                              : 'bg-white text-slate-500 border-slate-300'
                          }`}
                        >
                          {u}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Tipo de canal</Label>
                  <Select value={tipo} onValueChange={(v) => setTipo(v as CanalTipo)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gestor">Gestor comissionado</SelectItem>
                      <SelectItem value="whitelabel">White label</SelectItem>
                      <SelectItem value="proprio">Operação própria</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {tipo === 'gestor' && (
                <div className="space-y-1 max-w-[220px]">
                  <Label className="text-xs">Percentual de repasse (%)</Label>
                  <Input
                    value={percentual}
                    onChange={(e) => setPercentual(e.target.value)}
                    inputMode="decimal"
                    placeholder="40"
                  />
                  <p className="text-[10px] text-slate-400">
                    Incide sobre <strong>clientes.valor_mensal_servico</strong> de cada construtora
                    da carteira.
                  </p>
                </div>
              )}

              {tipo === 'whitelabel' && (
                <p className="text-xs text-violet-700 bg-violet-50 border border-violet-200 rounded-lg p-2">
                  White label: a receita das construtoras é 100% do parceiro. Aqui não há comissão —
                  o que a Fator 4 recebe é a mensalidade fixa do contrato (cadastrada em Marca no
                  Portal).
                </p>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={salvar}
                  disabled={salvandoId === editando.profileId}
                  className="bg-[#0F4C5C] hover:bg-[#0b3a47]"
                >
                  {salvandoId === editando.profileId ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : null}
                  Salvar canal
                </Button>
                <Button variant="ghost" onClick={() => setEditando(null)}>
                  Cancelar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Construtoras sem gestor */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#0F4C5C] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#FF8C42]" />
              Construtoras sem gestor vinculado ({naoVinculadas.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {naoVinculadas.length === 0 ? (
              <p className="text-sm text-slate-500">
                Todas as construtoras já têm um gestor vinculado.
              </p>
            ) : (
              naoVinculadas.map((c) => (
                <div
                  key={c.clienteId}
                  className="flex flex-wrap items-center gap-2 border-b last:border-0 pb-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-700 truncate">{c.razaoSocial}</p>
                    <p className="text-[11px] text-slate-400">{c.uf || 'UF não informada'}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Input
                      className="h-8 w-28 text-xs"
                      placeholder="Valor/mês"
                      defaultValue={c.valorMensalServico ? String(c.valorMensalServico) : ''}
                      onBlur={(e) => atualizarValorMensal(c.clienteId, e.target.value)}
                    />
                    <Select
                      value={clienteSel === c.clienteId ? '' : ''}
                      onValueChange={(v) => vincular(c.clienteId, v)}
                    >
                      <SelectTrigger className="h-8 w-[150px] text-xs">
                        <SelectValue placeholder="Vincular a..." />
                      </SelectTrigger>
                      <SelectContent>
                        {canais.map((canal) => (
                          <SelectItem key={canal.profileId} value={canal.profileId}>
                            {canal.regiaoAtuacao} — {canal.nome.split(' ')[0]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Construtoras por gestor */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#0F4C5C] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF8C42]" /> Carteira por construtora
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b">
                    <th className="py-2 pr-3">Construtora</th>
                    <th className="py-2 pr-3">UF</th>
                    <th className="py-2 pr-3">Gestor</th>
                    <th className="py-2 pr-3 text-right">Valor/mês</th>
                    <th className="py-2 text-right">Repasse</th>
                  </tr>
                </thead>
                <tbody>
                  {carteira.map((c) => (
                    <tr key={c.clienteId} className="border-b last:border-0">
                      <td className="py-2 pr-3 font-medium text-[#0F4C5C]">{c.razaoSocial}</td>
                      <td className="py-2 pr-3">{c.uf || '—'}</td>
                      <td className="py-2 pr-3">
                        {c.gestorRegiao ? (
                          <span className="inline-flex items-center gap-1">
                            <Badge variant="outline" className="text-[10px]">
                              {c.gestorRegiao}
                            </Badge>
                            <span className="text-slate-600">{c.gestorNome}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">sem gestor</span>
                        )}
                      </td>
                      <td className="py-2 pr-3 text-right">
                        {formatarMoeda(c.valorMensalServico)}
                      </td>
                      <td className="py-2 text-right font-semibold text-[#FF8C42]">
                        {c.gestorPercentual ? formatarMoeda(c.repasseCliente) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <p className="text-[10px] text-slate-400 leading-relaxed flex items-start gap-1">
          <TrendingUp className="w-3 h-3 mt-0.5 shrink-0" />
          O repasse é calculado sobre o valor mensal do serviço cadastrado por construtora. A
          cobrança é manual no piloto — este painel mostra a conta, não movimenta dinheiro.
        </p>
      </div>
    </div>
  )
}
