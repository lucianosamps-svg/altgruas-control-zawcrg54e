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
  Award,
} from 'lucide-react'
import {
  TecnicoPerfil,
  TecnicoCertificado,
  FuncaoTecnico,
  StatusTecnico,
  FUNCOES_TECNICO,
} from '@/types/documentosContratos'
import {
  uploadDocumentoContrato,
  salvarTecnicoPerfil,
  salvarTecnicoCertificado,
  excluirTecnicoCertificado,
} from '@/services/documentosContratosService'
import { toast } from 'sonner'

interface ModalTecnicoPerfilProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSalvo: (tec: TecnicoPerfil) => void
  tecnicoEditando?: TecnicoPerfil | null
}

export function ModalTecnicoPerfil({
  open,
  onOpenChange,
  onSalvo,
  tecnicoEditando,
}: ModalTecnicoPerfilProps) {
  const fotoInputRef = useRef<HTMLInputElement>(null)
  const certFileInputRef = useRef<HTMLInputElement>(null)
  const [salvando, setSalvando] = useState(false)

  // Dados do técnico
  const [nomeCompleto, setNomeCompleto] = useState('')
  const [funcao, setFuncao] = useState<FuncaoTecnico>('mecânico de manutenção')
  const [experienciaTempo, setExperienciaTempo] = useState('')
  const [curriculoResumido, setCurriculoResumido] = useState('')
  const [fotoUrl, setFotoUrl] = useState('')
  const [status, setStatus] = useState<StatusTecnico>('ativo')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [fotoArquivo, setFotoArquivo] = useState<File | null>(null)

  // Certificados já vinculados ou adicionados
  const [certificados, setCertificados] = useState<TecnicoCertificado[]>([])

  // Estado para adicionar um novo certificado
  const [modalNovoCertAberto, setModalNovoCertAberto] = useState(false)
  const [novoCertCurso, setNovoCertCurso] = useState('')
  const [novoCertTipoNr, setNovoCertTipoNr] = useState('NR-35')
  const [novoCertCarga, setNovoCertCarga] = useState('16h')
  const [novoCertInstituicao, setNovoCertInstituicao] = useState('')
  const [novoCertEmissao, setNovoCertEmissao] = useState(new Date().toISOString().split('T')[0])
  const [novoCertValidade, setNovoCertValidade] = useState('')
  const [novoCertArquivo, setNovoCertArquivo] = useState<File | null>(null)
  const [salvandoCert, setSalvandoCert] = useState(false)

  useEffect(() => {
    if (open) {
      if (tecnicoEditando) {
        setNomeCompleto(tecnicoEditando.nomeCompleto || '')
        setFuncao(tecnicoEditando.funcao || 'mecânico de manutenção')
        setExperienciaTempo(tecnicoEditando.experienciaTempo || '')
        setCurriculoResumido(tecnicoEditando.curriculoResumido || '')
        setFotoUrl(tecnicoEditando.fotoUrl || '')
        setStatus(tecnicoEditando.status || 'ativo')
        setTelefone(tecnicoEditando.telefone || '')
        setEmail(tecnicoEditando.email || '')
        setCertificados(tecnicoEditando.certificados || [])
      } else {
        setNomeCompleto('')
        setFuncao('mecânico de manutenção')
        setExperienciaTempo('3 anos de experiência')
        setCurriculoResumido('')
        setFotoUrl('')
        setStatus('ativo')
        setTelefone('')
        setEmail('')
        setCertificados([])
      }
      setFotoArquivo(null)
      setModalNovoCertAberto(false)
    }
  }, [open, tecnicoEditando])

  const handleFotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setFotoArquivo(file)
      setFotoUrl(URL.createObjectURL(file))
    }
  }

  const handleCertFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setNovoCertArquivo(file)
      if (!novoCertCurso) {
        setNovoCertCurso(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '))
      }
    }
  }

  const handleAdicionarCertificadoTemp = async () => {
    if (!novoCertCurso.trim()) {
      toast.error('Informe o nome do curso / treinamento')
      return
    }
    if (!novoCertEmissao) {
      toast.error('Informe a data de emissão')
      return
    }
    if (!novoCertArquivo) {
      toast.error('Selecione o arquivo do certificado (PDF ou imagem)')
      return
    }

    setSalvandoCert(true)
    try {
      const uploadRes = await uploadDocumentoContrato(novoCertArquivo, 'certificados')
      const novoCert: TecnicoCertificado = {
        id: `cert-${Date.now()}`,
        tecnicoId: tecnicoEditando?.id || '',
        curso: novoCertCurso.trim(),
        tipoNr: novoCertTipoNr,
        cargaHoraria: novoCertCarga,
        instituicao: novoCertInstituicao.trim(),
        dataEmissao: novoCertEmissao,
        dataValidade: novoCertValidade || null,
        arquivoUrl: uploadRes.url,
        nomeArquivo: uploadRes.nomeArquivo,
      }

      // Se o técnico já existe no banco, salva logo no Supabase
      if (tecnicoEditando?.id) {
        const { data: certSalvo, error: errCert } = await salvarTecnicoCertificado(novoCert)
        if (!errCert && certSalvo) {
          setCertificados((prev) => [...prev, certSalvo])
          toast.success('Certificado adicionado com sucesso!')
        }
      } else {
        // Se é um técnico novo, mantém na lista local para salvar junto
        setCertificados((prev) => [...prev, novoCert])
        toast.success('Certificado anexado!')
      }

      // Limpar formulário de cert
      setNovoCertCurso('')
      setNovoCertInstituicao('')
      setNovoCertValidade('')
      setNovoCertArquivo(null)
      setModalNovoCertAberto(false)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao processar certificado')
    } finally {
      setSalvandoCert(false)
    }
  }

  const handleRemoverCertificado = async (certId: string) => {
    if (certId.startsWith('cert-')) {
      setCertificados((prev) => prev.filter((c) => c.id !== certId))
      return
    }
    const ok = await excluirTecnicoCertificado(certId)
    if (ok) {
      setCertificados((prev) => prev.filter((c) => c.id !== certId))
      toast.success('Certificado excluído!')
    } else {
      toast.error('Falha ao remover certificado')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nomeCompleto.trim()) {
      toast.error('Informe o nome completo do técnico')
      return
    }

    setSalvando(true)
    try {
      let finalFotoUrl = fotoUrl
      if (fotoArquivo) {
        const uploadFoto = await uploadDocumentoContrato(fotoArquivo, 'fotos_tecnicos')
        finalFotoUrl = uploadFoto.url
      }

      const { data: tecSalvo, error: errTec } = await salvarTecnicoPerfil({
        id: tecnicoEditando?.id,
        nomeCompleto: nomeCompleto.trim(),
        funcao,
        experienciaTempo: experienciaTempo.trim(),
        curriculoResumido: curriculoResumido.trim(),
        fotoUrl: finalFotoUrl,
        status,
        telefone: telefone.trim(),
        email: email.trim(),
        userId: tecnicoEditando?.userId || null,
        certificados,
      })

      if (errTec || !tecSalvo) {
        toast.error('Erro ao salvar técnico no banco de dados')
        return
      }

      // Se tinha certificados pendentes criados antes de ter o id do técnico:
      for (const c of certificados) {
        if (c.id.startsWith('cert-')) {
          await salvarTecnicoCertificado({
            ...c,
            id: undefined,
            tecnicoId: tecSalvo.id,
          })
        }
      }

      toast.success(
        tecnicoEditando
          ? 'Perfil do técnico atualizado com sucesso!'
          : 'Novo técnico cadastrado com sucesso!',
      )
      onSalvo(tecSalvo)
      onOpenChange(false)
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
            {tecnicoEditando ? 'Editar Perfil do Profissional' : 'Cadastrar Técnico da AltGruas'}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Cadastre foto, currículo resumido, certificados NR e validade para auditoria das
            construtoras.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Foto e Dados Básicos */}
          <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="relative group shrink-0">
              <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-200 border-2 border-[#004A99]/20 flex items-center justify-center">
                {fotoUrl ? (
                  <img src={fotoUrl} alt="Foto do Técnico" className="w-full h-full object-cover" />
                ) : (
                  <UploadCloud className="w-8 h-8 text-slate-400" />
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fotoInputRef.current?.click()}
                className="mt-2 text-[11px] h-7 px-2 w-full font-bold"
              >
                {fotoUrl ? 'Alterar foto' : 'Enviar foto'}
              </Button>
              <input
                ref={fotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFotoChange}
              />
            </div>

            <div className="flex-1 space-y-3 w-full">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs font-bold text-slate-700">Nome Completo *</Label>
                  <Input
                    value={nomeCompleto}
                    onChange={(e) => setNomeCompleto(e.target.value)}
                    placeholder="Ex: Carlos Roberto Mendes"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Função Principal *</Label>
                  <Select value={funcao} onValueChange={(v) => setFuncao(v as FuncaoTecnico)}>
                    <SelectTrigger className="h-9 text-xs capitalize">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {FUNCOES_TECNICO.map((f) => (
                        <SelectItem key={f} value={f} className="text-xs capitalize">
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Status Operacional *</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as StatusTecnico)}>
                    <SelectTrigger className="h-9 text-xs capitalize">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativo" className="text-xs">
                        Ativo em Operação
                      </SelectItem>
                      <SelectItem value="em_formacao" className="text-xs">
                        Em Formação / Treinamento
                      </SelectItem>
                      <SelectItem value="inativo" className="text-xs">
                        Inativo / Desligado
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Tempo de Experiência</Label>
              <Input
                value={experienciaTempo}
                onChange={(e) => setExperienciaTempo(e.target.value)}
                placeholder="Ex: 8 anos de experiência"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Telefone / WhatsApp</Label>
              <Input
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(47) 99999-0000"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">E-mail Profissional</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tecnico@altgruas.com.br"
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">
              Currículo Resumido / Qualificações
            </Label>
            <Textarea
              value={curriculoResumido}
              onChange={(e) => setCurriculoResumido(e.target.value)}
              placeholder="Descreva formações técnicas, histórico em montagem/operação de gruas, cursos industriais..."
              className="text-xs min-h-[70px]"
            />
          </div>

          {/* SEÇÃO DE CERTIFICADOS VINCULADOS */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#F48024]" />
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Certificados & Treinamentos ({certificados.length})
                </h4>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalNovoCertAberto(true)}
                className="h-8 text-xs font-bold text-[#004A99] border-[#004A99]/30"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Anexar Certificado
              </Button>
            </div>

            {certificados.length === 0 ? (
              <p className="text-xs text-slate-500 italic py-2">
                Nenhum certificado registrado ainda. Clique acima para anexar NR-11, NR-35, NR-18,
                etc.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {certificados.map((cert) => {
                  const vencido = cert.dataValidade && new Date(cert.dataValidade) < new Date()
                  return (
                    <div
                      key={cert.id}
                      className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between text-xs gap-2"
                    >
                      <div className="truncate min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 truncate">{cert.curso}</span>
                          {cert.tipoNr && (
                            <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 text-[10px] font-bold rounded">
                              {cert.tipoNr}
                            </span>
                          )}
                          {vencido && (
                            <span className="px-1.5 py-0.2 bg-rose-100 text-rose-800 text-[10px] font-bold rounded">
                              Vencido
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          Emissão: {new Date(cert.dataEmissao).toLocaleDateString('pt-BR')}{' '}
                          {cert.dataValidade &&
                            `· Vencimento: ${new Date(cert.dataValidade).toLocaleDateString('pt-BR')}`}{' '}
                          {cert.cargaHoraria && `· Carga: ${cert.cargaHoraria}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={cert.arquivoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-bold text-[#004A99] hover:underline px-2 py-1"
                        >
                          Ver PDF
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoverCertificado(cert.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          title="Remover certificado"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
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
              {tecnicoEditando ? 'Salvar Perfil' : 'Cadastrar Técnico'}
            </Button>
          </DialogFooter>
        </form>

        {/* SUBMODAL PARA ADICIONAR CERTIFICADO */}
        {modalNovoCertAberto && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="font-bold text-sm text-[#004A99] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#F48024]" /> Anexar Novo Certificado
                </h4>
                <button
                  type="button"
                  onClick={() => setModalNovoCertAberto(false)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">
                    Nome do Curso / Habilitação *
                  </Label>
                  <Input
                    value={novoCertCurso}
                    onChange={(e) => setNovoCertCurso(e.target.value)}
                    placeholder="Ex: NR-35 Trabalho em Altura e Resgate"
                    className="h-8 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">
                      Norma Regulamentadora
                    </Label>
                    <Select value={novoCertTipoNr} onValueChange={setNovoCertTipoNr}>
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NR-11" className="text-xs">
                          NR-11 (Gruas / Guindastes)
                        </SelectItem>
                        <SelectItem value="NR-35" className="text-xs">
                          NR-35 (Altura)
                        </SelectItem>
                        <SelectItem value="NR-18" className="text-xs">
                          NR-18 (Construção)
                        </SelectItem>
                        <SelectItem value="NR-10" className="text-xs">
                          NR-10 (Elétrica)
                        </SelectItem>
                        <SelectItem value="NR-12" className="text-xs">
                          NR-12 (Máquinas)
                        </SelectItem>
                        <SelectItem value="Outro" className="text-xs">
                          Outro Treinamento
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">Carga Horária</Label>
                    <Input
                      value={novoCertCarga}
                      onChange={(e) => setNovoCertCarga(e.target.value)}
                      placeholder="Ex: 16h, 40h"
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-700">Instituição Emissora</Label>
                  <Input
                    value={novoCertInstituicao}
                    onChange={(e) => setNovoCertInstituicao(e.target.value)}
                    placeholder="Ex: SENAI, NeRo Treinamentos"
                    className="h-8 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">Data de Emissão *</Label>
                    <Input
                      type="date"
                      value={novoCertEmissao}
                      onChange={(e) => setNovoCertEmissao(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-700">Data de Validade</Label>
                    <Input
                      type="date"
                      value={novoCertValidade}
                      onChange={(e) => setNovoCertValidade(e.target.value)}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                {/* Upload do Certificado */}
                <div
                  onClick={() => certFileInputRef.current?.click()}
                  className="border border-dashed border-slate-300 rounded-lg p-3 text-center cursor-pointer hover:border-[#004A99] bg-slate-50"
                >
                  <input
                    ref={certFileInputRef}
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={handleCertFileChange}
                  />
                  {novoCertArquivo ? (
                    <p className="text-xs font-bold text-emerald-700 truncate">
                      ✓ {novoCertArquivo.name}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-600">
                      Clique para anexar o PDF ou imagem do Certificado *
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModalNovoCertAberto(false)}
                  className="text-xs"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={salvandoCert}
                  onClick={handleAdicionarCertificadoTemp}
                  className="bg-[#004A99] text-white font-bold text-xs"
                >
                  {salvandoCert && <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />}
                  Salvar Certificado
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
