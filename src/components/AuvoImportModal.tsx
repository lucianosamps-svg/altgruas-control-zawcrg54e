import React, { useState } from 'react'
import {
  FileText,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import { Equipamento } from '@/types/prontuario'
import { useApp } from '@/context/AppContext'
import {
  extrairTextoPdf,
  parseRelatorioAuvo,
  AuvoExtracaoDados,
} from '@/services/auvoParserService'
import { uploadArquivoSupabase } from '@/services/prontuarioService'
import { extrairFotosDePdf, FotoExtraidaPdf } from '@/services/auvoImageExtractor'
import { supabase } from '@/lib/supabase/client'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'

export interface AuvoImportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  equipamento: Equipamento
}

export function AuvoImportModal({ open, onOpenChange, equipamento }: AuvoImportModalProps) {
  const { adicionarEvento, adicionarDocumento, recarregarEventos } = useApp()

  const [arquivo, setArquivo] = useState<File | null>(null)
  const [extraindo, setExtraindo] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroExtracao, setErroExtracao] = useState<string | null>(null)

  // Fotos extraídas do PDF
  const [fotosExtraidas, setFotosExtraidas] = useState<FotoExtraidaPdf[]>([])
  const [fotosSelecionadasIds, setFotosSelecionadasIds] = useState<string[]>([])

  // Formulário de conferência
  const [dadosExtracao, setDadosExtracao] = useState<AuvoExtracaoDados | null>(null)
  const [numeroOS, setNumeroOS] = useState('')
  const [cliente, setCliente] = useState('')
  const [tipoTarefa, setTipoTarefa] = useState('')
  const [tipoEvento, setTipoEvento] = useState<
    'preventiva' | 'corretiva' | 'inspecao' | 'laudo' | 'montagem' | 'troca_peca' | 'avaria'
  >('corretiva')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [dataRegistro, setDataRegistro] = useState(new Date().toISOString().split('T')[0])
  const [tecnico, setTecnico] = useState('')
  const [fabricante, setFabricante] = useState('')
  const [modelo, setModelo] = useState('')
  const [numeroSerie, setNumeroSerie] = useState('')
  const [anoFabricacao, setAnoFabricacao] = useState('')
  const [descricaoOcorrencia, setDescricaoOcorrencia] = useState('')
  const [servicosExecutados, setServicosExecutados] = useState('')
  const [recomendacaoTecnica, setRecomendacaoTecnica] = useState('')
  const [condicaoOperacional, setCondicaoOperacional] = useState('')
  const [alertaTecnico, setAlertaTecnico] = useState('')
  const [observacaoFinal, setObservacaoFinal] = useState('')
  const [confirmarDivergenciaSerie, setConfirmarDivergenciaSerie] = useState(false)

  const resetModal = () => {
    setArquivo(null)
    setExtraindo(false)
    setSalvando(false)
    setErroExtracao(null)
    setFotosExtraidas([])
    setFotosSelecionadasIds([])
    setDadosExtracao(null)
    setNumeroOS('')
    setCliente('')
    setTipoTarefa('')
    setTipoEvento('corretiva')
    setDataInicio('')
    setDataFim('')
    setDataRegistro(new Date().toISOString().split('T')[0])
    setTecnico('')
    setFabricante('')
    setModelo('')
    setNumeroSerie('')
    setAnoFabricacao('')
    setDescricaoOcorrencia('')
    setServicosExecutados('')
    setRecomendacaoTecnica('')
    setCondicaoOperacional('')
    setAlertaTecnico('')
    setObservacaoFinal('')
    setConfirmarDivergenciaSerie(false)
  }

  const processarArquivoPdf = async (file: File) => {
    setArquivo(file)
    setErroExtracao(null)
    setExtraindo(true)
    setConfirmarDivergenciaSerie(false)

    try {
      const texto = await extrairTextoPdf(file)

      // Validação se é OS do Auvo
      const ehAuvo =
        texto.toLowerCase().includes('auvo') ||
        texto.toLowerCase().includes('ordem de serviço') ||
        texto.toLowerCase().includes('nº da os') ||
        texto.toLowerCase().includes('tipo da tarefa')

      if (!ehAuvo || texto.trim().length < 50) {
        setErroExtracao(
          'O arquivo enviado não foi reconhecido como um Relatório ou Ordem de Serviço do Auvo. Certifique-se de carregar o PDF original exportado pelo Auvo.',
        )
        setDadosExtracao(null)
        setExtraindo(false)
        return
      }

      const dados = parseRelatorioAuvo(texto)
      setDadosExtracao(dados)

      // Extração de fotos embutidas do PDF
      try {
        const fotos = await extrairFotosDePdf(file)
        setFotosExtraidas(fotos)
        setFotosSelecionadasIds(fotos.map((f) => f.id))
      } catch (fotoErr) {
        console.warn('Aviso na extração de fotos do PDF:', fotoErr)
        setFotosExtraidas([])
        setFotosSelecionadasIds([])
      }

      setNumeroOS(dados.numeroOS || '')
      setCliente(dados.cliente || '')
      setTipoTarefa(dados.tipoTarefa || 'Manutenção Corretiva')
      setTipoEvento(dados.tipoEventoMapeado || 'corretiva')
      setDataInicio(dados.dataInicio || '')
      setDataFim(dados.dataFim || '')
      setDataRegistro(dados.dataIso || new Date().toISOString().split('T')[0])
      setTecnico(dados.tecnicoResponsavel || '')
      setFabricante(dados.fabricante || '')
      setModelo(dados.modelo || '')
      setNumeroSerie(dados.numeroSerie || '')
      setAnoFabricacao(dados.anoFabricacao || '')
      setDescricaoOcorrencia(dados.descricaoOcorrencia || '')
      setServicosExecutados(dados.servicosExecutados || '')
      setRecomendacaoTecnica(dados.recomendacaoTecnica || '')
      setCondicaoOperacional(dados.condicaoOperacional || '')
      setAlertaTecnico(dados.alertaTecnico || '')
      setObservacaoFinal(dados.observacaoFinal || '')

      toast.success('Dados extraídos do relatório Auvo com sucesso!')
    } catch (err: any) {
      console.error('Erro ao processar PDF do Auvo:', err)
      const rawMsg = String(err?.message || '')

      let mensagemAmigavel =
        'Não foi possível ler o PDF. Tente novamente; se persistir, recarregue a página.'

      if (
        rawMsg.includes('fake worker') ||
        rawMsg.includes('dynamically imported module') ||
        rawMsg.includes('Failed to fetch') ||
        rawMsg.includes('leitor de PDF')
      ) {
        mensagemAmigavel =
          'Ocorreu uma instabilidade ao inicializar o leitor de PDF no navegador. Clique em "Tentar novamente" abaixo; se persistir, recarregue a página (Ctrl+F5).'
      } else if (rawMsg.includes('muito grande') || rawMsg.includes('limite')) {
        mensagemAmigavel = rawMsg
      } else if (rawMsg.includes('password') || rawMsg.includes('senha')) {
        mensagemAmigavel = 'O PDF está protegido por senha. Remova a senha e envie novamente.'
      } else if (rawMsg.includes('Invalid PDF') || rawMsg.includes('corrompido')) {
        mensagemAmigavel = 'O arquivo PDF parece corrompido ou incompleto. Baixe novamente do Auvo.'
      }

      setErroExtracao(mensagemAmigavel)
      setDadosExtracao(null)
    } finally {
      setExtraindo(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Selecione um arquivo PDF válido do Auvo.')
      return
    }

    await processarArquivoPdf(file)
  }

  const handleTentarNovamente = async () => {
    if (arquivo) {
      await processarArquivoPdf(arquivo)
    }
  }

  // Validação do número de série entre o relatório e o equipamento atual
  const serieEquipamentoLimpa = (equipamento.numeroSerie || '').trim().toLowerCase()
  const serieExtraidaLimpa = numeroSerie.trim().toLowerCase()
  const haDivergenciaSerie =
    serieExtraidaLimpa.length > 0 &&
    serieEquipamentoLimpa.length > 0 &&
    serieExtraidaLimpa !== serieEquipamentoLimpa

  const handleSalvarImportacao = async () => {
    if (!arquivo) {
      toast.error('Nenhum arquivo PDF selecionado.')
      return
    }

    if (haDivergenciaSerie && !confirmarDivergenciaSerie) {
      toast.error(
        'Confirme a divergência de número de série antes de salvar o relatório nesta ficha.',
      )
      return
    }

    // Validação estrita de sessão ativa no Supabase antes de iniciar a importação
    const { data: sessionData, error: sessionErr } = await supabase.auth.getSession()
    if (sessionErr || !sessionData?.session) {
      toast.error('Sua sessão expirou. Entre novamente para salvar a importação.', {
        duration: 6000,
      })
      return
    }

    setSalvando(true)

    try {
      // 1. Upload do PDF original para o Supabase Storage (com tratamento explícito)
      let urlDocumento = ''
      try {
        const uploadRes = await uploadArquivoSupabase(arquivo, 'documentos')
        if (uploadRes?.url) {
          urlDocumento = uploadRes.url
        }
      } catch (upErr) {
        console.warn('Aviso no upload do PDF para storage:', upErr)
      }

      // 1.1 Upload das fotos extraídas selecionadas para o Supabase Storage
      const fotosParaSalvarNoEvento: {
        id: string
        url: string
        legenda?: string
        dataHora: string
        latitude: number
        longitude: number
        local: string
      }[] = []

      const fotosAEnviar = fotosExtraidas.filter((f) => fotosSelecionadasIds.includes(f.id))

      for (let i = 0; i < fotosAEnviar.length; i++) {
        const f = fotosAEnviar[i]
        const fotoFile = new File(
          [f.blob],
          `auvo_foto_${numeroOS || 'os'}_p${f.paginaOrigem}_${i + 1}.jpg`,
          { type: 'image/jpeg' },
        )

        let fotoUrl = f.dataUrl
        try {
          const uploadFotoRes = await uploadArquivoSupabase(fotoFile, 'fotos')
          if (uploadFotoRes?.url) {
            fotoUrl = uploadFotoRes.url
          }
        } catch (uploadFotoErr) {
          console.warn(`Aviso no upload da foto ${i + 1} para storage:`, uploadFotoErr)
        }

        fotosParaSalvarNoEvento.push({
          id: `foto-${Date.now()}-${i + 1}`,
          url: fotoUrl,
          legenda: f.legenda || `Foto OS Auvo ${numeroOS} (Pág. ${f.paginaOrigem})`,
          dataHora: dataInicio || `${dataRegistro} 10:00:00`,
          latitude: -23.55052,
          longitude: -46.633308,
          local: cliente || equipamento.modelo,
        })
      }

      // 2. Concatenação dos blocos de texto extraídos/editados
      const blocos: string[] = []
      if (numeroOS) {
        blocos.push(`[RELATÓRIO AUVO — ORDEM DE SERVIÇO Nº ${numeroOS}]`)
      } else {
        blocos.push('[RELATÓRIO AUVO — IMPORTADO VIA PDF]')
      }

      if (tecnico) {
        blocos.push(`Técnico Responsável: ${tecnico}`)
      }
      if (dataInicio || dataFim) {
        blocos.push(
          `Período: ${[dataInicio ? `Início: ${dataInicio}` : null, dataFim ? `Fim: ${dataFim}` : null].filter(Boolean).join(' | ')}`,
        )
      }
      if (cliente) {
        blocos.push(`Cliente/Obra: ${cliente}`)
      }
      if (fabricante || modelo || numeroSerie) {
        blocos.push(
          `Equipamento no relatório: ${[fabricante, modelo].filter(Boolean).join(' ')}${numeroSerie ? ` (Série: ${numeroSerie})` : ''}`,
        )
      }

      if (descricaoOcorrencia.trim()) {
        blocos.push(`\n--- DESCRIÇÃO DA OCORRÊNCIA ---\n${descricaoOcorrencia.trim()}`)
      }
      if (servicosExecutados.trim()) {
        blocos.push(`\n--- SERVIÇOS EXECUTADOS ---\n${servicosExecutados.trim()}`)
      }
      if (recomendacaoTecnica.trim()) {
        blocos.push(`\n--- RECOMENDAÇÃO TÉCNICA ---\n${recomendacaoTecnica.trim()}`)
      }
      if (condicaoOperacional.trim()) {
        blocos.push(`\n--- CONDIÇÃO OPERACIONAL DO EQUIPAMENTO ---\n${condicaoOperacional.trim()}`)
      }
      if (alertaTecnico.trim()) {
        blocos.push(`\n--- ALERTA TÉCNICO ---\n${alertaTecnico.trim()}`)
      }
      if (observacaoFinal.trim()) {
        blocos.push(`\n--- OBSERVAÇÃO FINAL ---\n${observacaoFinal.trim()}`)
      }

      const descricaoFinal = blocos.join('\n\n')
      const tituloFinal = `Relatório Auvo OS ${numeroOS || 'S/N'}`

      // 3. Criação do evento no histórico do equipamento (aceita cliente de qualquer tipo: construtora, locadora ou prestadora)
      const eventoGravado = await adicionarEvento({
        equipamentoId: equipamento.id,
        tipo: tipoEvento,
        titulo: tituloFinal,
        data: dataRegistro,
        descricao: descricaoFinal,
        tecnico: tecnico || 'Técnico AltGruas (Auvo)',
        horasUso: equipamento.horasUso || 0,
        custo: 0,
        problema: descricaoOcorrencia || undefined,
        solucao: servicosExecutados || undefined,
        providencias: recomendacaoTecnica || alertaTecnico || undefined,
        fotos: fotosParaSalvarNoEvento.length > 0 ? fotosParaSalvarNoEvento : undefined,
      })

      if (!eventoGravado || !eventoGravado.id) {
        throw new Error('Falha ao confirmar a gravação do relatório no histórico do equipamento.')
      }

      // 4. Salvar como documento na ficha do equipamento
      const hoje = new Date()
      const dataValidade = new Date(hoje.getFullYear() + 1, hoje.getMonth(), hoje.getDate())
        .toISOString()
        .split('T')[0]

      const docGravado = await adicionarDocumento({
        equipamentoId: equipamento.id,
        tipo: 'laudo',
        nomeArquivo: arquivo.name.toLowerCase().endsWith('.pdf')
          ? arquivo.name
          : `${arquivo.name}.pdf`,
        dataEmissao: dataRegistro,
        validade: dataValidade,
        numeroRegistro: numeroOS ? `OS Auvo ${numeroOS}` : undefined,
        tamanho: `${(arquivo.size / (1024 * 1024)).toFixed(2)} MB`,
      })

      if (!docGravado || !docGravado.id) {
        console.warn('Aviso: documento criado sem confirmação de ID, mas evento foi persistido.')
      }

      // Recarrega eventos do banco para garantir que todas as fotos e links estejam sincronizados
      try {
        await recarregarEventos()
      } catch (recErr) {
        console.warn('Aviso ao sincronizar eventos pós importação:', recErr)
      }

      toast.success('Relatório e fotos importados com sucesso para o histórico!')
      resetModal()
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao salvar importação Auvo:', err)
      const msg = err?.message || 'Erro inesperado ao persistir o relatório Auvo no histórico.'
      toast.error(`Erro ao salvar relatório: ${msg}`)
      // Nunca fecha o modal nem perde dados em caso de falha
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!extraindo && !salvando) {
          if (!v) resetModal()
          onOpenChange(v)
        }
      }}
    >
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* CABEÇALHO */}
        <DialogHeader className="p-6 pb-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5 text-[#0F4C5C]" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-[#0F4C5C]">
                Importar Relatório Auvo (OS em PDF)
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                Ficha de Destino:{' '}
                <strong>
                  {equipamento.fabricante} {equipamento.modelo}
                </strong>{' '}
                — Série: <strong className="font-mono">{equipamento.numeroSerie}</strong>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* CORPO COM SCROLL */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {/* SELEÇÃO DO ARQUIVO PDF */}
          <div className="border-2 border-dashed border-slate-200 hover:border-[#0F4C5C]/50 rounded-2xl p-5 text-center transition-colors bg-white">
            <input
              type="file"
              id="auvo-pdf-input"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={handleFileChange}
              disabled={extraindo || salvando}
            />
            <label
              htmlFor="auvo-pdf-input"
              className="cursor-pointer flex flex-col items-center justify-center gap-2"
            >
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                {extraindo ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[#0F4C5C]" />
                ) : (
                  <FileText className="w-6 h-6 text-[#FF8C42]" />
                )}
              </div>
              <div>
                <p className="font-bold text-slate-800 text-sm">
                  {arquivo ? arquivo.name : 'Clique para selecionar o PDF da OS do Auvo'}
                </p>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  {arquivo
                    ? `${(arquivo.size / (1024 * 1024)).toFixed(2)} MB — Clique para trocar de arquivo`
                    : 'Formatos suportados: Relatório de Atendimento / OS em PDF exportado do Auvo'}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-1 pointer-events-none text-xs border-slate-300"
              >
                {arquivo ? 'Substituir PDF' : 'Escolher Arquivo'}
              </Button>
            </label>
          </div>

          {/* ESTADO DE EXTRAÇÃO EM ANDAMENTO */}
          {extraindo && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
              <Loader2 className="w-5 h-5 text-[#0F4C5C] animate-spin shrink-0" />
              <div className="text-xs text-slate-700">
                <p className="font-bold text-[#0F4C5C]">Extraindo dados do relatório Auvo...</p>
                <p className="text-slate-500 text-[11px]">
                  Lendo páginas, identificando campos técnicos, checklist e pareceres operacionais.
                </p>
              </div>
            </div>
          )}

          {/* ESTADO DE ERRO COM AÇÃO DE RETRY */}
          {erroExtracao && (
            <Alert variant="destructive" className="border-rose-300 bg-rose-50 text-rose-900">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <AlertTitle className="text-xs font-bold text-rose-950">
                  Não foi possível ler o relatório
                </AlertTitle>
                <AlertDescription className="text-xs text-rose-800 mt-1 space-y-2">
                  <p>{erroExtracao}</p>
                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    {arquivo && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={handleTentarNovamente}
                        disabled={extraindo}
                        className="h-7 text-[11px] bg-white hover:bg-rose-100 text-rose-950 border-rose-300 font-semibold flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3 h-3 text-rose-700" />
                        Tentar novamente
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        window.location.reload()
                      }}
                      className="h-7 text-[11px] text-rose-900 hover:bg-rose-100/70 flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3 h-3 text-rose-700" />
                      Recarregar página
                    </Button>
                  </div>
                </AlertDescription>
              </div>
            </Alert>
          )}

          {/* DIVERGÊNCIA DE NÚMERO DE SÉRIE */}
          {dadosExtracao && haDivergenciaSerie && (
            <Alert className="border-amber-300 bg-amber-50 text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <AlertTitle className="text-xs font-bold text-amber-950">
                  Aviso: Divergência de Número de Série
                </AlertTitle>
                <AlertDescription className="text-xs text-amber-900 mt-1 space-y-2">
                  <p>
                    O nº de série do relatório (<strong>{numeroSerie || 'Não identificado'}</strong>
                    ) não corresponde a este equipamento (<strong>{equipamento.numeroSerie}</strong>
                    ).
                  </p>
                  <label className="flex items-center gap-2 font-semibold text-[11px] cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={confirmarDivergenciaSerie}
                      onChange={(e) => setConfirmarDivergenciaSerie(e.target.checked)}
                      className="rounded border-amber-400 text-[#0F4C5C] focus:ring-[#0F4C5C]"
                    />
                    <span>
                      Estou ciente da divergência e confirmo a importação deste relatório para esta
                      ficha técnica.
                    </span>
                  </label>
                </AlertDescription>
              </div>
            </Alert>
          )}

          {/* FORMULÁRIO DE CONFERÊNCIA PRÉ-PREENCHIDO */}
          {dadosExtracao && (
            <div className="space-y-4 pt-1">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-extrabold text-[#0F4C5C] text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Conferência dos Dados Extraídos
                </span>
                <Badge variant="outline" className="text-[10px] font-mono">
                  {dadosExtracao.paginasLidas} página(s) processada(s)
                </Badge>
              </div>

              {/* LINHA 1: OS, CLIENTE, TIPO TAREFA, TIPO EVENTO */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Nº da OS</Label>
                  <Input
                    value={numeroOS}
                    onChange={(e) => setNumeroOS(e.target.value)}
                    placeholder="Ex: 81473490"
                    className="mt-1 text-xs font-mono"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Cliente / Obra</Label>
                  <Input
                    value={cliente}
                    onChange={(e) => setCliente(e.target.value)}
                    placeholder="Ex: Torrezani Litoral III"
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Tipo de Tarefa (Auvo)
                  </Label>
                  <Input
                    value={tipoTarefa}
                    onChange={(e) => setTipoTarefa(e.target.value)}
                    placeholder="Ex: Manutenção Corretiva"
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Tipo no Histórico</Label>
                  <Select value={tipoEvento} onValueChange={(v: any) => setTipoEvento(v)}>
                    <SelectTrigger className="mt-1 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="corretiva">Manutenção Corretiva</SelectItem>
                      <SelectItem value="preventiva">Manutenção Preventiva</SelectItem>
                      <SelectItem value="inspecao">Inspeção / Vistoria</SelectItem>
                      <SelectItem value="laudo">Laudo Técnico</SelectItem>
                      <SelectItem value="montagem">Montagem / Ascensão</SelectItem>
                      <SelectItem value="troca_peca">Troca de Peça</SelectItem>
                      <SelectItem value="avaria">Avaria</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* LINHA 2: DATAS E TÉCNICO */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Data de Início</Label>
                  <Input
                    value={dataInicio}
                    onChange={(e) => setDataInicio(e.target.value)}
                    placeholder="DD/MM/AAAA às HH:mm"
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">Data de Fim</Label>
                  <Input
                    value={dataFim}
                    onChange={(e) => setDataFim(e.target.value)}
                    placeholder="DD/MM/AAAA às HH:mm"
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Data do Evento (ISO)
                  </Label>
                  <Input
                    type="date"
                    value={dataRegistro}
                    onChange={(e) => setDataRegistro(e.target.value)}
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Técnico Responsável
                  </Label>
                  <Input
                    value={tecnico}
                    onChange={(e) => setTecnico(e.target.value)}
                    placeholder="Nome do técnico"
                    className="mt-1 text-xs"
                  />
                </div>
              </div>

              {/* SEÇÃO DE FOTOS EXTRAÍDAS DO PDF */}
              {fotosExtraidas.length > 0 && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-extrabold text-[#0F4C5C] text-xs block">
                        Fotos Extraídas do Relatório ({fotosExtraidas.length})
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {fotosSelecionadasIds.length} foto(s) selecionada(s) para vincular ao evento
                        e à galeria da máquina.
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setFotosSelecionadasIds(fotosExtraidas.map((f) => f.id))}
                        className="text-[11px] h-7 px-2 text-[#0F4C5C] hover:bg-[#0F4C5C]/10"
                      >
                        Selecionar todas
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setFotosSelecionadasIds([])}
                        className="text-[11px] h-7 px-2 text-slate-500 hover:bg-slate-200"
                      >
                        Desmarcar
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {fotosExtraidas.map((f, idx) => {
                      const isSelected = fotosSelecionadasIds.includes(f.id)
                      return (
                        <div
                          key={f.id}
                          onClick={() => {
                            setFotosSelecionadasIds((prev) =>
                              prev.includes(f.id)
                                ? prev.filter((id) => id !== f.id)
                                : [...prev, f.id],
                            )
                          }}
                          className={`relative rounded-xl overflow-hidden border-2 cursor-pointer transition-all bg-black group flex flex-col ${
                            isSelected
                              ? 'border-[#0F4C5C] ring-2 ring-[#0F4C5C]/30'
                              : 'border-slate-300 opacity-60 hover:opacity-90'
                          }`}
                        >
                          <div className="relative h-28 w-full">
                            <img
                              src={f.dataUrl}
                              alt={`Foto ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute top-1.5 left-1.5 bg-black/70 text-white rounded px-1.5 py-0.5 text-[9px] font-bold">
                              Pág. {f.paginaOrigem}
                            </div>
                            <div className="absolute top-1.5 right-1.5">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}} // controlado pelo onClick pai
                                className="rounded text-[#0F4C5C] focus:ring-[#0F4C5C] w-4 h-4 cursor-pointer"
                              />
                            </div>
                          </div>
                          <div className="p-1.5 bg-white text-[10px] text-slate-700 truncate border-t border-slate-100">
                            {f.largura}x{f.altura} • {(f.tamanhoBytes / 1024).toFixed(0)} KB
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* LINHA 3: DADOS TÉCNICOS IDENTIFICADOS NO RELATÓRIO */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 border border-slate-200/80 rounded-xl">
                <div>
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Fabricante Relatório
                  </Label>
                  <Input
                    value={fabricante}
                    onChange={(e) => setFabricante(e.target.value)}
                    placeholder="Fabricante"
                    className="mt-1 text-xs bg-white"
                  />
                </div>

                <div>
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Modelo Relatório
                  </Label>
                  <Input
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    placeholder="Modelo"
                    className="mt-1 text-xs bg-white"
                  />
                </div>

                <div>
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Nº de Série Relatório
                  </Label>
                  <Input
                    value={numeroSerie}
                    onChange={(e) => setNumeroSerie(e.target.value)}
                    placeholder="Série"
                    className="mt-1 text-xs font-mono bg-white"
                  />
                </div>

                <div>
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Ano de Fabricação
                  </Label>
                  <Input
                    value={anoFabricacao}
                    onChange={(e) => setAnoFabricacao(e.target.value)}
                    placeholder="Ano"
                    className="mt-1 text-xs bg-white"
                  />
                </div>
              </div>

              {/* BLOCOS DE TEXTO (TODOS EDITÁVEIS) */}
              <div className="space-y-3 pt-2">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Descrição da Ocorrência
                  </Label>
                  <Textarea
                    rows={2}
                    value={descricaoOcorrencia}
                    onChange={(e) => setDescricaoOcorrencia(e.target.value)}
                    placeholder="Descrição da ocorrência técnica..."
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Serviços Executados
                  </Label>
                  <Textarea
                    rows={3}
                    value={servicosExecutados}
                    onChange={(e) => setServicosExecutados(e.target.value)}
                    placeholder="Intervenções, reparos e ações realizadas..."
                    className="mt-1 text-xs font-mono text-[11px]"
                  />
                </div>

                <div>
                  <Label className="text-xs font-semibold text-slate-700">
                    Recomendação Técnica
                  </Label>
                  <Textarea
                    rows={2}
                    value={recomendacaoTecnica}
                    onChange={(e) => setRecomendacaoTecnica(e.target.value)}
                    placeholder="Recomendações técnicas preventivas e orientações..."
                    className="mt-1 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">
                      Condição Operacional
                    </Label>
                    <Textarea
                      rows={2}
                      value={condicaoOperacional}
                      onChange={(e) => setCondicaoOperacional(e.target.value)}
                      placeholder="Condição de segurança e funcionamento..."
                      className="mt-1 text-xs"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold text-slate-700">
                      Alerta Técnico / Contaminação
                    </Label>
                    <Textarea
                      rows={2}
                      value={alertaTecnico}
                      onChange={(e) => setAlertaTecnico(e.target.value)}
                      placeholder="Alertas críticos, contaminações ou riscos..."
                      className="mt-1 text-xs"
                    />
                  </div>
                </div>

                {observacaoFinal && (
                  <div>
                    <Label className="text-xs font-semibold text-slate-700">Observação Final</Label>
                    <Textarea
                      rows={2}
                      value={observacaoFinal}
                      onChange={(e) => setObservacaoFinal(e.target.value)}
                      placeholder="Observações finais adicionais..."
                      className="mt-1 text-xs"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RODAPÉ */}
        <DialogFooter className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={extraindo || salvando}
            onClick={() => {
              resetModal()
              onOpenChange(false)
            }}
            className="text-xs font-bold"
          >
            Cancelar
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={
              !dadosExtracao ||
              extraindo ||
              salvando ||
              (haDivergenciaSerie && !confirmarDivergenciaSerie)
            }
            onClick={handleSalvarImportacao}
            className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs flex items-center gap-1.5"
          >
            {salvando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Importando e Salvando...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Salvar no Histórico do Equipamento
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
