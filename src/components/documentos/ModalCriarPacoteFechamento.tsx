import { useState } from 'react'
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
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DocumentoEmpresa,
  TecnicoPerfil,
  PacoteFechamento,
  ItemManifestoPacote,
} from '@/types/documentosContratos'
import {
  validarEscalacaoTecnico,
  salvarPacoteFechamento,
  registrarAuditoriaAcesso,
} from '@/services/documentosContratosService'
import {
  Package,
  FileText,
  UserCheck,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Building2,
  Calendar,
} from 'lucide-react'

interface ModalCriarPacoteFechamentoProps {
  aberto: boolean
  onClose: () => void
  onSalvo: (pacote: PacoteFechamento) => void
  construtoras: { id: string; nome: string }[]
  contratos: {
    id: string
    numeroContrato: string
    construtoraId: string
    titulo: string
    arquivoAssinadoUrl?: string
  }[]
  obras: { id: string; nome: string; construtoraId?: string }[]
  documentosEmpresa: DocumentoEmpresa[]
  tecnicos: TecnicoPerfil[]
}

export function ModalCriarPacoteFechamento({
  aberto,
  onClose,
  onSalvo,
  construtoras,
  contratos,
  obras,
  documentosEmpresa,
  tecnicos,
}: ModalCriarPacoteFechamentoProps) {
  const [construtoraId, setConstrutoraId] = useState<string>('')
  const [contratoId, setContratoId] = useState<string>('')
  const [obraId, setObraId] = useState<string>('')
  const [titulo, setTitulo] = useState<string>('')
  const [descricao, setDescricao] = useState<string>('')

  // Seleções de documentos e técnicos
  const [docsSelecionados, setDocsSelecionados] = useState<string[]>([])
  const [tecsSelecionados, setTecsSelecionados] = useState<string[]>([])
  const [salvando, setSalvando] = useState(false)

  // Documentos atuais da empresa (apenas versões ativas)
  const docsAtuais = documentosEmpresa.filter(
    (d) => d.versaoAtual !== false && d.status !== 'arquivado',
  )

  // Ao trocar construtora, pré-seleciona primeiro contrato ou obra correspondente
  const handleConstrutoraChange = (cid: string) => {
    setConstrutoraId(cid)
    const construtora = construtoras.find((c) => c.id === cid)
    const cContrato = contratos.find((ct) => ct.construtoraId === cid)
    const cObra = obras.find((ob) => ob.construtoraId === cid)

    if (cContrato) setContratoId(cContrato.id)
    else setContratoId('')

    if (cObra) setObraId(cObra.id)
    else setObraId('')

    if (construtora) {
      setTitulo(`Pacote de Fechamento - ${construtora.nome}`)
      setDescricao(`Dossiê documental para liberação de acesso e início de operação na obra.`)
    }

    // Marca por padrão todos os documentos corporativos vigentes
    setDocsSelecionados(docsAtuais.map((d) => d.id))
  }

  // Toggle documento
  const toggleDoc = (id: string) => {
    setDocsSelecionados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  // Toggle técnico
  const toggleTec = (id: string) => {
    setTecsSelecionados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  // Selecionar todos os técnicos válidos
  const handleSelecionarTodosTecs = () => {
    if (tecsSelecionados.length === tecnicos.length) {
      setTecsSelecionados([])
    } else {
      setTecsSelecionados(tecnicos.map((t) => t.id))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!construtoraId) {
      alert('Selecione a Construtora Cliente para o pacote.')
      return
    }

    if (docsSelecionados.length === 0 && tecsSelecionados.length === 0) {
      alert('Selecione ao menos um documento corporativo ou um técnico escalado.')
      return
    }

    setSalvando(true)
    try {
      const construtora = construtoras.find((c) => c.id === construtoraId)
      const contrato = contratos.find((ct) => ct.id === contratoId)
      const obra = obras.find((ob) => ob.id === obraId)

      // Monta itens do manifesto
      const itensManifesto: ItemManifestoPacote[] = []

      // 1. Contrato (se houver)
      if (contrato && contrato.arquivoAssinadoUrl) {
        itensManifesto.push({
          tipo: 'contrato',
          id: contrato.id,
          titulo: contrato.titulo || `Contrato ${contrato.numeroContrato}`,
          categoriaOuCurso: 'Instrumento Contratual',
          referencia: construtora?.nome || 'Contrato Vigente',
          dataValidade: null,
          versao: 1,
          arquivoUrl: contrato.arquivoAssinadoUrl,
          nomeArquivo: `Contrato_${contrato.numeroContrato}.pdf`,
        })
      }

      // 2. Documentos corporativos da AltGruas
      for (const dId of docsSelecionados) {
        const doc = docsAtuais.find((d) => d.id === dId)
        if (doc) {
          itensManifesto.push({
            tipo: 'documento_empresa',
            id: doc.id,
            titulo: doc.nome,
            categoriaOuCurso: doc.categoria,
            referencia: 'AltGruas Equipamentos',
            dataValidade: doc.dataVencimento,
            versao: doc.versao || 1,
            arquivoUrl: doc.arquivoUrl,
            nomeArquivo: doc.nomeArquivo,
          })
        }
      }

      // 3. Certificados dos técnicos escalados
      const certsIds: string[] = []
      for (const tId of tecsSelecionados) {
        const tec = tecnicos.find((t) => t.id === tId)
        if (tec && tec.certificados) {
          for (const cert of tec.certificados) {
            certsIds.push(cert.id)
            itensManifesto.push({
              tipo: 'certificado_tecnico',
              id: cert.id,
              titulo: cert.curso,
              categoriaOuCurso: cert.tipoNr || 'Certificado / Qualificação',
              referencia: `Técnico: ${tec.nomeCompleto}`,
              dataValidade: cert.dataValidade,
              versao: 1,
              arquivoUrl: cert.arquivoUrl,
              nomeArquivo: cert.nomeArquivo,
            })
          }
        }
      }

      const codigoGerado = `PAC-${Date.now().toString().slice(-6)}`

      const payload: Partial<PacoteFechamento> = {
        titulo: titulo || `Pacote de Fechamento - ${construtora?.nome || 'Cliente'}`,
        codigo: codigoGerado,
        construtoraId,
        contratoId: contratoId || null,
        obraId: obraId || null,
        status: 'pronto',
        descricao,
        documentosEmpresaIds: docsSelecionados,
        tecnicosIds: tecsSelecionados,
        certificadosIds: certsIds,
        itensManifesto,
        versaoPacote: 1,
      }

      const { data, error } = await salvarPacoteFechamento(payload)
      if (error || !data) {
        alert('Erro ao salvar pacote de fechamento.')
        return
      }

      // Registra auditoria
      await registrarAuditoriaAcesso({
        construtoraId,
        construtoraNome: construtora?.nome || '',
        tipoDocumento: 'pacote_fechamento',
        documentoId: data.id,
        documentoNome: data.titulo,
        acao: 'gerou_pacote',
      })

      onSalvo(data)
      onClose()
    } catch (err) {
      console.error('Falha ao gerar pacote:', err)
      alert('Erro inesperado ao criar pacote.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#002B49] text-lg font-bold">
            <Package className="w-5 h-5 text-[#EA6A1E]" />
            Novo Pacote de Fechamento de Contrato & Liberação de Obra
          </DialogTitle>
          <DialogDescription className="text-slate-600 text-xs">
            Monte o conjunto oficial contendo documentos da empresa + certificados dos técnicos que
            atuarão na obra, pronto para envio ao cliente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Destinatário e Obra */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
            <div className="space-y-1 sm:col-span-1">
              <Label htmlFor="construtora" className="text-xs font-semibold">
                Construtora Cliente *
              </Label>
              <Select value={construtoraId} onValueChange={handleConstrutoraChange} required>
                <SelectTrigger id="construtora">
                  <SelectValue placeholder="Selecione a empresa" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {construtoras.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1 sm:col-span-1">
              <Label htmlFor="contrato" className="text-xs font-semibold">
                Contrato Vinculado
              </Label>
              <Select value={contratoId} onValueChange={setContratoId}>
                <SelectTrigger id="contrato">
                  <SelectValue placeholder="Opcional / Geral" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Sem contrato específico</SelectItem>
                  {contratos
                    .filter((ct) => !construtoraId || ct.construtoraId === construtoraId)
                    .map((ct) => (
                      <SelectItem key={ct.id} value={ct.id}>
                        {ct.numeroContrato} - {ct.titulo}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1 sm:col-span-1">
              <Label htmlFor="obra" className="text-xs font-semibold">
                Obra / Canteiro Alvo
              </Label>
              <Select value={obraId} onValueChange={setObraId}>
                <SelectTrigger id="obra">
                  <SelectValue placeholder="Todas as obras" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas as obras / Geral</SelectItem>
                  {obras
                    .filter(
                      (ob) =>
                        !construtoraId || !ob.construtoraId || ob.construtoraId === construtoraId,
                    )
                    .map((ob) => (
                      <SelectItem key={ob.id} value={ob.id}>
                        {ob.nome}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Título e Descrição */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="titulo" className="text-xs">
                Título do Pacote *
              </Label>
              <Input
                id="titulo"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex: Dossiê Fechamento - Obra Horizonte Torre A"
                required
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="descricao" className="text-xs">
                Finalidade / Observações de Envio
              </Label>
              <Textarea
                id="descricao"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Ex: Atendimento às exigências do SESMT para liberação da montagem no dia 25."
                rows={2}
              />
            </div>
          </div>

          {/* Seleção 1: Documentos Corporativos da Empresa */}
          <div className="border border-slate-200 rounded-lg p-3 space-y-2 bg-white">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#002B49]" />
                <span className="font-semibold text-xs text-slate-800">
                  1. Documentos Corporativos da AltGruas ({docsSelecionados.length} de{' '}
                  {docsAtuais.length} selecionados)
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-[#002B49] font-semibold"
                onClick={() => {
                  if (docsSelecionados.length === docsAtuais.length) setDocsSelecionados([])
                  else setDocsSelecionados(docsAtuais.map((d) => d.id))
                }}
              >
                {docsSelecionados.length === docsAtuais.length
                  ? 'Desmarcar todos'
                  : 'Marcar todos vigentes'}
              </Button>
            </div>

            {docsAtuais.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Nenhum documento corporativo cadastrado ainda. Cadastre primeiro na aba "Documentos
                da Empresa".
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {docsAtuais.map((doc) => {
                  const check = docsSelecionados.includes(doc.id)
                  const semVal = doc.semValidade || !doc.dataVencimento
                  return (
                    <div
                      key={doc.id}
                      onClick={() => toggleDoc(doc.id)}
                      className={`flex items-start gap-2.5 p-2 rounded border cursor-pointer transition-colors text-xs ${
                        check
                          ? 'border-[#002B49]/60 bg-blue-50/50'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <Checkbox
                        checked={check}
                        onCheckedChange={() => toggleDoc(doc.id)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-slate-800 truncate">{doc.nome}</div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                          <span className="font-mono text-[#002B49] font-bold">
                            v{doc.versao || 1}
                          </span>
                          <span>•</span>
                          <span>{doc.categoria}</span>
                          <span>•</span>
                          <span
                            className={doc.status === 'vencido' ? 'text-red-600 font-bold' : ''}
                          >
                            {semVal
                              ? 'Vigente'
                              : `Validade: ${new Date(doc.dataVencimento!).toLocaleDateString('pt-BR')}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Seleção 2: Técnicos Escalados e Validação de Certificados */}
          <div className="border border-slate-200 rounded-lg p-3 space-y-2 bg-white">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold text-xs text-slate-800">
                  2. Técnicos Escalados para a Obra ({tecsSelecionados.length} de {tecnicos.length})
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-[#002B49] font-semibold"
                onClick={handleSelecionarTodosTecs}
              >
                {tecsSelecionados.length === tecnicos.length
                  ? 'Desmarcar todos'
                  : 'Selecionar todos'}
              </Button>
            </div>

            {tecnicos.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">Nenhum técnico cadastrado na equipe.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                {tecnicos.map((tec) => {
                  const check = tecsSelecionados.includes(tec.id)
                  const validacao = validarEscalacaoTecnico(tec)
                  const totalCerts = tec.certificados?.length || 0

                  return (
                    <div
                      key={tec.id}
                      onClick={() => toggleTec(tec.id)}
                      className={`flex items-start gap-2.5 p-2 rounded border cursor-pointer transition-colors text-xs ${
                        !validacao.apto
                          ? 'border-red-300 bg-red-50/40'
                          : check
                            ? 'border-emerald-500/70 bg-emerald-50/50'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <Checkbox
                        checked={check}
                        onCheckedChange={() => toggleTec(tec.id)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-slate-800 truncate">
                            {tec.nomeCompleto}
                          </span>
                          {!validacao.apto ? (
                            <Badge variant="destructive" className="text-[9px] px-1.5 py-0 h-4">
                              Cert. Vencido
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 text-[9px] px-1.5 py-0 h-4 border-emerald-300">
                              Apto ({totalCerts} certs)
                            </Badge>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 capitalize">{tec.funcao}</div>

                        {!validacao.apto && (
                          <div className="flex items-start gap-1 text-[10px] text-red-700 mt-1 bg-red-100/60 p-1 rounded">
                            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{validacao.motivoBloqueio}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={salvando}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-[#002B49] hover:bg-[#072433] text-white font-bold"
              disabled={salvando}
            >
              {salvando ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Gerando Pacote de Fechamento...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Consolidar Pacote
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
