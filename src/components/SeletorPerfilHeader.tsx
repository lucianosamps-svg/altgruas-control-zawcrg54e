import React, { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { PERFIS_SISTEMA, PerfilId } from '@/data/perfisPermissoesData'
import { Shield, RefreshCw, ChevronDown, Check, Eye, Loader2 } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Badge } from '@/components/ui/badge'
import { ModalVerPerfilAtual } from '@/components/ModalVerPerfilAtual'
import {
  iniciarSimulacaoPorPerfil,
  voltarParaAdmin,
  sessaoDeSimulacaoAtiva,
  rotuloSimulacaoAtiva,
  ROTULO_PAPEL_SIMULACAO,
} from '@/services/simulacaoPerfisService'

// ============================================================================
// SELETOR DE PERFIL — a solução OFICIAL do AltGruas Control.
//
// Exclusivo do administrador. Ao escolher um perfil, o sistema troca a sessão
// de verdade (sai do admin, entra no perfil) de forma OCULTA: nenhuma tela de
// login ou logout aparece. O que o admin vê na tela é exatamente o que aquele
// perfil vê.
//
// Não existe mais um "painel de simulação" separado na barra lateral — este
// seletor é o único caminho, como sempre foi.
// ============================================================================
export function SeletorPerfilHeader() {
  const { perfilEfetivoId, perfilReal, canSimularPerfis } = useAuth()
  const [modalVerPerfilAberto, setModalVerPerfilAberto] = useState(false)

  const [perfilSimulando, setPerfilSimulando] = useState<string | null>(() =>
    sessaoDeSimulacaoAtiva(),
  )
  const [entrandoEm, setEntrandoEm] = useState<PerfilId | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [voltando, setVoltando] = useState(false)

  // A simulação sobrevive ao reload (a troca recarrega a página), então o estado
  // é relido do sessionStorage a cada montagem.
  useEffect(() => {
    setPerfilSimulando(sessaoDeSimulacaoAtiva())
  }, [perfilEfetivoId])

  const perfilAtual = PERFIS_SISTEMA.find((p) => p.id === perfilEfetivoId) || PERFIS_SISTEMA[0]
  const simulando = Boolean(perfilSimulando)
  const rotuloSimulando =
    rotuloSimulacaoAtiva() || ROTULO_PAPEL_SIMULACAO[perfilSimulando || ''] || perfilSimulando || ''

  // O seletor é EXCLUSIVO do admin real: quem está numa persona não troca direto
  // de persona, precisa primeiro voltar ao admin.
  const podeUsarSeletor = canSimularPerfis || (simulando && perfilReal === 'admin')

  /**
   * Entra direto no perfil, sem pedir senha (decisão do Samps, 19/11/2026).
   * A trava é do servidor: a edge function só aceita chamador com
   * `papel = 'admin'` e `is_persona = false`. Aqui no navegador o clique basta.
   */
  async function entrar(perfil: PerfilId) {
    if (perfil === perfilReal) return
    setEntrandoEm(perfil)
    setErro(null)
    const r = await iniciarSimulacaoPorPerfil(perfil)
    if (!r.ok) {
      setEntrandoEm(null)
      setErro(r.erro || 'Não foi possível simular este perfil.')
      return
    }
    // Sucesso: a página recarrega já no perfil escolhido.
  }

  async function voltar() {
    setVoltando(true)
    const r = await voltarParaAdmin()
    setVoltando(false)
    if (!r.ok) {
      setErro(r.erro || 'Não foi possível voltar ao seu perfil de administrador.')
    }
  }

  const perfisAltgruas = PERFIS_SISTEMA.filter((p) => p.lado === 'altgruas')
  const perfisCliente = PERFIS_SISTEMA.filter((p) => p.lado === 'cliente')

  return (
    <div className="flex items-center gap-2">
      {/* Ver perfil atual: somente leitura, disponível para todos os perfis.
          Oculto no mobile para não disputar espaço com o botão do menu. */}
      <button
        type="button"
        onClick={() => setModalVerPerfilAberto(true)}
        className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border border-slate-200 bg-white/90 text-[#004A99] hover:bg-[#004A99]/10 hover:border-[#004A99]/30 shadow-sm active:scale-95"
        title="Ver meu perfil atual (somente leitura: nome, perfil, empresa e acessos)"
      >
        <Eye className="w-3.5 h-3.5 text-[#F48024] shrink-0" />
        <span>Ver perfil atual</span>
      </button>

      {/* Aviso permanente de que a sessão está em outro perfil + saída em 1 clique */}
      {simulando && (
        <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-950 text-xs font-bold shadow-sm">
          <span className="text-[10px] uppercase font-black tracking-wider text-amber-800">
            Simulando:
          </span>
          <span className="text-xs font-black text-amber-900 truncate max-w-[120px] sm:max-w-[150px]">
            {rotuloSimulando}
          </span>
          <button
            type="button"
            onClick={voltar}
            disabled={voltando}
            className="ml-1 px-1.5 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold transition-colors flex items-center gap-1 cursor-pointer shrink-0 shadow-xs disabled:opacity-60"
            title="Encerrar a simulação e voltar ao perfil de Administrador"
          >
            {voltando ? (
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
            ) : (
              <RefreshCw className="w-2.5 h-2.5" />
            )}
            <span>Voltar ao meu perfil</span>
          </button>
        </div>
      )}

      {/* Seletor de perfil: EXCLUSIVO do administrador */}
      {podeUsarSeletor && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border shadow-sm ${
                simulando
                  ? 'bg-amber-100/90 border-amber-400 text-amber-950 hover:bg-amber-200/80 ring-1 ring-amber-400/50'
                  : 'bg-white/90 border-slate-200 text-slate-800 hover:bg-slate-100'
              }`}
              title="Seletor de Perfil — exclusivo do administrador"
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  perfilAtual.lado === 'altgruas' ? 'bg-[#004A99]' : 'bg-[#F48024]'
                }`}
              />
              <div className="flex flex-col text-left leading-none">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-extrabold">
                  {simulando ? 'Perfil Simulado' : 'Perfil Atual'}
                </span>
                <span className="text-xs font-black text-[#1A1A1A] truncate max-w-[110px] sm:max-w-[180px]">
                  {perfilAtual.nome}
                </span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0 ml-1" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-80 p-2 shadow-2xl border-slate-200">
            <div className="p-2 bg-slate-50 rounded-lg mb-2 border border-slate-200/80">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#004A99]">
                <Shield className="w-3.5 h-3.5" />
                <span>TROCAR DE PERFIL</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                Clique no perfil para entrar nele com sessão real e ver o app exatamente como ele
                vê. A troca é imediata — nada de login ou senha aparece. E volte com um clique.
              </p>
            </div>

            <DropdownMenuLabel className="text-[10px] uppercase tracking-wider font-extrabold text-[#004A99] px-2 py-1">
              Lado AltGruas ({perfisAltgruas.length})
            </DropdownMenuLabel>
            {perfisAltgruas.map((perfil) => (
              <DropdownMenuItem
                key={perfil.id}
                onClick={() => entrar(perfil.id)}
                disabled={entrandoEm !== null}
                className={`flex items-start justify-between p-2 rounded-md cursor-pointer ${
                  perfilEfetivoId === perfil.id ? 'bg-[#004A99]/10 font-bold' : ''
                }`}
              >
                <div className="pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#1A1A1A]">{perfil.nome}</span>
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1 py-0 h-4 border-[#004A99]/30 text-[#004A99]"
                    >
                      #{perfil.numero}
                    </Badge>
                    {perfil.id === perfilReal && (
                      <Badge className="bg-purple-100 text-purple-800 text-[9px] px-1 py-0 h-4 border-0 font-bold">
                        Meu Perfil Real
                      </Badge>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug mt-0.5 line-clamp-1">
                    {perfil.descricao}
                  </p>
                </div>
                {perfilEfetivoId === perfil.id && (
                  <Check className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
                )}
              </DropdownMenuItem>
            ))}

            <DropdownMenuSeparator className="my-1.5" />

            <DropdownMenuLabel className="text-[10px] uppercase tracking-wider font-extrabold text-[#F48024] px-2 py-1">
              Lado Cliente ({perfisCliente.length})
            </DropdownMenuLabel>
            {perfisCliente.map((perfil) => (
              <DropdownMenuItem
                key={perfil.id}
                onClick={() => entrar(perfil.id)}
                disabled={entrandoEm !== null}
                className={`flex items-start justify-between p-2 rounded-md cursor-pointer ${
                  perfilEfetivoId === perfil.id ? 'bg-[#F48024]/10 font-bold' : ''
                }`}
              >
                <div className="pr-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[#1A1A1A]">{perfil.nome}</span>
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1 py-0 h-4 border-[#F48024]/40 text-[#F48024]"
                    >
                      #{perfil.numero}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-snug mt-0.5 line-clamp-1">
                    {perfil.descricao}
                  </p>
                </div>
                {perfilEfetivoId === perfil.id && (
                  <Check className="w-4 h-4 text-[#F48024] shrink-0 mt-0.5" />
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Entrar é um clique só: sem senha. A edge function recusa quem não é
          admin real, então a trava continua no servidor. */}
      {erro && (
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-50 border border-rose-300 text-rose-900 text-[11px] font-bold shadow-sm">
          <span className="truncate max-w-[240px]">{erro}</span>
          <button
            type="button"
            onClick={() => setErro(null)}
            className="ml-1 px-1 rounded hover:bg-rose-200 text-rose-700"
            title="Fechar aviso"
          >
            ×
          </button>
        </div>
      )}

      <ModalVerPerfilAtual open={modalVerPerfilAberto} onOpenChange={setModalVerPerfilAberto} />
    </div>
  )
}
