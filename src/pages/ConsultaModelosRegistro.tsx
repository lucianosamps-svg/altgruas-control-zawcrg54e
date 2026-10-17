import React, { useState, useMemo } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import {
  FileCheck2,
  ArrowLeft,
  BookOpen,
  Layers,
  ShieldCheck,
  CheckCircle2,
  FileText,
  AlertTriangle,
  ClipboardList,
  Wrench,
  Sparkles,
  Info,
  ChevronRight,
  ExternalLink,
  Lock,
  Clock,
  UserCheck,
  ShieldAlert,
  FileSpreadsheet,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { TIPOS_REGISTRO_NERO } from '@/data/matrizPopNeroData'
import {
  MODELOS_REGISTRO_NERO,
  normalizarTipoRegistroSlug,
  obterModeloRegistro,
  ModeloRegistroNeRoInfo,
} from '@/data/modelosRegistroData'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

export default function ConsultaModelosRegistro() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { popsNeRo } = useApp()
  const { canAcessarMatrizPop } = useAuth()

  // Parâmetros de URL: tipo de registro e POP de origem (se vindo de um POP)
  const tipoParam = searchParams.get('tipo') || 'checklist-pre-operacao'
  const popOrigemParam = searchParams.get('pop') // ex: '1', '19', 'POP 01'

  const modeloAtual: ModeloRegistroNeRoInfo = useMemo(() => {
    return obterModeloRegistro(tipoParam)
  }, [tipoParam])

  // POP de origem resolvido a partir do parâmetro
  const popOrigem = useMemo(() => {
    if (!popOrigemParam) return null
    const num = parseInt(popOrigemParam, 10)
    if (!isNaN(num)) {
      return popsNeRo.find((p) => p.numero === num) || null
    }
    const cleanNum = parseInt(popOrigemParam.replace(/\D/g, ''), 10)
    if (!isNaN(cleanNum)) {
      return popsNeRo.find((p) => p.numero === cleanNum) || null
    }
    return popsNeRo.find((p) => p.codigo.toLowerCase() === popOrigemParam.toLowerCase()) || null
  }, [popsNeRo, popOrigemParam])

  // Sub-aba ativa quando o modelo possuir checklists por tipo de equipamento
  const [abaChecklistEquipamento, setAbaChecklistEquipamento] = useState<string>('0')
  const [filtroCategoriaChecklist, setFiltroCategoriaChecklist] = useState<string>('todas')

  const handleMudarTipo = (novoSlug: string) => {
    const novosParams = new URLSearchParams(searchParams)
    novosParams.set('tipo', novoSlug)
    setSearchParams(novosParams)
    setAbaChecklistEquipamento('0')
    setFiltroCategoriaChecklist('todas')
  }

  if (!canAcessarMatrizPop) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto my-12 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">
            Acesso Restrito aos Modelos de Registro
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            A consulta técnica aos modelos normativos dos 10 tipos de registro do ecossistema NeRo é
            restrita a Administradores, Gestores de Frota, Técnicos de Diagnóstico e Profissionais
            de SST.
          </p>
        </div>
        <Button
          onClick={() => navigate('/pops-nero')}
          className="bg-[#002B49] hover:bg-[#072433] text-white text-xs font-bold"
        >
          Voltar para POPs NeRo
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto pb-12">
      {/* NAVEGAÇÃO SUPERIOR / BREADCRUMB */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (popOrigem) {
                navigate(`/pops-nero/${popOrigem.numero}`)
              } else {
                navigate('/pops-nero')
              }
            }}
            className="text-xs font-semibold h-8 gap-1 border-slate-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{popOrigem ? `Voltar ao ${popOrigem.codigo}` : 'Voltar aos POPs'}</span>
          </Button>

          <Link to="/pops-nero">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs font-semibold h-8 text-[#002B49] hover:bg-[#002B49]/10 gap-1"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#EA6A1E]" />
              <span>Catálogo 56 POPs</span>
            </Button>
          </Link>

          <Link to="/matriz-pop">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs font-semibold h-8 text-[#002B49] hover:bg-[#002B49]/10 gap-1"
            >
              <Layers className="w-3.5 h-3.5 text-[#002B49]" />
              <span>Matriz POP × Registro</span>
            </Button>
          </Link>
        </div>

        {/* SELO DE MODO CONSULTA / AUDITORIA */}
        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
            <Lock className="w-3 h-3 text-[#EA6A1E]" />
            <span>Modo Consulta Técnica / Somente Leitura</span>
          </span>
        </div>
      </div>

      {/* SELO DE CONTEXTO: VINDO DO POP (QUANDO ACIONADO A PARTIR DE UM POP) */}
      {popOrigem && (
        <div className="p-3.5 md:p-4 rounded-2xl bg-gradient-to-r from-[#002B49]/10 via-[#EA6A1E]/10 to-white border border-[#002B49]/30 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2 rounded-xl bg-[#002B49] text-white font-mono font-bold text-xs shrink-0 shadow-xs">
              {popOrigem.codigo}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#002B49]">
                  Referência técnica originada do POP:
                </span>
                <Badge
                  variant="secondary"
                  className="text-[10px] font-bold bg-amber-100 text-amber-900 border-amber-200"
                >
                  {popOrigem.revisao || 'Rev. 01'}
                </Badge>
                <Badge variant="outline" className="text-[10px] font-medium text-slate-600">
                  {popOrigem.categoria}
                </Badge>
              </div>
              <h4 className="text-xs md:text-sm font-bold text-slate-900 mt-0.5">
                {popOrigem.titulo}
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#EA6A1E]" /> Quando registrar:{' '}
                <strong className="text-slate-700 font-semibold">
                  {popOrigem.quandoRegistrar}
                </strong>
              </p>
            </div>
          </div>

          <Link to={`/pops-nero/${popOrigem.numero}`}>
            <Button
              size="sm"
              variant="outline"
              className="text-xs font-bold text-[#002B49] border-[#002B49]/30 hover:bg-[#002B49]/10 shrink-0 h-8 gap-1"
            >
              <span>Ver Diagnóstico & Risco do POP</span>
              <ChevronRight className="w-3 h-3 text-[#EA6A1E]" />
            </Button>
          </Link>
        </div>
      )}

      {/* CABEÇALHO DO MODELO DE REGISTRO */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#002B49] text-white shadow-xs">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <h1 className="text-xl md:text-2xl font-black text-[#002B49] tracking-tight">
                Modelos de Registro NeRo
              </h1>{' '}
            </div>
            <p className="text-xs md:text-sm text-slate-600 mt-1 max-w-3xl">
              {modeloAtual.subtitulo}
            </p>
          </div>

          <Badge
            variant="secondary"
            className="text-xs font-bold px-3 py-1 bg-emerald-100 text-emerald-900 border-emerald-300 self-start sm:self-auto shrink-0"
          >
            {modeloAtual.tipoRegistro}
          </Badge>
        </div>

        {/* Disclaimer NeRo permanente */}
        <DisclaimerConformidade variant="box" />
      </div>

      {/* SELETOR RÁPIDO ENTRE OS 10 TIPOS DE REGISTRO DO ECOSSISTEMA */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-xs space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block px-1">
          Navegar pelos 10 Modelos de Registro do Ecossistema NeRo:
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {TIPOS_REGISTRO_NERO.map((item) => {
            const itemSlug = normalizarTipoRegistroSlug(item.tipo)
            const isAtivo = normalizarTipoRegistroSlug(modeloAtual.tipoRegistro) === itemSlug

            return (
              <button
                key={item.tipo}
                type="button"
                onClick={() => handleMudarTipo(itemSlug)}
                className={`px-3 py-1.5 rounded-xl font-semibold text-xs shrink-0 transition-all flex items-center gap-1.5 ${
                  isAtivo
                    ? 'bg-[#002B49] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <span>{item.tipo}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* PAINEL INFORMATIVO DO MODELO DE REGISTRO (GOVERNANÇA & DIRETRIZES) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4 space-y-1.5 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Finalidade Normativa
            </span>
            <p className="text-slate-700 leading-relaxed font-medium">{modeloAtual.finalidade}</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-xs">
          <CardContent className="p-4 space-y-1.5 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Quem Executa & Frequência
            </span>
            <div className="space-y-1 text-slate-700 font-medium">
              <div>
                <strong className="text-slate-900 block text-[11px]">Responsável em Campo:</strong>
                <p className="text-[11px] leading-snug">{modeloAtual.quemExecuta}</p>
              </div>
              <div className="pt-1 border-t border-slate-100">
                <strong className="text-slate-900 block text-[11px]">
                  Momento da Verificação:
                </strong>
                <p className="text-[11px] leading-snug">{modeloAtual.quandoExecutar}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-xs bg-gradient-to-br from-[#002B49]/5 to-amber-500/5">
          <CardContent className="p-4 space-y-1.5 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#002B49] block">
              Normas Regulamentadoras
            </span>
            <div className="flex flex-wrap gap-1 pt-0.5">
              {modeloAtual.normasAplicaveis.map((norma, idx) => (
                <span
                  key={idx}
                  className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 shadow-2xs"
                >
                  {norma}
                </span>
              ))}
            </div>
            <p className="text-[10px] text-slate-500 pt-1 leading-snug">
              Diretrizes de apoio à rastreabilidade técnica conforme NR-18 e NR-35.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* SE O MODELO TIVER ITENS DE CHECKLIST EMBUTIDOS (EX: CHECKLIST PRÉ-OPERAÇÃO OU INSPEÇÃO) */}
      {modeloAtual.modelosChecklistPorTipo && modeloAtual.modelosChecklistPorTipo.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <h3 className="text-sm md:text-base font-bold text-slate-900">
                  Itens e Categorias do Checklist em Modo Consulta
                </h3>
                <p className="text-xs text-slate-500">
                  Os mesmos itens normativos que alimentam o preenchimento de campo, exibidos para
                  auditoria e diagnóstico.
                </p>
              </div>
            </div>

            <Badge
              variant="outline"
              className="text-xs font-semibold text-emerald-900 bg-emerald-50 border-emerald-200 self-start sm:self-auto"
            >
              100% Disponível Offline
            </Badge>
          </div>

          {/* Abas por Tipo de Equipamento */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              <span className="text-xs font-bold text-slate-500 shrink-0">
                Tipo de Equipamento:
              </span>
              {modeloAtual.modelosChecklistPorTipo.map((modeloEq, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setAbaChecklistEquipamento(String(idx))
                    setFiltroCategoriaChecklist('todas')
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                    abaChecklistEquipamento === String(idx)
                      ? 'bg-emerald-800 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {modeloEq.tipoEquipamentoLabel} ({modeloEq.itens.length} itens)
                </button>
              ))}
            </div>

            {/* Checklist Selecionado */}
            {(() => {
              const eqIndex = parseInt(abaChecklistEquipamento, 10) || 0
              const eqAtual =
                modeloAtual.modelosChecklistPorTipo[eqIndex] ||
                modeloAtual.modelosChecklistPorTipo[0]
              if (!eqAtual) return null

              // Categorias presentes no checklist atual
              const categoriasUnicas = Array.from(new Set(eqAtual.itens.map((i) => i.categoria)))

              const itensFiltrados = eqAtual.itens.filter((item) =>
                filtroCategoriaChecklist === 'todas'
                  ? true
                  : item.categoria === filtroCategoriaChecklist,
              )

              return (
                <div className="space-y-3 pt-1">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <p className="text-slate-600 font-medium">{eqAtual.descricao}</p>
                    <span className="font-mono text-[11px] font-bold text-slate-700 shrink-0">
                      Total: {eqAtual.itens.length} pontos de verificação
                    </span>
                  </div>

                  {/* Filtro por categoria */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                    <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                      Filtrar categoria:
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiltroCategoriaChecklist('todas')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                        filtroCategoriaChecklist === 'todas'
                          ? 'bg-[#002B49] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Todas ({eqAtual.itens.length})
                    </button>
                    {categoriasUnicas.map((cat) => {
                      const count = eqAtual.itens.filter((i) => i.categoria === cat).length
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFiltroCategoriaChecklist(cat)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                            filtroCategoriaChecklist === cat
                              ? 'bg-[#002B49] text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {cat} ({count})
                        </button>
                      )
                    })}
                  </div>

                  {/* Grid de Itens em Modo Consulta */}
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {itensFiltrados.map((item, iIndex) => (
                      <div
                        key={item.id || iIndex}
                        className="p-3 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors space-y-1.5 text-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-[#002B49]/10 text-[#002B49]">
                              {item.norma}
                            </span>
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                              {item.categoria}
                            </span>
                            {item.obrigatorio && (
                              <Badge variant="destructive" className="text-[9px] h-4">
                                Crítico / Obrigatório
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                            <span>ID: {item.id}</span>
                          </div>
                        </div>

                        <p className="font-semibold text-slate-900 text-xs leading-snug">
                          {item.item}
                        </p>

                        {item.descricaoAjuda && (
                          <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 leading-relaxed flex items-start gap-1.5">
                            <Info className="w-3.5 h-3.5 text-[#EA6A1E] shrink-0 mt-0.5" />
                            <span>
                              <strong>Critério técnico de aceitação:</strong> {item.descricaoAjuda}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })()}
          </div>
        </div>
      )}

      {/* FLUXO PASSO A PASSO OPERACIONAL DO MODELO */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Sparkles className="w-5 h-5 text-[#EA6A1E]" />
          <div>
            <h3 className="text-sm md:text-base font-bold text-slate-900">
              Passo a Passo Operacional Padronizado (Fluxo de Execução)
            </h3>
            <p className="text-xs text-slate-500">
              Sequência metodológica recomendada para preenchimento e comprovação deste tipo de
              registro.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {modeloAtual.passosOperacionais.map((passo) => (
            <div
              key={passo.ordem}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/90 flex flex-col justify-between space-y-2"
            >
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="w-6 h-6 rounded-lg bg-[#002B49] text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {passo.ordem}
                  </span>
                  <span className="font-bold text-slate-900 text-xs leading-snug">
                    {passo.titulo}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed pl-8">{passo.descricao}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CAMPOS DE REFERÊNCIA EXIGIDOS NA ESTRUTURA DO REGISTRO */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileText className="w-5 h-5 text-[#002B49]" />
          <div>
            <h3 className="text-sm md:text-base font-bold text-slate-900">
              Estrutura de Dados e Evidências Exigidas
            </h3>
            <p className="text-xs text-slate-500">
              Campos fundamentais que compõem o dossiê técnico de apoio à rastreabilidade para este
              registro.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {modeloAtual.camposPrincipais.map((campo, idx) => (
            <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900 text-xs">{campo.nome}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {campo.tipo}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{campo.descricao}</p>
              {campo.exemplo && (
                <div className="text-[10px] text-slate-500 italic bg-slate-50 p-1.5 rounded border border-slate-100">
                  Exemplo: {campo.exemplo}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* NOTA DE GOVERNANÇA E PAPÉIS (ESCLARECIMENTO TÉCNICO) */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs space-y-2">
        <div className="flex items-center gap-2 text-amber-900 font-bold">
          <UserCheck className="w-4 h-4 text-amber-700" />
          <span>Diretrizes de Governança e Separação de Funções (NeRo)</span>
        </div>
        <p className="text-amber-900/90 leading-relaxed text-[11px]">
          {modeloAtual.observacoesGovernanca}
        </p>
        <p className="text-amber-900/80 leading-relaxed text-[10px] pt-1 border-t border-amber-200/60">
          <strong>Atenção:</strong> a execução física e o preenchimento de ordens de serviço cabem
          ao Técnico Especialista em Manutenção e aos operadores autorizados. Técnicos de
          Diagnóstico e Avaliação de Risco, Gestores e Profissionais de SST utilizam esta tela para
          consulta, auditoria e fiscalização dos padrões técnicos.
        </p>
      </div>
    </div>
  )
}
