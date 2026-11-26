import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase/client'
import { Lock, Eye, EyeOff, CheckCircle2, AlertCircle, ShieldCheck, ArrowRight } from 'lucide-react'
import logoAltGruasControl from '@/assets/imagemgerada1792255941688-6ee2c.png'

/**
 * DEFINIR NOVA SENHA — AltGruas Control
 *
 * Criado em 26/11/2026 para fechar um buraco real: o e-mail de recuperação
 * mandava o usuário para `/` (a home) já com sessão de recuperação aberta, e
 * não existia nenhuma tela onde ele digitasse a senha nova. O link era, na
 * prática, um beco sem saída — a senha nunca mudava.
 *
 * Como o Supabase funciona aqui: o link do e-mail volta com `type=recovery` e
 * abre uma sessão temporária. `updateUser({ password })` troca a senha dessa
 * sessão. Depois disso o usuário entra normalmente com a nova.
 *
 * Se o link estiver vencido, não há sessão de recuperação — a tela detecta isso
 * e orienta a pedir outro, em vez de deixar a pessoa tentando.
 */
export default function RedefinirSenha() {
  const navigate = useNavigate()

  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [concluido, setConcluido] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [verificando, setVerificando] = useState(true)
  const [temSessao, setTemSessao] = useState(false)

  // O Supabase processa o hash da URL (#access_token=...&type=recovery) de
  // forma assíncrona. Por isso a checagem de sessão não pode ser síncrona.
  useEffect(() => {
    let vivo = true

    const checar = async () => {
      const { data } = await supabase.auth.getSession()
      if (!vivo) return
      setTemSessao(Boolean(data.session))
      setVerificando(false)
    }

    checar()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (!vivo) return
      if (evento === 'PASSWORD_RECOVERY' || evento === 'SIGNED_IN') {
        if (sessao) setTemSessao(true)
        setVerificando(false)
      }
    })

    return () => {
      vivo = false
      subscription.unsubscribe()
    }
  }, [])

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro(null)

    if (senha.length < 8) {
      setErro('A nova senha deve ter no mínimo 8 caracteres.')
      return
    }
    if (senha !== confirmacao) {
      setErro('As duas senhas digitadas não são iguais.')
      return
    }

    setSalvando(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: senha })
      if (error) {
        const msg = String(error.message || '')
        if (/expired|invalid|session/i.test(msg)) {
          setErro('O link expirou. Peça um novo em "Esqueci minha senha".')
        } else if (/weak|password/i.test(msg)) {
          setErro('A senha não atende aos requisitos. Use pelo menos 8 caracteres.')
        } else {
          setErro(msg || 'Não foi possível salvar a nova senha.')
        }
        return
      }

      setConcluido(true)
      setTimeout(() => navigate('/login', { replace: true }), 2800)
    } catch (err: any) {
      setErro(err?.message || 'Não foi possível salvar a nova senha.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-[#072433] bg-radial-[at_top] from-[#0d3f57] via-[#072433] to-[#041620] flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-md mx-auto">
        <div className="flex justify-center mb-5">
          <img src={logoAltGruasControl} alt="AltGruas Control" className="h-14 object-contain" />
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-white/10 overflow-hidden">
          <div className="bg-[#002B49] text-white p-5 text-center border-b border-white/10">
            <h1 className="text-base font-black tracking-tight">Definir nova senha</h1>
            <p className="text-[11.5px] text-white/80 mt-1 leading-relaxed">
              Escolha uma senha nova para entrar no AltGruas Control.
            </p>
          </div>

          <div className="p-5">
            {concluido ? (
              <div className="space-y-3 text-center py-3">
                <CheckCircle2 className="w-10 h-10 text-[#2A9D8F] mx-auto" />
                <div className="text-sm font-black text-[#0F4C5C]">Senha alterada</div>
                <p className="text-[12px] text-slate-600 leading-relaxed">
                  Estamos levando você para a tela de acesso…
                </p>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#0F4C5C] hover:underline"
                >
                  Entrar agora
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : verificando ? (
              <p className="text-[12px] text-slate-500 text-center py-6">
                Validando o link de recuperação…
              </p>
            ) : !temSessao ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="text-[11.5px] text-amber-800 leading-relaxed">
                    Este link expirou ou já foi usado. Peça um novo na tela de acesso, em
                    <strong> Esqueci minha senha</strong>.
                  </p>
                </div>
                <Link
                  to="/login"
                  className="w-full h-11 bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors"
                >
                  Voltar para o acesso
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <form onSubmit={salvar} className="space-y-4">
                {erro && (
                  <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <p className="text-[11.5px] text-rose-700 leading-relaxed">{erro}</p>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-[#0F4C5C] mb-1">
                    Nova senha
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={mostrar ? 'text' : 'password'}
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      required
                      autoComplete="new-password"
                      placeholder="Mínimo 8 caracteres"
                      className="w-full h-11 rounded-xl border border-slate-300 bg-white pl-9 pr-11 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/30 focus:border-[#0F4C5C]"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrar((v) => !v)}
                      aria-label={mostrar ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
                    >
                      {mostrar ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#0F4C5C] mb-1">
                    Repita a nova senha
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={mostrar ? 'text' : 'password'}
                      value={confirmacao}
                      onChange={(e) => setConfirmacao(e.target.value)}
                      required
                      autoComplete="new-password"
                      placeholder="Digite novamente"
                      className="w-full h-11 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]/30 focus:border-[#0F4C5C]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={salvando}
                  className="w-full h-11 bg-[#0F4C5C] hover:bg-[#0C3E4B] disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  {salvando ? 'Salvando…' : 'Salvar nova senha'}
                  {!salvando && <ArrowRight className="w-4 h-4" />}
                </button>

                <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>O link de recuperação vale por tempo limitado e só uma vez.</span>
                </div>

                <Link
                  to="/login"
                  className="block text-center text-[11px] font-semibold text-[#0F4C5C] hover:underline"
                >
                  Voltar para o acesso
                </Link>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
