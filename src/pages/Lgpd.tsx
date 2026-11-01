import React from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  ArrowLeft,
  FileCheck,
  CheckCircle2,
  UserCheck,
  Scale,
  Clock,
  Mail,
  Phone,
  HelpCircle,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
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

      {/* Conteúdo Central */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
        <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 md:p-10 space-y-7">
          <div className="border-b border-slate-200 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#004A99]/10 text-[#004A99] font-bold text-xs">
                <FileCheck className="w-3.5 h-3.5" />
                Governança e Proteção de Dados
              </span>
              <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                * Documento sólido para revisão por advogado
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Diretrizes LGPD & Direitos do Titular de Dados
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Em estrita conformidade com a Lei Federal nº 13.709/2018 · Versão {APP_VERSION}
            </p>
          </div>

          <div className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {/* Seção 1 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                1. Papel da AltGruas no Tratamento de Dados
              </h2>
              <p>
                No ecossistema do <strong>AltGruas Control</strong>, os papéis de tratamento são
                estruturados com transparência conforme as definições do art. 5º da Lei Federal nº
                13.709/2018:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-slate-600">
                <li>
                  <strong>Controladora:</strong> relativamente aos dados cadastrais das contas
                  administrativas, credenciais de login, faturamento comercial, contratos de
                  locação/licenciamento e dados de sua própria equipe técnica interna.
                </li>
                <li>
                  <strong>Operadora:</strong> relativamente aos dados dos colaboradores, operadores,
                  engenheiros e mestres das construtoras clientes inseridos nos módulos operacionais
                  de cada canteiro de obras, tratando esses dados estritamente em nome e segundo as
                  instruções e propósitos técnicos da contratante.
                </li>
              </ul>
            </section>

            {/* Seção 2 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                2. Bases Legais Aplicáveis (Art. 7º da LGPD)
              </h2>
              <p>
                Todas as operações de tratamento de dados realizadas pela plataforma estão
                respaldadas em fundamentos legais expressos:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>
                  <strong>Cumprimento de obrigação legal e regulatória (art. 7º, II):</strong>{' '}
                  especialmente as exigências das Normas Regulamentadoras NR-18 e NR-35 expedidas
                  pelo Ministério do Trabalho sobre rastreabilidade de manutenções, inspeções,
                  ensaios de segurança e registros de operadores de máquinas de elevação.
                </li>
                <li>
                  <strong>Execução de contrato ou procedimentos preliminares (art. 7º, V):</strong>{' '}
                  para disponibilização da plataforma, emissão de ordens de serviço, vistorias e
                  atendimento de chamados técnicos.
                </li>
                <li>
                  <strong>Legítimo interesse do controlador (art. 7º, IX):</strong> para garantia da
                  estabilidade e segurança da informação, auditoria contra fraudes e melhoria
                  contínua dos processos.
                </li>
                <li>
                  <strong>Consentimento do titular (art. 7º, I):</strong> manifestado de forma
                  expressa no cadastro e no aceite digital dos Termos de Uso e da Política de
                  Privacidade.
                </li>
              </ul>
            </section>

            {/* Seção 3 */}
            <section className="space-y-3">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                3. Direitos Assegurados ao Titular (Art. 18 da LGPD)
              </h2>
              <p>
                Todo usuário ou titular cadastrado tem o direito garantido de obter da AltGruas, a
                qualquer momento e mediante requisição formal:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900 text-xs">Confirmação e Acesso</strong>
                  <span className="text-[11px] text-slate-600 leading-normal block mt-0.5">
                    Confirmar a existência de tratamento e acessar todos os dados pessoais mantidos
                    na conta.
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900 text-xs">Correção de Dados</strong>
                  <span className="text-[11px] text-slate-600 leading-normal block mt-0.5">
                    Solicitar a retificação imediata de informações incompletas, inexatas ou
                    desatualizadas.
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900 text-xs">
                    Anonimização, Bloqueio ou Eliminação
                  </strong>
                  <span className="text-[11px] text-slate-600 leading-normal block mt-0.5">
                    Requerer a eliminação de dados desnecessários ou tratados em desconformidade com
                    a lei, ressalvada a retenção por dever regulatório.
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900 text-xs">
                    Portabilidade e Exportação
                  </strong>
                  <span className="text-[11px] text-slate-600 leading-normal block mt-0.5">
                    Exportar relatórios técnicos, históricos e documentos em formato digital
                    estruturado em até 10 dias corridos.
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900 text-xs">
                    Informações sobre Compartilhamento
                  </strong>
                  <span className="text-[11px] text-slate-600 leading-normal block mt-0.5">
                    Saber com quais entidades públicas ou privadas houve compartilhamento de dados.
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <strong className="block text-slate-900 text-xs">
                    Revogação do Consentimento
                  </strong>
                  <span className="text-[11px] text-slate-600 leading-normal block mt-0.5">
                    Revogar a autorização dada anteriormente, sendo informado sobre as consequências
                    operacionais no uso do app.
                  </span>
                </div>
              </div>
            </section>

            {/* Seção 4 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                4. Como Exercer seus Direitos e Prazos de Resposta
              </h2>
              <p>
                Para exercer qualquer dos direitos previstos no art. 18 da LGPD, o titular deverá
                enviar solicitação formal identificando-se através do e-mail do canal de atendimento
                ou via WhatsApp do Plantão AltGruas.
              </p>
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 space-y-1.5 text-xs text-amber-950">
                <div className="flex items-center gap-2 font-bold">
                  <Clock className="w-4 h-4 text-[#F48024]" />
                  <span>Prazos de Atendimento</span>
                </div>
                <p className="leading-relaxed">
                  <strong>Resposta imediata simplificada:</strong> confirmação de recebimento e
                  declaração preliminar sobre a existência de tratamento em formato resumido.
                </p>
                <p className="leading-relaxed">
                  <strong>Declaração clara e completa ou providência requisitada:</strong> prazo
                  legal de até <strong>15 (quinze) dias úteis</strong>, a contar da comprovação da
                  identidade do solicitante.
                </p>
                <p className="leading-relaxed">
                  <strong>Exportação de dados operacionais e relatórios de obras:</strong>{' '}
                  disponibilizada em até <strong>10 (dez) dias corridos</strong>, conforme
                  compromisso firmado na Política de Uso da plataforma.
                </p>
              </div>
            </section>

            {/* Seção 5 */}
            <section className="space-y-3 p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200">
              <h2 className="text-sm sm:text-base font-bold text-[#004A99] flex items-center gap-2">
                5. Canal Oficial do Responsável pelo Tratamento (Encarregado / DPO)
              </h2>
              <p className="text-xs text-slate-700 leading-relaxed">
                A AltGruas disponibiliza canal permanente e direto para esclarecimentos sobre
                tratamento de dados, solicitações de titulares e interlocução com a Autoridade
                Nacional de Proteção de Dados (ANPD):
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs text-slate-800">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200">
                  <Mail className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-slate-900">E-mail de Contato LGPD</span>
                    <a
                      href={`mailto:${CONTATO_FIXO_ALTGRUAS.email}`}
                      className="text-[#004A99] hover:underline font-medium break-all"
                    >
                      {CONTATO_FIXO_ALTGRUAS.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-slate-200">
                  <Phone className="w-4 h-4 text-[#F48024] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-slate-900">Plantão AltGruas</span>
                    <span className="text-slate-700 font-medium">
                      {CONTATO_FIXO_ALTGRUAS.telefoneFormatado} (Voz / WhatsApp)
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 pt-1">
                Atendimento: {CONTATO_FIXO_ALTGRUAS.horarioAtendimento}.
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
              <span className="text-slate-300">•</span>
              <Link to="/direitos-autorais" className="text-[#004A99] font-bold hover:underline">
                Direitos Autorais
              </Link>
            </div>
            <span className="text-slate-500 font-medium">
              © {new Date().getFullYear()} AltGruas Control · Gestão de Frota
            </span>
          </div>
        </article>
      </main>

      {/* Rodapé limpo */}
      <footer className="border-t border-slate-200 py-4 px-6 bg-white text-xs text-center text-slate-500">
        © {new Date().getFullYear()} AltGruas Control · Apoio à rastreabilidade técnica conforme
        NR-18 e NR-35 · Todos os direitos reservados.
      </footer>
    </div>
  )
}
