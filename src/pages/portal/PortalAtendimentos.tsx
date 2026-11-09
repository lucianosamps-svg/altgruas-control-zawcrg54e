import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronLeft,
  FileText,
  MapPin,
  Printer,
  Search,
  User,
  Wrench,
  XCircle,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { carregarAgendamento, carregarRelatoriosVisiveis } from '@/services/atendimentoService'
import { imprimirRelatorioAtendimento } from '@/services/relatorioAtendimentoPdfService'
import type { Agendamento, RelatorioAtendimento } from '@/types/atendimento'
import { calcularDuracao, formatarData } from '@/types/atendimento'

/**
 * Portal da Construtora — Relatórios de Atendimento.
 *
 * Corrige a falha de entrega apontada em 09/11/2026: o cliente assinava o
 * recebimento do serviço na obra e não ficava com a via. A RLS já permitia
 * (relatorios_select_escopo_v2); faltava a porta.
 *
 * O recorte por empresa NÃO é feito aqui — é feito pela RLS. Filtrar em
 * memória seria segurança de fachada: bastaria trocar um parâmetro para ver
 * o relatório de outra construtora.
 */
export function PortalAtendimentos() {
  const [relatorios, setRelatorios] = useState<RelatorioAtendimento[]>([])
  const [carregando, setCarregando] = useState(true)
  const [busca, setBusca] = useState('')
  const [obraFiltro, setObraFiltro] = useState('todas')
  const [selecionado, setSelecionado] = useState<RelatorioAtendimento | null>(null)
  const [agendamento, setAgendamento] = useState<Agendamento | null>(null)

  useEffect(() => {
    let ativo = true
    async function carregar() {
      setCarregando(true)
      const lista = await carregarRelatoriosVisiveis()
      if (!ativo) return
      setRelatorios(lista)
      setCarregando(false)
    }
    carregar()
    return () => {
      ativo = false
    }
  }, [])

  // Abre o atendimento de origem para recuperar endereço e responsável
  useEffect(() => {
    let ativo = true
    async function carregarAg() {
      if (!selecionado?.agendamentoId) {
        setAgendamento(null)
        return
      }
      const ag = await carregarAgendamento(selecionado.agendamentoId)
      if (ativo) setAgendamento(ag)
    }
    carregarAg()
    return () => {
      ativo = false
    }
  }, [selecionado])

  const obras = useMemo(() => {
    const mapa = new Map<string, string>()
    relatorios.forEach((r) => {
      if (r.obraId && r.obraNome) mapa.set(r.obraId, r.obraNome)
    })
    return Array.from(mapa.entries()).sort((a, b) => a[1].localeCompare(b[1]))
  }, [relatorios])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return relatorios.filter((r) => {
      if (obraFiltro !== 'todas' && r.obraId !== obraFiltro) return false
      if (!termo) return true
      const alvo = [r.tipoServico, r.equipamentoCodigo, r.obraNome, r.tecnico, r.id]
        .join(' ')
        .toLowerCase()
      return alvo.includes(termo)
    })
  }, [relatorios, busca, obraFiltro])

  const totalNaoConformes = relatorios.filter((r) => r.houveNaoConformidade).length
  const totalInterrompidos = relatorios.filter((r) => r.operacaoInterrompida).length

  if (selecionado) {
    return (
      <DetalheRelatorio rel={selecionado} ag={agendamento} onVoltar={() => setSelecionado(null)} />
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#002B49]">Relatórios de atendimento</h1>
        <p className="text-sm text-slate-600 mt-1">
          O comprovante de cada manutenção realizada nos seus equipamentos, com checklist, fotos e
          assinatura de quem recebeu na obra.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500 uppercase font-medium">Atendimentos</p>
            <p className="text-2xl font-bold text-[#002B49] mt-1">{relatorios.length}</p>
          </CardContent>
        </Card>
        <Card className={totalNaoConformes > 0 ? 'border-amber-300' : undefined}>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500 uppercase font-medium">Com não conformidade</p>
            <p
              className={`text-2xl font-bold mt-1 ${
                totalNaoConformes > 0 ? 'text-amber-600' : 'text-slate-400'
              }`}
            >
              {totalNaoConformes}
            </p>
          </CardContent>
        </Card>
        <Card className={totalInterrompidos > 0 ? 'border-red-300' : undefined}>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500 uppercase font-medium">Operação interrompida</p>
            <p
              className={`text-2xl font-bold mt-1 ${
                totalInterrompidos > 0 ? 'text-red-600' : 'text-slate-400'
              }`}
            >
              {totalInterrompidos}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por equipamento, obra, técnico ou serviço"
              className="pl-9"
            />
          </div>
          <Select value={obraFiltro} onValueChange={setObraFiltro}>
            <SelectTrigger className="sm:w-64">
              <SelectValue placeholder="Todas as obras" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as obras</SelectItem>
              {obras.map(([id, nome]) => (
                <SelectItem key={id} value={id}>
                  {nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {carregando ? (
        <Card>
          <CardContent className="p-10 text-center text-slate-500 text-sm">
            Carregando relatórios...
          </CardContent>
        </Card>
      ) : filtrados.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <FileText className="h-10 w-10 text-slate-300 mx-auto mb-3" />
            <p className="font-medium text-slate-700">Nenhum relatório encontrado.</p>
            <p className="text-sm text-slate-500 mt-1">
              {relatorios.length === 0
                ? 'Assim que a equipe finalizar o primeiro atendimento, o relatório aparece aqui.'
                : 'Ajuste a busca ou o filtro de obra.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtrados.map((rel) => (
            <button
              key={rel.id}
              type="button"
              onClick={() => setSelecionado(rel)}
              className="w-full text-left"
            >
              <Card className="hover:border-[#F48024] hover:shadow-sm transition-all">
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5 text-[#002B49]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <p className="font-semibold text-slate-900 text-sm">{rel.tipoServico}</p>
                      <Badge
                        className={
                          rel.operacaoInterrompida
                            ? 'bg-red-100 text-red-800 border-red-200'
                            : rel.houveNaoConformidade
                              ? 'bg-amber-100 text-amber-800 border-amber-200'
                              : 'bg-green-100 text-green-800 border-green-200'
                        }
                      >
                        {rel.operacaoInterrompida
                          ? 'Operação interrompida'
                          : rel.houveNaoConformidade
                            ? 'Com não conformidade'
                            : 'Concluído'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 truncate">
                      {rel.obraNome || '—'} · {rel.equipamentoCodigo || '—'}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-slate-500 mt-2 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        {formatarData(rel.data)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {rel.tecnico || '—'}
                      </span>
                      {rel.duracao && (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {rel.duracao}
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      )}

      <DisclaimerConformidade />
    </div>
  )
}

interface DetalheProps {
  rel: RelatorioAtendimento
  ag: Agendamento | null
  onVoltar: () => void
}

function DetalheRelatorio({ rel, ag, onVoltar }: DetalheProps) {
  const conformes =
    rel.resumoChecklist?.conformes ?? rel.checklist.filter((i) => i.status === 'conforme').length
  const naoConformes =
    rel.resumoChecklist?.naoConformes ??
    rel.checklist.filter((i) => i.status === 'nao_conforme').length
  const naoSeAplica =
    rel.resumoChecklist?.naoSeAplica ??
    rel.checklist.filter((i) => i.status === 'nao_se_aplica').length
  const total = rel.resumoChecklist?.total ?? rel.checklist.length

  const porCategoria = useMemo(() => {
    const mapa = new Map<string, typeof rel.checklist>()
    rel.checklist.forEach((item) => {
      const lista = mapa.get(item.categoria) || []
      lista.push(item)
      mapa.set(item.categoria, lista)
    })
    return Array.from(mapa.entries())
  }, [rel.checklist])

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={onVoltar} className="shrink-0">
          <ChevronLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-[#002B49]">{rel.tipoServico}</h1>
          <p className="text-sm text-slate-600">
            {formatarData(rel.data)} · {rel.obraNome || '—'}
          </p>
        </div>
        <Button
          onClick={() => imprimirRelatorioAtendimento(rel, ag)}
          variant="outline"
          className="gap-2 shrink-0"
        >
          <Printer className="h-4 w-4" />
          PDF
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-base">Dados do atendimento</CardTitle>
              <p className="text-xs text-slate-400 font-mono mt-0.5">{rel.id}</p>
            </div>
            <Badge
              className={
                rel.operacaoInterrompida
                  ? 'bg-red-100 text-red-800 border-red-200'
                  : rel.houveNaoConformidade
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-green-100 text-green-800 border-green-200'
              }
            >
              {rel.operacaoInterrompida
                ? 'Operação interrompida'
                : rel.houveNaoConformidade
                  ? 'Com não conformidade'
                  : 'Concluído'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Obra</p>
                <p className="font-medium text-slate-900">{rel.obraNome || '—'}</p>
                {ag?.obraEndereco && <p className="text-slate-600 text-xs">{ag.obraEndereco}</p>}
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Wrench className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Equipamento</p>
                <p className="font-medium text-slate-900">{rel.equipamentoCodigo || '—'}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <User className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Técnico</p>
                <p className="font-medium text-slate-900">{rel.tecnico || '—'}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CalendarDays className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-slate-500">Data</p>
                <p className="font-medium text-slate-900">{formatarData(rel.data)}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-lg p-4">
            <div className="text-center">
              <p className="text-xs text-slate-500 uppercase font-medium">Chegada</p>
              <p className="text-2xl font-bold text-slate-900">{rel.checkinHora || '—'}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-500 uppercase font-medium">Saída</p>
              <p className="text-2xl font-bold text-slate-900">{rel.checkoutHora || '—'}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-slate-500 uppercase font-medium">Tempo no local</p>
              <p className="text-2xl font-bold text-[#004A99]">
                {rel.duracao || calcularDuracao(rel.checkinHora, rel.checkoutHora)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Checklist — resumo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="border rounded-lg p-3">
              <p className="text-xs text-slate-500">Itens</p>
              <p className="text-xl font-bold text-slate-900">{total}</p>
            </div>
            <div className="border rounded-lg p-3 bg-green-50">
              <p className="text-xs text-green-700 flex items-center justify-center gap-1">
                <CheckCircle2 className="h-3 w-3" /> Conformes
              </p>
              <p className="text-xl font-bold text-green-700">{conformes}</p>
            </div>
            <div className="border rounded-lg p-3 bg-red-50">
              <p className="text-xs text-red-700 flex items-center justify-center gap-1">
                <XCircle className="h-3 w-3" /> Não conformes
              </p>
              <p className="text-xl font-bold text-red-700">{naoConformes}</p>
            </div>
            <div className="border rounded-lg p-3">
              <p className="text-xs text-slate-500">Não se aplica</p>
              <p className="text-xl font-bold text-slate-600">{naoSeAplica}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {porCategoria.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Itens verificados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {porCategoria.map(([categoria, itens]) => (
              <div key={categoria} className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  {categoria}
                </p>
                <div className="divide-y divide-slate-100">
                  {itens.map((item) => (
                    <div key={item.id} className="py-2 flex items-start gap-2">
                      <span className="shrink-0 mt-0.5">
                        {item.status === 'conforme' ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : item.status === 'nao_conforme' ? (
                          <XCircle className="h-4 w-4 text-red-600" />
                        ) : (
                          <span className="block h-4 w-4 rounded-full border-2 border-slate-300" />
                        )}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-800 leading-snug">{item.item}</p>
                        <p className="text-xs text-slate-400">{item.norma}</p>
                        {item.observacao && (
                          <p className="text-xs text-red-700 bg-red-50 rounded px-2 py-1 mt-1">
                            {item.observacao}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {rel.fotos.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Camera className="h-4 w-4 text-[#004A99]" />
              Fotos ({rel.qtdFotos || rel.fotos.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {rel.fotos.map((f) => (
                <div key={f.id} className="border rounded-lg overflow-hidden">
                  <img
                    src={f.url}
                    alt={f.legenda || 'Foto do atendimento'}
                    className="w-full aspect-video object-cover bg-slate-100"
                  />
                  {f.legenda && <p className="text-xs text-slate-600 p-1.5">{f.legenda}</p>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {rel.observacoes && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Observações</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{rel.observacoes}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recebimento</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border-t-2 border-slate-300 pt-2">
            <p className="text-sm font-medium text-slate-900">{rel.tecnico || '—'}</p>
            <p className="text-xs text-slate-500">Técnico responsável pelo atendimento</p>
          </div>
          <div className="border-t-2 border-slate-300 pt-2">
            <p className="text-sm font-medium text-slate-900">
              {rel.assinaturaResponsavelObra || rel.responsavelObra || '—'}
            </p>
            <p className="text-xs text-slate-500">
              Responsável na obra
              {rel.assinaturaResponsavelObraEm
                ? ` · assinado em ${new Date(rel.assinaturaResponsavelObraEm).toLocaleString('pt-BR')}`
                : ''}
            </p>
          </div>
        </CardContent>
      </Card>

      {rel.operacaoInterrompida && (
        <Card className="border-red-300 bg-red-50">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium text-red-800">Operação interrompida</p>
              <p className="text-sm text-red-700">
                O equipamento teve a operação interrompida durante este atendimento. A liberação
                depende de avaliação de profissional legalmente habilitado.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <DisclaimerConformidade />

      <div className="flex justify-center pt-2">
        <Button variant="outline" onClick={onVoltar}>
          Voltar para a lista
        </Button>
      </div>
    </div>
  )
}

export default PortalAtendimentos
