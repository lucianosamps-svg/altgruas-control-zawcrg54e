import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useAuth } from '@/hooks/use-auth'
import {
  carregarCarteiraGestor,
  carregarGestores,
  type GestorOpcao,
  type ItemCarteiraGestor,
} from '@/services/carteiraGestorService'
import { formatarMoeda } from '@/types/canais'
import { Building2, Eye, Loader2, MapPin, Percent, Wallet } from 'lucide-react'

/**
 * Página do gestor: só a carteira dele.
 *
 * Fonte: carregarCarteiraGestor → view vw_carteira_gestor. A comissão é
 * calculada no BANCO a partir de profiles.percentual_comissao — nada de
 * porcentagem fixa no front.
 *
 * Admin usa esta tela em modo "ver como gestor": escolhe o gestor no seletor e
 * vê a carteira dele SOMENTE-LEITURA (a tela avisa).
 */
export default function MinhaGestao() {
  const { profile, isAdmin } = useAuth()
  const [gestores, setGestores] = useState<GestorOpcao[]>([])
  const [gestorSelecionado, setGestorSelecionado] = useState<string>('')
  const [carteira, setCarteira] = useState<ItemCarteiraGestor[]>([])
  const [carregando, setCarregando] = useState(true)

  // Admin: lista de gestores para o seletor. Gestor: fixa no próprio perfil.
  useEffect(() => {
    ;(async () => {
      if (!profile?.id) {
        setCarregando(false)
        return
      }
      if (isAdmin) {
        const gs = await carregarGestores()
        setGestores(gs)
        setGestorSelecionado(gs[0]?.profileId || '')
      } else {
        setGestorSelecionado(profile.id)
      }
    })()
  }, [profile?.id, isAdmin])

  // Carteira do gestor escolhido (recorte aplicado no banco, não na tela)
  useEffect(() => {
    ;(async () => {
      if (!gestorSelecionado) {
        setCarteira([])
        setCarregando(false)
        return
      }
      setCarregando(true)
      const ct = await carregarCarteiraGestor(gestorSelecionado)
      setCarteira(ct)
      setCarregando(false)
    })()
  }, [gestorSelecionado])

  if (carregando) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Carregando gestão...
      </div>
    )
  }

  const gestorInfo = gestores.find((g) => g.profileId === gestorSelecionado) || null
  const gestorNome =
    gestorInfo?.nome || carteira[0]?.gestorNome || (isAdmin ? 'gestor selecionado' : 'você')
  const mrr = carteira.reduce((s, c) => s + c.valorMensalServico, 0)
  const comissao = carteira.reduce((s, c) => s + c.comissaoGestor, 0)
  const ativas = carteira.filter((c) => c.statusComercial === 'ativo').length

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-4">
        {/* Cabeçalho */}
        <Card className="border-l-4 border-l-[#FF8C42]">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg font-extrabold text-[#0F4C5C] flex items-center gap-2">
                  {isAdmin ? (
                    <Eye className="w-5 h-5 text-[#FF8C42]" />
                  ) : (
                    <MapPin className="w-5 h-5 text-[#FF8C42]" />
                  )}
                  {isAdmin ? 'Ver como gestor' : 'Minha gestão'}
                  {' — '}
                  {gestorInfo?.regiaoAtuacao ||
                    carteira[0]?.gestorRegiao ||
                    'território não definido'}
                </CardTitle>
                <p className="text-sm text-slate-500">
                  {isAdmin
                    ? `Carteira de ${gestorNome} · somente leitura`
                    : carteira[0]?.gestorPercentual
                      ? `Gestor parceiro · ${carteira[0].gestorPercentual}% da recorrente do território`
                      : 'Gestor parceiro'}
                </p>
              </div>
              {isAdmin && gestores.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Gestor
                  </span>
                  <select
                    value={gestorSelecionado}
                    onChange={(e) => setGestorSelecionado(e.target.value)}
                    className="text-xs rounded-lg border border-slate-300 bg-white p-1.5 max-w-[220px]"
                  >
                    {gestores.map((g) => (
                      <option key={g.profileId} value={g.profileId}>
                        {g.nome}
                        {g.regiaoAtuacao ? ` · ${g.regiaoAtuacao}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </CardHeader>
        </Card>

        {/* Aviso de modo visualização (admin vendo a carteira de outro) */}
        {isAdmin && gestorSelecionado && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2">
            <Eye className="w-4 h-4 shrink-0 mt-0.5 text-[#FF8C42]" />
            <p>
              <strong>Modo visualização:</strong> você está vendo a carteira de{' '}
              <strong>{gestorNome}</strong> em somente leitura. O gestor continua vendo apenas o
              próprio território quando entra com a conta dele.
            </p>
          </div>
        )}

        {!gestorSelecionado && isAdmin && (
          <Card>
            <CardContent className="py-8 text-center text-sm text-slate-500">
              Nenhum gestor parceiro cadastrado ainda. Cadastre um usuário com papel "Gestor" na aba
              Usuários.
            </CardContent>
          </Card>
        )}

        {/* Indicadores */}
        {gestorSelecionado && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                  <Wallet className="w-3 h-3" /> Recorrente da carteira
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
                  <Percent className="w-3 h-3" /> Comissão do gestor
                </div>
                <div className="text-2xl font-extrabold text-[#FF8C42]">
                  {formatarMoeda(comissao)}
                </div>
                <div className="text-[11px] text-slate-400">
                  calculada no banco pelo percentual do perfil
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Carteira */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#0F4C5C]">
              {isAdmin ? `Construtoras de ${gestorNome}` : 'Minhas construtoras'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {carteira.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                Nenhuma construtora na carteira ainda. Assim que a administração vincular a
                primeira, ela aparece aqui.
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
                      <th className="py-2 text-right">Comissão</th>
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
                        <td className="py-2 text-right font-semibold text-[#FF8C42]">
                          {formatarMoeda(c.comissaoGestor)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-[10px] text-slate-400 leading-relaxed">
          A carteira é recortada no banco de dados (view por gestor), não só na tela. A gestão vale
          pelo lugar da obra: a construtora entra na carteira do gestor da região onde os
          equipamentos trabalham.
        </p>
      </div>
    </div>
  )
}
