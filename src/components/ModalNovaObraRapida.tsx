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
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Building, Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface ModalNovaObraRapidaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSucesso?: (novaObra: any) => void
}

export function ModalNovaObraRapida({ open, onOpenChange, onSucesso }: ModalNovaObraRapidaProps) {
  const { construtoras, adicionarObra } = useApp()
  const { profile } = useAuth()

  const [nome, setNome] = useState('')
  const [construtoraId, setConstrutoraId] = useState('')
  const [cliente, setCliente] = useState('')
  const [endereco, setEndereco] = useState('')
  const [contato, setContato] = useState('')
  // Regra de produto (v0.0.200): quem cadastra não vira responsável pela obra.
  const [responsavelTecnico, setResponsavelTecnico] = useState('')
  const [salvando, setSalvando] = useState(false)
  void profile

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nome.trim() || (!construtoraId && !cliente.trim())) {
      toast.error('Informe o nome da obra e selecione a construtora vinculada.')
      return
    }

    const constrObj = construtoras.find((c) => c.id === construtoraId)
    const clienteFinal = constrObj ? constrObj.nome : cliente.trim()

    setSalvando(true)
    try {
      const nova = await adicionarObra({
        nome: nome.trim(),
        cliente: clienteFinal,
        construtoraId: construtoraId || undefined,
        endereco: endereco.trim() || 'Santa Catarina - SC',
        contato: contato.trim() || undefined,
        // Regra permanente: nenhum cadastro é atribuído a quem o criou. Sem RT informado, fica vazio.
        responsavelTecnico: responsavelTecnico.trim(),
        dataInicio: new Date().toISOString().split('T')[0],
      })

      toast.success(`Canteiro "${nova.nome}" cadastrado com sucesso!`)

      // Limpar
      setNome('')
      setConstrutoraId('')
      setCliente('')
      setEndereco('')
      setContato('')

      onOpenChange(false)
      if (onSucesso) onSucesso(nova)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao cadastrar canteiro de obra')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
            <Building className="w-5 h-5 text-[#004A99]" />
            Cadastrar Novo Canteiro de Obra
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Crie um novo canteiro vinculado a uma construtora parceira para alocação de
            equipamentos.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSalvar} className="space-y-4 py-2 text-xs">
          <div>
            <Label className="text-xs font-bold text-slate-700">Nome da Obra / Canteiro *</Label>
            <Input
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Residencial Bella Vista ou Edifício Tower"
              className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <Label className="text-xs font-bold text-slate-700">Construtora Vinculada *</Label>
            <Select
              value={construtoraId}
              onValueChange={(val) => {
                setConstrutoraId(val)
                const c = construtoras.find((item) => item.id === val)
                if (c) {
                  setCliente(c.nome)
                  if (c.contato && !contato) setContato(c.contato)
                }
              }}
            >
              <SelectTrigger className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl">
                <SelectValue placeholder="Selecione a Construtora..." />
              </SelectTrigger>
              <SelectContent className="bg-white">
                {construtoras.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nome} {c.cnpj ? `(${c.cnpj})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-[10px] text-slate-400 mt-1 block">
              A construtora vinculada terá acesso a este canteiro pelo Portal da Construtora.
            </span>
          </div>

          {!construtoraId && (
            <div>
              <Label className="text-xs font-bold text-slate-700">
                Nome do Cliente / Construtora (Manual)
              </Label>
              <Input
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                placeholder="Ex.: Construtora Exemplo Ltda"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          )}

          <div>
            <Label className="text-xs font-bold text-slate-700">Endereço do Canteiro</Label>
            <Input
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              placeholder="Ex.: Rua Principal, 1500 - Bairro / Centro"
              className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">Contato no Canteiro</Label>
              <Input
                value={contato}
                onChange={(e) => setContato(e.target.value)}
                placeholder="(47) 99999-9999"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Responsável Técnico (RT)</Label>
              <Input
                value={responsavelTecnico}
                onChange={(e) => setResponsavelTecnico(e.target.value)}
                placeholder="RT do canteiro (opcional)"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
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
                  <span>Salvar Obra</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
