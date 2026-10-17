import React, { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  FileText,
  ArrowLeft,
  Layers,
  Edit3,
  Save,
  Upload,
  FileDown,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Clock,
  ShieldAlert,
  FileCheck2,
  Calendar,
  Lock,
  PlusCircle,
  ExternalLink,
  Loader2,
  WifiOff,
  Trash2,
  ChevronRight,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { PopNeRoItem } from '@/types/prontuario'
import { DisclaimerConformidade } from '@/components/DisclaimerConformidade'
import { atualizarConteudoPop } from '@/services/popNeroService'
import { uploadArquivoSupabase } from '@/services/prontuarioService'
import { normalizarTipoRegistroSlug } from '@/data/modelosRegistroData'
import logoNeRo from '@/assets/logo-nero-c9b53.png'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

export default function PopNeroDetalhe() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { popsNeRo, recarregarPopsNeRo, isOnline } = useApp()
  const { canAcessarMatrizPop, canManageFleet } = useAuth()

  // Localiza o POP pelo número ou código
  const popAtual = useMemo(() => {
    if (!id) return undefined
    const num = parseInt(id, 10)
    if (!isNaN(num)) {
      return popsNeRo.find((p) => p.numero === num)
    }
    const cleanId = id.toLowerCase().replace('pop-', '').replace('pop', '').trim()
    const cleanNum = parseInt(cleanId, 10)
    if (!isNaN(cleanNum)) {
      return popsNeRo.find((p) => p.numero === cleanNum)
    }
    return popsNeRo.find((p) => p.codigo.toLowerCase() === id.toLowerCase() || p.id === id)
  }, [popsNeRo, id])

  // POPs anterior e próximo para navegação sequencial
  const { popAnterior, popProximo } = useMemo(() => {
    if (!popAtual) return { popAnterior: null, popProximo: null }
    const index = popsNeRo.findIndex((p) => p.numero === popAtual.numero)
    return {
      popAnterior: index > 0 ? popsNeRo[index - 1] : null,
      popProximo: index >= 0 && index < popsNeRo.length - 1 ? popsNeRo[index + 1] : null,
    }
  }, [popsNeRo, popAtual])

  // Estados de Edição (Admin / Gestor)
  const [modoEdicao, setModoEdicao] = useState(false)
  const [avaliacaoRiscoInput, setAvaliacaoRiscoInput] = useState('')
  const [solucaoInput, setSolucaoInput] = useState('')
  const [revisaoInput, setRevisaoInput] = useState('')
  const [dataRevisaoInput, setDataRevisaoInput] = useState('')
  const [anexoUrl, setAnexoUrl] = useState<string | null>(null)
  const [anexoNome, setAnexoNome] = useState<string | null>(null)

  const [salvando, setSalvando] = useState(false)
  const [fazendoUpload, setFazendoUpload] = useState(false)

  // Inicializa os campos quando carregar o POP
  useEffect(() => {
    if (popAtual) {
      setAvaliacaoRiscoInput(popAtual.avaliacaoRisco || '')
      setSolucaoInput(popAtual.solucaoProcedimento || '')
      setRevisaoInput(popAtual.revisao || 'Rev. 01')
      setDataRevisaoInput(popAtual.dataRevisao || '2026-01-15')
      setAnexoUrl(popAtual.anexoPdfUrl || null)
      setAnexoNome(popAtual.anexoPdfNome || null)
      setModoEdicao(false)
    }
  }, [popAtual])

  // Upload de PDF oficial do POP
  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!isOnline) {
      toast.error('Upload de arquivo requer conexão à internet.', {
        description: 'Conecte-se para enviar o PDF oficial ao armazenamento seguro.',
      })
      return
    }

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Apenas arquivos PDF são aceitos para o POP oficial.')
      return
    }

    setFazendoUpload(true)
    try {
      const { url, error } = await uploadArquivoSupabase(file, 'documentos')
      if (error) {
        toast.error('Erro ao enviar PDF para o armazenamento.', {
          description: error?.message || 'Tente novamente.',
        })
        return
      }
      setAnexoUrl(url)
      setAnexoNome(file.name)
      toast.success('Documento PDF anexado!', {
        description: `${file.name} pronto para ser salvo.`,
      })
    } catch (err: any) {
      toast.error('Falha no upload do arquivo PDF')
    } finally {
      setFazendoUpload(false)
    }
  }

  const handleRemoverPdf = () => {
    setAnexoUrl(null)
    setAnexoNome(null)
    toast.info('Documento PDF desvinculado (lembre-se de salvar as alterações).')
  }

  // Salvar alterações
  const handleSalvarConteudo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!popAtual) return
    if (!canManageFleet) {
      toast.error('Permissão negada. Apenas administradores e gestores podem editar POPs.')
      return
    }

    setSalvando(true)
    try {
      const { sucesso, erro } = await atualizarConteudoPop(popAtual.id, {
        avaliacaoRisco: avaliacaoRiscoInput,
        solucaoProcedimento: solucaoInput,
        anexoPdfUrl: anexoUrl,
        anexoPdfNome: anexoNome,
        revisao: revisaoInput || 'Rev. 01',
        dataRevisao: dataRevisaoInput || '2026-01-15',
      })

      if (!sucesso) {
        toast.error('Erro ao salvar conteúdo do POP', { description: erro })
        return
      }

      toast.success('Procedimento Operacional Padrão atualizado!', {
        description: `${popAtual.codigo} salvo com sucesso.`,
      })
      await recarregarPopsNeRo()
      setModoEdicao(false)
    } catch (err: any) {
      toast.error('Falha de comunicação ao salvar POP.')
    } finally {
      setSalvando(false)
    }
  }

  const formatarDataBr = (dataIso?: string) => {
    if (!dataIso) return ''
    try {
      const [ano, mes, dia] = dataIso.split('-')
      if (ano && mes && dia) return `${dia}/${mes}/${ano}`
      return new Date(dataIso).toLocaleDateString('pt-BR')
    } catch {
      return dataIso
    }
  }

  if (!canAcessarMatrizPop) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 max-w-lg mx-auto my-12 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-900">Acesso Restrito ao POP</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            A consulta ao procedimento operacional padrão é reservada a Técnicos de Diagnóstico,
            Gestores, Administradores e Profissionais de SST.
          </p>
        </div>
        <Button
          onClick={() => navigate('/pops-nero')}
          className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold"
        >
          Voltar para a lista de POPs
        </Button>
      </div>
    )
  }

  if (!popAtual) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 max-w-md mx-auto my-12 shadow-sm">
        <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
        <h3 className="text-lg font-bold text-slate-900">Procedimento Não Encontrado</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          O POP solicitado (#{id}) não existe no catálogo de 56 procedimentos NeRo.
        </p>
        <Button
          onClick={() => navigate('/pops-nero')}
          className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold"
        >
          Ir para o Catálogo de POPs
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto pb-12">
      {/* NAVEGAÇÃO SUPERIOR */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/pops-nero')}
            className="text-xs font-semibold h-8 gap-1 border-slate-200"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar aos POPs</span>
          </Button>

          <Link to="/matriz-pop">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs font-semibold h-8 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 gap-1"
            >
              <Layers className="w-3.5 h-3.5 text-[#0F4C5C]" />
              <span>Ver na Matriz</span>
            </Button>
          </Link>
        </div>

        {/* Paginação Sequencial Anterior / Próximo */}
        <div className="flex items-center gap-1.5 text-xs">
          {popAnterior ? (
            <Link to={`/pops-nero/${popAnterior.numero}`}>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs font-semibold border-slate-200"
                title={`${popAnterior.codigo} — ${popAnterior.titulo}`}
              >
                &larr; {popAnterior.codigo}
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 text-xs opacity-40">
              &larr; Início
            </Button>
          )}

          <span className="text-[11px] font-mono text-slate-400 px-1">{popAtual.numero} / 56</span>

          {popProximo ? (
            <Link to={`/pops-nero/${popProximo.numero}`}>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs font-semibold border-slate-200"
                title={`${popProximo.codigo} — ${popProximo.titulo}`}
              >
                {popProximo.codigo} &rarr;
              </Button>
            </Link>
          ) : (
            <Button variant="outline" size="sm" disabled className="h-8 text-xs opacity-40">
              Fim &rarr;
            </Button>
          )}
        </div>
      </div>

      {/* DISCLAIMER REGULATÓRIO NERO NO TOPO */}
      <DisclaimerConformidade variant="box" />

      {/* CARD PRINCIPAL DO CABEÇALHO DO POP */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 p-1 rounded-xl bg-slate-50 border border-slate-200 shadow-2xs flex items-center justify-center shrink-0">
              <img src={logoNeRo} alt="NeRo" className="w-full h-full object-contain rounded-lg" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono font-black text-base md:text-lg px-2.5 py-1 rounded-lg bg-[#0F4C5C] text-white shadow-sm">
                  {popAtual.codigo}
                </span>
                <Badge
                  variant="secondary"
                  className="text-xs font-bold bg-[#FF8C42]/15 text-[#C45E1B] border-[#FF8C42]/30"
                >
                  {popAtual.categoria}
                </Badge>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                  {popAtual.revisao || 'Rev. 01'} · Vigência:{' '}
                  {formatarDataBr(popAtual.dataRevisao) || '15/01/2026'}
                </span>
              </div>
              <span className="text-xs text-slate-500 block mt-1 flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#FF8C42]" /> Quando registrar:{' '}
                <strong className="text-slate-800">{popAtual.quandoRegistrar}</strong>
              </span>
            </div>
          </div>

          {/* Botão de Edição para Admin/Gestor */}
          {canManageFleet && (
            <div className="flex items-center gap-2 self-start md:self-auto">
              {!modoEdicao ? (
                <Button
                  type="button"
                  onClick={() => setModoEdicao(true)}
                  className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold h-9 gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#FF8C42]" />
                  <span>Editar POP (Admin/Gestor)</span>
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setModoEdicao(false)
                      // Restaura valores originais
                      setAvaliacaoRiscoInput(popAtual.avaliacaoRisco || '')
                      setSolucaoInput(popAtual.solucaoProcedimento || '')
                      setRevisaoInput(popAtual.revisao || 'Rev. 01')
                      setDataRevisaoInput(popAtual.dataRevisao || '2026-01-15')
                      setAnexoUrl(popAtual.anexoPdfUrl || null)
                      setAnexoNome(popAtual.anexoPdfNome || null)
                    }}
                    disabled={salvando}
                    className="text-xs h-9"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    onClick={() => handleSalvarConteudo()}
                    disabled={salvando || fazendoUpload}
                    className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold h-9 gap-1.5 shadow-sm"
                  >
                    <Save className="w-3.5 h-3.5 text-[#FF8C42]" />
                    <span>{salvando ? 'Salvando...' : 'Salvar Alterações'}</span>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ESTRUTURA PEDIDA PELO USUÁRIO */}
        <div className="space-y-6 pt-2">
          {/* SEÇÃO (a): DIAGNÓSTICO — A SITUAÇÃO COM POTENCIAL DE ACIDENTE */}
          <div className="p-4 rounded-xl bg-rose-50/80 border border-rose-200/80 space-y-2">
            <div className="flex items-center gap-2 text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="text-xs font-black tracking-wider uppercase">
                (A) DIAGNÓSTICO — Situação com Potencial de Acidente
              </span>
            </div>
            <h3 className="text-lg md:text-xl font-bold text-slate-900 leading-snug pl-6">
              {popAtual.titulo}
            </h3>
            <p className="text-xs text-rose-900/80 pl-6 leading-relaxed">
              Situação crítica identificada no canteiro de obras ou na fase de planejamento da grua
              / elevador.
            </p>
          </div>

          {/* SEÇÃO (b): AVALIAÇÃO DE RISCO */}
          <div className="p-4 md:p-5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                <span className="text-xs font-black tracking-wider uppercase">
                  (B) AVALIAÇÃO DE RISCO
                </span>
              </div>
              {!canManageFleet && (
                <span className="text-[11px] text-amber-800 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Somente leitura
                </span>
              )}
            </div>

            {modoEdicao && canManageFleet ? (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-700">
                  Avaliação Técnica do Risco (probabilidade, severidade e potenciais danos):
                </Label>
                <Textarea
                  value={avaliacaoRiscoInput}
                  onChange={(e) => setAvaliacaoRiscoInput(e.target.value)}
                  placeholder="Ex: Severidade crítica. Risco de tombamento de grua por sobrecarga dinâmica ou ventos com perda de estabilidade estrutural..."
                  rows={4}
                  className="text-xs bg-white focus:bg-white"
                />
                <p className="text-[11px] text-slate-500">
                  Descreva as consequências técnicas e a severidade normativa conforme diretrizes
                  NR-18/NR-35.
                </p>
              </div>
            ) : (
              <div className="pl-6 space-y-2">
                {popAtual.avaliacaoRisco ? (
                  <p className="text-xs md:text-sm text-slate-800 leading-relaxed whitespace-pre-line font-medium">
                    {popAtual.avaliacaoRisco}
                  </p>
                ) : (
                  <div className="text-xs text-amber-800/80 italic p-3 bg-white/60 rounded-lg border border-dashed border-amber-300">
                    Nenhuma avaliação de risco preenchida ainda para este procedimento.{' '}
                    {canManageFleet ? (
                      <span
                        className="font-semibold underline cursor-pointer"
                        onClick={() => setModoEdicao(true)}
                      >
                        Clique aqui para preencher como Gestor/Admin.
                      </span>
                    ) : (
                      'Aguardando preenchimento por Gestor ou Administrador.'
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SEÇÃO (c): SOLUÇÃO / PROCEDIMENTO OPERACIONAL PADRÃO */}
          <div className="p-4 md:p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-900">
                <Lightbulb className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-xs font-black tracking-wider uppercase">
                  (C) SOLUÇÃO / PROCEDIMENTO OPERACIONAL PADRÃO PROPOSTO
                </span>
              </div>
              {!canManageFleet && (
                <span className="text-[11px] text-emerald-800 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Somente leitura
                </span>
              )}
            </div>

            {modoEdicao && canManageFleet ? (
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-700">
                  Procedimento Operacional Padrão (ações imediatas, passos preventivos e controles):
                </Label>
                <Textarea
                  value={solucaoInput}
                  onChange={(e) => setSolucaoInput(e.target.value)}
                  placeholder="1. Paralisar a operação imediatamente caso a condição seja detectada.&#10;2. Notificar o responsável técnico de campo.&#10;3. Executar o checklist pré-operação e registrar a ocorrência no app."
                  rows={6}
                  className="text-xs bg-white focus:bg-white"
                />
                <p className="text-[11px] text-slate-500">
                  Descreva o passo a passo claro que a equipe de canteiro deve seguir para mitigar o
                  risco.
                </p>
              </div>
            ) : (
              <div className="pl-6 space-y-2">
                {popAtual.solucaoProcedimento ? (
                  <div className="text-xs md:text-sm text-slate-800 leading-relaxed whitespace-pre-line font-medium bg-white/70 p-3.5 rounded-lg border border-emerald-200/60">
                    {popAtual.solucaoProcedimento}
                  </div>
                ) : (
                  <div className="text-xs text-emerald-800/80 italic p-3 bg-white/60 rounded-lg border border-dashed border-emerald-300">
                    Procedimento operacional padrão ainda não detalhado para este POP.{' '}
                    {canManageFleet ? (
                      <span
                        className="font-semibold underline cursor-pointer"
                        onClick={() => setModoEdicao(true)}
                      >
                        Clique aqui para redigir o procedimento oficial.
                      </span>
                    ) : (
                      'Aguardando formulação técnica pela gestão.'
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* CAMPOS EXTRAS EM MODO DE EDIÇÃO: REVISÃO E DATA */}
          {modoEdicao && canManageFleet && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <span className="text-xs font-bold text-slate-800 block">
                Governança Documental da Revisão
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Revisão do POP</Label>
                  <Input
                    value={revisaoInput}
                    onChange={(e) => setRevisaoInput(e.target.value)}
                    placeholder="Ex: Rev. 02"
                    className="h-9 text-xs bg-white mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs font-semibold text-slate-700">Data de Vigência</Label>
                  <Input
                    type="date"
                    value={dataRevisaoInput}
                    onChange={(e) => setDataRevisaoInput(e.target.value)}
                    className="h-9 text-xs bg-white mt-1"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SEÇÃO (e): ANEXO DO DOCUMENTO OFICIAL DO POP (PDF) */}
          <div className="p-4 md:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-800">
                <FileText className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                <span className="text-xs font-black tracking-wider uppercase">
                  (E) DOCUMENTO OFICIAL DO POP (PDF)
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                {!isOnline ? (
                  <span className="text-amber-700 font-semibold flex items-center gap-1">
                    <WifiOff className="w-3 h-3" /> Anexos exigem conexão
                  </span>
                ) : (
                  'Armazenamento em nuvem AltGruas'
                )}
              </span>
            </div>

            {/* Visualização do anexo existente */}
            {anexoUrl ? (
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-slate-900 truncate">
                      {anexoNome || `${popAtual.codigo}_Documento_Oficial.pdf`}
                    </p>
                    <span className="text-[10px] text-slate-500 block">
                      Documento PDF oficial vinculado
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={anexoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white text-xs font-bold transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5 text-[#FF8C42]" />
                    <span>Abrir / Baixar PDF</span>
                    <ExternalLink className="w-3 h-3 opacity-70 ml-0.5" />
                  </a>

                  {modoEdicao && canManageFleet && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRemoverPdf}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8"
                      title="Desvincular PDF"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-4 text-center space-y-2">
                <FileText className="w-6 h-6 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">
                  Nenhum documento PDF oficial anexado a este procedimento.
                </p>
              </div>
            )}

            {/* Input de upload quando em edição */}
            {modoEdicao && canManageFleet && (
              <div className="pt-1">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer shadow-2xs">
                  <Upload className="w-3.5 h-3.5 text-[#FF8C42]" />
                  <span>
                    {fazendoUpload
                      ? 'Fazendo upload do PDF...'
                      : anexoUrl
                        ? 'Substituir arquivo PDF'
                        : 'Selecionar PDF do POP'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleUploadPdf}
                    disabled={fazendoUpload}
                    className="hidden"
                  />
                </label>
                <span className="text-[10px] text-slate-400 ml-2">
                  * Apenas arquivos PDF. Exige conexão à internet.
                </span>
              </div>
            )}
          </div>

          {/* SEÇÃO (2): CONSULTA DE MODELOS E CHECKLISTS RELACIONADOS AO POP */}
          <div className="p-4 md:p-5 rounded-2xl bg-gradient-to-br from-[#0F4C5C]/5 via-white to-blue-50/50 border border-blue-200/80 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <h4 className="text-xs md:text-sm font-bold text-slate-900 uppercase tracking-wide">
                    Modelos de Registro e Checklists Relacionados a Este POP
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Acesse diretamente a consulta técnica de referência do registro citado pelo
                    enunciado (itens normativos, critérios de aceitação e fluxos operacionais).
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2">
              {popAtual.tiposRegistro.map((tipoReg, idx) => {
                const slug = normalizarTipoRegistroSlug(tipoReg)
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      navigate(`/modelos-registro?tipo=${slug}&pop=${popAtual.numero}`)
                    }}
                    className="p-3.5 rounded-xl bg-white border border-blue-200 hover:border-blue-400 hover:shadow-md transition-all text-left flex flex-col justify-between group cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-bold text-xs text-[#0F4C5C] group-hover:text-blue-700 leading-snug">
                          {tipoReg}
                        </span>
                        <span className="p-1 rounded-md bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 leading-relaxed">
                        Consultar modelo de referência, categorias e itens de verificação técnica do{' '}
                        {popAtual.codigo}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-blue-700 mt-2.5 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Consultar Modelo do Registro</span>
                      <ChevronRight className="w-3 h-3" />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
