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
import { TipoCliente, Cliente } from '@/types/prontuario'
import { salvarCliente } from '@/services/clientesService'
import { salvarGestoresDaConstrutora } from '@/services/carteiraGestorService'
import { useAuth } from '@/hooks/use-auth'
import { Building2, Truck, HardHat, Check, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface ModalNovoClienteEmpresaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tipoPredefinido?: TipoCliente
  onSucesso?: (novoCliente: any) => void
}

export function ModalNovoClienteEmpresa({
  open,
  onOpenChange,
  tipoPredefinido = 'construtora',
  onSucesso,
}: ModalNovoClienteEmpresaProps) {
  const { isGestor, user } = useAuth()
  const [tipo, setTipo] = useState<TipoCliente>(tipoPredefinido)
  const [razaoSocial, setRazaoSocial] = useState('')
  const [nomeFantasia, setNomeFantasia] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [representanteLegal, setRepresentanteLegal] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [endereco, setEndereco] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Sincroniza quando o tipo predefinido muda ao abrir
  React.useEffect(() => {
    if (open) {
      setTipo(tipoPredefinido)
    }
  }, [open, tipoPredefinido])

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!razaoSocial.trim()) {
      toast.error('Informe a Razão Social da empresa.')
      return
    }

    setSalvando(true)
    try {
      const salvo = await salvarCliente({
        razaoSocial: razaoSocial.trim(),
        nomeFantasia: nomeFantasia.trim() || razaoSocial.trim(),
        cnpj: cnpj.trim() || undefined,
        tipo,
        representanteLegal: representanteLegal.trim() || undefined,
        email: email.trim() || undefined,
        telefone: telefone.trim() || undefined,
        endereco: endereco.trim() || undefined,
      } as any)

      // Se quem cadastrou for gestor comercial, vincula a nova construtora
      // automaticamente à carteira dele (gestores_ids), garantindo que ela
      // apareça imediatamente na carteira dele.
      if (salvo?.id && tipo === 'construtora' && isGestor && user?.id) {
        await salvarGestoresDaConstrutora(salvo.id, [user.id])
      }

      toast.success(
        `${
          tipo === 'construtora'
            ? 'Construtora'
            : tipo === 'locadora'
              ? 'Locadora'
              : 'Prestadora de serviço'
        } cadastrada com sucesso!`,
      )

      // Limpar formulário
      setRazaoSocial('')
      setNomeFantasia('')
      setCnpj('')
      setRepresentanteLegal('')
      setEmail('')
      setTelefone('')
      setEndereco('')

      onOpenChange(false)
      if (onSucesso) onSucesso(salvo)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar cliente/empresa.')
    } finally {
      setSalvando(false)
    }
  }

  const getTituloPorTipo = () => {
    switch (tipo) {
      case 'construtora':
        return 'Cadastrar Construtora'
      case 'locadora':
        return 'Cadastrar Locadora'
      case 'prestadora_servico':
        return 'Cadastrar Prestadora de Serviço'
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-white rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-black text-slate-900 uppercase tracking-tight">
            {getTituloPorTipo()}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Cadastre uma nova empresa parceira no ecossistema do AltGruas Control.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSalvar} className="space-y-4 py-2 text-xs">
          {/* Seletor de Tipo */}
          <div>
            <Label className="text-xs font-bold text-slate-700">Categoria da Empresa *</Label>
            <div className="grid grid-cols-3 gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => setTipo('construtora')}
                className={`py-2 px-3 text-xs font-bold rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tipo === 'construtora'
                    ? 'bg-[#004A99] text-white border-[#004A99] shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>Construtora</span>
              </button>
              <button
                type="button"
                onClick={() => setTipo('locadora')}
                className={`py-2 px-3 text-xs font-bold rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tipo === 'locadora'
                    ? 'bg-[#F48024] text-white border-[#F48024] shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Truck className="w-4 h-4" />
                <span>Locadora</span>
              </button>
              <button
                type="button"
                onClick={() => setTipo('prestadora_servico')}
                className={`py-2 px-3 text-xs font-bold rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tipo === 'prestadora_servico'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <HardHat className="w-4 h-4" />
                <span>Prestadora</span>
              </button>
            </div>
          </div>

          {/* Razão Social & Nome Fantasia */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">Razão Social *</Label>
              <Input
                required
                value={razaoSocial}
                onChange={(e) => setRazaoSocial(e.target.value)}
                placeholder="Ex.: Alfa Construções Ltda"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Nome Fantasia</Label>
              <Input
                value={nomeFantasia}
                onChange={(e) => setNomeFantasia(e.target.value)}
                placeholder="Ex.: Construtora Alfa"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* CNPJ & Representante Legal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">CNPJ</Label>
              <Input
                value={cnpj}
                onChange={(e) => setCnpj(e.target.value)}
                placeholder="00.000.000/0000-00"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Representante Legal</Label>
              <Input
                value={representanteLegal}
                onChange={(e) => setRepresentanteLegal(e.target.value)}
                placeholder="Nome do gestor ou engenheiro"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Contatos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-bold text-slate-700">E-mail Comercial</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contato@empresa.com.br"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <Label className="text-xs font-bold text-slate-700">Telefone / WhatsApp</Label>
              <Input
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(47) 99999-9999"
                className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
              />
            </div>
          </div>

          {/* Endereço */}
          <div>
            <Label className="text-xs font-bold text-slate-700">Endereço Principal</Label>
            <Input
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              placeholder="Rua, número, bairro, cidade - UF"
              className="mt-1 h-9 text-xs bg-slate-50 border-slate-200 rounded-xl"
            />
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
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Salvar {getTituloPorTipo().replace('Cadastrar ', '')}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
