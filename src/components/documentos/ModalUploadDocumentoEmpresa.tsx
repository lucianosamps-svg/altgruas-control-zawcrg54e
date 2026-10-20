import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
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
import { Switch } from '@/components/ui/switch'
import {
  CATEGORIAS_DOCUMENTOS_EMPRESA,
  CATEGORIAS_SEM_VALIDADE_PADRAO,
  CategoriaDocumentoEmpresa,
  DocumentoEmpresa,
} from '@/types/documentosContratos'
import { uploadDocumentoContrato } from '@/services/documentosContratosService'
import { UploadCloud, FileText, Loader2, History, AlertTriangle } from 'lucide-react'

interface ModalUploadDocumentoEmpresaProps {
  aberto: boolean
  onClose: () => void
  onSalvo: (doc: Partial<DocumentoEmpresa>, substituirDocumentoId?: string) => void
  documentoSubstituindo?: DocumentoEmpresa | null
}

export function ModalUploadDocumentoEmpresa({
  aberto,
  onClose,
  onSalvo,
  documentoSubstituindo,
}: ModalUploadDocumentoEmpresaProps) {
  const [nome, setNome] = useState('')
  const [categoria, setCategoria] = useState<CategoriaDocumentoEmpresa>('CNPJ')
  const [descricao, setDescricao] = useState('')
  const [dataEmissao, setDataEmissao] = useState(new Date().toISOString().split('T')[0])
  const [dataVencimento, setDataVencimento] = useState('')
  const [semValidade, setSemValidade] = useState(false)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [arrastando, setArrastando] = useState(false)

  const isNovaVersao = Boolean(documentoSubstituindo)

  useEffect(() => {
    if (documentoSubstituindo) {
      setNome(documentoSubstituindo.nome)
      setCategoria(documentoSubstituindo.categoria)
      setDescricao(documentoSubstituindo.descricao || '')
      setDataEmissao(new Date().toISOString().split('T')[0])
      setDataVencimento('')
      setSemValidade(Boolean(documentoSubstituindo.semValidade))
    } else {
      setNome('')
      setCategoria('CNPJ')
      setDescricao('')
      setDataEmissao(new Date().toISOString().split('T')[0])
      setDataVencimento('')
      setSemValidade(true) // CNPJ padrão sem validade
    }
    setArquivo(null)
  }, [documentoSubstituindo, aberto])

  // Ajusta sem validade automaticamente conforme categoria
  const handleCategoriaChange = (cat: CategoriaDocumentoEmpresa) => {
    setCategoria(cat)
    if (CATEGORIAS_SEM_VALIDADE_PADRAO.includes(cat)) {
      setSemValidade(true)
      setDataVencimento('')
    } else {
      setSemValidade(false)
    }
    if (!nome || CATEGORIAS_DOCUMENTOS_EMPRESA.includes(nome as any)) {
      setNome(cat)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setArquivo(file)
      if (!nome) {
        const nomeLimpo = file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ')
        setNome(nomeLimpo)
      }
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setArrastando(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0]
      setArquivo(file)
      if (!nome) {
        const nomeLimpo = file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ')
        setNome(nomeLimpo)
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!arquivo) {
      alert('Selecione ou arraste um arquivo PDF para upload.')
      return
    }

    if (!semValidade && !dataVencimento) {
      alert(
        'Informe a data de vencimento ou marque a opção "Documento sem data de validade (vigente)".',
      )
      return
    }

    setEnviando(true)
    try {
      const { url, nomeArquivo, error } = await uploadDocumentoContrato(
        arquivo,
        'documentos_empresa',
      )
      if (error) {
        console.warn('Upload com erro de storage, usando URL local:', error)
      }

      onSalvo(
        {
          nome: nome || categoria,
          categoria,
          descricao,
          dataEmissao,
          dataVencimento: semValidade ? null : dataVencimento,
          semValidade,
          arquivoUrl: url,
          nomeArquivo: nomeArquivo || arquivo.name,
          tamanho: `${(arquivo.size / (1024 * 1024)).toFixed(2)} MB`,
        },
        documentoSubstituindo ? documentoSubstituindo.id : undefined,
      )
      onClose()
    } catch (err) {
      console.error('Falha no upload:', err)
      alert('Não foi possível enviar o documento. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#002B49] text-lg font-bold">
            {isNovaVersao ? (
              <>
                <History className="w-5 h-5 text-[#EA6A1E]" />
                Substituir Documento (Versão {(documentoSubstituindo?.versao || 1) + 1})
              </>
            ) : (
              <>
                <UploadCloud className="w-5 h-5 text-[#002B49]" />
                Adicionar Documento da Empresa (Biblioteca Corporativa)
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-slate-600 text-xs">
            {isNovaVersao ? (
              <span className="text-amber-800 text-xs block bg-amber-50 p-2 rounded border border-amber-200">
                A versão anterior v{documentoSubstituindo?.versao || 1} ficará salva no histórico e
                a nova versão v{(documentoSubstituindo?.versao || 1) + 1} passará a ser enviada aos
                clientes.
              </span>
            ) : (
              'Envie certidões, registros, alvarás, apólices de seguro e documentos normativos da AltGruas.'
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Categoria */}
          <div className="space-y-1.5">
            <Label htmlFor="categoria">Categoria do Documento *</Label>
            <Select
              value={categoria}
              onValueChange={(val) => handleCategoriaChange(val as CategoriaDocumentoEmpresa)}
              disabled={isNovaVersao}
            >
              <SelectTrigger id="categoria">
                <SelectValue placeholder="Selecione a categoria" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {CATEGORIAS_DOCUMENTOS_EMPRESA.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Nome / Título */}
          <div className="space-y-1.5">
            <Label htmlFor="nome">Título / Identificação do Documento *</Label>
            <Input
              id="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex: Registro CREA da AltGruas 2026 / ART Geral"
              required
            />
          </div>

          {/* Descrição */}
          <div className="space-y-1.5">
            <Label htmlFor="descricao">Descrição / Finalidade / Órgão Emissor</Label>
            <Textarea
              id="descricao"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex: Responsável técnico Eng. Paulo Neves. Válido para montagem e ascensão."
              rows={2}
            />
          </div>

          {/* Datas e Sem Validade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="space-y-1.5">
              <Label htmlFor="dataEmissao" className="text-xs">
                Data de Emissão *
              </Label>
              <Input
                id="dataEmissao"
                type="date"
                value={dataEmissao}
                onChange={(e) => setDataEmissao(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="dataVencimento" className="text-xs">
                  Data de Validade {!semValidade && '*'}
                </Label>
              </div>
              <Input
                id="dataVencimento"
                type="date"
                value={dataVencimento}
                onChange={(e) => setDataVencimento(e.target.value)}
                disabled={semValidade}
                required={!semValidade}
                className={semValidade ? 'bg-slate-100 text-slate-400' : ''}
              />
            </div>

            <div className="sm:col-span-2 pt-1 flex items-center justify-between border-t border-slate-200">
              <div className="space-y-0.5">
                <Label htmlFor="semValidade" className="text-xs font-semibold cursor-pointer">
                  Documento sem data de validade (sempre vigente)
                </Label>
                <p className="text-[11px] text-slate-500">
                  Ex: Cartão CNPJ, Contrato Social, Contrato com Responsável Técnico.
                </p>
              </div>
              <Switch
                id="semValidade"
                checked={semValidade}
                onCheckedChange={(checked) => {
                  setSemValidade(checked)
                  if (checked) setDataVencimento('')
                }}
              />
            </div>
          </div>

          {/* Upload Dropzone */}
          <div className="space-y-1.5">
            <Label>Arquivo Digital (PDF) *</Label>
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setArrastando(true)
              }}
              onDragLeave={() => setArrastando(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-lg p-5 text-center transition-colors cursor-pointer ${
                arrastando
                  ? 'border-[#EA6A1E] bg-orange-50'
                  : arquivo
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-slate-300 hover:border-[#002B49] bg-white'
              }`}
              onClick={() => document.getElementById('input-file-doc')?.click()}
            >
              <input
                id="input-file-doc"
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={handleFileChange}
              />
              {arquivo ? (
                <div className="flex items-center justify-center gap-2 text-emerald-800">
                  <FileText className="w-6 h-6 text-emerald-600" />
                  <div className="text-left">
                    <p className="font-semibold text-sm truncate max-w-xs">{arquivo.name}</p>
                    <p className="text-xs text-emerald-600">
                      {(arquivo.size / (1024 * 1024)).toFixed(2)} MB · Arquivo pronto para upload
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <UploadCloud className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-medium text-slate-700">
                    Clique para selecionar ou arraste o PDF aqui
                  </p>
                  <p className="text-xs text-slate-500">
                    Formatos aceitos: PDF oficial digitalizado (máx. 25MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Aviso NeRo */}
          <div className="flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded border border-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              <strong>Regra NeRo:</strong> O app organiza os arquivos e alerta vencimentos com
              antecedência. A autenticidade legal permanece vinculada à certidão original expedida
              pelo órgão competente.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={enviando}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-[#002B49] hover:bg-[#072433] text-white font-bold"
              disabled={enviando}
            >
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {isNovaVersao ? 'Salvando Nova Versão...' : 'Enviando Documento...'}
                </>
              ) : isNovaVersao ? (
                'Salvar Nova Versão'
              ) : (
                'Cadastrar na Biblioteca'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
