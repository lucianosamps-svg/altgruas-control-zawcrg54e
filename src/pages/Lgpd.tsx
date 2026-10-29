import React from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  ArrowLeft,
  Lock,
  FileCheck,
  CheckCircle2,
  UserCheck,
  Scale,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { APP_VERSION } from '@/config/version'

export default function Lgpd() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#1D2A32] font-sans antialiased flex flex-col justify-between selection:bg-[#FF8C42]/20">
      {/* Topo */}
      <header className="sticky top-0 z-30 bg-[#004A99] text-white shadow-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F48024] flex items-center justify-center text-white shadow-md shadow-[#F48024]/30">
              <Scale className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-extrabold text-lg text-white leading-none">AltGruas</span>
                <span className="text-[10px] uppercase tracking-widest text-[#F48024] font-bold">
                  Control
                </span>
              </div>
              <p className="text-[11px] text-white/80">
                LGPD — Lei Geral de Proteção de Dados (Lei nº 13.709/2018)
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            asChild
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs h-9"
          >
            <Link to="/">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              <span>Voltar ao App</span>
            </Link>
          </Button>
        </div>
      </header>

      {/* Conteúdo */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
        <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 md:p-10 space-y-7">
          <div className="border-b border-slate-200 pb-5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#004A99]/10 text-[#004A99] font-bold text-xs mb-2">
              <FileCheck className="w-3.5 h-3.5" />
              Conformidade LGPD
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Diretrizes de Proteção de Dados e Direitos do Titular
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Em conformidade com a Lei Federal nº 13.709/2018 · Versão {APP_VERSION}
            </p>
          </div>

          <div className="space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                1. Papel da AltGruas no Tratamento de Dados
              </h2>
              <p>No âmbito das operações da plataforma AltGruas Control:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>
                  <strong>Controladora:</strong> no que diz respeito aos dados cadastrais das contas
                  de usuários administradores, técnicos internos da AltGruas e dados necessários
                  para faturamento e gestão contratual.
                </li>
                <li>
                  <strong>Operadora:</strong> no que diz respeito aos dados de colaboradores das
                  construtoras e locadoras clientes cadastrados para operar no app, atuando
                  estritamente sob as instruções e propósitos técnicos acordados.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                2. Bases Legais Utilizadas
              </h2>
              <p>
                O tratamento de dados pessoais no AltGruas Control apoia-se nas seguintes bases
                legais do art. 7º da LGPD:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                <li>
                  <strong>Cumprimento de obrigação legal e regulatória (art. 7º, II):</strong>{' '}
                  especialmente as obrigações da NR-18 e NR-35 do Ministério do Trabalho sobre
                  rastreabilidade de manutenções e registros de segurança de gruas e elevadores.
                </li>
                <li>
                  <strong>Execução de contrato (art. 7º, V):</strong> para prestação dos serviços
                  contratados pelas construtoras, locadoras e parceiros.
                </li>
                <li>
                  <strong>Legítimo interesse (art. 7º, IX):</strong> para melhoria operacional,
                  segurança cibernética e prevenção a fraudes.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                3. Direitos dos Titulares (Art. 18 da LGPD)
              </h2>
              <p>
                Qualquer titular cadastrado pode requerer à AltGruas, a qualquer tempo e mediante
                confirmação de identidade:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900">Confirmação e Acesso</strong>
                  <span className="text-xs text-slate-600">
                    Saber se tratamos seus dados e solicitar cópia.
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900">Correção</strong>
                  <span className="text-xs text-slate-600">
                    Retificar dados incompletos ou inexatos.
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900">Portabilidade & Exportação</strong>
                  <span className="text-xs text-slate-600">
                    Exportar registros técnicos da sua frota a qualquer momento.
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900">
                    Informação sobre Compartilhamento
                  </strong>
                  <span className="text-xs text-slate-600">
                    Clareza sobre entidades com as quais há integração técnica.
                  </span>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                4. Canal de Atendimento ao Titular (Encarregado DPO)
              </h2>
              <p>
                Para exercer qualquer dos direitos previstos ou registrar solicitações sobre a LGPD:
                <br />
                <strong>E-mail:</strong> lgpd@altgruas.com.br / contato@altgruas.com.br
                <br />
                <strong>Atendimento:</strong> Blumenau / Balneário Camboriú — SC · (47) 99675-5038
              </p>
            </section>
          </div>

          <DisclaimerConformidade variant="box" />

          {/* Links complementares */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <Link to="/privacidade" className="text-[#004A99] font-bold hover:underline">
                Aviso de Privacidade
              </Link>
              <span className="text-slate-300">•</span>
              <Link to="/termos?modo=leitura" className="text-[#004A99] font-bold hover:underline">
                Termos de Uso
              </Link>
            </div>
            <span className="text-slate-500 font-medium">
              © {new Date().getFullYear()} AltGruas Control
            </span>
          </div>
        </article>
      </main>

      {/* Rodapé */}
      <footer className="border-t border-slate-200 py-4 px-6 bg-white text-xs text-center text-slate-500">
        © {new Date().getFullYear()} AltGruas Control · Apoio à rastreabilidade NR-18/NR-35.
      </footer>
    </div>
  )
}
