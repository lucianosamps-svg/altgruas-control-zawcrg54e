import React, { useState, useEffect, useMemo } from 'react'
import {
  FileText,
  Users,
  FileCheck,
  Bell,
  Eye,
  Download,
  Plus,
  Search,
  Filter,
  Calendar,
  AlertTriangle,
  Building2,
  Trash2,
  Edit2,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Clock,
  Layers,
  CheckCircle2,
  AlertCircle,
  Link as LinkIcon,
  Mail,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import {
  DocumentoEmpresa,
  TecnicoPerfil,
  Contrato,
  VinculoTecnicoObra,
  AuditoriaAcesso,
  CATEGORIAS_DOCUMENTOS_EMPRESA,
  CategoriaDocumentoEmpresa,
  FUNCOES_TECNICO,
} from '@/types/documentosContratos'
import {
  carregarDocumentosEmpresa,
  carregarTecnicosPerfis,
  carregarContratos,
  carregarVinculosTecnicosObras,
  carregarAuditoriaAcessos,
  excluirDocumentoEmpresa,
  excluirTecnicoPerfil,
  excluirContrato,
  excluirVinculoTecnicoObra,
  calcularAlertasVencimento,
  gerarResumoSemanal,
  registrarAuditoriaAcesso,
} from '@/services/documentosContratosService'
import { ModalUploadDocumentoEmpresa } from '@/components/documentos/ModalUploadDocumentoEmpresa'
import { ModalTecnicoPerfil } from '@/components/documentos/ModalTecnicoPerfil'
import { ModalContrato } from '@/components/documentos/ModalContrato'
import { ModalVincularTecnico } from '@/components/documentos/ModalVincularTecnico'
import { toast } from 'sonner'

export default function DocumentosContratosAdmin() {
  const { construtoras, obras } = useApp()
  const { profile, user, isAdmin } = useAuth()

  // Estados principais
  const [carregando, setCarregando] = useState(true)
  const [documentos, setDocumentos] = useState<DocumentoEmpresa[]>([])
  const [tecnicos, setTecnicos] = useState<TecnicoPerfil[]>([])
  const [contratos, setContratos] = useState<Contrato[]>([])
  const [vinculos, setVinculos] = useState<VinculoTecnicoObra[]>([])
  const [auditorias, setAuditorias] = useState<AuditoriaAcesso[]>([])

  // Filtros
  const [abaAtiva, setAbaAtiva] = useState('documentos')
  const [busca, setBusca] = useState('')
  const [filtroCategoriaDoc, setFiltroCategoriaDoc] = useState<string>('todas')
  const [filtroFuncaoTec, setFiltroFuncaoTec] = useState<string>('todas')
  const [filtroStatusContrato, setFiltroStatusContrato] = useState<string>('todos')
  const [filtroConstrutoraAuditoria, setFiltroConstrutoraAuditoria] = useState<string>('todas')
  const [filtroAcaoAuditoria, setFiltroAcaoAuditoria] = useState<string>('todas')

  // Modais de Criação / Edição
  const [modalUploadDocAberto, setModalUploadDocAberto] = useState(false)
  const [docEditando, setDocEditando] = useState<DocumentoEmpresa | null>(null)

  const [modalTecnicoAberto, setModalTecnicoAberto] = useState(false)
  const [tecnicoEditando, setTecnicoEditando] = useState<TecnicoPerfil | null>(null)

  const [modalContratoAberto, setModalContratoAberto] = useState(false)
  const [contratoEditando, setContratoEditando] = useState<Contrato | null>(null)

  const [modalVincularAberto, setModalVincularAberto] = useState(false)

  // Carregamento inicial de todos os dados
  const carregarTudo = async () => {
    setCarregando(true)
    try {
      const [docs, tecs, contrs, vincs, auds] = await Promise.all([
        carregarDocumentosEmpresa(),
        carregarTecnicosPerfis(),
        carregarContratos(),
        carregarVinculosTecnicosObras(),
        carregarAuditoriaAcessos(),
      ])
      setDocumentos(docs)
      setTecnicos(tecs)
      setContratos(contrs)
      setVinculos(vincs)
      setAuditorias(auds)
    } catch (err) {
      console.error('Erro ao carregar módulo de documentos:', err)
      toast.error('Erro ao sincronizar documentos com o banco de dados')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarTudo()
  }, [])

  // Alertas automáticos (60, 30 e 7 dias)
  const alertasVencimento = useMemo(() => {
    return calcularAlertasVencimento(documentos, tecnicos)
  }, [documentos, tecnicos])

  // Resumo semanal para o Administrador (últimos 7 dias)
  const resumoSemanal = useMemo(() => {
    return gerarResumoSemanal(auditorias)
  }, [auditorias])

  // Ações de Download / Visualização com Auditoria
  const handleAcessarDocumento = async (
    docNome: string,
    docId: string,
    tipo: any,
    url: string,
    acao: 'visualizou' | 'baixou',
  ) => {
    await registrarAuditoriaAcesso({
      usuarioId: user?.id,
      usuarioNome: profile?.nome || 'Administrador AltGruas',
      usuarioEmail: user?.email || '',
      usuarioPapel: profile?.papel || 'admin',
      construtoraId: null,
      construtoraNome: 'AltGruas Equipamentos',
      tipoDocumento: tipo,
      documentoId: docId,
      documentoNome: docNome,
      acao,
    })

    // Recarrega lista de auditoria após registrar
    carregarAuditoriaAcessos().then(setAuditorias)

    if (acao === 'baixou') {
      toast.info(`Download registrado na auditoria: ${docNome}`)
    }
    window.open(url, '_blank')
  }

  // Exclusões com confirmação
  const handleExcluirDoc = async (id: string, nome: string) => {
    if (!confirm(`Tem certeza que deseja excluir o documento "${nome}"?`)) return
    const ok = await excluirDocumentoEmpresa(id)
    if (ok) {
      setDocumentos((prev) => prev.filter((d) => d.id !== id))
      toast.success('Documento excluído com sucesso!')
    } else {
      toast.error('Erro ao excluir documento')
    }
  }

  const handleExcluirTecnico = async (id: string, nome: string) => {
    if (!confirm(`Tem certeza que deseja remover o técnico "${nome}"?`)) return
    const ok = await excluirTecnicoPerfil(id)
    if (ok) {
      setTecnicos((prev) => prev.filter((t) => t.id !== id))
      toast.success('Técnico excluído!')
    } else {
      toast.error('Erro ao excluir técnico')
    }
  }

  const handleExcluirContrato = async (id: string, numero: string) => {
    if (!confirm(`Tem certeza que deseja excluir o contrato "${numero}"?`)) return
    const ok = await excluirContrato(id)
    if (ok) {
      setContratos((prev) => prev.filter((c) => c.id !== id))
      toast.success('Contrato excluído!')
    } else {
      toast.error('Erro ao excluir contrato')
    }
  }

  const handleExcluirVinculo = async (id: string) => {
    if (!confirm('Deseja desvincular o técnico desta obra?')) return
    const ok = await excluirVinculoTecnicoObra(id)
    if (ok) {
      setVinculos((prev) => prev.filter((v) => v.id !== id))
      toast.success('Vínculo removido!')
    } else {
      toast.error('Erro ao remover vínculo')
    }
  }

  // Filtros aplicados
  const documentosFiltrados = useMemo(() => {
    return documentos.filter((d) => {
      const bateTexto =
        d.nome.toLowerCase().includes(busca.toLowerCase()) ||
        d.categoria.toLowerCase().includes(busca.toLowerCase()) ||
        (d.descricao && d.descricao.toLowerCase().includes(busca.toLowerCase()))
      const bateCat = filtroCategoriaDoc === 'todas' || d.categoria === filtroCategoriaDoc
      return bateTexto && bateCat
    })
  }, [documentos, busca, filtroCategoriaDoc])

  const tecnicosFiltrados = useMemo(() => {
    return tecnicos.filter((t) => {
      const bateTexto =
        t.nomeCompleto.toLowerCase().includes(busca.toLowerCase()) ||
        t.funcao.toLowerCase().includes(busca.toLowerCase()) ||
        t.experienciaTempo.toLowerCase().includes(busca.toLowerCase())
      const bateFuncao = filtroFuncaoTec === 'todas' || t.funcao === filtroFuncaoTec
      return bateTexto && bateFuncao
    })
  }, [tecnicos, busca, filtroFuncaoTec])

  const contratosFiltrados = useMemo(() => {
    return contratos.filter((c) => {
      const bateTexto =
        c.numeroContrato.toLowerCase().includes(busca.toLowerCase()) ||
        c.titulo.toLowerCase().includes(busca.toLowerCase()) ||
        (c.construtoraNome && c.construtoraNome.toLowerCase().includes(busca.toLowerCase()))
      const bateStatus = filtroStatusContrato === 'todos' || c.status === filtroStatusContrato
      return bateTexto && bateStatus
    })
  }, [contratos, busca, filtroStatusContrato])

  const auditoriasFiltradas = useMemo(() => {
    return auditorias.filter((a) => {
      const bateConstrutora =
        filtroConstrutoraAuditoria === 'todas' || a.construtoraId === filtroConstrutoraAuditoria
      const bateAcao = filtroAcaoAuditoria === 'todas' || a.acao === filtroAcaoAuditoria
      const bateTexto =
        a.documentoNome.toLowerCase().includes(busca.toLowerCase()) ||
        a.usuarioNome.toLowerCase().includes(busca.toLowerCase()) ||
        a.usuarioEmail.toLowerCase().includes(busca.toLowerCase()) ||
        a.construtoraNome.toLowerCase().includes(busca.toLowerCase())
      return bateConstrutora && bateAcao && bateTexto
    })
  }, [auditorias, filtroConstrutoraAuditoria, filtroAcaoAuditoria, busca])

  return (
    <div className="space-y-6 animate-fade-in">
      {/* HEADER DO MÓDULO */}
      <div className="bg-[#004A99] rounded-2xl p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-bold tracking-wide uppercase">
            <FileCheck className="w-3.5 h-3.5 text-[#F48024]" />
            Módulo Corporativo
          </div>
          <h2 className="text-2xl font-black tracking-tight">DOCUMENTOS & CONTRATOS ALTGRUAS</h2>
          <p className="text-xs md:text-sm text-white/80 max-w-2xl">
            Repositório corporativo de certidões, fichas completas de técnicos capacitados e
            contratos vigentes por construtora parceira. Elimina envios repetitivos por WhatsApp ou
            e-mail.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            onClick={() => {
              setDocEditando(null)
              setModalUploadDocAberto(true)
            }}
            className="bg-[#F48024] hover:bg-[#DD5D12] text-white font-bold text-xs shadow-md"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Upload Documento
          </Button>

          <Button
            onClick={() => {
              setTecnicoEditando(null)
              setModalTecnicoAberto(true)
            }}
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs shadow-md"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Novo Técnico
          </Button>

          <Button
            onClick={() => {
              setContratoEditando(null)
              setModalContratoAberto(true)
            }}
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs shadow-md"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Novo Contrato
          </Button>
        </div>
      </div>

      {/* BANNER DE ALERTAS AUTOMÁTICOS DE VENCIMENTO (60, 30, 7 DIAS) */}
      {alertasVencimento.length > 0 && (
        <Card className="border-2 border-rose-300 bg-rose-50/40 rounded-2xl shadow-sm">
          <CardHeader className="p-4 pb-2 border-b border-rose-100 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600 animate-pulse" />
              </div>
              <div>
                <CardTitle className="text-sm font-black text-rose-950 uppercase tracking-wide">
                  Alertas Automáticos de Vencimento ({alertasVencimento.length})
                </CardTitle>
                <CardDescription className="text-xs text-rose-800">
                  Documentos corporativos e certificados de técnicos que vencem em 60, 30 ou 7 dias
                </CardDescription>
              </div>
            </div>
            <Badge className="bg-rose-600 text-white text-xs font-bold">
              Atenção Administrador
            </Badge>
          </CardHeader>
          <CardContent className="p-4 space-y-2">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {alertasVencimento.slice(0, 6).map((alerta) => (
                <div
                  key={alerta.id}
                  className={`p-3 rounded-xl border flex flex-col justify-between text-xs space-y-2 bg-white ${
                    alerta.gravidade === 'vencido'
                      ? 'border-rose-400 bg-rose-50/50'
                      : alerta.gravidade === 'critico'
                        ? 'border-amber-400 bg-amber-50/50'
                        : 'border-blue-300 bg-blue-50/30'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {alerta.origem === 'documento_empresa'
                          ? 'Empresa AltGruas'
                          : 'Certificado Técnico'}
                      </span>
                      <Badge
                        variant="secondary"
                        className={`text-[10px] font-black ${
                          alerta.gravidade === 'vencido'
                            ? 'bg-rose-600 text-white'
                            : alerta.gravidade === 'critico'
                              ? 'bg-amber-600 text-white'
                              : 'bg-blue-600 text-white'
                        }`}
                      >
                        {alerta.diasParaVencer <= 0 ? 'VENCIDO' : `${alerta.diasParaVencer} dias`}
                      </Badge>
                    </div>
                    <p className="font-bold text-slate-900 line-clamp-1">{alerta.titulo}</p>
                    <p className="text-[11px] text-slate-600">{alerta.referenciaNome}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">
                      Vencimento: {new Date(alerta.dataVencimento).toLocaleDateString('pt-BR')}
                    </span>
                    {alerta.arquivoUrl && (
                      <button
                        onClick={() =>
                          handleAcessarDocumento(
                            alerta.titulo,
                            alerta.id,
                            alerta.origem,
                            alerta.arquivoUrl!,
                            'visualizou',
                          )
                        }
                        className="text-[#004A99] font-bold hover:underline"
                      >
                        Ver arquivo
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* BUSCADOR GLOBAL DO MÓDULO */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Pesquisar por documento, técnico, contrato ou construtora..."
            className="pl-9 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
          />
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total: <strong>{documentos.length}</strong> documentos ·{' '}
          <strong>{tecnicos.length}</strong> técnicos · <strong>{contratos.length}</strong>{' '}
          contratos
        </div>
      </div>

      {/* TABS DE NAVEGAÇÃO PRINCIPAL */}
      <Tabs value={abaAtiva} onValueChange={setAbaAtiva} className="space-y-4">
        <TabsList className="bg-white border border-slate-200 p-1 rounded-xl h-auto flex flex-wrap gap-1 shadow-sm">
          <TabsTrigger
            value="documentos"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <FileText className="w-3.5 h-3.5 mr-1.5" /> Documentos da Empresa ({documentos.length})
          </TabsTrigger>

          <TabsTrigger
            value="tecnicos"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <Users className="w-3.5 h-3.5 mr-1.5" /> Perfis dos Técnicos ({tecnicos.length})
          </TabsTrigger>

          <TabsTrigger
            value="contratos"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <FileCheck className="w-3.5 h-3.5 mr-1.5" /> Contratos por Construtora (
            {contratos.length})
          </TabsTrigger>

          <TabsTrigger
            value="vinculos"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <LinkIcon className="w-3.5 h-3.5 mr-1.5" /> Técnicos em Obras ({vinculos.length})
          </TabsTrigger>

          <TabsTrigger
            value="auditoria"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <Eye className="w-3.5 h-3.5 mr-1.5" /> Auditoria de Acessos ({auditorias.length})
          </TabsTrigger>

          <TabsTrigger
            value="resumo"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <TrendingUp className="w-3.5 h-3.5 mr-1.5" /> Resumo Semanal
          </TabsTrigger>
        </TabsList>

        {/* 1. ABA DOCUMENTOS DA EMPRESA */}
        <TabsContent value="documentos" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-700">Filtrar por Categoria:</span>
              <Select value={filtroCategoriaDoc} onValueChange={setFiltroCategoriaDoc}>
                <SelectTrigger className="h-8 text-xs w-56">
                  <SelectValue placeholder="Todas as categorias" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  <SelectItem value="todas" className="text-xs">
                    Todas as Categorias
                  </SelectItem>
                  {CATEGORIAS_DOCUMENTOS_EMPRESA.map((cat) => (
                    <SelectItem key={cat} value={cat} className="text-xs">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              size="sm"
              onClick={() => {
                setDocEditando(null)
                setModalUploadDocAberto(true)
              }}
              className="bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar Documento
            </Button>
          </div>

          {documentosFiltrados.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-slate-200">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="font-bold text-slate-800 text-sm">Nenhum documento encontrado</h4>
              <p className="text-xs text-slate-500 mt-1">
                Faça o upload do primeiro documento corporativo ou ajuste os filtros.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {documentosFiltrados.map((doc) => {
                const isVencido = doc.status === 'vencido'
                return (
                  <Card
                    key={doc.id}
                    className={`border shadow-sm rounded-2xl overflow-hidden bg-white flex flex-col justify-between transition-all hover:shadow-md ${
                      isVencido ? 'border-rose-400 bg-rose-50/10' : 'border-slate-200/80'
                    }`}
                  >
                    <CardHeader className="p-4 pb-2 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-slate-50 text-slate-700 font-bold border-slate-200"
                        >
                          {doc.categoria}
                        </Badge>
                        <Badge
                          className={`text-[10px] font-black ${
                            doc.status === 'vencido'
                              ? 'bg-rose-600 text-white'
                              : doc.status === 'alerta'
                                ? 'bg-amber-500 text-white'
                                : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {doc.status.toUpperCase()}
                        </Badge>
                      </div>

                      <CardTitle className="text-sm font-bold text-slate-900 line-clamp-2">
                        {doc.nome}
                      </CardTitle>
                      {doc.descricao && (
                        <p className="text-xs text-slate-500 line-clamp-2">{doc.descricao}</p>
                      )}
                    </CardHeader>

                    <CardContent className="p-4 pt-2 space-y-3">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                        <div className="flex items-center justify-between text-slate-600">
                          <span>Emissão:</span>
                          <span className="font-bold text-slate-800">
                            {new Date(doc.dataEmissao).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span
                            className={isVencido ? 'text-rose-700 font-bold' : 'text-slate-600'}
                          >
                            Vencimento:
                          </span>
                          <span
                            className={`font-bold ${
                              isVencido ? 'text-rose-700' : 'text-slate-800'
                            }`}
                          >
                            {doc.dataVencimento
                              ? new Date(doc.dataVencimento).toLocaleDateString('pt-BR')
                              : 'Sem vencimento'}
                          </span>
                        </div>
                        {doc.tamanho && (
                          <div className="flex items-center justify-between text-slate-400 text-[11px]">
                            <span>Arquivo:</span>
                            <span className="truncate max-w-[140px]">{doc.nomeArquivo}</span>
                          </div>
                        )}
                      </div>

                      {/* Botões de Ação rápida em 2 cliques com Auditoria */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleAcessarDocumento(
                                doc.nome,
                                doc.id,
                                'documento_empresa',
                                doc.arquivoUrl,
                                'visualizou',
                              )
                            }
                            className="h-8 text-xs font-bold text-[#004A99] hover:bg-[#004A99]/10"
                            title="Visualizar documento (auditoria registrada)"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" /> Ver
                          </Button>

                          <Button
                            size="sm"
                            onClick={() =>
                              handleAcessarDocumento(
                                doc.nome,
                                doc.id,
                                'documento_empresa',
                                doc.arquivoUrl,
                                'baixou',
                              )
                            }
                            className="h-8 text-xs font-bold bg-[#004A99] hover:bg-[#003875] text-white"
                            title="Baixar arquivo em 2 cliques (notificação gerada)"
                          >
                            <Download className="w-3.5 h-3.5 mr-1" /> Baixar
                          </Button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setDocEditando(doc)
                              setModalUploadDocAberto(true)
                            }}
                            className="p-1.5 text-slate-400 hover:text-[#004A99] rounded-lg transition-colors"
                            title="Editar dados"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleExcluirDoc(doc.id, doc.nome)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                            title="Excluir documento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* 2. ABA PERFIS DOS TÉCNICOS */}
        <TabsContent value="tecnicos" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-700">Filtrar por Função:</span>
              <Select value={filtroFuncaoTec} onValueChange={setFiltroFuncaoTec}>
                <SelectTrigger className="h-8 text-xs w-56">
                  <SelectValue placeholder="Todas as funções" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas" className="text-xs">
                    Todas as Funções
                  </SelectItem>
                  {FUNCOES_TECNICO.map((f) => (
                    <SelectItem key={f} value={f} className="text-xs capitalize">
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              size="sm"
              onClick={() => {
                setTecnicoEditando(null)
                setModalTecnicoAberto(true)
              }}
              className="bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Cadastrar Técnico
            </Button>
          </div>

          {tecnicosFiltrados.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-slate-200">
              <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="font-bold text-slate-800 text-sm">Nenhum técnico cadastrado</h4>
              <p className="text-xs text-slate-500 mt-1">
                Cadastre a equipe operacional e seus certificados de NR-11, NR-35 e NR-18.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tecnicosFiltrados.map((tec) => (
                <Card
                  key={tec.id}
                  className="border border-slate-200/80 shadow-sm rounded-2xl overflow-hidden bg-white flex flex-col justify-between"
                >
                  <CardHeader className="p-4 pb-3 flex flex-row items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      {tec.fotoUrl ? (
                        <img
                          src={tec.fotoUrl}
                          alt={tec.nomeCompleto}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Users className="w-6 h-6 text-slate-400 m-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <Badge
                          variant="secondary"
                          className="text-[10px] font-bold capitalize bg-blue-50 text-blue-800"
                        >
                          {tec.funcao}
                        </Badge>
                        <Badge
                          className={`text-[9px] font-black ${
                            tec.status === 'ativo'
                              ? 'bg-emerald-600 text-white'
                              : tec.status === 'em_formacao'
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-400 text-white'
                          }`}
                        >
                          {tec.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 truncate mt-1">
                        {tec.nomeCompleto}
                      </h4>
                      <p className="text-xs text-slate-500 font-medium">
                        {tec.experienciaTempo || 'Experiência comprovada'}
                      </p>
                    </div>
                  </CardHeader>

                  <CardContent className="p-4 pt-0 space-y-3">
                    {tec.curriculoResumido && (
                      <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        {tec.curriculoResumido}
                      </p>
                    )}

                    {/* Certificados vinculados */}
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Certificados ({tec.certificados?.length || 0}):
                      </span>
                      {tec.certificados && tec.certificados.length > 0 ? (
                        <div className="space-y-1">
                          {tec.certificados.slice(0, 2).map((cert) => (
                            <div
                              key={cert.id}
                              className="flex items-center justify-between text-xs p-1.5 rounded bg-slate-50 border border-slate-100"
                            >
                              <span className="truncate font-semibold text-slate-800">
                                {cert.curso}
                              </span>
                              <button
                                onClick={() =>
                                  handleAcessarDocumento(
                                    `Certificado ${cert.curso} - ${tec.nomeCompleto}`,
                                    cert.id,
                                    'certificado_tecnico',
                                    cert.arquivoUrl,
                                    'baixou',
                                  )
                                }
                                className="text-[11px] font-bold text-[#004A99] hover:underline shrink-0 ml-2"
                              >
                                Download
                              </button>
                            </div>
                          ))}
                          {tec.certificados.length > 2 && (
                            <span className="text-[10px] text-slate-400 block text-right font-medium">
                              +{tec.certificados.length - 2} outro(s) certificado(s)
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">
                          Nenhum certificado anexado
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setTecnicoEditando(tec)
                          setModalTecnicoAberto(true)
                        }}
                        className="h-8 text-xs font-bold text-[#004A99]"
                      >
                        <Edit2 className="w-3.5 h-3.5 mr-1" /> Editar Perfil
                      </Button>

                      <button
                        onClick={() => handleExcluirTecnico(tec.id, tec.nomeCompleto)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                        title="Excluir técnico"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* 3. ABA CONTRATOS POR CONSTRUTORA */}
        <TabsContent value="contratos" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-700">Status do Contrato:</span>
              <Select value={filtroStatusContrato} onValueChange={setFiltroStatusContrato}>
                <SelectTrigger className="h-8 text-xs w-48">
                  <SelectValue placeholder="Todos os status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos" className="text-xs">
                    Todos os Status
                  </SelectItem>
                  <SelectItem value="ativo" className="text-xs">
                    Ativos (Acesso Liberado)
                  </SelectItem>
                  <SelectItem value="encerrado" className="text-xs">
                    Encerrados (Acesso Revogado)
                  </SelectItem>
                  <SelectItem value="suspenso" className="text-xs">
                    Suspensos
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              size="sm"
              onClick={() => {
                setContratoEditando(null)
                setModalContratoAberto(true)
              }}
              className="bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Cadastrar Contrato
            </Button>
          </div>

          {contratosFiltrados.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-slate-200">
              <FileCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="font-bold text-slate-800 text-sm">Nenhum contrato cadastrado</h4>
              <p className="text-xs text-slate-500 mt-1">
                Cadastre o contrato assinado com cada construtora cliente.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {contratosFiltrados.map((contrato) => {
                const isEncerrado = contrato.status === 'encerrado'
                return (
                  <Card
                    key={contrato.id}
                    className={`border shadow-sm rounded-2xl bg-white p-5 transition-all ${
                      isEncerrado
                        ? 'border-slate-300 bg-slate-50/70 opacity-90'
                        : 'border-slate-200/80'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black text-[#004A99]">
                            {contrato.numeroContrato}
                          </span>
                          <span className="text-slate-300 font-bold">•</span>
                          <span className="font-bold text-xs text-slate-700">
                            {contrato.construtoraNome}
                          </span>
                          <Badge
                            className={`text-[10px] font-black ${
                              contrato.status === 'ativo'
                                ? 'bg-emerald-600 text-white'
                                : contrato.status === 'encerrado'
                                  ? 'bg-slate-500 text-white'
                                  : 'bg-amber-500 text-white'
                            }`}
                          >
                            {contrato.status === 'ativo'
                              ? 'CONTRATO ATIVO (ACESSO PORTAL LIBERADO)'
                              : contrato.status === 'encerrado'
                                ? 'ENCERRADO (ACESSO REVOGADO)'
                                : 'SUSPENSO'}
                          </Badge>
                        </div>

                        <h4 className="font-bold text-base text-slate-900">{contrato.titulo}</h4>

                        {contrato.escopoServico && (
                          <p className="text-xs text-slate-600 line-clamp-2">
                            {contrato.escopoServico}
                          </p>
                        )}

                        <div className="flex items-center gap-4 text-xs text-slate-500 pt-1 flex-wrap">
                          <span>
                            Vigência:{' '}
                            <strong>
                              {new Date(contrato.dataInicio).toLocaleDateString('pt-BR')}
                            </strong>{' '}
                            até{' '}
                            <strong>
                              {contrato.dataFim
                                ? new Date(contrato.dataFim).toLocaleDateString('pt-BR')
                                : 'Indeterminado'}
                            </strong>
                          </span>
                          <span>
                            Aditivos: <strong>{contrato.aditivos.length}</strong>
                          </span>
                        </div>
                      </div>

                      {/* Botões do Contrato */}
                      <div className="flex items-center gap-2 flex-wrap self-start lg:self-center">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleAcessarDocumento(
                              `Contrato ${contrato.numeroContrato} - ${contrato.construtoraNome}`,
                              contrato.id,
                              'contrato',
                              contrato.arquivoAssinadoUrl,
                              'visualizou',
                            )
                          }
                          className="h-8 text-xs font-bold text-[#004A99]"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" /> Ver Assinado
                        </Button>

                        <Button
                          size="sm"
                          onClick={() =>
                            handleAcessarDocumento(
                              `Contrato ${contrato.numeroContrato} - ${contrato.construtoraNome}`,
                              contrato.id,
                              'contrato',
                              contrato.arquivoAssinadoUrl,
                              'baixou',
                            )
                          }
                          className="h-8 text-xs font-bold bg-[#004A99] hover:bg-[#003875] text-white"
                        >
                          <Download className="w-3.5 h-3.5 mr-1" /> Baixar PDF
                        </Button>

                        <button
                          onClick={() => {
                            setContratoEditando(contrato)
                            setModalContratoAberto(true)
                          }}
                          className="p-2 text-slate-400 hover:text-[#004A99] rounded-lg"
                          title="Editar contrato"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() =>
                            handleExcluirContrato(contrato.id, contrato.numeroContrato)
                          }
                          className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                          title="Excluir contrato"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* 4. ABA VÍNCULOS TÉCNICOS-OBRAS/CONTRATOS */}
        <TabsContent value="vinculos" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Designação de Técnicos por Obra e Construtora
              </h3>
              <p className="text-xs text-slate-500">
                Determina quais técnicos da AltGruas aparecem no portal exclusivo de cada
                construtora
              </p>
            </div>

            <Button
              size="sm"
              onClick={() => setModalVincularAberto(true)}
              className="bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Vincular Técnico à Obra
            </Button>
          </div>

          {vinculos.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white border border-slate-200">
              <LinkIcon className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <h4 className="font-bold text-slate-800 text-sm">Nenhum vínculo cadastrado</h4>
              <p className="text-xs text-slate-500 mt-1">
                Vincule técnicos às obras para que a construtora visualize os profissionais
                designados para seus canteiros.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {vinculos.map((v) => (
                <Card
                  key={v.id}
                  className="border border-slate-200/80 shadow-sm rounded-2xl p-4 bg-white flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge className="bg-blue-100 text-[#004A99] text-[10px] font-bold">
                        Vínculo Ativo
                      </Badge>
                      <button
                        onClick={() => handleExcluirVinculo(v.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Desvincular"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <h4 className="font-bold text-sm text-slate-900">
                        {v.tecnico?.nomeCompleto || 'Técnico Designado'}
                      </h4>
                      <p className="text-xs text-slate-500 capitalize">
                        {v.tecnico?.funcao || 'Especialista'} · {v.funcaoDesignada || 'Responsável'}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                      <p className="truncate text-slate-700">
                        <strong>Construtora:</strong> {v.construtoraNome}
                      </p>
                      <p className="truncate text-slate-700">
                        <strong>Obra:</strong> {v.obraNome || 'Todas as obras da construtora'}
                      </p>
                      <p className="text-slate-500 text-[11px]">
                        Desde: {new Date(v.dataInicio).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* 5. ABA AUDITORIA DE ACESSOS */}
        <TabsContent value="auditoria" className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-700">Construtora:</span>
                <Select
                  value={filtroConstrutoraAuditoria}
                  onValueChange={setFiltroConstrutoraAuditoria}
                >
                  <SelectTrigger className="h-8 text-xs w-48">
                    <SelectValue placeholder="Todas as empresas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas" className="text-xs">
                      Todas as Construtoras
                    </SelectItem>
                    {construtoras.map((c) => (
                      <SelectItem key={c.id} value={c.id} className="text-xs">
                        {c.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-700">Ação:</span>
                <Select value={filtroAcaoAuditoria} onValueChange={setFiltroAcaoAuditoria}>
                  <SelectTrigger className="h-8 text-xs w-36">
                    <SelectValue placeholder="Todas as ações" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas" className="text-xs">
                      Todas as Ações
                    </SelectItem>
                    <SelectItem value="visualizou" className="text-xs">
                      Visualizou
                    </SelectItem>
                    <SelectItem value="baixou" className="text-xs">
                      Baixou (Download)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <span className="text-xs text-slate-500 font-bold">
              {auditoriasFiltradas.length} registro(s) auditado(s)
            </span>
          </div>

          <Card className="border border-slate-200/80 rounded-2xl overflow-hidden bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3">Data e Hora</th>
                    <th className="p-3">Usuário</th>
                    <th className="p-3">Empresa / Construtora</th>
                    <th className="p-3">Documento</th>
                    <th className="p-3">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditoriasFiltradas.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-400">
                        Nenhum registro de auditoria encontrado.
                      </td>
                    </tr>
                  ) : (
                    auditoriasFiltradas.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-mono text-slate-600 whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleString('pt-BR')}
                        </td>
                        <td className="p-3">
                          <p className="font-bold text-slate-900">{item.usuarioNome}</p>
                          <p className="text-[11px] text-slate-400">{item.usuarioEmail}</p>
                        </td>
                        <td className="p-3 font-semibold text-slate-700">
                          {item.construtoraNome || 'Equipe Interna AltGruas'}
                        </td>
                        <td className="p-3">
                          <span className="font-medium text-slate-900 line-clamp-1">
                            {item.documentoNome}
                          </span>
                          <span className="text-[10px] text-slate-400 uppercase">
                            {item.tipoDocumento.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-3">
                          <Badge
                            className={`text-[10px] font-bold ${
                              item.acao === 'baixou'
                                ? 'bg-[#F48024] text-white'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {item.acao === 'baixou' ? 'Baixou (Download)' : 'Visualizou'}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </TabsContent>

        {/* 6. ABA RESUMO SEMANAL */}
        <TabsContent value="resumo" className="space-y-4">
          <Card className="border border-slate-200/80 rounded-2xl bg-white shadow-sm p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
              <div>
                <h3 className="text-lg font-black text-[#004A99]">
                  RESUMO SEMANAL DE ACESSOS E DOWNLOADS
                </h3>
                <p className="text-xs text-slate-500">
                  Período: <strong>{resumoSemanal.periodoInicio}</strong> até{' '}
                  <strong>{resumoSemanal.periodoFim}</strong> (Últimos 7 dias)
                </p>
              </div>

              <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#F48024] shrink-0" />
                <span>
                  Disparo semanal por e-mail configurado (integração SMTP / Edge Function pendente).
                </span>
              </div>
            </div>

            {/* KPIs da Semana */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase">
                  Total de Interações
                </span>
                <p className="text-2xl font-black text-[#004A99] mt-1">
                  {resumoSemanal.totalAcessos}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase">
                  Downloads Realizados
                </span>
                <p className="text-2xl font-black text-[#F48024] mt-1">
                  {resumoSemanal.totalDownloads}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase">
                  Visualizações
                </span>
                <p className="text-2xl font-black text-slate-800 mt-1">
                  {resumoSemanal.totalVisualizacoes}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase">
                  Construtoras Ativas
                </span>
                <p className="text-2xl font-black text-emerald-700 mt-1">
                  {resumoSemanal.construtorasDistintas}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Ranking por Construtora */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Construtoras que Mais Acessaram
                </h4>
                {resumoSemanal.rankingConstrutoras.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">
                    Sem acessos registrados nos últimos 7 dias.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {resumoSemanal.rankingConstrutoras.map((c, i) => (
                      <div
                        key={c.construtoraNome}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <div className="truncate min-w-0 pr-2">
                          <span className="font-bold text-slate-900 block truncate">
                            {i + 1}. {c.construtoraNome}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {c.visualizacoes} visualizações · {c.downloads} downloads
                          </span>
                        </div>
                        <Badge className="bg-[#004A99] text-white text-[10px] shrink-0 font-bold">
                          {c.total} ações
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Documentos mais baixados */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Documentos Mais Baixados
                </h4>
                {resumoSemanal.documentosMaisBaixados.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">
                    Nenhum download registrado na semana.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {resumoSemanal.documentosMaisBaixados.map((d, i) => (
                      <div
                        key={d.documentoNome}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <span className="font-bold text-slate-900 truncate pr-2">
                          {i + 1}. {d.documentoNome}
                        </span>
                        <Badge className="bg-[#F48024] text-white text-[10px] shrink-0 font-bold">
                          {d.downloads} downloads
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* MODAIS DO MÓDULO */}
      <ModalUploadDocumentoEmpresa
        open={modalUploadDocAberto}
        onOpenChange={setModalUploadDocAberto}
        documentoEditando={docEditando}
        onSalvo={(salvo) => {
          setDocumentos((prev) => {
            const idx = prev.findIndex((d) => d.id === salvo.id)
            if (idx >= 0) {
              const copia = [...prev]
              copia[idx] = salvo
              return copia
            }
            return [salvo, ...prev]
          })
        }}
      />

      <ModalTecnicoPerfil
        open={modalTecnicoAberto}
        onOpenChange={setModalTecnicoAberto}
        tecnicoEditando={tecnicoEditando}
        onSalvo={(salvo) => {
          setTecnicos((prev) => {
            const idx = prev.findIndex((t) => t.id === salvo.id)
            if (idx >= 0) {
              const copia = [...prev]
              copia[idx] = salvo
              return copia
            }
            return [salvo, ...prev]
          })
        }}
      />

      <ModalContrato
        open={modalContratoAberto}
        onOpenChange={setModalContratoAberto}
        contratoEditando={contratoEditando}
        construtoras={construtoras}
        onSalvo={(salvo) => {
          setContratos((prev) => {
            const idx = prev.findIndex((c) => c.id === salvo.id)
            if (idx >= 0) {
              const copia = [...prev]
              copia[idx] = salvo
              return copia
            }
            return [salvo, ...prev]
          })
        }}
      />

      <ModalVincularTecnico
        open={modalVincularAberto}
        onOpenChange={setModalVincularAberto}
        tecnicos={tecnicos}
        obras={obras}
        contratos={contratos}
        construtoras={construtoras}
        onSalvo={(salvo) => {
          setVinculos((prev) => [salvo, ...prev])
        }}
      />
    </div>
  )
}
