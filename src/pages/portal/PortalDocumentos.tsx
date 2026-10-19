import React, { useState, useEffect, useMemo } from 'react'
import {
  FileText,
  FileCheck,
  Users,
  Download,
  Eye,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Search,
  Calendar,
  Building2,
  Clock,
  CheckCircle2,
  Phone,
  Mail,
  Loader2,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/hooks/use-auth'
import { useApp } from '@/context/AppContext'
import {
  DocumentoEmpresa,
  Contrato,
  TecnicoPerfil,
  VinculoTecnicoObra,
} from '@/types/documentosContratos'
import {
  carregarDocumentosEmpresa,
  carregarContratos,
  carregarTecnicosPerfis,
  carregarVinculosTecnicosObras,
  registrarAuditoriaAcesso,
} from '@/services/documentosContratosService'
import { toast } from 'sonner'

export default function PortalDocumentos() {
  const { profile, user } = useAuth()
  const { construtoras, obras } = useApp()

  const [carregando, setCarregando] = useState(true)
  const [documentos, setDocumentos] = useState<DocumentoEmpresa[]>([])
  const [contratos, setContratos] = useState<Contrato[]>([])
  const [tecnicos, setTecnicos] = useState<TecnicoPerfil[]>([])
  const [vinculos, setVinculos] = useState<VinculoTecnicoObra[]>([])
  const [busca, setBusca] = useState('')
  const [abaAtiva, setAbaAtiva] = useState('contratos')

  // Identifica a construtora do usuário autenticado
  const construtoraUsuario = useMemo(() => {
    if (profile?.construtoraId) {
      return construtoras.find((c) => c.id === profile.construtoraId) || null
    }
    // Fallback para primeiro cliente ativo caso profile seja teste
    return construtoras.find((c) => c.statusComercial === 'ativo') || construtoras[0] || null
  }, [profile, construtoras])

  useEffect(() => {
    async function carregar() {
      setCarregando(true)
      try {
        const [docs, contrs, tecs, vincs] = await Promise.all([
          carregarDocumentosEmpresa(),
          carregarContratos(),
          carregarTecnicosPerfis(),
          carregarVinculosTecnicosObras(),
        ])
        setDocumentos(docs)
        setContratos(contrs)
        setTecnicos(tecs)
        setVinculos(vincs)
      } catch (err) {
        console.error('Erro ao carregar dados do portal de documentos:', err)
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [])

  // REGRA CENTRAL DO USUÁRIO:
  // Contratos da empresa do usuário
  const meusContratos = useMemo(() => {
    if (!construtoraUsuario) return []
    return contratos.filter((c) => c.construtoraId === construtoraUsuario.id)
  }, [contratos, construtoraUsuario])

  // Contrato ativo: se não houver NENHUM contrato ativo, o acesso da construtora é REVOGADO
  const temContratoAtivo = useMemo(() => {
    return meusContratos.some((c) => c.status === 'ativo')
  }, [meusContratos])

  // Técnicos vinculados às obras/contratos desta construtora
  const meusTecnicos = useMemo(() => {
    if (!construtoraUsuario || !temContratoAtivo) return []
    const idsTecnicosVinculados = new Set(
      vinculos
        .filter((v) => v.construtoraId === construtoraUsuario.id && v.ativo)
        .map((v) => v.tecnicoId),
    )

    // Se houver técnicos diretamente vinculados, mostra eles
    if (idsTecnicosVinculados.size > 0) {
      return tecnicos.filter((t) => idsTecnicosVinculados.has(t.id))
    }
    // Fallback: se não tiver vínculo formal cadastrado, mostra técnicos ativos da AltGruas vinculados
    return tecnicos.filter((t) => t.status === 'ativo')
  }, [tecnicos, vinculos, construtoraUsuario, temContratoAtivo])

  // Documentos da AltGruas (só liberados com contrato ativo)
  const documentosLiberados = useMemo(() => {
    if (!temContratoAtivo) return []
    return documentos.filter((d) => {
      const bateTexto =
        d.nome.toLowerCase().includes(busca.toLowerCase()) ||
        d.categoria.toLowerCase().includes(busca.toLowerCase())
      return bateTexto
    })
  }, [documentos, temContratoAtivo, busca])

  // Download com Auditoria
  const handleAcessar = async (
    docNome: string,
    docId: string,
    tipo: any,
    url: string,
    acao: 'visualizou' | 'baixou',
  ) => {
    await registrarAuditoriaAcesso({
      usuarioId: user?.id,
      usuarioNome: profile?.nome || 'Gestor da Construtora',
      usuarioEmail: user?.email || '',
      usuarioPapel: profile?.papel || 'cliente',
      construtoraId: construtoraUsuario?.id || null,
      construtoraNome: construtoraUsuario?.nome || 'Construtora Cliente',
      tipoDocumento: tipo,
      documentoId: docId,
      documentoNome: docNome,
      acao,
    })

    if (acao === 'baixou') {
      toast.success(`Download de "${docNome}" iniciado`)
    }
    window.open(url, '_blank')
  }

  if (carregando) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#004A99] mb-3" />
        <p className="text-xs font-bold">Carregando acervo de documentos e contratos...</p>
      </div>
    )
  }

  // CASO DE ACESSO REVOGADO POR CONTRATO ENCERRADO (Regra Central)
  if (!temContratoAtivo) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center space-y-4 animate-fade-in">
        <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          ACESSO A DOCUMENTOS BLOQUEADO
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed max-w-md mx-auto">
          Sua construtora não possui contrato de locação ou manutenção ativo no momento com a
          AltGruas. Conforme os termos de uso, os documentos corporativos e dados técnicos são
          restritos a clientes com vigência ativa.
        </p>

        {meusContratos.length > 0 && (
          <Card className="p-4 bg-slate-50 border border-slate-200 text-left text-xs rounded-2xl max-w-md mx-auto">
            <p className="font-bold text-slate-800 mb-1">Histórico de Contratos Encerrados:</p>
            {meusContratos.map((c) => (
              <div key={c.id} className="py-1 border-b border-slate-200/60 last:border-0">
                <span className="font-mono font-bold text-slate-600">{c.numeroContrato}</span> -{' '}
                <span className="text-slate-500">{c.titulo}</span>{' '}
                <Badge variant="outline" className="text-[10px] ml-1">
                  {c.status.toUpperCase()}
                </Badge>
              </div>
            ))}
          </Card>
        )}

        <div className="pt-2">
          <a
            href="https://wa.me/5547999990000"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#004A99] hover:bg-[#003875] text-white text-xs font-bold shadow-md transition-colors"
          >
            Falar com a Equipe Comercial AltGruas
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* HEADER DA ÁREA DA CONSTRUTORA */}
      <div className="bg-[#004A99] rounded-2xl p-6 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-bold uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5 text-[#F48024]" />
            Área da Construtora
          </div>
          <h2 className="text-2xl font-black tracking-tight">DOCUMENTOS & CONTRATO VIGENTE</h2>
          <p className="text-xs md:text-sm text-white/80">
            {construtoraUsuario?.nome || 'Sua Empresa'} · Acesso direto e ilimitado para auditoria
            de obras, sem necessidade de solicitar por WhatsApp.
          </p>
        </div>

        <div className="bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-2 rounded-xl text-emerald-100 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>Contrato Ativo · Acesso Liberado</span>
        </div>
      </div>

      {/* TABS DO PORTAL */}
      <Tabs value={abaAtiva} onValueChange={setAbaAtiva} className="space-y-4">
        <TabsList className="bg-white border border-slate-200 p-1 rounded-xl h-auto flex flex-wrap gap-1 shadow-sm">
          <TabsTrigger
            value="contratos"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <FileCheck className="w-3.5 h-3.5 mr-1.5" /> Meu Contrato & Aditivos (
            {meusContratos.length})
          </TabsTrigger>

          <TabsTrigger
            value="documentos"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <FileText className="w-3.5 h-3.5 mr-1.5" /> Documentos da AltGruas (
            {documentosLiberados.length})
          </TabsTrigger>

          <TabsTrigger
            value="tecnicos"
            className="text-xs font-bold data-[state=active]:bg-[#004A99] data-[state=active]:text-white rounded-lg px-3 py-2"
          >
            <Users className="w-3.5 h-3.5 mr-1.5" /> Técnicos da Obra ({meusTecnicos.length})
          </TabsTrigger>
        </TabsList>

        {/* 1. ABA MEUS CONTRATOS & ADITIVOS */}
        <TabsContent value="contratos" className="space-y-4">
          <div className="space-y-3">
            {meusContratos.map((contrato) => (
              <Card
                key={contrato.id}
                className="border border-slate-200/80 shadow-sm rounded-2xl bg-white p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-black text-[#004A99]">
                        {contrato.numeroContrato}
                      </span>
                      <Badge className="bg-emerald-600 text-white text-[10px] font-black">
                        VIGENTE
                      </Badge>
                    </div>
                    <h3 className="font-bold text-base text-slate-900">{contrato.titulo}</h3>
                    <p className="text-xs text-slate-500">
                      Vigência: {new Date(contrato.dataInicio).toLocaleDateString('pt-BR')} até{' '}
                      {contrato.dataFim
                        ? new Date(contrato.dataFim).toLocaleDateString('pt-BR')
                        : 'Indeterminado'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleAcessar(
                          `Contrato ${contrato.numeroContrato}`,
                          contrato.id,
                          'contrato',
                          contrato.arquivoAssinadoUrl,
                          'visualizou',
                        )
                      }
                      className="h-8 text-xs font-bold text-[#004A99]"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" /> Visualizar
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        handleAcessar(
                          `Contrato ${contrato.numeroContrato}`,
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
                  </div>
                </div>

                {contrato.escopoServico && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                    <span className="font-bold text-slate-700 block mb-1">Escopo Contratado:</span>
                    <p className="text-slate-600 leading-relaxed">{contrato.escopoServico}</p>
                  </div>
                )}

                {/* Termos Aditivos */}
                {contrato.aditivos && contrato.aditivos.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                      Termos Aditivos Registrados ({contrato.aditivos.length}):
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {contrato.aditivos.map((adit) => (
                        <div
                          key={adit.id}
                          className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between text-xs"
                        >
                          <div className="truncate pr-2">
                            <p className="font-bold text-slate-800 truncate">{adit.titulo}</p>
                            <span className="text-[11px] text-slate-400">
                              {new Date(adit.data).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              handleAcessar(
                                adit.titulo,
                                adit.id,
                                'aditivo',
                                adit.arquivoUrl,
                                'baixou',
                              )
                            }
                            className="h-7 text-xs font-bold text-[#004A99]"
                          >
                            <Download className="w-3 h-3 mr-1" /> Baixar
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* 2. ABA DOCUMENTOS DA ALTGRUAS */}
        <TabsContent value="documentos" className="space-y-4">
          <div className="relative w-full max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar certidões, ARTs, apólices..."
              className="pl-9 h-9 text-xs bg-white border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {documentosLiberados.map((doc) => {
              const isVencido = doc.status === 'vencido'
              return (
                <Card
                  key={doc.id}
                  className={`border shadow-sm rounded-2xl bg-white p-4 flex flex-col justify-between space-y-3 ${
                    isVencido ? 'border-rose-300' : 'border-slate-200/80'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-[10px] font-bold">
                        {doc.categoria}
                      </Badge>
                      <Badge
                        className={`text-[9px] font-black ${
                          doc.status === 'vencido'
                            ? 'bg-rose-600 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {doc.status.toUpperCase()}
                      </Badge>
                    </div>

                    <h4 className="font-bold text-xs text-slate-900 line-clamp-2">{doc.nome}</h4>
                    {doc.descricao && (
                      <p className="text-[11px] text-slate-500 line-clamp-2">{doc.descricao}</p>
                    )}
                  </div>

                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px] space-y-1">
                    <div className="flex justify-between text-slate-600">
                      <span>Emissão:</span>
                      <span className="font-bold text-slate-800">
                        {new Date(doc.dataEmissao).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={isVencido ? 'text-rose-700 font-bold' : 'text-slate-600'}>
                        Vencimento:
                      </span>
                      <span
                        className={`font-bold ${isVencido ? 'text-rose-700' : 'text-slate-800'}`}
                      >
                        {doc.dataVencimento
                          ? new Date(doc.dataVencimento).toLocaleDateString('pt-BR')
                          : 'Sem expiração'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        handleAcessar(
                          doc.nome,
                          doc.id,
                          'documento_empresa',
                          doc.arquivoUrl,
                          'visualizou',
                        )
                      }
                      className="w-1/2 h-8 text-xs font-bold text-[#004A99]"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" /> Ver
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        handleAcessar(
                          doc.nome,
                          doc.id,
                          'documento_empresa',
                          doc.arquivoUrl,
                          'baixou',
                        )
                      }
                      className="w-1/2 h-8 text-xs font-bold bg-[#004A99] hover:bg-[#003875] text-white"
                    >
                      <Download className="w-3.5 h-3.5 mr-1" /> Baixar
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        {/* 3. ABA TÉCNICOS DA OBRA */}
        <TabsContent value="tecnicos" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {meusTecnicos.map((tec) => (
              <Card
                key={tec.id}
                className="border border-slate-200/80 shadow-sm rounded-2xl bg-white p-4 flex flex-col justify-between space-y-3"
              >
                <div className="flex items-center gap-3">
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
                    <Badge className="bg-[#004A99] text-white text-[10px] font-bold capitalize">
                      {tec.funcao}
                    </Badge>
                    <h4 className="font-bold text-xs text-slate-900 truncate mt-1">
                      {tec.nomeCompleto}
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {tec.experienciaTempo || 'Profissional habilitado'}
                    </p>
                  </div>
                </div>

                {tec.curriculoResumido && (
                  <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    {tec.curriculoResumido}
                  </p>
                )}

                {/* Certificados para download */}
                <div className="space-y-1.5 pt-1 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Certificados NR Disponíveis:
                  </span>
                  {tec.certificados && tec.certificados.length > 0 ? (
                    <div className="space-y-1">
                      {tec.certificados.map((cert) => (
                        <div
                          key={cert.id}
                          className="flex items-center justify-between text-xs p-1.5 rounded bg-slate-50 border border-slate-100"
                        >
                          <span className="truncate font-medium text-slate-800 pr-1">
                            {cert.curso}
                          </span>
                          <button
                            onClick={() =>
                              handleAcessar(
                                `Certificado ${cert.curso} - ${tec.nomeCompleto}`,
                                cert.id,
                                'certificado_tecnico',
                                cert.arquivoUrl,
                                'baixou',
                              )
                            }
                            className="text-[11px] font-bold text-[#004A99] hover:underline shrink-0"
                          >
                            Baixar
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic">Nenhum certificado registrado.</p>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
