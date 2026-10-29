import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  Wrench,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ModalTutorialOrcamento } from '@/components/ModalTutorialOrcamento'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import {
  getGruaBindingRule,
  resolveGruaCapacities,
  validateGruaCapacities,
} from '@/utils/gruaRules'
import type {
  CabineElevador,
  CategoriaSegurancaElevador,
  EquipamentoCotacao,
  EspecificacaoTecnicaCotacao,
  ModeloEstruturalGrua,
  OpcionaisCotacao,
  ServicosCotacao,
} from '@/types/cotacao'
import { descreverEspecificacaoTecnica } from '@/types/cotacao'

/**
 * Wizard de solicitação de orçamento do portal da construtora.
 *
 * Substitui o antigo bloco de contatos/opções de contato: o cliente descreve a
 * necessidade em 4 etapas e o pedido é gravado como cotação comercial no banco
 * do AltGruas Control (não vai por WhatsApp nem por e-mail — o comercial é
 * notificado pelo próprio sistema).
 *
 * Origem do desenho: projeto "Portal de Orçamentos e Propostas", adaptado ao
 * visual e ao modelo de dados do Control.
 */

const OPCOES_LANCA = [9, 12, 15, 24, 30, 36, 42, 50]
const OPCOES_ALTURA_ELEVACAO = [100, 150]
const OPCOES_CAPACIDADE_ELEVADOR = [1500, 2000]
const OPCOES_CAT: CategoriaSegurancaElevador[] = ['CAT 3', 'CAT 4']

const PASSOS = [
  { numero: 1, titulo: 'Equipamento', descricao: 'O que você precisa' },
  { numero: 2, titulo: 'Contato e obra', descricao: 'Quem solicita' },
  { numero: 3, titulo: 'Serviços', descricao: 'O que entra junto' },
  { numero: 4, titulo: 'Revisão', descricao: 'Conferir e enviar' },
]

