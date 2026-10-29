import { useState, useEffect } from 'react'
import {
  DocumentoEmpresa,
  TecnicoPerfil,
  Contrato,
  VinculoTecnicoObra,
  AuditoriaAcesso,
  AlertaVencimentoItem,
  PacoteFechamento,
  EnvioDocumento,
  CATEGORIAS_DOCUMENTOS_EMPRESA,
} from '@/types/documentosContratos'
import {
  carregarDocumentosEmpresa,
  salvarDocumentoEmpresa,
  excluirDocumentoEmpresa,
  carregarTecnicosPerfis,
  salvarTecnicoPerfil,
  excluirTecnicoPerfil,
  carregarContratos,
  salvarContrato,
  excluirContrato,
  carregarVinculosTecnicosObras,
  excluirVinculoTecnicoObra,
  carregarAuditoriaAcessos,
  calcularAlertasVencimento,
  gerarResumoSemanal,
  carregarPacotesFechamento,
  carregarEnviosDocumentos,
  excluirPacoteFechamento,
  validarEscalacaoTecnico,
  registrarAuditoriaAcesso,
} from '@/services/documentosContratosService'
import { carregarConstrutoras, carregarObras } from '@/services/prontuarioService'
import { carregarMinhaAgenda } from '@/services/atendimentoService'
import { useAuth } from '@/hooks/use-auth'
import { ModalUploadDocumentoEmpresa } from '@/components/documentos/ModalUploadDocumentoEmpresa'
import { ModalTecnicoPerfil } from '@/components/documentos/ModalTecnicoPerfil'
import { ModalContrato } from '@/components/documentos/ModalContrato'
import { ModalVincularTecnico } from '@/components/documentos/ModalVincularTecnico'
import { ModalCriarPacoteFechamento } from '@/components/documentos/ModalCriarPacoteFechamento'
import { ModalRegistrarEnvio } from '@/components/documentos/ModalRegistrarEnvio'
import {
  imprimirOuSalvarDossiePacote,
  baixarManifestoPacote,
} from '@/services/pacotesExportService'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  FileText,
  Users,
  Briefcase,
  AlertTriangle,
  History,
  Download,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldAlert,
  Send,
  Package,
  Printer,
  Archive,
  RefreshCw,
  FolderOpen,
  UserCheck,
  Building2,
  FileCheck2,
} from 'lucide-react'

