import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  AlertTriangle,
  Lightbulb,
  ThumbsUp,
  MessageSquare,
  Paperclip,
  CheckCircle2,
  Clock,
  X,
  LifeBuoy,
  ArrowLeft,
  Lock,
} from 'lucide-react'

/**
 * Suporte — AltGruas Control.
 *
 * Pedido do Samps (22/11): uma aba em todos os apps onde o usuário descreve o
 * que deu errado, sugere uma melhoria ou relata qualquer coisa relevante para
 * a operação do app.
 *
 * O app preenche sozinho a tela, o navegador e a versão: é o que mais ajuda a
 * resolver o problema, e o usuário não deveria ter de lembrar disso.
 */

type Tipo = 'problema' | 'sugestao' | 'elogio' | 'outro'

const TIPOS: { id: Tipo; rotulo: string; desc: string; icone: typeof AlertTriangle }[] = [
  {
    id: 'problema',
    rotulo: 'Algo não funcionou',
    desc: 'Erro, tela travada ou dado errado',
    icone: AlertTriangle,
  },
  {
    id: 'sugestao',
    rotulo: 'Tenho uma sugestão',
    desc: 'Função que falta ou que pode melhorar',
    icone: Lightbulb,
  },
  {
    id: 'elogio',
    rotulo: 'Está funcionando bem',
    desc: 'Algo que resolveu o seu dia',
    icone: ThumbsUp,
  },
  {
    id: 'outro',
    rotulo: 'Outro assunto',
    desc: 'O que não se encaixa acima',
    icone: MessageSquare,
  },
]

interface Chamado {
  id: string
  tipo: Tipo
  titulo: string
  descricao: string
  status: string
  resposta: string | null
  respondido_em: string | null
  created_at: string
  anexo_url: string | null
}

const STATUS_ROTULO: Record<string, string> = {
  aberto: 'Aberto',
  em_analise: 'Em análise',
  resolvido: 'Resolvido',
  descartado: 'Descartado',
}

const dataBR = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('pt-BR')
}

