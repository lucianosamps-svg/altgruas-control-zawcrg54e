import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  FileText,
  Calculator,
  PhoneCall,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  X,
  Phone,
  Mail,
  MessageCircle,
  ExternalLink,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import { abrirFerramentaOrcamento, ROTA_ORCAMENTO_INTERNA } from '@/config/links'

export interface ModalTutorialOrcamentoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onIrParaSolicitacao?: () => void
}

export const CHAVE_STORAGE_TUTORIAL_ORCAMENTO = 'altgruas_popup_tutorial_orcamento_visto'

export function ModalTutorialOrcamento({
  open,
  onOpenChange,
  onIrParaSolicitacao,
}: ModalTutorialOrcamentoProps) {
  const navigate = useNavigate()
  const [passoAtivo, setPassoAtivo] = React.useState<number>(1)

  const handleFechar = () => {
    try {
      localStorage.setItem(CHAVE_STORAGE_TUTORIAL_ORCAMENTO, 'true')
    } catch {
      // Ignora erro de localStorage
    }
    onOpenChange(false)
  }

  const handleIrSolicitacao = () => {
    handleFechar()
    if (onIrParaSolicitacao) {
      onIrParaSolicitacao()
    } else {
      try {
        navigate(ROTA_ORCAMENTO_INTERNA)
      } catch {
        abrirFerramentaOrcamento()
      }
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) {
          handleFechar()
        } else {
          onOpenChange(val)
        }
      }}
    >
      <DialogContent className="max-w-xl p-0 overflow-hidden rounded-2xl border-2 border-[#0F4C5C]/20 shadow-2xl bg-white max-h-[92vh] flex flex-col">
        {/* Topo com gradiente corporativo AltGruas */}
        <div className="bg-gradient-to-r from-[#0F4C5C] via-[#0D3B47] to-[#FF8C42] text-white p-5 sm:p-6 relative">
          <button
            type="button"
            onClick={handleFechar}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Fechar tutorial"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/20 text-white">
              Como funciona o fluxo
            </span>
            <span className="text-xs text-white/80 font-medium">Passo {passoAtivo} de 3</span>
          </div>
          <DialogHeader>
            <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Solicitação e Orçamento Técnico
            </DialogTitle>
            <DialogDescription className="text-slate-100 text-xs sm:text-sm mt-1">
              Entenda em 3 passos rápidos como solicitar serviços ou locação na AltGruas
            </DialogDescription>
          </DialogHeader>

          {/* Indicador de 3 passos */}
          <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/20">
            <button
              type="button"
              onClick={() => setPassoAtivo(1)}
              className={`text-left p-2 rounded-lg transition-all ${
                passoAtivo === 1
                  ? 'bg-white text-[#0F4C5C] font-bold shadow-sm'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider opacity-80">Passo 1</div>
              <div className="text-xs truncate font-semibold">1. Pedido do Cliente</div>
            </button>
            <button
              type="button"
              onClick={() => setPassoAtivo(2)}
              className={`text-left p-2 rounded-lg transition-all ${
                passoAtivo === 2
                  ? 'bg-white text-[#0F4C5C] font-bold shadow-sm'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider opacity-80">Passo 2</div>
              <div className="text-xs truncate font-semibold">2. Vira Orçamento</div>
            </button>
            <button
              type="button"
              onClick={() => setPassoAtivo(3)}
              className={`text-left p-2 rounded-lg transition-all ${
                passoAtivo === 3
                  ? 'bg-white text-[#0F4C5C] font-bold shadow-sm'
                  : 'bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              <div className="text-[10px] uppercase tracking-wider opacity-80">Passo 3</div>
              <div className="text-xs truncate font-semibold">3. Protocolo & Plantão</div>
            </button>
          </div>
        </div>

        {/* Conteúdo do passo selecionado */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {passoAtivo === 1 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">
                    1. Escolha o equipamento e preencha os dados
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    No wizard nativo em 3 etapas, você escolhe se sua obra precisa de Grua de Torre
                    ou Elevador de Cremalheira, informa o contato e os detalhes da demanda técnica
                    sem precisar de login prévio.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Sem burocracia ou pré-cadastro demorado</span>
                </div>
                <p className="text-slate-600 pl-6">
                  Basta escolher o tipo de máquina, informar cidade/obra e os dados de contato do
                  responsável pela obra.
                </p>
              </div>
            </div>
          )}

          {passoAtivo === 2 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EA6A1E]/10 text-[#EA6A1E] flex items-center justify-center shrink-0">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">
                    2. Gravação imediata na fila de orçamentos
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Ao confirmar o envio, sua solicitação é gravada diretamente na fila de
                    Solicitações do AltGruas Control, classificada como <strong>Orçamento</strong> e
                    pronta para análise comercial e de engenharia.
                  </p>
                </div>
              </div>

              <div className="bg-amber-50/70 border border-amber-200/70 rounded-xl p-3.5 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2 font-semibold text-amber-900">
                  <CheckCircle2 className="w-4 h-4 text-[#EA6A1E] shrink-0" />
                  <span>Análise prévia de engenharia e viabilidade</span>
                </div>
                <p className="text-slate-700 pl-6">
                  Nossa engenharia analisa interferências de canteiro, capacidade de ponta e
                  especificações antes do envio formal da proposta.
                </p>
              </div>
            </div>
          )}

          {passoAtivo === 3 && (
            <div className="space-y-3 animate-in fade-in duration-200">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">
                    3. Número de protocolo e retorno rápido
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Você recebe o número de protocolo do atendimento na tela de confirmação, com
                    atalho direto para o WhatsApp do Plantão AltGruas e opção clara de voltar ao
                    início ou painel.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5 text-xs">
                <div className="font-bold text-slate-900">
                  Contatos diretos do Plantão AltGruas:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <a
                    href={`https://wa.me/${CONTATO_FIXO_ALTGRUAS.whatsappRaw}?text=${encodeURIComponent('Olá, gostaria de solicitar um orçamento técnico.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">WhatsApp</span>
                  </a>
                  <a
                    href={`tel:${CONTATO_FIXO_ALTGRUAS.telefoneRaw}`}
                    className="flex items-center gap-1.5 p-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-semibold transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span className="truncate">{CONTATO_FIXO_ALTGRUAS.telefoneFormatado}</span>
                  </a>
                  <a
                    href={`mailto:${CONTATO_FIXO_ALTGRUAS.email}?subject=Solicita%C3%A7%C3%A3o%20de%20Or%C3%A7amento`}
                    className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-semibold transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    <span className="truncate">E-mail</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Disclaimer NeRo Obrigatório */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-950 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-[#EA6A1E] shrink-0 mt-0.5" />
            <p className="leading-snug">
              <strong>Aviso de Engenharia NeRo:</strong> Apoio à rastreabilidade e organização de
              controles conforme NR-18 e NR-35. O app não aprova operações — liberação técnica
              depende de profissional legalmente habilitado.
            </p>
          </div>
        </div>

        {/* Rodapé de navegação do popup */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleFechar}
            className="text-xs text-slate-600 hover:text-slate-900"
          >
            Fechar
          </Button>

          <div className="flex items-center gap-2">
            {passoAtivo < 3 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setPassoAtivo((p) => p + 1)}
                className="bg-[#0F4C5C] hover:bg-[#0D3B47] text-white text-xs font-bold gap-1"
              >
                <span>Próximo passo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={handleIrSolicitacao}
                className="bg-[#EA6A1E] hover:bg-[#d45d17] text-white text-xs font-bold gap-1.5 shadow-sm"
              >
                <span>Abrir Wizard de Orçamento</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
