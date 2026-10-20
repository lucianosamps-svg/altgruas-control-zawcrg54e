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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  TecnicoPerfil,
  TecnicoCertificado,
  FuncaoTecnico,
  FUNCOES_TECNICO,
  StatusTecnico,
  TIPOS_CERTIFICADOS_TECNICO,
} from '@/types/documentosContratos'
import {
  salvarTecnicoPerfil,
  salvarTecnicoCertificado,
  excluirTecnicoCertificado,
  uploadDocumentoContrato,
} from '@/services/documentosContratosService'
import {
  User,
  Award,
  UploadCloud,
  Trash2,
  Plus,
  Loader2,
  Calendar,
  AlertTriangle,
  CheckCircle,
} from 'lucide-react'

interface ModalTecnicoPerfilProps {
  aberto: boolean
  onClose: () => void
  onSalvo: (tecnico: TecnicoPerfil) => void
  tecnico?: TecnicoPerfil | null
}

export function ModalTecnicoPerfil({ aberto, onClose, onSalvo, tecnico }: ModalTecnicoPerfilProps) {
  const [nomeCompleto, setNomeCompleto] = useState(tecnico?.nomeCompleto || '')
  const [funcao, setFuncao] = useState<FuncaoTecnico>(tecnico?.funcao || 'operador de grua')
  const [experienciaTempo, setExperienciaTempo] = useState(tecnico?.experienciaTempo || '')
  const [curriculoResumido, setCurriculoResumido] = useState(tecnico?.curriculoResumido || '')
  const [telefone, setTelefone] = useState(tecnico?.telefone || '')
  const [email, setEmail] = useState(tecnico?.email || '')
  const [status, setStatus] = useState<StatusTecnico>(tecnico?.status || 'ativo')
  const [fotoUrl, setFotoUrl] = useState(tecnico?.fotoUrl || '')
  const [certificados, setCertificados] = useState<TecnicoCertificado[]>(
    tecnico?.certificados || [],
  )

  // Estado para adicionar novo certificado
  const [novoCertTipo, setNovoCertTipo] = useState<string>(TIPOS_CERTIFICADOS_TECNICO[0])
  const [novoCertCurso, setNovoCertCurso] = useState('')
  const [novoCertCarga, setNovoCertCarga] = useState('40h')
  const [novoCertInstituicao, setNovoCertInstituicao] = useState('')
  const [novoCertEmissao, setNovoCertEmissao] = useState(new Date().toISOString().split('T')[0])
  const [novoCertValidade, setNovoCertValidade] = useState('')
  const [novoCertArquivo, setNovoCertArquivo] = useState<File | null>(null)
  const [adicionandoCert, setAdicionandoCert] = useState(false)

  const [salvando, setSalvando] = useState(false)

  const handleFotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      const { url } = await uploadDocumentoContrato(file, 'fotos_tecnicos')
      setFotoUrl(url)
    }
  }

  const handleAdicionarCertificado = async () => {
    if (!novoCertArquivo) {
      alert('Selecione o arquivo PDF do certificado.')
      return
    }

    setAdicionandoCert(true)
    try {
      const { url, nomeArquivo } = await uploadDocumentoContrato(novoCertArquivo, 'certificados')
      const novo: TecnicoCertificado = {
        id: `cert-${Date.now()}`,
        tecnicoId: tecnico?.id || '',
        curso: novoCertCurso || novoCertTipo,
        tipoNr: novoCertTipo.split(' - ')[0] || 'NR',
        cargaHoraria: novoCertCarga,
        instituicao: novoCertInstituicao || 'Instituição Homologada',
        dataEmissao: novoCertEmissao,
        dataValidade: novoCertValidade || null,
        obrigatorioEscalacao: true,
        arquivoUrl: url,
        nomeArquivo,
      }

      setCertificados((prev) => [...prev, novo])
      setNovoCertCurso('')
      setNovoCertInstituicao('')
      setNovoCertValidade('')
      setNovoCertArquivo(null)
    } catch (err) {
      console.error('Erro ao adicionar certificado:', err)
      alert('Erro ao enviar certificado.')
    } finally {
      setAdicionandoCert(false)
    }
  }

  const handleRemoverCertificado = async (certId: string) => {
    if (confirm('Deseja remover este certificado?')) {
      if (!certId.startsWith('cert-')) {
        await excluirTecnicoCertificado(certId)
      }
      setCertificados((prev) => prev.filter((c) => c.id !== certId))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)

    try {
      const payload: Partial<TecnicoPerfil> = {
        id: tecnico?.id,
        nomeCompleto,
        funcao,
        experienciaTempo,
        curriculoResumido,
        telefone,
        email,
        status,
        fotoUrl,
        certificados,
      }

      const { data, error } = await salvarTecnicoPerfil(payload)
      if (error || !data) {
        alert('Erro ao salvar técnico.')
        return
      }

      // Salva certificados vinculados se o técnico tiver ID
      if (data.id) {
        for (const cert of certificados) {
          await salvarTecnicoCertificado({
            ...cert,
            tecnicoId: data.id,
          })
        }
      }

      onSalvo({ ...data, certificados })
      onClose()
    } catch (err) {
      console.error('Falha geral ao salvar técnico:', err)
      alert('Erro inesperado.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-altgruas-blue text-lg">
            <User className="w-5 h-5 text-altgruas-orange" />
            {tecnico ? 'Editar Pasta do Profissional' : 'Novo Técnico / Operador'}
          </DialogTitle>
          <DialogDescription>
            Biblioteca e prontuário de habilitações do profissional (NR-18, NR-35, ASO, NR-11, etc).
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Foto e Dados Básicos */}
          <div className="flex flex-col sm:flex-row gap-4 items-center bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div className="relative group">
              <Avatar className="w-20 h-20 border-2 border-altgruas-blue shadow-sm">
                <AvatarImage src={fotoUrl} alt={nomeCompleto} />
                <AvatarFallback className="bg-slate-200 text-slate-700 font-bold text-lg">
                  {nomeCompleto ? nomeCompleto.substring(0, 2).toUpperCase() : 'TC'}
                </AvatarFallback>
              </Avatar>
              <label
                htmlFor="input-foto-tec"
                className="absolute inset-0 bg-black/40 rounded-full flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity text-[10px]"
              >
                <UploadCloud className="w-4 h-4 mb-0.5" />
                Alterar
              </label>
              <input
                id="input-foto-tec"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFotoUpload}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 w-full">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="nomeCompleto" className="text-xs">
                  Nome Completo *
                </Label>
                <Input
                  id="nomeCompleto"
                  value={nomeCompleto}
                  onChange={(e) => setNomeCompleto(e.target.value)}
                  placeholder="Ex: Carlos Eduardo de Oliveira"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="funcao" className="text-xs">
                  Função Principal *
                </Label>
                <Select value={funcao} onValueChange={(val) => setFuncao(val as FuncaoTecnico)}>
                  <SelectTrigger id="funcao">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {FUNCOES_TECNICO.map((f) => (
                      <SelectItem key={f} value={f} className="capitalize">
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="status" className="text-xs">
                  Status
                </Label>
                <Select value={status} onValueChange={(val) => setStatus(val as StatusTecnico)}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo (Disponível)</SelectItem>
                    <SelectItem value="em_formacao">Em Formação</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Contatos e Experiência */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="telefone" className="text-xs">
                Telefone / WhatsApp
              </Label>
              <Input
                id="telefone"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(11) 98765-4321"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="email" className="text-xs">
                E-mail (opcional para login / portal)
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tecnico@altgruas.com.br"
              />
            </div>

            <div className="space-y-1 sm:col-span-3">
              <Label htmlFor="experienciaTempo" className="text-xs">
                Tempo de Experiência / Resumo de Obras
              </Label>
              <Input
                id="experienciaTempo"
                value={experienciaTempo}
                onChange={(e) => setExperienciaTempo(e.target.value)}
                placeholder="Ex: 8 anos de experiência em montagem de gruas ascensoriais e fixas"
              />
            </div>

            <div className="space-y-1 sm:col-span-3">
              <Label htmlFor="curriculoResumido" className="text-xs">
                Currículo Resumido / Histórico
              </Label>
              <Textarea
                id="curriculoResumido"
                value={curriculoResumido}
                onChange={(e) => setCurriculoResumido(e.target.value)}
                placeholder="Ex: Formação técnica em mecânica, especializado em sistemas de giro e telescopagem de gruas Potain, Liebherr e Soima."
                rows={2}
              />
            </div>
          </div>

          {/* Seção de Certificados (Pasta do Técnico) */}
          <div className="border border-slate-200 rounded-lg p-3 space-y-3 bg-white">
            <div className="flex items-center justify-between border-b pb-2">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-altgruas-orange" />
                <h4 className="font-semibold text-sm text-slate-800">
                  Pasta de Certificados & Habilitações ({certificados.length})
                </h4>
              </div>
              <span className="text-xs text-slate-500">
                NR 18, NR 35, NR 10, NR 12, ASO, Montador, Crachá
              </span>
            </div>

            {/* Lista dos Certificados Atuais */}
            {certificados.length === 0 ? (
              <p className="text-xs text-slate-500 py-2 text-center">
                Nenhum certificado anexado à pasta deste técnico ainda.
              </p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {certificados.map((cert) => {
                  const hoje = new Date()
                  hoje.setHours(0, 0, 0, 0)
                  const dtVal = cert.dataValidade ? new Date(cert.dataValidade) : null
                  const vencido = dtVal && dtVal.getTime() < hoje.getTime()

                  return (
                    <div
                      key={cert.id}
                      className="flex items-center justify-between p-2 rounded border border-slate-200 bg-slate-50 text-xs gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800 truncate">
                            {cert.curso}
                          </span>
                          {vencido ? (
                            <span className="bg-red-100 text-red-700 px-1.5 py-0.5 rounded text-[10px] font-bold">
                              Vencido
                            </span>
                          ) : (
                            <span className="bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded text-[10px] font-medium">
                              Vigente
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-slate-500 text-[11px] mt-0.5">
                          <span>{cert.instituicao || 'Instituição Certificadora'}</span>
                          <span>•</span>
                          <span>{cert.cargaHoraria || '40h'}</span>
                          <span>•</span>
                          <span>
                            Validade:{' '}
                            {cert.dataValidade
                              ? new Date(cert.dataValidade).toLocaleDateString('pt-BR')
                              : 'Sem validade'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          asChild
                        >
                          <a href={cert.arquivoUrl} target="_blank" rel="noopener noreferrer">
                            Ver PDF
                          </a>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleRemoverCertificado(cert.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Box para Adicionar Novo Certificado */}
            <div className="border-t border-slate-200 pt-3 space-y-2 bg-slate-50/70 p-2.5 rounded-b-lg">
              <span className="text-xs font-bold text-slate-700 block">
                + Adicionar Novo Certificado / Treinamento
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-[11px]">Tipo / Norma Regulamentadora *</Label>
                  <Select value={novoCertTipo} onValueChange={setNovoCertTipo}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                      {TIPOS_CERTIFICADOS_TECNICO.map((t) => (
                        <SelectItem key={t} value={t} className="text-xs">
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Nome Personalizado / Título</Label>
                  <Input
                    className="h-8 text-xs"
                    value={novoCertCurso}
                    onChange={(e) => setNovoCertCurso(e.target.value)}
                    placeholder="Deixe em branco para usar a norma"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Instituição Emissora</Label>
                  <Input
                    className="h-8 text-xs"
                    value={novoCertInstituicao}
                    onChange={(e) => setNovoCertInstituicao(e.target.value)}
                    placeholder="Ex: SENAI / Clínica Ocupacional"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Data de Emissão</Label>
                  <Input
                    type="date"
                    className="h-8 text-xs"
                    value={novoCertEmissao}
                    onChange={(e) => setNovoCertEmissao(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-[11px]">Data de Validade (Vencimento) *</Label>
                  <Input
                    type="date"
                    className="h-8 text-xs"
                    value={novoCertValidade}
                    onChange={(e) => setNovoCertValidade(e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-[11px]">Arquivo PDF do Certificado *</Label>
                  <Input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="h-8 text-xs bg-white"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setNovoCertArquivo(e.target.files[0])
                      }
                    }}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs border-altgruas-orange text-altgruas-orange hover:bg-orange-50 font-semibold"
                  onClick={handleAdicionarCertificado}
                  disabled={adicionandoCert || !novoCertArquivo}
                >
                  {adicionandoCert ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Enviando PDF...
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5 mr-1.5" />
                      Incluir Certificado na Pasta
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={salvando}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-altgruas-blue hover:bg-altgruas-blue/90 text-white font-semibold"
              disabled={salvando}
            >
              {salvando ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Salvando Técnico...
                </>
              ) : (
                'Salvar Profissional'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
