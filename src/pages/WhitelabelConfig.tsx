import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  carregarClientesComBrand,
  salvarBrandPortal,
  carregarAssinaturasWhitelabel,
  marcarPagamentoRecebidoAdmin,
  registrarRescisaoAntecipada,
  carregarHistoricoPagamentos,
  AVISO_PREVIO_DIAS,
  type BrandPortal,
  type AssinaturaWhitelabel,
  type PagamentoLicenca,
} from '@/services/whitelabelService'
import {
  emitirCobranca,
  carregarCobrancas,
  STATUS_COBRANCA_LABEL,
  type CobrancaAsaas,
  type TipoCobranca,
} from '@/services/asaasService'
import {
  Palette,
  Save,
  CreditCard,
  CheckCircle2,
  XCircle,
  Building2,
  Calendar,
  DollarSign,
  History,
  ShieldCheck,
  PlusCircle,
  Sparkles,
  CalendarClock,
  FileText,
  QrCode,
  Copy as CopyIcon,
  ExternalLink,
} from 'lucide-react'

const TIPO_LABEL: Record<string, string> = {
  construtora: 'Construtora',
  locadora: 'Locadora',
  prestadora_servico: 'Prestadora',
}

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

const FAIXA_LABEL: Record<string, string> = {
  start: 'Start (1–5 eq)',
  pro: 'Pro (6–15 eq)',
  enterprise: 'Enterprise (16–40 eq)',
  sob_consulta: 'Sob consulta (40+)',
}

