import React, { useState, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  ClipboardList,
  PlusCircle,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Building2,
  Wrench,
  Camera,
  Upload,
  X,
  FileText,
  DollarSign,
  User,
  ShieldCheck,
  ChevronRight,
  Filter,
  Loader2,
  Info,
  Sparkles,
  ArrowRight,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import {
  TipoSolicitacaoServico,
  UrgenciaSolicitacao,
  TipoFluxoSolicitacao,
  SolicitacaoServico,
} from '@/types/prontuario'
import {
  TIPOS_SOLICITACAO_MAP,
  STATUS_SOLICITACAO_MAP,
  URGENCIA_MAP,
} from '@/data/contatoAltGruasData'
import { uploadArquivoSupabase } from '@/services/prontuarioService'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

export default function PortalSolicitacoes() {
  const { equipamentos, obras, construtoras, solicitacoes, adicionarSolicitacao } = useApp()
  const {
    profile,
    user,
    canSolicitarAtendimento,
    canSolicitarServico,
    canSolicitarCotacao,
    isAdmin,
  } = useAuth()
  const podeCriarSolicitacao = canSolicitarAtendimento || canSolicitarServico || canSolicitarCotacao

  const empresaId = profile?.clienteId || profile?.construtoraId

  // Construtora vinculada
  const construtoraVinculada = useMemo(() => {
    if (!empresaId) return null
    return construtoras.find((c) => c.id === empresaId) || null
  }, [construtoras, empresaId])

  // Obras da construtora
  const minhasObras = useMemo(() => {
    if (!empresaId) return obras
    return obras.filter((o) => o.construtoraId === empresaId || o.clienteId === empresaId)
  }, [obras, empresaId])

  const obrasIds = useMemo(() => new Set(minhasObras.map((o) => o.id)), [minhasObras])

  // Equipamentos da construtora (apenas daquela construtora / obras dela, do cadastro real)
  const meusEquipamentos = useMemo(() => {
    return equipamentos.filter(
      (eq) => obrasIds.has(eq.obraId) || (empresaId && eq.proprietarioClienteId === empresaId),
    )
  }, [equipamentos, obrasIds, empresaId])

  // Minhas solicitações (filtradas por construtora_id, cliente_id ou solicitante_id)
  const minhasSolicitacoes = useMemo(() => {
    return solicitacoes.filter((s) => {
      if (empresaId && (s.construtoraId === empresaId || s.clienteId === empresaId)) return true
      if (user?.id && s.solicitanteId === user.id) return true
      return false
    })
  }, [solicitacoes, empresaId, user?.id])

  // Estados do formulário de chamado de serviço
  const [formularioAberto, setFormularioAberto] = useState(false)
  const [tipo, setTipo] = useState<TipoSolicitacaoServico>('manutencao_corretiva')
  const [equipamentoId, setEquipamentoId] = useState<string>('')
  const [urgencia, setUrgencia] = useState<UrgenciaSolicitacao>('normal')
  const [tipoFluxo, setTipoFluxo] = useState<TipoFluxoSolicitacao>('ordem_servico')
  const [descricao, setDescricao] = useState('')
  const [fotoFile, setFotoFile] = useState<File | null>(null)
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  // Filtros na listagem
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [filtroUrgencia, setFiltroUrgencia] = useState<string>('todos')

  const fileInputRef = useRef<HTMLInputElement>(null)

  const solicitacoesFiltradas = useMemo(() => {
    return minhasSolicitacoes.filter((s) => {
      if (filtroStatus !== 'todos' && s.status !== filtroStatus) return false
      if (filtroUrgencia !== 'todos' && s.urgencia !== filtroUrgencia) return false
      return true
    })
  }, [minhasSolicitacoes, filtroStatus, filtroUrgencia])

  const handleFotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Selecione um arquivo de imagem válido (JPEG, PNG, WEBP).')
      return
    }
    setFotoFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      setFotoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleRemoverFoto = () => {
    setFotoFile(null)
    setFotoPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!descricao.trim()) {
      toast.error('Descreva o serviço solicitado com clareza.')
      return
    }

    setEnviando(true)
    try {
      let fotoUrlFinal: string | undefined = undefined

      if (fotoFile) {
        const { url, error: uploadErr } = await uploadArquivoSupabase(fotoFile, 'fotos')
        if (!uploadErr && url) {
          fotoUrlFinal = url
        }
      }

      const res = await adicionarSolicitacao({
        construtoraId: profile?.construtoraId || undefined,
        equipamentoId:
          equipamentoId && equipamentoId !== 'sem_equipamento' ? equipamentoId : undefined,
        tipo,
        descricao: descricao.trim(),
        fotoUrl: fotoUrlFinal,
        urgencia,
        tipoFluxo,
        solicitanteNome: profile?.nome || user?.email?.split('@')[0] || 'Usuário Construtora',
        solicitanteEmail: profile?.email || user?.email || undefined,
      })

      if (res.error) {
        toast.error('Erro ao enviar solicitação. Tente novamente.')
        return
      }

      toast.success(
        tipoFluxo === 'orcamento'
          ? 'Abertura de Orçamento enviada com sucesso!'
          : 'Solicitação de Serviço enviada com sucesso!',
        {
          description: 'A equipe técnica AltGruas foi notificada e já pode analisar o pedido.',
        },
      )

      // Limpar formulário
      setDescricao('')
      setEquipamentoId('')
      setFotoFile(null)
      setFotoPreview(null)
      setUrgencia('normal')
      setTipo('manutencao_corretiva')
      setTipoFluxo('ordem_servico')
      setFormularioAberto(false)
    } catch (err: any) {
      toast.error('Falha ao processar solicitação.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* CABEÇALHO DA SEÇÃO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] text-xs font-bold tracking-wide uppercase mb-1">
            <ClipboardList className="w-3.5 h-3.5 text-[#FF8C42]" />
            Portal da Construtora
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-[#0F4C5C] tracking-tight">
            Solicitações de Serviço & Atendimento
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            Acompanhe aqui as ordens de serviço e as solicitações de orçamento das suas obras, com
            status em tempo real.
          </p>
        </div>

        {podeCriarSolicitacao && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 self-start sm:self-auto">
            <Link to="/portal/orcamento">
              <Button className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold text-xs h-10 px-4 rounded-xl shadow-md flex items-center gap-2 w-full min-h-[44px]">
                <Sparkles className="w-4 h-4" /> Solicitar orçamento
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => setFormularioAberto(!formularioAberto)}
              className="text-xs h-10 px-4 rounded-xl flex items-center gap-2 w-full min-h-[44px]"
            >
              {formularioAberto ? (
                <>
                  <X className="w-4 h-4" /> Fechar
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" /> Abrir chamado de serviço
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      {/* ACESSO AO ORÇAMENTO DE EQUIPAMENTOS (wizard) — substitui o bloco de
          opções de contato: o pedido do cliente entra direto no sistema. */}
      <Card className="border-2 border-[#FF8C42]/40 bg-gradient-to-r from-orange-50/90 via-amber-50/50 to-white shadow-sm rounded-3xl overflow-hidden">
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="bg-orange-100/80 text-orange-800 border-orange-300 font-semibold text-[11px] px-2 py-0.5 flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-orange-600" />
                  Área Comercial AltGruas
                </Badge>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#0D3B45] tracking-tight leading-snug">
                Precisa comprar, ampliar ou renovar frota de gruas e elevadores?
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Monte a solicitação de orçamento pelo próprio portal, informando as características
                da sua obra. O pedido vai direto para o time comercial e a resposta aparece aqui.
              </p>
            </div>

            <div className="shrink-0">
              <Link to="/portal/orcamento">
                <Button className="bg-[#FF8C42] hover:bg-[#E6782E] text-white shadow-sm font-bold text-xs sm:text-sm px-5 h-10 sm:h-11 flex items-center gap-2 group min-h-[44px]">
                  Solicitar orçamento
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-orange-200/60 text-[11px] text-slate-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Retorno do comercial: {CONTATO_FIXO_ALTGRUAS.horarioAtendimento}
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-[#0D3B45]">
              <AlertTriangle className="w-3.5 h-3.5 text-[#EA6A1E]" />
              Urgência ou quebra em canteiro? Ligue: {CONTATO_FIXO_ALTGRUAS.telefoneFormatado}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* FORMULÁRIO DE CHAMADO DE SERVIÇO (QUANDO ABERTO E PERMITIDO)
          A cotação comercial saiu daqui: agora tem tela própria em /portal/orcamento. */}
      {podeCriarSolicitacao && formularioAberto && (
        <Card className="border-2 border-[#FF8C42]/40 shadow-xl rounded-3xl overflow-hidden bg-white animate-in fade-in slide-in-from-top-4 duration-300">
          <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 border-b border-orange-100 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF8C42] text-white flex items-center justify-center shadow-md shadow-[#FF8C42]/30">
                  <PlusCircle className="w-6 h-6" />
                </div>
                <div>
                  <CardTitle className="text-lg font-black text-[#0D3B45]">
                    Formulário de Solicitação de Serviço
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-600">
                    Preencha os detalhes da sua necessidade operacional ou solicitação de orçamento
                  </CardDescription>
                </div>
              </div>

              <Badge
                variant="outline"
                className="bg-white border-orange-200 text-orange-800 font-bold text-xs"
              >
                Envio Imediato
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Seleção do Tipo de Fluxo: Ordem de Serviço vs Orçamento (Decisão 1: sem contrato vira Orçamento) */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <Label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Classificação da Solicitação (Contrato ou Orçamento)
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(canSolicitarServico || canSolicitarAtendimento) && (
                    <label
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        tipoFluxo === 'ordem_servico'
                          ? 'border-[#0F4C5C] bg-[#0F4C5C]/5 text-[#0F4C5C] ring-2 ring-[#0F4C5C]/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="tipoFluxo"
                        value="ordem_servico"
                        checked={tipoFluxo === 'ordem_servico'}
                        onChange={() => setTipoFluxo('ordem_servico')}
                        className="mt-1 text-[#0F4C5C] focus:ring-[#0F4C5C]"
                      />
                      <div>
                        <p className="text-xs font-bold">
                          Ordem de Serviço (Equipamento Contratado)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Para manutenções e intervenções já amparadas pelo contrato de
                          locação/manutenção AltGruas.
                        </p>
                      </div>
                    </label>
                  )}

                  {(canSolicitarCotacao || isAdmin) && (
                    <label
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        tipoFluxo === 'orcamento'
                          ? 'border-[#FF8C42] bg-orange-50 text-orange-950 ring-2 ring-[#FF8C42]/20'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="tipoFluxo"
                        value="orcamento"
                        checked={tipoFluxo === 'orcamento'}
                        onChange={() => setTipoFluxo('orcamento')}
                        className="mt-1 text-[#FF8C42] focus:ring-[#FF8C42]"
                      />
                      <div>
                        <p className="text-xs font-bold flex items-center gap-1.5 text-amber-900">
                          <DollarSign className="w-3.5 h-3.5 text-[#FF8C42]" />
                          Abertura de Orçamento / Cotação
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Para serviços avulsos, novas demandas ou construtoras sem contrato prévio
                          de manutenção.
                        </p>
                      </div>
                    </label>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Tipo de Serviço */}
                <div className="space-y-1.5">
                  <Label htmlFor="tipo" className="text-xs font-bold text-slate-700">
                    Tipo de Serviço *
                  </Label>
                  <Select
                    value={tipo}
                    onValueChange={(val) => setTipo(val as TipoSolicitacaoServico)}
                  >
                    <SelectTrigger id="tipo" className="h-11 text-xs">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(TIPOS_SOLICITACAO_MAP).map(([key, info]) => (
                        <SelectItem key={key} value={key} className="text-xs py-2">
                          <span className="font-bold text-slate-900">{info.label}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-slate-500">
                    {TIPOS_SOLICITACAO_MAP[tipo]?.descricao}
                  </p>
                </div>

                {/* Equipamento Vinculado (Dropdown apenas dos equipamentos da construtora real) */}
                <div className="space-y-1.5">
                  <Label htmlFor="equipamento" className="text-xs font-bold text-slate-700">
                    Equipamento no Canteiro
                  </Label>
                  <Select value={equipamentoId} onValueChange={setEquipamentoId}>
                    <SelectTrigger id="equipamento" className="h-11 text-xs">
                      <SelectValue placeholder="Selecione o equipamento" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sem_equipamento" className="text-xs">
                        Outro equipamento / Não vinculado
                      </SelectItem>
                      {meusEquipamentos.map((eq) => {
                        const obra = obras.find((o) => o.id === eq.obraId)
                        return (
                          <SelectItem key={eq.id} value={eq.id} className="text-xs py-2">
                            <span className="font-bold">
                              {eq.fabricante} {eq.modelo}
                            </span>
                            <span className="text-slate-500 ml-1.5 font-mono">
                              (Série: {eq.numeroSerie})
                            </span>
                            {obra && (
                              <span className="text-[#FF8C42] ml-1.5 text-[11px]">
                                · {obra.nome}
                              </span>
                            )}
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-slate-500">
                    {meusEquipamentos.length > 0
                      ? `${meusEquipamentos.length} equipamento(s) cadastrado(s) nas suas obras.`
                      : 'Nenhum equipamento cadastrado ainda.'}
                  </p>
                </div>

                {/* Grau de Urgência */}
                <div className="space-y-1.5">
                  <Label htmlFor="urgencia" className="text-xs font-bold text-slate-700">
                    Grau de Urgência *
                  </Label>
                  <Select
                    value={urgencia}
                    onValueChange={(val) => setUrgencia(val as UrgenciaSolicitacao)}
                  >
                    <SelectTrigger
                      id="urgencia"
                      className={`h-11 text-xs font-bold ${
                        urgencia === 'urgente' ? 'border-rose-400 bg-rose-50 text-rose-800' : ''
                      }`}
                    >
                      <SelectValue placeholder="Selecione a urgência" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baixa" className="text-xs">
                        Baixa (Programação regular)
                      </SelectItem>
                      <SelectItem value="normal" className="text-xs">
                        Normal (Atendimento padrão)
                      </SelectItem>
                      <SelectItem value="urgente" className="text-xs font-bold text-rose-700">
                        🚨 Urgente (Risco de parada de obra)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {urgencia === 'urgente' && (
                    <p className="text-[11px] text-rose-600 font-semibold animate-pulse">
                      Para urgências críticas, recomendamos também contato telefônico ou WhatsApp no
                      plantão.
                    </p>
                  )}
                </div>
              </div>

              {/* Descrição detalhada */}
              <div className="space-y-1.5">
                <Label htmlFor="descricao" className="text-xs font-bold text-slate-700">
                  Descrição Detalhada da Solicitação *
                </Label>
                <Textarea
                  id="descricao"
                  rows={4}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Descreva o que está acontecendo: ruído anormal, mensagem de erro no inversor, necessidade de acréscimo de torre, vazamento hidráulico, etc."
                  className="text-xs resize-none focus:ring-[#0F4C5C]"
                  required
                />
              </div>

              {/* Foto Opcional (Upload storage) */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-slate-700">
                  Foto Opcional do Equipamento / Problema
                </Label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFotoChange}
                    className="hidden"
                    id="foto-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-bold h-11 border-dashed border-slate-300 hover:border-[#FF8C42] hover:bg-orange-50/50 flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4 text-[#FF8C42]" />
                    <span>{fotoFile ? 'Substituir Foto' : 'Tirar Foto ou Anexar'}</span>
                  </Button>

                  {fotoPreview && (
                    <div className="relative inline-block border-2 border-slate-200 rounded-2xl overflow-hidden p-1 bg-white shadow-sm">
                      <img
                        src={fotoPreview}
                        alt="Prévia da foto"
                        className="w-24 h-24 object-cover rounded-xl"
                      />
                      <button
                        type="button"
                        onClick={handleRemoverFoto}
                        className="absolute -top-1 -right-1 bg-rose-600 text-white rounded-full p-1 shadow hover:bg-rose-700 transition-colors"
                        title="Remover foto"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {!fotoPreview && (
                    <span className="text-[11px] text-slate-500">
                      Anexe imagens de componentes, placas ou códigos de falha para agilizar o
                      diagnóstico.
                    </span>
                  )}
                </div>
              </div>

              {/* Botões de Ação */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setFormularioAberto(false)}
                  disabled={enviando}
                  className="text-xs font-semibold h-11 px-4 min-h-[48px]"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={enviando}
                  className="bg-[#0F4C5C] hover:bg-[#124955] text-white font-bold text-xs h-11 px-6 rounded-xl shadow-md flex items-center gap-2 min-h-[48px]"
                >
                  {enviando ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#FF8C42]" />
                      <span>Enviando solicitação...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 text-[#FF8C42]" />
                      <span>Enviar Solicitação à AltGruas</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* SEÇÃO DE ACOMPANHAMENTO: LISTA DE SOLICITAÇÕES DA CONSTRUTORA */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#FF8C42]" />
              Acompanhamento de Solicitações
            </h3>
            <p className="text-xs text-slate-500">
              Histórico e evolução das ordens e orçamentos abertos para as suas obras
            </p>
          </div>

          {/* Filtros rápidos */}
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger className="h-9 text-xs w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="recebida">Recebida</SelectItem>
                <SelectItem value="agendada">Agendada</SelectItem>
                <SelectItem value="em_execucao">Em Execução</SelectItem>
                <SelectItem value="concluida">Concluída</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filtroUrgencia} onValueChange={setFiltroUrgencia}>
              <SelectTrigger className="h-9 text-xs w-32">
                <SelectValue placeholder="Urgência" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todas urgências</SelectItem>
                <SelectItem value="baixa">Baixa</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="urgente">🚨 Urgente</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* LISTAGEM DAS SOLICITAÇÕES */}
        {solicitacoesFiltradas.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mx-auto">
              <ClipboardList className="w-6 h-6 text-[#FF8C42]" />
            </div>
            <h4 className="text-base font-bold text-slate-800">Nenhuma solicitação encontrada</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {minhasSolicitacoes.length === 0
                ? podeCriarSolicitacao
                  ? 'Sua construtora ainda não enviou solicitações de serviço. Clique no botão "Nova Solicitação" acima para programar intervenções ou orçamentos.'
                  : 'Sua construtora não possui solicitações registradas no momento. A criação de novas ordens é restrita aos responsáveis pela gestão técnica e contratual da obra.'
                : 'Nenhuma solicitação atende aos filtros selecionados acima.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {solicitacoesFiltradas.map((sol) => {
              const tipoInfo = TIPOS_SOLICITACAO_MAP[sol.tipo] || {
                label: sol.tipo,
                badgeColor: 'bg-slate-100 text-slate-700',
              }
              const statusInfo = STATUS_SOLICITACAO_MAP[sol.status] || {
                label: sol.status,
                cor: 'bg-slate-100 text-slate-700',
              }
              const urgenciaInfo = URGENCIA_MAP[sol.urgencia] || {
                label: sol.urgencia,
                badge: 'bg-slate-100 text-slate-700',
              }

              const isUrgente = sol.urgencia === 'urgente'

              return (
                <Card
                  key={sol.id}
                  className={`border shadow-sm rounded-3xl overflow-hidden transition-all bg-white ${
                    isUrgente
                      ? 'border-rose-300 ring-2 ring-rose-200/60 shadow-rose-100/50'
                      : 'border-slate-200/90 hover:shadow-md'
                  }`}
                >
                  <CardHeader className="p-5 md:px-7 md:py-4 bg-slate-50/70 border-b border-slate-100">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Badge className={`${tipoInfo.badgeColor} text-xs font-bold`}>
                          {tipoInfo.label}
                        </Badge>

                        {sol.tipoFluxo === 'orcamento' ? (
                          <Badge className="bg-amber-100 text-amber-900 border-amber-300 font-bold text-xs">
                            Orçamento
                          </Badge>
                        ) : (
                          <Badge className="bg-slate-100 text-slate-700 border-slate-300 font-semibold text-xs">
                            Ordem de Serviço
                          </Badge>
                        )}

                        <Badge className={`${urgenciaInfo.badge} text-xs uppercase`}>
                          {urgenciaInfo.label}
                        </Badge>
                      </div>

                      <div className="text-xs text-slate-500 flex items-center gap-1.5 self-start sm:self-auto">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Aberta em {new Date(sol.recebidaEm).toLocaleString('pt-BR')}</span>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-5 md:p-7 space-y-6">
                    {/* Equipamento e Obra Vinculados */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Equipamento
                        </span>
                        <p className="font-bold text-slate-800 text-sm mt-0.5">
                          {sol.equipamentoModelo || 'Equipamento não especificado'}
                        </p>
                        {sol.equipamentoSerie && (
                          <p className="font-mono text-[11px] text-slate-500">
                            Série: {sol.equipamentoSerie}
                          </p>
                        )}
                      </div>

                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Obra / Canteiro
                        </span>
                        <p className="font-semibold text-slate-800 text-sm mt-0.5">
                          {sol.obraNome || construtoraVinculada?.nome || '—'}
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Solicitante
                        </span>
                        <p className="font-semibold text-slate-800 mt-0.5">
                          {sol.solicitanteNome || 'Usuário'}
                        </p>
                        {sol.solicitanteEmail && (
                          <p className="text-[11px] text-slate-500 truncate">
                            {sol.solicitanteEmail}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Descrição e Foto */}
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Descrição da Solicitação
                      </span>
                      <p className="text-xs md:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap bg-white p-4 rounded-2xl border border-slate-200">
                        {sol.descricao}
                      </p>

                      {sol.fotoUrl && (
                        <div className="pt-2">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                            Foto Anexada:
                          </span>
                          <a
                            href={sol.fotoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block relative rounded-2xl overflow-hidden border-2 border-slate-200 hover:border-[#FF8C42] transition-colors group"
                          >
                            <img
                              src={sol.fotoUrl}
                              alt="Anexo da solicitação"
                              className="w-32 h-32 object-cover group-hover:scale-105 transition-transform"
                            />
                            <span className="absolute inset-0 bg-black/30 flex items-center justify-center text-white text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                              Ampliar foto
                            </span>
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Resposta de Orçamento (se houver, para clientes sem contrato) */}
                    {(sol.respostaOrcamento || sol.valorOrcamento !== undefined) && (
                      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-amber-950 uppercase tracking-wider flex items-center gap-1.5">
                            <DollarSign className="w-4 h-4 text-[#FF8C42]" />
                            Resposta & Proposta de Orçamento da AltGruas
                          </span>
                          {sol.valorOrcamento !== undefined && (
                            <span className="text-sm font-black text-amber-900 bg-amber-200/80 px-2.5 py-0.5 rounded-lg">
                              R${' '}
                              {sol.valorOrcamento.toLocaleString('pt-BR', {
                                minimumFractionDigits: 2,
                              })}
                            </span>
                          )}
                        </div>
                        {sol.respostaOrcamento && (
                          <p className="text-xs text-amber-900 leading-relaxed whitespace-pre-wrap">
                            {sol.respostaOrcamento}
                          </p>
                        )}
                      </div>
                    )}

                    {/* ESTEIRA DE STATUS: recebida → agendada → em execução → concluída */}
                    <div className="pt-4 border-t border-slate-100 space-y-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                        Evolução do Atendimento (Rastreabilidade em Tempo Real)
                      </span>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
                        {/* 1. Recebida */}
                        <div
                          className={`p-3 rounded-2xl border text-xs space-y-1 transition-all ${
                            sol.status === 'recebida'
                              ? 'border-[#0F4C5C] bg-[#0F4C5C]/10 text-[#0F4C5C] ring-2 ring-[#0F4C5C]/20'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>1. Recebida</span>
                          </div>
                          <p className="text-[10px] text-slate-500">
                            {new Date(sol.recebidaEm).toLocaleDateString('pt-BR')} às{' '}
                            {new Date(sol.recebidaEm).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>

                        {/* 2. Agendada */}
                        <div
                          className={`p-3 rounded-2xl border text-xs space-y-1 transition-all ${
                            sol.status === 'agendada'
                              ? 'border-blue-500 bg-blue-50 text-blue-900 ring-2 ring-blue-300'
                              : sol.agendadaEm
                                ? 'border-slate-200 bg-slate-50 text-slate-600'
                                : 'border-dashed border-slate-200 bg-white/50 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold">
                            {sol.agendadaEm ? (
                              <CheckCircle2 className="w-4 h-4 text-blue-600" />
                            ) : (
                              <Clock className="w-4 h-4 text-slate-300" />
                            )}
                            <span>2. Agendada</span>
                          </div>
                          <p className="text-[10px] text-slate-500">
                            {sol.agendadaEm
                              ? `${new Date(sol.agendadaEm).toLocaleDateString('pt-BR')} às ${new Date(
                                  sol.agendadaEm,
                                ).toLocaleTimeString('pt-BR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}`
                              : 'Aguardando agendamento'}
                          </p>
                        </div>

                        {/* 3. Em Execução */}
                        <div
                          className={`p-3 rounded-2xl border text-xs space-y-1 transition-all ${
                            sol.status === 'em_execucao'
                              ? 'border-amber-500 bg-amber-50 text-amber-950 ring-2 ring-amber-300 animate-pulse'
                              : sol.emExecucaoEm
                                ? 'border-slate-200 bg-slate-50 text-slate-600'
                                : 'border-dashed border-slate-200 bg-white/50 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold">
                            {sol.emExecucaoEm ? (
                              <Wrench className="w-4 h-4 text-amber-600" />
                            ) : (
                              <Clock className="w-4 h-4 text-slate-300" />
                            )}
                            <span>3. Em Execução</span>
                          </div>
                          <p className="text-[10px] text-slate-500">
                            {sol.emExecucaoEm
                              ? `${new Date(sol.emExecucaoEm).toLocaleDateString('pt-BR')} às ${new Date(
                                  sol.emExecucaoEm,
                                ).toLocaleTimeString('pt-BR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}`
                              : 'Equipe a caminho/início'}
                          </p>
                        </div>

                        {/* 4. Concluída */}
                        <div
                          className={`p-3 rounded-2xl border text-xs space-y-1 transition-all ${
                            sol.status === 'concluida'
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-300'
                              : 'border-dashed border-slate-200 bg-white/50 text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold">
                            {sol.status === 'concluida' ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Clock className="w-4 h-4 text-slate-300" />
                            )}
                            <span>4. Concluída</span>
                          </div>
                          <p className="text-[10px] text-slate-500">
                            {sol.concluidaEm
                              ? `${new Date(sol.concluidaEm).toLocaleDateString('pt-BR')} às ${new Date(
                                  sol.concluidaEm,
                                ).toLocaleTimeString('pt-BR', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}`
                              : 'Finalização do serviço'}
                          </p>
                        </div>
                      </div>

                      {sol.atualizadoPorNome && (
                        <p className="text-[11px] text-slate-400 text-right">
                          Última atualização por: <strong>{sol.atualizadoPorNome}</strong>
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      <DisclaimerConformidade variant="box" />
    </div>
  )
}
