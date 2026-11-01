import React from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  ArrowLeft,
  Lock,
  FileText,
  CheckCircle2,
  UserCheck,
  HardHat,
  Camera,
  MapPin,
  Database,
  Share2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import { APP_VERSION } from '@/config/version'

export default function Privacidade() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#1D2A32] font-sans antialiased flex flex-col justify-between selection:bg-[#FF8C42]/20">
      {/* Topo Institucional */}
      <header className="sticky top-0 z-30 bg-[#004A99] text-white shadow-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F48024] flex items-center justify-center text-white shadow-md shadow-[#F48024]/30">
              <ShieldCheck className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-extrabold text-lg text-white leading-none">AltGruas</span>
                <span className="text-[10px] uppercase tracking-widest text-[#F48024] font-bold">
                  Control
                </span>
              </div>
              <p className="text-[11px] text-white/80">
                Política de Privacidade & Proteção de Dados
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
                <Lock className="w-3.5 h-3.5" />
                Política de Privacidade Integral
              </span>
              <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                * Documento sólido para revisão por advogado
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Política de Privacidade & Tratamento de Dados
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Versão 2.0 · Vigência: Novembro de 2026 · Plataforma AltGruas Control (v{APP_VERSION})
            </p>
          </div>

          <div className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {/* Seção 1 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                1. Visão Geral e Compromisso de Privacidade
              </h2>
              <p>
                A <strong>AltGruas Equipamentos e Locações Ltda</strong> (em cooperação técnica com
                a <strong>Fator 4</strong>) tem o compromisso intransigente de resguardar a
                privacidade, a integridade e a confidencialidade das informações tratadas na
                plataforma <strong>AltGruas Control</strong>.
              </p>
              <p>
                Esta Política de Privacidade descreve de forma transparente quais dados pessoais e
                operacionais são coletados, as finalidades específicas do tratamento, as bases
                legais que fundamentam cada atividade, os critérios de compartilhamento restrito,
                prazos de retenção e como os titulares podem exercer seus direitos assegurados pela
                Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD).
              </p>
            </section>

            {/* Seção 2 */}
            <section className="space-y-3">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                2. Quais Dados Coletamos
              </h2>
              <p>
                O AltGruas Control coleta exclusivamente as informações estritamente necessárias
                para a gestão técnica, rastreabilidade operacional de canteiros e cumprimento de
                requisitos normativos:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
                    <UserCheck className="w-4 h-4 text-[#004A99]" />
                    <span>Dados de Cadastro de Usuários</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Nome completo, e-mail corporativo, perfil de acesso (papel funcional), cargo,
                    empresa/construtora vinculada e telefone de contato informados na ativação da
                    conta.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
                    <HardHat className="w-4 h-4 text-[#F48024]" />
                    <span>Dados de Equipamentos e Obras</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Identificação de máquinas (fabricante, modelo, número de série, ano, capacidade,
                    altura de montagem), horímetro, endereço e dados do canteiro da obra
                    contratante.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
                    <Camera className="w-4 h-4 text-[#004A99]" />
                    <span>Fotos, Data, Hora e Geolocalização</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Registros fotográficos de intervenções mecânicas, checklists pré-operacionais,
                    check-in e check-out com timestamp e coordenadas GPS registradas em campo pelos
                    técnicos.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-xs">
                    <FileText className="w-4 h-4 text-[#F48024]" />
                    <span>Documentos Técnicos e Certificados</span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    ARTs de montagem e manutenção, laudos periciais de engenharia, certificados de
                    capacitação de operadores e técnicos (NR-18, NR-35) e manuais de fabricantes.
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 text-[11px] text-slate-600">
                <span className="font-bold text-slate-900 block text-xs">
                  Dados de Contato em Cotações e Orçamentos
                </span>
                <span>
                  Informações fornecidas espontaneamente por visitantes ou contratantes na
                  ferramenta pública de orçamento e solicitação de acesso (nome do solicitante,
                  empresa, telefone, e-mail, características da obra e necessidade de equipamento)
                  com a finalidade exclusiva de análise técnica e proposta comercial.
                </span>
              </div>
            </section>

            {/* Seção 3 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                3. Finalidades do Tratamento e Bases Legais (LGPD)
              </h2>
              <p>
                O tratamento de dados pessoais no AltGruas Control apoia-se em hipóteses legais
                taxativas do artigo 7º da LGPD:
              </p>
              <ul className="list-disc pl-5 space-y-2 text-slate-600">
                <li>
                  <strong>Cumprimento de Obrigação Legal e Regulatória (art. 7º, II):</strong>{' '}
                  guarda de históricos técnicos de manutenção, vistorias, registros de horímetro,
                  evidências fotográficas e certificados de capacitação conforme exigido pelas
                  Normas Regulamentadoras NR-18 e NR-35 do Ministério do Trabalho e Emprego.
                </li>
                <li>
                  <strong>Execução de Contrato e Procedimentos Preliminares (art. 7º, V):</strong>{' '}
                  autenticação e liberação de acessos, prestação de serviços de locação e
                  manutenção, roteamento de ordens de serviço, emissão de relatórios de atendimento
                  e atendimento a solicitações de orçamento.
                </li>
                <li>
                  <strong>Legítimo Interesse do Controlador (art. 7º, IX):</strong> garantia da
                  segurança da aplicação, prevenção a fraudes de identidade, trilha de auditoria
                  eletrônica e suporte técnico aos usuários.
                </li>
                <li>
                  <strong>Consentimento do Titular (art. 7º, I):</strong> obtido de forma livre,
                  informada e inequívoca no momento do aceite formal desta Política de Privacidade e
                  dos Termos de Uso.
                </li>
              </ul>
            </section>

            {/* Seção 4 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                4. Compartilhamento Restrito de Informações
              </h2>
              <p>
                A AltGruas segue política rigorosa de não comercialização de dados pessoais. O
                compartilhamento ocorre exclusivamente nas seguintes hipóteses técnicas e
                operacionais:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>
                  <strong>Com a Construtora ou Cliente Contratante:</strong> acesso aos dados
                  operacionais das obras contratadas, fotos de atendimento, relatórios técnicos,
                  dados funcionais dos técnicos designados e fichas dos equipamentos alocados.
                </li>
                <li>
                  <strong>Com Licenciados Whitelabel (quando aplicável):</strong> a empresa parceira
                  licenciada tem acesso restrito e isolado exclusivamente aos dados de seus próprios
                  clientes e obras credenciadas sob sua conta.
                </li>
                <li>
                  <strong>Com Provedores de Infraestrutura de Nuvem e Autenticação:</strong>{' '}
                  provedores de hospedagem segura de banco de dados (Supabase / Postgres com Row
                  Level Security) e envio de e-mails transacionais de ativação e recuperação de
                  senha.
                </li>
                <li>
                  <strong>Por Determinação Legal ou Ordem Judicial:</strong> mediante requisição
                  fundamentada de autoridades fiscalizadoras do trabalho (MTE / SIT), órgãos do
                  Poder Judiciário ou Ministério Público.
                </li>
              </ul>
            </section>

            {/* Seção 5 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                5. Retenção e Descarte de Dados
              </h2>
              <p>
                Os registros técnicos e operacionais são mantidos durante toda a vigência da relação
                contratual e pelo período legal adicional necessário para o cumprimento das
                obrigações de guarda e segurança do trabalho (prazo prescricional e regulatório de
                até 20 anos para livros e fichas de segurança das máquinas, conforme diretrizes das
                NRs).
              </p>
              <p>
                Ao término de contratos de prestação de serviços, assegura-se à contratante o prazo
                de <strong>90 (noventa) dias corridos</strong> para a exportação integral de seus
                históricos e relatórios técnicos. Encerrado o prazo de custódia e exauridas as
                finalidades legais, os dados são descartados de forma segura ou anonimizados para
                estatísticas agregadas.
              </p>
            </section>

            {/* Seção 6 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                6. Segurança da Informação e Armazenamento Local
              </h2>
              <p>
                Adotamos medidas técnicas e administrativas aptas a proteger os dados pessoais
                contra acessos não autorizados e situações acidentais ou ilícitas de destruição,
                perda, alteração ou vazamento:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>
                  Criptografia de ponta a ponta em trânsito com protocolo seguro HTTPS / TLS 1.3.
                </li>
                <li>
                  Políticas granulares de isolamento no banco de dados (Row Level Security — RLS),
                  garantindo que cada usuário acesse exclusivamente os dados autorizados para o seu
                  perfil e sua construtora.
                </li>
                <li>
                  Armazenamento local seguro no navegador (LocalStorage e Cache de PWA) estritamente
                  limitado ao funcionamento técnico do aplicativo, sem qualquer cookie de
                  publicidade ou ferramenta de rastreamento comportamental de terceiros.
                </li>
              </ul>
            </section>

            {/* Seção 7 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                7. Direitos do Titular de Dados
              </h2>
              <p>
                Em conformidade com o art. 18 da LGPD, o titular de dados pessoais pode exercer a
                qualquer momento: confirmação da existência de tratamento; acesso aos dados;
                correção de dados incompletos ou inexatos; eliminação de dados tratados com seu
                consentimento; portabilidade e exportação de seus registros; revogação do
                consentimento.
              </p>
              <p>
                Para exercer qualquer desses direitos, consulte a página específica de{' '}
                <Link
                  to="/lgpd"
                  className="text-[#004A99] font-bold underline hover:text-[#F48024]"
                >
                  LGPD & Direitos do Titular
                </Link>{' '}
                ou utilize nosso canal direto de contato abaixo.
              </p>
            </section>

            {/* Seção 8 */}
            <section className="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <h2 className="text-sm font-bold text-[#004A99] flex items-center gap-2">
                8. Canal de Contato do Responsável pelo Tratamento (Encarregado / DPO)
              </h2>
              <p className="text-xs text-slate-700 leading-relaxed">
                Para dúvidas, requisições sobre seus dados pessoais ou esclarecimentos sobre esta
                Política de Privacidade, entre em contato diretamente com a equipe responsável:
              </p>
              <div className="pt-2 text-xs text-slate-800 space-y-1">
                <p>
                  <strong>Entidade:</strong> AltGruas Equipamentos e Locações Ltda (em conjunto com
                  Fator 4)
                </p>
                <p>
                  <strong>E-mail institucional:</strong> {CONTATO_FIXO_ALTGRUAS.email}
                </p>
                <p>
                  <strong>Plantão de Atendimento Técnico:</strong>{' '}
                  {CONTATO_FIXO_ALTGRUAS.telefoneFormatado} (WhatsApp / Chamada de voz)
                </p>
                <p>
                  <strong>Horário:</strong> {CONTATO_FIXO_ALTGRUAS.horarioAtendimento}
                </p>
              </div>
            </section>
          </div>

          <DisclaimerConformidade variant="box" />

          {/* Links complementares */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <Link to="/termos?modo=leitura" className="text-[#004A99] font-bold hover:underline">
                Termos de Uso
              </Link>
              <span className="text-slate-300">•</span>
              <Link to="/lgpd" className="text-[#004A99] font-bold hover:underline">
                LGPD & Direitos do Titular
              </Link>
              <span className="text-slate-300">•</span>
              <Link to="/direitos-autorais" className="text-[#004A99] font-bold hover:underline">
                Direitos Autorais
              </Link>
            </div>
            <span className="text-slate-500 font-medium">
              © {new Date().getFullYear()} AltGruas Control · Gestão de Frota, Gruas e Elevadores
            </span>
          </div>
        </article>
      </main>

      {/* Rodapé institucional limpo */}
      <footer className="border-t border-slate-200 py-4 px-6 bg-white text-xs text-center text-slate-500">
        © {new Date().getFullYear()} AltGruas Control · Apoio à rastreabilidade técnica NR-18 /
        NR-35 · Todos os direitos reservados.
      </footer>
    </div>
  )
}
