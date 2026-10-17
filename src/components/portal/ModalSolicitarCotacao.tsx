import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Building2,
  Phone,
  Mail,
  Send,
  Loader2,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  Truck,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useApp } from '@/context/AppContext'
import { toast } from '@/hooks/use-toast'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'

interface ModalSolicitarCotacaoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

const OPCOES_INTERESSE = [
  {
    id: 'Grua de torre fixa',
    label: 'Grua de torre fixa',
    desc: 'Para obras de grande porte e longo alcance',
  },
  {
    id: 'Grua ascensional',
    label: 'Grua ascensional',
    desc: 'Instalada no poço do elevador para edifícios altos',
  },
  {
    id: 'Elevador de cremalheira',
    label: 'Elevador de cremalheira',
    desc: 'Transporte vertical de passageiros e carga',
  },
  {
    id: 'Ainda não sei — quero conversar',
    label: 'Ainda não sei — quero conversar',
    desc: 'Consultoria técnica para dimensionar a frota ideal',
  },
]

export const ModalSolicitarCotacao: React.FC<ModalSolicitarCotacaoProps> = ({
  open,
  onOpenChange,
  onSuccess,
}) => {
  const { user, profile } = useAuth()
  const { construtoras, adicionarSolicitacao } = useApp()

  // Construtora do usuário
  const construtoraUsuario = construtoras.find((c) => c.id === profile?.construtoraId)
  const construtoraNome =
    profile?.construtoraNome || construtoraUsuario?.nome || 'Construtora Parceira'

  const [nomeContato, setNomeContato] = useState(profile?.nome || '')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState(user?.email || '')
  const [interesseSelecionado, setInteresseSelecionado] = useState<string>('Grua de torre fixa')
  const [observacao, setObservacao] = useState('')
  const [loading, setLoading] = useState(false)
  const [sucesso, setSucesso] = useState(false)

  // Sincronizar dados caso o perfil carregue
  React.useEffect(() => {
    if (profile?.nome && !nomeContato) setNomeContato(profile.nome)
    if (user?.email && !email) setEmail(user.email)
  }, [profile, user])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!nomeContato.trim()) {
      toast({
        title: 'Nome obrigatório',
        description: 'Por favor, informe o nome do responsável pelo contato.',
        variant: 'destructive',
      })
      return
    }

    if (!telefone.trim()) {
      toast({
        title: 'Telefone obrigatório',
        description: 'Informe um telefone ou WhatsApp para retorno da nossa equipe comercial.',
        variant: 'destructive',
      })
      return
    }

    setLoading(true)
    try {
      const descricaoFinal = [
        `SOLICITAÇÃO DE COTAÇÃO COMERCIAL (AMPLIAÇÃO / RENOVAÇÃO DE FROTA)`,
        `Interesse: ${interesseSelecionado}`,
        `Contato: ${nomeContato.trim()}`,
        `Telefone/WhatsApp: ${telefone.trim()}`,
        `E-mail: ${email.trim() || 'Não informado'}`,
        observacao.trim() ? `Observações da construtora:\n${observacao.trim()}` : null,
      ]
        .filter(Boolean)
        .join('\n\n')

      const result = await adicionarSolicitacao({
        construtoraId: profile?.construtoraId || undefined,
        tipo: 'cotacao_comercial',
        tipoFluxo: 'cotacao_comercial',
        urgencia: 'normal',
        origem: 'area_comercial_portal',
        contatoTelefone: telefone.trim(),
        interesseComercial: interesseSelecionado,
        descricao: descricaoFinal,
        solicitanteNome: nomeContato.trim(),
        solicitanteEmail: email.trim() || undefined,
      })

      if (result && result.solicitacao) {
        setSucesso(true)
        toast({
          title: 'Cotação enviada ao Plantão AltGruas',
          description:
            'Nossa equipe comercial recebeu seu pedido e entrará em contato para apresentar as opções disponíveis.',
        })
        if (onSuccess) onSuccess()
      } else {
        toast({
          title: 'Erro ao enviar cotação',
          description:
            'Não foi possível registrar sua cotação neste momento. Você também pode falar diretamente pelo WhatsApp do Plantão.',
          variant: 'destructive',
        })
      }
    } catch (err: unknown) {
      console.error('Erro ao enviar cotação:', err)
      toast({
        title: 'Erro de comunicação',
        description: 'Houve um erro ao processar seu pedido. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      onOpenChange(false)
      // reset no timeout para suavizar fechamento
      setTimeout(() => {
        setSucesso(false)
        setObservacao('')
      }, 300)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-orange-100 text-orange-600">
              <Sparkles className="w-4 h-4" />
            </span>
            <Badge variant="outline" className="text-orange-700 bg-orange-50 border-orange-200">
              Área Comercial · Consulta Consultiva
            </Badge>
          </div>
          <DialogTitle className="text-xl text-[#0D3B45]">
            Solicitar Cotação de Equipamentos
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            Consulte disponibilidade de gruas e elevadores de cremalheira para compra ou renovação
            de frota com o time especializado da AltGruas.
          </DialogDescription>
        </DialogHeader>

        {sucesso ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#0D3B45]">Cotação Registrada com Sucesso!</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto mt-2 leading-relaxed">
                Sua solicitação foi encaminhada diretamente para o{' '}
                <strong>Plantão de Atendimento AltGruas</strong>. Nossa equipe comercial retornará o
                contato com as especificações técnicas e opções disponíveis para sua construtora.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-left max-w-md mx-auto text-xs space-y-1.5 text-slate-600">
              <p className="font-semibold text-slate-800 text-sm">Destino do Atendimento:</p>
              <p className="flex items-center gap-2">
                <span className="font-medium text-slate-700">{CONTATO_FIXO_ALTGRUAS.nome}</span>
              </p>
              <p className="flex items-center gap-2 text-slate-600">
                <Phone className="w-3.5 h-3.5 text-[#0D3B45]" />{' '}
                {CONTATO_FIXO_ALTGRUAS.telefoneFormatado} ·{' '}
                {CONTATO_FIXO_ALTGRUAS.horarioAtendimento}
              </p>
              <p className="flex items-center gap-2 text-slate-600">
                <Mail className="w-3.5 h-3.5 text-[#0D3B45]" /> {CONTATO_FIXO_ALTGRUAS.email}
              </p>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                onClick={handleClose}
                className="bg-[#0D3B45] hover:bg-[#0D3B45]/90 text-white min-w-[140px]"
              >
                Concluir
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {/* Informações da Construtora (pré-preenchidas) */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm">
              <div className="flex items-center gap-2 text-[#0D3B45] font-semibold text-xs uppercase tracking-wide">
                <Building2 className="w-3.5 h-3.5" />
                Construtora Solicitante
              </div>
              <p className="text-base font-bold text-slate-900 mt-1">{construtoraNome}</p>
              <p className="text-xs text-slate-500">
                Identificação validada no controle digital AltGruas Control.
              </p>
            </div>

            {/* Contatos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="contato-nome" className="text-xs font-semibold text-slate-700">
                  Nome do Responsável *
                </Label>
                <Input
                  id="contato-nome"
                  value={nomeContato}
                  onChange={(e) => setNomeContato(e.target.value)}
                  placeholder="Seu nome completo"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contato-telefone" className="text-xs font-semibold text-slate-700">
                  Telefone / WhatsApp *
                </Label>
                <Input
                  id="contato-telefone"
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contato-email" className="text-xs font-semibold text-slate-700">
                E-mail para Retorno
              </Label>
              <Input
                id="contato-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu.email@construtora.com.br"
              />
            </div>

            {/* Equipamento de Interesse */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#0D3B45]" />
                Equipamento de Interesse *
              </Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {OPCOES_INTERESSE.map((opcao) => {
                  const isSelected = interesseSelecionado === opcao.id
                  return (
                    <button
                      key={opcao.id}
                      type="button"
                      onClick={() => setInteresseSelecionado(opcao.id)}
                      className={`text-left p-3 rounded-lg border transition-all text-xs ${
                        isSelected
                          ? 'border-orange-500 bg-orange-50/70 shadow-sm text-orange-950 ring-1 ring-orange-500'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      <div className="font-semibold flex items-center justify-between">
                        <span>{opcao.label}</span>
                        {isSelected && <span className="w-2 h-2 rounded-full bg-orange-600" />}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{opcao.desc}</p>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Observações opcionais */}
            <div className="space-y-1.5">
              <Label htmlFor="observacao" className="text-xs font-semibold text-slate-700">
                Observações ou requisitos específicos{' '}
                <span className="text-slate-400 font-normal">(opcional)</span>
              </Label>
              <Textarea
                id="observacao"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                rows={3}
                placeholder="Ex.: Altura sob gancho necessária, capacidade de ponta desejada, previsão de início da obra..."
                className="text-sm resize-none"
              />
            </div>

            {/* Nota de conformidade e rastreabilidade NeRo */}
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5 text-[11px] leading-relaxed">
                <span className="font-semibold">Tom consultivo e apoio técnico:</span> Os
                equipamentos AltGruas contam com histórico operacional registrado e apoio à
                rastreabilidade conforme diretrizes NR-18/NR-35. Liberação e operação dependem de
                profissional legalmente habilitado.
              </div>
            </div>

            {/* Rodapé e CTA */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                Retorno pelo Plantão AltGruas ({CONTATO_FIXO_ALTGRUAS.telefoneFormatado})
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-[#0D3B45] hover:bg-[#0D3B45]/90 text-white w-full sm:w-auto flex items-center justify-center gap-2 shadow-sm"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Enviando cotação...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Enviar Solicitação
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
