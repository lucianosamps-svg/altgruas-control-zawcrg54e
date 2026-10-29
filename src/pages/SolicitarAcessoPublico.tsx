import React, { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  ShieldCheck,
  CheckCircle2,
  Phone,
  Mail,
  Building,
  User,
  Briefcase,
  Send,
  Loader2,
  ExternalLink,
  MessageSquare,
  HelpCircle,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Check,
  Clock,
  Layers,
  Wrench,
  ChevronRight,
} from 'lucide-react'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'

import { CardContatoFixoAltGruas } from '@/components/CardContatoFixoAltGruas'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { toast } from 'sonner'

const STORAGE_RATE_LIMIT_KEY = 'altgruas_public_solicitacao_ts'
const INTERVALO_RATE_LIMIT_MS = 60 * 1000 // 60s entre envios pelo mesmo navegador

export type TipoEquipamentoWizard = 'grua' | 'elevador'

export interface DadosWizardOrcamento {
  tipoEquipamento: TipoEquipamentoWizard
  // Dados de contato
  nome: string
  email: string
  telefone: string
  empresa: string
  cargo: string
  cidadeObra: string
  // Dados da necessidade
  finalidade: string // locacao, compra, manutencao, montagem/desmontagem, outro
  modeloReferencia: string // opcional: marca, modelo ou nº de série
  alturaOuLanca: string // opcional: ex: "30m de lança" ou "60m de torre"
  necessidade: string // descrição da demanda
}

function formatarTelefone(valor: string): string {
  const limpo = valor.replace(/\D/g, '')
  if (limpo.length <= 2) return limpo
  if (limpo.length <= 6) return `(${limpo.slice(0, 2)}) ${limpo.slice(2)}`
  if (limpo.length <= 10) {
    return `(${limpo.slice(0, 2)}) ${limpo.slice(2, 6)}-${limpo.slice(6)}`
  }
  return `(${limpo.slice(0, 2)}) ${limpo.slice(2, 7)}-${limpo.slice(7, 11)}`
}

