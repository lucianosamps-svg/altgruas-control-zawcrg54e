import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase/client'
import { QRCodeSVG } from '@/components/QRCodeSVG'
import {
  Wrench,
  Building2,
  Calendar,
  Clock,
  Printer,
  ExternalLink,
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface PublicEquipamentoInfo {
  id: string
  numeroSerie: string
  tipo: string
  fabricante: string
  modelo: string
  status: string
  responsavelTecnico: string
  obraNome: string
  horasUso: number
  eventos: {
    id: string
    tipo: string
    titulo: string
    data: string
    descricao: string
    tecnico: string
  }[]
}

export function EquipamentoTagPublica() {
  const { codigo } = useParams<{ codigo: string }>()
  const [equipamento, setEquipamento] = useState<PublicEquipamentoInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [naoEncontrado, setNaoEncontrado] = useState(false)

  useEffect(() => {
    async function carregar() {
      if (!codigo) return
      setLoading(true)
      try {
        const codigoLimpo = codigo.trim().toUpperCase()

        const { data: eqData, error: eqError } = await supabase
          .from('equipamentos')
          .select('*, obras(nome)')
          .ilike('numero_serie', codigoLimpo)
          .maybeSingle()

        if (eqError || !eqData) {
          setNaoEncontrado(true)
          return
        }

        const { data: evtsData } = await supabase
          .from('eventos')
          .select('*')
          .eq('equipamento_id', eqData.id)
          .order('data', { ascending: false })

        setEquipamento({
          id: eqData.id,
          numeroSerie: eqData.numero_serie,
          tipo: eqData.tipo,
          fabricante: eqData.fabricante,
          modelo: eqData.modelo,
          status: eqData.status,
          responsavelTecnico: eqData.responsavel_tecnico || 'AltGruas Control',
          obraNome: eqData.obras?.nome || 'Obra em andamento',
          horasUso: eqData.horas_uso || 0,
          eventos: (evtsData || []).map((e: any) => ({
            id: e.id,
            tipo: e.tipo,
            titulo: e.titulo || e.tipo,
            data: e.data,
            descricao: e.descricao || '',
            tecnico: e.tecnico || '',
          })),
        })
      } catch (e) {
        setNaoEncontrado(true)
      } finally {
        setLoading(false)
      }
    }

    carregar()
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

  const urlTag = `https://app.altgruas.com.br/e/${encodeURIComponent(equipamento.numeroSerie)}`

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 font-sans pb-12">
      {/* Topo Oficial */}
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

      {/* Conteúdo da Ficha Técnica */}
      <main className="max-w-3xl mx-auto p-4 md:p-6 space-y-6">
        {/* Banner do Equipamento */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-2xl md:text-3xl font-black text-[#002B49]">
                {equipamento.numeroSerie}
              </span>
              <Badge className="bg-emerald-100 text-emerald-800 text-xs font-bold">
                {equipamento.status === 'em_obra'
                  ? 'Ativo em Operação'
                  : equipamento.status === 'em_manutencao'
                    ? 'Em Manutenção'
                    : 'Em Alerta'}
              </Badge>
            </div>
            <p className="text-sm font-bold text-slate-800 uppercase">
              {equipamento.fabricante} {equipamento.modelo}
            </p>
            <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-1">
              <Building2 className="w-3.5 h-3.5 text-[#002B49]" />
              <span>{equipamento.obraNome}</span>
            </p>
            <p className="text-xs text-slate-500">
              Responsável Técnico: <strong>{equipamento.responsavelTecnico}</strong>
            </p>
          </div>

          <div className="bg-white p-2 rounded-xl border border-slate-200 shrink-0 shadow-sm self-center sm:self-auto">
            <QRCodeSVG value={urlTag} size={100} fgColor="#002B49" bgColor="#FFFFFF" />
          </div>
        </div>

        {/* Linha do Tempo Técnica */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black uppercase text-[#002B49] tracking-wider">
              Histórico Técnico e Eventos
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="text-xs font-bold text-[#002B49]"
            >
              <Printer className="w-3.5 h-3.5 mr-1" /> Imprimir
            </Button>
          </div>

          {equipamento.eventos.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              Nenhum evento registrado ainda para este equipamento.
            </p>
          ) : (
            <div className="relative pl-6 space-y-4 border-l-2 border-slate-200 ml-2">
              {equipamento.eventos.map((ev) => (
                <div key={ev.id} className="relative">
                  <div className="absolute -left-[31px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white shadow bg-[#002B49] ring-2 ring-[#002B49]/30" />
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#002B49] uppercase">{ev.titulo}</span>
                      <span className="text-[11px] font-mono text-slate-500">{ev.data}</span>
                    </div>
                    {ev.tecnico && (
                      <p className="text-slate-600 text-[11px]">
                        <strong>Responsável:</strong> {ev.tecnico}
                      </p>
                    )}
                    {ev.descricao && (
                      <p className="p-2 bg-white rounded border border-slate-200 text-slate-700 mt-1">
                        {ev.descricao}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Disclaimer consultivo NeRo */}
        <div className="rounded-xl bg-slate-100 border border-slate-200 p-4 text-[11px] text-slate-600 leading-relaxed text-center">
          <strong>Aviso Técnico NR-18 / NR-35:</strong> A presente ficha técnica digital apoia a
          rastreabilidade e organização de controles operacionais. A liberação de equipamentos em
          obra depende exclusivamente da avaliação e laudo conclusivo de profissional legalmente
          habilitado.
        </div>
      </main>
    </div>
  )
}
export default EquipamentoTagPublica
