import React from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  ArrowLeft,
  Copyright,
  Award,
  BookOpen,
  AlertCircle,
  FileCode2,
  Layers,
} from 'lucide-react'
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
                Direitos Autorais, Marcas & Propriedade Intelectual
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
                <Copyright className="w-3.5 h-3.5" />
                Propriedade Intelectual
              </span>
              <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-medium">
                * Documento sólido para revisão por advogado
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Aviso de Direitos Autorais, Marcas e Regime Whitelabel
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              © {new Date().getFullYear()} AltGruas Control · Versão {APP_VERSION}
            </p>
          </div>

          <div className="space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
            {/* Seção 1 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                1. Titularidade do Software e Código-Fonte
              </h2>
              <p>
                A plataforma <strong>AltGruas Control</strong>, incluindo integralmente seu
                código-fonte, arquitetura de software, interfaces visuais, bases de dados,
                algoritmos de cálculo de preventivas por horímetro e tempo, e fluxos de atendimento
                de campo, é de titularidade e autoria exclusiva da{' '}
                <strong>AltGruas Equipamentos e Locações Ltda</strong> em conjunto com a{' '}
                <strong>Fator 4</strong>.
              </p>
              <p>
                Esta obra intelectual é tutelada pela legislação brasileira de proteção à
                propriedade intelectual de programas de computador (Lei Federal nº 9.609/1998) e
                pela Lei de Direitos Autorais (Lei Federal nº 9.610/1998). É expressamente proibida
                qualquer tentativa de engenharia reversa, descompilação, cópia de rotinas ou
                sublicenciamento sem autorização prévia por escrito.
              </p>
            </section>

            {/* Seção 2 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                2. Marcas Registradas e Metodologia NeRo
              </h2>
              <p>
                As marcas, logotipos, denominações comerciais e sinais distintivos{' '}
                <strong>"AltGruas"</strong>, <strong>"AltGruas Control"</strong> e a metodologia{' '}
                <strong>"NeRo"</strong> (conjunto de Procedimentos Operacionais Padrão, matriz de
                riscos e governança técnica de equipamentos de elevação de cargas) constituem
                propriedade industrial e intelectual reservada aos seus respectivos titulares.
              </p>
              <p>
                Nenhum usuário ou cliente adquire, pelo simples uso da plataforma ou contratação de
                serviços, qualquer licença ou cessão sobre as referidas marcas e metodologias,
                exceto nos limites expressos do contrato de licença.
              </p>
            </section>

            {/* Seção 3 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                3. Regime da Licença Whitelabel (Marca Completa)
              </h2>
              <p>
                A plataforma oferece a modalidade de <strong>Licenciamento Whitelabel</strong> a
                empresas e locadoras parceiras. Sob esse regime:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>
                  <strong>Uso da Marca do Licenciado:</strong> a empresa contratante recebe licença
                  temporária, limitada, não exclusiva e revogável para aplicar sua denominação,
                  logotipo e paleta de cores corporativa no cabeçalho e na capa de entrada de seus
                  próprios clientes.
                </li>
                <li>
                  <strong>Titularidade dos Direitos:</strong> as marcas e sinais do licenciado
                  permanecem de sua exclusiva propriedade. Em contrapartida, o motor de software,
                  estrutura de dados, banco e metodologias operacionais permanecem de titularidade
                  irrestrita da AltGruas & Fator 4.
                </li>
                <li>
                  <strong>Autonomia Operacional:</strong> o licenciado é integralmente responsável
                  perante seus clientes e contratantes pelos apontamentos, vistorias e serviços
                  lançados sob sua conta no sistema.
                </li>
              </ul>
            </section>

            {/* Seção 4 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                4. Titularidade dos Dados e Evidências dos Clientes
              </h2>
              <p>
                A AltGruas reitera expressamente que{' '}
                <strong>
                  não reivindica nenhum direito patrimonial ou autoral sobre o acervo técnico
                  produzido pela construtora ou contratante
                </strong>
                : laudos de engenharia, fotografias registradas nos canteiros, anotações de
                responsabilidade técnica (ARTs), cadastros de equipamentos e relatórios gerados
                pertencem com exclusividade à respectiva contratante.
              </p>
            </section>

            {/* Seção 5 */}
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[#004A99] flex items-center gap-2">
                5. Apoio à Rastreabilidade NR-18 / NR-35 (Regra NeRo)
              </h2>
              <p>
                O AltGruas Control constitui uma ferramenta tecnológica de apoio à rastreabilidade e
                organização de controles operacionais e de manutenção conforme as diretrizes da
                NR-18 e NR-35. O app não aprova nada e não substitui a atuação indispensável,
                inspeção presencial e laudo de engenheiro habilitado para liberação de máquinas em
                canteiro.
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

      {/* Rodapé institucional limpo */}
      <footer className="border-t border-slate-200 py-4 px-6 bg-white text-xs text-center text-slate-500">
        © {new Date().getFullYear()} AltGruas Control · Gestão de Frota, Gruas e Elevadores de
        Cremalheira · Todos os direitos reservados.
      </footer>
    </div>
  )
}