export default function PortalOrcamento() {
  const navigate = useNavigate()
  const { construtoras, adicionarSolicitacao } = useApp()
  const { profile, user, canSolicitarCotacao } = useAuth()

  const construtoraUsuario = construtoras.find((c) => c.id === profile?.construtoraId)
  const construtoraNome =
    profile?.construtoraNome || construtoraUsuario?.nome || 'Construtora Parceira'

  const [passo, setPasso] = useState(1)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [tutorialAberto, setTutorialAberto] = useState(false)

  // ---------------- Estado do formulário -------------------------------------
  const [equipamento, setEquipamento] = useState<EquipamentoCotacao>('grua')

  // Grua
  const [modeloEstrutural, setModeloEstrutural] = useState<ModeloEstruturalGrua>('ascensional')
  const [lancaM, setLancaM] = useState(30)
  const [pontaT, setPontaT] = useState(1.0)
  const [capacidadeTotalT, setCapacidadeTotalT] = useState(2.5)
  const [alturaElevacaoM, setAlturaElevacaoM] = useState(100)

  // Elevador
  const [cabine, setCabine] = useState<CabineElevador>('simples')
  const [capacidadeKg, setCapacidadeKg] = useState(1500)
  const [torreM, setTorreM] = useState(60)
  const [paradas, setParadas] = useState(20)
  const [categoriaSeguranca, setCategoriaSeguranca] = useState<CategoriaSegurancaElevador>('CAT 3')

  // Referência de equipamento (opcional)
  const [marcaReferencia, setMarcaReferencia] = useState('')
  const [modeloReferencia, setModeloReferencia] = useState('')

  // Contato e obra
  const [nomeContato, setNomeContato] = useState(profile?.nome || '')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState(user?.email || '')
  const [obra, setObra] = useState('')
  const [cidade, setCidade] = useState('')

  // Serviços e opcionais
  const [servicos, setServicos] = useState<ServicosCotacao>({
    montagemDesmontagem: true,
    ascensaoProgramada: true,
    preventivaMensal: true,
    corretivaSobDemanda: false,
  })
  const [opcionais, setOpcionais] = useState<OpcionaisCotacao>({
    base: false,
    cabine: false,
    controleRemoto: false,
    controleReserva: false,
    iluminacao: false,
    suporteMarca: false,
  })
  const [financiamento, setFinanciamento] = useState(false)
  const [observacoes, setObservacoes] = useState('')

  // ---------------- Regra de amarração lança x ponta -------------------------
  const regraAtiva = getGruaBindingRule(lancaM)

  const opcoesPonta = regraAtiva.isBound ? regraAtiva.allowedPonta : [0.8, 1.0, 2.0, 3.0]

  const alterarLanca = (novo: number) => {
    const resolvido = resolveGruaCapacities(novo, pontaT, capacidadeTotalT)
    setLancaM(novo)
    setPontaT(resolvido.ponta)
    setCapacidadeTotalT(resolvido.capMax)
  }

  const alterarPonta = (nova: number) => {
    setPontaT(nova)
    if (regraAtiva.isBound) {
      setCapacidadeTotalT(regraAtiva.calculateTotal(nova))
    }
  }

  const kg = (t: number) => Math.round(t * 1000).toLocaleString('pt-BR')

  // ---------------- Navegação entre passos ----------------------------------
  const irPara = (destino: number) => {
    setErro(null)
    setPasso(destino)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const validarPasso1 = (): string | null => {
    if (equipamento === 'grua') {
      const erroRegra = validateGruaCapacities(lancaM, pontaT, capacidadeTotalT)
      if (erroRegra) return erroRegra
      if (!alturaElevacaoM || alturaElevacaoM <= 0) {
        return 'Informe a altura de elevação sob o moitão.'
      }
      return null
    }
    if (!capacidadeKg || capacidadeKg <= 0) return 'Informe a capacidade de carga do elevador.'
    if (!torreM || torreM <= 0) return 'Informe a metragem da torre.'
    if (!paradas || paradas <= 0) return 'Informe o número de paradas previstas.'
    return null
  }

  const validarPasso2 = (): string | null => {
    if (!nomeContato.trim()) return 'Informe o nome do responsável pelo contato.'
    if (!telefone.trim()) return 'Informe um telefone ou WhatsApp para retorno.'
    return null
  }

  const avancar = () => {
    const mensagem = passo === 1 ? validarPasso1() : passo === 2 ? validarPasso2() : null
    if (mensagem) {
      setErro(mensagem)
      return
    }
    irPara(passo + 1)
  }

  // ---------------- Montagem do payload -------------------------------------
  const especificacao = useMemo<EspecificacaoTecnicaCotacao>(() => {
    const base: EspecificacaoTecnicaCotacao = {
      equipamento,
      servicos,
      opcionais,
      financiamento,
    }

    if (equipamento === 'grua') {
      base.grua = {
        modeloEstrutural,
        lancaM,
        pontaT,
        capacidadeTotalT,
        alturaElevacaoM,
        marcaReferencia: marcaReferencia.trim() || undefined,
        modeloReferencia: modeloReferencia.trim() || undefined,
      }
    } else {
      base.elevador = {
        cabine,
        capacidadeKg,
        torreM,
        paradas,
        categoriaSeguranca,
        marcaReferencia: marcaReferencia.trim() || undefined,
        modeloReferencia: modeloReferencia.trim() || undefined,
      }
    }

    return base
  }, [
    equipamento,
    modeloEstrutural,
    lancaM,
    pontaT,
    capacidadeTotalT,
    alturaElevacaoM,
    cabine,
    capacidadeKg,
    torreM,
    paradas,
    categoriaSeguranca,
    marcaReferencia,
    modeloReferencia,
    servicos,
    opcionais,
    financiamento,
  ])

  /** Resumo legível — vai para a descrição da solicitação e para o e-mail interno. */
  const montarResumo = (): string => {
    const linhas = descreverEspecificacaoTecnica(especificacao)
    const corpo = linhas.map((l) => `• ${l.rotulo}: ${l.valor}`).join('\n')
    const obs = observacoes.trim() ? `\n\nObservações do cliente:\n${observacoes.trim()}` : ''
    return `SOLICITAÇÃO DE ORÇAMENTO — WIZARD DO PORTAL\n\n${corpo}${obs}`
  }

  const interesseComercial = useMemo(() => {
    if (equipamento === 'grua') {
      return modeloEstrutural === 'ascensional'
        ? 'Grua ascensional (interna ao poço/vãos)'
        : 'Grua de torre fixa externa'
    }
    return 'Elevador de cremalheira'
  }, [equipamento, modeloEstrutural])

  const enviar = async () => {
    setErro(null)
    setEnviando(true)
    try {
      const res = await adicionarSolicitacao({
        construtoraId: profile?.construtoraId || undefined,
        tipo: 'cotacao_comercial',
        tipoFluxo: 'cotacao_comercial',
        urgencia: 'normal',
        origem: 'portal_cotacao_wizard',
        contatoTelefone: telefone.trim(),
        interesseComercial,
        descricao: montarResumo(),
        especificacaoTecnica: { ...especificacao, resumo: montarResumo() },
        solicitanteNome: nomeContato.trim(),
        solicitanteEmail: email.trim() || undefined,
      })

      if (res?.error || !res?.solicitacao) {
        setErro(
          'Não foi possível registrar sua solicitação agora. Tente novamente em instantes — se persistir, fale com o plantão AltGruas.',
        )
        return
      }

      setEnviado(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setErro('Falha de comunicação ao enviar a solicitação. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  // ---------------- Bloqueio de permissão -----------------------------------
  if (!canSolicitarCotacao) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Card className="border-2 border-slate-200 rounded-3xl">
          <CardContent className="p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-black text-[#0D3B45]">Solicitação de orçamento restrita</h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              A abertura de cotação comercial é feita pelo representante legal da construtora. Fale
              com o responsável da sua empresa para solicitar o orçamento.
            </p>
            <Button variant="outline" onClick={() => navigate('/portal')} className="mt-2">
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Voltar ao portal
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ---------------- Tela de sucesso ----------------------------------------
  if (enviado) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Card className="border-2 border-emerald-200 rounded-3xl overflow-hidden">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h2 className="text-xl font-black text-[#0D3B45]">
                Solicitação de orçamento enviada
              </h2>
              <p className="text-sm text-slate-600 max-w-lg mx-auto mt-2 leading-relaxed">
                Seu pedido foi registrado no AltGruas Control e a equipe comercial já foi avisada. A
                resposta com valor e proposta aparece aqui no portal, na tela de Solicitações.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left max-w-lg mx-auto text-xs space-y-1.5 text-slate-600">
              <p className="font-semibold text-slate-800 text-sm">Resumo do pedido</p>
              {descreverEspecificacaoTecnica(especificacao).map((linha) => (
                <p key={linha.rotulo}>
                  <span className="font-medium text-slate-700">{linha.rotulo}:</span> {linha.valor}
                </p>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
              <Button
                onClick={() => navigate('/portal/solicitacoes')}
                className="bg-[#0D3B45] hover:bg-[#0D3B45]/90 text-white"
              >
                Ver minhas solicitações
              </Button>
              <Button variant="outline" onClick={() => navigate('/portal')}>
                Voltar ao portal
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ---------------- Render -------------------------------------------------
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] text-xs font-bold tracking-wide uppercase mb-1">
            <Sparkles className="w-3.5 h-3.5 text-[#FF8C42]" />
            Área Comercial · Portal da Construtora
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-[#0F4C5C] tracking-tight">
            Solicitar orçamento de equipamentos
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            Descreva a necessidade da sua obra em quatro etapas. O pedido vai direto para o time
            comercial da AltGruas.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => setTutorialAberto(true)}
            className="text-xs font-bold border-slate-300 text-slate-700 hover:bg-slate-100 gap-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#FF8C42]" />
            <span>Como Funciona o Orçamento</span>
          </Button>

          <Button variant="outline" onClick={() => navigate('/portal')}>
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Voltar
          </Button>
        </div>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {PASSOS.map((p) => {
          const ativo = passo === p.numero
          const concluido = passo > p.numero
          return (
            <div
              key={p.numero}
              className={`rounded-2xl border p-3 transition-all ${
                ativo
                  ? 'border-[#FF8C42] bg-orange-50/70 ring-1 ring-[#FF8C42]/30'
                  : concluido
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black ${
                    concluido
                      ? 'bg-emerald-500 text-white'
                      : ativo
                        ? 'bg-[#FF8C42] text-white'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {concluido ? <Check className="w-3.5 h-3.5" /> : p.numero}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold truncate ${
                      ativo ? 'text-[#0D3B45]' : 'text-slate-700'
                    }`}
                  >
                    {p.titulo}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">{p.descricao}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {erro && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 font-medium">
          {erro}
        </div>
      )}

      {/* Modal Tutorial do Orçamento */}
      <ModalTutorialOrcamento open={tutorialAberto} onOpenChange={setTutorialAberto} />

      {/* PASSO 1 — Equipamento */}
      {passo === 1 && (
        <Card className="border-2 border-slate-200 rounded-3xl overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 p-5">
            <CardTitle className="text-base font-black text-[#0D3B45] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#FF8C42]" /> Tipo de equipamento e especificação
            </CardTitle>
            <CardDescription className="text-xs text-slate-600">
              Escolha o equipamento e informe as características da sua obra.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 md:p-6 space-y-5">
            {/* Tipo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    id: 'grua' as EquipamentoCotacao,
                    titulo: 'Grua de torre',
                    desc: 'Movimentação horizontal e vertical de cargas no canteiro.',
                  },
                  {
                    id: 'elevador' as EquipamentoCotacao,
                    titulo: 'Elevador de cremalheira',
                    desc: 'Transporte vertical de passageiros e insumos.',
                  },
                ] as const
              ).map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setEquipamento(op.id)}
                  className={`text-left p-4 rounded-2xl border transition-all ${
                    equipamento === op.id
                      ? 'border-[#FF8C42] bg-orange-50/70 ring-1 ring-[#FF8C42]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-bold text-[#0D3B45]">{op.titulo}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{op.desc}</p>
                </button>
              ))}
            </div>

            {equipamento === 'grua' ? (
              <div className="space-y-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                {/* Modelo estrutural */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Modelo estrutural</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      [
                        {
                          id: 'ascensional' as ModeloEstruturalGrua,
                          titulo: 'Grua ascensional',
                          desc: 'Interna ao poço / vãos',
                        },
                        {
                          id: 'fixa_externa' as ModeloEstruturalGrua,
                          titulo: 'Grua fixa externa',
                          desc: 'Base chumbada / chassi',
                        },
                      ] as const
                    ).map((op) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setModeloEstrutural(op.id)}
                        className={`text-left p-3 rounded-xl border text-xs transition-all ${
                          modeloEstrutural === op.id
                            ? 'border-[#FF8C42] bg-white ring-1 ring-[#FF8C42]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <p className="font-bold text-slate-800">{op.titulo}</p>
                        <p className="text-[11px] text-slate-500">{op.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lança */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Alcance da lança</Label>
                  <div className="flex flex-wrap gap-2">
                    {OPCOES_LANCA.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => alterarLanca(m)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                          lancaM === m
                            ? 'border-[#FF8C42] bg-[#FF8C42] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {m} m
                      </button>
                    ))}
                  </div>
                </div>

                {/* Ponta */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    Capacidade na ponta
                    {regraAtiva.fixedPonta && (
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-white border-slate-300 text-slate-600 font-medium"
                      >
                        Fixa por regra
                      </Badge>
                    )}
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {opcoesPonta.map((t) => (
                      <button
                        key={t}
                        type="button"
                        disabled={regraAtiva.fixedPonta}
                        onClick={() => alterarPonta(t)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                          pontaT === t
                            ? 'border-[#FF8C42] bg-[#FF8C42] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        } ${regraAtiva.fixedPonta ? 'opacity-70 cursor-not-allowed' : ''}`}
                      >
                        {kg(t)} kg
                      </button>
                    ))}
                  </div>
                </div>

                {/* Total */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Capacidade total / máxima
                  </Label>
                  <div className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800 w-fit">
                    {kg(capacidadeTotalT)} kg
                    <span className="ml-2 font-normal text-slate-500">
                      {regraAtiva.isBound
                        ? 'determinada pela regra de amarração'
                        : 'informada pelo cliente'}
                    </span>
                  </div>
                </div>

                {/* Altura */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Altura de elevação (sob moitão)
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {OPCOES_ALTURA_ELEVACAO.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setAlturaElevacaoM(m)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                          alturaElevacaoM === m
                            ? 'border-[#FF8C42] bg-[#FF8C42] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {m} m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                {/* Cabine */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Cabine</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'simples' as CabineElevador, titulo: 'Cabine simples' },
                        { id: 'dupla' as CabineElevador, titulo: 'Cabine dupla' },
                      ] as const
                    ).map((op) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setCabine(op.id)}
                        className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                          cabine === op.id
                            ? 'border-[#FF8C42] bg-white ring-1 ring-[#FF8C42] text-[#0D3B45]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {op.titulo}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Capacidade */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">Capacidade de carga</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {OPCOES_CAPACIDADE_ELEVADOR.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCapacidadeKg(c)}
                        className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                          capacidadeKg === c
                            ? 'border-[#FF8C42] bg-white ring-1 ring-[#FF8C42] text-[#0D3B45]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {c.toLocaleString('pt-BR')} kg
                      </button>
                    ))}
                  </div>
                </div>

                {/* Torre e paradas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="torre" className="text-xs font-bold text-slate-700">
                      Metragem da torre (m)
                    </Label>
                    <Input
                      id="torre"
                      type="number"
                      min={1}
                      value={torreM}
                      onChange={(e) => setTorreM(Number(e.target.value))}
                      className="h-10 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="paradas" className="text-xs font-bold text-slate-700">
                      Número de paradas
                    </Label>
                    <Input
                      id="paradas"
                      type="number"
                      min={1}
                      value={paradas}
                      onChange={(e) => setParadas(Number(e.target.value))}
                      className="h-10 text-xs"
                    />
                  </div>
                </div>

                {/* CAT */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700">
                    Categoria de segurança (CAT)
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {OPCOES_CAT.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategoriaSeguranca(c)}
                        className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                          categoriaSeguranca === c
                            ? 'border-[#FF8C42] bg-white ring-1 ring-[#FF8C42] text-[#0D3B45]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Classificação do sistema de segurança e monitoramento conforme NR-18.
                  </p>
                </div>
              </div>
            )}

            {/* Referência opcional */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="marca-ref" className="text-xs font-bold text-slate-700">
                  Marca de referência <span className="font-normal text-slate-400">(opcional)</span>
                </Label>
                <Input
                  id="marca-ref"
                  value={marcaReferencia}
                  onChange={(e) => setMarcaReferencia(e.target.value)}
                  placeholder="Ex.: Potain / Alimak"
                  className="h-10 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="modelo-ref" className="text-xs font-bold text-slate-700">
                  Modelo de referência{' '}
                  <span className="font-normal text-slate-400">(opcional)</span>
                </Label>
                <Input
                  id="modelo-ref"
                  value={modeloReferencia}
                  onChange={(e) => setModeloReferencia(e.target.value)}
                  placeholder="Ex.: MDT 219"
                  className="h-10 text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PASSO 2 — Contato e obra */}
      {passo === 2 && (
        <Card className="border-2 border-slate-200 rounded-3xl overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 p-5">
            <CardTitle className="text-base font-black text-[#0D3B45] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#FF8C42]" /> Dados do solicitante e da obra
            </CardTitle>
            <CardDescription className="text-xs text-slate-600">
              Identificação validada no AltGruas Control.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 md:p-6 space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Construtora solicitante
              </p>
              <p className="text-base font-black text-slate-900 mt-0.5">{construtoraNome}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="nome-contato" className="text-xs font-bold text-slate-700">
                  Nome do responsável *
                </Label>
                <Input
                  id="nome-contato"
                  value={nomeContato}
                  onChange={(e) => setNomeContato(e.target.value)}
                  placeholder="Seu nome completo"
                  className="h-10 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="telefone" className="text-xs font-bold text-slate-700">
                  Telefone / WhatsApp *
                </Label>
                <Input
                  id="telefone"
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="h-10 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-xs font-bold text-slate-700">
                E-mail para retorno
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@construtora.com.br"
                className="h-10 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="obra" className="text-xs font-bold text-slate-700">
                  Nome da obra / edifício
                </Label>
                <Input
                  id="obra"
                  value={obra}
                  onChange={(e) => setObra(e.target.value)}
                  placeholder="Ex.: Residencial Park Towers"
                  className="h-10 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cidade" className="text-xs font-bold text-slate-700">
                  Cidade / UF
                </Label>
                <Input
                  id="cidade"
                  value={cidade}
                  onChange={(e) => setCidade(e.target.value)}
                  placeholder="Ex.: Balneário Camboriú / SC"
                  className="h-10 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <Label className="text-xs font-bold text-slate-700">
                Deseja simulação de financiamento bancário?
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { valor: true, rotulo: 'Sim' },
                  { valor: false, rotulo: 'Não' },
                ].map((op) => (
                  <button
                    key={String(op.valor)}
                    type="button"
                    onClick={() => setFinanciamento(op.valor)}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                      financiamento === op.valor
                        ? 'border-[#FF8C42] bg-orange-50/70 ring-1 ring-[#FF8C42] text-[#0D3B45]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {op.rotulo}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PASSO 3 — Serviços e opcionais */}
      {passo === 3 && (
        <Card className="border-2 border-slate-200 rounded-3xl overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 p-5">
            <CardTitle className="text-base font-black text-[#0D3B45] flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#FF8C42]" /> Serviços e opcionais
            </CardTitle>
            <CardDescription className="text-xs text-slate-600">
              Marque o que deve entrar na proposta junto do equipamento.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 md:p-6 space-y-5">
            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-700">Serviços especializados</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    {
                      chave: 'montagemDesmontagem' as keyof ServicosCotacao,
                      titulo: 'Montagem e desmontagem',
                    },
                    {
                      chave: 'ascensaoProgramada' as keyof ServicosCotacao,
                      titulo: 'Ascensão programada',
                    },
                    {
                      chave: 'preventivaMensal' as keyof ServicosCotacao,
                      titulo: 'Manutenção preventiva mensal',
                    },
                    {
                      chave: 'corretivaSobDemanda' as keyof ServicosCotacao,
                      titulo: 'Manutenção corretiva sob demanda',
                    },
                  ] as const
                ).map((s) => {
                  const marcado = servicos[s.chave]
                  return (
                    <button
                      key={s.chave}
                      type="button"
                      onClick={() =>
                        setServicos((prev) => ({ ...prev, [s.chave]: !prev[s.chave] }))
                      }
                      className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs text-left transition-all ${
                        marcado
                          ? 'border-[#FF8C42] bg-orange-50/70 text-[#0D3B45] ring-1 ring-[#FF8C42]/30'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                          marcado ? 'bg-[#FF8C42] text-white' : 'bg-slate-200 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                      <span className="font-semibold">{s.titulo}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-700">Opcionais do equipamento</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    { chave: 'base' as keyof OpcionaisCotacao, titulo: 'Base metálica / chassi' },
                    { chave: 'cabine' as keyof OpcionaisCotacao, titulo: 'Cabine de operação' },
                    {
                      chave: 'controleRemoto' as keyof OpcionaisCotacao,
                      titulo: 'Controle remoto',
                    },
                    {
                      chave: 'controleReserva' as keyof OpcionaisCotacao,
                      titulo: 'Controle reserva',
                    },
                    { chave: 'iluminacao' as keyof OpcionaisCotacao, titulo: 'Kit de iluminação' },
                    {
                      chave: 'suporteMarca' as keyof OpcionaisCotacao,
                      titulo: 'Suporte para placa da construtora',
                    },
                  ] as const
                ).map((o) => {
                  const marcado = opcionais[o.chave]
                  return (
                    <button
                      key={o.chave}
                      type="button"
                      onClick={() =>
                        setOpcionais((prev) => ({ ...prev, [o.chave]: !prev[o.chave] }))
                      }
                      className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs text-left transition-all ${
                        marcado
                          ? 'border-[#FF8C42] bg-orange-50/70 text-[#0D3B45] ring-1 ring-[#FF8C42]/30'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                          marcado ? 'bg-[#FF8C42] text-white' : 'bg-slate-200 text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                      <span className="font-semibold">{o.titulo}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="observacoes" className="text-xs font-bold text-slate-700">
                Observações ou necessidades da obra{' '}
                <span className="font-normal text-slate-400">(opcional)</span>
              </Label>
              <Textarea
                id="observacoes"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                rows={3}
                placeholder="Ex.: previsão de início da obra, restrição de acesso ao canteiro, prazo desejado..."
                className="text-xs resize-none"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* PASSO 4 — Revisão */}
      {passo === 4 && (
        <Card className="border-2 border-[#FF8C42]/40 rounded-3xl overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-orange-50 to-amber-50 border-b border-orange-100 p-5">
            <CardTitle className="text-base font-black text-[#0D3B45] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#FF8C42]" /> Confira antes de enviar
            </CardTitle>
            <CardDescription className="text-xs text-slate-600">
              O pedido vai direto para o time comercial da AltGruas.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 md:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {descreverEspecificacaoTecnica(especificacao).map((linha) => (
                <div
                  key={linha.rotulo}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {linha.rotulo}
                  </p>
                  <p className="text-xs font-bold text-slate-800 mt-0.5">{linha.valor}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Contato e obra
              </p>
              <p className="text-xs text-slate-800">
                <strong>{nomeContato}</strong> · {telefone}
                {email ? ` · ${email}` : ''}
              </p>
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-400" />
                {obra || 'Obra não informada'} {cidade ? `· ${cidade}` : ''}
              </p>
            </div>

            {observacoes.trim() && (
              <div className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Observações
                </p>
                <p className="text-xs text-slate-700 whitespace-pre-wrap mt-0.5">{observacoes}</p>
              </div>
            )}

            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span className="leading-relaxed">
                <strong>Apoio técnico, não aprovação:</strong> o orçamento é uma proposta comercial.
                Liberação de operação e conformidade dependem de profissional legalmente habilitado.
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navegação */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
        <Button
          variant="outline"
          onClick={() => (passo === 1 ? navigate('/portal') : irPara(passo - 1))}
          disabled={enviando}
          className="w-full sm:w-auto"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          {passo === 1 ? 'Cancelar' : 'Voltar'}
        </Button>

        {passo < 4 ? (
          <Button
            onClick={avancar}
            className="bg-[#0D3B45] hover:bg-[#0D3B45]/90 text-white w-full sm:w-auto"
          >
            Continuar <ArrowRight className="w-4 h-4 ml-1.5" />
          </Button>
        ) : (
          <Button
            onClick={enviar}
            disabled={enviando}
            className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold w-full sm:w-auto min-h-[44px]"
          >
            {enviando ? (
              <>
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Enviando...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-1.5" /> Solicitar orçamento
              </>
            )}
          </Button>
        )}
      </div>

      {/* Rodapé de apoio */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-slate-200 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
          Dúvida técnica? Plantão AltGruas: {CONTATO_FIXO_ALTGRUAS.telefoneFormatado}
        </span>
        <span className="flex items-center gap-1.5">
          <Phone className="w-3.5 h-3.5 text-slate-400" />
          Urgência em canteiro: ligue — o formulário é para programação.
        </span>
      </div>

      <DisclaimerConformidade />
    </div>
  )
}
