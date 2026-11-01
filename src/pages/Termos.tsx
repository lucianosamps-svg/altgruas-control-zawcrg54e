import React, { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import {
  ShieldCheck,
  ShieldAlert,
  FileText,
  CheckCircle2,
  AlertCircle,
  LogOut,
  ArrowRight,
  Clock,
  Lock,
  ArrowLeft,
  RefreshCw,
  Info,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import {
  SECOES_TERMOS_USO,
  VERSAO_TERMOS_ATUAL,
  DATA_VIGENCIA_TERMOS,
  EMISSOR_TERMOS,
} from '@/data/termosUsoData'
import {
  TEXTO_RESUMO_POLITICA_SECAO_11,
  CONTATO_PLANTAO_ALTGRUAS,
} from '@/services/politicaUsoService'
import { ModalPoliticaUso } from '@/components/ModalPoliticaUso'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

export default function Termos() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const modoLeituraParam = searchParams.get('modo') === 'leitura'

  const {
    session,
    user,
    profile,
    termosAceitos,
    termosAceitosEm,
    aceitarTermos,
    signOut,
    reverificarTermos,
    erroVerificacaoTermos,
  } = useAuth()

  const [aceitando, setAceitando] = useState(false)
  const [erroLocal, setErroLocal] = useState<string | null>(null)
  const [reverificando, setReverificando] = useState(false)
  const [modalPoliticaOpen, setModalPoliticaOpen] = useState(false)

  // Modo leitura: usuário anônimo ou usuário que clicou expressamente em "Modo Leitura"
  // Se usuário estiver autenticado e já tiver aceito, também pode ler à vontade
  const isModoLeitura = modoLeituraParam || (!session && !user)

  // Handler de aceite
  const handleAceitar = async () => {
    setErroLocal(null)
    setAceitando(true)

    try {
      const res = await aceitarTermos()
      if (res.sucesso) {
        toast.success('Termos de Uso aceitos com sucesso!', {
          description: 'Acesso liberado ao AltGruas Control.',
        })
        // Redireciona para a raiz (IndexRoute enviará construtora para /portal e interno para /)
        navigate('/', { replace: true })
      } else {
        const msg =
          res.error ||
          'Falha ao registrar seu aceite no servidor. Verifique sua conexão e tente novamente.'
        setErroLocal(msg)
        toast.error('Não foi possível registrar o aceite.')
      }
    } catch (err: any) {
      setErroLocal(err?.message || 'Erro inesperado ao registrar aceite.')
      toast.error('Erro de conexão ao salvar aceite.')
    } finally {
      setAceitando(false)
    }
  }

  // Handler de logout discreto
  const handleSair = async () => {
    try {
      await signOut()
      toast.success('Sessão encerrada com sucesso.')
      navigate('/login', { replace: true })
    } catch {
      toast.error('Erro ao encerrar sessão.')
    }
  }

  // Tentar reconectar / reverificar
  const handleTentarNovamente = async () => {
    setReverificando(true)
    setErroLocal(null)
    try {
      const ok = await reverificarTermos()
      if (ok) {
        toast.success('Aceite validado com sucesso!')
        navigate('/', { replace: true })
      } else {
        toast.info('Termos pendentes de aceite.')
      }
    } catch {
      toast.error('Não foi possível conectar ao servidor.')
    } finally {
      setReverificando(false)
    }
  }

  const dataFormatada = termosAceitosEm
    ? new Date(termosAceitosEm).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#1D2A32] font-sans antialiased flex flex-col justify-between selection:bg-[#FF8C42]/20">
      {/* CABEÇALHO FIXO SUPERIOR */}
      <header className="sticky top-0 z-30 bg-[#0F4C5C] text-white shadow-md border-b border-[#0F4C5C]/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FF8C42] flex items-center justify-center text-white shadow-md shadow-[#FF8C42]/30 shrink-0">
              <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div className="truncate">
              <div className="flex items-baseline gap-1.5">
                <span className="font-extrabold text-lg text-white leading-none">AltGruas</span>
                <span className="text-[10px] uppercase tracking-widest text-[#FF8C42] font-bold">
                  Control
                </span>
              </div>
              <p className="text-[11px] text-white/80 truncate">
                Termos de Uso, Rastreabilidade & Confidencialidade
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isModoLeitura ? (
              <Button
                variant="outline"
                size="sm"
                asChild
                className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-9"
              >
                <Link to={session ? '/' : '/login'}>
                  <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                  <span>{session ? 'Voltar ao App' : 'Voltar ao Login'}</span>
                </Link>
              </Button>
            ) : (
              <button
                type="button"
                onClick={handleSair}
                className="text-xs text-white/80 hover:text-white hover:underline flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title="Encerrar sessão atual"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sair da conta</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ÁREA CENTRAL DO DOCUMENTO */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
        {/* BANNER DE INSTRUÇÃO DE ACEITE OBRIGATÓRIO */}
        {!isModoLeitura && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200/90 p-4 md:p-5 shadow-sm flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-5 h-5 text-[#FF8C42]" />
            </div>
            <div className="space-y-1 text-xs">
              <h3 className="font-bold text-amber-950 text-sm">
                Aceite Obrigatório antes de Acessar o App
              </h3>
              <p className="text-amber-900 leading-relaxed">
                Olá, <strong>{profile?.nome || user?.email || 'Usuário'}</strong>. Para garantir a
                segurança jurídica, rastreabilidade técnica e integridade das informações da sua
                obra e frota, leia atentamente as cláusulas e diretrizes regulatórias abaixo e
                clique em <strong>"De acordo — Acessar o App"</strong> no rodapé para prosseguir.
              </p>
              {profile?.papel && (
                <p className="text-[11px] text-amber-800/80 font-medium">
                  Perfil de acesso identificado:{' '}
                  <span className="font-semibold">{profile.papel.replace('_', ' ')}</span>
                  {profile.construtoraNome ? ` · ${profile.construtoraNome}` : ''}
                </p>
              )}
            </div>
          </div>
        )}

        {/* STATUS SE JÁ ACEITO ANTERIORMENTE */}
        {termosAceitos && dataFormatada && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-emerald-950">
                Termos Vigentes já aceitos por este usuário
              </p>
              <p className="text-emerald-800 text-[11px] mt-0.5">
                Aceite formal da versão <strong>{VERSAO_TERMOS_ATUAL}</strong> registrado em{' '}
                <strong>{dataFormatada}</strong>.
              </p>
            </div>
          </div>
        )}

        {/* MENSAGEM DE ERRO (REDE OU SUPABASE) */}
        {(erroLocal || erroVerificacaoTermos) && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-900 flex items-start justify-between gap-3 animate-shake">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-rose-950">
                  Atenção — Não foi possível validar o aceite
                </p>
                <p className="text-rose-800 leading-relaxed leading-normal">
                  {erroLocal || erroVerificacaoTermos}
                </p>
                <p className="text-[11px] text-rose-700">
                  Por exigência de governança e rastreabilidade, o acesso ao app permanece bloqueado
                  até que o aceite seja persistido com segurança no servidor.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleTentarNovamente}
              disabled={reverificando}
              className="bg-white hover:bg-rose-100/50 text-rose-800 border-rose-300 text-xs shrink-0 h-8"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1 ${reverificando ? 'animate-spin' : ''}`} />
              Reconectar
            </Button>
          </div>
        )}

        {/* CORPO DO DOCUMENTO (ROLAGEM LIVRE) */}
        <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 md:p-10 space-y-8">
          {/* TOPO DO DOCUMENTO */}
          <div className="border-b border-slate-200 pb-6 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] font-bold">
                <FileText className="w-3.5 h-3.5" />
                Versão {VERSAO_TERMOS_ATUAL}
              </span>
              <span className="text-slate-500 font-medium">Vigência: {DATA_VIGENCIA_TERMOS}</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight pt-1">
                  Política de Uso, Rastreabilidade & Confidencialidade
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  AltGruas Control — Gestão de Frota, Gruas e Elevadores de Cremalheira (
                  {EMISSOR_TERMOS})
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalPoliticaOpen(true)}
                className="border-[#0F4C5C]/30 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 text-xs font-bold shrink-0 self-start sm:self-auto gap-1.5"
              >
                <FileText className="w-3.5 h-3.5 text-[#FF8C42]" />
                Ver Política Integral
              </Button>
            </div>
          </div>

          {/* BOX SEÇÃO 11 — TEXTO RESUMIDO DA POLÍTICA DE USO (VERBATIM) */}
          <div className="rounded-2xl bg-amber-50/90 border border-amber-300 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#FF8C42]" />
                Política de Uso do AltGruas Control — Seção 11
              </span>
              <Badge className="bg-amber-200 text-amber-900 border-amber-300 text-[10px] font-bold">
                Versão 1.1 — 18 de outubro de 2026
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-amber-950 leading-relaxed font-medium italic">
              "{TEXTO_RESUMO_POLITICA_SECAO_11}"
            </p>
            <div className="pt-2 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <span className="font-semibold">{CONTATO_PLANTAO_ALTGRUAS.textoContato}</span>
              <button
                type="button"
                onClick={() => setModalPoliticaOpen(true)}
                className="font-bold text-[#0F4C5C] hover:underline"
              >
                Abrir documento integral &rarr;
              </button>
            </div>
          </div>

          {/* BOX DE AVISO REGULATÓRIO NERO EM DESTAQUE */}
          <DisclaimerConformidade variant="box" />

          {/* SEÇÕES NUMERADAS */}
          <div className="space-y-7">
            {SECOES_TERMOS_USO.map((secao) => (
              <section key={secao.numero} className="space-y-2.5">
                <h2 className="text-sm sm:text-base font-bold text-[#0F4C5C] flex items-baseline gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#0F4C5C]/10 text-[#0F4C5C] text-xs font-black shrink-0">
                    {secao.numero}
                  </span>
                  <span>{secao.titulo}</span>
                </h2>

                <div className="pl-8 space-y-2 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  {secao.conteudo.map((paragrafo, idx) => (
                    <p key={idx}>{paragrafo}</p>
                  ))}

                  {secao.destaque && (
                    <div className="mt-2 p-3 rounded-xl bg-slate-50 border-l-4 border-[#FF8C42] text-xs font-semibold text-slate-800">
                      {secao.destaque}
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>

          {/* SÍNTESE FINAL DE CONCORDÂNCIA */}
          <div className="border-t border-slate-200 pt-6 space-y-3">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed space-y-2">
              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#0F4C5C]" />
                Declaração de Ciência e Aceite Eletrônico
              </p>
              <p>
                Ao clicar em <strong>"De acordo — Acessar o App"</strong>, você declara estar ciente
                e de pleno acordo com todas as cláusulas acima transcritas, assumindo a
                responsabilidade pela veracidade dos apontamentos operacionais, guarda e sigilo de
                suas credenciais individuais de login, e ciência inequívoca de que os registros
                deste sistema constituem apoio à rastreabilidade técnica conforme NR-18 e NR-35.
              </p>
            </div>
          </div>
        </article>
      </main>

      {/* BARRA / RODAPÉ DA TELA COM AÇÕES */}
      <footer className="sticky bottom-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200/90 shadow-lg py-4 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Lado esquerdo: Direitos autorais & versão */}
          <div className="text-center sm:text-left text-xs text-slate-500 space-y-0.5">
            <p className="font-semibold text-slate-700">
              © {new Date().getFullYear()} AltGruas Control
            </p>
            <p className="text-[11px] text-slate-400">
              Gestão de Frota, Gruas e Elevadores de Cremalheira · Apoio à rastreabilidade NR-18 /
              NR-35
            </p>
            <p className="text-[10px] text-amber-700/90 font-medium">
              * Rascunho sólido para revisão jurídica.
            </p>
          </div>

          {/* Lado direito: Botões de ação */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            {isModoLeitura ? (
              <Button
                asChild
                className="w-full sm:w-auto bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs h-11 px-6 rounded-xl shadow-md"
              >
                <Link to={session ? '/' : '/login'}>
                  <span>{session ? 'Prosseguir ao App' : 'Ir para o Login'}</span>
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Link>
              </Button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleSair}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors px-3 py-2 rounded-lg"
                >
                  Sair (Logout)
                </button>

                <Button
                  onClick={handleAceitar}
                  disabled={aceitando}
                  className="flex-1 sm:flex-none bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold text-xs h-11 px-6 rounded-xl shadow-md transition-all hover:shadow-lg flex items-center justify-center gap-2"
                >
                  {aceitando ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Registrando aceite...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>De acordo — Acessar o App</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </footer>
      {/* MODAL COM TEXTO INTEGRAL DA POLÍTICA DE USO */}
      <ModalPoliticaUso open={modalPoliticaOpen} onOpenChange={setModalPoliticaOpen} />
    </div>
  )
}
