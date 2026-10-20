import { useState } from 'react'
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
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PacoteFechamento, EnvioDocumento, CanalEnvio } from '@/types/documentosContratos'
import {
  registrarEnvioDocumento,
  registrarAuditoriaAcesso,
} from '@/services/documentosContratosService'
import { Send, Loader2, Mail, Globe, MessageSquare, CheckCircle2 } from 'lucide-react'

interface ModalRegistrarEnvioProps {
  aberto: boolean
  onClose: () => void
  pacote: PacoteFechamento | null
  onEnviado: (envio: EnvioDocumento) => void
}

export const CANAIS_ENVIO_CONFIG = [
  {
    id: 'portal',
    label: 'Portal da Construtora (Acesso Digital Imediato)',
    desc: 'O cliente visualiza o pacote diretamente no seu painel seguro do AltGruas Control.',
    icone: Globe,
  },
  {
    id: 'email_notificado',
    label: 'Disponibilizar no Portal + Notificar por E-mail',
    desc: 'Registra o envio com dados do destinatário para envio de comunicado oficial.',
    icone: Mail,
  },
  {
    id: 'whatsapp_link',
    label: 'Link de Transmissão Rápida / WhatsApp SESMT',
    desc: 'Gera comprovante e link para envio direto ao coordenador de segurança da obra.',
    icone: MessageSquare,
  },
] as const

export function ModalRegistrarEnvio({
  aberto,
  onClose,
  pacote,
  onEnviado,
}: ModalRegistrarEnvioProps) {
  const [canal, setCanal] = useState<CanalEnvio>('portal')
  const [destinatarioNome, setDestinatarioNome] = useState('')
  const [destinatarioEmail, setDestinatarioEmail] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (!pacote) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setEnviando(true)

    try {
      const resumoItens = pacote.itensManifesto.map((item) => ({
        nome: item.titulo,
        tipo: item.tipo,
        versao: item.versao || 1,
        validade: item.dataValidade || null,
      }))

      const { data, error } = await registrarEnvioDocumento({
        pacoteId: pacote.id,
        construtoraId: pacote.construtoraId,
        contratoId: pacote.contratoId || null,
        obraId: pacote.obraId || null,
        titulo: `Envio: ${pacote.titulo}`,
        canalEnvio: canal,
        destinatarioNome: destinatarioNome || pacote.construtoraNome || 'Gestor da Construtora',
        destinatarioEmail,
        versaoEnviada: pacote.versaoPacote || 1,
        resumoItens,
        observacoes,
      })

      if (error || !data) {
        alert('Falha ao registrar envio do pacote.')
        return
      }

      // Auditoria
      await registrarAuditoriaAcesso({
        construtoraId: pacote.construtoraId,
        construtoraNome: pacote.construtoraNome || '',
        tipoDocumento: 'pacote_fechamento',
        documentoId: pacote.id,
        documentoNome: pacote.titulo,
        acao: 'enviou',
      })

      onEnviado(data)
      onClose()
    } catch (err) {
      console.error('Falha ao enviar:', err)
      alert('Erro inesperado ao registrar envio.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#002B49] text-lg font-bold">
            <Send className="w-5 h-5 text-[#EA6A1E]" />
            Registrar Transmissão / Envio ao Cliente
          </DialogTitle>
          <DialogDescription className="text-slate-600 text-xs">
            Envie ou libere o pacote <strong>{pacote.codigo}</strong> (v{pacote.versaoPacote}) para
            a construtora <strong>{pacote.construtoraNome}</strong>.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Canal de Envio */}
          <div className="space-y-1.5">
            <Label htmlFor="canal">Canal de Envio / Disponibilização *</Label>
            <Select value={canal} onValueChange={(val) => setCanal(val as CanalEnvio)}>
              <SelectTrigger id="canal">
                <SelectValue placeholder="Selecione o canal" />
              </SelectTrigger>
              <SelectContent>
                {CANAIS_ENVIO_CONFIG.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-slate-500">
              {CANAIS_ENVIO_CONFIG.find((c) => c.id === canal)?.desc}
            </p>
          </div>

          {/* Destinatário */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="destinatarioNome">Nome do Destinatário</Label>
              <Input
                id="destinatarioNome"
                value={destinatarioNome}
                onChange={(e) => setDestinatarioNome(e.target.value)}
                placeholder="Ex: Engenheiro de Obra / SESMT"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="destinatarioEmail">E-mail de Contato</Label>
              <Input
                id="destinatarioEmail"
                type="email"
                value={destinatarioEmail}
                onChange={(e) => setDestinatarioEmail(e.target.value)}
                placeholder="Ex: engenharia@construtora.com.br"
              />
            </div>
          </div>

          {/* Observações */}
          <div className="space-y-1.5">
            <Label htmlFor="observacoes">Observações do Envio / Registro</Label>
            <Textarea
              id="observacoes"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Ex: Pacote completo transmitido para liberação do canteiro. Obra Torre A."
              rows={2}
            />
          </div>

          {/* Resumo do que será transmitido */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs space-y-1">
            <div className="font-semibold text-slate-700">Resumo da Transmissão:</div>
            <div className="text-slate-600">
              • <strong>{pacote.itensManifesto.length}</strong> documentos indexados (AltGruas +
              Técnicos)
            </div>
            <div className="text-slate-600">
              • Versão do Pacote: <strong>v{pacote.versaoPacote}</strong>
            </div>
            <div className="text-[11px] text-slate-500 pt-1">
              Fica registrado na auditoria com data, hora, usuário e versão para total
              rastreabilidade.
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={enviando}>
              Cancelar
            </Button>
            <Button
              type="submit"
              className="bg-[#002B49] hover:bg-[#072433] text-white font-bold"
              disabled={enviando}
            >
              {enviando ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Registrando Envio...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Confirmar e Registrar Envio
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
