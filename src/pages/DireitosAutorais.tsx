import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, ArrowLeft, Copyright, Award, BookOpen, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { APP_VERSION } from '@/config/version'

export default function DireitosAutorais() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#1D2A32] font-sans antialiased flex flex-col justify-between selection:bg-[#FF8C42]/20">
      {/* Topo */}
      <header className="sticky top-0 z-30 bg-[#004A99] text-white shadow-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F48024] flex items-center justify-center text-white shadow-md shadow-[#F48024]/30">
              <Copyright className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-extrabold text-lg text-white leading-none">AltGruas</span>
                <span className="text-[10px] uppercase tracking-widest text-[#F48024] font-bold">
                  Control
                </span>
              </div>
              <p className="text-[11px] text-white/80">
                Direitos Autorais & Propriedade Intelectual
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
              <Copyright className="w-3.5 h-3.5" />
              Propriedade Intelectual
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Aviso de Direitos Autorais & Marcas Registradas
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              © {new Date().getFullYear()} AltGruas Control · Versão {APP_VERSION}
            </p>
          </div>

          <div className="space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                1. Titularidade da Aplicação e Códigos
              </h2>
              <p>
                O software <strong>AltGruas Control</strong>, incluindo seu código-fonte,
                arquitetura, design de interface, rotinas de cálculo de manutenção, modelos digitais
                e fluxos operacionais, é de propriedade exclusiva da{' '}
                <strong>AltGruas & Fator 4</strong>, protegido pela legislação brasileira de
                direitos autorais (Lei nº 9.610/1998) e de propriedade intelectual de programas de
                computador (Lei nº 9.609/1998).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                2. Marcas Comerciais e Metodologias
              </h2>
              <p>
                As marcas e nomenclaturas <strong>"AltGruas"</strong>,{' '}
                <strong>"AltGruas Control"</strong> e <strong>"NeRo"</strong> (metodologia de
                procedimentos operacionais e governança de gruas) são de titularidade de seus
                respectivos criadores. É vedada a reprodução total ou parcial para uso comercial sem
                prévia autorização formal.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                3. Dados Técnicos da Sua Empresa
              </h2>
              <p>
                Os dados operacionais, fotografias inseridas por suas equipes em campo, laudos
                anexados e relatórios gerados pertencem exclusivamente à{' '}
                <strong>sua empresa</strong>. A AltGruas não reivindica direitos patrimoniais sobre
                os relatórios emitidos para as suas obras.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                4. Apoio à Rastreabilidade NR-18 / NR-35 (Regra NeRo)
              </h2>
              <p>
                O AltGruas Control constitui uma ferramenta de apoio à organização, histórico e
                rastreabilidade documental. O app não emite certificações de conformidade
                automáticas nem substitui a atuação, laudo e ART de profissional legalmente
                habilitado (Engenheiro Mecânico / de Segurança).
              </p>
            </section>
          </div>

          <DisclaimerConformidade variant="box" />

          {/* Links complementares */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <Link to="/privacidade" className="text-[#004A99] font-bold hover:underline">
                Privacidade
              </Link>
              <span className="text-slate-300">•</span>
              <Link to="/termos?modo=leitura" className="text-[#004A99] font-bold hover:underline">
                Termos de Uso
              </Link>
              <span className="text-slate-300">•</span>
              <Link to="/lgpd" className="text-[#004A99] font-bold hover:underline">
                LGPD
              </Link>
            </div>
            <span className="text-slate-500 font-medium">AltGruas & Fator 4</span>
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
