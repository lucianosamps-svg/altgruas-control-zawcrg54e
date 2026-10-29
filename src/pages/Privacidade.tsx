import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, ArrowLeft, Lock, Eye, FileText, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { APP_VERSION } from '@/config/version'

export default function Privacidade() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#1D2A32] font-sans antialiased flex flex-col justify-between selection:bg-[#FF8C42]/20">
      {/* Topo */}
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

      {/* Conteúdo */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
        <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 md:p-10 space-y-7">
          <div className="border-b border-slate-200 pb-5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#004A99]/10 text-[#004A99] font-bold text-xs mb-2">
              <Lock className="w-3.5 h-3.5" />
              Privacidade AltGruas Control
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Aviso de Privacidade & Tratamento de Dados
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Última atualização: Outubro de 2026 · Versão {APP_VERSION}
            </p>
          </div>

          <div className="space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                1. Compromisso com a Privacidade
              </h2>
              <p>
                A <strong>AltGruas</strong> (em parceria com a Fator 4) leva a privacidade e a
                segurança das informações corporativas e técnicas a sério. O{' '}
                <strong>AltGruas Control</strong> é uma plataforma dedicada à rastreabilidade de
                frotas de gruas e elevadores de cremalheira, projetada para atender clientes,
                engenheiros, técnicos e gestores de obras.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                2. Quais dados coletamos
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>
                  <strong>Dados de identificação e acesso:</strong> nome completo, e-mail
                  corporativo, perfil de acesso (papel), cargo/função e vínculo com a
                  empresa/construtora.
                </li>
                <li>
                  <strong>Dados operacionais e técnicos:</strong> registros de manutenções,
                  horímetro de equipamentos, checklists pré-operacionais, fotos registradas em
                  canteiro, ocorrências e apontamentos de não conformidade.
                </li>
                <li>
                  <strong>Dados de rastreabilidade de acesso:</strong> registro de data, hora e
                  endereço IP no aceite dos Termos de Uso e nas operações críticas de auditoria.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                3. Finalidade do tratamento
              </h2>
              <p>
                Os dados coletados destinam-se exclusivamente à gestão técnica de frotas, histórico
                de intervenções, organização documental e apoio à rastreabilidade conforme
                diretrizes da <strong>NR-18 e NR-35</strong>.
              </p>
              <p className="p-3 rounded-xl bg-slate-50 border-l-4 border-[#F48024] text-xs font-semibold text-slate-800">
                A AltGruas não comercializa, não aluga e não compartilha dados de clientes ou
                técnicos com terceiros para fins publicitários.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                4. Propriedade dos Registros Técnicos
              </h2>
              <p>
                Conforme a Política de Uso v1.1 do AltGruas Control:{' '}
                <em>
                  "Seus registros pertencem à sua empresa e podem ser exportados a qualquer momento"
                </em>
                . Relatórios, fotos e históricos vinculados aos equipamentos de sua obra permanecem
                disponíveis para consulta e download.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                5. Segurança da Informação
              </h2>
              <p>
                Adotamos conexões criptografadas (HTTPS/TLS), autenticação segura com controle
                granular de perfis (RLS - Row Level Security) e armazenamento em nuvem com alta
                disponibilidade.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                6. Contato do Encarregado
              </h2>
              <p>
                Para exercer seus direitos de titular ou esclarecer dúvidas sobre seus dados:
                <br />
                <strong>E-mail:</strong> contato@altgruas.com.br · <strong>Plantão:</strong> (47)
                99675-5038
              </p>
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
            </div>
            <span className="text-slate-500 font-medium">
              © {new Date().getFullYear()} AltGruas Control
            </span>
          </div>
        </article>
      </main>

      {/* Rodapé */}
      <footer className="border-t border-slate-200 py-4 px-6 bg-white text-xs text-center text-slate-500">
        © {new Date().getFullYear()} AltGruas Control · Todos os direitos reservados.
      </footer>
    </div>
  )
}
