import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import {
  ModeloEquipamento,
  ModeloRanking,
  ModeloFerramentaItem,
  ModeloEpiItem,
  InventarioItem,
  calcularScoreDificuldade,
  calcularClassificacaoDerivada,
  getClassificacaoBadge,
} from '@/types/modeloEquipamento'
import { TipoEquipamento } from '@/types/prontuario'
import {
  salvarModeloEquipamento,
  salvarRankingModelo,
  salvarFerramentasModelo,
  salvarEpisModelo,
} from '@/services/modeloEquipamentoService'
import {
  Layers,
  Wrench,
  ShieldCheck,
  Award,
  Plus,
  Trash2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Clock,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'

interface ModalFichaModeloProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  modelo: ModeloEquipamento | null
  inventarioItens: InventarioItem[]
  onSalvo: () => void
  perfilAltGruas: 'admin' | 'tecnico_manutencao' | 'tecnico_diagnostico'
}

export function ModalFichaModelo({
  open,
  onOpenChange,
  modelo,
  inventarioItens,
  onSalvo,
  perfilAltGruas,
}: ModalFichaModeloProps) {
  // Matriz de permissão:
  // admin: edita identificação, ranking, listas
  // tecnico_manutencao: edita ranking e listas
  // tecnico_diagnostico: edita só ranking
  const podeEditarIdentificacao = perfilAltGruas === 'admin'
  const podeEditarListas = perfilAltGruas === 'admin' || perfilAltGruas === 'tecnico_manutencao'
  const podeEditarRanking = true // admin, tecnico_manutencao e tecnico_diagnostico podem editar ranking

  const [abaAtiva, setAbaAtiva] = useState<'identificacao' | 'ranking' | 'ferramentas' | 'epis'>(
    'identificacao',
  )
  const [salvando, setSalvando] = useState(false)

  // 1. Identificação
  const [fabricante, setFabricante] = useState('')
  const [modeloComercial, setModeloComercial] = useState('')
  const [tipo, setTipo] = useState<TipoEquipamento>('grua_torre_fixa')
  const [familiaGeracao, setFamiliaGeracao] = useState('')
  const [codigoInterno, setCodigoInterno] = useState('')
  const [status, setStatus] = useState<'ativo' | 'descontinuado'>('ativo')
  const [observacoes, setObservacoes] = useState('')

  // 2. Rankings (Montagem e Desmontagem)
  const [operacaoAtiva, setOperacaoAtiva] = useState<'montagem' | 'desmontagem'>('montagem')
  const [rankingMontagem, setRankingMontagem] = useState<ModeloRanking>({
    operacao: 'montagem',
    dificuldadeGeral: 3,
    complexidadeTecnica: 3,
    exigenciaRecursos: 3,
    exigenciaEquipe: 3,
    classificacaoDerivada: 'Média',
    tempoReferenciaHoras: 16,
    equipeMinima: 4,
    exigeEspecialista: false,
    observacaoTecnicaInterna: '',
    versaoRanking: 'v1.0',
    dataUltimaRevisao: new Date().toISOString().split('T')[0],
  })
  const [rankingDesmontagem, setRankingDesmontagem] = useState<ModeloRanking>({
    operacao: 'desmontagem',
    dificuldadeGeral: 3,
    complexidadeTecnica: 3,
    exigenciaRecursos: 3,
    exigenciaEquipe: 3,
    classificacaoDerivada: 'Média',
    tempoReferenciaHoras: 12,
    equipeMinima: 4,
    exigeEspecialista: false,
    observacaoTecnicaInterna: '',
    versaoRanking: 'v1.0',
    dataUltimaRevisao: new Date().toISOString().split('T')[0],
  })

  // 3. Ferramentas e EPIs
  const [ferramentas, setFerramentas] = useState<ModeloFerramentaItem[]>([])
  const [epis, setEpis] = useState<ModeloEpiItem[]>([])

  // Hidratar campos ao abrir
  React.useEffect(() => {
    if (open) {
      if (modelo) {
        setFabricante(modelo.fabricante || '')
        setModeloComercial(modelo.modeloComercial || '')
        setTipo(modelo.tipo || 'grua_torre_fixa')
        setFamiliaGeracao(modelo.familiaGeracao || '')
        setCodigoInterno(modelo.codigoInterno || '')
        setStatus(modelo.status || 'ativo')
        setObservacoes(modelo.observacoes || '')

        if (modelo.rankings?.montagem) setRankingMontagem(modelo.rankings.montagem)
        if (modelo.rankings?.desmontagem) setRankingDesmontagem(modelo.rankings.desmontagem)

        setFerramentas(modelo.ferramentas ? [...modelo.ferramentas] : [])
        setEpis(modelo.epis ? [...modelo.epis] : [])
      } else {
        setFabricante('')
        setModeloComercial('')
        setTipo('grua_torre_fixa')
        setFamiliaGeracao('')
        setCodigoInterno('')
        setStatus('ativo')
        setObservacoes('')
        setFerramentas([])
        setEpis([])
      }
    }
  }, [open, modelo])

  // Ranking ativo
  const rankingAtual = operacaoAtiva === 'montagem' ? rankingMontagem : rankingDesmontagem
  const setRankingAtual = (novosDados: Partial<ModeloRanking>) => {
    const atual = { ...rankingAtual, ...novosDados }
    const classif = calcularClassificacaoDerivada({
      complexidadeTecnica: atual.complexidadeTecnica,
      exigenciaRecursos: atual.exigenciaRecursos,
      exigenciaEquipe: atual.exigenciaEquipe,
    })
    atual.classificacaoDerivada = classif

    if (operacaoAtiva === 'montagem') {
      setRankingMontagem(atual)
    } else {
      setRankingDesmontagem(atual)
    }
  }

  // Ações de Ferramentas
  const adicionarFerramenta = () => {
    const nova: ModeloFerramentaItem = {
      nomeFerramenta: '',
      quantidade: 1,
      unidade: 'un',
      obrigatoria: true,
      finalidade: '',
      ordemUso: ferramentas.length + 1,
    }
    setFerramentas([...ferramentas, nova])
  }

  const atualizarFerramenta = (index: number, patch: Partial<ModeloFerramentaItem>) => {
    const list = [...ferramentas]
    list[index] = { ...list[index], ...patch }
    // Se selecionou do inventário, auto-preenche o nome e unidade
    if (patch.inventarioItemId) {
      const inv = inventarioItens.find((i) => i.id === patch.inventarioItemId)
      if (inv) {
        list[index].nomeFerramenta = inv.nome
        list[index].unidade = inv.unidade
      }
    }
    setFerramentas(list)
  }

  const removerFerramenta = (index: number) => {
    setFerramentas(ferramentas.filter((_, i) => i !== index))
  }

  // Ações de EPIs
  const adicionarEpi = () => {
    const novo: ModeloEpiItem = {
      nomeEpi: '',
      quantidade: 1,
      obrigatorio: true,
      observacao: '',
    }
    setEpis([...epis, novo])
  }

  const atualizarEpi = (index: number, patch: Partial<ModeloEpiItem>) => {
    const list = [...epis]
    list[index] = { ...list[index], ...patch }
    if (patch.inventarioItemId) {
      const inv = inventarioItens.find((i) => i.id === patch.inventarioItemId)
      if (inv) {
        list[index].nomeEpi = inv.nome
        list[index].ca = inv.ca
      }
    }
    setEpis(list)
  }

  const removerEpi = (index: number) => {
    setEpis(epis.filter((_, i) => i !== index))
  }

  // Salvar tudo
  const handleSalvar = async () => {
    if (!fabricante.trim() || !modeloComercial.trim()) {
      toast.error('Informe o Fabricante e o Modelo Comercial')
      setAbaAtiva('identificacao')
      return
    }

    setSalvando(true)
    try {
      // 1. Salvar ou criar modelo
      const salvo = await salvarModeloEquipamento({
        id: modelo?.id,
        fabricante: fabricante.trim(),
        modeloComercial: modeloComercial.trim(),
        tipo,
        familiaGeracao: familiaGeracao.trim(),
        codigoInterno: codigoInterno.trim(),
        status,
        observacoes: observacoes.trim(),
      })

      const targetId = salvo.id || modelo?.id
      if (!targetId) throw new Error('Falha ao obter identificador do modelo')

      // 2. Salvar Rankings (montagem e desmontagem)
      await Promise.all([
        salvarRankingModelo({ ...rankingMontagem, modeloId: targetId, operacao: 'montagem' }),
        salvarRankingModelo({ ...rankingDesmontagem, modeloId: targetId, operacao: 'desmontagem' }),
      ])

      // 3. Salvar Ferramentas e EPIs
      if (podeEditarListas) {
        await Promise.all([
          salvarFerramentasModelo(
            targetId,
            ferramentas
              .filter((f) => f.nomeFerramenta.trim().length > 0)
              .map((f, idx) => ({
                inventarioItemId: f.inventarioItemId,
                nomeFerramenta: f.nomeFerramenta,
                quantidade: f.quantidade,
                unidade: f.unidade,
                obrigatoria: f.obrigatoria,
                finalidade: f.finalidade,
                ordemUso: idx + 1,
              })),
          ),
          salvarEpisModelo(
            targetId,
            epis
              .filter((e) => e.nomeEpi.trim().length > 0)
              .map((e) => ({
                inventarioItemId: e.inventarioItemId,
                nomeEpi: e.nomeEpi,
                quantidade: e.quantidade,
                obrigatorio: e.obrigatorio,
                observacao: e.observacao,
              })),
          ),
        ])
      }

      toast.success('Modelo de equipamento salvo com sucesso!', {
        description: 'Alterações já refletem nos equipamentos vinculados.',
      })
      onSalvo()
      onOpenChange(false)
    } catch (err: any) {
      console.error(err)
      toast.error(`Erro ao salvar: ${err.message || 'Falha de comunicação'}`)
    } finally {
      setSalvando(false)
    }
  }

  // Score atual do ranking
  const scoreCalculado = calcularScoreDificuldade(
    rankingAtual.complexidadeTecnica,
    rankingAtual.exigenciaRecursos,
    rankingAtual.exigenciaEquipe,
  )
  const badgeClassif = getClassificacaoBadge(rankingAtual.classificacaoDerivada)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-white rounded-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#004A99]" />
              <DialogTitle className="text-base font-black text-slate-900 uppercase tracking-tight">
                {modelo
                  ? `Modelo: ${modelo.fabricante} ${modelo.modeloComercial}`
                  : 'Novo Modelo de Equipamento'}
              </DialogTitle>
            </div>
            {modelo && (
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                {modelo.equipamentosVinculadosQtd || 0} máquina(s) vinculada(s)
              </span>
            )}
          </div>
          <DialogDescription className="text-xs text-slate-500">
            A família do equipamento padroniza a dificuldade técnica, ferramentas e EPIs para todos
            os números de série vinculados.
          </DialogDescription>
        </DialogHeader>

        {/* NAVEGAÇÃO POR ABAS */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setAbaAtiva('identificacao')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              abaAtiva === 'identificacao'
                ? 'bg-[#004A99] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Identificação
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva('ranking')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              abaAtiva === 'ranking'
                ? 'bg-[#004A99] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Ranking de Dificuldade
            <span className="text-[10px] uppercase px-1 py-0.2 rounded bg-amber-400 text-amber-950 font-black">
              Restrito
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva('ferramentas')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              abaAtiva === 'ferramentas'
                ? 'bg-[#004A99] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Ferramentas ({ferramentas.length})
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva('epis')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              abaAtiva === 'epis'
                ? 'bg-[#004A99] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            EPIs ({epis.length})
            <span className="text-[10px] px-1 py-0.2 rounded bg-blue-100 text-[#004A99] font-bold">
              Cliente vê
            </span>
          </button>
        </div>

        {/* CONTEÚDO DAS ABAS */}
        <div className="py-2 text-xs">
          {/* ABA 1: IDENTIFICAÇÃO */}
          {abaAtiva === 'identificacao' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-bold text-slate-700">Fabricante *</Label>
                  <Input
                    disabled={!podeEditarIdentificacao}
                    value={fabricante}
                    onChange={(e) => setFabricante(e.target.value)}
                    placeholder="Ex: GF Gruas, Soima, Rack..."
                    className="h-9 text-xs mt-1"
                  />
                </div>

                <div>
                  <Label className="text-xs font-bold text-slate-700">Modelo Comercial *</Label>
                  <Input
                    disabled={!podeEditarIdentificacao}
                    value={modeloComercial}
                    onChange={(e) => setModeloComercial(e.target.value)}
                    placeholder="Ex: GF 6020 ou SGT 3610 TL"
                    className="h-9 text-xs mt-1 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs font-bold text-slate-700">Tipo de Equipamento *</Label>
                  <Select
                    disabled={!podeEditarIdentificacao}
                    value={tipo}
                    onValueChange={(v: TipoEquipamento) => setTipo(v)}
                  >
                    <SelectTrigger className="h-9 text-xs mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="grua_torre_fixa">Grua de Torre Fixa</SelectItem>
                      <SelectItem value="grua_ascensional">Grua Ascensional</SelectItem>
                      <SelectItem value="elevador_cremalheira">Elevador de Cremalheira</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs font-bold text-slate-700">Família / Geração</Label>
                  <Input
                    disabled={!podeEditarIdentificacao}
                    value={familiaGeracao}
                    onChange={(e) => setFamiliaGeracao(e.target.value)}
                    placeholder="Ex: Série GF 6000 ou Topless SGT"
                    className="h-9 text-xs mt-1"
                  />
                </div>

                <div>
                  <Label className="text-xs font-bold text-slate-700">Código Interno</Label>
                  <Input
                    disabled={!podeEditarIdentificacao}
                    value={codigoInterno}
                    onChange={(e) => setCodigoInterno(e.target.value.toUpperCase())}
                    placeholder="Ex: MOD-GF-6020"
                    className="h-9 text-xs mt-1 font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-bold text-slate-700">Status do Modelo</Label>
                  <Select
                    disabled={!podeEditarIdentificacao}
                    value={status}
                    onValueChange={(v: 'ativo' | 'descontinuado') => setStatus(v)}
                  >
                    <SelectTrigger className="h-9 text-xs mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="ativo">Ativo (Permite novos cadastros)</SelectItem>
                      <SelectItem value="descontinuado">Descontinuado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs font-bold text-slate-700">
                    Equipamentos Físicos Vinculados (Somente-leitura)
                  </Label>
                  <div className="h-9 flex items-center px-3 bg-slate-50 border border-slate-200 rounded-md text-slate-700 font-bold mt-1">
                    {modelo?.equipamentosVinculadosQtd || 0} unidade(s) ativa(s) na frota
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-xs font-bold text-slate-700">Observações Gerais</Label>
                <Textarea
                  disabled={!podeEditarIdentificacao}
                  rows={3}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Informações gerais sobre o modelo, aplicações recomendadas..."
                  className="text-xs mt-1"
                />
              </div>

              {!podeEditarIdentificacao && (
                <div className="p-2.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    Apenas Administradores podem editar a identificação do modelo. Você tem
                    permissão para editar rankings e listas.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* ABA 2: RANKING DE MONTAGEM E DESMONTAGEM (RESTRITO ALTGRUAS) */}
          {abaAtiva === 'ranking' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start gap-2.5">
                <Award className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <strong>Restrito à Equipe AltGruas:</strong> Este ranking técnico NUNCA é exibido
                  em propostas comerciais, orçamentos, relatórios de clientes ou exports em PDF. É
                  utilizado para planejamento operacional, alocação de equipe técnica e controle de
                  risco.
                </div>
              </div>

              {/* Seletor Operação (Montagem / Desmontagem) */}
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-600 mr-2">Operação:</span>
                <button
                  type="button"
                  onClick={() => setOperacaoAtiva('montagem')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    operacaoAtiva === 'montagem'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Montagem
                </button>
                <button
                  type="button"
                  onClick={() => setOperacaoAtiva('desmontagem')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    operacaoAtiva === 'desmontagem'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Desmontagem
                </button>
              </div>

              {/* Card de Resumo do Cálculo Derivado */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                <div>
                  <span className="text-[11px] text-slate-500 block uppercase font-bold">
                    Classificação Derivada ({operacaoAtiva})
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black border ${badgeClassif.corBg} ${badgeClassif.corTexto} ${badgeClassif.corBorder}`}
                    >
                      {badgeClassif.label}
                    </span>
                    <span className="text-xs font-bold text-slate-600">
                      Score: {scoreCalculado.toFixed(1)} / 5.0
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-500 sm:col-span-2 space-y-0.5">
                  <p className="font-semibold text-slate-700">
                    Pesos do cálculo automático (Regra 2):
                  </p>
                  <p>
                    • Complexidade técnica: <strong>40%</strong>
                  </p>
                  <p>
                    • Exigência de recursos (guindaste, carretas): <strong>40%</strong>
                  </p>
                  <p>
                    • Exigência de equipe operacional: <strong>20%</strong>
                  </p>
                </div>
              </div>

              {/* Dimensões da Nota (1 a 5) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-slate-800">
                      Complexidade Técnica (40%) *
                    </Label>
                    <span className="text-xs font-bold text-[#004A99]">
                      Nota {rankingAtual.complexidadeTecnica}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={rankingAtual.complexidadeTecnica}
                    onChange={(e) =>
                      setRankingAtual({ complexidadeTecnica: Number(e.target.value) })
                    }
                    className="w-full cursor-pointer accent-[#004A99]"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    1 = Muito simples · 5 = Altíssima complexidade
                  </span>
                </div>

                <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-slate-800">
                      Exigência de Recursos (40%) *
                    </Label>
                    <span className="text-xs font-bold text-[#004A99]">
                      Nota {rankingAtual.exigenciaRecursos}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={rankingAtual.exigenciaRecursos}
                    onChange={(e) => setRankingAtual({ exigenciaRecursos: Number(e.target.value) })}
                    className="w-full cursor-pointer accent-[#004A99]"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    Guindastes pesados, batedores, carretas especiais
                  </span>
                </div>

                <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-slate-800">
                      Exigência de Equipe (20%) *
                    </Label>
                    <span className="text-xs font-bold text-[#004A99]">
                      Nota {rankingAtual.exigenciaEquipe}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={rankingAtual.exigenciaEquipe}
                    onChange={(e) => setRankingAtual({ exigenciaEquipe: Number(e.target.value) })}
                    className="w-full cursor-pointer accent-[#004A99]"
                  />
                  <span className="text-[10px] text-slate-400 block">
                    Quantidade e prontidão da equipe em solo/torre
                  </span>
                </div>
              </div>

              {/* Dificuldade Geral e Recursos Operacionais */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs font-bold text-slate-700">
                    Dificuldade Geral (1-5)
                  </Label>
                  <Select
                    value={String(rankingAtual.dificuldadeGeral)}
                    onValueChange={(v) => setRankingAtual({ dificuldadeGeral: Number(v) })}
                  >
                    <SelectTrigger className="h-9 text-xs mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="1">1 - Muito Baixa</SelectItem>
                      <SelectItem value="2">2 - Baixa</SelectItem>
                      <SelectItem value="3">3 - Média</SelectItem>
                      <SelectItem value="4">4 - Alta</SelectItem>
                      <SelectItem value="5">5 - Crítica / Severa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Tempo Ref. (horas)
                  </Label>
                  <Input
                    type="number"
                    min="1"
                    step="0.5"
                    value={rankingAtual.tempoReferenciaHoras}
                    onChange={(e) =>
                      setRankingAtual({ tempoReferenciaHoras: Number(e.target.value) })
                    }
                    className="h-9 text-xs mt-1"
                  />
                </div>

                <div>
                  <Label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> Equipe Mínima
                  </Label>
                  <Input
                    type="number"
                    min="1"
                    value={rankingAtual.equipeMinima}
                    onChange={(e) => setRankingAtual({ equipeMinima: Number(e.target.value) })}
                    className="h-9 text-xs mt-1"
                  />
                </div>

                <div className="flex flex-col justify-end pb-1.5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={rankingAtual.exigeEspecialista}
                      onChange={(e) => setRankingAtual({ exigeEspecialista: e.target.checked })}
                      className="rounded border-slate-300 text-[#004A99] w-4 h-4"
                    />
                    Exige Especialista AltGruas
                  </label>
                </div>
              </div>

              {/* Observação técnica interna e controle de versão */}
              <div>
                <Label className="text-xs font-bold text-slate-700">
                  Observação Técnica Interna (Restrita à equipe AltGruas)
                </Label>
                <Textarea
                  rows={2}
                  value={rankingAtual.observacaoTecnicaInterna || ''}
                  onChange={(e) => setRankingAtual({ observacaoTecnicaInterna: e.target.value })}
                  placeholder="Orientações aos montadores, riscos críticos, ancoragens especiais..."
                  className="text-xs mt-1"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                <div>
                  <strong>Versão do Ranking:</strong> {rankingAtual.versaoRanking}
                </div>
                <div>
                  <strong>Autor da Última Revisão:</strong>{' '}
                  {rankingAtual.autorUltimaRevisao || 'Equipe Técnica'}
                </div>
                <div>
                  <strong>Data da Revisão:</strong> {rankingAtual.dataUltimaRevisao}
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: LISTA DE FERRAMENTAS DO MODELO */}
          {abaAtiva === 'ferramentas' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    Ferramentas Obrigatórias e Opcionais do Modelo
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Itens vinculados ao inventário simples para conferência de saldo nas operações.
                  </p>
                </div>
                {podeEditarListas && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={adicionarFerramenta}
                    className="bg-[#004A99] hover:bg-[#003875] text-white text-xs h-8 px-3 rounded-lg gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar Ferramenta
                  </Button>
                )}
              </div>

              {ferramentas.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-1">
                  <Wrench className="w-6 h-6 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-600">Nenhuma ferramenta cadastrada</p>
                  <p className="text-[11px] text-amber-700">
                    Aviso: Lista vazia no modelo gera aviso na ficha do modelo (não erro). Adicione
                    as ferramentas para alimentar as fichas de campo.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {ferramentas.map((f, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
                    >
                      {/* Vínculo Inventário */}
                      <div className="sm:col-span-4">
                        <Label className="text-[10px] text-slate-500 block font-bold">
                          Item do Inventário
                        </Label>
                        <select
                          disabled={!podeEditarListas}
                          value={f.inventarioItemId || ''}
                          onChange={(e) =>
                            atualizarFerramenta(idx, { inventarioItemId: e.target.value })
                          }
                          className="w-full h-8 rounded-md border border-slate-200 bg-white px-2 text-xs mt-0.5"
                        >
                          <option value="">Nome manual ou do inventário...</option>
                          {inventarioItens
                            .filter((it) => it.categoria === 'ferramenta')
                            .map((it) => (
                              <option key={it.id} value={it.id}>
                                {it.nome} (Saldo: {it.saldoAtual} {it.unidade})
                              </option>
                            ))}
                        </select>
                      </div>

                      {/* Nome */}
                      <div className="sm:col-span-3">
                        <Label className="text-[10px] text-slate-500 block font-bold">Nome *</Label>
                        <Input
                          disabled={!podeEditarListas}
                          value={f.nomeFerramenta}
                          onChange={(e) =>
                            atualizarFerramenta(idx, { nomeFerramenta: e.target.value })
                          }
                          placeholder="Ex: Torquímetro"
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      {/* Quantidade e Unidade */}
                      <div className="sm:col-span-2 flex gap-1">
                        <div>
                          <Label className="text-[10px] text-slate-500 block font-bold">Qtd</Label>
                          <Input
                            disabled={!podeEditarListas}
                            type="number"
                            min="1"
                            value={f.quantidade}
                            onChange={(e) =>
                              atualizarFerramenta(idx, {
                                quantidade: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="h-8 text-xs mt-0.5 w-16"
                          />
                        </div>
                        <div>
                          <Label className="text-[10px] text-slate-500 block font-bold">Un</Label>
                          <Input
                            disabled={!podeEditarListas}
                            value={f.unidade}
                            onChange={(e) => atualizarFerramenta(idx, { unidade: e.target.value })}
                            className="h-8 text-xs mt-0.5 w-14"
                          />
                        </div>
                      </div>

                      {/* Obrigatória */}
                      <div className="sm:col-span-2">
                        <Label className="text-[10px] text-slate-500 block font-bold">Tipo</Label>
                        <select
                          disabled={!podeEditarListas}
                          value={f.obrigatoria ? 'sim' : 'nao'}
                          onChange={(e) =>
                            atualizarFerramenta(idx, { obrigatoria: e.target.value === 'sim' })
                          }
                          className="w-full h-8 rounded-md border border-slate-200 bg-white px-2 text-xs mt-0.5 font-bold"
                        >
                          <option value="sim">Obrigatória</option>
                          <option value="nao">Opcional</option>
                        </select>
                      </div>

                      {/* Remover */}
                      <div className="sm:col-span-1 flex justify-end">
                        {podeEditarListas && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => removerFerramenta(idx)}
                            className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>

                      {/* Finalidade */}
                      <div className="sm:col-span-12">
                        <Input
                          disabled={!podeEditarListas}
                          value={f.finalidade || ''}
                          onChange={(e) => atualizarFerramenta(idx, { finalidade: e.target.value })}
                          placeholder="Finalidade na montagem/desmontagem (ex: aperto calibrado dos parafusos do mastro)"
                          className="h-7 text-[11px] bg-slate-50 border-slate-200"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ABA 4: LISTA DE EPIS DO MODELO (VISÍVEL AO CLIENTE) */}
          {abaAtiva === 'epis' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800">
                    EPIs Exigidos para a Família do Equipamento
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Visível aos perfis de obra (Engenheiro, Técnico de SST e Mestre de Obra) para
                    apoio aos controles de segurança.
                  </p>
                </div>
                {podeEditarListas && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={adicionarEpi}
                    className="bg-[#004A99] hover:bg-[#003875] text-white text-xs h-8 px-3 rounded-lg gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar EPI
                  </Button>
                )}
              </div>

              {epis.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-1">
                  <ShieldCheck className="w-6 h-6 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-600">Nenhum EPI cadastrado</p>
                  <p className="text-[11px] text-amber-700">
                    Aviso: Lista vazia no modelo gera aviso na ficha do modelo (não erro). Adicione
                    os EPIs recomendados conforme NR-18/NR-35.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {epis.map((e, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
                    >
                      {/* Vínculo Inventário */}
                      <div className="sm:col-span-4">
                        <Label className="text-[10px] text-slate-500 block font-bold">
                          EPI do Inventário
                        </Label>
                        <select
                          disabled={!podeEditarListas}
                          value={e.inventarioItemId || ''}
                          onChange={(evt) =>
                            atualizarEpi(idx, { inventarioItemId: evt.target.value })
                          }
                          className="w-full h-8 rounded-md border border-slate-200 bg-white px-2 text-xs mt-0.5"
                        >
                          <option value="">Selecione do inventário ou digite...</option>
                          {inventarioItens
                            .filter((it) => it.categoria === 'epi')
                            .map((it) => (
                              <option key={it.id} value={it.id}>
                                {it.nome} {it.ca ? `(CA ${it.ca})` : ''} - Saldo: {it.saldoAtual}
                              </option>
                            ))}
                        </select>
                      </div>

                      {/* Nome */}
                      <div className="sm:col-span-4">
                        <Label className="text-[10px] text-slate-500 block font-bold">
                          Nome do EPI *
                        </Label>
                        <Input
                          disabled={!podeEditarListas}
                          value={e.nomeEpi}
                          onChange={(evt) => atualizarEpi(idx, { nomeEpi: evt.target.value })}
                          placeholder="Ex: Cinto Paraquedista 4 Pontos"
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      {/* Quantidade */}
                      <div className="sm:col-span-1">
                        <Label className="text-[10px] text-slate-500 block font-bold">Qtd</Label>
                        <Input
                          disabled={!podeEditarListas}
                          type="number"
                          min="1"
                          value={e.quantidade}
                          onChange={(evt) =>
                            atualizarEpi(idx, {
                              quantidade: Math.max(1, Number(evt.target.value) || 1),
                            })
                          }
                          className="h-8 text-xs mt-0.5"
                        />
                      </div>

                      {/* Obrigatório / Recomendado */}
                      <div className="sm:col-span-2">
                        <Label className="text-[10px] text-slate-500 block font-bold">Regra</Label>
                        <select
                          disabled={!podeEditarListas}
                          value={e.obrigatorio ? 'sim' : 'nao'}
                          onChange={(evt) =>
                            atualizarEpi(idx, { obrigatorio: evt.target.value === 'sim' })
                          }
                          className="w-full h-8 rounded-md border border-slate-200 bg-white px-2 text-xs mt-0.5 font-bold"
                        >
                          <option value="sim">Obrigatório</option>
                          <option value="nao">Recomendado</option>
                        </select>
                      </div>

                      {/* Remover */}
                      <div className="sm:col-span-1 flex justify-end">
                        {podeEditarListas && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => removerEpi(idx)}
                            className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>

                      {/* Observação / CA */}
                      <div className="sm:col-span-12">
                        <Input
                          disabled={!podeEditarListas}
                          value={e.observacao || ''}
                          onChange={(evt) => atualizarEpi(idx, { observacao: evt.target.value })}
                          placeholder="Observação (ex: exigido acima de 2 metros conforme NR-35)"
                          className="h-7 text-[11px] bg-slate-50 border-slate-200"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RODAPÉ DE AÇÕES */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <div className="text-[11px] text-slate-500">
            Apoio à rastreabilidade técnica conforme NR-18 e NR-35.
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-9 text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={salvando}
              onClick={handleSalvar}
              size="sm"
              className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-9 px-4 rounded-xl gap-1.5"
            >
              {salvando ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Salvar Ficha do Modelo
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
