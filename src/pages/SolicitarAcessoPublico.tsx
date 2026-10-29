import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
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
  Clock,
  Sparkles,
} from 'lucide-react'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import { ModalTutorialOrcamento } from '@/components/ModalTutorialOrcamento'
import { supabase } from '@/lib/supabase/client'
import { toast } from 'sonner'

const STORAGE_RATE_LIMIT_KEY = 'altgruas_public_solicitacao_ts'
const INTERVALO_RATE_LIMIT_MS = 60 * 1000 // 60s entre envios pelo mesmo navegador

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
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [cargo, setCargo] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [honeypot, setHoneypot] = useState('') // anti-bot spam protection
  const [enviando, setEnviando] = useState(false)
  const [sucesso, setSucesso] = useState(false)
  const [solicitacaoIdCriada, setSolicitacaoIdCriada] = useState<string | null>(null)
  const [tutorialOrcamentoAberto, setTutorialOrcamentoAberto] = useState(false)

  const handleTelefoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTelefone(formatarTelefone(e.target.value))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // 1. Proteção Honeypot: bots costumam preencher todos os campos do formulário
    if (honeypot) {
      console.warn('Bot detectado via honeypot. Envio ignorado.')
      setSucesso(true)
      return
    }

    // 2. Validações mínimas obrigatórias
    const nomeLimpo = nome.trim()
    const emailLimpo = email.trim().toLowerCase()
    const telefoneLimpo = telefone.trim()
    const empresaLimpa = empresa.trim()
    const cargoLimpo = cargo.trim()
    const mensagemLimpa = mensagem.trim()

    if (!nomeLimpo || !emailLimpo || !telefoneLimpo || !empresaLimpa || !mensagemLimpa) {
      toast.error('Preencha todos os campos obrigatórios (*).')
      return
    }

    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
    if (!emailRegex.test(emailLimpo)) {
      toast.error('Informe um e-mail profissional válido.')
      return
    }

    const telNumeros = telefoneLimpo.replace(/\D/g, '')
    if (telNumeros.length < 10) {
      toast.error('Informe um telefone com DDD válido (ao menos 10 dígitos).')
      return
    }

    // 3. Proteção contra envio repetido em curto intervalo (Rate Limiting simples)
    try {
      const ultimoEnvioStr = localStorage.getItem(STORAGE_RATE_LIMIT_KEY)
      if (ultimoEnvioStr) {
        const diff = Date.now() - parseInt(ultimoEnvioStr, 10)
        if (diff < INTERVALO_RATE_LIMIT_MS) {
          const segundosRestantes = Math.ceil((INTERVALO_RATE_LIMIT_MS - diff) / 1000)
          toast.info(
            `Aguarde ${segundosRestantes} segundos antes de enviar outra solicitação pelo mesmo navegador.`,
          )
          return
        }
      }
    } catch {
      // Ignora erro de storage desabilitado
    }

    setEnviando(true)

    try {
      // Descrição completa que alimenta a fila de solicitações e cotações da AltGruas
      const descricaoFinal = cargoLimpo
        ? `[Solicitação Pública]\nEmpresa: ${empresaLimpa}\nCargo/Função: ${cargoLimpo}\nContato: ${telefoneLimpo} | ${emailLimpo}\n\nNecessidade informada:\n${mensagemLimpa}`
        : `[Solicitação Pública]\nEmpresa: ${empresaLimpa}\nContato: ${telefoneLimpo} | ${emailLimpo}\n\nNecessidade informada:\n${mensagemLimpa}`

      const payload = {
        tipo: 'cotacao_comercial',
        tipo_fluxo: 'orcamento',
        status: 'recebida',
        urgencia: 'normal',
        origem: 'pagina_publica',
        empresa_solicitante: empresaLimpa,
        cargo_solicitante: cargoLimpo || null,
        solicitante_nome: nomeLimpo,
        solicitante_email: emailLimpo,
        contato_telefone: telefoneLimpo,
        descricao: descricaoFinal,
        interesse_comercial: `Atendimento / Acesso / Cotação — ${empresaLimpa}`,
        recebida_em: new Date().toISOString(),
      }

      // 4. Gravação direta no Supabase com cliente anon
      // INSERT-only na tabela solicitacoes_servico.
      // NÃO encadeamos .select() porque anon não tem permissão de leitura por segurança.
      const { error } = await supabase.from('solicitacoes_servico').insert(payload)

      if (error) {
        console.error('Erro ao gravar solicitação pública:', error)
        toast.error(
          'Não foi possível registrar no banco no momento. Você pode usar o botão de WhatsApp abaixo para falar com nosso plantão.',
        )
        return
      }

      // Registra timestamp do rate limit
      try {
        localStorage.setItem(STORAGE_RATE_LIMIT_KEY, Date.now().toString())
      } catch {
        // ignora
      }

      setSucesso(true)
      toast.success('Sua solicitação foi registrada na fila da AltGruas!')

      // 5. Dispara notificação interna assíncrona (Edge Function notificar-solicitacao-servico)
      supabase.functions
        .invoke('notificar-solicitacao-servico', {
          body: {
            tipo: 'cotacao_comercial',
            tipoFluxo: 'orcamento',
            urgencia: 'normal',
            origem: 'pagina_publica',
            contatoTelefone: telefoneLimpo,
            interesseComercial: `Solicitação Pública: ${empresaLimpa} (${nomeLimpo})`,
            descricao: descricaoFinal,
            construtoraNome: empresaLimpa,
            solicitanteNome: nomeLimpo,
            solicitanteEmail: emailLimpo,
            dataHora: new Date().toLocaleString('pt-BR'),
          },
        })
        .catch((notifErr) => {
          console.warn('Aviso ao notificar equipe AltGruas da solicitação pública:', notifErr)
        })
    } catch (err: any) {
      console.error('Falha ao processar solicitação:', err)
      toast.error('Erro de conexão ao enviar solicitação.')
    } finally {
      setEnviando(false)
    }
  }

  const handleNovaSolicitacao = () => {
    setNome('')
    setEmail('')
    setTelefone('')
    setEmpresa('')
    setCargo('')
    setMensagem('')
    setHoneypot('')
    setSolicitacaoIdCriada(null)
    setSucesso(false)
  }

  // Mensagem pré-formatada para o WhatsApp como canal extra após o envio
  const mensagemWhatsApp = encodeURIComponent(
    `Olá, equipe AltGruas! Acabei de enviar uma solicitação pelo formulário do app AltGruas Control.\n\n` +
      `*Nome:* ${nome || 'Não informado'}\n` +
      `*Empresa:* ${empresa || 'Não informada'}\n` +
      `*Cargo/Função:* ${cargo || 'Não informado'}\n` +
      `*Telefone:* ${telefone || 'Não informado'}\n` +
      `*E-mail:* ${email || 'Não informado'}\n\n` +
      `*Mensagem/Necessidade:* ${mensagem || 'Gostaria de falar sobre locação/atendimento.'}`,
  )

  const linkWhatsApp = `https://wa.me/${CONTATO_FIXO_ALTGRUAS.whatsappRaw}?text=${mensagemWhatsApp}`

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-[#002B49] to-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 md:p-8">
      {/* Topo / Barra de Navegação */}
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between pb-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EA6A1E] text-white flex items-center justify-center font-black shadow-lg shadow-[#EA6A1E]/30">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
              AltGruas Control
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EA6A1E]/20 text-[#EA6A1E] border border-[#EA6A1E]/40 uppercase tracking-wider">
                Solicitação
              </span>
            </h1>
            <p className="text-[11px] text-slate-300">
              Rastreabilidade técnica NR-18/NR-35 · Locação & Atendimento Especializado
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setTutorialOrcamentoAberto(true)}
            className="text-xs font-semibold text-slate-200 hover:text-white border-white/20 bg-white/5 hover:bg-white/10 gap-1.5 h-8 px-3"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#EA6A1E]" />
            <span className="hidden sm:inline">Tutorial do</span> Orçamento
          </Button>

          <Link
            to="/login"
            className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:border-white/30 transition-all bg-white/5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Já tem acesso?</span> Login
          </Link>
        </div>
      </header>

      {/* Conteúdo Central */}
      <main className="max-w-2xl w-full mx-auto my-8">
        <Card className="border-2 border-[#002B49]/40 bg-white text-slate-900 shadow-2xl rounded-3xl overflow-hidden">
          {/* Header estilizado AltGruas (#002B49 com destaque #EA6A1E) */}
          <CardHeader className="bg-[#002B49] text-white p-6 sm:p-8 border-b-4 border-[#EA6A1E] relative overflow-hidden">
            <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-48 h-48 bg-[#EA6A1E]/10 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[#EA6A1E] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Solicite seu Acesso / Orçamento</span>
              </div>
              <CardTitle className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {sucesso ? 'Solicitação Gravada com Sucesso!' : 'Solicite Atendimento ou Acesso'}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xl">
                {sucesso
                  ? 'Sua solicitação foi registrada no banco de dados da AltGruas e entrou diretamente na nossa fila interna de atendimento.'
                  : 'Preencha seus dados para solicitar acesso ao app, proposta de locação de gruas/elevadores ou atendimento técnico especializado. Nossa equipe entrará em contato.'}
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="p-6 sm:p-8">
            {sucesso ? (
              <div className="space-y-6 animate-fade-in">
                {/* Ícone de Sucesso e Mensagem Principal */}
                <div className="text-center space-y-3 py-2">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner ring-4 ring-emerald-50">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900">
                    Solicitação enviada — a AltGruas entrará em contato!
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    Sua mensagem foi <strong>gravada no sistema</strong> sob o fluxo de{' '}
                    <strong>Orçamento & Atendimento</strong>. Não se preocupe: você não precisa
                    criar conta agora.
                  </p>
                </div>

                {/* Resumo do que foi enviado */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                    <span>Protocolo de Registro</span>
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-bold">
                      Fila de Atendimento
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700 pt-1">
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
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Telefone / WhatsApp:</span>
                      <span className="font-mono font-semibold text-slate-900">{telefone}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">E-mail de Contato:</span>
                      <span className="font-mono text-slate-900">{email}</span>
                    </div>
                  </div>
                  {mensagem && (
                    <div className="pt-2 border-t border-slate-200">
                      <span className="text-slate-400 block text-[11px] mb-1">
                        Mensagem enviada:
                      </span>
                      <p className="bg-white p-3 rounded-xl border border-slate-200 text-slate-800 whitespace-pre-wrap italic">
                        "{mensagem}"
                      </p>
                    </div>
                  )}
                </div>

                {/* Bloco de WhatsApp como OPÇÃO EXTRA após envio */}
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-300 rounded-2xl p-5 space-y-3 shadow-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full inline-block">
                        Opção Extra · Atendimento Imediato
                      </span>
                      <h3 className="text-sm font-bold text-emerald-950">
                        Também fale conosco pelo WhatsApp
                      </h3>
                      <p className="text-xs text-emerald-900/90 leading-relaxed">
                        Sua solicitação já está salva no banco. Se a sua necessidade for urgente ou
                        se preferir agilizar o alinhamento, continue a conversa diretamente com
                        nosso plantão:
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

                  <p className="text-[11px] text-center text-emerald-800">
                    Número do Plantão AltGruas:{' '}
                    <strong>{CONTATO_FIXO_ALTGRUAS.telefoneFormatado}</strong>
                  </p>
                </div>

                {/* Política transparente: AltGruas cadastra contas */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-600 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#002B49]">
                    <ShieldCheck className="w-4 h-4 text-[#EA6A1E]" />
                    <span>Governança e Política de Acesso AltGruas</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Somente a AltGruas cadastra usuários, equipamentos e construtoras no app (a
                    construtora não se auto-cadastra). Pedidos sem contrato prévio são classificados
                    como <strong>Orçamento</strong> e respondidos por nossa equipe técnica e
                    comercial.
                  </p>
                </div>

                {/* Ações inferiores */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleNovaSolicitacao}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 w-full sm:w-auto"
                  >
                    Enviar outra solicitação
                  </Button>
                  <Link
                    to="/login"
                    className="w-full sm:w-auto inline-flex items-center justify-center text-xs font-bold text-white bg-[#002B49] hover:bg-[#072433] px-5 py-2.5 rounded-xl shadow transition-colors"
                  >
                    Ir para tela de login do app
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                {/* Banner informativo de política */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 text-slate-600 space-y-1 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-[#002B49]">
                    <ShieldCheck className="w-4 h-4 text-[#EA6A1E] shrink-0" />
                    <span>Acesso Oficial AltGruas Control</span>
                  </div>
                  <p className="text-[11px]">
                    Envie sua solicitação para a nossa equipe. Seu pedido será registrado
                    diretamente na fila interna da AltGruas (classificado como{' '}
                    <strong>Orçamento / Cotação</strong>). Nenhuma conta de acesso é criada neste
                    momento — o retorno e credenciais são fornecidos após validação da coordenação.
                  </p>
                </div>

                {/* Honeypot invisível (anti-spam para bots) */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website_field">Não preencha este campo:</label>
                  <input
                    id="website_field"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Campos do Formulário */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2 space-y-1">
                    <Label
                      htmlFor="nome"
                      className="text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      <User className="w-3.5 h-3.5 text-[#EA6A1E]" />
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
                    <Label
                      htmlFor="email"
                      className="text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#EA6A1E]" />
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
                    <Label
                      htmlFor="telefone"
                      className="text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#EA6A1E]" />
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
                    <Label
                      htmlFor="empresa"
                      className="text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      <Building className="w-3.5 h-3.5 text-[#EA6A1E]" />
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
                    <Label
                      htmlFor="cargo"
                      className="text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      <Briefcase className="w-3.5 h-3.5 text-[#EA6A1E]" />
                      Cargo / Função
                    </Label>
                    <Input
                      id="cargo"
                      value={cargo}
                      onChange={(e) => setCargo(e.target.value)}
                      placeholder="Ex: Engenheiro de Obra, Gestor, Técnico SST"
                      className="h-10 text-xs rounded-xl"
                      maxLength={80}
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <Label
                      htmlFor="mensagem"
                      className="text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#EA6A1E]" />
                      Mensagem / O que você precisa? *
                    </Label>
                    <Textarea
                      id="mensagem"
                      required
                      rows={4}
                      value={mensagem}
                      onChange={(e) => setMensagem(e.target.value)}
                      placeholder="Descreva sua necessidade: locação de grua torre ou ascensional, elevador cremalheira, manutenção técnica, laudo pericial ou liberação de acesso de equipe de obra."
                      className="text-xs rounded-xl resize-none"
                      maxLength={1000}
                    />
                    <div className="flex justify-between text-[10px] text-slate-400 pt-0.5">
                      <span>Seja o mais específico possível quanto ao modelo ou obra</span>
                      <span>{mensagem.length}/1000</span>
                    </div>
                  </div>
                </div>

                {/* Botão de Envio Principal */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    disabled={enviando}
                    className="w-full bg-[#EA6A1E] hover:bg-[#d45d17] text-white font-bold text-sm h-12 rounded-xl shadow-lg shadow-[#EA6A1E]/30 flex items-center justify-center gap-2 transition-all min-h-[48px]"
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

                {/* Nota de rodapé */}
                <p className="text-[11px] text-center text-slate-500 pt-1">
                  Após o envio, você terá a opção de continuar o contato imediatamente via WhatsApp
                  se preferir.
                </p>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Card de Informações de Contato Fixo AltGruas */}
        <div className="mt-6 p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-slate-300 flex flex-col sm:flex-row items-center justify-between gap-3 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <Building className="w-4 h-4 text-[#EA6A1E]" />
            <span>
              Plantão Geral AltGruas: <strong>{CONTATO_FIXO_ALTGRUAS.telefoneFormatado}</strong>
            </span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <a
              href={`mailto:${CONTATO_FIXO_ALTGRUAS.email}`}
              className="text-slate-300 hover:text-white underline"
            >
              {CONTATO_FIXO_ALTGRUAS.email}
            </a>
            <span className="text-white/20">|</span>
            <span className="text-slate-400">Balneário Camboriú / SC</span>
          </div>
        </div>
      </main>

      {/* Rodapé institucional */}
      <footer className="max-w-3xl w-full mx-auto text-center pt-6 pb-2 border-t border-white/10 text-[11px] text-slate-400">
        <p>
          AltGruas Control &copy; {new Date().getFullYear()} · Apoio à rastreabilidade e organização
          de controles conforme NR-18 e NR-35. Liberação técnica depende de profissional legalmente
          habilitado.
        </p>
      </footer>

      {/* Modal Tutorial do Orçamento */}
      <ModalTutorialOrcamento
        open={tutorialOrcamentoAberto}
        onOpenChange={setTutorialOrcamentoAberto}
      />
    </div>
  )
}

export default SolicitarAcessoPublico