export function DocumentosContratosAdmin() {
  const { user, profile, isAdmin, isGestor, isTecnico, canManageFleet } = useAuth()

  // Estados principais
  const [documentos, setDocumentos] = useState<DocumentoEmpresa[]>([])
  const [tecnicos, setTecnicos] = useState<TecnicoPerfil[]>([])
  const [contratos, setContratos] = useState<Contrato[]>([])
  const [vinculos, setVinculos] = useState<VinculoTecnicoObra[]>([])
  const [auditorias, setAuditorias] = useState<AuditoriaAcesso[]>([])
  const [minhaAgendaTecnico, setMinhaAgendaTecnico] = useState<any[]>([])
  const [pacotes, setPacotes] = useState<PacoteFechamento[]>([])
  const [envios, setEnvios] = useState<EnvioDocumento[]>([])
  const [alertas, setAlertas] = useState<AlertaVencimentoItem[]>([])

  const [construtoras, setConstrutoras] = useState<{ id: string; nome: string }[]>([])
  const [obras, setObras] = useState<{ id: string; nome: string; construtoraId?: string }[]>([])

  const [carregando, setCarregando] = useState(true)

  // Filtros de busca
  const [buscaDoc, setBuscaDoc] = useState('')
  const [categoriaDocFiltro, setCategoriaDocFiltro] = useState<string>('todas')
  const [apenasVersoesAtuais, setApenasVersoesAtuais] = useState(true)

  const [buscaTec, setBuscaTec] = useState('')
  const [funcaoTecFiltro, setFuncaoTecFiltro] = useState<string>('todas')

  const [buscaPacote, setBuscaPacote] = useState('')

  // Modais
  const [modalUploadDocAberto, setModalUploadDocAberto] = useState(false)
  const [docSubstituindo, setDocSubstituindo] = useState<DocumentoEmpresa | null>(null)

  const [modalTecnicoAberto, setModalTecnicoAberto] = useState(false)
  const [tecnicoEditando, setTecnicoEditando] = useState<TecnicoPerfil | null>(null)

  const [modalContratoAberto, setModalContratoAberto] = useState(false)
  const [contratoEditando, setContratoEditando] = useState<Contrato | null>(null)

  const [modalVincularTecAberto, setModalVincularTecAberto] = useState(false)

  const [modalCriarPacoteAberto, setModalCriarPacoteAberto] = useState(false)
  const [modalEnvioAberto, setModalEnvioAberto] = useState(false)
  const [pacoteParaEnviar, setPacoteParaEnviar] = useState<PacoteFechamento | null>(null)

  const podeGerenciar = (isAdmin || isGestor) && !isTecnico

  // Carregar dados
  const carregarDadosCompletos = async () => {
    setCarregando(true)
    try {
      const [
        docsData,
        tecsData,
        contratosData,
        vinculosData,
        auditoriasData,
        pacotesData,
        enviosData,
        constData,
        obrasData,
        agendaData,
      ] = await Promise.all([
        carregarDocumentosEmpresa(false),
        carregarTecnicosPerfis(),
        carregarContratos(),
        carregarVinculosTecnicosObras(),
        carregarAuditoriaAcessos({ diasAtras: 30 }),
        carregarPacotesFechamento(),
        carregarEnviosDocumentos(),
        carregarConstrutoras(),
        carregarObras(),
        isTecnico ? carregarMinhaAgenda(user?.id).catch(() => []) : Promise.resolve([]),
      ])

      setDocumentos(docsData)
      setTecnicos(tecsData)
      setContratos(contratosData)
      setVinculos(vinculosData)
      setAuditorias(auditoriasData)
      setPacotes(pacotesData)
      setEnvios(enviosData)
      setMinhaAgendaTecnico(agendaData || [])
      setConstrutoras(constData.map((c) => ({ id: c.id, nome: c.nome })))
      setObras(obrasData.map((o) => ({ id: o.id, nome: o.nome, construtoraId: o.construtoraId })))

      const alertasCalculados = calcularAlertasVencimento(docsData, tecsData)
      setAlertas(alertasCalculados)
    } catch (err) {
      console.error('Erro ao carregar dados da Central de Documentos:', err)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarDadosCompletos()
  }, [])

  // Handlers para Documentos Corporativos
  const handleNovoDoc = () => {
    setDocSubstituindo(null)
    setModalUploadDocAberto(true)
  }

  const handleSubstituirDoc = (doc: DocumentoEmpresa) => {
    setDocSubstituindo(doc)
    setModalUploadDocAberto(true)
  }

  const handleDocSalvo = async (doc: Partial<DocumentoEmpresa>, substituirId?: string) => {
    await salvarDocumentoEmpresa(doc, substituirId)
    await carregarDadosCompletos()
  }

  const handleExcluirDoc = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este documento?')) {
      await excluirDocumentoEmpresa(id)
      await carregarDadosCompletos()
    }
  }

  // Handlers para Técnicos
  const handleNovoTecnico = () => {
    setTecnicoEditando(null)
    setModalTecnicoAberto(true)
  }

  const handleEditarTecnico = (tec: TecnicoPerfil) => {
    setTecnicoEditando(tec)
    setModalTecnicoAberto(true)
  }

  const handleTecnicoSalvo = async (tec: TecnicoPerfil) => {
    await carregarDadosCompletos()
  }

  const handleExcluirTecnico = async (id: string) => {
    if (confirm('Deseja excluir este técnico?')) {
      await excluirTecnicoPerfil(id)
      await carregarDadosCompletos()
    }
  }

  // Handlers para Pacotes e Envios
  const handleNovoPacote = () => {
    setModalCriarPacoteAberto(true)
  }

  const handlePacoteSalvo = async (pacote: PacoteFechamento) => {
    await carregarDadosCompletos()
  }

  const handleExcluirPacote = async (id: string) => {
    if (confirm('Deseja excluir este pacote de fechamento?')) {
      await excluirPacoteFechamento(id)
      await carregarDadosCompletos()
    }
  }

  const handleAbrirEnvio = (pacote: PacoteFechamento) => {
    setPacoteParaEnviar(pacote)
    setModalEnvioAberto(true)
  }

  const handleEnvioConcluido = async (envio: EnvioDocumento) => {
    await carregarDadosCompletos()
  }

  // Downloads e Auditoria
  const handleDownloadDoc = async (doc: DocumentoEmpresa) => {
    await registrarAuditoriaAcesso({
      usuarioId: user?.id,
      usuarioNome: profile?.nome || 'Usuário AltGruas',
      usuarioEmail: user?.email || '',
      usuarioPapel: profile?.papel || '',
      tipoDocumento: 'documento_empresa',
      documentoId: doc.id,
      documentoNome: `${doc.nome} (v${doc.versao || 1})`,
      acao: 'baixou',
    })
    window.open(doc.arquivoUrl, '_blank')
  }

  // Resumo Semanal de Auditoria
  const resumoSemanal = gerarResumoSemanal(auditorias)

  // FILTRAGEM DE ACORDO COM O PERFIL:
  // Se for Técnico logado: exibe apenas os documentos/certificados/pacotes DELE ou relacionados aos seus atendimentos/obras.
  // Admin e Gestão continuam vendo tudo normalmente.
  const userEmail = (user?.email || '').toLowerCase().trim()
  const userName = (profile?.nome || user?.user_metadata?.nome_completo || '').toLowerCase().trim()

  // IDs e nomes de técnicos que correspondem ao técnico logado
  const idsTecnicoLogado = new Set<string>()
  const nomesTecnicoLogado = new Set<string>()
  if (isTecnico) {
    if (user?.id) idsTecnicoLogado.add(user.id)
    tecnicos.forEach((t) => {
      const matchEmail = t.email && t.email.toLowerCase().trim() === userEmail
      const matchUserId = t.userId && t.userId === user?.id
      const matchNome = userName && t.nomeCompleto.toLowerCase().trim() === userName
      if (matchEmail || matchUserId || matchNome) {
        idsTecnicoLogado.add(t.id)
        if (t.userId) idsTecnicoLogado.add(t.userId)
        nomesTecnicoLogado.add(t.nomeCompleto.toLowerCase().trim())
      }
    })
  }

  // Obras atendidas pelo técnico
  const obrasTecnicoSet = new Set<string>()
  if (isTecnico) {
    vinculos.forEach((v) => {
      const isTec =
        (v.tecnicoId && idsTecnicoLogado.has(v.tecnicoId)) ||
        (v.tecnico?.userId && idsTecnicoLogado.has(v.tecnico.userId)) ||
        (v.tecnico?.email && v.tecnico.email.toLowerCase().trim() === userEmail) ||
        (v.tecnico?.nomeCompleto &&
          nomesTecnicoLogado.has(v.tecnico.nomeCompleto.toLowerCase().trim()))
      if (isTec) {
        if (v.obraId) obrasTecnicoSet.add(v.obraId)
        if (v.obraNome) obrasTecnicoSet.add(v.obraNome.toLowerCase().trim())
      }
    })
    minhaAgendaTecnico.forEach((ag) => {
      if (ag.obraId) obrasTecnicoSet.add(ag.obraId)
      if (ag.obraNome) obrasTecnicoSet.add(ag.obraNome.toLowerCase().trim())
    })
  }

  // Filtragem de Documentos
  const documentosFiltrados = documentos.filter((d) => {
    if (apenasVersoesAtuais && d.versaoAtual === false) return false
    const matchBusca =
      d.nome.toLowerCase().includes(buscaDoc.toLowerCase()) ||
      d.categoria.toLowerCase().includes(buscaDoc.toLowerCase())
    const matchCat = categoriaDocFiltro === 'todas' || d.categoria === categoriaDocFiltro
    return matchBusca && matchCat
  })

  // Filtragem de Técnicos (Se técnico logado, apenas o próprio perfil)
  const tecnicosFiltrados = tecnicos.filter((t) => {
    if (isTecnico) {
      const isMeuPerfil =
        idsTecnicoLogado.has(t.id) ||
        (t.userId && idsTecnicoLogado.has(t.userId)) ||
        (t.email && t.email.toLowerCase().trim() === userEmail) ||
        (userName && t.nomeCompleto.toLowerCase().trim() === userName)
      if (!isMeuPerfil) return false
    }

    const matchBusca =
      t.nomeCompleto.toLowerCase().includes(buscaTec.toLowerCase()) ||
      t.funcao.toLowerCase().includes(buscaTec.toLowerCase())
    const matchFuncao = funcaoTecFiltro === 'todas' || t.funcao === funcaoTecFiltro
    return matchBusca && matchFuncao
  })

  // Filtragem de Pacotes (Se técnico logado, apenas pacotes que contenham certificados dele ou de suas obras)
  const pacotesFiltrados = pacotes.filter((p) => {
    if (isTecnico) {
      const contemMeuCert =
        p.tecnicosIds.some((tId) => idsTecnicoLogado.has(tId)) ||
        p.itensManifesto.some((item) => {
          if (item.tipo !== 'certificado_tecnico') return false
          const ref = (item.referencia || '').toLowerCase().trim()
          return nomesTecnicoLogado.has(ref) || (userName && ref === userName)
        })
      const ehMinhaObra =
        (p.obraId && obrasTecnicoSet.has(p.obraId)) ||
        (p.obraNome && obrasTecnicoSet.has(p.obraNome.toLowerCase().trim()))

      if (!contemMeuCert && !ehMinhaObra) return false
    }

    const termo = buscaPacote.toLowerCase()
    return (
      p.titulo.toLowerCase().includes(termo) ||
      p.codigo.toLowerCase().includes(termo) ||
      (p.construtoraNome && p.construtoraNome.toLowerCase().includes(termo)) ||
      (p.obraNome && p.obraNome.toLowerCase().includes(termo))
    )
  })

  // Filtragem de Vínculos de Escalação (Se técnico logado, apenas os vínculos dele)
  const vinculosFiltrados = vinculos.filter((v) => {
    if (!isTecnico) return true
    return (
      (v.tecnicoId && idsTecnicoLogado.has(v.tecnicoId)) ||
      (v.tecnico?.userId && idsTecnicoLogado.has(v.tecnico.userId)) ||
      (v.tecnico?.email && v.tecnico.email.toLowerCase().trim() === userEmail) ||
      (v.tecnico?.nomeCompleto &&
        nomesTecnicoLogado.has(v.tecnico.nomeCompleto.toLowerCase().trim())) ||
      (userName &&
        v.tecnico?.nomeCompleto &&
        v.tecnico.nomeCompleto.toLowerCase().trim() === userName)
    )
  })

  // Filtragem de Envios (Se técnico logado, apenas envios de obras atendidas por ele)
  const enviosFiltrados = envios.filter((env) => {
    if (!isTecnico) return true
    return (
      (env.obraId && obrasTecnicoSet.has(env.obraId)) ||
      (env.obraNome && obrasTecnicoSet.has(env.obraNome.toLowerCase().trim()))
    )
  })

  // Filtragem de Alertas de Vencimento (Se técnico logado, apenas alertas dos certificados dele ou docs corporativos)
  const alertasFiltrados = alertas.filter((a) => {
    if (!isTecnico) return true
    if (a.origem === 'documento_empresa') return true
    const ref = (a.referenciaNome || '').toLowerCase().trim()
    return nomesTecnicoLogado.has(ref) || (userName && ref.includes(userName))
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Header Central de Documentos */}
      <div className="bg-[#002B49] text-white p-5 sm:p-6 rounded-2xl shadow-lg border border-[#001D33] relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-[#EA6A1E] text-white text-[10px] font-bold px-2 py-0.5 rounded tracking-wide uppercase shadow-sm">
                Módulo Integrado
              </span>
              <span className="text-blue-200 text-xs font-mono font-medium">v0.0.83</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-1.5">
              Central de Documentos & Fechamento de Contrato
            </h1>
            <p className="text-white/85 text-xs sm:text-sm max-w-2xl mt-1 leading-relaxed">
              Hub unificado para envio de documentos corporativos da AltGruas, pastas de
              certificados dos técnicos, montagem de pacotes de fechamento para construtoras e
              rastreio de envios.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={carregarDadosCompletos}
              disabled={carregando}
              className="bg-white/15 hover:bg-white/25 text-white border-white/30 font-semibold text-xs shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 mr-1.5 ${carregando ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>

            {podeGerenciar && (
              <Button
                onClick={handleNovoPacote}
                className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs shadow-md"
              >
                <Package className="w-4 h-4 mr-2" />
                Montar Pacote de Fechamento
              </Button>
            )}
          </div>
        </div>

        {/* Banner de Status Rápido */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-white/20 text-xs relative z-10">
          <div className="bg-white/15 backdrop-blur-sm p-3 rounded-xl border border-white/15 shadow-sm">
            <span className="text-blue-100 block text-[11px] font-medium">
              Docs da Empresa (Vigentes)
            </span>
            <span className="text-xl sm:text-2xl font-black text-white mt-0.5 block">
              {documentos.filter((d) => d.versaoAtual !== false).length}
            </span>
          </div>

          <div className="bg-white/15 backdrop-blur-sm p-3 rounded-xl border border-white/15 shadow-sm">
            <span className="text-blue-100 block text-[11px] font-medium">
              {isTecnico ? 'Seus Certificados' : 'Técnicos Habilitados'}
            </span>
            <span className="text-xl sm:text-2xl font-black text-white mt-0.5 block">
              {isTecnico
                ? tecnicosFiltrados.reduce((acc, t) => acc + (t.certificados?.length || 0), 0)
                : tecnicos.filter((t) => t.status === 'ativo').length}
            </span>
          </div>

          <div className="bg-white/15 backdrop-blur-sm p-3 rounded-xl border border-white/15 shadow-sm">
            <span className="text-blue-100 block text-[11px] font-medium">
              {isTecnico ? 'Pacotes das Suas Obras' : 'Pacotes Criados'}
            </span>
            <span className="text-xl sm:text-2xl font-black text-white mt-0.5 block">
              {pacotesFiltrados.length}
            </span>
          </div>

          <div className="bg-white/15 backdrop-blur-sm p-3 rounded-xl border border-white/15 shadow-sm">
            <span className="text-blue-100 block text-[11px] font-medium">
              Alertas de Vencimento
            </span>
            <span
              className={`text-xl sm:text-2xl font-black mt-0.5 block ${
                alertasFiltrados.some((a) => a.gravidade === 'vencido')
                  ? 'text-amber-300'
                  : 'text-emerald-300'
              }`}
            >
              {alertasFiltrados.length}
            </span>
          </div>
        </div>
      </div>
      {/* Regra NeRo Inline */}
      <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong>Regra NeRo e Validade Jurídica:</strong> O AltGruas Control centraliza o envio,
          organiza o histórico de versões e alerta prazos com antecedência para apoiar o cumprimento
          de NR-18 e NR-35. O app não substitui o ateste legal dos órgãos competentes — a validade
          jurídica corresponde sempre à data expressa nos documentos originais expedidos por CREA,
          órgãos públicos e entidades formadoras.
        </div>
      </div>
      {/* Abas da Central de Documentos */}
      <Tabs defaultValue="pacotes" className="space-y-4">
        <TabsList className="bg-slate-200/80 p-1 flex-wrap h-auto gap-1 rounded-xl border border-slate-300">
          <TabsTrigger
            value="pacotes"
            className="data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-700 text-xs font-semibold rounded-lg"
          >
            <Package className="w-3.5 h-3.5 mr-1.5 text-[#EA6A1E]" />
            Pacotes de Fechamento ({pacotesFiltrados.length})
          </TabsTrigger>
          <TabsTrigger
            value="empresa"
            className="data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-700 text-xs font-semibold rounded-lg"
          >
            <FileText className="w-3.5 h-3.5 mr-1.5 text-[#002B49]" />
            Biblioteca da Empresa ({documentosFiltrados.length})
          </TabsTrigger>
          <TabsTrigger
            value="tecnicos"
            className="data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-700 text-xs font-semibold rounded-lg"
          >
            <Users className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
            {isTecnico ? 'Meus Certificados' : 'Biblioteca dos Técnicos'} (
            {tecnicosFiltrados.length})
          </TabsTrigger>
          <TabsTrigger
            value="escalacao"
            className="data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-700 text-xs font-semibold rounded-lg"
          >
            <UserCheck className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            {isTecnico ? 'Minhas Escalações' : 'Escalação em Obras'} ({vinculosFiltrados.length})
          </TabsTrigger>
          <TabsTrigger
            value="envios"
            className="data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-700 text-xs font-semibold rounded-lg"
          >
            <Send className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
            Histórico de Envios ({enviosFiltrados.length})
          </TabsTrigger>
          <TabsTrigger
            value="alertas"
            className="data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-700 text-xs font-semibold rounded-lg"
          >
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
            Alertas de Vencimento ({alertasFiltrados.length})
          </TabsTrigger>
          <TabsTrigger
            value="auditoria"
            className="data-[state=active]:bg-white data-[state=active]:text-slate-900 text-slate-700 text-xs font-semibold rounded-lg"
          >
            <History className="w-3.5 h-3.5 mr-1.5 text-slate-600" />
            Auditoria & Resumo
          </TabsTrigger>
        </TabsList>

        {/* ======================================================== */}
        {/* ABA 1: PACOTES DE FECHAMENTO (DESTAQUE PRINCIPAL DO TASK) */}
        {/* ======================================================== */}
        <TabsContent value="pacotes" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <Input
                placeholder="Buscar pacote por código, cliente ou obra..."
                className="pl-9 h-9 text-xs"
                value={buscaPacote}
                onChange={(e) => setBuscaPacote(e.target.value)}
              />
            </div>

            {podeGerenciar && (
              <Button
                onClick={handleNovoPacote}
                size="sm"
                className="bg-[#002B49] hover:bg-[#072433] text-white text-xs font-bold shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5 text-[#EA6A1E]" />
                Criar Novo Pacote
              </Button>
            )}
          </div>

          {pacotesFiltrados.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-slate-500 space-y-3">
                <Package className="w-12 h-12 text-slate-300 mx-auto" />
                <div>
                  <h3 className="font-semibold text-slate-700">
                    Nenhum pacote de fechamento montado
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    Reúna os documentos corporativos da AltGruas e os certificados dos técnicos que
                    atuarão na obra em um dossiê único para envio ao cliente.
                  </p>
                </div>
                {podeGerenciar && (
                  <Button
                    onClick={handleNovoPacote}
                    size="sm"
                    className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold"
                  >
                    Montar Primeiro Pacote
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pacotesFiltrados.map((pacote) => {
                const totalDocs = pacote.itensManifesto.length
                const totalDocsEmpresa = pacote.itensManifesto.filter(
                  (i) => i.tipo === 'documento_empresa',
                ).length
                const totalCerts = pacote.itensManifesto.filter(
                  (i) => i.tipo === 'certificado_tecnico',
                ).length

                return (
                  <Card
                    key={pacote.id}
                    className="hover:shadow-md transition-shadow border-slate-200"
                  >
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant="outline"
                          className="font-mono text-xs text-[#002B49] border-[#002B49]/40 bg-blue-50/60 font-bold"
                        >
                          {pacote.codigo}
                        </Badge>
                        <Badge
                          className={`text-[10px] ${
                            pacote.status === 'enviado'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          {pacote.status === 'enviado'
                            ? 'Transmitido ao Cliente'
                            : 'Pronto para Envio'}
                        </Badge>
                      </div>

                      <CardTitle className="text-sm font-bold text-slate-900 mt-2 line-clamp-1">
                        {pacote.titulo}
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-600 flex items-center gap-1.5 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-[#EA6A1E] shrink-0" />
                        <span className="font-medium truncate">{pacote.construtoraNome}</span>
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="p-4 pt-1 space-y-3 text-xs">
                      {pacote.obraNome && (
                        <div className="text-[11px] text-slate-500">
                          <strong>Obra:</strong> {pacote.obraNome}
                        </div>
                      )}

                      {pacote.descricao && (
                        <p className="text-slate-600 text-[11px] line-clamp-2 bg-slate-50 p-2 rounded">
                          {pacote.descricao}
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200 text-[11px]">
                        <div>
                          <span className="text-slate-500 block text-[10px] font-medium">
                            Docs da Empresa
                          </span>
                          <span className="font-bold text-[#002B49]">{totalDocsEmpresa} docs</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] font-medium">
                            Certificados Técnicos
                          </span>
                          <span className="font-bold text-emerald-700">{totalCerts} certs</span>
                        </div>
                      </div>

                      {/* Ações em 1 ou 2 cliques */}
                      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-[11px] font-bold text-[#002B49] hover:bg-blue-50 border-[#002B49]/30"
                          onClick={() => imprimirOuSalvarDossiePacote(pacote)}
                        >
                          <Printer className="w-3 h-3 mr-1 text-[#002B49]" />
                          Gerar Dossiê PDF
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-[11px] text-slate-700 hover:bg-slate-100 font-semibold"
                          onClick={() => baixarManifestoPacote(pacote)}
                        >
                          <Download className="w-3 h-3 mr-1" />
                          Manifesto
                        </Button>

                        {podeGerenciar && (
                          <Button
                            size="sm"
                            className="h-8 text-[11px] bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold shadow-sm"
                            onClick={() => handleAbrirEnvio(pacote)}
                          >
                            <Send className="w-3 h-3 mr-1" />
                            Enviar ao Cliente
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* ABA 2: BIBLIOTECA DA EMPRESA (COM CONTROLE DE VERSÃO) */}
        {/* ======================================================== */}
        <TabsContent value="empresa" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <Input
                  placeholder="Buscar certidão, ART, CREA, seguro..."
                  className="pl-9 h-9 text-xs"
                  value={buscaDoc}
                  onChange={(e) => setBuscaDoc(e.target.value)}
                />
              </div>

              <select
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm"
                value={categoriaDocFiltro}
                onChange={(e) => setCategoriaDocFiltro(e.target.value)}
              >
                <option value="todas">Todas as categorias</option>
                {CATEGORIAS_DOCUMENTOS_EMPRESA.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer ml-1">
                <input
                  type="checkbox"
                  checked={apenasVersoesAtuais}
                  onChange={(e) => setApenasVersoesAtuais(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Apenas versões atuais
              </label>
            </div>

            {podeGerenciar && (
              <Button
                onClick={handleNovoDoc}
                size="sm"
                className="bg-[#002B49] hover:bg-[#072433] text-white text-xs font-bold shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5 text-[#EA6A1E]" />
                Adicionar Documento
              </Button>
            )}
          </div>

          {documentosFiltrados.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-slate-500">
                <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold">Nenhum documento corporativo encontrado</p>
                <p className="text-xs text-slate-400 mt-1">
                  Cadastre CNPJ, Contrato Social, ARTs, CREA, Seguro e PCMSO.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {documentosFiltrados.map((doc) => {
                const semVal = doc.semValidade || !doc.dataVencimento
                const ehVersaoAnterior = doc.versaoAtual === false

                return (
                  <Card
                    key={doc.id}
                    className={`border transition-all ${
                      ehVersaoAnterior
                        ? 'opacity-70 bg-slate-50 border-dashed border-slate-300'
                        : 'border-slate-200 hover:border-altgruas-blue/50'
                    }`}
                  >
                    <CardHeader className="p-3.5 pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-[#EA6A1E] block">
                            {doc.categoria}
                          </span>
                          <CardTitle className="text-sm font-bold text-slate-900 truncate">
                            {doc.nome}
                          </CardTitle>
                        </div>

                        <div className="flex items-center gap-1">
                          <Badge
                            variant="outline"
                            className="font-mono text-[10px] text-[#002B49] border-[#002B49]/30 bg-blue-50/50 font-bold"
                          >
                            v{doc.versao || 1}
                          </Badge>
                          {ehVersaoAnterior && (
                            <Badge variant="secondary" className="text-[9px]">
                              Histórico
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-3.5 pt-0 space-y-2.5 text-xs">
                      {doc.descricao && (
                        <p className="text-slate-600 text-[11px] line-clamp-2">{doc.descricao}</p>
                      )}

                      <div className="flex items-center justify-between text-[11px] text-slate-500 bg-slate-50 p-2 rounded">
                        <div>
                          <span className="block text-[10px] text-slate-400">Emissão</span>
                          <span>{new Date(doc.dataEmissao).toLocaleDateString('pt-BR')}</span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] text-slate-400">Validade</span>
                          {semVal ? (
                            <span className="text-emerald-700 font-medium">
                              Vigente (Sem Validade)
                            </span>
                          ) : (
                            <span
                              className={`font-semibold ${
                                doc.status === 'vencido'
                                  ? 'text-red-600'
                                  : doc.status === 'alerta'
                                    ? 'text-amber-600'
                                    : 'text-slate-700'
                              }`}
                            >
                              {new Date(doc.dataVencimento!).toLocaleDateString('pt-BR')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Botões de Ação */}
                      <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-[#002B49] hover:text-[#002B49] hover:bg-blue-50 px-2 font-bold"
                          onClick={() => handleDownloadDoc(doc)}
                        >
                          <Download className="w-3 h-3 mr-1 text-[#002B49]" />
                          Baixar PDF
                        </Button>

                        {podeGerenciar && !ehVersaoAnterior && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] text-[#EA6A1E] border-[#EA6A1E]/40 hover:bg-orange-50 px-2 font-semibold"
                              onClick={() => handleSubstituirDoc(doc)}
                            >
                              <History className="w-3 h-3 mr-1" />
                              Nova Versão
                            </Button>

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 text-red-500 hover:text-red-700 hover:bg-red-50 px-1.5"
                              onClick={() => handleExcluirDoc(doc.id)}
                            >
                              Excluir
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* ABA 3: BIBLIOTECA DOS TÉCNICOS (PASTAS DE CERTIFICADOS) */}
        {/* ======================================================== */}
        <TabsContent value="tecnicos" className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <Input
                  placeholder="Buscar técnico por nome ou função..."
                  className="pl-9 h-9 text-xs"
                  value={buscaTec}
                  onChange={(e) => setBuscaTec(e.target.value)}
                />
              </div>

              <select
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm capitalize"
                value={funcaoTecFiltro}
                onChange={(e) => setFuncaoTecFiltro(e.target.value)}
              >
                <option value="todas">Todas as funções</option>
                <option value="operador de grua">Operador de grua</option>
                <option value="sinaleiro">Sinaleiro</option>
                <option value="técnico de montagem">Técnico de montagem</option>
                <option value="mecânico de manutenção">Mecânico de manutenção</option>
                <option value="técnico de segurança">Técnico de segurança</option>
              </select>
            </div>

            {podeGerenciar && (
              <Button
                onClick={handleNovoTecnico}
                size="sm"
                className="bg-[#002B49] hover:bg-[#072433] text-white text-xs font-bold shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5 text-[#EA6A1E]" />
                Novo Profissional
              </Button>
            )}
          </div>

          {tecnicosFiltrados.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-slate-500">
                <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold">Nenhum profissional encontrado</p>
                <p className="text-xs text-slate-400 mt-1">
                  Cadastre montadores, operadores e sinaleiros com suas pastas de certificados.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tecnicosFiltrados.map((tec) => {
                const validacao = validarEscalacaoTecnico(tec)
                const certs = tec.certificados || []

                return (
                  <Card key={tec.id} className="border-slate-200 hover:shadow-md transition-shadow">
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-start gap-3">
                        <Avatar className="w-12 h-12 border border-slate-200">
                          <AvatarImage src={tec.fotoUrl} alt={tec.nomeCompleto} />
                          <AvatarFallback className="bg-[#002B49] text-white font-bold text-xs">
                            {tec.nomeCompleto.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <CardTitle className="text-sm font-bold text-slate-900 truncate">
                              {tec.nomeCompleto}
                            </CardTitle>
                            {!validacao.apto ? (
                              <Badge variant="destructive" className="text-[9px] px-1.5 py-0 h-4">
                                Bloqueado
                              </Badge>
                            ) : (
                              <Badge className="bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0 h-4 border-emerald-300">
                                Apto
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-slate-500 capitalize block">
                            {tec.funcao}
                          </span>
                          <span className="text-[11px] text-slate-400 block truncate">
                            {tec.experienciaTempo || 'Experiência comprovada'}
                          </span>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-4 pt-1 space-y-3 text-xs">
                      {/* Alerta de Validação */}
                      {!validacao.apto ? (
                        <div className="p-2 rounded bg-red-50 border border-red-200 text-[11px] text-red-800 flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                          <span>{validacao.motivoBloqueio}</span>
                        </div>
                      ) : (
                        <div className="p-2 rounded bg-emerald-50/60 border border-emerald-200 text-[11px] text-emerald-800 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Certificados obrigatórios vigentes para escalação.</span>
                        </div>
                      )}

                      {/* Lista resumida de certificados */}
                      <div className="space-y-1">
                        <span className="font-semibold text-slate-700 text-[11px] block">
                          Pasta de Habilitações ({certs.length}):
                        </span>
                        {certs.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic">
                            Nenhum certificado anexado.
                          </p>
                        ) : (
                          <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                            {certs.slice(0, 4).map((c) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between text-[11px] bg-slate-50 px-2 py-1 rounded"
                              >
                                <span className="font-medium truncate max-w-[170px]">
                                  {c.curso}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {c.dataValidade
                                    ? new Date(c.dataValidade).toLocaleDateString('pt-BR')
                                    : 'Vigente'}
                                </span>
                              </div>
                            ))}
                            {certs.length > 4 && (
                              <span className="text-[10px] text-slate-400 block text-center">
                                + {certs.length - 4} outros certificados
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Ações */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs text-[#002B49] border-[#002B49]/30 hover:bg-blue-50 font-bold"
                          onClick={() => handleEditarTecnico(tec)}
                        >
                          <FolderOpen className="w-3 h-3 mr-1 text-[#002B49]" />
                          Abrir Pasta Completa
                        </Button>

                        {podeGerenciar && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-red-500 hover:text-red-700 hover:bg-red-50 px-2"
                            onClick={() => handleExcluirTecnico(tec.id)}
                          >
                            Excluir
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* ABA 4: ESCALAÇÃO EM OBRAS & VALIDAÇÃO */}
        {/* ======================================================== */}
        <TabsContent value="escalacao" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Técnicos Escalados nos Canteiros de Obras
              </h3>
              <p className="text-xs text-slate-500">
                O sistema valida se os certificados dos técnicos estão vigentes antes e durante a
                permanência no canteiro.
              </p>
            </div>

            {podeGerenciar && (
              <Button
                size="sm"
                onClick={() => setModalVincularTecAberto(true)}
                className="bg-[#002B49] hover:bg-[#072433] text-white text-xs font-bold shadow-sm"
              >
                <Plus className="w-3.5 h-3.5 mr-1.5 text-[#EA6A1E]" />
                Escalar Técnico
              </Button>
            )}
          </div>

          {vinculosFiltrados.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-slate-500">
                <UserCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold">
                  {isTecnico
                    ? 'Nenhuma escalação ativa registrada para o seu perfil no momento'
                    : 'Nenhum técnico escalado em obra no momento'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {isTecnico
                    ? 'Suas escalações nos canteiros de obras aparecerão aqui assim que cadastradas pela gestão AltGruas.'
                    : 'Vincule técnicos capacitados para liberar o acesso nos canteiros das construtoras parceiras.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="bg-white border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b text-slate-600 font-semibold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Técnico</th>
                      <th className="p-3">Obra / Construtora</th>
                      <th className="p-3">Função Designada</th>
                      <th className="p-3">Início</th>
                      <th className="p-3">Status de Escalação</th>
                      <th className="p-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {vinculosFiltrados.map((v) => {
                      const tec = v.tecnico
                      const validacao = validarEscalacaoTecnico(tec)
                      const bloqueado = !validacao.apto || v.statusEscalacao === 'bloqueado_vencido'

                      return (
                        <tr key={v.id} className={bloqueado ? 'bg-red-50/40' : ''}>
                          <td className="p-3 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              <Avatar className="w-7 h-7">
                                <AvatarImage src={tec?.fotoUrl} />
                                <AvatarFallback className="text-[10px] bg-[#002B49] text-white font-bold">
                                  {tec ? tec.nomeCompleto.substring(0, 2).toUpperCase() : 'TC'}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <span>{tec?.nomeCompleto || 'Técnico'}</span>
                                <span className="block text-[10px] text-slate-400 capitalize">
                                  {tec?.funcao}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="p-3">
                            <div className="font-medium text-slate-800">
                              {v.obraNome || 'Todas as obras'}
                            </div>
                            <div className="text-[10px] text-slate-400">{v.construtoraNome}</div>
                          </td>

                          <td className="p-3 capitalize">{v.funcaoDesignada || tec?.funcao}</td>
                          <td className="p-3">
                            {new Date(v.dataInicio).toLocaleDateString('pt-BR')}
                          </td>

                          <td className="p-3">
                            {bloqueado ? (
                              <div className="flex items-center gap-1.5 text-red-700 font-bold">
                                <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                                <span>Bloqueado (Certificado Vencido)</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>Apto / Liberado</span>
                              </div>
                            )}
                          </td>

                          <td className="p-3 text-right">
                            {podeGerenciar && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 text-red-500 hover:text-red-700 hover:bg-red-50"
                                onClick={async () => {
                                  if (confirm('Deseja desvincular o técnico desta obra?')) {
                                    await excluirVinculoTecnicoObra(v.id)
                                    await carregarDadosCompletos()
                                  }
                                }}
                              >
                                Desvincular
                              </Button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* ABA 5: HISTÓRICO DE ENVIOS DE DOCUMENTOS AO CLIENTE */}
        {/* ======================================================== */}
        <TabsContent value="envios" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Registro de Transmissões & Histórico de Envios
              </h3>
              <p className="text-xs text-slate-500">
                Rastreio completo de quais versões e documentos foram enviados para cada cliente e
                obra.
              </p>
            </div>
          </div>

          {enviosFiltrados.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-slate-500">
                <Send className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold">
                  {isTecnico
                    ? 'Nenhum envio para as suas obras registrado ainda'
                    : 'Nenhum envio registrado ainda'}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {isTecnico
                    ? 'Quando um pacote das obras que você atende for enviado à construtora, o registro de transmissão constará aqui.'
                    : 'Monte um pacote de fechamento e clique em "Enviar ao Cliente" para registrar a primeira transmissão.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="bg-white border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b text-slate-600 font-semibold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Data e Hora</th>
                      <th className="p-3">Pacote / Título</th>
                      <th className="p-3">Cliente / Construtora</th>
                      <th className="p-3">Destinatário</th>
                      <th className="p-3">Canal</th>
                      <th className="p-3">Versão</th>
                      <th className="p-3">Enviado Por</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enviosFiltrados.map((env) => (
                      <tr key={env.id} className="hover:bg-slate-50/60">
                        <td className="p-3 text-slate-500 font-mono text-[11px]">
                          {new Date(env.createdAt).toLocaleDateString('pt-BR')}{' '}
                          {new Date(env.createdAt).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>

                        <td className="p-3 font-semibold text-slate-900">
                          {env.titulo}
                          {env.pacoteTitulo && (
                            <span className="block text-[10px] text-slate-400">
                              {env.pacoteTitulo}
                            </span>
                          )}
                        </td>

                        <td className="p-3">
                          <span className="font-medium text-slate-800">{env.construtoraNome}</span>
                          {env.obraNome && (
                            <span className="block text-[10px] text-slate-500">{env.obraNome}</span>
                          )}
                        </td>

                        <td className="p-3">
                          <span className="text-slate-800">{env.destinatarioNome}</span>
                          {env.destinatarioEmail && (
                            <span className="block text-[10px] text-slate-400">
                              {env.destinatarioEmail}
                            </span>
                          )}
                        </td>

                        <td className="p-3">
                          <Badge variant="outline" className="text-[10px] capitalize">
                            {env.canalEnvio.replace('_', ' ')}
                          </Badge>
                        </td>

                        <td className="p-3 font-mono font-bold text-[#002B49]">
                          v{env.versaoEnviada}
                        </td>

                        <td className="p-3 text-slate-600">{env.enviadoPorNome}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* ABA 6: ALERTAS DE VENCIMENTO INTEGRADAS */}
        {/* ======================================================== */}
        <TabsContent value="alertas" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Painel Preventivo de Vencimento de Documentos e Certificados
              </h3>
              <p className="text-xs text-slate-500">
                Varredura automática em tempo real: CREA, ASO, ART, PCMSO, Apólice de Seguro e NRs
                dos técnicos.
              </p>
            </div>
          </div>

          {alertasFiltrados.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-emerald-700 bg-emerald-50/40 border-emerald-200">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
                <p className="text-sm font-bold">
                  Nenhum documento ou certificado vencido ou a vencer nos próximos 60 dias!
                </p>
                <p className="text-xs text-emerald-600 mt-1">
                  {isTecnico
                    ? 'Seus certificados e os documentos corporativos vigentes estão dentro do prazo de validade.'
                    : 'Todos os documentos da AltGruas e dos técnicos habilitados estão em conformidade de prazo.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {alertasFiltrados.map((alerta) => {
                const vencido = alerta.gravidade === 'vencido'
                const critico = alerta.gravidade === 'critico'

                return (
                  <div
                    key={alerta.id}
                    className={`p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                      vencido
                        ? 'bg-red-50 border-red-300 text-red-950'
                        : critico
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {vencido ? (
                          <AlertTriangle className="w-5 h-5 text-red-600" />
                        ) : (
                          <Clock className="w-5 h-5 text-amber-600" />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{alerta.titulo}</span>
                          <Badge
                            className={`text-[9px] ${
                              vencido
                                ? 'bg-red-600 text-white'
                                : critico
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {vencido
                              ? 'VENCIDO'
                              : critico
                                ? `Vence em ${alerta.diasParaVencer} dias`
                                : `Vence em ${alerta.diasParaVencer} dias`}
                          </Badge>
                        </div>

                        <div className="text-[11px] text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#002B49]">{alerta.referenciaNome}</span>
                          <span>•</span>
                          <span>{alerta.categoriaOuCurso}</span>
                          <span>•</span>
                          <span>
                            Vencimento:{' '}
                            {new Date(alerta.dataVencimento).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {alerta.arquivoUrl && (
                        <Button variant="outline" size="sm" className="h-7 text-xs" asChild>
                          <a href={alerta.arquivoUrl} target="_blank" rel="noopener noreferrer">
                            Ver Documento
                          </a>
                        </Button>
                      )}

                      {podeGerenciar && alerta.origem === 'documento_empresa' && (
                        <Button
                          size="sm"
                          className="h-7 text-xs bg-[#002B49] hover:bg-[#072433] text-white font-bold"
                          onClick={() => {
                            const doc = documentos.find((d) => `doc-${d.id}` === alerta.id)
                            if (doc) handleSubstituirDoc(doc)
                          }}
                        >
                          Atualizar / Renovar
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ======================================================== */}
        {/* ABA 7: AUDITORIA DE ACESSOS & RESUMO SEMANAL */}
        {/* ======================================================== */}
        <TabsContent value="auditoria" className="space-y-4">
          {/* Card Resumo Semanal */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4">
                <span className="text-xs text-slate-600 font-medium block">
                  Total Acessos (7 dias)
                </span>
                <span className="text-2xl font-black text-[#002B49]">
                  {resumoSemanal.totalAcessos}
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  {resumoSemanal.periodoInicio} a {resumoSemanal.periodoFim}
                </span>
              </CardContent>
            </Card>

            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4">
                <span className="text-xs text-slate-600 font-medium block">Visualizações</span>
                <span className="text-2xl font-black text-slate-800">
                  {resumoSemanal.totalVisualizacoes}
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">Pelo portal ou admin</span>
              </CardContent>
            </Card>

            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4">
                <span className="text-xs text-slate-600 font-medium block">
                  Downloads Realizados
                </span>
                <span className="text-2xl font-black text-[#EA6A1E]">
                  {resumoSemanal.totalDownloads}
                </span>
                <span className="text-[10px] text-slate-500 block mt-1">
                  PDFs e pacotes baixados
                </span>
              </CardContent>
            </Card>

            <Card className="bg-slate-50 border-slate-200">
              <CardContent className="p-4">
                <span className="text-xs text-slate-500 block">Construtoras Ativas</span>
                <span className="text-2xl font-bold text-emerald-700">
                  {resumoSemanal.construtorasDistintas}
                </span>
                <span className="text-[10px] text-slate-400 block mt-1">Clientes acessando</span>
              </CardContent>
            </Card>
          </div>

          {/* Histórico Geral de Logs de Auditoria */}
          <Card>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-bold text-slate-800">
                Log Detalhado de Rastreabilidade e Auditoria
              </CardTitle>
              <CardDescription className="text-xs">
                Registra quem abriu, baixou ou enviou cada documento e pacote corporativo.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b text-slate-600 font-semibold uppercase text-[10px] sticky top-0">
                    <tr>
                      <th className="p-3">Data e Hora</th>
                      <th className="p-3">Usuário</th>
                      <th className="p-3">Empresa / Construtora</th>
                      <th className="p-3">Ação</th>
                      <th className="p-3">Documento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditorias.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono text-slate-500 text-[11px]">
                          {new Date(a.createdAt).toLocaleDateString('pt-BR')}{' '}
                          {new Date(a.createdAt).toLocaleTimeString('pt-BR')}
                        </td>
                        <td className="p-3 font-medium text-slate-800">{a.usuarioNome}</td>
                        <td className="p-3 text-slate-600">
                          {a.construtoraNome || 'Equipe Interna'}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant="secondary"
                            className={`text-[10px] capitalize ${
                              a.acao === 'enviou'
                                ? 'bg-sky-100 text-sky-800'
                                : a.acao === 'gerou_pacote'
                                  ? 'bg-purple-100 text-purple-800'
                                  : a.acao === 'baixou'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            {a.acao.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="p-3 font-medium text-slate-900">{a.documentoNome}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ModalUploadDocumentoEmpresa
        aberto={modalUploadDocAberto}
        onClose={() => setModalUploadDocAberto(false)}
        onSalvo={handleDocSalvo}
        documentoSubstituindo={docSubstituindo}
      />
      <ModalTecnicoPerfil
        aberto={modalTecnicoAberto}
        onClose={() => setModalTecnicoAberto(false)}
        onSalvo={handleTecnicoSalvo}
        tecnico={tecnicoEditando}
      />
      <ModalVincularTecnico
        aberto={modalVincularTecAberto}
        onClose={() => setModalVincularTecAberto(false)}
        onSalvo={async () => {
          await carregarDadosCompletos()
        }}
        tecnicos={tecnicos}
        obras={obras}
        construtoras={construtoras}
        contratos={contratos}
      />
      <ModalCriarPacoteFechamento
        aberto={modalCriarPacoteAberto}
        onClose={() => setModalCriarPacoteAberto(false)}
        onSalvo={handlePacoteSalvo}
        construtoras={construtoras}
        contratos={contratos}
        obras={obras}
        documentosEmpresa={documentos}
        tecnicos={tecnicos}
      />
      <ModalRegistrarEnvio
        aberto={modalEnvioAberto}
        onClose={() => setModalEnvioAberto(false)}
        pacote={pacoteParaEnviar}
        onEnviado={handleEnvioConcluido}
      />
    </div>
  )
}

export default DocumentosContratosAdmin