export function SolicitarAcessoPublico() {
  const navigate = useNavigate()
  const { user, profile } = useAuth()

  // Etapa atual: 1 (tipo de equipamento), 2 (dados), 3 (revisão e envio)
  const [etapa, setEtapa] = useState<1 | 2 | 3>(1)
  const [tipoEquipamento, setTipoEquipamento] = useState<TipoEquipamentoWizard | null>('grua')

  // Dados do formulário
  const [nome, setNome] = useState(profile?.nome || '')
  const [email, setEmail] = useState(user?.email || '')
  const [telefone, setTelefone] = useState('')
  const [empresa, setEmpresa] = useState(profile?.construtoraNome || profile?.clienteNome || '')
  const [cargo, setCargo] = useState(profile?.cargoFuncao || '')
  const [cidadeObra, setCidadeObra] = useState('')

  const [finalidade, setFinalidade] = useState<string>('locacao')
  const [modeloReferencia, setModeloReferencia] = useState('')
  const [alturaOuLanca, setAlturaOuLanca] = useState('')
  const [necessidade, setNecessidade] = useState('')

  // Honeypot anti-bot
  const [honeypot, setHoneypot] = useState('')

  const [enviando, setEnviando] = useState(false)
  const [sucesso, setSucesso] = useState(false)
  const [protocoloGerado, setProtocoloGerado] = useState<string>('')

  // Pré-preenchimento caso usuário faça login durante a sessão
  React.useEffect(() => {
    if (profile?.nome && !nome) setNome(profile.nome)
    if (user?.email && !email) setEmail(user.email)
    if ((profile?.construtoraNome || profile?.clienteNome) && !empresa) {
      setEmpresa(profile.construtoraNome || profile.clienteNome || '')
    }
    if (profile?.cargoFuncao && !cargo) setCargo(profile.cargoFuncao)
  }, [profile, user])

  const handleTelefoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTelefone(formatarTelefone(e.target.value))
  }

  // Validação da Etapa 2
  const validarEtapa2 = (): boolean => {
    const nomeLimpo = nome.trim()
    const emailLimpo = email.trim().toLowerCase()
    const telLimpo = telefone.trim().replace(/\D/g, '')
    const empresaLimpa = empresa.trim()
    const necessidadeLimpa = necessidade.trim()

    if (!nomeLimpo) {
      toast.error('Informe seu nome completo.')
      return false
    }
    if (!emailLimpo) {
      toast.error('Informe seu e-mail de contato.')
      return false
    }
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
    if (!emailRegex.test(emailLimpo)) {
      toast.error('Informe um e-mail profissional válido.')
      return false
    }
    if (telLimpo.length < 10) {
      toast.error('Informe um telefone com DDD válido (ao menos 10 dígitos).')
      return false
    }
    if (!empresaLimpa) {
      toast.error('Informe o nome da construtora ou empresa.')
      return false
    }
    if (!necessidadeLimpa) {
      toast.error('Descreva brevemente a necessidade da sua obra.')
      return false
    }
    return true
  }

  const avancarParaEtapa2 = () => {
    if (!tipoEquipamento) {
      toast.error('Selecione se sua obra precisa de Grua de Torre ou Elevador de Cremalheira.')
      return
    }
    setEtapa(2)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const avancarParaEtapa3 = () => {
    if (!tipoEquipamento) {
      toast.error('Escolha o tipo de equipamento antes de prosseguir.')
      setEtapa(1)
      return
    }
    if (validarEtapa2()) {
      setEtapa(3)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const voltarEtapa = (destino: 1 | 2) => {
    setEtapa(destino)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const navegarPeloStepper = (destino: 1 | 2 | 3) => {
    if (destino === 1) {
      voltarEtapa(1)
      return
    }
    if (destino === 2) {
      if (!tipoEquipamento) {
        toast.error('Selecione primeiro o tipo de equipamento no Passo 1.')
        return
      }
      voltarEtapa(2)
      return
    }
    if (destino === 3) {
      if (!tipoEquipamento) {
        toast.error('Selecione primeiro o tipo de equipamento no Passo 1.')
        setEtapa(1)
        return
      }
      avancarParaEtapa3()
    }
  }

  // Rótulos amigáveis
  const nomeTipoEquipamento =
    tipoEquipamento === 'grua' ? 'Grua de torre' : 'Elevador de cremalheira'

  const finalidadeLabel = useMemo(() => {
    switch (finalidade) {
      case 'locacao':
        return 'Locação para Obra'
      case 'manutencao':
        return 'Manutenção Técnica / Preventiva / Corretiva'
      case 'montagem_desmontagem':
        return 'Montagem / Ascensão / Desmontagem'
      case 'compra':
        return 'Aquisição de Equipamento'
      default:
        return 'Outro Serviço Especializado'
    }
  }, [finalidade])

  // Montagem da descrição legível estruturada
  const montarDescricaoFinal = (): string => {
    const linhas = [
      `[SOLICITAÇÃO DE ORÇAMENTO — WIZARD]`,
      `Tipo de equipamento: ${nomeTipoEquipamento}`,
      `Finalidade: ${finalidadeLabel}`,
      empresa.trim() ? `Empresa / Construtora: ${empresa.trim()}` : null,
      cidadeObra.trim() ? `Cidade / Local da Obra: ${cidadeObra.trim()}` : null,
      cargo.trim() ? `Cargo / Função do Solicitante: ${cargo.trim()}` : null,
      `Contato: ${telefone.trim()} | ${email.trim()}`,
      modeloReferencia.trim()
        ? `Referência / Modelo / Marca / Série: ${modeloReferencia.trim()}`
        : null,
      alturaOuLanca.trim()
        ? `${tipoEquipamento === 'grua' ? 'Comprimento de lança / Altura' : 'Altura da torre / Paradas'}: ${alturaOuLanca.trim()}`
        : null,
      ``,
      `Necessidade descrita:`,
      necessidade.trim(),
    ].filter(Boolean)

    return linhas.join('\n')
  }

  // Envio final (Etapa 3 estrita — nunca permitido nas etapas 1 ou 2)
  const handleSubmitFinal = async () => {
    if (etapa !== 3) {
      console.warn('Tentativa de envio fora da etapa 3 bloqueada.')
      return
    }

    if (!tipoEquipamento) {
      toast.error('Tipo de equipamento não selecionado.')
      setEtapa(1)
      return
    }

    // 1. Honeypot check
    if (honeypot) {
      console.warn('Bot detectado via honeypot. Envio ignorado.')
      setSucesso(true)
      return
    }

    // 2. Validação obrigatória dos campos
    if (!validarEtapa2()) {
      setEtapa(2)
      return
    }

    // 3. Rate limiting simples
    try {
      const ultimoEnvioStr = localStorage.getItem(STORAGE_RATE_LIMIT_KEY)
      if (ultimoEnvioStr) {
        const diff = Date.now() - parseInt(ultimoEnvioStr, 10)
        if (diff < INTERVALO_RATE_LIMIT_MS) {
          const segundosRestantes = Math.ceil((INTERVALO_RATE_LIMIT_MS - diff) / 1000)
          toast.info(
            `Aguarde ${segundosRestantes} segundos antes de enviar outra solicitação pelo mesmo dispositivo.`,
          )
          return
        }
      }
    } catch {
      // Ignora storage desabilitado
    }

    setEnviando(true)

    const nomeLimpo = nome.trim()
    const emailLimpo = email.trim().toLowerCase()
    const telLimpo = telefone.trim()
    const empresaLimpa = empresa.trim()
    const cargoLimpo = cargo.trim()
    const descricaoFinal = montarDescricaoFinal()
    const interesse = `${nomeTipoEquipamento} — ${finalidadeLabel} (${empresaLimpa})`

    try {
      // Payload para solicitacoes_servico.
      // Se usuário logado, associa construtoraId/solicitante_id se houver
      const payload: any = {
        tipo: 'cotacao_comercial',
        tipo_fluxo: 'orcamento',
        status: 'recebida',
        urgencia: 'normal',
        origem: user ? 'wizard_portal_orcamento' : 'pagina_publica',
        empresa_solicitante: empresaLimpa,
        cargo_solicitante: cargoLimpo || null,
        solicitante_nome: nomeLimpo,
        solicitante_email: emailLimpo,
        contato_telefone: telLimpo,
        descricao: descricaoFinal,
        interesse_comercial: interesse,
        recebida_em: new Date().toISOString(),
        especificacao_tecnica: {
          equipamento: tipoEquipamento,
          finalidade,
          cidadeObra: cidadeObra.trim() || undefined,
          modeloReferencia: modeloReferencia.trim() || undefined,
          alturaOuLanca: alturaOuLanca.trim() || undefined,
          resumo: descricaoFinal,
        },
      }

      if (user?.id) {
        payload.solicitante_id = user.id
      }
      if (profile?.construtoraId) {
        payload.construtora_id = profile.construtoraId
        payload.cliente_id = profile.construtoraId
      }

      // Gravamos direto na tabela via Supabase anon/auth (política RLS: solicitacoes_servico_insert ou solicitacoes_servico_insert_anon)
      const { data: insertedData, error } = await supabase
        .from('solicitacoes_servico')
        .insert(payload)
        .select('id')
        .single()

      if (error) {
        console.error('Erro ao gravar solicitação de orçamento:', error)
        toast.error(
          'Não foi possível registrar no banco no momento. Você pode usar o botão de WhatsApp abaixo para falar com nosso plantão.',
        )
        return
      }

      // Salva timestamp do rate limit
      try {
        localStorage.setItem(STORAGE_RATE_LIMIT_KEY, Date.now().toString())
      } catch {
        // ignora
      }

      const idFormatado = insertedData?.id
        ? `ORC-${new Date().getFullYear()}-${String(insertedData.id).slice(0, 8).toUpperCase()}`
        : `ORC-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`
      setProtocoloGerado(idFormatado)

      setSucesso(true)
      toast.success('Sua solicitação de orçamento foi registrada com sucesso!')

      // Dispara notificação interna assíncrona (Edge Function notificar-solicitacao-servico)
      supabase.functions
        .invoke('notificar-solicitacao-servico', {
          body: {
            tipo: 'cotacao_comercial',
            tipoFluxo: 'orcamento',
            urgencia: 'normal',
            origem: user ? 'wizard_portal_orcamento' : 'pagina_publica',
            contatoTelefone: telLimpo,
            interesseComercial: interesse,
            descricao: descricaoFinal,
            construtoraNome: empresaLimpa,
            solicitanteNome: nomeLimpo,
            solicitanteEmail: emailLimpo,
            dataHora: new Date().toLocaleString('pt-BR'),
          },
        })
        .catch((notifErr) => {
          console.warn('Aviso ao notificar equipe AltGruas da solicitação:', notifErr)
        })
    } catch (err: any) {
      console.error('Falha ao processar solicitação:', err)
      toast.error('Erro de conexão ao enviar solicitação.')
    } finally {
      setEnviando(false)
    }
  }

  const handleReiniciarWizard = () => {
    setEtapa(1)
    setTipoEquipamento('grua')
    setNecessidade('')
    setModeloReferencia('')
    setAlturaOuLanca('')
    setCidadeObra('')
    setHoneypot('')
    setProtocoloGerado('')
    setSucesso(false)
  }

  // Destino de saída clara após o sucesso
  const handleSairDoWizard = () => {
    if (user) {
      if (profile?.construtoraId) {
        navigate('/portal')
      } else {
        navigate('/')
      }
    } else {
      navigate('/login')
    }
  }

  // Mensagem pré-formatada para o WhatsApp como canal extra de agilidade
  const mensagemWhatsApp = encodeURIComponent(
    `Olá, equipe AltGruas! Acabei de enviar uma solicitação de orçamento pelo AltGruas Control.\n\n` +
      (protocoloGerado ? `*Protocolo:* ${protocoloGerado}\n` : '') +
      `*Tipo:* ${nomeTipoEquipamento}\n` +
      `*Finalidade:* ${finalidadeLabel}\n` +
      `*Nome:* ${nome || 'Não informado'}\n` +
      `*Empresa:* ${empresa || 'Não informada'}\n` +
      `*Telefone:* ${telefone || 'Não informado'}\n` +
      `*E-mail:* ${email || 'Não informado'}\n\n` +
      `*Necessidade:* ${necessidade || 'Solicito contato para proposta técnica e comercial.'}`,
  )
  const linkWhatsApp = `https://wa.me/${CONTATO_FIXO_ALTGRUAS.whatsappRaw}?text=${mensagemWhatsApp}`

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-[#002B49] to-slate-950 text-slate-100 flex flex-col justify-between p-3 sm:p-6 md:p-8">
      {/* Topo / Barra de Navegação */}
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between pb-5 border-b border-white/10 gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EA6A1E] text-white flex items-center justify-center font-black shadow-lg shadow-[#EA6A1E]/30 shrink-0">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-white">
                AltGruas Control
              </h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EA6A1E]/20 text-[#EA6A1E] border border-[#EA6A1E]/40 uppercase tracking-wider">
                Orçamento
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              Apoio à rastreabilidade técnica NR-18/NR-35 · Locação & Atendimento Especializado
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(profile?.construtoraId ? '/portal' : '/')}
              className="text-xs font-semibold text-slate-200 hover:text-white border-white/20 bg-white/5 hover:bg-white/10 gap-1.5 h-8 px-2.5 sm:px-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Voltar ao</span> Painel
            </Button>
          ) : (
            <Link
              to="/login"
              className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 transition-all bg-white/5 h-8"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Login</span>
            </Link>
          )}
        </div>
      </header>

      {/* Conteúdo Central */}
      <main className="max-w-2xl w-full mx-auto my-6 sm:my-8">
        <Card className="border-2 border-[#002B49]/40 bg-white text-slate-900 shadow-2xl rounded-3xl overflow-hidden">
          {/* Header estilizado AltGruas */}
          <CardHeader className="bg-[#002B49] text-white p-5 sm:p-7 border-b-4 border-[#EA6A1E] relative overflow-hidden">
            <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-48 h-48 bg-[#EA6A1E]/15 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[#EA6A1E] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Solicitação de Orçamento em Etapas</span>
              </div>
              <CardTitle className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {sucesso
                  ? 'Solicitação Enviada com Sucesso!'
                  : etapa === 1
                    ? '1. Escolha o Tipo de Equipamento'
                    : etapa === 2
                      ? '2. Dados do Contato e da Necessidade'
                      : '3. Revisão e Envio da Solicitação'}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xl">
                {sucesso
                  ? 'Sua solicitação foi gravada na fila de orçamentos da AltGruas. Nossa coordenação entrará em contato.'
                  : etapa === 1
                    ? 'Selecione qual equipamento atende a necessidade da sua obra (grua de torre ou elevador de cremalheira).'
                    : etapa === 2
                      ? 'Preencha as informações de contato da sua construtora e os detalhes da demanda técnica.'
                      : 'Confira os dados preenchidos antes do envio direto à equipe comercial e técnica da AltGruas.'}
              </CardDescription>

              {/* Indicador de passos (Stepper) */}
              {!sucesso && (
                <div className="pt-3">
                  <div className="grid grid-cols-3 gap-2">
                    {/* Passo 1 */}
                    <div
                      onClick={() => navegarPeloStepper(1)}
                      className={`cursor-pointer rounded-xl p-2 transition-all border ${
                        etapa === 1
                          ? 'bg-white/20 border-[#EA6A1E] text-white shadow-sm'
                          : 'bg-white/10 border-white/20 text-white/90 hover:bg-white/15'
                      }`}
                      role="button"
                      tabIndex={0}
                      title="Passo 1: Escolha do Equipamento"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Passo 1
                        </span>
                        {tipoEquipamento && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <p className="text-xs font-bold truncate">Equipamento</p>
                    </div>

                    {/* Passo 2 */}
                    <div
                      onClick={() => navegarPeloStepper(2)}
                      className={`rounded-xl p-2 transition-all border ${
                        etapa === 2
                          ? 'bg-white/20 border-[#EA6A1E] text-white shadow-sm'
                          : etapa > 2
                            ? 'bg-white/10 border-white/20 text-white/90 cursor-pointer hover:bg-white/15'
                            : tipoEquipamento
                              ? 'bg-white/5 border-white/10 text-white/80 cursor-pointer hover:bg-white/10'
                              : 'bg-white/5 border-white/10 text-white/40 cursor-not-allowed'
                      }`}
                      role="button"
                      tabIndex={0}
                      title="Passo 2: Dados e Obra"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Passo 2
                        </span>
                        {etapa > 2 && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <p className="text-xs font-bold truncate">Dados & Obra</p>
                    </div>

                    {/* Passo 3 */}
                    <div
                      onClick={() => etapa === 2 && navegarPeloStepper(3)}
                      className={`rounded-xl p-2 transition-all border ${
                        etapa === 3
                          ? 'bg-white/20 border-[#EA6A1E] text-white shadow-sm'
                          : etapa === 2
                            ? 'bg-white/5 border-white/10 text-white/80 cursor-pointer hover:bg-white/10'
                            : 'bg-white/5 border-white/10 text-white/40 cursor-not-allowed'
                      }`}
                      role="button"
                      tabIndex={0}
                      title="Passo 3: Resumo e Envio"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          Passo 3
                        </span>
                      </div>
                      <p className="text-xs font-bold truncate">Envio</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="p-5 sm:p-8">
            {/* TELA DE SUCESSO (Após Envio) */}
            {sucesso ? (
              <div className="space-y-6 animate-fade-in">
                <div className="text-center space-y-3 py-2">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner ring-4 ring-emerald-50">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900">
                    Solicitação enviada — a AltGruas entrará em contato!
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    Sua demanda foi <strong>gravada no sistema AltGruas Control</strong> com a
                    classificação <strong>Orçamento</strong> e o tipo{' '}
                    <strong className="text-slate-900">{nomeTipoEquipamento}</strong> registrado.
                    Nenhuma conta é exigida neste momento.
                  </p>
                </div>

                {/* Resumo da solicitação */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                    <div className="flex items-center gap-2">
                      <span>Protocolo:</span>
                      <strong className="font-mono text-xs sm:text-sm text-[#0F4C5C] bg-white px-2.5 py-1 rounded-lg border border-slate-300 shadow-xs">
                        {protocoloGerado || `ORC-${new Date().getFullYear()}-000001`}
                      </strong>
                    </div>
                    <span className="text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200 font-bold">
                      Fila Oficial AltGruas
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-700 pt-1">
                    <div>
                      <span className="text-slate-400 block text-[11px]">
                        Equipamento Escolhido:
                      </span>
                      <strong className="text-slate-900 text-sm">{nomeTipoEquipamento}</strong>
                      <span className="text-slate-500 block text-[11px]">{finalidadeLabel}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">
                        Empresa / Construtora:
                      </span>
                      <strong className="text-slate-900">{empresa}</strong>
                      {cidadeObra && (
                        <span className="text-slate-500 block text-[11px]">{cidadeObra}</span>
                      )}
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">Solicitante:</span>
                      <strong className="text-slate-900">{nome}</strong>
                      {cargo && <span className="text-slate-500 block text-[11px]">{cargo}</span>}
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">
                        Contatos Registrados:
                      </span>
                      <span className="font-mono text-slate-900 block font-semibold">
                        {telefone}
                      </span>
                      <span className="font-mono text-slate-600 block">{email}</span>
                    </div>
                  </div>

                  {necessidade && (
                    <div className="pt-2 border-t border-slate-200">
                      <span className="text-slate-400 block text-[11px] mb-1">
                        Necessidade informada:
                      </span>
                      <p className="bg-white p-3 rounded-xl border border-slate-200 text-slate-800 whitespace-pre-wrap italic">
                        "{necessidade}"
                      </p>
                    </div>
                  )}
                </div>

                {/* Bloco de Contato Fixo do Plantão AltGruas na Tela Final */}
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-300 rounded-2xl p-5 space-y-3 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full inline-block">
                        Atendimento Imediato · Plantão AltGruas
                      </span>
                      <h3 className="text-sm font-bold text-emerald-950">
                        Contatos Fixos da AltGruas para alinhamento rápido
                      </h3>
                      <p className="text-xs text-emerald-900/90 leading-relaxed">
                        Sua solicitação já está salva no banco. Para agilizar o atendimento ou tirar
                        dúvidas de prazo e mobilização, chame no WhatsApp ou ligue diretamente:
                      </p>
                    </div>
                  </div>

                  <a
                    href={linkWhatsApp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs sm:text-sm h-12 px-5 rounded-xl shadow-md transition-all transform hover:-translate-y-0.5 min-h-[48px]"
                  >
                    <MessageSquare className="w-4 h-4 fill-current" />
                    <span>Abrir conversa no WhatsApp com o Plantão AltGruas</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  {/* Informações detalhadas do plantão */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-emerald-950">
                    <div className="p-2.5 rounded-xl bg-white/70 border border-emerald-200/60">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                        Telefone do Plantão Geral
                      </span>
                      <a
                        href={`tel:${CONTATO_FIXO_ALTGRUAS.telefoneRaw}`}
                        className="font-mono font-bold text-slate-900 hover:text-emerald-700"
                      >
                        {CONTATO_FIXO_ALTGRUAS.telefoneFormatado}
                      </a>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white/70 border border-emerald-200/60">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                        E-mail Corporativo
                      </span>
                      <a
                        href={`mailto:${CONTATO_FIXO_ALTGRUAS.email}`}
                        className="font-mono font-bold text-slate-900 hover:text-emerald-700 truncate block"
                      >
                        {CONTATO_FIXO_ALTGRUAS.email}
                      </a>
                    </div>
                  </div>
                </div>

                {/* Nota de Governança / Regra NeRo */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#002B49]">
                    <ShieldCheck className="w-4 h-4 text-[#EA6A1E]" />
                    <span>Governança e Política de Acesso AltGruas</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Somente a AltGruas cadastra usuários, equipamentos e construtoras no app (a
                    construtora não se auto-cadastra). Pedidos sem contrato prévio são classificados
                    como <strong>Orçamento</strong> e respondidos por nossa equipe técnica e
                    comercial. Apoio à rastreabilidade e organização de controles conforme NR-18 e
                    NR-35.
                  </p>
                </div>

                {/* Ações inferiores com botão de saída evidente */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleReiniciarWizard}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 order-2 sm:order-1 h-11"
                  >
                    Fazer nova solicitação de orçamento
                  </Button>

                  {user ? (
                    <Button
                      type="button"
                      onClick={handleSairDoWizard}
                      className="order-1 sm:order-2 inline-flex items-center justify-center text-xs sm:text-sm font-bold text-white bg-[#0F4C5C] hover:bg-[#09323c] px-6 h-11 rounded-xl shadow-md transition-all gap-2"
                    >
                      <span>Ir para o painel</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={handleSairDoWizard}
                      className="order-1 sm:order-2 inline-flex items-center justify-center text-xs sm:text-sm font-bold text-white bg-[#002B49] hover:bg-[#072433] px-6 h-11 rounded-xl shadow-md transition-all gap-2"
                    >
                      <span>Voltar ao início</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ) : null}

            {/* ETAPA 1 — ESCOLHA DO TIPO DE EQUIPAMENTO */}
            {!sucesso && etapa === 1 && (
              <div className="space-y-6 animate-fade-in">
                <div className="space-y-1">
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#EA6A1E] text-white text-xs flex items-center justify-center font-bold">
                      1
                    </span>
                    Qual equipamento sua obra precisa?
                  </h3>
                  <p className="text-xs text-slate-600">
                    Selecione um dos equipamentos abaixo para prosseguir com a especificação
                    técnica:
                  </p>
                </div>

                {/* Cards Selecionáveis Mobile-First */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Card Grua de Torre */}
                  <div
                    onClick={() => setTipoEquipamento('grua')}
                    className={`cursor-pointer rounded-2xl p-5 border-2 transition-all relative flex flex-col justify-between space-y-4 ${
                      tipoEquipamento === 'grua'
                        ? 'border-[#EA6A1E] bg-[#EA6A1E]/5 ring-2 ring-[#EA6A1E]/30 shadow-md'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                          tipoEquipamento === 'grua'
                            ? 'bg-[#EA6A1E] text-white shadow-md shadow-[#EA6A1E]/30'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Building className="w-6 h-6" />
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                          tipoEquipamento === 'grua'
                            ? 'border-[#EA6A1E] bg-[#EA6A1E] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {tipoEquipamento === 'grua' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-black text-slate-900">Grua de Torre</h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Gruas fixas externas e ascensionais (internas ao vão/poço). Içamento de
                        cargas, fôrmas, armaduras e concretagem em altura.
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        <Badge variant="outline" className="text-[10px] font-semibold bg-white">
                          Torre Fixa
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-white">
                          Ascensional
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-white">
                          Lanças 24m a 50m
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Card Elevador de Cremalheira */}
                  <div
                    onClick={() => setTipoEquipamento('elevador')}
                    className={`cursor-pointer rounded-2xl p-5 border-2 transition-all relative flex flex-col justify-between space-y-4 ${
                      tipoEquipamento === 'elevador'
                        ? 'border-[#EA6A1E] bg-[#EA6A1E]/5 ring-2 ring-[#EA6A1E]/30 shadow-md'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                          tipoEquipamento === 'elevador'
                            ? 'bg-[#EA6A1E] text-white shadow-md shadow-[#EA6A1E]/30'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Layers className="w-6 h-6" />
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all ${
                          tipoEquipamento === 'elevador'
                            ? 'border-[#EA6A1E] bg-[#EA6A1E] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {tipoEquipamento === 'elevador' && (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        )}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-base font-black text-slate-900">
                        Elevador de Cremalheira
                      </h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Transporte vertical seguro de passageiros e materiais em canteiros. Cabine
                        simples ou dupla conforme demanda do cronograma.
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        <Badge variant="outline" className="text-[10px] font-semibold bg-white">
                          Cabine Simples / Dupla
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-white">
                          1.500 a 2.000 kg
                        </Badge>
                        <Badge variant="outline" className="text-[10px] font-semibold bg-white">
                          CAT 3 / CAT 4
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botão de Avanço Etapa 1 */}
                <div className="pt-2">
                  <Button
                    type="button"
                    onClick={avancarParaEtapa2}
                    className="w-full bg-[#EA6A1E] hover:bg-[#d45d17] text-white font-bold text-sm h-12 rounded-xl shadow-lg shadow-[#EA6A1E]/30 flex items-center justify-center gap-2 transition-all min-h-[48px]"
                  >
                    <span>Avançar para Dados do Contato & Obra</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 text-[11px] leading-relaxed flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#EA6A1E] shrink-0 mt-0.5" />
                  <span>
                    A AltGruas fornece equipamentos revisados e rastreados, com suporte à
                    organização de relatórios e manutenções periódicas conforme as diretrizes da
                    NR-18 e NR-35.
                  </span>
                </div>
              </div>
            )}

            {/* ETAPA 2 — DADOS DO LEAD E DA NECESSIDADE */}
            {!sucesso && etapa === 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  avancarParaEtapa3()
                }}
                className="space-y-5 animate-fade-in text-xs"
              >
                {/* Honeypot invisível */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website_field">Não preencha:</label>
                  <input
                    id="website_field"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Cabeçalho da Etapa 2 com chip do equipamento escolhido */}
                <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#EA6A1E] text-white text-xs flex items-center justify-center font-bold">
                      2
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 text-xs">Equipamento selecionado:</p>
                      <p className="text-xs text-[#EA6A1E] font-black">{nomeTipoEquipamento}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => voltarEtapa(1)}
                    className="text-xs text-slate-500 hover:text-slate-900 h-8"
                  >
                    Alterar tipo
                  </Button>
                </div>

                {/* Subseção: Dados de Contato */}
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs pb-1 border-b border-slate-200">
                    <User className="w-4 h-4 text-[#EA6A1E]" />
                    <span>Dados do Responsável pelo Contato</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="nome" className="text-xs font-bold text-slate-700">
                        Nome Completo *
                      </Label>
                      <Input
                        id="nome"
                        required
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        placeholder="Ex: Carlos Eduardo de Oliveira"
                        className="h-10 text-xs rounded-xl"
                        maxLength={100}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="email" className="text-xs font-bold text-slate-700">
                        E-mail Profissional *
                      </Label>
                      <Input
                        id="email"
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="carlos@construtora.com.br"
                        className="h-10 text-xs rounded-xl"
                        maxLength={120}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="telefone" className="text-xs font-bold text-slate-700">
                        Telefone / WhatsApp *
                      </Label>
                      <Input
                        id="telefone"
                        required
                        type="tel"
                        value={telefone}
                        onChange={handleTelefoneChange}
                        placeholder="(47) 99999-9999"
                        className="h-10 text-xs rounded-xl font-mono"
                        maxLength={16}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="empresa" className="text-xs font-bold text-slate-700">
                        Empresa / Construtora *
                      </Label>
                      <Input
                        id="empresa"
                        required
                        value={empresa}
                        onChange={(e) => setEmpresa(e.target.value)}
                        placeholder="Ex: Construtora Horizonte Ltda"
                        className="h-10 text-xs rounded-xl"
                        maxLength={100}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="cargo" className="text-xs font-bold text-slate-700">
                        Cargo / Função (opcional)
                      </Label>
                      <Input
                        id="cargo"
                        value={cargo}
                        onChange={(e) => setCargo(e.target.value)}
                        placeholder="Ex: Engenheiro de Obra, Gestor, Suprimentos"
                        className="h-10 text-xs rounded-xl"
                        maxLength={80}
                      />
                    </div>
                  </div>
                </div>

                {/* Subseção: Informações do Serviço / Obra */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs pb-1 border-b border-slate-200">
                    <Building className="w-4 h-4 text-[#EA6A1E]" />
                    <span>Detalhes da Demanda Técnica</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <Label htmlFor="finalidade" className="text-xs font-bold text-slate-700">
                        Finalidade Principal *
                      </Label>
                      <select
                        id="finalidade"
                        value={finalidade}
                        onChange={(e) => setFinalidade(e.target.value)}
                        className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA6A1E]"
                      >
                        <option value="locacao">Locação para Obra</option>
                        <option value="manutencao">
                          Manutenção Técnica (Preventiva / Corretiva)
                        </option>
                        <option value="montagem_desmontagem">
                          Montagem / Ascensão / Desmontagem
                        </option>
                        <option value="compra">Aquisição de Equipamento</option>
                        <option value="outro">Outro Serviço Especializado</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="cidadeObra" className="text-xs font-bold text-slate-700">
                        Cidade / Canteiro da Obra (opcional)
                      </Label>
                      <Input
                        id="cidadeObra"
                        value={cidadeObra}
                        onChange={(e) => setCidadeObra(e.target.value)}
                        placeholder="Ex: Balneário Camboriú / SC"
                        className="h-10 text-xs rounded-xl"
                        maxLength={80}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="modeloRef" className="text-xs font-bold text-slate-700">
                        Modelo, Marca ou Nº de Série (opcional)
                      </Label>
                      <Input
                        id="modeloRef"
                        value={modeloReferencia}
                        onChange={(e) => setModeloReferencia(e.target.value)}
                        placeholder={
                          tipoEquipamento === 'grua'
                            ? 'Ex: Soima SGT 3610 ou Liebhner 35K'
                            : 'Ex: Alimak Scando ou Cremalheira 1500kg'
                        }
                        className="h-10 text-xs rounded-xl"
                        maxLength={80}
                      />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="alturaLanca" className="text-xs font-bold text-slate-700">
                        {tipoEquipamento === 'grua'
                          ? 'Comprimento de Lança / Altura (opcional)'
                          : 'Altura da Torre / Nº de Paradas (opcional)'}
                      </Label>
                      <Input
                        id="alturaLanca"
                        value={alturaOuLanca}
                        onChange={(e) => setAlturaOuLanca(e.target.value)}
                        placeholder={
                          tipoEquipamento === 'grua'
                            ? 'Ex: Lança de 30m / Altura sob gancho 45m'
                            : 'Ex: Torre de 60m / 20 paradas'
                        }
                        className="h-10 text-xs rounded-xl"
                        maxLength={80}
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <Label htmlFor="necessidade" className="text-xs font-bold text-slate-700">
                        Descrição da Necessidade / Escopo da Obra *
                      </Label>
                      <Textarea
                        id="necessidade"
                        required
                        rows={3}
                        value={necessidade}
                        onChange={(e) => setNecessidade(e.target.value)}
                        placeholder="Descreva detalhes como prazo previsto de mobilização, tempo de locação estimado, se precisa de operador ou se é atendimento técnico urgente."
                        className="text-xs rounded-xl resize-none"
                        maxLength={1000}
                      />
                      <div className="flex justify-between text-[10px] text-slate-400 pt-0.5">
                        <span>Quanto mais detalhes, mais precisa será a proposta</span>
                        <span>{necessidade.length}/1000</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botões de Ação Etapa 2 */}
                <div className="flex flex-col sm:flex-row items-center gap-2 pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => voltarEtapa(1)}
                    className="w-full sm:w-auto h-11 px-4 text-xs font-semibold rounded-xl"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Voltar ao Passo 1
                  </Button>

                  <Button
                    type="submit"
                    className="w-full sm:flex-1 bg-[#EA6A1E] hover:bg-[#d45d17] text-white font-bold text-xs sm:text-sm h-11 rounded-xl shadow-md flex items-center justify-center gap-1.5"
                  >
                    <span>Revisar Resumo & Enviar</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </form>
            )}

            {/* ETAPA 3 — RESUMO E ENVIO */}
            {!sucesso && etapa === 3 && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div className="space-y-1">
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#EA6A1E] text-white text-xs flex items-center justify-center font-bold">
                      3
                    </span>
                    Confira o Resumo da Solicitação
                  </h3>
                  <p className="text-xs text-slate-600">
                    Verifique os dados antes do envio. Ao enviar, sua solicitação entrará
                    diretamente na fila de orçamentos e atendimento da AltGruas.
                  </p>
                </div>

                {/* Resumo Card */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                  {/* Equipamento */}
                  <div className="flex items-start justify-between pb-3 border-b border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Equipamento Selecionado
                      </span>
                      <p className="font-black text-base text-[#002B49] mt-0.5">
                        {nomeTipoEquipamento}
                      </p>
                      <Badge className="bg-[#EA6A1E] text-white font-bold text-[10px] mt-1">
                        {finalidadeLabel}
                      </Badge>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => voltarEtapa(1)}
                      className="text-xs text-slate-500 hover:text-slate-900 h-8"
                    >
                      Alterar
                    </Button>
                  </div>

                  {/* Contato e Construtora */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Solicitante:</span>
                      <strong className="text-slate-900">{nome}</strong>
                      {cargo && <span className="text-slate-500 block text-[11px]">{cargo}</span>}
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">
                        Empresa / Construtora:
                      </span>
                      <strong className="text-slate-900">{empresa}</strong>
                      {cidadeObra && (
                        <span className="text-slate-500 block text-[11px]">Obra: {cidadeObra}</span>
                      )}
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">Telefone / WhatsApp:</span>
                      <span className="font-mono font-semibold text-slate-900">{telefone}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[11px]">E-mail:</span>
                      <span className="font-mono text-slate-900">{email}</span>
                    </div>
                  </div>

                  {/* Detalhes do Equipamento */}
                  {(modeloReferencia || alturaOuLanca) && (
                    <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                      {modeloReferencia && (
                        <div>
                          <span className="text-slate-400 block text-[11px]">Modelo / Série:</span>
                          <span className="font-semibold text-slate-900">{modeloReferencia}</span>
                        </div>
                      )}
                      {alturaOuLanca && (
                        <div>
                          <span className="text-slate-400 block text-[11px]">
                            {tipoEquipamento === 'grua' ? 'Lança / Altura:' : 'Torre / Paradas:'}
                          </span>
                          <span className="font-semibold text-slate-900">{alturaOuLanca}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Necessidade */}
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-slate-400 block text-[11px] mb-1">
                      Necessidade Informada:
                    </span>
                    <p className="bg-white p-3 rounded-xl border border-slate-200 text-slate-800 whitespace-pre-wrap">
                      {necessidade}
                    </p>
                  </div>
                </div>

                {/* Botão de Envio Principal da Etapa 3 */}
                <div className="space-y-2 pt-2">
                  <div className="flex flex-col sm:flex-row items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => voltarEtapa(2)}
                      disabled={enviando}
                      className="w-full sm:w-auto h-12 px-5 text-xs font-semibold rounded-xl"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Editar Dados
                    </Button>

                    <Button
                      type="button"
                      onClick={handleSubmitFinal}
                      disabled={enviando}
                      className="w-full sm:flex-1 bg-[#EA6A1E] hover:bg-[#d45d17] text-white font-bold text-sm h-12 rounded-xl shadow-lg shadow-[#EA6A1E]/30 flex items-center justify-center gap-2 transition-all min-h-[48px]"
                    >
                      {enviando ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-white" />
                          <span>Gravando solicitação no banco...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>Enviar Solicitação para a AltGruas</span>
                        </>
                      )}
                    </Button>
                  </div>

                  <p className="text-[11px] text-center text-slate-500 pt-1">
                    Ao enviar, a solicitação é registrada no banco do AltGruas Control e notifica a
                    equipe interna.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card de Contato Fixo AltGruas sempre visível nas telas do wizard */}
        <div className="mt-6">
          <CardContatoFixoAltGruas />
        </div>
      </main>

      {/* Rodapé institucional com regra NeRo */}
      <footer className="max-w-3xl w-full mx-auto text-center pt-6 pb-2 border-t border-white/10 text-[11px] text-slate-400">
        <p>
          AltGruas Control &copy; {new Date().getFullYear()} · Apoio à rastreabilidade e organização
          de controles conforme NR-18 e NR-35. Liberação técnica depende de profissional legalmente
          habilitado.
        </p>
      </footer>
    </div>
  )
}

export default SolicitarAcessoPublico
