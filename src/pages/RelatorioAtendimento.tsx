import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import {
  atualizarObservacoesRelatorio,
  carregarAgendamento,
  carregarRelatorio,
} from '@/services/atendimentoService'
import { imprimirRelatorioAtendimento } from '@/services/relatorioAtendimentoPdfService'
import type { Agendamento, RelatorioAtendimento } from '@/types/atendimento'
import { formatarData, calcularDuracao } from '@/types/atendimento'
import { useAuth } from '@/hooks/use-auth'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Pencil,
  Printer,
  Save,
  User,
  Wrench,
  XCircle,
} from 'lucide-react'

export default function RelatorioAtendimentoPage() {
  const { id } = useParams<{ id: string }>()
  const [ag, setAg] = useState<Agendamento | null>(null)
  const [rel, setRel] = useState<RelatorioAtendimento | null>(null)
  const [carregando, setCarregando] = useState(true)
  const { isAdmin } = useAuth()

  // EDITAR OBSERVAÇÕES APÓS A EMISSÃO — exclusivo do admin (regra pós-conclusão).
  // Gestor e técnico veem o campo somente como leitura.
  const [editandoObservacoes, setEditandoObservacoes] = useState(false)
  const [textoObservacoes, setTextoObservacoes] = useState('')
  const [salvandoObservacoes, setSalvandoObservacoes] = useState(false)
  const podeEditarObservacoes = !!isAdmin && !!rel

  useEffect(() => {
    const carregar = async () => {
      if (!id) return
      setCarregando(true)
      const a = await carregarAgendamento(id)
      setAg(a)
      if (a?.relatorioId) {
        const r = await carregarRelatorio(a.relatorioId)
        setRel(r)
      }
      setCarregando(false)
    }
    carregar()
  }, [id])

  if (carregando) {
    return (
      <div className="container mx-auto px-4 py-10 text-center text-slate-500">
        Carregando relatório...
      </div>
    )
  }

  if (!ag) {
    return (
      <div className="container mx-auto px-4 py-10 text-center space-y-3">
        <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
        <p className="font-medium text-slate-700">Atendimento não encontrado.</p>
        <Button asChild variant="outline">
          <Link to="/atendimentos">Voltar para a agenda</Link>
        </Button>
      </div>
    )
  }

  if (!rel) {
    return (
      <div className="container mx-auto px-4 py-10 text-center space-y-3">
        <FileText className="h-10 w-10 text-slate-300 mx-auto" />
        <p className="font-medium text-slate-700">Este atendimento ainda não foi finalizado.</p>
        <p className="text-sm text-slate-500">
          O relatório é gerado ao clicar em "Finalizar atendimento".
        </p>
        <Button asChild variant="outline">
          <Link to={`/atendimentos/${ag.id}`}>Abrir atendimento</Link>
        </Button>
      </div>
    )
  }

  const conformes =
    rel.resumoChecklist?.conformes ?? rel.checklist.filter((i) => i.status === 'conforme').length
  const naoConformes =
    rel.resumoChecklist?.naoConformes ??
    rel.checklist.filter((i) => i.status === 'nao_conforme').length
  const naoSeAplica =
    rel.resumoChecklist?.naoSeAplica ??
    rel.checklist.filter((i) => i.status === 'nao_se_aplica').length
  const total = rel.resumoChecklist?.total ?? rel.checklist.length

  const porCategoria = new Map<string, typeof rel.checklist>()
  rel.checklist.forEach((item) => {
    const lista = porCategoria.get(item.categoria) || []
    lista.push(item)
    porCategoria.set(item.categoria, lista)
  })

  return (
    <div className="container mx-auto px-4 py-6 space-y-5 max-w-4xl">
      {/* Cabeçalho */}
      <div className="flex items-start gap-3 print:hidden">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link to="/atendimentos">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-900">Relatório de atendimento</h1>
          <p className="text-sm text-slate-600">
            {rel.tipoServico} · {formatarData(rel.data)}
          </p>
        </div>
        <Button
          onClick={() => rel && imprimirRelatorioAtendimento(rel, ag)}
          variant="outline"
          className="gap-2 shrink-0"
        >
          <Printer className="h-4 w-4" /> PDF
        </Button>
      </div>

      {/* Cabeçalho do documento */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-lg">{rel.tipoServico}</CardTitle>
              <p className="text-sm text-slate-500 mt-0.5 font-mono">{rel.id}</p>
            </div>
            <Badge
              className={
                rel.houveNaoConformidade
                  ? 'bg-amber-100 text-amber-800 border-amber-200'
                  : 'bg-green-100 text-green-800 border-green-200'
              }
            >
              {rel.houveNaoConformidade ? 'Com não conformidade' : 'Concluído'}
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
                {ag.obraEndereco && <p className="text-slate-600">{ag.obraEndereco}</p>}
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

          {/* Horas — o dado que o Samps quer */}
          <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-lg p-4 mt-2">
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
              <p className="text-2xl font-bold text-blue-700">
                {rel.duracao || calcularDuracao(rel.checkinHora, rel.checkoutHora)}
              </p>
            </div>
          </div>
          {rel.localizacao && (
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              Check-in registrado em {rel.localizacao}
              {rel.latitudeCheckin && rel.longitudeCheckin
                ? ` (${rel.latitudeCheckin.toFixed(5)}, ${rel.longitudeCheckin.toFixed(5)})`
                : ''}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Resumo do checklist */}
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

      {/* Detalhe do checklist */}
      {rel.checklist.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Itens verificados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Array.from(porCategoria.entries()).map(([categoria, itens]) => (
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

      {/* Fotos e Vídeos */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Camera className="h-4 w-4 text-blue-600" />
            Evidências registradas ({rel.qtdFotos || rel.fotos.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {rel.fotos.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-3">
              Nenhuma evidência (foto/vídeo) registrada neste atendimento.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {rel.fotos.map((f, i) => {
                const ehVideo =
                  f.tipoMidia === 'video' || /\.(mp4|mov|webm|3gp|3gpp)(\?.*)?$/i.test(f.url || '')
                return (
                  <div
                    key={f.id || i}
                    className="border rounded-lg overflow-hidden bg-slate-50 flex flex-col"
                  >
                    {ehVideo ? (
                      <div className="relative w-full aspect-video bg-slate-900 flex flex-col items-center justify-center text-white">
                        <video
                          src={f.url}
                          controls
                          className="w-full h-full object-cover"
                          preload="metadata"
                        />
                      </div>
                    ) : (
                      <a href={f.url} target="_blank" rel="noopener noreferrer" className="block">
                        <img
                          src={f.url}
                          alt={f.legenda || 'Foto do atendimento'}
                          className="w-full aspect-video object-cover bg-slate-100 hover:opacity-90 transition-opacity"
                          loading="lazy"
                        />
                      </a>
                    )}
                    {f.legenda && (
                      <p className="text-xs text-slate-600 p-1.5 bg-white">{f.legenda}</p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Observações */}
      {(() => {
        const temTexto = !!rel.observacoes?.trim()
        // Admin vê o cartão mesmo sem texto, para poder preencher após a emissão.
        if (!temTexto && !podeEditarObservacoes) return null
        return (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between gap-2 flex-wrap">
                <span>Observações</span>
                {podeEditarObservacoes && !editandoObservacoes && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => {
                      setTextoObservacoes(rel.observacoes || '')
                      setEditandoObservacoes(true)
                    }}
                  >
                    <Pencil className="h-4 w-4" /> Editar observações
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {editandoObservacoes ? (
                <form
                  className="space-y-3"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (!rel) return
                    setSalvandoObservacoes(true)
                    try {
                      const atualizado = await atualizarObservacoesRelatorio(
                        rel.id,
                        textoObservacoes,
                      )
                      setRel(atualizado)
                      setEditandoObservacoes(false)
                      toast.success('Observações atualizadas no relatório.')
                    } catch (err: any) {
                      toast.error(err?.message || 'Não foi possível salvar as observações.')
                    } finally {
                      setSalvandoObservacoes(false)
                    }
                  }}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="observacoes-relatorio">
                      Observações do relatório (edição do administrador)
                    </Label>
                    <Textarea
                      id="observacoes-relatorio"
                      value={textoObservacoes}
                      onChange={(e) => setTextoObservacoes(e.target.value)}
                      rows={5}
                      disabled={salvandoObservacoes}
                      placeholder="Corrija ou complete as observações do atendimento..."
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={salvandoObservacoes}
                      onClick={() => {
                        setEditandoObservacoes(false)
                        setTextoObservacoes(rel.observacoes || '')
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={salvandoObservacoes} className="gap-2">
                      <Save className="h-4 w-4" />
                      {salvandoObservacoes ? 'Salvando...' : 'Salvar'}
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="text-sm text-slate-700 whitespace-pre-wrap">
                  {rel.observacoes?.trim() || '—'}
                </p>
              )}
              {podeEditarObservacoes && !editandoObservacoes && (
                <p className="text-xs text-slate-400">
                  Edição após a emissão é exclusiva do administrador AltGruas.
                </p>
              )}
            </CardContent>
          </Card>
        )
      })()}

      {/* Assinaturas */}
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

      <div className="print:hidden flex justify-center pt-2">
        <Button asChild variant="outline">
          <Link to="/atendimentos">Voltar para a agenda</Link>
        </Button>
      </div>
    </div>
  )
}
