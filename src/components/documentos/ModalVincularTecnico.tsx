import React, { useState, useEffect } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import { VinculoTecnicoObra, TecnicoPerfil, Contrato } from '@/types/documentosContratos'
import { Obra, Construtora } from '@/types/prontuario'
import { salvarVinculoTecnicoObra } from '@/services/documentosContratosService'
import { toast } from 'sonner'

interface ModalVincularTecnicoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSalvo: (vinculo: VinculoTecnicoObra) => void
  tecnicos: TecnicoPerfil[]
  obras: Obra[]
  contratos: Contrato[]
  construtoras: Construtora[]
}

export function ModalVincularTecnico({
  open,
  onOpenChange,
  onSalvo,
  tecnicos,
  obras,
  contratos,
  construtoras,
}: ModalVincularTecnicoProps) {
  const [salvando, setSalvando] = useState(false)
  const [tecnicoId, setTecnicoId] = useState('')
  const [construtoraId, setConstrutoraId] = useState('')
  const [obraId, setObraId] = useState('')
  const [contratoId, setContratoId] = useState('')
  const [funcaoDesignada, setFuncaoDesignada] = useState('')
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    if (open) {
      setTecnicoId(tecnicos[0]?.id || '')
      setConstrutoraId(construtoras[0]?.id || '')
      setObraId(obras[0]?.id || '')
      setContratoId(contratos[0]?.id || '')
      setFuncaoDesignada('Técnico Responsável pela Manutenção da Obra')
      setDataInicio(new Date().toISOString().split('T')[0])
    }
  }, [open, tecnicos, construtoras, obras, contratos])

  // Filtra obras e contratos pela construtora selecionada
  const obrasFiltradas = construtoraId
    ? obras.filter((o) => o.construtoraId === construtoraId)
    : obras

  const contratosFiltrados = construtoraId
    ? contratos.filter((c) => c.construtoraId === construtoraId)
    : contratos

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tecnicoId) {
      toast.error('Selecione o técnico da AltGruas')
      return
    }
    if (!construtoraId) {
      toast.error('Selecione a construtora cliente')
      return
    }

    setSalvando(true)
    try {
      const { data, error } = await salvarVinculoTecnicoObra({
        tecnicoId,
        construtoraId,
        obraId: obraId || null,
        contratoId: contratoId || null,
        funcaoDesignada: funcaoDesignada.trim(),
        dataInicio,
        ativo: true,
      })

      if (error || !data) {
        toast.error('Erro ao registrar vínculo de técnico')
      } else {
        toast.success('Técnico vinculado com sucesso! Visível para a construtora no Portal.')
        onSalvo(data)
        onOpenChange(false)
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro inesperado')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-white p-6 rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-[#004A99] tracking-tight">
            Vincular Técnico à Obra / Contrato
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Designa o técnico para uma obra ou construtora específica. Apenas técnicos vinculados a
            contratos ativos ficam visíveis no portal do cliente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">Técnico AltGruas *</Label>
            <Select value={tecnicoId} onValueChange={setTecnicoId}>
              <SelectTrigger className="h-10 text-xs">
                <SelectValue placeholder="Selecione o técnico" />
              </SelectTrigger>
              <SelectContent>
                {tecnicos.map((t) => (
                  <SelectItem key={t.id} value={t.id} className="text-xs">
                    {t.nomeCompleto} — {t.funcao}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">Construtora Cliente *</Label>
            <Select
              value={construtoraId}
              onValueChange={(val) => {
                setConstrutoraId(val)
                const novasObras = obras.filter((o) => o.construtoraId === val)
                if (novasObras.length > 0) setObraId(novasObras[0].id)
                else setObraId('')
              }}
            >
              <SelectTrigger className="h-10 text-xs">
                <SelectValue placeholder="Selecione a construtora" />
              </SelectTrigger>
              <SelectContent>
                {construtoras.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">
                    {c.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Obra Designada</Label>
              <Select value={obraId} onValueChange={setObraId}>
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue placeholder="Selecione a obra" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="" className="text-xs text-slate-500">
                    Todas as obras da construtora
                  </SelectItem>
                  {obrasFiltradas.map((o) => (
                    <SelectItem key={o.id} value={o.id} className="text-xs">
                      {o.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Contrato Vinculado</Label>
              <Select value={contratoId} onValueChange={setContratoId}>
                <SelectTrigger className="h-10 text-xs">
                  <SelectValue placeholder="Selecione o contrato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="" className="text-xs text-slate-500">
                    Sem contrato específico
                  </SelectItem>
                  {contratosFiltrados.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="text-xs">
                      {c.numeroContrato} - {c.titulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">Função Designada na Obra</Label>
            <Input
              value={funcaoDesignada}
              onChange={(e) => setFuncaoDesignada(e.target.value)}
              placeholder="Ex: Operador Titular / Mecânico Responsável"
              className="h-10 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold text-slate-700">Data de Início da Atuação *</Label>
            <Input
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className="h-10 text-xs"
              required
            />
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
              Confirmar Vínculo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
