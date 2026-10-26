import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  carregarLocacoes,
  carregarEquipamentosSimples,
  type EquipamentoSimples,
} from '@/services/locacoesService'
import type { Locacao } from '@/types/locacoes'
import { STATUS_LOCACAO_LABEL } from '@/types/locacoes'
import { Package, CalendarRange, Building2 } from 'lucide-react'

const corStatus = (s: string) =>
  s === 'ativa'
    ? 'bg-green-100 text-green-800'
    : s === 'encerrada'
      ? 'bg-slate-100 text-slate-700'
      : 'bg-red-100 text-red-700'

export default function PortalLocacoes() {
  const [locacoes, setLocacoes] = useState<Locacao[]>([])
  const [equipamentos, setEquipamentos] = useState<EquipamentoSimples[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    ;(async () => {
      const [locs, eqs] = await Promise.all([carregarLocacoes(), carregarEquipamentosSimples()])
      setLocacoes(locs)
      setEquipamentos(eqs)
      setCarregando(false)
    })()
  }, [])

  const nomeEquipamento = (id: string) => {
    const eq = equipamentos.find((e) => e.id === id)
    return eq ? `${eq.fabricante} ${eq.modelo} · ${eq.numeroSerie}` : 'Equipamento'
  }

  const ativas = locacoes.filter((l) => l.status === 'ativa')
  const historico = locacoes.filter((l) => l.status !== 'ativa')

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F4C5C]">Equipamentos em locação</h1>
          <p className="text-sm text-slate-500">
            Equipamentos alocados às obras da sua empresa, com o período de locação. Você vê somente
            o que aconteceu dentro do período de cada locação.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-medium text-slate-500">
                Equipamentos na obra
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-700">{ativas.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-medium text-slate-500">Já devolvidos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-700">{historico.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardTitle className="text-sm font-medium text-slate-500">
                Com janela aberta
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-[#0F4C5C]">
                {ativas.filter((l) => !l.dataFimPrevista).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {carregando ? (
          <Card>
            <CardContent className="py-10 text-center text-slate-500">Carregando...</CardContent>
          </Card>
        ) : locacoes.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-slate-500">
              <Package className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              Nenhum equipamento em locação com sua empresa no momento.
            </CardContent>
          </Card>
        ) : (
          <>
            <h2 className="text-lg font-bold text-[#0F4C5C]">Atuais</h2>
            <div className="space-y-2">
              {ativas.map((l) => (
                <Card key={l.id}>
                  <CardContent className="py-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Package className="w-4 h-4 text-[#FF8C42]" />
                      <span className="font-semibold text-[#0F4C5C]">
                        {nomeEquipamento(l.equipamentoId)}
                      </span>
                      <Badge className={corStatus(l.status)}>
                        {STATUS_LOCACAO_LABEL[l.status]}
                      </Badge>
                    </div>
                    <div className="text-sm text-slate-600 mt-1">
                      <CalendarRange className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
                      {l.dataInicio} → {l.dataFimPrevista || 'em aberto'}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {historico.length > 0 && (
              <>
                <h2 className="text-lg font-bold text-[#0F4C5C]">Histórico</h2>
                <div className="space-y-2">
                  {historico.map((l) => (
                    <Card key={l.id}>
                      <CardContent className="py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-slate-700">
                            {nomeEquipamento(l.equipamentoId)}
                          </span>
                          <Badge className={corStatus(l.status)}>
                            {STATUS_LOCACAO_LABEL[l.status]}
                          </Badge>
                          <span className="text-xs text-slate-400">
                            {l.dataInicio} → {l.dataFimReal || l.dataFimPrevista || '—'}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </>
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
