import React from 'react'
import { Link } from 'react-router-dom'
import {
  ShieldCheck,
  ArrowLeft,
  Copyright,
  Building2,
  CalendarDays,
  Landmark,
  FileCode2,
  Copy,
  Check,
  Mail,
  MessageCircle,
  Clock,
  Info,
  Scale,
  Ban,
  UserCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import { APP_VERSION } from '@/config/version'

const CNPJ_TITULAR = '26.639.736/0001-06'
const RAZAO_SOCIAL = 'FATOR 4.7 LTDA'

const DATA_ULTIMA_ATUALIZACAO = '07/11/2026'

const SECOES = [
  { id: 'sobre', label: 'Sobre' },
  { id: 'identificacao', label: 'Identificação' },
  { id: 'titularidade', label: 'Titularidade' },
  { id: 'condicoes', label: 'Condições de Uso' },
  { id: 'contato', label: 'Contato' },
]

export default function DireitosAutorais() {
  const { toast } = useToast()
  const [cnpjCopiado, setCnpjCopiado] = React.useState(false)

  const copiarCnpj = async () => {
    try {
      await navigator.clipboard.writeText(CNPJ_TITULAR)
      setCnpjCopiado(true)
      toast({ title: 'CNPJ copiado para a área de transferência' })
      setTimeout(() => setCnpjCopiado(false), 2500)
    } catch {
      toast({ title: 'Não foi possível copiar o CNPJ', variant: 'destructive' })
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#1D2A32] font-sans antialiased flex flex-col justify-between selection:bg-[#FF8C42]/20">
      {/* Topo */}
      <header className="bg-[#004A99] text-white shadow-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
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
                <p className="text-[11px] text-white/80">Documento oficial da titularidade</p>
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

          <h1 className="mt-4 text-2xl sm:text-3xl font-black tracking-tight text-white">
            Sobre e Termos de Uso
          </h1>
          <p className="text-sm text-white/85 mt-1">
            Informações legais e condições de uso dos aplicativos da {RAZAO_SOCIAL}
          </p>
          <p className="text-[11px] sm:text-xs text-white/70 mt-3">
            Última atualização: {DATA_ULTIMA_ATUALIZACAO} • Vigência a partir de 2026 • Versão do
            app {APP_VERSION}
          </p>
        </div>
      </header>

      {/* Navegação âncora */}
      <nav
        aria-label="Seções do documento"
        className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex items-center gap-5 overflow-x-auto">
          {SECOES.map((secao) => (
            <a
              key={secao.id}
              href={`#${secao.id}`}
              className="py-3 text-xs sm:text-sm font-semibold text-slate-500 hover:text-[#004A99] transition-colors whitespace-nowrap border-b-2 border-transparent hover:border-[#004A99]"
            >
              {secao.label}
            </a>
          ))}
        </div>
      </nav>

      {/* Conteúdo Central */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
        {/* Sobre */}
        <section id="sobre" className="scroll-mt-16">
          <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs">
              <Info className="w-3.5 h-3.5" />
              Apresentação
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">Sobre</h2>
            <p className="text-xs sm:text-sm text-slate-500 -mt-1">
              Quem somos e o objetivo desta página.
            </p>
            <div className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed pt-1">
              <p>
                Esta página estabelece a titularidade e as condições de uso dos aplicativos e
                sistemas web desenvolvidos para a {RAZAO_SOCIAL}, reunindo, em um único documento,
                as informações legais que regem o acesso e a utilização das ferramentas
                disponibilizadas pela empresa — incluindo o <strong>AltGruas Control</strong>,
                plataforma de apoio à rastreabilidade e organização de controles de frota, gruas e
                elevadores de cremalheira conforme NR-18/NR-35.
              </p>
              <p>
                A {RAZAO_SOCIAL} atua no setor de elevação de cargas para a construção civil,
                oferecendo soluções tecnológicas que apoiam o planejamento, a operação e o controle
                de movimentações de materiais em canteiros de obras.
              </p>
            </div>
          </article>
        </section>

        {/* Identificação do Titular */}
        <section id="identificacao" className="scroll-mt-16">
          <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs">
              <Building2 className="w-3.5 h-3.5" />
              Dados cadastrais
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Identificação do Titular
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 -mt-1">
              Dados de registro da pessoa jurídica titular dos aplicativos.
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {[
                {
                  icone: Building2,
                  rotulo: 'Razão social',
                  valor: RAZAO_SOCIAL,
                },
                {
                  icone: FileCode2,
                  rotulo: 'CNPJ',
                  valor: CNPJ_TITULAR,
                  mono: true,
                },
                {
                  icone: CalendarDays,
                  rotulo: 'Ano de criação dos aplicativos',
                  valor: '2026',
                },
                {
                  icone: Landmark,
                  rotulo: 'Natureza jurídica',
                  valor: 'Pessoa jurídica de direito privado',
                },
              ].map((item) => (
                <div
                  key={item.rotulo}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5"
                >
                  <div className="flex items-center gap-2 font-bold text-slate-900 text-xs uppercase tracking-wide">
                    <item.icone className="w-4 h-4 text-[#F48024]" />
                    <span className="text-[10px] sm:text-[11px]">{item.rotulo}</span>
                  </div>
                  <p
                    className={`text-sm font-semibold text-slate-800 ${
                      item.mono ? 'font-mono tracking-tight' : ''
                    }`}
                  >
                    {item.valor}
                  </p>
                </div>
              ))}
            </dl>
            <p className="text-[11px] text-slate-500 pt-1">
              Aplicativo de referência: <strong className="text-slate-700">AltGruas Control</strong>{' '}
              (v{APP_VERSION}) — Gestão de Frota, Gruas e Elevadores de Cremalheira.
            </p>
          </article>
        </section>

        {/* Titularidade e Direitos Autorais */}
        <section id="titularidade" className="scroll-mt-16">
          <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#004A99]/10 text-[#004A99] font-bold text-xs">
              <Copyright className="w-3.5 h-3.5" />
              Propriedade intelectual
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Titularidade e Direitos Autorais
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 -mt-1">
              Quem detém os direitos sobre os aplicativos e seus conteúdos.
            </p>
            <div className="border-l-4 border-[#004A99] bg-slate-50 rounded-r-2xl p-4 sm:p-5 space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <p>
                <strong>
                  Todos os direitos autorais, patrimoniais e de propriedade intelectual
                </strong>{' '}
                sobre os aplicativos e sistemas web desenvolvidos pela {RAZAO_SOCIAL} pertencem, com
                exclusividade, à {RAZAO_SOCIAL}. Essa titularidade abrange o{' '}
                <strong>código-fonte</strong>, o layout, o design, os textos, as imagens, a marca, a
                identidade visual, o banco de dados e a documentação.
              </p>
              <p>
                A proteção legal aplicável inclui a <strong>Lei nº 9.610/98</strong> (Lei de
                Direitos Autorais) e a <strong>Lei nº 9.609/98</strong> (Lei do Software).
              </p>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              No regime de <strong>Licença Whitelabel</strong>, a marca do licenciado é utilizada
              temporariamente mediante licença específica; o motor de software, a estrutura de dados
              e as metodologias permanecem de titularidade exclusiva da {RAZAO_SOCIAL}.
            </p>
          </article>
        </section>

        {/* Condições de Uso */}
        <section id="condicoes" className="scroll-mt-16">
          <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs">
              <ShieldCheck className="w-3.5 h-3.5" />
              Regras de utilização
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Condições de Uso
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 -mt-1">
              O que é permitido e o que é vedado ao usuário.
            </p>
            <ul className="space-y-2.5 pt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
                <span>
                  <strong>Uso permitido:</strong> utilização pessoal ou profissional das
                  funcionalidades disponibilizadas pela {RAZAO_SOCIAL}, conforme a finalidade para a
                  qual o sistema foi concebido.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Ban className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
                <span>
                  <strong>Vedação de cópia, reprodução, distribuição ou modificação:</strong> é
                  proibido copiar, reproduzir, distribuir ou modificar, total ou parcialmente,
                  qualquer parte dos aplicativos sem autorização escrita da {RAZAO_SOCIAL}.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Ban className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
                <span>
                  <strong>Vedação de engenharia reversa:</strong> é proibido descompilar,
                  decompilar, desmontar ou tentar obter o código-fonte dos aplicativos.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Ban className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
                <span>
                  <strong>Vedação de uso comercial por terceiros:</strong> é proibida a exploração
                  comercial, a sublicença ou a cessão do acesso ou da tecnologia a terceiros sem
                  licença expressa.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
                <span>
                  <strong>Responsabilidade pelas credenciais:</strong> o usuário é responsável pela
                  guarda, confidencialidade e uso de suas credenciais de acesso, respondendo por
                  todas as ações realizadas com elas.
                </span>
              </li>
            </ul>
          </article>
        </section>

        {/* Contato */}
        <section id="contato" className="scroll-mt-16">
          <article className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs">
              <Mail className="w-3.5 h-3.5" />
              Fale conosco
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">Contato</h2>
            <p className="text-xs sm:text-sm text-slate-500 -mt-1">
              Canal para solicitações sobre titularidade e licenciamento.
            </p>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              Solicitações sobre titularidade, licenciamento ou autorização de uso devem ser
              dirigidas à <strong>{RAZAO_SOCIAL}</strong>, identificando a razão social e o CNPJ{' '}
              {CNPJ_TITULAR} no assunto da mensagem.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <a
                href={`mailto:${CONTATO_FIXO_ALTGRUAS.email}`}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3 hover:border-[#004A99]/40 hover:bg-slate-100/60 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-[#004A99]/10 text-[#004A99] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wide">
                    E-mail
                  </p>
                  <p className="text-xs font-semibold text-slate-800 break-all">
                    {CONTATO_FIXO_ALTGRUAS.email}
                  </p>
                </div>
              </a>
              <a
                href={`https://wa.me/${CONTATO_FIXO_ALTGRUAS.whatsappRaw}`}
                target="_blank"
                rel="noreferrer"
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3 hover:border-[#004A99]/40 hover:bg-slate-100/60 transition-colors"
              >
                <div className="w-8 h-8 rounded-xl bg-[#004A99]/10 text-[#004A99] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wide">
                    WhatsApp / Telefone
                  </p>
                  <p className="text-xs font-semibold text-slate-800">
                    {CONTATO_FIXO_ALTGRUAS.whatsappFormatado}
                  </p>
                </div>
              </a>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3 text-[11px] text-slate-600">
              <Clock className="w-4 h-4 text-[#004A99] shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-800 block text-xs">
                  {CONTATO_FIXO_ALTGRUAS.nome}
                </strong>
                {CONTATO_FIXO_ALTGRUAS.horarioAtendimento}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={copiarCnpj}
                className="text-xs h-9 border-slate-300"
              >
                {cnpjCopiado ? (
                  <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 mr-1" />
                )}
                {cnpjCopiado ? 'CNPJ copiado' : 'Copiar CNPJ'}
              </Button>
            </div>
          </article>
        </section>

        <DisclaimerConformidade variant="box" />

        {/* Links complementares */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm px-6 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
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
          <span className="text-slate-500 font-medium">{RAZAO_SOCIAL}</span>
        </div>
      </main>

      {/* Rodapé institucional */}
      <footer className="border-t border-slate-200 py-4 px-6 bg-white text-xs text-center text-slate-500">
        © 2026 {RAZAO_SOCIAL} — CNPJ {CNPJ_TITULAR}. Todos os direitos autorais reservados.
      </footer>
    </div>
  )
}
