import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  ShieldAlert,
  Layers,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Target,
  Users,
  FileText,
  Clock,
  Sparkles,
  Lock,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import logoNeRo from '@/assets/logo-nero-c9b53.png'

/**
 * Projeto NeRo — aba ABERTA a todos os perfis (03/12/2026).
 *
 * Decisão do Samps: os POPs NeRo e a Matriz POP NeRo saíram do app do Control,
 * porque o NeRo passou a ser um produto vendido separadamente, com ferramenta
 * própria. Este app deixa de ser a ferramenta e passa a ser a porta de
 * apresentação: quem abre aqui entende o que é o NeRo e como contratar.
 *
 * IMPORTANTE (conteúdo provisório): o texto desta página foi escrito como
 * primeira versão para discussão. Números e etapas de implantação ainda NÃO
 * foram validados pelo Samps — por isso tudo o que depende de número ficou
 * marcado com [CONFERIR] e não há preço nem prazo fechado na tela.
 */

const PILARES = [
  {
    icone: Target,
    titulo: 'Diagnóstico',
    descricao:
      'A situação com potencial de acidente identificada na operação ou no planejamento da obra.',
  },
  {
    icone: ShieldAlert,
    titulo: 'Avaliação de risco',
    descricao:
      'Severidade, probabilidade e consequência técnica avaliadas por quem responde pela operação.',
  },
  {
    icone: ClipboardCheck,
    titulo: 'Solução e procedimento',
    descricao:
      'O passo a passo padronizado para executar com segurança, com o registro que comprova cada etapa.',
  },
]

const ETAPAS_IMPLANTACAO = [
  {
    numero: 1,
    titulo: 'Apresentação',
    descricao:
      'Demonstração do NeRo para a diretoria e para a segurança do trabalho, com o escopo do acervo aplicado ao tipo de operação da construtora.',
    prazo: 'Etapa comercial',
  },
  {
    numero: 2,
    titulo: 'Planejamento da implantação',
    descricao:
      'Levantamento das obras, dos equipamentos e das equipes envolvidas. Definição de quem escreve, quem revisa e quem aprova cada POP dentro da empresa.',
    prazo: 'Antes da implantação',
  },
  {
    numero: 3,
    titulo: 'Implantação',
    descricao:
      'Configuração da conta, carga do acervo aplicável, treinamento das equipes e acompanhamento das primeiras semanas de uso em campo.',
    prazo: 'Depende do tamanho da construtora',
  },
]

const ENTREGAS = [
  {
    icone: BookOpen,
    titulo: 'Acervo de POPs',
    descricao:
      'Procedimentos Operacionais Padrão organizados por categoria de risco, com diagnóstico, avaliação de risco e solução.',
  },
  {
    icone: Layers,
    titulo: 'Matriz POP × Registro',
    descricao:
      'O cruzamento que mostra, para cada tipo de registro da obra, quais POPs se aplicam — e em que momento registrar.',
  },
  {
    icone: FileText,
    titulo: 'Documento versionado',
    descricao:
      'Cada POP com revisão, data e responsável, para que o documento em vigor em cada data seja rastreável.',
  },
  {
    icone: GraduationCap,
    titulo: 'Implantação acompanhada',
    descricao:
      'Da apresentação ao uso em campo, com o planejamento ajustado ao porte da operação da construtora.',
  },
]

