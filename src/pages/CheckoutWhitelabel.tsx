import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/hooks/use-auth'
import {
  criarAssinaturaWhitelabel,
  informarComprovantePagamento,
  carregarAssinaturaAtivaDoCliente,
  PRAZO_MINIMO_MESES,
  AVISO_PREVIO_DIAS,
  type AssinaturaWhitelabel,
} from '@/services/whitelabelService'
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Copy,
  ArrowLeft,
  Building2,
  Clock,
  Send,
  HelpCircle,
  CalendarClock,
  AlertTriangle,
} from 'lucide-react'

export default function CheckoutWhitelabel() {
  const navigate = useNavigate()
  const { profile, user } = useAuth()

  const [empresaNome, setEmpresaNome] = useState(
    profile?.clienteNome || profile?.construtoraNome || '',
  )
  const [cnpj, setCnpj] = useState('')
  const [responsavelNome, setResponsavelNome] = useState(profile?.nome || '')
  const [responsavelEmail, setResponsavelEmail] = useState(profile?.email || user?.email || '')
  const [responsavelTelefone, setResponsavelTelefone] = useState('')

  // Frota e escopo da licença — é o que define a faixa de preço
  const [qtdEquipamentos, setQtdEquipamentos] = useState('')
  const [marcaPropria, setMarcaPropria] = useState(true)

  // Marca inicial desejada
  const [brandNome, setBrandNome] = useState(profile?.clienteNome || profile?.construtoraNome || '')
  const [brandLogoUrl, setBrandLogoUrl] = useState('')
  const [brandCor, setBrandCor] = useState('#0F4C5C')
  const [observacoes, setObservacoes] = useState('')

  // Prazo mínimo de contrato — aceite explícito obrigatório (decisão 05/11/2026)
  const [aceitePrazoMinimo, setAceitePrazoMinimo] = useState(false)

  // Tabela de licença (decidida em 26/10/2026) — mesma regra da função do banco
  const FAIXAS = [
    { faixa: 'Start', ate: 5, base: 590, marca: 490 },
    { faixa: 'Pro', ate: 15, base: 1290, marca: 890 },
    { faixa: 'Enterprise', ate: 40, base: 2190, marca: 1290 },
  ]
  const SETUP = 2900

  const qtdNum = Number(qtdEquipamentos) || 0
  const faixaAtual = FAIXAS.find((f) => qtdNum >= 1 && qtdNum <= f.ate) || null
  const sobConsulta = qtdNum > 40
  const valorMensal = faixaAtual ? faixaAtual.base + (marcaPropria ? faixaAtual.marca : 0) : 0
  const temValor = Boolean(faixaAtual) || sobConsulta

  const brl = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

  const [salvando, setSalvando] = useState(false)
  const [assinaturaCriada, setAssinaturaCriada] = useState<AssinaturaWhitelabel | null>(null)

  // Comprovante
  const [comprovanteId, setComprovanteId] = useState('')
  const [comprovanteUrl, setComprovanteUrl] = useState('')
  const [enviandoComprovante, setEnviandoComprovante] = useState(false)
  const [comprovanteEnviado, setComprovanteEnviado] = useState(false)

  // Verifica se já existe assinatura registrada para este cliente
  useEffect(() => {
    let ativo = true
    if (profile?.clienteId) {
      carregarAssinaturaAtivaDoCliente(profile.clienteId).then((ass) => {
        if (ativo && ass) {
          setAssinaturaCriada(ass)
        }
      })
    }
    return () => {
      ativo = false
    }
  }, [profile?.clienteId])

  const handleConfirmarAssinatura = async () => {
    if (!empresaNome.trim()) {
      toast.error('Informe o nome da empresa licenciada.')
      return
    }
    if (!responsavelNome.trim()) {
      toast.error('Informe o nome do responsável.')
      return
    }
    if (qtdNum < 1) {
      toast.error('Informe quantos equipamentos sua frota tem — é o que define o valor da licença.')
      return
    }
    if (sobConsulta) {
      toast.error(
        'Para frotas acima de 40 equipamentos a licença é sob consulta. Fale com a AltGruas para receber a proposta.',
      )
      return
    }
    if (!aceitePrazoMinimo) {
      toast.error(
        `Para contratar, é preciso aceitar o prazo mínimo de ${PRAZO_MINIMO_MESES} meses do contrato.`,
      )
      return
    }

    setSalvando(true)
    try {
      const nova = await criarAssinaturaWhitelabel({
        clienteId: profile?.clienteId || null,
        empresaNome,
        cnpj,
        responsavelNome,
        responsavelEmail,
        responsavelTelefone,
        brandNome: brandNome.trim() || empresaNome.trim(),
        brandLogoUrl,
        brandCor,
        observacoes,
        qtdEquipamentos: qtdNum,
        marcaPropria,
        aceitePrazoMinimo,
      })
      setAssinaturaCriada(nova)
      toast.success(
        'Licença registrada com sucesso! Siga as orientações abaixo para ativar seu ciclo.',
      )
    } catch (err: any) {
      console.error('Erro ao contratar licença:', err)
      const msg = String(err?.message || '')
      // Erro de RLS aqui quase sempre é usuário sem empresa vinculada (cliente_id nulo)
      const amigavel = /row-level security|policy/i.test(msg)
        ? 'Sua conta ainda não está vinculada a uma empresa. Fale com a AltGruas para liberar a contratação.'
        : msg || 'Erro ao registrar assinatura. Tente novamente.'
      toast.error(amigavel)
    } finally {
      setSalvando(false)
    }
  }

  const handleCopiarChavePix = () => {
    const chave = assinaturaCriada?.chavePixAdmin || 'financeiro@altgruas.com.br'
    navigator.clipboard.writeText(chave)
    toast.success('Chave PIX copiada para a área de transferência!')
  }

  const handleEnviarComprovante = async () => {
    if (!assinaturaCriada) return
    if (!comprovanteId.trim() && !comprovanteUrl.trim()) {
      toast.error('Informe o código de autenticação, comprovante ou anexo do PIX.')
      return
    }

    setEnviandoComprovante(true)
    try {
      await informarComprovantePagamento({
        assinaturaId: assinaturaCriada.id,
        valor: assinaturaCriada.valorMensal,
        formaPagamento: 'pix',
        comprovanteIdentificador: comprovanteId.trim(),
        comprovanteUrl: comprovanteUrl.trim(),
        observacoes: 'Informado no checkout pelo licenciado',
      })
      setComprovanteEnviado(true)
      toast.success(
        'Comprovante registrado! A administração da AltGruas fará a conciliação manual.',
      )
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar comprovante.')
    } finally {
      setEnviandoComprovante(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F0F2F5] text-slate-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#004A99] transition-colors mb-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao Painel
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-[#004A99] text-white flex items-center justify-center font-bold shadow-md">
                <Sparkles className="w-5 h-5 text-[#F48024]" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-[#004A99] tracking-tight">
                  Licença Whitelabel · Marca Completa
                </h1>
                <p className="text-xs text-slate-600">
                  Rode o AltGruas Control com a sua própria marca (nome, logo e paleta de cores).
                </p>
              </div>
            </div>
          </div>

          <Badge className="bg-[#F48024] text-white font-black text-xs px-3 py-1.5 self-start sm:self-auto rounded-xl shadow-sm">
            A partir de {brl(590)} / mês
          </Badge>
        </div>

        {/* Resumo do que dá direito */}
        <Card className="border-2 border-[#004A99]/20 bg-gradient-to-br from-white via-blue-50/40 to-slate-50 shadow-md rounded-3xl overflow-hidden">
          <CardHeader className="pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-black text-[#004A99] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#F48024]" />
                O que a Licença Whitelabel oferece à sua empresa:
              </CardTitle>
              <Badge variant="outline" className="border-[#004A99]/30 text-[#004A99] font-bold">
                Cobrança mensal · Contrato de {PRAZO_MINIMO_MESES} meses
              </Badge>
            </div>
            <CardDescription className="text-xs text-slate-600">
              Transforme a plataforma em um aplicativo próprio da sua locadora, construtora ou
              prestadora de serviço.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block font-bold">Marca Completa no App</strong>
                  <span className="text-slate-600">
                    Seu nome, seu logotipo e sua cor primária aplicados na capa de entrada, no
                    cabeçalho e nos acessos da sua equipe.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block font-bold">
                    Gestão Completa de Frotas e Obras
                  </strong>
                  <span className="text-slate-600">
                    Cadastro de gruas, elevadores de cremalheira, horímetros, manutenções
                    preventivas e corretivas.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block font-bold">
                    Apoio à Rastreabilidade NR-18 / NR-35
                  </strong>
                  <span className="text-slate-600">
                    Apoio à organização e rastreabilidade dos controles e documentações técnicas
                    conforme normas regulamentadoras.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block font-bold">
                    Cobrança Simples e Transparente
                  </strong>
                  <span className="text-slate-600">
                    Mensalidade conforme a frota licenciada — de <strong>{brl(590)}</strong> a{' '}
                    <strong>{brl(2190)}</strong>/mês, em boleto ou PIX. Sem taxa sobre a sua receita
                    de locação. Contrato de {PRAZO_MINIMO_MESES} meses, sem multa para sair depois
                    do aviso prévio de {AVISO_PREVIO_DIAS} dias.
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ETAPA 1: Formulário de Contratação (Se ainda não confirmou ou quer revisar) */}
        {!assinaturaCriada ? (
          <Card className="border border-slate-200 bg-white shadow-sm rounded-3xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-black text-[#004A99] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#F48024]" />
                Dados da Empresa Licenciada
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Informe os dados para emissão da licença e configuração da marca.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Nome da Empresa / Locadora *
                  </Label>
                  <Input
                    value={empresaNome}
                    onChange={(e) => {
                      setEmpresaNome(e.target.value)
                      if (!brandNome) setBrandNome(e.target.value)
                    }}
                    placeholder="Ex.: ServSolo Locações e Maquinários"
                    className="text-xs h-10 rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">CNPJ (opcional)</Label>
                  <Input
                    value={cnpj}
                    onChange={(e) => setCnpj(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="text-xs h-10 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Responsável Legal *</Label>
                  <Input
                    value={responsavelNome}
                    onChange={(e) => setResponsavelNome(e.target.value)}
                    placeholder="Nome completo"
                    className="text-xs h-10 rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">E-mail do Responsável</Label>
                  <Input
                    type="email"
                    value={responsavelEmail}
                    onChange={(e) => setResponsavelEmail(e.target.value)}
                    placeholder="contato@empresa.com.br"
                    className="text-xs h-10 rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Telefone / WhatsApp</Label>
                  <Input
                    value={responsavelTelefone}
                    onChange={(e) => setResponsavelTelefone(e.target.value)}
                    placeholder="(00) 00000-0000"
                    className="text-xs h-10 rounded-xl"
                  />
                </div>
              </div>

              {/* Frota e escopo — é isto que define o preço da licença */}
              <div className="p-4 rounded-2xl bg-white border-2 border-[#004A99]/20 space-y-3">
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#004A99]" />
                  Sua frota
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-700">
                      Quantos equipamentos você vai gerir?
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      value={qtdEquipamentos}
                      onChange={(e) => setQtdEquipamentos(e.target.value)}
                      placeholder="Ex.: 20"
                      className="text-xs h-9 rounded-xl bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-slate-700">Portal com a sua marca</Label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setMarcaPropria(true)}
                        className={`flex-1 h-9 rounded-xl text-xs font-bold border transition-colors ${
                          marcaPropria
                            ? 'bg-[#004A99] text-white border-[#004A99]'
                            : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        Marca própria
                      </button>
                      <button
                        type="button"
                        onClick={() => setMarcaPropria(false)}
                        className={`flex-1 h-9 rounded-xl text-xs font-bold border transition-colors ${
                          !marcaPropria
                            ? 'bg-[#004A99] text-white border-[#004A99]'
                            : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        Portal neutro
                      </button>
                    </div>
                  </div>
                </div>

                {/* Resultado do cálculo */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                  {qtdNum < 1 ? (
                    <span className="text-slate-500">
                      Informe a quantidade de equipamentos para ver o valor da licença.
                    </span>
                  ) : sobConsulta ? (
                    <span className="text-slate-700">
                      <strong>{qtdNum} equipamentos:</strong> licença <strong>sob consulta</strong>.
                      A AltGruas envia proposta com condições dedicadas.
                    </span>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-600">
                          Faixa <strong>{faixaAtual?.faixa}</strong> ({qtdNum} equipamento
                          {qtdNum > 1 ? 's' : ''})
                        </span>
                        <span className="font-mono">{brl(faixaAtual?.base || 0)}</span>
                      </div>
                      {marcaPropria && (
                        <div className="flex justify-between">
                          <span className="text-slate-600">Marca própria no portal</span>
                          <span className="font-mono">{brl(faixaAtual?.marca || 0)}</span>
                        </div>
                      )}
                      <div className="flex justify-between border-t border-slate-300 pt-1 font-black text-[#004A99]">
                        <span>Mensalidade</span>
                        <span className="font-mono">{brl(valorMensal)}/mês</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Setup de implantação (único)</span>
                        <span className="font-mono">{brl(SETUP)}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Personalização da Marca — só faz sentido com marca própria contratada */}
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  marcaPropria
                    ? 'bg-slate-50 border-slate-200/90'
                    : 'bg-slate-100/60 border-dashed border-slate-300 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#F48024]" />
                    Configuração da Marca
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {marcaPropria
                      ? 'Pode ser ajustado a qualquer momento'
                      : 'Incluído na licença de marca própria'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-slate-700">Nome de Exibição no App</Label>
                    <Input
                      value={brandNome}
                      onChange={(e) => setBrandNome(e.target.value)}
                      placeholder="Nome da sua marca"
                      className="text-xs h-9 rounded-xl bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-slate-700">URL da Logomarca (PNG/SVG)</Label>
                    <Input
                      value={brandLogoUrl}
                      onChange={(e) => setBrandLogoUrl(e.target.value)}
                      placeholder="https://.../logo.png"
                      className="text-xs h-9 rounded-xl bg-white"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-slate-700">Cor Primária do App</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={brandCor}
                        onChange={(e) => setBrandCor(e.target.value)}
                        className="h-9 w-12 rounded-lg border cursor-pointer bg-white"
                      />
                      <Input
                        value={brandCor}
                        onChange={(e) => setBrandCor(e.target.value)}
                        className="text-xs h-9 rounded-xl bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Pré-visualização do Topo */}
                <div className="pt-1">
                  <span className="text-[11px] font-bold text-slate-500 block mb-1">
                    Pré-visualização do Cabeçalho com sua Marca:
                  </span>
                  <div
                    className="p-3.5 rounded-2xl flex items-center gap-3 text-white shadow-inner"
                    style={{ backgroundColor: brandCor || '#0F4C5C' }}
                  >
                    {brandLogoUrl ? (
                      <img
                        src={brandLogoUrl}
                        alt="Logo"
                        className="h-8 max-w-[120px] object-contain rounded bg-white/90 p-1"
                        onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-black text-xs">
                        {(brandNome || empresaNome || 'M').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="font-black text-sm tracking-tight">
                        {brandNome || empresaNome || 'Sua Marca'}
                      </div>
                      <div className="text-[10px] text-white/80 font-medium">
                        Gestão de Frota, Gruas e Elevadores de Cremalheira
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-slate-700">Observações adicionais (opcional)</Label>
                <Textarea
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Informações sobre prazo, faturamento ou contatos financeiros..."
                  className="text-xs rounded-xl"
                  rows={2}
                />
              </div>

              {/* ==== PRAZO MÍNIMO DE CONTRATO (decisão 05/11/2026) ==== */}
              <div className="p-4 rounded-2xl border-2 border-amber-300 bg-amber-50 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CalendarClock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <strong className="block text-sm font-black text-amber-900">
                      Contrato com prazo mínimo de {PRAZO_MINIMO_MESES} meses
                    </strong>
                    <p className="text-xs text-amber-900/90 leading-relaxed font-medium">
                      A <strong>cobrança é mensal</strong> — em <strong>boleto</strong> ou{' '}
                      <strong>PIX</strong>, conforme sua escolha a cada ciclo — mas o{' '}
                      <strong>contrato tem vigência mínima de {PRAZO_MINIMO_MESES} meses</strong> a
                      contar da data de início.
                    </p>
                  </div>
                </div>

                <ul className="text-xs text-amber-900/90 space-y-1 pl-1 font-medium">
                  <li>
                    • Encerramento antes do fim do prazo: <strong>sem multa</strong>, com{' '}
                    <strong>aviso prévio de {AVISO_PREVIO_DIAS} dias</strong>.
                  </li>
                  <li>
                    • O <strong>setup de implantação de {brl(SETUP)} não é devolvido</strong> em
                    rescisão antecipada.
                  </li>
                  <li>
                    • Depois dos {PRAZO_MINIMO_MESES} meses, a renovação é livre e o encerramento
                    também.
                  </li>
                </ul>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aceitePrazoMinimo}
                    onChange={(e) => setAceitePrazoMinimo(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#004A99] shrink-0"
                  />
                  <span className="text-xs text-slate-800 font-semibold leading-relaxed">
                    Li e aceito o prazo mínimo de {PRAZO_MINIMO_MESES} meses, o aviso prévio de{' '}
                    {AVISO_PREVIO_DIAS} dias para rescisão sem multa e a não devolução do setup de
                    implantação.
                  </span>
                </label>
              </div>

              {/* Botão de Confirmação ÚNICO (regra de 1 CTA principal) */}
              <div className="pt-2">
                <Button
                  onClick={handleConfirmarAssinatura}
                  disabled={salvando || !aceitePrazoMinimo}
                  className="w-full bg-[#004A99] hover:bg-[#003875] text-white font-black text-sm h-12 rounded-2xl shadow-lg gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles className="w-4 h-4 text-[#F48024]" />
                  <span>
                    {salvando
                      ? 'Registrando assinatura...'
                      : faixaAtual
                        ? `Confirmar licença ${faixaAtual.faixa} · ${brl(valorMensal)}/mês + setup ${brl(SETUP)}`
                        : 'Confirmar licença'}
                  </span>
                </Button>
                {!aceitePrazoMinimo && (
                  <p className="text-[11px] text-slate-500 text-center mt-2 font-medium">
                    Marque o aceite do prazo mínimo para liberar a contratação.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          /* ETAPA 2: Assinatura Registrada — Instruções de Pagamento Manual / PIX */
          <div className="space-y-6">
            <Card className="border-2 border-emerald-500/40 bg-white shadow-md rounded-3xl overflow-hidden">
              <CardHeader className="bg-emerald-50/70 border-b border-emerald-100 p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg font-black text-slate-900">
                        Assinatura Registrada com Sucesso!
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-600">
                        Empresa licenciada: <strong>{assinaturaCriada.empresaNome}</strong>
                      </CardDescription>
                    </div>
                  </div>
                  <Badge
                    className={`font-black text-xs px-3 py-1 uppercase rounded-xl ${
                      assinaturaCriada.status === 'ativa'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-white'
                    }`}
                  >
                    Status: {assinaturaCriada.status}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-400 block uppercase">
                      Valor da Licença
                    </span>
                    <strong className="text-base font-black text-slate-900">
                      R$ {assinaturaCriada.valorMensal.toFixed(2).replace('.', ',')} / mês
                    </strong>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-400 block uppercase">
                      Data de Início
                    </span>
                    <strong className="text-base font-black text-slate-900">
                      {new Date(assinaturaCriada.dataInicio + 'T12:00:00').toLocaleDateString(
                        'pt-BR',
                      )}
                    </strong>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-400 block uppercase">
                      Vencimento do Ciclo
                    </span>
                    <strong className="text-base font-black text-[#004A99]">
                      {new Date(assinaturaCriada.dataVencimento + 'T12:00:00').toLocaleDateString(
                        'pt-BR',
                      )}
                    </strong>
                  </div>
                </div>

                {/* Dados de Pagamento Manual / PIX configurados */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-slate-50 border border-[#004A99]/20 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#F48024]" />
                      <strong className="text-sm font-black text-slate-900">
                        Pagamento mensal · Boleto ou PIX
                      </strong>
                    </div>
                    <Badge variant="outline" className="text-[10px] border-slate-300">
                      Cobrança mensal
                    </Badge>
                  </div>

                  <p className="text-xs text-slate-600">
                    A mensalidade de <strong>{brl(assinaturaCriada?.valorMensal || 0)}</strong> é
                    paga a cada ciclo, <strong>por boleto ou por PIX</strong>, direto à
                    administração da AltGruas. O contrato tem prazo mínimo de{' '}
                    <strong>
                      {assinaturaCriada?.prazoMinimoMeses || PRAZO_MINIMO_MESES} meses
                    </strong>
                    {assinaturaCriada?.dataFimMinimo && (
                      <>
                        {' '}
                        (até{' '}
                        <strong>
                          {new Date(
                            assinaturaCriada.dataFimMinimo + 'T12:00:00',
                          ).toLocaleDateString('pt-BR')}
                        </strong>
                        )
                      </>
                    )}
                    . Escolha a forma de pagamento deste ciclo:
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <strong className="block text-slate-900 font-bold mb-0.5">
                        Boleto bancário
                      </strong>
                      <span className="text-slate-600">
                        Emitido pela gestão comercial da AltGruas e enviado por e-mail ao
                        responsável. Vencimento em 5 dias úteis.
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <strong className="block text-slate-900 font-bold mb-0.5">PIX</strong>
                      <span className="text-slate-600">
                        Chave abaixo, pagamento imediato. Informe o comprovante para conciliação.
                      </span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-2">
                      <span className="text-slate-500 font-medium">Chave PIX (E-mail):</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">
                          {assinaturaCriada.chavePixAdmin || 'financeiro@altgruas.com.br'}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleCopiarChavePix}
                          className="h-7 px-2 text-xs font-bold text-[#004A99] hover:bg-blue-50"
                        >
                          <Copy className="w-3.5 h-3.5 mr-1" /> Copiar
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-2">
                      <span className="text-slate-500 font-medium">Titular da Conta:</span>
                      <span className="font-semibold text-slate-800">
                        {assinaturaCriada.titularPixAdmin ||
                          'AltGruas Equipamentos e Locações Ltda'}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="text-slate-500 font-medium">Instituição:</span>
                      <span className="font-semibold text-slate-800">
                        {assinaturaCriada.bancoPixAdmin || 'Banco do Brasil / Chave E-mail'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Formulário de Envio do Comprovante */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5 text-[#004A99]" />
                      Informar Comprovante de Pagamento
                    </strong>
                    {comprovanteEnviado && (
                      <Badge className="bg-emerald-100 text-emerald-800 border-none text-[10px]">
                        ✓ Comprovante registrado
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs text-slate-500">
                    Informe o código de autenticação, ID da transação ou o link do comprovante para
                    que o administrador aprove a renovação do seu ciclo.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-slate-700">Código / Autenticação do PIX</Label>
                      <Input
                        value={comprovanteId}
                        onChange={(e) => setComprovanteId(e.target.value)}
                        placeholder="Ex.: E12345678202611011234abc..."
                        className="text-xs h-9 rounded-xl font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-slate-700">
                        Link do Comprovante (opcional)
                      </Label>
                      <Input
                        value={comprovanteUrl}
                        onChange={(e) => setComprovanteUrl(e.target.value)}
                        placeholder="https://.../comprovante.pdf"
                        className="text-xs h-9 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button
                      onClick={handleEnviarComprovante}
                      disabled={enviandoComprovante || (!comprovanteId && !comprovanteUrl)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-10 px-4 rounded-xl gap-2 shadow-sm"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {enviandoComprovante ? 'Registrando...' : 'Registrar Comprovante'}
                      </span>
                    </Button>
                  </div>
                </div>

                {/* Ações / Navegação final */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <HelpCircle className="w-4 h-4 text-slate-400" />
                    <span>Dúvidas com a licença? Plantão AltGruas: (47) 99187-5750</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/whitelabel')}
                      className="text-xs rounded-xl font-bold border-slate-300"
                    >
                      Ver Painel de Marca
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => navigate('/')}
                      className="bg-[#004A99] hover:bg-[#003875] text-white text-xs rounded-xl font-bold"
                    >
                      Ir para o App
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Disclaimer NeRo */}
        <p className="text-[11px] text-slate-500 text-center pb-6">
          O AltGruas Control é um instrumento de apoio à rastreabilidade e à organização de
          controles conforme as diretrizes NR-18 e NR-35. Não emite conformidade nem aprova
          operações: a liberação do equipamento depende de avaliação e responsabilidade de
          profissional legalmente habilitado.
        </p>
      </div>
    </div>
  )
}