export default function Suporte() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [tipo, setTipo] = useState<Tipo>('problema')
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [chamados, setChamados] = useState<Chamado[]>([])
  const [carregando, setCarregando] = useState(true)
  const [aberto, setAberto] = useState<Chamado | null>(null)
  const inputArquivo = useRef<HTMLInputElement>(null)

  const carregar = async () => {
    if (!user?.id) return
    setCarregando(true)
    try {
      const { data, error } = await supabase
        .from('chamados_suporte')
        .select('*')
        .eq('usuario_id', user.id)
        .order('created_at', { ascending: false })
      if (!error && data) setChamados(data as Chamado[])
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  /**
   * Sair sem enviar nada (correção de 26/11/2026).
   * Antes não existia: quem entrava no Suporte só para conhecer ficava preso e
   * a única saída era fechar o app.
   */
  const voltar = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.id) return
    if (descricao.trim().length < 10) {
      toast({
        title: 'Descreva com um pouco mais de detalhe',
        description: 'Pelo menos uma frase ajuda a entender o que aconteceu.',
        variant: 'destructive',
      })
      return
    }
    setEnviando(true)
    try {
      let anexo_url: string | null = null

      // Anexo vai para o bucket público de suporte, se existir.
      if (arquivo) {
        const nome = `${user.id}/${Date.now()}-${arquivo.name.replace(/[^\w.-]/g, '_')}`
        const up = await supabase.storage.from('suporte').upload(nome, arquivo)
        if (!up.error) {
          const pub = supabase.storage.from('suporte').getPublicUrl(nome)
          anexo_url = pub.data.publicUrl
        }
      }

      const { error } = await supabase.from('chamados_suporte').insert({
        usuario_id: user.id,
        tipo,
        titulo: titulo.trim() || descricao.trim().slice(0, 80),
        descricao: descricao.trim(),
        tela: window.location.pathname,
        navegador: navigator.userAgent.slice(0, 200),
        versao_app:
          (document.querySelector('meta[name="app-version"]') as HTMLMetaElement)?.content || '',
        anexo_url,
        status: 'aberto',
      })

      if (error) throw error

      setEnviado(true)
      setTitulo('')
      setDescricao('')
      setArquivo(null)
      carregar()
    } catch {
      toast({
        title: 'Não foi possível enviar',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setEnviando(false)
    }
  }

  const inputCls =
    'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#004A99]/25 focus:border-[#004A99] transition'

  if (enviado) {
    return (
      <div className="max-w-xl mx-auto space-y-4">
        <div className="bg-[#004A99] text-white rounded-3xl p-8 text-center shadow-xl">
          <CheckCircle2 className="w-12 h-12 mx-auto text-white" />
          <h2 className="text-xl font-black uppercase mt-3">Chamado registrado</h2>
          <p className="text-xs text-white/90 mt-2 leading-relaxed">
            Ele já está na lista abaixo como <b>Aberto</b>. Quando houver resposta, ela aparece
            aqui.
          </p>
        </div>
        <Button
          onClick={() => {
            setEnviado(false)
            setTipo('problema')
          }}
          className="w-full h-12 bg-[#F48024] hover:bg-[#DD5D12] text-white font-bold rounded-xl"
        >
          Enviar outro
        </Button>
        <Button
          onClick={voltar}
          variant="outline"
          className="w-full h-12 border-slate-300 text-slate-700 font-bold rounded-xl"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" />
          Voltar ao app
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Saída sempre visível, sem exigir preenchimento (correção de 26/11/2026) */}
      <button
        type="button"
        onClick={voltar}
        className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-slate-500 hover:text-[#004A99] transition-colors -mb-2"
        aria-label="Voltar sem enviar nada"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar
      </button>

      {/* cabeçalho na identidade do Control — agora dizendo PARA QUE SERVE a tela */}
      <div className="bg-[#004A99] text-white rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-56 h-56 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="relative z-10 flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F48024] flex items-center justify-center shrink-0">
            <LifeBuoy className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-black uppercase tracking-tight">
              Como podemos ajudar?
            </h1>
            <p className="text-xs md:text-sm text-white/90 mt-1.5 leading-relaxed max-w-lg">
              Este é o canal direto com a equipe do <strong>AltGruas Control</strong>. Use para{' '}
              <strong>tirar dúvidas</strong> de uso, <strong>reportar um problema</strong> (erro,
              tela travada, equipamento ou dado errado) ou <strong>enviar uma sugestão</strong> do
              que falta no dia a dia da operação. A gente lê tudo.
            </p>
            <p className="text-[11px] text-white/70 mt-2 leading-relaxed flex items-start gap-1.5 max-w-lg">
              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F48024]" />
              Não precisa preencher nada para sair: toque em Voltar. O que você enviar aparece em
              "Meus chamados", com a resposta da equipe.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={enviar} className="space-y-4">
        {/* seletor de tipo */}
        <Card className="border-slate-200 shadow-sm rounded-3xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-xs font-black uppercase text-slate-500 tracking-wider">
              Sobre o que é?
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2.5">
            {TIPOS.map((t) => {
              const Icone = t.icone
              const ativo = tipo === t.id
              return (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setTipo(t.id)}
                  className={
                    'text-left rounded-2xl border p-3.5 transition-all ' +
                    (ativo
                      ? 'border-[#004A99] bg-[#004A99]/5 ring-1 ring-[#004A99]/25'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50')
                  }
                >
                  <Icone className={'w-5 h-5 ' + (ativo ? 'text-[#004A99]' : 'text-slate-400')} />
                  <div className="text-xs font-bold text-[#1A1A1A] mt-2 leading-tight">
                    {t.rotulo}
                  </div>
                  <div className="text-[10.5px] text-slate-500 mt-0.5 leading-snug">{t.desc}</div>
                </button>
              )
            })}
          </CardContent>
        </Card>

        {/* descrição */}
        <Card className="border-slate-200 shadow-sm rounded-3xl">
          <CardContent className="pt-5 space-y-4">
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
                Descreva
              </label>
              <Textarea
                className={inputCls + ' mt-1.5 min-h-[120px]'}
                placeholder={
                  tipo === 'problema'
                    ? 'O que você estava fazendo quando aconteceu? O que apareceu na tela?'
                    : tipo === 'sugestao'
                      ? 'Que função faria diferença no seu dia? Como você resolve isso hoje?'
                      : 'Escreva aqui.'
                }
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
              />
              <div className="flex justify-between mt-1.5">
                <span className="text-[10.5px] text-slate-500">
                  A tela, o navegador e a versão são anexados automaticamente.
                </span>
                <span
                  className={
                    'text-[10.5px] font-bold ' +
                    (descricao.length < 10 ? 'text-slate-400' : 'text-emerald-600')
                  }
                >
                  {descricao.length}
                </span>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
                Assunto <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <Input
                className={inputCls + ' mt-1.5'}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value.slice(0, 140))}
                placeholder="Um resumo em uma linha"
              />
            </div>

            <div>
              <label className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
                Print da tela{' '}
                <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <input
                ref={inputArquivo}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setArquivo(e.target.files?.[0] || null)}
              />
              {arquivo ? (
                <div className="mt-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                  <Paperclip className="w-4 h-4 text-[#004A99] shrink-0" />
                  <span className="text-xs font-medium truncate flex-1">{arquivo.name}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setArquivo(null)
                      if (inputArquivo.current) inputArquivo.current.value = ''
                    }}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => inputArquivo.current?.click()}
                  className="mt-1.5 w-full border border-dashed border-slate-300 rounded-xl py-4 text-[11.5px] font-bold text-slate-500 hover:border-[#004A99]/50 hover:text-[#004A99] transition flex items-center justify-center gap-2"
                >
                  <Paperclip className="w-4 h-4" /> Anexar uma imagem
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        <Button
          type="submit"
          disabled={enviando}
          className="w-full h-12 bg-[#F48024] hover:bg-[#DD5D12] text-white font-black uppercase text-xs tracking-wide rounded-xl shadow-lg disabled:opacity-60"
        >
          {enviando ? 'Enviando…' : 'Enviar chamado'}
        </Button>
      </form>

      {/* meus chamados */}
      <div>
        <div className="text-[11px] font-black uppercase text-slate-500 tracking-wider mb-2.5">
          Meus chamados
        </div>

        {carregando && <div className="text-center text-xs text-slate-400 py-4">Carregando…</div>}

        <div className="space-y-2.5">
          {chamados.map((c) => {
            const t = TIPOS.find((x) => x.id === c.tipo)
            const Icone = t?.icone || MessageSquare
            const st = c.status || 'aberto'
            return (
              <button
                key={c.id}
                onClick={() => setAberto(c)}
                className="w-full text-left bg-white rounded-2xl border border-slate-200 p-4 hover:border-[#004A99]/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Icone className="w-4 h-4 text-[#004A99] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#1A1A1A] truncate">{c.titulo}</div>
                      <div className="text-[10.5px] text-slate-500 mt-0.5">
                        {dataBR(c.created_at)}
                        {c.resposta ? ' · respondido' : ''}
                      </div>
                    </div>
                  </div>
                  <span
                    className={
                      'text-[9px] font-black uppercase px-2 py-0.5 rounded-full shrink-0 ' +
                      (st === 'resolvido'
                        ? 'bg-emerald-100 text-emerald-700'
                        : st === 'em_analise'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-500')
                    }
                  >
                    {STATUS_ROTULO[st] || st}
                  </span>
                </div>
              </button>
            )
          })}

          {!carregando && chamados.length === 0 && (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              Nenhum chamado ainda. O que você enviar aparece aqui com a resposta.
            </div>
          )}
        </div>
      </div>

      {/* detalhe */}
      {aberto && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-black text-[#1A1A1A]">{aberto.titulo}</div>
                <div className="text-[10.5px] text-slate-500 mt-0.5">
                  {dataBR(aberto.created_at)} · {STATUS_ROTULO[aberto.status] || aberto.status}
                </div>
              </div>
              <button
                onClick={() => setAberto(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-700 mt-3 whitespace-pre-line leading-relaxed">
              {aberto.descricao}
            </p>

            {aberto.anexo_url && (
              <img
                src={aberto.anexo_url}
                alt="Anexo"
                className="mt-3 rounded-xl border border-slate-200 max-h-56 object-contain w-full"
              />
            )}

            {aberto.resposta ? (
              <div className="mt-4 rounded-xl bg-[#004A99]/5 border border-[#004A99]/20 p-3.5">
                <div className="text-[10px] font-black uppercase text-[#004A99] tracking-wider">
                  Resposta da equipe
                </div>
                <p className="text-xs text-slate-800 mt-1.5 whitespace-pre-line leading-relaxed">
                  {aberto.resposta}
                </p>
                {aberto.respondido_em && (
                  <div className="text-[10px] text-slate-500 mt-1.5">
                    {dataBR(aberto.respondido_em)}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-xl bg-slate-50 p-3.5 flex items-center gap-2 text-[11px] text-slate-500">
                <Clock className="w-4 h-4 shrink-0" /> Seu chamado está na fila. A resposta aparece
                aqui.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
