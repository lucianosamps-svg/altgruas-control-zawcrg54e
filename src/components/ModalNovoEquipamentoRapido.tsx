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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TipoEquipamento, StatusEquipamento, TipoProprietarioEquipamento } from '@/types/prontuario'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { carregarModelosEquipamento } from '@/services/modeloEquipamentoService'
import { verificarNumeroSerieExistente } from '@/services/prontuarioService'
import type { ModeloEquipamento } from '@/types/modeloEquipamento'
import { Wrench, Check, Loader2, Layers } from 'lucide-react'
import { toast } from 'sonner'

interface ModalNovoEquipamentoRapidoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSucesso?: (novoEquipamento: any) => void
}

export function ModalNovoEquipamentoRapido({
  open,
  onOpenChange,
  onSucesso,
}: ModalNovoEquipamentoRapidoProps) {
  const { obras, fabricantes, adicionarEquipamento } = useApp()
  const { profile } = useAuth()

  const [modelosDisponiveis, setModelosDisponiveis] = useState<ModeloEquipamento[]>([])
  const [modeloId, setModeloId] = useState<string>('')
  const [numeroSerie, setNumeroSerie] = useState('')
  const [fabricante, setFabricante] = useState('')
  const [modelo, setModelo] = useState('')
  const [tipo, setTipo] = useState<TipoEquipamento>('grua_torre_fixa')
  const [capacidade, setCapacidade] = useState('5.000 kg')
  const [altura, setAltura] = useState('40 m')
  const [ano, setAno] = useState<number>(new Date().getFullYear())
  const [status, setStatus] = useState<StatusEquipamento>('em_obra')
  const [obraId, setObraId] = useState<string>('')
  const [horimetro, setHorimetro] = useState<number>(0)
  const [proprietarioTipo, setNovoProprietarioTipo] =
    useState<TipoProprietarioEquipamento>('construtora')
  const [salvando, setSalvando] = useState(false)

  // Carregar modelos de equipamento para seleção obrigatória
  React.useEffect(() => {
    if (open) {
      carregarModelosEquipamento().then((mods) => {
        const ativos = mods.filter((m) => m.status === 'ativo')
        setModelosDisponiveis(ativos)
      })
    }
  }, [open])

  const handleSelecionarModelo = (id: string) => {
    setModeloId(id)
    const escolhido = modelosDisponiveis.find((m) => m.id === id)
    if (escolhido) {
      setFabricante(escolhido.fabricante)
      setModelo(escolhido.modeloComercial)
      setTipo(escolhido.tipo)
    }
  }

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault()
    // Regra 1: Todo equipamento passa a exigir um modelo vinculado — cadastro de equipamento sem modelo é rejeitado com mensagem clara.
    if (!modeloId) {
      toast.error(
        'Todo equipamento novo exige um modelo vinculado. Selecione um Modelo de Equipamento cadastrado para prosseguir.',
      )
      return
    }
    if (!numeroSerie.trim() || !fabricante.trim() || !modelo.trim()) {
      toast.error('Preencha os campos obrigatórios (Número de Série, Fabricante e Modelo)')
      return
    }

    setSalvando(true)
    try {
      const serieFormatada = numeroSerie.trim().toUpperCase()

      // Consulta real ao banco de dados: só avisa duplicidade se o registro EXISTIR no banco
      const checagem = await verificarNumeroSerieExistente(serieFormatada)
      if (checagem.existe) {
        toast.error(
          `O número de série "${serieFormatada}" já está cadastrado no banco de dados. Verifique a numeração digitada.`,
        )
        return
      }

      const criado = await adicionarEquipamento({
        numeroSerie: serieFormatada,
        modeloId,
        fabricante: fabricante.trim(),
        modelo: modelo.trim(),
        tipo,
        capacidadeCarga: capacidade.trim() || '5.000 kg',
        alturaMaxima: altura.trim() || '40 m',
        anoFabricacao: Number(ano) || new Date().getFullYear(),
        status,
        obraId: obraId || '',
        responsavelTecnico: profile?.nome || 'AltGruas Gestão',
        horasUso: Number(horimetro) || 0,
        proprietarioTipo,
        proprietarioNome:
          proprietarioTipo === 'construtora'
            ? 'Construtora'
            : proprietarioTipo === 'locadora'
              ? 'Locadora'
              : 'Prestadora',
      })

      toast.success(
        `Equipamento ${criado.fabricante} ${criado.modelo} (${criado.numeroSerie}) cadastrado com sucesso!`,
      )

      // Limpar formulário e fechar modal SOMENTE em sucesso confirmado
      setModeloId('')
      setNumeroSerie('')
      setFabricante('')
      setModelo('')
      setCapacidade('5.000 kg')
      setAltura('40 m')
      setHorimetro(0)
      setObraId('')

      onOpenChange(false)
      if (onSucesso) onSucesso(criado)
    } catch (err: any) {
      const msg = err?.message || 'Erro ao salvar equipamento'
      const textoErro = msg.startsWith('Erro ao salvar:') ? msg : `Erro ao salvar: ${msg}`
      toast.error(textoErro)
      // Mantém o modal aberto e preserva todos os dados digitados para o usuário
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
            <Wrench className="w-5 h-5 text-[#004A99]" />
            Cadastrar Novo Equipamento
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Adicione uma grua ou elevador de cremalheira à frota gerenciada no app.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSalvar} className="space-y-4 py-2 text-xs">
          {/* Modelo Vinculado - OBRIGATÓRIO (Regra 1) */}
          <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-200">
            <Label className="text-xs font-black text-[#004A99] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              Modelo de Equipamento (Família Técnica) *
            </Label>
            <p className="text-[11px] text-slate-600 mt-0.5 mb-2">
              Todo equipamento novo exige um modelo vinculado para carregar o ranking de
              dificuldade, ferramentas e EPIs.
            </p>
            <Select value={modeloId} onValueChange={handleSelecionarModelo}>
              <SelectTrigger className="h-9 text-xs bg-white border-blue-300 rounded-lg">
                <SelectValue placeholder="Selecione o modelo do equipamento..." />
              </SelectTrigger>
              <SelectContent className="bg-white">
                {modelosDisponiveis.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.fabricante} {m.modeloComercial} ({m.tipo.replace(/_/g, ' ')})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!modeloId && (
              <p className="text-[10px] text-rose-600 font-bold mt-1.5">
                Obrigatório: o cadastro será rejeitado caso o modelo não seja selecionado.
              </p>
            )}
          </div>

          {/* Tipo de Equipamento */}
          <div>
            <Label className="text-xs font-bold text-slate-700">Tipo de Equipamento *</Label>
            <div className="grid grid-cols-3 gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setTipo('grua_torre_fixa')}
                className={`py-2 px-2 text-[11px] font-bold rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tipo === 'grua_torre_fixa'
                    ? 'bg-[#004A99] text-white border-[#004A99]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>Grua Torre Fixa</span>
              </button>
              <button
                type="button"
                onClick={() => setTipo('grua_ascensional')}
                className={`py-2 px-2 text-[11px] font-bold rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tipo === 'grua_ascensional'
                    ? 'bg-[#004A99] text-white border-[#004A99]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>Grua Ascensional</span>
              </button>
              <button
                type="button"
                onClick={() => setTipo('elevador_cremalheira')}
                className={`py-2 px-2 text-[11px] font-bold rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tipo === 'elevador_cremalheira'
                    ? 'bg-[#F48024] text-white border-[#F48024]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>Elevador Cremalheira</span>
              </button>
            </div>
          </div>

          {/* Série e Fabricante */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">Número de Série / Tag *</Label>
              <Input
                required
                value={numeroSerie}
                onChange={(e) => setNumeroSerie(e.target.value.toUpperCase())}
                placeholder="Ex.: GRUA-01 ou SGT-3610"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl font-mono uppercase"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Fabricante *</Label>
              <Input
                required
                value={fabricante}
                onChange={(e) => setFabricante(e.target.value)}
                placeholder="Ex.: Soima, Potain, Liebherr..."
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Modelo e Ano */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">Modelo *</Label>
              <Input
                required
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
                placeholder="Ex.: SGT 3610 TL ou MC 85"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Ano de Fabricação</Label>
              <Input
                type="number"
                value={ano}
                onChange={(e) => setAno(Number(e.target.value))}
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Capacidade e Altura */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">Capacidade Máxima</Label>
              <Input
                value={capacidade}
                onChange={(e) => setCapacidade(e.target.value)}
                placeholder="Ex.: 5.000 kg"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Altura Máxima</Label>
              <Input
                value={altura}
                onChange={(e) => setAltura(e.target.value)}
                placeholder="Ex.: 40 m"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Obra Alocada & Horímetro */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">Obra / Canteiro Atual</Label>
              <Select
                value={obraId || 'patio'}
                onValueChange={(v) => setObraId(v === 'patio' ? '' : v)}
              >
                <SelectTrigger className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl">
                  <SelectValue placeholder="Selecione a obra..." />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="patio">Pátio Central / Sem Obra</SelectItem>
                  {obras.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.nome} ({o.cliente || 'Obra'})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Horímetro Inicial (h)</Label>
              <Input
                type="number"
                value={horimetro}
                onChange={(e) => setHorimetro(Number(e.target.value))}
                placeholder="0"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">Status Operacional</Label>
              <Select value={status} onValueChange={(v: StatusEquipamento) => setStatus(v)}>
                <SelectTrigger className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="em_obra">Em Obra</SelectItem>
                  <SelectItem value="em_manutencao">Em Manutenção</SelectItem>
                  <SelectItem value="parado">Parado no Pátio</SelectItem>
                  <SelectItem value="desmobilizado">Desmobilizado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Proprietário</Label>
              <Select
                value={proprietarioTipo}
                onValueChange={(v: TipoProprietarioEquipamento) => setNovoProprietarioTipo(v)}
              >
                <SelectTrigger className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="construtora">Construtora</SelectItem>
                  <SelectItem value="locadora">Locadora</SelectItem>
                  <SelectItem value="prestadora">Prestadora</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs h-9 rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={salvando}
              size="sm"
              className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-9 px-4 rounded-xl gap-1.5"
            >
              {salvando ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Cadastrando...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Salvar Equipamento</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
