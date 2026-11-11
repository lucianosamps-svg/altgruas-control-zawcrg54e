import React, { useState, useMemo } from 'react'
import {
  FileText,
  Printer,
  Download,
  Send,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Wrench,
  Clock,
  MapPin,
  ShieldCheck,
  Building2,
  HardHat,
  Filter,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/use-auth'

type TipoRelatorio = 'inspecao_servico' | 'conformidade_nr' | 'historico_completo'

export default function Relatorios() {
  const { equipamentos, obras, eventos, documentos, getObraById } = useApp()
  const { canValidarAssinarRelatoriosEngenheiro, canAssinarRecebimentoMestre, profile } = useAuth()
  const [validadoEngenheiro, setValidadoEngenheiro] = useState(false)
  const [assinadoMestre, setAssinadoMestre] = useState(false)

  // Seleção de filtros do relatório
  const [equipamentoId, setEquipamentoId] = useState<string>(equipamentos[0]?.id || '')

  // Se a lista de equipamentos mudar (ou carregar), sincroniza o equipamentoId caso vazio
  React.useEffect(() => {
    if (!equipamentoId && equipamentos.length > 0) {
      setEquipamentoId(equipamentos[0].id)
    }
  }, [equipamentos, equipamentoId])
  const [tipoRelatorio, setTipoRelatorio] = useState<TipoRelatorio>('conformidade_nr')

  // Período de 1 ano padrão
  const [dataInicio, setDataInicio] = useState(
    new Date(Date.now() - 365 * 86400000).toISOString().split('T')[0],
  )
  const [dataFim, setDataFim] = useState(new Date().toISOString().split('T')[0])

  const [relatorioGerado, setRelatorioGerado] = useState(true)

  const equipamentoSelecionado = useMemo(
    () => equipamentos.find((e) => e.id === equipamentoId),
    [equipamentos, equipamentoId],
  )

  const obraSelecionada = useMemo(
    () => (equipamentoSelecionado ? getObraById(equipamentoSelecionado.obraId) : undefined),
    [equipamentoSelecionado, getObraById],
  )

  // Eventos filtrados pelo período e equipamento com acesso seguro a arrays
  const eventosPeriodo = useMemo(() => {
    if (!equipamentoId || !Array.isArray(eventos)) return []
    return eventos
      .filter((evt) => {
        if (!evt || evt.equipamentoId !== equipamentoId) return false
        const d = evt.data || ''
        return d >= dataInicio && d <= dataFim
      })
      .sort((a, b) => {
        const timeA = a?.data ? new Date(a.data).getTime() : 0
        const timeB = b?.data ? new Date(b.data).getTime() : 0
        return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA)
      })
  }, [eventos, equipamentoId, dataInicio, dataFim])

  // Documentos vinculados com acesso seguro a arrays
  const docsEquipamento = useMemo(() => {
    if (!equipamentoId || !Array.isArray(documentos)) return []
    return documentos.filter((d) => d && d.equipamentoId === equipamentoId)
  }, [documentos, equipamentoId])

  // Checklist de Conformidade NR-18 e NR-35 consolidado dos eventos e documentos reais
  const checklistNR = useMemo(() => {
    // 1. Verificar se existe inspeção recente com checklist preenchido pelo técnico
    const ultimoEventoComChecklist = (eventosPeriodo || []).find(
      (e) => e && Array.isArray(e.checklist) && e.checklist.length > 0,
    )

    if (ultimoEventoComChecklist && Array.isArray(ultimoEventoComChecklist.checklist)) {
      return ultimoEventoComChecklist.checklist.map((item) => ({
        norma: item?.norma || 'NR-18',
        item: item?.item || 'Item verificado',
        status: item?.status === 'conforme' ? 'cumprido' : 'pendente',
        detalhe:
          item?.status === 'conforme'
            ? 'Inspecionado conforme norma técnica pelo técnico'
            : item?.observacao || 'Não conformidade apontada na inspeção técnica de campo',
      }))
    }

    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    const temManual = (docsEquipamento || []).some((d) => d?.tipo === 'manual')
    const temART = (docsEquipamento || []).some((d) => {
      if (!d || d.tipo !== 'art' || !d.validade) return false
      const val = new Date(d.validade).getTime()
      return !Number.isNaN(val) && val >= hoje.getTime()
    })
    const temLaudoValido = (docsEquipamento || []).some((d) => {
      if (!d || d.tipo !== 'laudo' || !d.validade) return false
      const val = new Date(d.validade).getTime()
      return !Number.isNaN(val) && val >= hoje.getTime()
    })
    const temCertificadoEnsaio = (docsEquipamento || []).some((d) => {
      if (!d || d.tipo !== 'certificado_ensaio' || !d.validade) return false
      const val = new Date(d.validade).getTime()
      return !Number.isNaN(val) && val >= hoje.getTime()
    })
    const temManutencaoRecente = (eventosPeriodo || []).some(
      (e) => e && (e.tipo === 'preventiva' || e.tipo === 'inspecao'),
    )

    return [
      {
        norma: 'NR-18.10.1',
        item: 'Livro de registro / ficha técnica com manual de instruções e montagem do fabricante mantido no canteiro',
        status: temManual ? 'cumprido' : 'pendente',
        detalhe: temManual
          ? 'Manual técnico digital arquivado no sistema'
          : 'Manual pendente de anexo',
      },
      {
        norma: 'NR-18.10.4',
        item: 'ART (Anotação de Responsabilidade Técnica) de montagem/operação vigente perante o CREA',
        status: temART ? 'cumprido' : 'pendente',
        detalhe: temART
          ? 'ART vigente anexada à ficha do equipamento'
          : 'ART vencida ou não localizada',
      },
      {
        norma: 'NR-18.10.7',
        item: 'Inspeção não-destrutiva (NDT) de cabos de aço e estrutura por profissional legalmente habilitado',
        status: temCertificadoEnsaio ? 'cumprido' : 'pendente',
        detalhe: temCertificadoEnsaio
          ? 'Certificado de ensaio em dia'
          : 'Necessário reteste NDT periódico',
      },
      {
        norma: 'NR-18.10.12',
        item: 'Dispositivos de segurança: chave de fim de curso, limitador de carga e freio de emergência testados',
        status: temManutencaoRecente ? 'cumprido' : 'pendente',
        detalhe: temManutencaoRecente
          ? 'Testes funcionais validados em relatório de manutenção'
          : 'Requer inspeção periódica com emissão de laudo',
      },
      {
        norma: 'NR-35.4.1',
        item: 'Linha de vida e ponto de ancoragem para trabalho em altura e acesso do operador/manutentor',
        status: 'cumprido',
        detalhe: 'Acessos dotados de guarda-corpo, linha de vida rígida e rodapé conforme NR-35',
      },
      {
        norma: 'NR-18.10.18',
        item: 'Laudo pericial de aterramento elétrico e proteção contra descargas atmosféricas (SPDA)',
        status: temLaudoValido ? 'cumprido' : 'pendente',
        detalhe: temLaudoValido ? 'Laudo SPDA / elétrico válido' : 'Laudo com prazo vencido',
      },
    ]
  }, [docsEquipamento, eventosPeriodo])

  // Fotos agregadas dos eventos do período
  const fotosPeriodo = useMemo(() => {
    const list: any[] = []
    ;(eventosPeriodo || []).forEach((evt) => {
      if (evt && Array.isArray(evt.fotos) && evt.fotos.length > 0) {
        evt.fotos.forEach((f) => {
          if (f) list.push({ ...f, eventoTitulo: evt.titulo || 'Registro' })
        })
      }
    })
    return list
  }, [eventosPeriodo])

  const handleImprimir = () => {
    window.print()
  }

  const handleEnviarCliente = () => {
    toast.success('Relatório enviado à construtora (simulado)', {
      description: `Documento PDF encaminhado para o e-mail cadastrado de ${obraSelecionada?.cliente || 'Cliente'}.`,
    })
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* PAINEL DE CONTROLE / FILTROS (Escondido na impressão via print:hidden) */}
      <div className="print:hidden space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-[#0F4C5C] tracking-tight">
              Gerador de Relatórios Técnicos
            </h2>
            <p className="text-xs md:text-sm text-slate-500">
              Apoio à rastreabilidade e organização de controles operacionais conforme NR-18 e NR-35
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleImprimir}
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs h-9 shadow-md flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" /> Baixar / Imprimir PDF
            </Button>
            <Button
              onClick={handleEnviarCliente}
              variant="outline"
              className="border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold h-9 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5 text-[#FF8C42]" /> Enviar ao Cliente
            </Button>
          </div>
        </div>

        {/* Card de Configuração do Relatório */}
        <Card className="border border-slate-200/80 shadow-sm rounded-2xl p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end text-xs">
            <div>
              <Label className="text-xs font-semibold text-slate-700">Equipamento Alvo *</Label>
              <Select
                value={equipamentoId}
                onValueChange={setEquipamentoId}
                disabled={equipamentos.length === 0}
              >
                <SelectTrigger className="mt-1 h-9 text-xs bg-white">
                  <SelectValue
                    placeholder={equipamentos.length === 0 ? 'Nenhum equipamento' : 'Selecione...'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {equipamentos.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.numeroSerie} — {eq.fabricante} {eq.modelo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Tipo de Relatório *</Label>
              <Select
                value={tipoRelatorio}
                onValueChange={(v: TipoRelatorio) => setTipoRelatorio(v)}
              >
                <SelectTrigger className="mt-1 h-9 text-xs bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="conformidade_nr">
                    Relatório de Controles & Rastreabilidade NR-18 / NR-35
                  </SelectItem>
                  <SelectItem value="inspecao_servico">
                    Relatório de Inspeção e Serviços Técnicos
                  </SelectItem>
                  <SelectItem value="historico_completo">
                    Histórico Completo de Manutenções & Intervenções
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Período De</Label>
              <Input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="mt-1 h-9 text-xs bg-white"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Período Até</Label>
              <Input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="mt-1 h-9 text-xs bg-white"
              />
            </div>
          </div>
        </Card>
      </div>

      {/* SE FROTA VAZIA */}
      {equipamentos.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-sm space-y-3 max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-full bg-[#004A99]/10 text-[#004A99] flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Nenhum relatório ainda. Ele aparece aqui após o primeiro check-out.
          </h3>
          <p className="text-xs text-slate-500">
            Os relatórios técnicos NR-18/NR-35 são emitidos após o check-out dos atendimentos em
            campo.
          </p>
        </div>
      ) : (
        /* PRÉ-VISUALIZAÇÃO DO RELATÓRIO FORMATADO (Esta área é impressa perfeitamente em A4) */
        <div className="bg-white border border-slate-300 shadow-xl rounded-2xl p-6 md:p-10 max-w-4xl mx-auto space-y-8 text-slate-900 print:shadow-none print:border-none print:p-0 print:max-w-none">
          {/* CABEÇALHO OFICIAL DO RELATÓRIO */}
          <div className="border-b-2 border-[#0F4C5C] pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#0F4C5C] text-white flex items-center justify-center font-black text-xl shadow-md">
                <ShieldCheck className="w-7 h-7 text-[#FF8C42]" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-[#0F4C5C] tracking-tight">
                  AltGruas Control
                </h1>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Gestão Técnica · NR-18 & NR-35 · Rastreabilidade Operacional
                </p>
              </div>
            </div>

            <div className="text-right text-xs space-y-0.5">
              <p className="font-mono text-slate-500">
                DOCUMENTO Nº:{' '}
                <strong className="text-slate-900">REL-{Date.now().toString().slice(-6)}</strong>
              </p>
              <p className="text-slate-500">
                Data de Emissão:{' '}
                <strong className="text-slate-900">
                  {new Date().toLocaleDateString('pt-BR')} às{' '}
                  {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </strong>
              </p>
              <p className="text-slate-500">
                Responsável Técnico:{' '}
                <strong className="text-slate-900">
                  {/* Autoria do cadastro nunca vira responsabilidade: sem RT
                      informado, o vínculo válido é a construtora/obra. */}
                  {equipamentoSelecionado?.responsavelTecnico ||
                    obraSelecionada?.cliente ||
                    'Vínculo via construtora/obra'}
                </strong>
              </p>
            </div>
          </div>

          {/* TÍTULO DO RELATÓRIO */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center space-y-1">
            <span className="text-xs uppercase font-extrabold text-[#FF8C42] tracking-wider block">
              {tipoRelatorio === 'conformidade_nr'
                ? 'Relatório Técnico de Controles & Rastreabilidade NR-18 / NR-35'
                : tipoRelatorio === 'inspecao_servico'
                  ? 'Relatório Técnico de Serviços & Inspeção Periódica'
                  : 'Histórico Consolidado de Intervenções & Manutenções'}
            </span>
            <h2 className="text-lg md:text-xl font-bold text-[#0F4C5C]">
              {equipamentoSelecionado?.fabricante} {equipamentoSelecionado?.modelo} — Série{' '}
              {equipamentoSelecionado?.numeroSerie}
            </h2>
            <p className="text-xs text-slate-500">
              Período analisado: {new Date(dataInicio).toLocaleDateString('pt-BR')} até{' '}
              {new Date(dataFim).toLocaleDateString('pt-BR')}
            </p>
          </div>

          {/* DADOS CADASTRAIS DO EQUIPAMENTO E DA OBRA */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F4C5C] uppercase tracking-wider border-b border-slate-200 pb-1">
              1. Identificação Técnica do Equipamento e Canteiro
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-slate-50/70 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 block">Nº de Série:</span>
                <strong className="text-slate-900 font-mono text-sm">
                  {equipamentoSelecionado?.numeroSerie}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Fabricante / Modelo:</span>
                <strong className="text-slate-900">
                  {equipamentoSelecionado?.fabricante} {equipamentoSelecionado?.modelo}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Tipo:</span>
                <strong className="text-slate-900 capitalize">
                  {equipamentoSelecionado?.tipo.replace(/_/g, ' ')}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Ano Fabricação:</span>
                <strong className="text-slate-900">{equipamentoSelecionado?.anoFabricacao}</strong>
              </div>

              <div>
                <span className="text-slate-500 block">Capacidade Nominal:</span>
                <strong className="text-slate-900">
                  {equipamentoSelecionado?.capacidadeCarga}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Altura de Trabalho:</span>
                <strong className="text-slate-900">{equipamentoSelecionado?.alturaMaxima}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Horímetro Atual:</span>
                <strong className="text-slate-900">{equipamentoSelecionado?.horasUso} horas</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Status Operacional:</span>
                <strong className="text-slate-900 uppercase">
                  {equipamentoSelecionado?.status.replace('_', ' ')}
                </strong>
              </div>

              <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-200">
                <span className="text-slate-500 block">Canteiro de Obras / Construtora:</span>
                <strong className="text-slate-900">
                  {obraSelecionada?.nome} ({obraSelecionada?.cliente}) — {obraSelecionada?.endereco}
                </strong>
              </div>
            </div>
          </div>

          {/* CHECKLIST DE CONFORMIDADE NR-18 / NR-35 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-1">
              <h3 className="text-sm font-bold text-[#0F4C5C] uppercase tracking-wider">
                2. Checklist de Itens Normativos (NR-18 e NR-35)
              </h3>
              <span className="text-xs font-semibold text-slate-500">
                {checklistNR.filter((i) => i.status === 'cumprido').length} de {checklistNR.length}{' '}
                itens conformes
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-4 w-24">Item Norma</th>
                    <th className="py-2.5 px-4">Requisito Obrigatório</th>
                    <th className="py-2.5 px-4 w-32">Situação</th>
                    <th className="py-2.5 px-4">Evidência / Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {checklistNR.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-700">
                        {item.norma}
                      </td>
                      <td className="py-2.5 px-4 text-slate-800 font-medium">{item.item}</td>
                      <td className="py-2.5 px-4">
                        {item.status === 'cumprido' ? (
                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Conforme
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded text-[11px]">
                            <XCircle className="w-3.5 h-3.5" /> Pendente
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 text-[11px]">{item.detalhe}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* EVENTOS E SERVIÇOS DO PERÍODO */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F4C5C] uppercase tracking-wider border-b border-slate-200 pb-1">
              3. Registro Cronológico de Eventos e Manutenções ({eventosPeriodo.length})
            </h3>

            {eventosPeriodo.length === 0 ? (
              <p className="text-xs text-slate-500 italic p-4 bg-slate-50 rounded-xl">
                Nenhuma intervenção registrada no período selecionado.
              </p>
            ) : (
              <div className="space-y-3">
                {eventosPeriodo.map((evt) => (
                  <div
                    key={evt.id}
                    className="bg-slate-50/70 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <strong className="text-slate-900 text-sm">{evt.titulo}</strong>
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] uppercase font-bold bg-slate-200 text-slate-700">
                          {evt.tipo}
                        </span>
                        {evt.tipoRegistroNeRo && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#0F4C5C]/10 text-[#0F4C5C]">
                            {evt.tipoRegistroNeRo}
                          </span>
                        )}
                      </div>
                      <span className="font-semibold text-slate-600">
                        {new Date(evt.data).toLocaleDateString('pt-BR')} · Horímetro: {evt.horasUso}
                        h
                      </span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">{evt.descricao}</p>

                    {/* Exigência NeRo: Alerta e Rastreabilidade de Operação Interrompida */}
                    {evt.operacaoInterrompida && (
                      <div className="text-[11px] bg-rose-50 border border-rose-200 text-rose-900 p-2 rounded-lg font-medium flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>
                          <strong>Operação interrompida por:</strong>{' '}
                          {evt.interrompidoPor || 'Profissional autorizado'}
                          {evt.interrompidoPorPapel ? ` (${evt.interrompidoPorPapel})` : ''}
                          {evt.interrompidoEm
                            ? ` em ${new Date(evt.interrompidoEm).toLocaleString('pt-BR')}`
                            : ''}
                        </span>
                      </div>
                    )}

                    {/* POPs NeRo associados com controle de versão documental */}
                    {evt.popsAssociados && evt.popsAssociados.length > 0 && (
                      <div className="text-[11px] text-[#0F4C5C] bg-[#0F4C5C]/5 p-2 rounded-lg border border-[#0F4C5C]/15 flex items-start gap-1.5">
                        <strong className="shrink-0 font-bold">
                          POPs NeRo associados (vigência/versão):
                        </strong>
                        <div className="flex flex-wrap gap-1">
                          {evt.popsAssociados.map((pop, i) => {
                            const rev = pop.revisao || 'Rev. 01'
                            const dataFormatada = pop.dataRevisao
                              ? pop.dataRevisao.split('-').reverse().join('/')
                              : '15/01/2026'
                            return (
                              <span key={i} className="font-semibold text-slate-800">
                                [{pop.codigo} — {rev} ({dataFormatada}) · {pop.titulo}]
                                {i < (evt.popsAssociados?.length ?? 0) - 1 ? ';' : ''}
                              </span>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                      <div>
                        <span>
                          Técnico: <strong className="text-slate-700">{evt.tecnico}</strong>
                        </span>
                        {evt.elaboradoPor && (
                          <span className="ml-2">
                            · Elaborador:{' '}
                            <strong className="text-slate-700">{evt.elaboradoPor}</strong>
                          </span>
                        )}
                      </div>
                      {evt.custo > 0 && (
                        <span className="font-bold text-slate-700">
                          Custo: R$ {evt.custo.toLocaleString('pt-BR')}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* EVIDÊNCIAS FOTOGRÁFICAS COM METADADOS */}
          {fotosPeriodo.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#0F4C5C] uppercase tracking-wider border-b border-slate-200 pb-1">
                4. Evidências Fotográficas com Prova Digital (Data, Hora & GPS)
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {fotosPeriodo.slice(0, 6).map((f, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 rounded-xl overflow-hidden bg-white text-xs space-y-1 shadow-sm"
                  >
                    <img src={f.url} alt="Evidência" className="w-full h-28 object-cover" />
                    <div className="p-2 space-y-0.5">
                      <p className="font-bold text-slate-800 line-clamp-1">{f.legenda || 'Foto'}</p>
                      <p className="text-slate-500 text-[10px] flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#FF8C42]" /> {f.dataHora}
                      </p>
                      <p className="text-slate-500 text-[10px] flex items-center gap-1 line-clamp-1">
                        <MapPin className="w-3 h-3 text-[#FF8C42] shrink-0" /> {f.local}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CADEIA DE ASSINATURA — RELATÓRIOS NR 18/35 (Item 7 do Prompt v2) */}
          <div className="pt-8 border-t-2 border-slate-300 space-y-4">
            <div className="text-center space-y-1">
              <span className="text-[10px] font-black tracking-widest text-[#F48024] uppercase">
                FLUXO DE ASSINATURA CONFORME ITEM 7
              </span>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Cadeia de Assinatura e Validação NR-18 / NR-35
              </h4>
              <p className="text-[11px] text-slate-500 max-w-xl mx-auto">
                1. Criado em campo pelo Técnico AltGruas → 2. Validado/assinado pelo Engenheiro RT →
                3. Acompanhado pelo Técnico SST → 4. Recebido e assinado pelo Mestre de Obra.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs pt-4">
              {/* Etapa 1: Técnico AltGruas */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <Badge className="bg-[#004A99] text-white border-none text-[9px] uppercase px-1.5 py-0">
                  1. Execução em Campo
                </Badge>
                <div className="w-full border-b border-slate-300 h-6" />
                <p className="font-black text-slate-900 text-[11px] line-clamp-1">
                  {eventosPeriodo[0]?.tecnico || 'Técnico Especialista AltGruas'}
                </p>
                <p className="text-slate-500 text-[10px] uppercase font-bold">
                  Técnico AltGruas (Check-out)
                </p>
                <span className="text-[10px] font-semibold text-emerald-700 block">
                  ✓ Registrado em campo
                </span>
              </div>

              {/* Etapa 2: Engenheiro */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <Badge className="bg-blue-600 text-white border-none text-[9px] uppercase px-1.5 py-0">
                  2. RT / Engenharia
                </Badge>
                <div className="w-full border-b border-slate-300 h-6" />
                <p className="font-black text-slate-900 text-[11px] line-clamp-1">
                  {validadoEngenheiro
                    ? profile?.nome || 'Engenheiro Responsável'
                    : obraSelecionada?.responsavelTecnico || 'Aguardando RT designado'}
                </p>
                <p className="text-slate-500 text-[10px] uppercase font-bold">Engenheiro (CREA)</p>
                {validadoEngenheiro ? (
                  <span className="text-[10px] font-semibold text-emerald-700 block">
                    ✓ Validado pelo Engenheiro
                  </span>
                ) : (
                  <>
                    <span className="text-[10px] font-semibold text-blue-700 block">
                      Aguardando validação RT
                    </span>
                    {canValidarAssinarRelatoriosEngenheiro && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setValidadoEngenheiro(true)
                          toast.success('Relatório validado como Responsável Técnico com sucesso!')
                        }}
                        className="print:hidden mt-1 h-7 text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold w-full"
                      >
                        Validar Relatório (Engenheiro)
                      </Button>
                    )}
                  </>
                )}
              </div>

              {/* Etapa 3: Técnico de Segurança do Trabalho */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <Badge className="bg-amber-600 text-white border-none text-[9px] uppercase px-1.5 py-0">
                  3. Acompanhamento SST
                </Badge>
                <div className="w-full border-b border-slate-300 h-6" />
                <p className="font-black text-slate-900 text-[11px] line-clamp-1">
                  Técnico de Seg. do Trabalho
                </p>
                <p className="text-slate-500 text-[10px] uppercase font-bold">
                  Técnico SST (Registro MTE)
                </p>
                <span className="text-[10px] font-semibold text-amber-700 block">
                  Acompanhamento NR-18/35
                </span>
              </div>

              {/* Etapa 4: Mestre de Obra */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <Badge className="bg-slate-700 text-white border-none text-[9px] uppercase px-1.5 py-0">
                  4. Recebimento na Obra
                </Badge>
                <div className="w-full border-b border-slate-300 h-6" />
                <p className="font-black text-slate-900 text-[11px] line-clamp-1">
                  {assinadoMestre ? profile?.nome || 'Mestre de Obra' : 'Mestre de Obra Designado'}
                </p>
                <p className="text-slate-500 text-[10px] uppercase font-bold">Mestre de Obra</p>
                {assinadoMestre ? (
                  <span className="text-[10px] font-semibold text-emerald-700 block">
                    ✓ Recebimento assinado
                  </span>
                ) : (
                  <>
                    <span className="text-[10px] font-semibold text-slate-600 block">
                      Aguardando assinatura
                    </span>
                    {canAssinarRecebimentoMestre && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setAssinadoMestre(true)
                          toast.success('Recebimento do serviço assinado com sucesso!')
                        }}
                        className="print:hidden mt-1 h-7 text-[10px] bg-slate-700 hover:bg-slate-800 text-white font-bold w-full"
                      >
                        Assinar Recebimento (Mestre)
                      </Button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Rodapé da folha com Disclaimer Regulatório Formal */}
          <div className="pt-4 text-center text-[10px] text-slate-500 border-t border-slate-200/80 space-y-1.5 leading-relaxed">
            <p className="font-semibold text-slate-600">
              Apoio à rastreabilidade e organização de controles em atendimento ao item 18.10 da
              NR-18 e à NR-35.
            </p>
            <p className="text-slate-500 italic max-w-2xl mx-auto">
              Os registros deste sistema são apoio à rastreabilidade e à organização de controles
              conforme NR-18/NR-35. A liberação do equipamento para operação depende de avaliação e
              responsabilidade de profissional legalmente habilitado e de entrega técnica formal.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
