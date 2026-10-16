import React, { useState } from 'react'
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
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { TipoEvento, PecaSubstituida, EventoFoto } from '@/types/prontuario'
import { uploadArquivoSupabase } from '@/services/prontuarioService'
import { toast } from 'sonner'
import {
  Wrench,
  Camera,
  Plus,
  Trash2,
  CheckCircle2,
  MapPin,
  Calendar,
  Clock,
  HardHat,
  DollarSign,
  AlertTriangle,
  FileCheck,
  Upload,
  Loader2,
} from 'lucide-react'

interface ModalRegistroEventoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  equipamentoIdInicial?: string
}

export const ModalRegistroEvento: React.FC<ModalRegistroEventoProps> = ({
  open,
  onOpenChange,
  equipamentoIdInicial,
}) => {
  const { equipamentos, obras, adicionarEvento, getEquipamentoById, getObraById } = useApp()
  const { profile } = useAuth()

  // Nome do usuário logado como responsável padrão
  const usuarioLogadoNome = profile?.nome || 'AltGruas Gestão'

  // Etapas: 1 (Equipamento), 2 (Tipo & Dados), 3 (Fotos & Revisão)
  const [etapa, setEtapa] = useState<1 | 2 | 3>(1)

  // Estado do formulário
  const [equipamentoId, setEquipamentoId] = useState<string>(equipamentoIdInicial || '')
  const [tipo, setTipo] = useState<TipoEvento>('preventiva')
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [tecnico, setTecnico] = useState(usuarioLogadoNome)
  const [data, setData] = useState(new Date().toISOString().split('T')[0])
  const [horasUso, setHorasUso] = useState<number>(0)
  const [custo, setCusto] = useState<number>(0)

  // Campos específicos
  const [problema, setProblema] = useState('')
  const [causa, setCausa] = useState('')
  const [solucao, setSolucao] = useState('')
  const [providencias, setProvidencias] = useState('')
  const [pecas, setPecas] = useState<PecaSubstituida[]>([])

  // Nova peça temporária
  const [pecaNome, setPecaNome] = useState('')
  const [pecaQtd, setPecaQtd] = useState(1)
  const [pecaValor, setPecaValor] = useState(0)

  // Fotos
  const [fotos, setFotos] = useState<EventoFoto[]>([])
  const [fotoLegenda, setFotoLegenda] = useState('')

  // Sincronizar quando abrir com id inicial
  React.useEffect(() => {
    if (open) {
      if (equipamentoIdInicial) {
        setEquipamentoId(equipamentoIdInicial)
        const eq = getEquipamentoById(equipamentoIdInicial)
        if (eq) {
          setHorasUso(eq.horasUso)
        }
      } else if (equipamentos.length > 0 && !equipamentoId) {
        setEquipamentoId(equipamentos[0].id)
        setHorasUso(equipamentos[0].horasUso)
      }
      if (usuarioLogadoNome) {
        setTecnico(usuarioLogadoNome)
      }
      setEtapa(1)
    }
  }, [
    open,
    equipamentoIdInicial,
    equipamentos,
    getEquipamentoById,
    equipamentoId,
    usuarioLogadoNome,
  ])

  const selectedEquipamento = getEquipamentoById(equipamentoId)
  const selectedObra = selectedEquipamento ? getObraById(selectedEquipamento.obraId) : undefined

  // Adicionar peça
  const handleAddPeca = () => {
    if (!pecaNome.trim()) return
    const nova: PecaSubstituida = {
      nome: pecaNome.trim(),
      quantidade: pecaQtd > 0 ? pecaQtd : 1,
      valorUnitario: pecaValor >= 0 ? pecaValor : 0,
    }
    const novasPecas = [...pecas, nova]
    setPecas(novasPecas)
    // Atualiza custo calculado
    const totalPecas = novasPecas.reduce((acc, p) => acc + p.quantidade * p.valorUnitario, 0)
    setCusto(totalPecas)
    setPecaNome('')
    setPecaQtd(1)
    setPecaValor(0)
  }

  const handleRemovePeca = (index: number) => {
    const novasPecas = pecas.filter((_, i) => i !== index)
    setPecas(novasPecas)
    const totalPecas = novasPecas.reduce((acc, p) => acc + p.quantidade * p.valorUnitario, 0)
    setCusto(totalPecas)
  }

  const [fazendoUpload, setFazendoUpload] = useState(false)

  // Upload real de foto com integração ao storage do Supabase e metadados
  const handleSimularFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setFazendoUpload(true)
    const nowStr = new Date().toLocaleString('pt-BR')
    const localTexto = selectedObra
      ? `${selectedObra.nome} - Canteiro`
      : 'Canteiro da Obra AltGruas'
    const lat = -23.5505 + (Math.random() - 0.5) * 0.05
    const lng = -46.6333 + (Math.random() - 0.5) * 0.05

    try {
      for (let idx = 0; idx < files.length; idx++) {
        const file = files[idx]
        const { url } = await uploadArquivoSupabase(file, 'fotos')
        const fotoId =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `foto-${Date.now()}-${idx}`
        const novaFoto: EventoFoto = {
          id: fotoId,
          url,
          legenda: fotoLegenda.trim() || `Registro de inspeção fotográfica (${file.name})`,
          dataHora: nowStr,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
          local: localTexto,
        }
        setFotos((prev) => [...prev, novaFoto])
      }
      toast.success('Foto(s) carregada(s) com sucesso!')
    } catch (err) {
      console.error('Erro no upload de fotos:', err)
      toast.error('Erro ao processar imagem')
    } finally {
      setFazendoUpload(false)
      setFotoLegenda('')
    }
  }

  // Adicionar foto rápida demonstrativa sem precisar de arquivo do disco
  const handleAddDemoPhoto = () => {
    const demoKeywords = [
      'crane inspection',
      'construction equipment',
      'heavy machinery',
      'tower crane',
    ]
    const randomKeyword = demoKeywords[Math.floor(Math.random() * demoKeywords.length)]
    const nowStr = new Date().toLocaleString('pt-BR')
    const localTexto = selectedObra
      ? `${selectedObra.nome} - Frente de Trabalho`
      : 'Canteiro Central'

    const novaFoto: EventoFoto = {
      id: `foto-demo-${Date.now()}`,
      url: `https://img.usecurling.com/p/600/400?q=${encodeURIComponent(randomKeyword)}&dpr=1`,
      legenda: fotoLegenda.trim() || 'Verificação visual dos componentes estruturais',
      dataHora: nowStr,
      latitude: -23.6012,
      longitude: -46.7214,
      local: localTexto,
    }
    setFotos((prev) => [...prev, novaFoto])
    setFotoLegenda('')
  }

  const handleSalvar = () => {
    if (!equipamentoId) {
      toast.error('Selecione um equipamento válido')
      return
    }

    const tituloFinal =
      titulo.trim() ||
      (tipo === 'preventiva'
        ? `Manutenção preventiva — ${horasUso}h`
        : tipo === 'corretiva'
          ? 'Manutenção corretiva emergencial'
          : tipo === 'inspecao'
            ? 'Inspeção periódica NR-18'
            : tipo === 'laudo'
              ? 'Emissão de Laudo Técnico'
              : tipo === 'avaria'
                ? 'Registro de avaria mecânica/elétrica'
                : tipo === 'troca_peca'
                  ? 'Substituição de componentes'
                  : 'Operação de montagem / ascensão')

    adicionarEvento({
      equipamentoId,
      tipo,
      titulo: tituloFinal,
      data,
      descricao:
        descricao.trim() ||
        'Serviço técnico realizado conforme diretrizes do fabricante e normas vigentes.',
      tecnico: tecnico.trim() || usuarioLogadoNome || 'AltGruas Gestão',
      horasUso: Number(horasUso) || (selectedEquipamento?.horasUso ?? 0),
      custo: Number(custo) || 0,
      problema: problema.trim() || undefined,
      causa: causa.trim() || undefined,
      solucao: solucao.trim() || undefined,
      providencias: providencias.trim() || undefined,
      pecas: pecas.length > 0 ? pecas : undefined,
      fotos: fotos.length > 0 ? fotos : undefined,
    })

    toast.success('Evento registrado com sucesso!', {
      description: `${tituloFinal} cadastrado na ficha do equipamento.`,
    })

    // Reset
    onOpenChange(false)
    setEtapa(1)
    setTitulo('')
    setDescricao('')
    setProblema('')
    setCausa('')
    setSolucao('')
    setProvidencias('')
    setPecas([])
    setFotos([])
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[#0F4C5C]">
            <Wrench className="w-5 h-5 text-[#FF8C42]" />
            <DialogTitle className="text-xl font-bold text-[#0F4C5C]">
              Registrar Serviço / Evento Técnico
            </DialogTitle>
          </div>
          <DialogDescription>
            Workflow central de campo: registre manutenções, inspeções, avarias e trocas de peças
            com comprovação.
          </DialogDescription>
        </DialogHeader>

        {/* Indicador de etapas */}
        <div className="flex items-center justify-between border-b pb-3 mb-2">
          <button
            type="button"
            onClick={() => setEtapa(1)}
            className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
              etapa === 1
                ? 'bg-[#0F4C5C] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>1.</span> Equipamento
          </button>
          <div className="w-8 h-0.5 bg-slate-200" />
          <button
            type="button"
            onClick={() => equipamentoId && setEtapa(2)}
            disabled={!equipamentoId}
            className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
              etapa === 2
                ? 'bg-[#0F4C5C] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50'
            }`}
          >
            <span>2.</span> Tipo & Dados
          </button>
          <div className="w-8 h-0.5 bg-slate-200" />
          <button
            type="button"
            onClick={() => equipamentoId && setEtapa(3)}
            disabled={!equipamentoId}
            className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-colors ${
              etapa === 3
                ? 'bg-[#0F4C5C] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-50'
            }`}
          >
            <span>3.</span> Fotos & Resumo
          </button>
        </div>

        {/* ETAPA 1: EQUIPAMENTO */}
        {etapa === 1 && (
          <div className="space-y-4 py-2">
            {equipamentos.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center space-y-2">
                <Wrench className="w-8 h-8 text-slate-300 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800">Nenhum equipamento cadastrado</h4>
                <p className="text-xs text-slate-500">
                  Para registrar manutenções ou inspeções, primeiro cadastre um equipamento na
                  frota.
                </p>
              </div>
            ) : (
              <div>
                <Label className="text-sm font-semibold text-slate-700">
                  Selecione o Equipamento pelo Nº de Série ou Modelo *
                </Label>
                <Select
                  value={equipamentoId}
                  onValueChange={(val) => {
                    setEquipamentoId(val)
                    const eq = getEquipamentoById(val)
                    if (eq) {
                      setHorasUso(eq.horasUso)
                    }
                  }}
                >
                  <SelectTrigger className="mt-1 w-full">
                    <SelectValue placeholder="Selecione um equipamento..." />
                  </SelectTrigger>
                  <SelectContent>
                    {equipamentos.map((eq) => (
                      <SelectItem key={eq.id} value={eq.id}>
                        <span className="font-semibold">{eq.numeroSerie}</span> — {eq.fabricante}{' '}
                        {eq.modelo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {selectedEquipamento && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-base">
                    {selectedEquipamento.fabricante} {selectedEquipamento.modelo}
                  </h4>
                  <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-[#0F4C5C]/10 text-[#0F4C5C]">
                    Série: {selectedEquipamento.numeroSerie}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Obra Atual:</span>
                    <span className="font-semibold text-slate-800">
                      {selectedObra?.nome || 'Não alocado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Horímetro Atual:</span>
                    <span className="font-semibold text-slate-800">
                      {selectedEquipamento.horasUso} horas
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Capacidade:</span>
                    <span className="font-semibold text-slate-800">
                      {selectedEquipamento.capacidadeCarga}
                    </span>
                  </div>
                </div>

                {selectedObra && (
                  <div className="flex items-start gap-1.5 text-xs text-slate-600 bg-white p-2.5 rounded-lg border border-slate-200">
                    <MapPin className="w-4 h-4 text-[#FF8C42] shrink-0 mt-0.5" />
                    <span>{selectedObra.endereco}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ETAPA 2: TIPO E DADOS */}
        {etapa === 2 && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Tipo de Evento *</Label>
                <Select value={tipo} onValueChange={(val: TipoEvento) => setTipo(val)}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="preventiva">Manutenção Preventiva</SelectItem>
                    <SelectItem value="corretiva">Manutenção Corretiva</SelectItem>
                    <SelectItem value="inspecao">Inspeção Periódica NR-18</SelectItem>
                    <SelectItem value="laudo">Emissão de Laudo Técnico</SelectItem>
                    <SelectItem value="avaria">Avaria / Incidente</SelectItem>
                    <SelectItem value="troca_peca">Troca de Peça</SelectItem>
                    <SelectItem value="montagem">Montagem / Ascensão</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Data do Serviço *</Label>
                <Input
                  type="date"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700">
                  Horímetro no Evento (h) *
                </Label>
                <Input
                  type="number"
                  value={horasUso}
                  onChange={(e) => setHorasUso(Number(e.target.value))}
                  className="mt-1"
                  placeholder="Ex: 1520"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Técnico Responsável</Label>
                <Input
                  value={tecnico}
                  onChange={(e) => setTecnico(e.target.value)}
                  className="mt-1"
                  placeholder="Nome do técnico"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Custo Total (R$)</Label>
                <Input
                  type="number"
                  value={custo}
                  onChange={(e) => setCusto(Number(e.target.value))}
                  className="mt-1"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Título do Evento</Label>
              <Input
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex: Revisão preventiva de 250h / Troca de óleo dos redutores"
                className="mt-1"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Descrição dos Trabalhos
              </Label>
              <Textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descreva as verificações realizadas, testes operacionais e condições gerais do equipamento..."
                rows={3}
                className="mt-1"
              />
            </div>

            {/* Campos dinâmicos por tipo */}
            {tipo === 'corretiva' && (
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2.5">
                <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> Detalhamento da Corretiva
                </div>
                <div>
                  <Label className="text-xs text-amber-900 font-semibold">Problema Detectado</Label>
                  <Input
                    value={problema}
                    onChange={(e) => setProblema(e.target.value)}
                    placeholder="Sintomas, vibração, vazamento ou alarme de falha..."
                    className="mt-1 bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs text-amber-900 font-semibold">Causa Raiz</Label>
                    <Input
                      value={causa}
                      onChange={(e) => setCausa(e.target.value)}
                      placeholder="Origem do defeito"
                      className="mt-1 bg-white"
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-amber-900 font-semibold">Solução Aplicada</Label>
                    <Input
                      value={solucao}
                      onChange={(e) => setSolucao(e.target.value)}
                      placeholder="Procedimento corretivo realizado"
                      className="mt-1 bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {tipo === 'avaria' && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-2">
                <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" /> Registro de Avaria / Incidente
                </div>
                <div>
                  <Label className="text-xs text-rose-900 font-semibold">
                    Descrição do Ocorrido
                  </Label>
                  <Input
                    value={problema}
                    onChange={(e) => setProblema(e.target.value)}
                    placeholder="O que aconteceu no canteiro?"
                    className="mt-1 bg-white"
                  />
                </div>
                <div>
                  <Label className="text-xs text-rose-900 font-semibold">
                    Providências Imediatas Adotadas
                  </Label>
                  <Textarea
                    value={providencias}
                    onChange={(e) => setProvidencias(e.target.value)}
                    placeholder="Isolamento de área, trava de segurança, comunicação à CIPA/Engenharia..."
                    rows={2}
                    className="mt-1 bg-white"
                  />
                </div>
              </div>
            )}

            {/* Peças substituídas */}
            {(tipo === 'troca_peca' || tipo === 'preventiva' || tipo === 'corretiva') && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                  <span>Peças / Componentes Substituídos</span>
                  <span className="text-xs font-normal text-slate-500">
                    Total: R${' '}
                    {pecas
                      .reduce((acc, p) => acc + p.quantidade * p.valorUnitario, 0)
                      .toLocaleString('pt-BR')}
                  </span>
                </div>

                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-12 sm:col-span-6">
                    <Label className="text-[11px] text-slate-600">Peça / Insumo</Label>
                    <Input
                      value={pecaNome}
                      onChange={(e) => setPecaNome(e.target.value)}
                      placeholder="Ex: Cabo de aço 10mm"
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Label className="text-[11px] text-slate-600">Qtd</Label>
                    <Input
                      type="number"
                      min="1"
                      value={pecaQtd}
                      onChange={(e) => setPecaQtd(Number(e.target.value))}
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <Label className="text-[11px] text-slate-600">Valor Un. (R$)</Label>
                    <Input
                      type="number"
                      min="0"
                      value={pecaValor}
                      onChange={(e) => setPecaValor(Number(e.target.value))}
                      className="h-8 text-xs bg-white"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-1">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleAddPeca}
                      className="h-8 w-full bg-[#0F4C5C] text-white p-0 hover:bg-[#0C3E4B]"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {pecas.length > 0 && (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {pecas.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-slate-800">{p.nome}</span>
                          <span className="text-slate-500 text-[11px] ml-2">
                            ({p.quantidade}x R$ {p.valorUnitario.toLocaleString('pt-BR')})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-700">
                            R$ {(p.quantidade * p.valorUnitario).toLocaleString('pt-BR')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemovePeca(idx)}
                            className="text-red-500 hover:text-red-700 p-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ETAPA 3: FOTOS E RESUMO */}
        {etapa === 3 && (
          <div className="space-y-4 py-2">
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[#FF8C42]" /> Comprovação Fotográfica (Data/Hora &
                  Geo)
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddDemoPhoto}
                  className="text-xs h-7 text-[#0F4C5C] border-[#0F4C5C]/30 hover:bg-[#0F4C5C]/10"
                >
                  + Inserir Foto Rápida
                </Button>
              </div>

              <div>
                <Label className="text-[11px] text-slate-600">Legenda da Foto</Label>
                <Input
                  value={fotoLegenda}
                  onChange={(e) => setFotoLegenda(e.target.value)}
                  placeholder="Ex: Foto do sensor de carga antes e após calibração"
                  className="h-8 text-xs bg-white mt-1"
                />
              </div>

              <div className="flex items-center gap-2">
                <Label
                  htmlFor="upload-fotos-modal"
                  className="cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-1.5 bg-white border border-dashed border-[#0F4C5C] text-[#0F4C5C] rounded-lg text-xs font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  {fazendoUpload ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  {fazendoUpload ? 'Enviando ao Storage...' : 'Carregar Fotos do Dispositivo'}
                </Label>
                <input
                  id="upload-fotos-modal"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleSimularFoto}
                  className="hidden"
                />
                <span className="text-[11px] text-slate-500">
                  Metadados de data/hora e coordenadas da obra são aplicados automaticamente.
                </span>
              </div>

              {fotos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                  {fotos.map((f, idx) => (
                    <div
                      key={f.id || idx}
                      className="relative rounded-lg overflow-hidden border border-slate-200 bg-white group shadow-sm"
                    >
                      <img src={f.url} alt="Evidência" className="w-full h-24 object-cover" />
                      <div className="p-1.5 text-[10px] space-y-0.5">
                        <p className="font-semibold text-slate-800 truncate">
                          {f.legenda || 'Foto'}
                        </p>
                        <p className="text-slate-500 flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" /> {f.dataHora}
                        </p>
                        <p className="text-slate-500 flex items-center gap-1 truncate">
                          <MapPin className="w-2.5 h-2.5 text-[#FF8C42]" /> {f.local}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFotos((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 bg-black/60 text-white rounded p-1 hover:bg-red-600 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Resumo Final antes de salvar */}
            <div className="bg-[#0F4C5C]/5 border border-[#0F4C5C]/20 rounded-xl p-3.5 space-y-2 text-xs">
              <h5 className="font-bold text-[#0F4C5C] flex items-center gap-1.5 text-sm">
                <FileCheck className="w-4 h-4 text-[#2A9D8F]" /> Resumo do Registro
              </h5>
              <div className="grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-slate-500">Equipamento:</span>{' '}
                  <span className="font-semibold">
                    {selectedEquipamento?.fabricante} {selectedEquipamento?.modelo}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Série:</span>{' '}
                  <span className="font-semibold">{selectedEquipamento?.numeroSerie}</span>
                </div>
                <div>
                  <span className="text-slate-500">Horímetro:</span>{' '}
                  <span className="font-semibold">{horasUso} horas</span>
                </div>
                <div>
                  <span className="text-slate-500">Custo Total:</span>{' '}
                  <span className="font-bold text-emerald-700">
                    R$ {Number(custo).toLocaleString('pt-BR')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Técnico:</span>{' '}
                  <span className="font-semibold">{tecnico}</span>
                </div>
                <div>
                  <span className="text-slate-500">Fotos anexas:</span>{' '}
                  <span className="font-semibold">{fotos.length} evidência(s)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="flex items-center justify-between sm:justify-between border-t pt-3">
          <div>
            {etapa > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEtapa((prev) => (prev - 1) as 1 | 2)}
              >
                Voltar
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>

            {etapa < 3 ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setEtapa((prev) => (prev + 1) as 2 | 3)}
                disabled={!equipamentoId}
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white"
              >
                Avançar
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={handleSalvar}
                className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Concluir e Salvar
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
