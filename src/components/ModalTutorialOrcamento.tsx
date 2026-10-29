import React, { useState } from 'react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  FileText,
  FileCheck2,
  Building2,
  Phone,
  MessageCircle,
  Mail,
  Clock,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ExternalLink,
  Sparkles,
  HelpCircle,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'

export interface ModalTutorialOrcamentoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onIrParaSolicitacao?: () => void
}

interface PassoTutorialOrcamento {
  numero: number
  tag: string
  titulo: string
  subtitulo: string
  icone: React.ReactNode
  conteudo: React.ReactNode
}

export function ModalTutorialOrcamento({
  open,
  onOpenChange,
  onIrParaSolicitacao,
}: ModalTutorialOrcamentoProps) {
  const [passoAtual, setPassoAtual] = useState(0)
  const contato = CONTATO_FIXO_ALTGRUAS

  const whatsappUrl = `https://wa.me/${contato.whatsappRaw}?text=${encodeURIComponent(
    'Olá, Plantão AltGruas! Gostaria de tirar dúvidas sobre o fluxo de orçamento / cotação de serviços do AltGruas Control.',
  )}`
  const telefoneUrl = `tel:${contato.telefoneRaw}`
  const emailUrl = `mailto:${contato.email}?subject=${encodeURIComponent(
    '[AltGruas Control] Dúvida sobre Orçamento / Solicitação de Serviço',
  )}`

  const passos: PassoTutorialOrcamento[] = [
    {
      numero: 1,
      tag: 'Passo 1 · Como Solicitar',
      titulo: 'Como solicitar um serviço ou equipamento',
      subtitulo: 'Acesso rápido para clientes cadastrados e visitantes',
      icone: <FileText className="w-5 h-5 text-[#F48024]" />,
      conteudo: (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <p>
            Tanto construtoras parceiras com contrato ativo quanto visitantes ou novas empresas
            podem registrar solicitações de serviço e equipamentos a qualquer momento:
          </p>
          <div className="space-y-2 pt-1">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#002B49] text-white flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                A
              </span>
              <div>
                <strong className="text-slate-900 block">
                  Pelo portal da construtora (logado):
                </strong>
                <span>
                  O gestor acessa o assistente técnico em <em>Solicitar Orçamento</em> ou{' '}
                  <em>Solicitações & Chamados</em>, definindo especificações detalhadas de gruas ou
                  elevadores.
                </span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#F48024] text-white flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                B
              </span>
              <div>
                <strong className="text-slate-900 block">
                  Pela capa ou tela de login (sem login):
                </strong>
                <span>
                  Qualquer visitante clica em <em>Solicitar Orçamento</em> ou na{' '}
                  <em>Página Pública</em> e envia a necessidade da sua obra sem burocracia.
                </span>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      numero: 2,
      tag: 'Passo 2 · Classificação Automática',
      titulo: 'Com contrato vs. Sem contrato (Orçamento)',
      subtitulo: 'Entenda como o sistema classifica cada pedido',
      icone: <FileCheck2 className="w-5 h-5 text-emerald-600" />,
      conteudo: (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <p>
            O AltGruas Control diferencia automaticamente a natureza da sua demanda com base no
            vínculo da empresa:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-bold text-[10px] uppercase">
                <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                Com Contrato Vigente
              </span>
              <p className="font-bold text-slate-900 text-xs">Solicitação Atendida Direta</p>
              <p className="text-[11px] text-slate-600">
                Preventivas, corretivas ou ascensões para equipamentos já locados entram diretamente
                na esteira técnica e agenda de campo da AltGruas.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 font-bold text-[10px] uppercase">
                <Sparkles className="w-3 h-3 text-amber-700" />
                Sem Contrato / Novo Item
              </span>
              <p className="font-bold text-slate-900 text-xs">Classificado como "Orçamento"</p>
              <p className="text-[11px] text-slate-600">
                Vira <strong>Orçamento / Cotação Comercial</strong>. O time comercial e a engenharia
                calculam a proposta técnica e retornam à construtora.
              </p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 italic">
            Importante: a construtora não se auto-cadastra — os acessos oficiais são criados pela
            AltGruas após alinhamento.
          </p>
        </div>
      ),
    },
    {
      numero: 3,
      tag: 'Passo 3 · Roteamento e Acompanhamento',
      titulo: 'Quem é acionado e como é atendido',
      subtitulo: 'Plantão AltGruas e coordenação técnica de frota',
      icone: <Building2 className="w-5 h-5 text-[#002B49]" />,
      conteudo: (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <p>Assim que a solicitação é gravada no sistema:</p>
          <ul className="space-y-2 list-none p-0">
            <li className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="w-5 h-5 rounded-full bg-[#002B49] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                1
              </span>
              <div>
                <strong className="text-slate-900">Alerta interno imediato:</strong> o pedido é
                registrado na fila da coordenação da AltGruas com notificação automática.
              </div>
            </li>
            <li className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="w-5 h-5 rounded-full bg-[#002B49] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                2
              </span>
              <div>
                <strong className="text-slate-900">Análise técnica preliminar:</strong> verificação
                da capacidade requerida, raio de lança, altura e interferências no canteiro.
              </div>
            </li>
            <li className="flex items-start gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="w-5 h-5 rounded-full bg-[#002B49] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                3
              </span>
              <div>
                <strong className="text-slate-900">Retorno direto:</strong> a equipe comercial e
                técnica responde via proposta no portal, WhatsApp ou e-mail cadastrado.
              </div>
            </li>
          </ul>
        </div>
      ),
    },
    {
      numero: 4,
      tag: 'Passo 4 · Canais e Plantão Direto',
      titulo: 'Contatos Fixos do Plantão AltGruas',
      subtitulo: 'Canais oficiais sempre visíveis na tela para urgências',
      icone: <Phone className="w-5 h-5 text-emerald-600" />,
      conteudo: (
        <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-snug">
              <strong>Urgência operacional ou risco em canteiro?</strong> Não aguarde o formulário:
              acione o Plantão AltGruas diretamente pelo telefone ou WhatsApp abaixo.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-300 text-slate-800 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">
                  WhatsApp
                </span>
                <MessageCircle className="w-4 h-4 text-emerald-600" />
              </div>
              <strong className="text-xs text-emerald-950 font-mono block">
                {contato.whatsappFormatado}
              </strong>
              <span className="text-[10px] text-emerald-700 mt-1 inline-flex items-center gap-1 font-semibold">
                Chamar no WhatsApp <ExternalLink className="w-2.5 h-2.5" />
              </span>
            </a>

            <a
              href={telefoneUrl}
              className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-black uppercase text-slate-600 tracking-wider">
                  Central Telefônica
                </span>
                <Phone className="w-4 h-4 text-[#F48024]" />
              </div>
              <strong className="text-xs text-slate-900 font-mono block">
                {contato.telefoneFormatado}
              </strong>
              <span className="text-[10px] text-slate-600 mt-1 font-semibold">Ligação direta</span>
            </a>

            <a
              href={emailUrl}
              className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-black uppercase text-slate-600 tracking-wider">
                  E-mail Oficial
                </span>
                <Mail className="w-4 h-4 text-[#002B49]" />
              </div>
              <strong className="text-[11px] text-slate-900 font-mono block truncate">
                {contato.email}
              </strong>
              <span className="text-[10px] text-slate-600 mt-1 font-semibold">Enviar e-mail</span>
            </a>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
            <Clock className="w-3.5 h-3.5 text-[#F48024]" />
            <span>{contato.horarioAtendimento}</span>
          </div>
        </div>
      ),
    },
  ]

  const totalPassos = passos.length
  const passo = passos[passoAtual]
  const isUltimoPasso = passoAtual === totalPassos - 1

  const handleProximo = () => {
    if (passoAtual < totalPassos - 1) {
      setPassoAtual((prev) => prev + 1)
    } else {
      onOpenChange(false)
      if (onIrParaSolicitacao) {
        onIrParaSolicitacao()
      }
    }
  }

  const handleAnterior = () => {
    setPassoAtual((prev) => Math.max(0, prev - 1))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[94vw] max-w-xl p-0 overflow-hidden bg-white rounded-3xl border border-slate-200 shadow-2xl z-50 text-[#1A1A1A]"
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        {/* Header Visual com Identidade AltGruas: Azul #002B49 e Laranja #F48024 */}
        <div className="bg-gradient-to-r from-[#002B49] via-[#003875] to-[#001E33] text-white p-5 sm:p-6 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-40 h-40 bg-[#F48024]/15 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between pr-8">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F48024] animate-pulse" />
              <span className="text-[11px] font-black uppercase tracking-wider text-[#F48024]">
                Tutorial do Orçamento & Serviços
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-white/80 bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15">
              Etapa {passoAtual + 1} de {totalPassos}
            </span>
          </div>

          <div className="relative z-10 mt-2.5 space-y-1">
            <DialogTitle className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-white/10 shrink-0">{passo.icone}</span>
              <span>{passo.titulo}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-white/80 font-medium">
              {passo.subtitulo}
            </DialogDescription>
          </div>

          {/* Botão fechar discreto */}
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-4 right-4 p-1.5 rounded-full text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            title="Fechar tutorial"
            aria-label="Fechar tutorial"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper visual discreto */}
        <div className="bg-slate-50 px-5 sm:px-6 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 overflow-x-auto">
          {passos.map((p, idx) => {
            const ativo = idx === passoAtual
            const concluido = idx < passoAtual
            return (
              <button
                key={p.numero}
                type="button"
                onClick={() => setPassoAtual(idx)}
                className={`flex items-center gap-1.5 text-xs font-bold py-1 px-2.5 rounded-xl transition-all shrink-0 ${
                  ativo
                    ? 'bg-[#002B49] text-white shadow-sm'
                    : concluido
                      ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/60'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                    ativo
                      ? 'bg-[#F48024] text-white'
                      : concluido
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-300 text-slate-700'
                  }`}
                >
                  {concluido ? '✓' : p.numero}
                </span>
                <span className="hidden sm:inline text-[11px]">
                  {p.numero === 1
                    ? 'Como Solicitar'
                    : p.numero === 2
                      ? 'Contrato vs. Orçamento'
                      : p.numero === 3
                        ? 'Roteamento'
                        : 'Contatos Fixos'}
                </span>
              </button>
            )
          })}
        </div>

        {/* Corpo dinâmico do passo */}
        <div className="p-5 sm:p-6 min-h-[220px] flex flex-col justify-between space-y-4">
          <div className="animate-fade-in">{passo.conteudo}</div>

          {/* Disclaimer NeRo obrigatório */}
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#002B49] shrink-0 mt-0.5" />
            <span className="leading-snug">
              Apoio à rastreabilidade e organização de controles conforme NR-18 e NR-35. O app não
              aprova operações — liberação técnica depende de profissional legalmente habilitado.
            </span>
          </div>

          {/* Indicadores de bolinhas */}
          <div className="flex items-center justify-center gap-2 pt-1">
            {passos.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPassoAtual(idx)}
                aria-label={`Ir para passo ${idx + 1}`}
                className={`transition-all rounded-full ${
                  idx === passoAtual
                    ? 'w-7 h-2 bg-[#F48024]'
                    : 'w-2 h-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Rodapé de navegação */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 order-2 sm:order-1 h-9"
          >
            Fechar
          </Button>

          <div className="flex items-center gap-2 order-1 sm:order-2 w-full sm:w-auto">
            {passoAtual > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAnterior}
                className="text-xs font-bold text-slate-700 h-9 px-3 border-slate-300"
              >
                <ChevronLeft className="w-4 h-4 mr-0.5" /> Anterior
              </Button>
            )}

            <Button
              type="button"
              onClick={handleProximo}
              className="flex-1 sm:flex-initial bg-[#F48024] hover:bg-[#E06F16] text-white font-extrabold text-xs h-9 px-5 rounded-xl shadow-md min-w-[130px] flex items-center justify-center gap-1.5"
            >
              <span>{isUltimoPasso ? 'Ir para Solicitação' : 'Próximo passo'}</span>
              {isUltimoPasso ? (
                <ArrowRight className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default ModalTutorialOrcamento
