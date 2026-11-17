import React, { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Clock,
  Sparkles,
  Phone,
  Mail,
  FileText,
  AlertTriangle,
  Lock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react'
import { EstadoDemoConstrutora, CONTATO_PLANTAO_ALTGRUAS } from '@/services/politicaUsoService'
import { ModalPoliticaUso } from '@/components/ModalPoliticaUso'
import { ModalSolicitarCotacao } from './ModalSolicitarCotacao'
import { AvisoUpgrade } from '@/components/AvisoUpgrade'

interface BannerModoDemoPortalProps {
  estadoDemo: EstadoDemoConstrutora
  construtoraNome?: string
  totalEquipamentos?: number
  className?: string
}

export function BannerModoDemoPortal({
  estadoDemo,
  construtoraNome,
  totalEquipamentos = 0,
  className = '',
}: BannerModoDemoPortalProps) {
  const [modalPoliticaOpen, setModalPoliticaOpen] = useState(false)
  const [modalCotacaoOpen, setModalCotacaoOpen] = useState(false)

  // Se for cliente plenamente ativo, mostra banner de boas-vindas / status pleno
  if (estadoDemo.isCliente) {
    return (
      <>
        <div
          className={`p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-white border border-emerald-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs ${className}`}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs text-emerald-950">
                  Condição Plena Ativa ·{' '}
                  {estadoDemo.perfilCalculado === 'base_nero'
                    ? 'Cliente Base + NeRo'
                    : estadoDemo.perfilCalculado === 'nero'
                      ? 'Cliente NeRo'
                      : 'Cliente da Base'}
                </span>
                <Badge className="bg-emerald-600 text-white text-[10px] font-bold">
                  Frota Ilimitada
                </Badge>
              </div>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                Uso gratuito e ilimitado de equipamentos durante a vigência do seu relacionamento ou
                pacote NeRo. Todos os dados preservados.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setModalPoliticaOpen(true)}
            className="text-[11px] font-bold border-emerald-300 text-emerald-800 hover:bg-emerald-100 shrink-0 h-7 px-2.5"
          >
            <FileText className="w-3.5 h-3.5 mr-1 text-[#EA6A1E]" />
            Política de Uso
          </Button>
        </div>
        <ModalPoliticaUso open={modalPoliticaOpen} onOpenChange={setModalPoliticaOpen} />
      </>
    )
  }

  // Se suspenso
  if (estadoDemo.isSuspenso) {
    return (
      <>
        <div
          className={`p-4 rounded-2xl bg-rose-50 border border-rose-300 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm ${className}`}
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-extrabold text-sm text-rose-950">
                  Acesso Suspenso — AltGruas Control
                </h4>
                <Badge
                  variant="outline"
                  className="bg-rose-100 text-rose-800 border-rose-300 text-[10px]"
                >
                  Bloqueado
                </Badge>
              </div>
              <p className="text-xs text-rose-800 mt-1">
                O acesso operacional da sua construtora está temporariamente suspenso por decisão
                comercial. Seus registros pertencem à sua empresa e estão preservados.
              </p>
              <p className="text-[11px] font-semibold text-rose-900 mt-1">
                Fale com o {CONTATO_PLANTAO_ALTGRUAS.textoContato} para regularização.
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => (window.location.href = CONTATO_PLANTAO_ALTGRUAS.whatsappLink)}
            className="bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs shrink-0"
          >
            Falar com Plantão
          </Button>
        </div>
        <ModalPoliticaUso open={modalPoliticaOpen} onOpenChange={setModalPoliticaOpen} />
      </>
    )
  }

  // É DEMONSTRAÇÃO
  const isConsultaPermanente = estadoDemo.isConsultaPermanente || estadoDemo.isSomenteLeitura

  return (
    <>
      <Card
        className={`relative overflow-hidden border-2 ${
          isConsultaPermanente
            ? 'border-amber-400/90 bg-gradient-to-r from-amber-50/90 via-orange-50/50 to-white'
            : 'border-[#002B49]/30 bg-gradient-to-r from-slate-50 via-amber-50/40 to-white'
        } shadow-sm ${className}`}
      >
        <CardContent className="p-4 sm:p-5 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={`${
                    isConsultaPermanente
                      ? 'bg-amber-100 text-amber-950 border-amber-400'
                      : 'bg-[#002B49]/10 text-[#002B49] border-[#002B49]/30'
                  } font-extrabold text-xs px-2.5 py-0.5 flex items-center gap-1.5`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {isConsultaPermanente
                    ? 'Demonstração Concluída · Consulta Permanente'
                    : `Demonstração — ${estadoDemo.diasAtivaRestantes} dias restantes`}
                </Badge>

                <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  Limite: <strong>{totalEquipamentos}/1 equipamento</strong>
                </span>

                <button
                  type="button"
                  onClick={() => setModalPoliticaOpen(true)}
                  className="text-[11px] font-bold text-[#002B49] hover:underline flex items-center gap-1 ml-auto sm:ml-0"
                >
                  <FileText className="w-3 h-3 text-[#EA6A1E]" />
                  Ver Política v1.1
                </button>
              </div>

              <div>
                <h3 className="text-base font-extrabold text-[#002B49] tracking-tight">
                  {isConsultaPermanente
                    ? 'Período de Demonstração Concluído — Consulta e Exportação Permanentes'
                    : 'Conta em Período de Demonstração Gratuita (30 dias)'}
                </h3>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  {isConsultaPermanente ? (
                    <>
                      Seu período de demonstração terminou. Seus registros continuam{' '}
                      <strong>disponíveis para consulta e exportação indefinidamente</strong>. Para
                      retomar os registros no dia a dia e liberar a frota completa, contrate a
                      manutenção da AltGruas, um pacote NeRo ou fale com o nosso Plantão. Ao
                      converter, <strong>todos os seus dados são integralmente preservados</strong>.
                    </>
                  ) : (
                    <>
                      Sua empresa pode cadastrar <strong>1 equipamento</strong> e registrar
                      checklists pré-operação, inspeções e ocorrências por 30 dias corridos.
                      Recursos multiobra, indicadores e integração NeRo são exclusivos dos planos de
                      clientes.
                    </>
                  )}
                </p>
              </div>

              {/* Bloco de upgrade: contato direto com o Plantão AltGruas
                  (cobrança manual no piloto — sem checkout). */}
              <AvisoUpgrade
                compacto
                titulo="Ampliar o plano e liberar todos os recursos"
                descricao="Multiobra, indicadores avançados e integração NeRo são liberados na conversão da conta — feita diretamente com o Plantão AltGruas."
                recurso="Conversão da demonstração"
              />

              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold text-[#002B49]">
                  <Phone className="w-3.5 h-3.5 text-[#EA6A1E]" />
                  {CONTATO_PLANTAO_ALTGRUAS.telefone}
                </span>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#EA6A1E]" />
                  {CONTATO_PLANTAO_ALTGRUAS.email}
                </span>
                <span className="text-slate-300">•</span>
                <span className="italic text-slate-600 font-medium">
                  Seus dados pertencem à sua empresa e podem ser exportados a qualquer momento.
                </span>
              </div>
            </div>

            {/* Ações de Conversão Comercial (Tom consultivo) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 pt-2 lg:pt-0">
              <Button
                type="button"
                onClick={() => setModalCotacaoOpen(true)}
                className="bg-[#EA6A1E] hover:bg-[#D55C15] text-white font-extrabold text-xs shadow-md h-9 px-4 flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isConsultaPermanente ? 'Retomar Registros Plenos' : 'Liberar Frota Completa'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => (window.location.href = CONTATO_PLANTAO_ALTGRUAS.whatsappLink)}
                className="border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold h-9 px-3"
              >
                WhatsApp Plantão
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <ModalPoliticaUso open={modalPoliticaOpen} onOpenChange={setModalPoliticaOpen} />
      <ModalSolicitarCotacao open={modalCotacaoOpen} onOpenChange={setModalCotacaoOpen} />
    </>
  )
}
