import React, { useState, useRef } from 'react'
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
import { UploadCloud, FileText, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react'
import {
  DocumentoEmpresa,
  CATEGORIAS_DOCUMENTOS_EMPRESA,
  CategoriaDocumentoEmpresa,
} from '@/types/documentosContratos'
import {
  uploadDocumentoContrato,
  salvarDocumentoEmpresa,
} from '@/services/documentosContratosService'
import { toast } from 'sonner'

interface ModalUploadDocumentoEmpresaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSalvo: (doc: DocumentoEmpresa) => void
  documentoEditando?: DocumentoEmpresa | null
}

export function ModalUploadDocumentoEmpresa({
  open,
  onOpenChange,
  onSalvo,
  documentoEditando,
}: ModalUploadDocumentoEmpresaProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [salvando, setSalvando] = useState(false)
  const [arquivoSelecionado, setArquivoSelecionado] = useState<File | null>(null)

  const [nome, setNome] = useState(documentoEditando?.nome || '')
  const [categoria, setCategoria] = useState<CategoriaDocumentoEmpresa>(
    documentoEditando?.categoria || 'Certidão Federal',
  )
  const [descricao, setDescricao] = useState(documentoEditando?.descricao || '')
  const [dataEmissao, setDataEmissao] = useState(
    documentoEditando?.dataEmissao || new Date().toISOString().split('T')[0],
  )
  const [dataVencimento, setDataVencimento] = useState(documentoEditando?.dataVencimento || '')
  const [isDragOver, setIsDragOver] = useState(false)

  // Resetar quando abrir
  React.useEffect(() => {
    if (open) {
      setNome(documentoEditando?.nome || '')
      setCategoria(documentoEditando?.categoria || 'Certidão Federal')
      setDescricao(documentoEditando?.descricao || '')
      setDataEmissao(documentoEditando?.dataEmissao || new Date().toISOString().split('T')[0])
      setDataVencimento(documentoEditando?.dataVencimento || '')
      setArquivoSelecionado(null)
    }
  }, [open, documentoEditando])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setArquivoSelecionado(file)
      if (!nome) {
        // Sugere o nome do arquivo limpo sem extensão
        const nomeSugerido = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
        setNome(nomeSugerido)
      }
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0]
      setArquivoSelecionado(file)
      if (!nome) {
        const nomeSugerido = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ')
        setNome(nomeSugerido)
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim()) {
      toast.error('Informe o nome do documento')
      return
    }
    if (!dataEmissao) {
      toast.error('Informe a data de emissão')
      return
    }
    if (!arquivoSelecionado && !documentoEditando?.arquivoUrl) {
      toast.error('Selecione ou arraste o arquivo do documento (PDF ou imagem)')
      return
    }

    setSalvando(true)
    try {
      let url = documentoEditando?.arquivoUrl || ''
      let nomeArquivo = documentoEditando?.nomeArquivo || ''
      let tamanho = documentoEditando?.tamanho || ''

      if (arquivoSelecionado) {
        const resUpload = await uploadDocumentoContrato(arquivoSelecionado, 'documentos_empresa')
        url = resUpload.url
        nomeArquivo = resUpload.nomeArquivo
        const kb = (arquivoSelecionado.size / 1024).toFixed(0)
        tamanho = `${kb} KB`
      }

      const { data, error } = await salvarDocumentoEmpresa({
        id: documentoEditando?.id,
        nome: nome.trim(),
        categoria,
        descricao: descricao.trim(),
        dataEmissao,
        dataVencimento: dataVencimento || null,
        arquivoUrl: url,
        nomeArquivo,
        tamanho,
      })

      if (error || !data) {
        toast.error('Erro ao salvar documento no banco de dados')
      } else {
        toast.success(
          documentoEditando
            ? 'Documento atualizado com sucesso!'
            : 'Documento corporativo salvo com sucesso!',
        )
        onSalvo(data)
        onOpenChange(false)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro inesperado ao salvar documento')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-white p-6 rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-[#004A99] tracking-tight">
            {documentoEditando ? 'Editar Documento da Empresa' : 'Upload de Documento da AltGruas'}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Adicione certidões, contratos sociais, ARTs ou alvarás com alerta automático de
            vencimento (60, 30 e 7 dias).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Zona de Drop / Upload em 2 cliques */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragOver(true)
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
              isDragOver
                ? 'border-[#004A99] bg-[#004A99]/5'
                : arquivoSelecionado || documentoEditando?.arquivoUrl
                  ? 'border-emerald-400 bg-emerald-50/50'
                  : 'border-slate-300 hover:border-[#004A99] bg-slate-50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={handleFileChange}
            />

            {arquivoSelecionado ? (
              <div className="flex items-center justify-center gap-3 text-emerald-800">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div className="text-left">
                  <p className="text-xs font-bold truncate max-w-sm">{arquivoSelecionado.name}</p>
                  <p className="text-[11px] text-emerald-600">
                    {(arquivoSelecionado.size / 1024).toFixed(0)} KB · Pronto para envio (clique
                    para trocar)
                  </p>
                </div>
              </div>
            ) : documentoEditando?.arquivoUrl ? (
              <div className="flex items-center justify-center gap-3 text-slate-700">
                <FileText className="w-6 h-6 text-[#004A99] shrink-0" />
                <div className="text-left">
                  <p className="text-xs font-bold truncate max-w-sm">
                    {documentoEditando.nomeArquivo || 'Arquivo atual mantido'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Clique ou arraste um novo arquivo para substituir
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-slate-600">
                <div className="w-10 h-10 rounded-full bg-[#004A99]/10 text-[#004A99] flex items-center justify-center">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800">
                    Clique para selecionar ou arraste o arquivo aqui
                  </p>
                  <p className="text-[11px] text-slate-500">
                    PDF, PNG ou JPEG (máx. 25 MB) · Upload em 2 cliques
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-xs font-bold text-slate-700">Nome do Documento *</Label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Certidão Negativa Federal - Receita Federal"
                className="h-10 text-xs font-medium"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Categoria Corporativa *</Label>
              <Select
                value={categoria}
                onValueChange={(v) => setCategoria(v as CategoriaDocumentoEmpresa)}
              >
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {CATEGORIAS_DOCUMENTOS_EMPRESA.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-xs">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-700">Data de Emissão *</Label>
              <Input
                type="date"
                value={dataEmissao}
                onChange={(e) => setDataEmissao(e.target.value)}
                className="h-10 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-slate-700">Data de Vencimento</Label>
                <span className="text-[10px] text-slate-500">
                  Deixe vazio para documentos sem expiração
                </span>
              </div>
              <Input
                type="date"
                value={dataVencimento}
                onChange={(e) => setDataVencimento(e.target.value)}
                className="h-10 text-xs"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <Label className="text-xs font-bold text-slate-700">
                Observações / Descrição do Documento
              </Label>
              <Textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex: Renovada anualmente; cobre filiais e matriz..."
                className="text-xs min-h-[70px]"
              />
            </div>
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
              {documentoEditando ? 'Salvar Alterações' : 'Concluir Upload'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
