import React from 'react'
import { FAQ_ADMINISTRADOR, FAQ_POR_PERFIL, ItemFaqAdmin } from '@/data/onboardingData'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  HelpCircle,
  BookOpen,
  Shield,
  ChevronRight,
  Sparkles,
  MessageCircle,
  FileSpreadsheet,
  ExternalLink,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useOnboarding } from '@/context/OnboardingContext'
import { useAuth } from '@/hooks/use-auth'
import { PERFIS_SISTEMA } from '@/data/perfisPermissoesData'

export default function AjudaFaq() {
  const { abrirTutorial } = useOnboarding()
  const { perfilEfetivoId, isAdmin } = useAuth()
  const perfilAtual = PERFIS_SISTEMA.find((p) => p.id === perfilEfetivoId) || PERFIS_SISTEMA[0]

  // Seleciona FAQ conforme o perfil efetivo
  const faqsParaExibir: ItemFaqAdmin[] = isAdmin
    ? FAQ_ADMINISTRADOR
    : FAQ_POR_PERFIL[perfilEfetivoId as keyof typeof FAQ_POR_PERFIL] || [
        {
          numero: 1,
          pergunta: 'Como obter suporte ou atendimento da AltGruas?',
          resposta:
            'Acesse a área de Solicitações ou entre em contato diretamente pelo WhatsApp/telefone do plantão AltGruas disponível na plataforma.',
        },
        {
          numero: 2,
          pergunta: 'Como consultar dados e relatórios do equipamento?',
          resposta:
            'Escaneie o QR Code afixado no equipamento ou utilize os menus de Equipamentos e Relatórios para consultar laudos e checklists.',
        },
      ]

  const tituloPagina = isAdmin ? 'Ajuda & FAQ do Administrador' : 'Ajuda & FAQ'
  const descricaoPagina = isAdmin
    ? 'Consulte as respostas operacionais mais frequentes sobre gestão de clientes, escopos de perfis, solicitações, modo offline e rastreabilidade QR.'
    : `Consulte as principais orientações e procedimentos para o seu perfil (${perfilAtual.nome}) no AltGruas Control.`

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Banner Principal com Identidade AltGruas: Azul #004A99 e Laranja #F48024 */}
      <div className="bg-[#004A99] text-white rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-[#F48024] text-white text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>
                {isAdmin
                  ? 'Central de Suporte & Diretrizes'
                  : `Guia & Suporte • ${perfilAtual.nome}`}
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">
              {tituloPagina}
            </h1>
            <p className="text-xs md:text-sm text-white/90 max-w-xl font-medium leading-relaxed">
              {descricaoPagina}
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row gap-2.5">
            {isAdmin && (
              <Button
                asChild
                className="bg-white/15 hover:bg-white/25 text-white border border-white/30 font-bold text-xs h-11 px-4 rounded-xl shadow-md flex items-center gap-2 transition-colors"
              >
                <Link to="/apresentacao-comercial">
                  <FileSpreadsheet className="w-4 h-4 text-[#F48024]" />
                  <span>Apresentação Comercial (PDF)</span>
                </Link>
              </Button>
            )}

            <Button
              type="button"
              onClick={() => abrirTutorial()}
              className="bg-[#F48024] hover:bg-[#DD5D12] text-white font-bold text-xs h-11 px-5 rounded-xl shadow-lg flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>Ver Tutorial do Meu Perfil</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Card do Acordeão com as Perguntas e Respostas Contextuais */}
      <Card className="border border-slate-200/80 shadow-md rounded-3xl overflow-hidden bg-white">
        <CardHeader className="bg-slate-50/80 border-b border-slate-200/80 p-5 md:p-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#004A99]/10 text-[#004A99] flex items-center justify-center font-bold">
                <HelpCircle className="w-4 h-4 text-[#004A99]" />
              </div>
              <div>
                <CardTitle className="text-base font-black text-[#1A1A1A] uppercase">
                  Perguntas Frequentes — {perfilAtual.nome}
                </CardTitle>
                <CardDescription className="text-xs text-slate-500">
                  Respostas diretas e procedimentos operacionais padronizados
                </CardDescription>
              </div>
            </div>
            <span className="text-[11px] font-bold text-[#004A99] bg-[#004A99]/10 px-2.5 py-1 rounded-full">
              {faqsParaExibir.length} tópico{faqsParaExibir.length > 1 ? 's' : ''} essencial
              {faqsParaExibir.length > 1 ? 'is' : ''}
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-4 md:p-6">
          <Accordion type="single" collapsible defaultValue="item-1" className="space-y-3">
            {faqsParaExibir.map((faq) => (
              <AccordionItem
                key={faq.numero}
                value={`item-${faq.numero}`}
                className="border border-slate-200 rounded-2xl px-4 py-1 data-[state=open]:border-[#004A99] data-[state=open]:bg-slate-50/50 transition-colors"
              >
                <AccordionTrigger className="hover:no-underline py-3 text-left font-bold text-sm text-[#1A1A1A] hover:text-[#004A99]">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-[#004A99] text-white text-xs font-black flex items-center justify-center shrink-0">
                      {faq.numero}
                    </span>
                    <span>{faq.pergunta}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-1 pb-4 pl-9 text-xs md:text-sm text-slate-700 leading-relaxed font-medium">
                  <div className="p-3.5 bg-white rounded-xl border border-slate-200/90 shadow-sm text-slate-800">
                    {faq.resposta}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      {/* Seção adicional: Tutoriais por Perfil — Visível SOMENTE ao Administrador */}
      {isAdmin && (
        <Card className="border border-slate-200 shadow-sm rounded-3xl bg-white p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-black uppercase text-[#1A1A1A] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#004A99]" />
                <span>Tutoriais por Perfil (Simulação & Treinamento)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Como administrador, você pode abrir e revisar o passo a passo de qualquer perfil:
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PERFIS_SISTEMA.map((p) => {
              const isAtivo = p.id === perfilEfetivoId
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => abrirTutorial(p.id)}
                  className={`p-3.5 rounded-2xl text-left border transition-all flex flex-col justify-between group ${
                    isAtivo
                      ? 'border-[#004A99] bg-[#004A99]/5 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        #{p.numero} • {p.lado === 'altgruas' ? 'AltGruas' : 'Cliente'}
                      </span>
                      {isAtivo && (
                        <span className="text-[9px] font-extrabold uppercase bg-[#004A99] text-white px-1.5 py-0.2 rounded-full">
                          Ativo
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-xs text-[#1A1A1A] group-hover:text-[#004A99] line-clamp-1">
                      {p.nome}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-[#F48024]">
                    <span>Abrir tutorial</span>
                    <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}
