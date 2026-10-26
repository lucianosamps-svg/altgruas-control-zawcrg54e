import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { QRCodeSVG } from '@/components/QRCodeSVG'
import {
  Wrench,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Layers,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  carregarEquipamentoPublico,
  EquipamentoPublicoInfo,
  StatusManutencaoPublico,
} from '@/services/equipamentoPublicoService'

const FORMATO_TIPO: Record<string, string> = {
  grua_torre_fixa: 'Grua Torre Fixa',
  grua_ascensional: 'Grua Ascensional',
  elevador_cremalheira: 'Elevador de Cremalheira',
  grua: 'Grua',
}

function formatarTipoEquipamento(tipo: string): string {
  if (!tipo) return 'Equipamento de Carga'
  return FORMATO_TIPO[tipo] || tipo.replace(/_/g, ' ')
}

function renderBadgeManutencao(status: StatusManutencaoPublico) {
  switch (status) {
    case 'em_dia':
      return (
        <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs gap-1.5 px-3 py-1">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          Manutenção em Dia
        </Badge>
      )
    case 'atencao':
      return (
        <Badge className="bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs gap-1.5 px-3 py-1">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          Revisão Próxima
        </Badge>
      )
    case 'pendente':
    case 'em_manutencao':
      return (
        <Badge className="bg-rose-100 text-rose-900 border border-rose-300 font-bold text-xs gap-1.5 px-3 py-1">
          <AlertTriangle className="w-4 h-4 text-rose-600" />
          Manutenção Pendente
        </Badge>
      )
    case 'sem_informacao':
    default:
      return (
        <Badge className="bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs gap-1.5 px-3 py-1">
          <HelpCircle className="w-4 h-4 text-slate-500" />
          Sem Informação
        </Badge>
      )
  }
}

