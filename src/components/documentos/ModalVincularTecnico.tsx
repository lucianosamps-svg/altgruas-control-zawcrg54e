import { useState, useEffect } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { TecnicoPerfil, VinculoTecnicoObra } from '@/types/documentosContratos'
import {
  validarEscalacaoTecnico,
  salvarVinculoTecnicoObra,
} from '@/services/documentosContratosService'
import { UserPlus, AlertTriangle, ShieldCheck, Loader2 } from 'lucide-react'

interface ModalVincularTecnicoProps {
  aberto: boolean
  onClose: () => void
  onSalvo: (vinculo: VinculoTecnicoObra) => void
  tecnicos: TecnicoPerfil[]
  obras: { id: string; nome: string; construtoraId?: string }[]
  construtoras: { id: string; nome: string }[]
  contratos: { id: string; numeroContrato: string; construtoraId: string }[]
}

export function ModalVincularTecnico({
  aberto,
  onClose,
  onSalvo,
  tecnicos,
  obras,
  construtoras,
  contratos,
}: ModalVincularTecnicoProps) {
  const [tecnicoId, setTecnicoId] = useState('')
  const [obraId, setObraId] = useState('')
  const [construtoraId, setConstrutoraId] = useState('')
  const [contratoId, setContratoId] = useState('')
  const [funcaoDesignada, setFuncaoDesignada] = useState('')
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().split('T')[0])
  const [salvando, setSalvando] = useState(false)

  // Ao mudar técnico, preenche função padrão
  const handleTecnicoChange = (id: string) => {
    setTecnicoId(id)
    const t = tecnicos.find((tec) => tec.id === id)
    if (t) {
      setFuncaoDesignada(t.funcao)
    }
  }

  // Ao mudar obra, preenche construtora automaticamente
  const handleObraChange = (oId: string) => {
    setObraId(oId)
    const o = obras.find((ob) => ob.id === oId)
    if (o && o.construtoraId) {
      setConstrutoraId(o.construtoraId)
      const ct = contratos.find((c) => c.construtoraId === o.construtoraId)
      if (ct) setContratoId(ct.id)
    }
  }

  const tecnicoSelecionado = tecnicos.find((t) => t.id === tecnicoId)
  const validacaoEscalacao = validarEscalacaoTecnico(tecnicoSelecionado)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tecnicoId) {
      alert('Selecione o técnico para a escalação.')
      return
    }

    if (!validacaoEscalacao.apto) {
      const confirma = confirm(
        `ATENÇÃO: O técnico possui certificados obrigatórios VENCIDOS!\n\n${validacaoEscalacao.motivoBloqueio}\n\nDeseja registrar o vínculo mesmo assim com status "Bloqueado por Certificado Vencido"?`,
      )
      if (!confirma) return
    }

    setSalvando(true)
    try {
      const { data, error } = await salvarVinculoTecnicoObra(
        {
          tecnicoId,
          obraId: obraId || null,
          construtoraId: construtoraId || null,
          contratoId: contratoId || null,
          funcaoDesignada: funcaoDesignada || tecnicoSelecionado?.funcao,
          dataInicio,
          ativo: true,
        },
        tecnicoSelecionado,
      )

      if (error || !data) {
        alert('Erro ao salvar vinculação do técnico.')
        return
      }

      onSalvo(data)
      onClose()
    } catch (err) {
      console.error('Falha ao vincular técnico:', err)
      alert('Erro ao vincular técnico.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#002B49] text-lg font-bold">
            <UserPlus className="w-5 h-5 text-[#EA6A1E]" />
            Escalar Técnico em Obra / Contrato
          </DialogTitle>
          <DialogDescription className="text-slate-600 text-xs">
            Defina o profissional habilitado e a obra onde irá atuar. O sistema valida os
            certificados obrigatórios.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Técnico */}
          <div className="space-y-1.5">
            <Label htmlFor="tecnico">Profissional Habilitado *</Label>
            <Select value={tecnicoId} onValueChange={handleTecnicoChange} required>
              <SelectTrigger id="tecnico">
                <SelectValue placeholder="Selecione o técnico" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {tecnicos.map((t) => {
                  const val = validarEscalacaoTecnico(t)
                  return (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nomeCompleto} - {t.funcao} {!val.apto ? '⚠️ (Cert. Vencido)' : '✓ (Apto)'}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Destaque da Validação de Escalação */}
          {tecnicoSelecionado && (
            <div
              className={`p-3 rounded-lg border text-xs ${
                !validacaoEscalacao.apto
                  ? 'bg-red-50 border-red-300 text-red-900'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              }`}
            >
              <div className="flex items-center gap-2 font-bold mb-1">
                {!validacaoEscalacao.apto ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    <span>ESCALAÇÃO BLOQUEADA / EM ALERTA</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>PROFISSIONAL APTO PARA ESCALAÇÃO</span>
                  </>
                )}
              </div>
              <p>
                {!validacaoEscalacao.apto
                  ? validacaoEscalacao.motivoBloqueio
                  : `Todos os certificados obrigatórios do técnico estão vigentes (${tecnicoSelecionado.certificados?.length || 0} certificados cadastrados).`}
              </p>
            </div>
          )}

          {/* Obra */}
          <div className="space-y-1.5">
            <Label htmlFor="obra">Obra / Canteiro *</Label>
            <Select value={obraId} onValueChange={handleObraChange}>
              <SelectTrigger id="obra">
                <SelectValue placeholder="Selecione a obra" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {obras.map((ob) => (
                  <SelectItem key={ob.id} value={ob.id}>
                    {ob.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Construtora e Função */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="construtora">Construtora</Label>
              <Select value={construtoraId} onValueChange={setConstrutoraId}>
                <SelectTrigger id="construtora">
                  <SelectValue placeholder="Cliente" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {construtoras.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="funcaoDesignada">Função na Obra</Label>
              <Input
                id="funcaoDesignada"
                value={funcaoDesignada}
                onChange={(e) => setFuncaoDesignada(e.target.value)}
                placeholder="Ex: Operador Grua"
              />
            </div>
          </div>

          {/* Data de Início */}
          <div className="space-y-1.5">
            <Label htmlFor="dataInicio">Data de Início da Atuação *</Label>
            <Input
              id="dataInicio"
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              required
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={salvando}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-[#002B49] hover:bg-[#072433] text-white font-bold"
              disabled={salvando}
            >
              {salvando ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Salvando Escalação...
                </>
              ) : (
                'Confirmar Escalação'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
