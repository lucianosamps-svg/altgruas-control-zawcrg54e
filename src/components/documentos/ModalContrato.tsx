import React, { useState, useRef, useEffect } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Plus,
  Trash2,
  FileCheck,
} from 'lucide-react'
import { Contrato, AditivoContrato, StatusContrato } from '@/types/documentosContratos'
import { Construtora } from '@/types/prontuario'
import { uploadDocumentoContrato, salvarContrato } from '@/services/documentosContratosService'
import { toast } from 'sonner'

interface ModalContratoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSalvo: (contrato: Contrato) => void
  contratoEditando?: Contrato | null
  construtoras: Construtora[]
}

export function ModalContrato({
  open,
  onOpenChange,
  onSalvo,
  contratoEditando,
  construtoras,
}: ModalContratoProps) {
  const fileContratoRef = useRef<HTMLInputElement>(null)
  const fileAditivoRef = useRef<HTMLInputElement>(null)
  const [salvando, setSalvando] = useState(false)

  const [construtoraId, setConstrutoraId] = useState('')
  const [numeroContrato, setNumeroContrato] = useState('')
  const [titulo, setTitulo] = useState('')
  const [escopoServico, setEscopoServico] = useState('')
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().split('T')[0])
  const [dataFim, setDataFim] = useState('')
  const [status, setStatus] = useState<StatusContrato>('ativo')
  const [observacoes, setObservacoes] = useState('')

  const [arquivoContrato, setArquivoContrato] = useState<File | null>(null)
  const [arquivoContratoUrl, setArquivoContratoUrl] = useState('')
  const [arquivoContratoNome, setArquivoContratoNome] = useState('')

  // Lista de aditivos
  const [aditivos, setAditivos] = useState<AditivoContrato[]>([])

  // Modal para novo aditivo
  const [modalNovoAditivoAberto, setModalNovoAditivoAberto] = useState(false)
  const [novoAditivoTitulo, setNovoAditivoTitulo] = useState('')
  const [novoAditivoData, setNovoAditivoData] = useState(new Date().toISOString().split('T')[0])
  const [novoAditivoArquivo, setNovoAditivoArquivo] = useState<File | null>(null)
  const [salvandoAditivo, setSalvandoAditivo] = useState(false)

  useEffect(() => {
    if (open) {
      if (contratoEditando) {
        setConstrutoraId(contratoEditando.construtoraId || '')
        setNumeroContrato(contratoEditando.numeroContrato || '')
        setTitulo(contratoEditando.titulo || '')
        setEscopoServico(contratoEditando.escopoServico || '')
        setDataInicio(contratoEditando.dataInicio || new Date().toISOString().split('T')[0])
        setDataFim(contratoEditando.dataFim || '')
        setStatus(contratoEditando.status || 'ativo')
        setObservacoes(contratoEditando.observacoes || '')
        setArquivoContratoUrl(contratoEditando.arquivoAssinadoUrl || '')
        setArquivoContratoNome(contratoEditando.arquivoAssinadoNome || '')
        setAditivos(contratoEditando.aditivos || [])
      } else {
        setConstrutoraId(construtoras[0]?.id || '')
        setNumeroContrato(`CT-${new Date().getFullYear()}/001`)
        setTitulo('Contrato de Locação e Apoio Operacional')
        setEscopoServico('')
        setDataInicio(new Date().toISOString().split('T')[0])
        setDataFim('')
        setStatus('ativo')
        setObservacoes('')
        setArquivoContratoUrl('')
        setArquivoContratoNome('')
        setAditivos([])
      }
      setArquivoContrato(null)
      setModalNovoAditivoAberto(false)
    }
  }, [open, contratoEditando, construtoras])

  const handleContratoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setArquivoContrato(file)
      setArquivoContratoNome(file.name)
    }
  }

  const handleAdicionarAditivo = async () => {
    if (!novoAditivoTitulo.trim()) {
      toast.error('Informe o título ou número do termo aditivo')
      return
    }
    if (!novoAditivoArquivo) {
      toast.error('Anexe o arquivo do aditivo (PDF)')
      return
    }

    setSalvandoAditivo(true)
    try {
      const uploadRes = await uploadDocumentoContrato(novoAditivoArquivo, 'contratos')
      const aditivo: AditivoContrato = {
        id: `adit-${Date.now()}`,
        titulo: novoAditivoTitulo.trim(),
        data: novoAditivoData,
        arquivoUrl: uploadRes.url,
        nomeArquivo: uploadRes.nomeArquivo,
      }

      setAditivos((prev) => [...prev, aditivo])
      toast.success('Aditivo anexado ao contrato!')
      setNovoAditivoTitulo('')
      setNovoAditivoArquivo(null)
      setModalNovoAditivoAberto(false)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao anexar aditivo')
    } finally {
      setSalvandoAditivo(false)
    }
  }

  const handleRemoverAditivo = (aditId: string) => {
    setAditivos((prev) => prev.filter((a) => a.id !== aditId))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!construtoraId) {
      toast.error('Selecione a construtora cliente')
      return
    }
    if (!titulo.trim()) {
      toast.error('Informe o título do contrato')
      return
    }
    if (!arquivoContrato && !arquivoContratoUrl) {
      toast.error('Anexe o arquivo PDF do contrato assinado')
      return
    }

    setSalvando(true)
    try {
      let urlFinal = arquivoContratoUrl
      let nomeFinal = arquivoContratoNome

      if (arquivoContrato) {
        const uploadRes = await uploadDocumentoContrato(arquivoContrato, 'contratos')
        urlFinal = uploadRes.url
        nomeFinal = uploadRes.nomeArquivo
      }

      const { data, error } = await salvarContrato({
        id: contratoEditando?.id,
        construtoraId,
        numeroContrato: numeroContrato.trim(),
        titulo: titulo.trim(),
        escopoServico: escopoServico.trim(),
        dataInicio,
        dataFim: dataFim || null,
        status,
        arquivoAssinadoUrl: urlFinal,
        arquivoAssinadoNome: nomeFinal,
        aditivos,
        observacoes: observacoes.trim(),
      })

      if (error || !data) {
        toast.error('Erro ao salvar contrato no banco')
      } else {
        toast.success(
          contratoEditando
            ? 'Contrato atualizado com sucesso!'
            : 'Contrato da construtora cadastrado com sucesso!',
        )
        onSalvo(data)
        onOpenChange(false)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro inesperado')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white p-6 rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-[#004A99] tracking-tight">
            {contratoEditando ? 'Editar Contrato da Construtora' : 'Novo Contrato por Construtora'}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Disponibilize o contrato assinado, termos aditivos e escopo. O encerramento revoga
            automaticamente o acesso no portal.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-bold text-slate-700">Construtora Cliente *</Label>
              <Select value={construtoraId} onValueChange={setConstrutoraId}>
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue placeholder="Selecione a construtora" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {construtoras.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="text-xs">
                      {c.nome} {c.statusComercial === 'suspenso' ? '(Suspensa)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Número do Contrato *</Label>
              <Input
                value={numeroContrato}
                onChange={(e) => setNumeroContrato(e.target.value)}
                placeholder="Ex: CT-2026/042-AG"
                className="h-10 text-xs font-mono font-bold"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Status do Contrato *</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as StatusContrato)}>
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ativo" className="text-xs">
                    Ativo (Acesso Liberado à Construtora)
                  </SelectItem>
                  <SelectItem value="encerrado" className="text-xs">
                    Encerrado (Acesso Revogado Automaticamente)
                  </SelectItem>
                  <SelectItem value="suspenso" className="text-xs">
                    Suspenso
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-bold text-slate-700">
                Título / Objeto do Contrato *
              </Label>
              <Input
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex: Locação de Grua Torre 45m e Manutenção Preventiva Mensal"
                className="h-10 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Data de Início da Vigência *
              </Label>
              <Input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="h-10 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">
                Término Previsto / Vigência
              </Label>
              <Input
                type="date"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                className="h-10 text-xs"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-bold text-slate-700">
                Escopo de Serviço Contratado
              </Label>
              <Textarea
                value={escopoServico}
                onChange={(e) => setEscopoServico(e.target.value)}
                placeholder="Descreva equipamentos inclusos, periodicidade de preventiva, plantão 24h, regras de desmontagem..."
                className="text-xs min-h-[70px]"
              />
            </div>
          </div>

          {/* ARQUIVO DO CONTRATO ASSINADO (PDF) */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-700">
              Arquivo do Contrato Assinado (PDF) *
            </Label>
            <div
              onClick={() => fileContratoRef.current?.click()}
              className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:border-[#004A99] bg-slate-50 transition-colors"
            >
              <input
                ref={fileContratoRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                className="hidden"
                onChange={handleContratoFileChange}
              />
              {arquivoContrato ? (
                <div className="flex items-center justify-center gap-2 text-emerald-700 font-bold text-xs">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>{arquivoContrato.name} (clique para substituir)</span>
                </div>
              ) : arquivoContratoUrl ? (
                <div className="flex items-center justify-center gap-2 text-slate-700 font-bold text-xs">
                  <FileCheck className="w-5 h-5 text-[#004A99] shrink-0" />
                  <span>
                    {arquivoContratoNome || 'Contrato assinado anexado'} (clique para substituir)
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-1 text-slate-600">
                  <UploadCloud className="w-6 h-6 text-[#004A99]" />
                  <p className="text-xs font-bold">
                    Clique para selecionar o PDF do contrato assinado
                  </p>
                  <p className="text-[11px] text-slate-400">
                    PDF com assinaturas digitais ou físicas
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* SEÇÃO DE TERMOS ADITIVOS */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Termos Aditivos ({aditivos.length})
                </h4>
                <p className="text-[11px] text-slate-500">
                  Prorrogações de prazo, acréscimo de altura, novas gruas ou reajustes
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalNovoAditivoAberto(true)}
                className="h-8 text-xs font-bold text-[#004A99] border-[#004A99]/30"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Novo Aditivo
              </Button>
            </div>

            {aditivos.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-1">
                Nenhum aditivo anexado a este contrato.
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {aditivos.map((adit) => (
                  <div
                    key={adit.id}
                    className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between text-xs gap-2"
                  >
                    <div className="truncate min-w-0">
                      <p className="font-bold text-slate-900 truncate">{adit.titulo}</p>
                      <p className="text-[11px] text-slate-500">
                        Data: {new Date(adit.data).toLocaleDateString('pt-BR')} · Arquivo:{' '}
                        {adit.nomeArquivo}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <a
                        href={adit.arquivoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-bold text-[#004A99] hover:underline px-2"
                      >
                        Ver PDF
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoverAditivo(adit.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded"
                        title="Remover aditivo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              disabled={salvando}
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={salvando}
              className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs"
            >
              {salvando && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
              {contratoEditando ? 'Salvar Contrato' : 'Cadastrar Contrato'}
            </Button>
          </DialogFooter>
        </form>

        {/* SUBMODAL NOVO ADITIVO */}
        {modalNovoAditivoAberto && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="font-bold text-sm text-[#004A99]">Novo Termo Aditivo</h4>
                <button
                  type="button"
                  onClick={() => setModalNovoAditivoAberto(false)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">
                    Título / Objeto do Aditivo *
                  </Label>
                  <Input
                    value={novoAditivoTitulo}
                    onChange={(e) => setNovoAditivoTitulo(e.target.value)}
                    placeholder="Ex: 1º Termo Aditivo - Elevação e Extensão de Prazo"
                    className="h-8 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Data de Assinatura *</Label>
                  <Input
                    type="date"
                    value={novoAditivoData}
                    onChange={(e) => setNovoAditivoData(e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>

                <div
                  onClick={() => fileAditivoRef.current?.click()}
                  className="border border-dashed border-slate-300 rounded-lg p-3 text-center cursor-pointer hover:border-[#004A99] bg-slate-50"
                >
                  <input
                    ref={fileAditivoRef}
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setNovoAditivoArquivo(e.target.files[0])
                      }
                    }}
                  />
                  {novoAditivoArquivo ? (
                    <p className="text-xs font-bold text-emerald-700 truncate">
                      ✓ {novoAditivoArquivo.name}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-600">Clique para anexar o PDF do Aditivo *</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModalNovoAditivoAberto(false)}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={salvandoAditivo}
                  onClick={handleAdicionarAditivo}
                  className="bg-[#004A99] text-white font-bold text-xs"
                >
                  {salvandoAditivo && <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />}
                  Anexar Aditivo
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