export function EquipamentoTagPublica() {
  const { codigo } = useParams<{ codigo: string }>()
  const [equipamento, setEquipamento] = useState<EquipamentoPublicoInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [naoEncontrado, setNaoEncontrado] = useState(false)

  useEffect(() => {
    let ativo = true
    async function carregar() {
      if (!codigo) {
        setNaoEncontrado(true)
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const data = await carregarEquipamentoPublico(codigo)
        if (!ativo) return
        if (!data) {
          setNaoEncontrado(true)
          setEquipamento(null)
        } else {
          setEquipamento(data)
          setNaoEncontrado(false)
        }
      } catch {
        if (!ativo) return
        setNaoEncontrado(true)
        setEquipamento(null)
      } finally {
        if (ativo) setLoading(false)
      }
    }

    carregar()
    return () => {
      ativo = false
    }
  }, [codigo])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl bg-[#002B49] text-white flex items-center justify-center font-black text-xl animate-pulse shadow-lg">
          ▲
        </div>
        <p className="mt-3 text-xs font-bold text-slate-700">Carregando Ficha Técnica...</p>
      </div>
    )
  }

  if (naoEncontrado || !equipamento) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mb-4 shadow">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Equipamento Não Encontrado</h2>
        <p className="text-xs text-slate-600 max-w-sm mt-1 mb-6">
          A tag QR referente ao código "<strong>{codigo}</strong>" não foi localizada na base de
          dados ou ainda não foi cadastrada.
        </p>
        <Link to="/login">
          <Button className="bg-[#002B49] hover:bg-[#001E33] text-white font-bold text-xs">
            Acessar AltGruas Control
          </Button>
        </Link>
      </div>
    )
  }

  const urlTag = `https://app.altgruas.com.br/e/${encodeURIComponent(equipamento.codigo)}`

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 font-sans pb-12">
      {/* Topo Oficial AltGruas Control */}
      <header className="bg-[#002B49] text-white py-3.5 px-4 shadow-md sticky top-0 z-30 border-b-2 border-[#EA6A1E]">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-white text-[#002B49] flex items-center justify-center font-black text-sm">
              ▲
            </span>
            <div>
              <h1 className="font-black text-sm tracking-tight leading-none uppercase">
                ALTGRUAS <span className="text-[#EA6A1E]">CONTROL</span>
              </h1>
              <span className="text-[10px] text-slate-300 font-medium">
                Ficha Técnica do Equipamento • Rastreabilidade QR
              </span>
            </div>
          </div>

          <Link to="/login">
            <Button
              variant="outline"
              size="sm"
              className="text-white border-white/30 hover:bg-white/10 text-xs h-8"
            >
              Entrar no Sistema
            </Button>
          </Link>
        </div>
      </header>

      {/* Conteúdo Público Estrito da Ficha Técnica */}
      <main className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
        {/* Banner de Identificação do Equipamento */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-3 flex-1 min-w-0">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Identificação do Equipamento
              </div>
              <div className="font-mono text-2xl md:text-3xl font-black text-[#002B49] tracking-tight truncate">
                {equipamento.codigo}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 block">
                  Marca / Fabricante
                </span>
                <span className="text-sm font-black text-slate-800 uppercase mt-0.5 block truncate">
                  {equipamento.fabricante}
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 block">
                  Modelo
                </span>
                <span className="text-sm font-black text-slate-800 uppercase mt-0.5 block truncate">
                  {equipamento.modelo}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge
                variant="outline"
                className="bg-slate-50 border-slate-300 text-slate-700 text-xs font-semibold gap-1 py-1"
              >
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                {formatarTipoEquipamento(equipamento.tipo)}
              </Badge>
            </div>
          </div>

          <div className="bg-white p-3 rounded-2xl border border-slate-200 shrink-0 shadow-sm self-center sm:self-auto flex flex-col items-center">
            <QRCodeSVG value={urlTag} size={110} fgColor="#002B49" bgColor="#FFFFFF" />
            <span className="text-[10px] font-mono text-slate-400 mt-1 font-semibold">
              app.altgruas.com.br
            </span>
          </div>
        </div>

        {/* Cartão de Conformidade de Manutenção */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#EA6A1E]" />
              <h3 className="text-sm font-black uppercase text-[#002B49] tracking-wider">
                Status de Manutenção
              </h3>
            </div>
            {renderBadgeManutencao(equipamento.manutencaoStatus)}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {equipamento.manutencaoStatus === 'em_dia' && (
              <>
                As revisões periódicas e documentos de inspeção aplicáveis encontram-se
                regularizados no cronograma preventivo do equipamento.
              </>
            )}
            {equipamento.manutencaoStatus === 'atencao' && (
              <>
                Equipamento próximo do intervalo programado para revisão preventiva. Cronograma em
                acompanhamento técnico.
              </>
            )}
            {(equipamento.manutencaoStatus === 'pendente' ||
              equipamento.manutencaoStatus === 'em_manutencao') && (
              <>
                Existem itens ou revisões no cronograma técnico com pendência de validação
                operacional ou atualização de laudo.
              </>
            )}
            {equipamento.manutencaoStatus === 'sem_informacao' && (
              <>
                Sem histórico registrado para cálculo automatizado de periodicidade. Dados em
                processamento técnico.
              </>
            )}
          </p>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-[11px] text-slate-500 flex items-center justify-between gap-3">
            <span>
              Para acessar o histórico técnico detalhado, laudos conclusivos e planos de carga,
              acesse o sistema.
            </span>
            <Link to="/login" className="shrink-0">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs font-bold text-[#002B49] hover:bg-slate-200/70 h-7 px-2"
              >
                Acessar <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Disclaimer consultivo NeRo / NR-18 / NR-35 */}
        <div className="rounded-xl bg-slate-100 border border-slate-200 p-4 text-[11px] text-slate-600 leading-relaxed text-center space-y-1">
          <p className="font-bold text-slate-700">Aviso Técnico NeRo • NR-18 / NR-35</p>
          <p>
            A presente ficha técnica digital apoia a rastreabilidade e organização de controles
            operacionais conforme as normas NR-18 e NR-35. O aplicativo não certifica nem substitui
            laudos conclusivos, ARTs ou inspeções obrigatórias: a liberação operacional do
            equipamento em canteiro depende exclusivamente de profissional legalmente habilitado.
          </p>
        </div>
      </main>
    </div>
  )
}

export default EquipamentoTagPublica