export default function WhitelabelConfig() {
  const [abaAtiva, setAbaAtiva] = useState<'marca' | 'assinantes'>('assinantes')

  // Marcas
  const [marcas, setMarcas] = useState<BrandPortal[]>([])
  const [carregando, setCarregando] = useState(true)
  const [clienteId, setClienteId] = useState('')
  const [nome, setNome] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [cor, setCor] = useState('#0F4C5C')
  const [salvando, setSalvando] = useState(false)

  // Assinantes
  const [assinaturas, setAssinaturas] = useState<AssinaturaWhitelabel[]>([])
  const [carregandoAssinaturas, setCarregandoAssinaturas] = useState(true)

  // Modal de confirmação de pagamento
  const [modalPagamentoAberto, setModalPagamentoAberto] = useState(false)
  const [assinaturaSelecionada, setAssinaturaSelecionada] = useState<AssinaturaWhitelabel | null>(
    null,
  )
  const [valorPago, setValorPago] = useState('')
  const [formaPagamento, setFormaPagamento] = useState<'pix' | 'transferencia' | 'outro'>('pix')
  const [observacaoPagamento, setObservacaoPagamento] = useState('')
  const [processandoPagamento, setProcessandoPagamento] = useState(false)

  // Modal histórico de pagamentos
  const [modalHistoricoAberto, setModalHistoricoAberto] = useState(false)
  const [historicoPagamentos, setHistoricoPagamentos] = useState<PagamentoLicenca[]>([])
  const [carregandoHistorico, setCarregandoHistorico] = useState(false)

  // Cobrança pelo Asaas (boleto / PIX)
  const [cobrancas, setCobrancas] = useState<CobrancaAsaas[]>([])
  const [emitindoCobranca, setEmitindoCobranca] = useState<string | null>(null)
  const [modalCobrancaAberto, setModalCobrancaAberto] = useState(false)
  const [cobrancaEmitida, setCobrancaEmitida] = useState<CobrancaAsaas | null>(null)

  const carregarTudo = async () => {
    setCarregando(true)
    setCarregandoAssinaturas(true)
    try {
      const [cls, ass] = await Promise.all([
        carregarClientesComBrand(),
        carregarAssinaturasWhitelabel(),
      ])
      setMarcas(cls)
      setAssinaturas(ass)
    } finally {
      setCarregando(false)
      setCarregandoAssinaturas(false)
    }
  }

  useEffect(() => {
    carregarTudo()
  }, [])

  const selecionarCliente = (id: string) => {
    setClienteId(id)
    const m = marcas.find((x) => x.clienteId === id)
    setNome(m?.nome || '')
    setLogoUrl(m?.logoUrl || '')
    setCor(m?.cor || '#0F4C5C')
  }

  const salvarMarca = async () => {
    if (!clienteId) {
      toast.error('Selecione um cliente.')
      return
    }
    setSalvando(true)
    try {
      await salvarBrandPortal(clienteId, { nome, logoUrl, cor })
      toast.success('Marca salva com sucesso!')
      await carregarTudo()
      selecionarCliente(clienteId)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar marca.')
    } finally {
      setSalvando(false)
    }
  }

  const abrirModalPagamento = (ass: AssinaturaWhitelabel) => {
    setAssinaturaSelecionada(ass)
    setValorPago(String(ass.valorMensal || ''))
    setFormaPagamento('pix')
    setObservacaoPagamento('Pagamento de ciclo confirmado via PIX')
    setModalPagamentoAberto(true)
  }

  const confirmarPagamento = async () => {
    if (!assinaturaSelecionada) return
    setProcessandoPagamento(true)
    try {
      const res = await marcarPagamentoRecebidoAdmin(assinaturaSelecionada.id, {
        valor: Number(valorPago),
        formaPagamento,
        observacoes: observacaoPagamento,
      })
      toast.success(
        `Pagamento confirmado! Ciclo renovado com sucesso até ${new Date(res.proximoVencimento + 'T12:00:00').toLocaleDateString('pt-BR')}.`,
      )
      setModalPagamentoAberto(false)
      await carregarTudo()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar pagamento.')
    } finally {
      setProcessandoPagamento(false)
    }
  }

  const handleCancelarAssinatura = async (ass: AssinaturaWhitelabel) => {
    // Prazo mínimo de 12 meses: o painel avisa antes de deixar cancelar
    const fimMinimo = ass.dataFimMinimo
      ? new Date(ass.dataFimMinimo + 'T12:00:00').toLocaleDateString('pt-BR')
      : null
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)
    const dentroDoPrazo = ass.dataFimMinimo
      ? hoje < new Date(ass.dataFimMinimo + 'T12:00:00')
      : false

    const aviso = dentroDoPrazo
      ? `ATENÇÃO — contrato com prazo mínimo de ${ass.prazoMinimoMeses} meses (até ${fimMinimo}).\n\n` +
        `A rescisão é SEM MULTA, mas exige aviso prévio de ${ass.avisoPrevioDias} dias e o setup de implantação não é devolvido.\n\n` +
        `Deseja registrar a rescisão antecipada de "${ass.empresaNome}"?`
      : `Deseja encerrar a licença da empresa "${ass.empresaNome}"?\n\n` +
        `O prazo mínimo de ${ass.prazoMinimoMeses} meses já foi cumprido. Encerramento com aviso prévio de ${ass.avisoPrevioDias} dias, sem multa.`

    if (!confirm(aviso)) {
      return
    }
    try {
      const res = await registrarRescisaoAntecipada(
        ass.id,
        'Rescisão registrada pelo administrador',
      )
      const dataEfetiva = new Date(res.dataEfetivaEncerramento + 'T12:00:00').toLocaleDateString(
        'pt-BR',
      )
      toast.success(
        `Rescisão registrada. Aviso prévio de ${res.avisoPrevioDias} dias — acesso ativo até ${dataEfetiva}. Multa: ${
          res.multaValor > 0 ? brl(res.multaValor) : 'nenhuma'
        }.`,
      )
      await carregarTudo()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar rescisão.')
    }
  }

  const verHistorico = async (ass: AssinaturaWhitelabel) => {
    setAssinaturaSelecionada(ass)
    setModalHistoricoAberto(true)
    setCarregandoHistorico(true)
    try {
      const [hist, cobs] = await Promise.all([
        carregarHistoricoPagamentos(ass.id),
        carregarCobrancas(ass.id),
      ])
      setHistoricoPagamentos(hist)
      setCobrancas(cobs)
    } finally {
      setCarregandoHistorico(false)
    }
  }

  /* ---------------- Cobrança pelo Asaas ---------------- */

  const abrirCobranca = async (ass: AssinaturaWhitelabel, tipo: TipoCobranca) => {
    if (!ass.asaasCustomerId && !ass.cnpj) {
      const seguir = confirm(
        `A licença de "${ass.empresaNome}" não tem CNPJ cadastrado.\n\n` +
          `O Asaas aceita cadastrar sem CNPJ, mas a emissão do boleto fica mais frágil. ` +
          `Deseja emitir assim mesmo?`,
      )
      if (!seguir) return
    }

    setEmitindoCobranca(ass.id)
    try {
      const res = await emitirCobranca(ass.id, tipo)
      setCobrancaEmitida(res.cobranca)
      setModalCobrancaAberto(true)
      toast.success(res.mensagem)
      await carregarTudo()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao emitir a cobrança.')
    } finally {
      setEmitindoCobranca(null)
    }
  }

  const copiar = async (texto: string, rotulo: string) => {
    try {
      await navigator.clipboard.writeText(texto)
      toast.success(`${rotulo} copiado.`)
    } catch {
      toast.error('Não foi possível copiar. Selecione o texto manualmente.')
    }
  }

  const assinantesAtivos = assinaturas.filter((a) => a.status === 'ativa')
  const assinantesPendentes = assinaturas.filter((a) => a.status === 'pendente')
  const faturamentoMensalWhitelabel = assinantesAtivos.reduce(
    (acc, cur) => acc + (Number(cur.valorMensal) || 0),
    0,
  )

  return (
    <div className="min-h-screen bg-[#F5F7FA] p-4 md:p-6 space-y-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Topo do Módulo */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-[#004A99] tracking-tight">
                Whitelabel & Licenças
              </h1>
              <Badge className="bg-[#F48024] text-white font-bold text-xs">
                {brl(590)} a {brl(2190)} / mês
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Licenciamento por faixa de frota para parceiros, locadoras e construtoras rodarem o
              app com identidade própria. Preço calculado pela quantidade de equipamentos.
            </p>
          </div>

          <Button
            asChild
            className="bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold h-10 px-4 rounded-xl shadow-sm gap-1.5 self-start sm:self-auto"
          >
            <Link to="/checkout-whitelabel">
              <PlusCircle className="w-4 h-4 text-[#F48024]" />
              <span>Abrir Checkout de Licença</span>
            </Link>
          </Button>
        </div>

        {/* Métricas Rápidas de Whitelabel */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border border-slate-200 bg-white rounded-2xl shadow-sm p-4 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Licenças Ativas
            </span>
            <div className="text-2xl font-black text-emerald-600">{assinantesAtivos.length}</div>
            <p className="text-[11px] text-slate-500">
              {assinantesPendentes.length} pendente(s) de confirmação PIX
            </p>
          </Card>

          <Card className="border border-slate-200 bg-white rounded-2xl shadow-sm p-4 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Receita Mensal Whitelabel
            </span>
            <div className="text-2xl font-black text-[#004A99]">
              {faturamentoMensalWhitelabel.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
            </div>
            <p className="text-[11px] text-slate-500">
              Soma da mensalidade real de cada licença ativa
            </p>
          </Card>

          <Card className="border border-slate-200 bg-white rounded-2xl shadow-sm p-4 space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Clientes com Marca Configurada
            </span>
            <div className="text-2xl font-black text-[#F48024]">
              {marcas.filter((m) => m.nome).length}
            </div>
            <p className="text-[11px] text-slate-500">
              De {marcas.length} empresas cadastradas no banco
            </p>
          </Card>
        </div>

        {/* Abas: Assinantes vs. Cadastro da Marca */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <Button
            size="sm"
            variant={abaAtiva === 'assinantes' ? 'default' : 'outline'}
            onClick={() => setAbaAtiva('assinantes')}
            className={`text-xs h-9 rounded-xl font-bold ${
              abaAtiva === 'assinantes' ? 'bg-[#004A99] text-white' : 'text-slate-700'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 mr-1.5" />
            <span>Assinantes Whitelabel ({assinaturas.length})</span>
          </Button>

          <Button
            size="sm"
            variant={abaAtiva === 'marca' ? 'default' : 'outline'}
            onClick={() => setAbaAtiva('marca')}
            className={`text-xs h-9 rounded-xl font-bold ${
              abaAtiva === 'marca' ? 'bg-[#004A99] text-white' : 'text-slate-700'
            }`}
          >
            <Palette className="w-3.5 h-3.5 mr-1.5 text-[#F48024]" />
            <span>Cadastro & Branding de Clientes</span>
          </Button>
        </div>

        {/* ABA 1: ASSINANTES WHITELABEL */}
        {abaAtiva === 'assinantes' && (
          <Card className="border border-slate-200 bg-white rounded-3xl shadow-sm overflow-hidden">
            <CardHeader className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#004A99]" />
                  Empresas Licenciadas
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Gerencie status, confirme pagamentos manuais por PIX e acompanhe os vencimentos de
                  cada ciclo.
                </CardDescription>
              </div>

              <Badge
                variant="outline"
                className="border-emerald-300 text-emerald-800 bg-emerald-50 text-[10px] font-bold"
              >
                Piloto: Conciliação Manual PIX
              </Badge>
            </CardHeader>

            <CardContent className="p-0">
              {carregandoAssinaturas ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Carregando assinaturas...
                </div>
              ) : assinaturas.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <p className="text-sm text-slate-600 font-medium">
                    Nenhuma licença whitelabel contratada ainda.
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Quando um cliente solicitar a contratação através do checkout no app, ele
                    aparecerá aqui com status pendente para confirmação do pagamento.
                  </p>
                  <Button
                    asChild
                    size="sm"
                    className="bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold rounded-xl mt-2"
                  >
                    <Link to="/checkout-whitelabel">Simular Contratação no Checkout</Link>
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Empresa / Marca</th>
                        <th className="py-3 px-3">Responsável</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Valor / Ciclo</th>
                        <th className="py-3 px-3">Vigência (mín. 12 meses)</th>
                        <th className="py-3 px-3">Vencimento</th>
                        <th className="py-3 px-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {assinaturas.map((ass) => {
                        const isAtiva = ass.status === 'ativa'
                        const isCancelada = ass.status === 'cancelada'
                        const vencimentoFormatado = new Date(
                          ass.dataVencimento + 'T12:00:00',
                        ).toLocaleDateString('pt-BR')

                        return (
                          <tr key={ass.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                                  style={{ backgroundColor: ass.brandCor || '#0F4C5C' }}
                                />
                                <div>
                                  <div className="font-bold text-slate-900">{ass.empresaNome}</div>
                                  <div className="text-[11px] text-slate-400">
                                    Marca: {ass.brandNome || ass.empresaNome}
                                    {ass.cnpj ? ` · ${ass.cnpj}` : ''}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3 px-3 text-slate-700">
                              <div>{ass.responsavelNome || '—'}</div>
                              <div className="text-[11px] text-slate-400">
                                {ass.responsavelEmail || ass.responsavelTelefone}
                              </div>
                            </td>

                            <td className="py-3 px-3">
                              {isAtiva ? (
                                <Badge className="bg-emerald-600 text-white border-none text-[10px] font-bold">
                                  ATIVA
                                </Badge>
                              ) : isCancelada ? (
                                <Badge
                                  variant="secondary"
                                  className="bg-slate-200 text-slate-700 text-[10px] font-bold"
                                >
                                  CANCELADA
                                </Badge>
                              ) : (
                                <Badge className="bg-amber-500 text-white border-none text-[10px] font-bold">
                                  PENDENTE PIX
                                </Badge>
                              )}
                            </td>

                            <td className="py-3 px-3">
                              <div className="font-semibold text-slate-800">
                                {brl(ass.valorMensal)} / mês
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {ass.faixa ? FAIXA_LABEL[ass.faixa] || ass.faixa : 'sem faixa'}
                                {ass.qtdEquipamentos ? ` · ${ass.qtdEquipamentos} eq` : ''}
                                {ass.marcaPropria === false ? ' · portal neutro' : ''}
                                {ass.descontoPercentual
                                  ? ` · ${ass.descontoPercentual}% desc.`
                                  : ''}
                              </div>
                            </td>

                            <td className="py-3 px-3">
                              {(() => {
                                const fimMinimo = ass.dataFimMinimo
                                  ? new Date(ass.dataFimMinimo + 'T12:00:00')
                                  : null
                                const hoje = new Date()
                                hoje.setHours(0, 0, 0, 0)
                                const noPrazo = fimMinimo ? hoje < fimMinimo : false
                                const mesesRestantes = fimMinimo
                                  ? Math.max(
                                      0,
                                      Math.ceil(
                                        (fimMinimo.getTime() - hoje.getTime()) /
                                          (1000 * 60 * 60 * 24 * 30),
                                      ),
                                    )
                                  : 0
                                return (
                                  <div className="text-[11px] leading-tight">
                                    <div className="font-semibold text-slate-700">
                                      {fimMinimo ? fimMinimo.toLocaleDateString('pt-BR') : '—'}
                                    </div>
                                    {noPrazo ? (
                                      <div className="text-amber-700 font-bold">
                                        faltam {mesesRestantes} de {ass.prazoMinimoMeses} meses
                                      </div>
                                    ) : (
                                      <div className="text-emerald-700 font-bold">
                                        prazo mínimo cumprido
                                      </div>
                                    )}
                                    <div className="text-slate-400">
                                      aviso prévio {ass.avisoPrevioDias}d
                                      {ass.multaRescisaoPercentual === 0 ? ' · sem multa' : ''}
                                    </div>
                                  </div>
                                )
                              })()}
                            </td>

                            <td className="py-3 px-3 font-mono text-[11px]">
                              <span
                                className={
                                  isAtiva ? 'text-emerald-700 font-bold' : 'text-slate-600'
                                }
                              >
                                {vencimentoFormatado}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-right space-x-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => verHistorico(ass)}
                                className="h-7 px-2 text-[11px] rounded-lg border-slate-200 text-slate-700"
                                title="Histórico de pagamentos"
                              >
                                <History className="w-3 h-3 mr-1" /> Histórico
                              </Button>

                              {!isCancelada && (
                                <>
                                  <Button
                                    size="sm"
                                    onClick={() => abrirCobranca(ass, 'BOLETO')}
                                    disabled={emitindoCobranca === ass.id}
                                    className="h-7 px-2 text-[11px] rounded-lg bg-[#004A99] hover:bg-[#003875] text-white font-bold"
                                    title="Emitir boleto do ciclo no Asaas"
                                  >
                                    <FileText className="w-3 h-3 mr-1" />
                                    {emitindoCobranca === ass.id ? '...' : 'Boleto'}
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() => abrirCobranca(ass, 'PIX')}
                                    disabled={emitindoCobranca === ass.id}
                                    className="h-7 px-2 text-[11px] rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold"
                                    title="Emitir PIX do ciclo no Asaas"
                                  >
                                    <QrCode className="w-3 h-3 mr-1" /> PIX
                                  </Button>
                                </>
                              )}

                              {!isCancelada && (
                                <Button
                                  size="sm"
                                  onClick={() => abrirModalPagamento(ass)}
                                  className="h-7 px-2 text-[11px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                                  title="Marcar pagamento manual como recebido e renovar ciclo"
                                >
                                  <CheckCircle2 className="w-3 h-3 mr-1" /> Receber
                                </Button>
                              )}

                              {!isCancelada && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleCancelarAssinatura(ass)}
                                  className="h-7 px-1.5 text-[11px] rounded-lg text-rose-600 hover:bg-rose-50"
                                  title="Cancelar licença"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                </Button>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ABA 2: CADASTRO E BRANDING POR CLIENTE */}
        {abaAtiva === 'marca' && (
          <div className="space-y-4">
            <Card className="border border-slate-200 bg-white rounded-3xl shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-[#004A99] flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#F48024]" /> Configurar Marca de Cliente
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Cadastre o nome, a URL do logotipo e a cor principal para que o acesso do cliente
                  exiba a marca DELE.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">
                    Cliente (locadora ou construtora)
                  </Label>
                  <Select value={clienteId} onValueChange={selecionarCliente}>
                    <SelectTrigger className="text-xs h-10 rounded-xl">
                      <SelectValue
                        placeholder={carregando ? 'Carregando...' : 'Selecione o cliente'}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {marcas.map((m) => (
                        <SelectItem key={m.clienteId} value={m.clienteId} className="text-xs">
                          {m.clienteNome} · {TIPO_LABEL[m.tipo || ''] || m.tipo}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">Nome exibido no app</Label>
                    <Input
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Ex.: ServSolo Locações"
                      className="text-xs h-10 rounded-xl"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">
                      URL da logo (PNG transparente)
                    </Label>
                    <Input
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="https://.../logo.png"
                      className="text-xs h-10 rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Cor primária</Label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={cor}
                      onChange={(e) => setCor(e.target.value)}
                      className="h-10 w-14 rounded-lg border cursor-pointer bg-white"
                    />
                    <Input
                      value={cor}
                      onChange={(e) => setCor(e.target.value)}
                      className="w-32 text-xs font-mono h-10 rounded-xl"
                    />
                  </div>
                </div>

                {/* Pré-visualização */}
                <div className="pt-2">
                  <Label className="text-xs text-slate-400 block mb-1">
                    Pré-visualização do cabeçalho da marca:
                  </Label>
                  <div
                    className="rounded-2xl p-4 flex items-center gap-3 text-white shadow-md"
                    style={{ background: cor }}
                  >
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={nome || 'logo'}
                        className="h-10 w-auto max-w-[180px] object-contain rounded bg-white/90 p-1"
                        onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-black">
                        {(nome || 'C').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-black text-base">
                        {nome || 'Nome da Empresa Licenciada'}
                      </div>
                      <div className="text-white/80 text-xs">
                        Gestão de frota, gruas e cremalheiras · whitelabel
                      </div>
                    </div>
                  </div>
                </div>

                <Button
                  className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-10 px-4 rounded-xl"
                  onClick={salvarMarca}
                  disabled={salvando || !clienteId}
                >
                  <Save className="w-4 h-4 mr-2" /> {salvando ? 'Salvando...' : 'Salvar Marca'}
                </Button>
              </CardContent>
            </Card>

            {/* Lista dos clientes e marcas */}
            <Card className="border border-slate-200 bg-white rounded-3xl shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-slate-900">
                  Clientes com Marca Registrada
                </CardTitle>
              </CardHeader>
              <CardContent>
                {marcas.filter((m) => m.nome).length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    Nenhum cliente com marca cadastrada — o app roda com a identidade padrão
                    AltGruas Control.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {marcas
                      .filter((m) => m.nome)
                      .map((m) => (
                        <div
                          key={m.clienteId}
                          className="flex items-center justify-between gap-3 py-2 border-b last:border-0"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-4 h-4 rounded-full shrink-0"
                              style={{ background: m.cor || '#94a3b8' }}
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{m.nome}</div>
                              <div className="text-xs text-slate-400 truncate">{m.clienteNome}</div>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-[10px]">
                            {m.logoUrl ? 'com logo' : 'sem logo'}
                          </Badge>
                        </div>
                      ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Modal: Confirmar Pagamento Manual */}
        <Dialog open={modalPagamentoAberto} onOpenChange={setModalPagamentoAberto}>
          <DialogContent className="sm:max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-base font-black text-[#004A99] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Marcar Pagamento como Recebido
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <p className="text-slate-600">
                Confirmando o recebimento da licença da empresa{' '}
                <strong>{assinaturaSelecionada?.empresaNome}</strong>, o ciclo será renovado por
                mais 30 dias e a assinatura ficará com status <strong>Ativa</strong>.
              </p>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Valor Recebido (R$)</Label>
                <Input
                  type="number"
                  value={valorPago}
                  onChange={(e) => setValorPago(e.target.value)}
                  className="text-xs h-9 rounded-xl font-mono"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">Forma de Pagamento</Label>
                <Select value={formaPagamento} onValueChange={(v: any) => setFormaPagamento(v)}>
                  <SelectTrigger className="text-xs h-9 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="transferencia">Transferência Bancária</SelectItem>
                    <SelectItem value="outro">Boleto / Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-700">
                  Observações da Conciliação
                </Label>
                <Input
                  value={observacaoPagamento}
                  onChange={(e) => setObservacaoPagamento(e.target.value)}
                  placeholder="Ex.: Comprovante PIX conferido no extrato Banco do Brasil"
                  className="text-xs h-9 rounded-xl"
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalPagamentoAberto(false)}
                className="text-xs rounded-xl"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={confirmarPagamento}
                disabled={processandoPagamento}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl"
              >
                {processandoPagamento ? 'Confirmando...' : 'Confirmar e Renovar Ciclo'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal: Histórico de Pagamentos */}
        <Dialog open={modalHistoricoAberto} onOpenChange={setModalHistoricoAberto}>
          <DialogContent className="sm:max-w-lg rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-base font-black text-slate-900 flex items-center gap-2">
                <History className="w-5 h-5 text-[#004A99]" />
                Histórico de Pagamentos · {assinaturaSelecionada?.empresaNome}
              </DialogTitle>
            </DialogHeader>

            <div className="py-2 space-y-2 text-xs max-h-80 overflow-y-auto">
              {carregandoHistorico ? (
                <p className="text-center text-slate-400 py-6">Carregando histórico...</p>
              ) : historicoPagamentos.length === 0 ? (
                <p className="text-center text-slate-500 py-6">
                  Nenhum registro de pagamento registrado para esta assinatura.
                </p>
              ) : (
                historicoPagamentos.map((pag) => (
                  <div
                    key={pag.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        R$ {pag.valor.toFixed(2).replace('.', ',')} ·{' '}
                        {pag.formaPagamento.toUpperCase()}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Data:{' '}
                        {new Date(pag.dataPagamento + 'T12:00:00').toLocaleDateString('pt-BR')}
                        {pag.confirmadoPorNome ? ` · Confirmado por ${pag.confirmadoPorNome}` : ''}
                      </div>
                      {pag.comprovanteIdentificador && (
                        <div className="text-[10px] font-mono text-slate-600 mt-0.5">
                          ID: {pag.comprovanteIdentificador}
                        </div>
                      )}
                      {pag.observacoes && (
                        <div className="text-[11px] text-slate-500 italic mt-0.5">
                          "{pag.observacoes}"
                        </div>
                      )}
                    </div>
                    <Badge
                      className={`text-[10px] uppercase ${
                        pag.status === 'confirmado'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {pag.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalHistoricoAberto(false)}
                className="text-xs rounded-xl"
              >
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Modal: Cobrança emitida (boleto / PIX) */}
        <Dialog open={modalCobrancaAberto} onOpenChange={setModalCobrancaAberto}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base font-black">
                {cobrancaEmitida?.billingType === 'PIX' ? (
                  <>
                    <QrCode className="w-4 h-4 text-teal-600" /> PIX emitido
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 text-[#004A99]" /> Boleto emitido
                  </>
                )}
              </DialogTitle>
            </DialogHeader>

            {cobrancaEmitida && (
              <div className="space-y-4 py-1">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Valor
                    </span>
                    <strong className="text-base font-black text-slate-900">
                      {brl(cobrancaEmitida.valor)}
                    </strong>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Vencimento
                    </span>
                    <strong className="text-base font-black text-slate-900">
                      {new Date(cobrancaEmitida.dueDate + 'T12:00:00').toLocaleDateString('pt-BR')}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">
                      Situação
                    </span>
                    <strong className="text-xs font-bold text-slate-800">
                      {STATUS_COBRANCA_LABEL[cobrancaEmitida.status]}
                    </strong>
                  </div>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {cobrancaEmitida.asaasPaymentId}
                  </Badge>
                </div>

                {cobrancaEmitida.billingType === 'PIX' && cobrancaEmitida.pixPayload && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-700">Código copia-e-cola</span>
                    <textarea
                      readOnly
                      value={cobrancaEmitida.pixPayload}
                      rows={3}
                      className="w-full text-[10px] font-mono p-2 rounded-xl border border-slate-300 bg-white resize-none"
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => copiar(cobrancaEmitida.pixPayload, 'Código PIX')}
                      className="w-full bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl"
                    >
                      <CopyIcon className="w-3.5 h-3.5 mr-1.5" /> Copiar código PIX
                    </Button>
                  </div>
                )}

                {(cobrancaEmitida.invoiceUrl || cobrancaEmitida.bankSlipUrl) && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-700">
                      Link para o cliente pagar
                    </span>
                    <div className="flex flex-col gap-2">
                      {cobrancaEmitida.invoiceUrl && (
                        <div className="flex gap-2">
                          <Button
                            asChild
                            size="sm"
                            className="flex-1 bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold rounded-xl"
                          >
                            <a href={cobrancaEmitida.invoiceUrl} target="_blank" rel="noreferrer">
                              <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Abrir fatura
                            </a>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => copiar(cobrancaEmitida.invoiceUrl, 'Link da fatura')}
                            className="text-xs rounded-xl"
                          >
                            <CopyIcon className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}
                      {cobrancaEmitida.bankSlipUrl && (
                        <div className="flex gap-2">
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="flex-1 text-xs font-bold rounded-xl"
                          >
                            <a href={cobrancaEmitida.bankSlipUrl} target="_blank" rel="noreferrer">
                              <FileText className="w-3.5 h-3.5 mr-1.5" /> Baixar boleto (PDF)
                            </a>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => copiar(cobrancaEmitida.bankSlipUrl, 'Link do boleto')}
                            className="text-xs rounded-xl"
                          >
                            <CopyIcon className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {cobrancas.length > 0 && (
                  <div className="pt-1 border-t border-slate-100">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      Cobranças desta licença
                    </span>
                    <div className="mt-1.5 space-y-1 max-h-32 overflow-y-auto">
                      {cobrancas.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between text-[11px] px-2 py-1.5 rounded-lg bg-slate-50"
                        >
                          <span className="font-mono text-slate-600">
                            {new Date(c.dueDate + 'T12:00:00').toLocaleDateString('pt-BR')}
                          </span>
                          <span className="text-slate-500">{c.billingType}</span>
                          <span className="font-bold text-slate-700">{brl(c.valor)}</span>
                          <Badge
                            variant="outline"
                            className={`text-[9px] ${
                              c.status === 'RECEIVED' || c.status === 'CONFIRMED'
                                ? 'border-emerald-300 text-emerald-700'
                                : c.status === 'OVERDUE'
                                  ? 'border-rose-300 text-rose-700'
                                  : 'border-slate-300 text-slate-600'
                            }`}
                          >
                            {STATUS_COBRANCA_LABEL[c.status]}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  A baixa é automática: quando o cliente paga, o Asaas avisa o app e o ciclo é
                  renovado sozinho. O botão <strong>Receber</strong> continua disponível para
                  lançamento manual.
                </p>
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalCobrancaAberto(false)}
                className="text-xs rounded-xl"
              >
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Disclaimer NeRo */}
        <p className="text-[11px] text-slate-400 pb-4 text-center">
          O AltGruas Control oferece apoio à rastreabilidade e à organização de controles conforme
          as diretrizes NR-18 e NR-35. Não emite conformidade nem aprova operações: a liberação do
          equipamento depende de avaliação e responsabilidade de profissional legalmente habilitado.
        </p>
      </div>
    </div>
  )
}
