import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { atualizarDataHoraAtendimentoConcluido } from '@/services/atendimentoService'
import type { Agendamento } from '@/types/atendimento'
import { Clock } from 'lucide-react'

/**
 * Editar a data e a hora de um atendimento JÁ CONCLUÍDO.
 *
 * REGRA GERAL PÓS-CONCLUSÃO: qualquer alteração em atendimento/relatório
 * concluído é SOMENTE do admin. O componente nem renderiza para os demais
 * papéis (o `isAdmin` é verificado aqui e na tela que o chama).
 *
 * Ajusta a data/horário do agendamento e as horas de chegada/saída do
 * relatório vinculado (duração recalculada a partir do novo par).
 */
interface ModalEditarDataHoraAtendimentoProps {
  agendamento: Agendamento | null
  isAdmin: boolean
  onClose: () => void
  onSalvo: (atualizado: Agendamento) => void
}

export function ModalEditarDataHoraAtendimento({
  agendamento,
  isAdmin,
  onClose,
  onSalvo,
}: ModalEditarDataHoraAtendimentoProps) {
  const [data, setData] = useState(agendamento?.data || '')
  const [horario, setHorario] = useState(agendamento?.horario || '08:30')
  const [checkinHora, setCheckinHora] = useState(agendamento?.checkin?.hora || '')
  const [checkoutHora, setCheckoutHora] = useState(agendamento?.checkout?.hora || '')
  const [salvando, setSalvando] = useState(false)

  if (!agendamento || !isAdmin) return null

  const salvar = async () => {
    if (!data) {
      toast.error('Informe a data do atendimento.')
      return
    }
    if (checkinHora && checkoutHora && checkoutHora <= checkinHora) {
      toast.error('A hora de saída deve ser depois da hora de chegada.')
      return
    }
    setSalvando(true)
    try {
      const atualizado = await atualizarDataHoraAtendimentoConcluido(agendamento.id, {
        data,
        horario,
        checkinHora: checkinHora || undefined,
        checkoutHora: checkoutHora || undefined,
      })
      toast.success('Data e hora atualizadas — o relatório e a agenda já mostram o novo dado.')
      onSalvo(atualizado)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar: motivo desconhecido.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && !salvando && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#004A99]" />
            Editar data e hora do atendimento {agendamento.codigo ? `· ${agendamento.codigo}` : ''}
          </DialogTitle>
          <DialogDescription>
            Ajuste exclusivo do administrador para atendimento já concluído. A correção entra no
            atendimento e no relatório vinculado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="aj-data">Data do atendimento</Label>
              <Input
                id="aj-data"
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="aj-hora">Horário previsto</Label>
              <Input
                id="aj-hora"
                type="time"
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="aj-chegada">Chegada (check-in)</Label>
              <Input
                id="aj-chegada"
                type="time"
                value={checkinHora}
                onChange={(e) => setCheckinHora(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="aj-saida">Saída (check-out)</Label>
              <Input
                id="aj-saida"
                type="time"
                value={checkoutHora}
                onChange={(e) => setCheckoutHora(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Deixe chegada/saída como estão se só a data precisar de correção. A duração é
            recalculada a partir do novo par de horas.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={salvando}>
            Voltar sem salvar
          </Button>
          <Button onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar alterações'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
