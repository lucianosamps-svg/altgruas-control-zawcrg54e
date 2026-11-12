import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { BadgeTerritorio } from '@/components/BadgeTerritorio'
import { useAuth } from '@/hooks/use-auth'
import { carregarCarteira, carregarCanais } from '@/services/canaisService'
import { CANAL_LABEL, formatarMoeda, type CanalResumo, type ClienteCarteira } from '@/types/canais'
import { Building2, Loader2, MapPin, Percent, Wallet } from 'lucide-react'

/**
 * Página do gestor: só o território dele.
 *
 * O recorte é do banco (RLS por carteira), não do filtro da tela: mesmo que
 * alguém force a rota, a consulta não devolve construtora de outro gestor.
 *
 * Para o white label (Tec-Grua) não existe repasse — a receita das construtoras
 * é dele e a Fator 4 vive da mensalidade fixa.
 */
export default function MinhaGestao() {
  const { profile } = useAuth()
  const [canal, setCanal] = useState<CanalResumo | null>(null)
  const [carteira, setCarteira] = useState<ClienteCarteira[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    ;(async () => {
      if (!profile?.id) {
        setCarregando(false)
        return
      }
      const [canais, ct] = await Promise.all([carregarCanais(), carregarCarteira(profile.id)])
      setCanal(canais.find((c) => c.profileId === profile.id) || null)
      setCarteira(ct)
      setCarregando(false)
    })()
  }, [profile?.id])

  if (carregando) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando sua gestão...
      </div>
    )
  }

  const ehWhiteLabel = canal?.canalTipo === 'whitelabel'
  const mrr = carteira.reduce((s, c) => s + c.valorMensalServico, 0)
  const repasse = ehWhiteLabel ? 0 : (mrr * (canal?.percentualComissao || 0)) / 100
  const ativas = carteira.filter((c) => c.statusComercial === 'ativo').length

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        {/* Cabeçalho do território */}
        <Card className="border-l-4 border-l-[#FF8C42]">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg font-extrabold text-[#0F4C5C] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#FF8C42]" />
                  Minha gestão — {canal?.regiaoAtuacao || 'território não definido'}
                </CardTitle>
                <p className="text-sm text-slate-500">
                  {canal ? CANAL_LABEL[canal.canalTipo] : 'Canal não configurado'}{' '}
                  {!ehWhiteLabel && canal?.percentualComissao
                    ? `· ${canal.percentualComissao}% da recorrente do território`
                    : ehWhiteLabel
                      ? '· receita das construtoras é sua; a Fator 4 recebe mensalidade fixa'
                      : ''}
                </p>
              </div>
              <BadgeTerritorio canal={canal} />
            </div>
          </CardHeader>
        </Card>

        {!canal && (
          <Card>
            <CardContent className="py-8 text-center text-sm text-slate-500">
              Seu território ainda não foi configurado. Fale com o administrador da Fator 4.
            </CardContent>
          </Card>
        )}

        {/* Indicadores */}
        {canal && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card>
              <CardContent className="py-4">
                <div className="text-[11px] uppercase tracking-wide text-slate-400 font-bold flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> Construtoras
                </div>
                <div className="text-2xl font-extrabold text-[#0F4C5C]">{carteira.length}</div>
                <div className="text-[11px] text-slate-400">{ativas} ativa(s)</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <div className="text-[11px] uppercase tracking-wide text-slate-400 font-bold flex items-center gap-1">
                  <Wallet className="w-3 h-3" /> Recorrente do território
                </div>
                <div className="text-2xl font-extrabold text-[#0F4C5C]">{formatarMoeda(mrr)}</div>
                <div className="text-[11px] text-slate-400">
                  soma do valor mensal por construtora
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <div className="text-[11px] uppercase tracking-wide text-slate-400 font-bold flex items-center gap-1">
                  <Percent className="w-3 h-3" /> {ehWhiteLabel ? 'Repasse' : 'Seu repasse no mês'}
                </div>
                <div className="text-2xl font-extrabold text-[#FF8C42]">
                  {ehWhiteLabel ? '—' : formatarMoeda(repasse)}
                </div>
                <div className="text-[11px] text-slate-400">
                  {ehWhiteLabel
                    ? 'white label: sem comissão'
                    : `${canal.percentualComissao}% da recorrente`}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Carteira */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#0F4C5C]">Minhas construtoras</CardTitle>
          </CardHeader>
          <CardContent>
            {carteira.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                Nenhuma construtora na sua carteira ainda. Assim que a Fator 4 vincular a primeira,
                ela aparece aqui.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 border-b">
                      <th className="py-2 pr-3">Construtora</th>
                      <th className="py-2 pr-3">UF</th>
                      <th className="py-2 pr-3">Situação</th>
                      <th className="py-2 pr-3 text-right">Valor/mês</th>
                      {!ehWhiteLabel && <th className="py-2 text-right">Repasse</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {carteira.map((c) => (
                      <tr key={c.clienteId} className="border-b last:border-0">
                        <td className="py-2 pr-3 font-medium text-[#0F4C5C]">{c.razaoSocial}</td>
                        <td className="py-2 pr-3">{c.uf || '—'}</td>
                        <td className="py-2 pr-3">
                          <Badge
                            variant="outline"
                            className={
                              c.statusComercial === 'ativo'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 text-[10px]'
                                : 'bg-slate-50 text-slate-600 border-slate-300 text-[10px]'
                            }
                          >
                            {c.statusComercial}
                          </Badge>
                        </td>
                        <td className="py-2 pr-3 text-right">
                          {formatarMoeda(c.valorMensalServico)}
                        </td>
                        {!ehWhiteLabel && (
                          <td className="py-2 text-right font-semibold text-[#FF8C42]">
                            {formatarMoeda(c.repasseCliente)}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-[10px] text-slate-400 leading-relaxed">
          Você vê apenas as construtoras da sua carteira. O recorte é aplicado no banco de dados,
          não só na tela. Dados de equipamentos, obras e atendimentos de outras regiões não são
          acessíveis.
        </p>
      </div>
    </div>
  )
}