export default function ProjetoNero() {
  const navigate = useNavigate()

  const voltar = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      {/* Cabeçalho com a logomarca oficial NeRo */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 text-center sm:text-left">
          <div className="w-20 sm:w-24 h-20 sm:h-24 p-1.5 rounded-2xl bg-slate-50 border border-slate-200/90 shadow-sm flex items-center justify-center shrink-0">
            <img
              src={logoNeRo}
              alt="NeRo — Núcleo Estratégico de Risco Operacional"
              className="w-full h-full object-contain rounded-xl drop-shadow-sm select-none"
              loading="eager"
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <span className="p-1 rounded-md bg-[#FF8C42]/10 text-[#FF8C42]">
                <Sparkles className="w-4 h-4" />
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-[#0F4C5C] tracking-tight">
                NeRo — Núcleo Estratégico de Risco Operacional
              </h1>
              <Badge
                variant="secondary"
                className="text-[11px] font-semibold bg-amber-100 text-amber-800"
              >
                Produto separado
              </Badge>
            </div>
            <p className="text-xs text-[#0F4C5C] font-semibold mt-1 tracking-wider uppercase">
              Prevenção &bull; Organização Operacional
            </p>
            <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
              O NeRo é a base de Procedimentos Operacionais Padrão de segurança para equipamentos de
              guindar. Ele parte da matriz de risco da operação — o diagnóstico de cada situação que
              pode causar acidente — e entrega o procedimento documentado para controlá-la.
            </p>
          </div>
        </div>
      </div>

      {/* O que é, em uma frase de negócio */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {PILARES.map((p) => {
          const Icone = p.icone
          return (
            <Card key={p.titulo} className="border border-slate-200/90 rounded-2xl bg-white">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-8 h-8 rounded-lg bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center shrink-0">
                    <Icone className="w-4 h-4" />
                  </span>
                  <h2 className="text-sm font-bold text-slate-900">{p.titulo}</h2>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{p.descricao}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Por que é um produto separado */}
      <div className="bg-gradient-to-r from-[#0F4C5C]/5 via-amber-500/5 to-white border border-[#0F4C5C]/20 rounded-2xl p-4 shadow-sm">
        <h2 className="text-sm font-bold text-[#0F4C5C] mb-2">
          Por que o NeRo é uma ferramenta à parte
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          O AltGruas Control cuida da frota: equipamento, prontuário, atendimento e conformidade do
          que está locado. O NeRo cuida do método: o procedimento que a construtora adota para
          controlar risco antes que ele vire acidente. São produtos diferentes, com públicos e
          ciclos diferentes — o NeRo exige apresentação, planejamento de implantação e implantação
          acompanhada, e é isso que justifica uma ferramenta própria.
        </p>
      </div>

      {/* O que a construtora recebe */}
      <div>
        <h2 className="text-base font-black text-[#0F4C5C] mb-3">O que a construtora recebe</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ENTREGAS.map((e) => {
            const Icone = e.icone
            return (
              <Card key={e.titulo} className="border border-slate-200/90 rounded-2xl bg-white">
                <CardContent className="p-4 flex items-start gap-3">
                  <span className="w-9 h-9 rounded-xl bg-[#FF8C42]/10 text-[#FF8C42] flex items-center justify-center shrink-0">
                    <Icone className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{e.titulo}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">{e.descricao}</p>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Como acontece a implantação */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4 text-[#0F4C5C]" />
          <h2 className="text-sm font-bold text-[#0F4C5C]">Como a implantação acontece</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {ETAPAS_IMPLANTACAO.map((etapa) => (
            <div
              key={etapa.numero}
              className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 flex items-start gap-2.5"
            >
              <span className="w-7 h-7 rounded-lg bg-[#0F4C5C] text-white flex items-center justify-center shrink-0 font-bold text-xs">
                {etapa.numero}
              </span>
              <div>
                <span className="font-bold text-slate-900 block text-xs">{etapa.titulo}</span>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{etapa.descricao}</p>
                <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-semibold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2 py-0.5 rounded-full">
                  <Clock className="w-2.5 h-2.5" />
                  {etapa.prazo}
                </span>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
          <strong className="text-slate-700">Observação:</strong> o tempo total de implantação
          depende do porte da construtora e da quantidade de equipamentos e obras envolvidos. O
          prazo é definido no planejamento, etapa 2, junto com a equipe da empresa.
        </p>
      </div>

      {/* Situação atual do acervo — transparência */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-bold text-amber-900">Situação do acervo</h2>
            <p className="text-xs text-amber-900/80 leading-relaxed mt-1">
              A matriz de risco do NeRo está estruturada e é o que origina cada POP. O acervo de
              procedimentos está em produção e é entregue conforme o escopo definido na implantação,
              por tipo de equipamento.{' '}
              {/* [CONFERIR] confirmar com o Samps o texto e o número de POPs divulgados */}
            </p>
          </div>
        </div>
      </div>

      {/* Chamada para o contato + aviso regulatório */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Quer conhecer o NeRo para a sua operação?
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              A apresentação é feita com a equipe da construtora — sem contratação automática pelo
              app.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="h-9 text-xs gap-1.5"
              onClick={() => navigate('/suporte')}
            >
              <Users className="w-3.5 h-3.5" />
              Falar com a equipe
            </Button>
          </div>
        </div>
      </div>

      {/* Aviso regulatório */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-[#002B49] shrink-0 mt-0.5" />
        <p className="text-[11px] leading-relaxed text-slate-600">
          <strong className="text-slate-800">Aviso Regulatório: </strong>
          Os registros do NeRo são apoio à rastreabilidade e à organização de controles conforme
          NR-18 e NR-35. A liberação do equipamento para operação depende de avaliação e
          responsabilidade de profissional legalmente habilitado e de entrega técnica formal.
        </p>
      </div>

      {/* Referência discreta às telas antigas, para quem já usava */}
      <div className="flex items-start gap-2 text-[11px] text-slate-500">
        <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          A consulta aos POPs e a Matriz POP × Registro agora ficam na ferramenta NeRo, produto
          separado do AltGruas Control. Esta aba apresenta o projeto a todos os perfis.{' '}
          {/* [CONFERIR] confirmar com o Samps se a aba cita o canal de contato certo (Suporte) */}
        </p>
      </div>

      <div className="pt-1">
        <Button variant="ghost" size="sm" className="h-8 text-xs gap-1.5" onClick={voltar}>
          <ArrowLeft className="w-3.5 h-3.5" />
          Voltar
        </Button>
      </div>
    </div>
  )
}
