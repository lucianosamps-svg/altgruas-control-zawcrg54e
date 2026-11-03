import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  atualizarAgendamento,
  cancelarAgendamento,
  type ObraParaAgenda,
  type TecnicoParaAgenda,
} from '@/services/atendimentoService'
import type { EquipamentoSimples } from '@/services/locacoesService'
import type { Agendamento, PrioridadeAgendamento } from '@/types/atendimento'
import { TIPOS_SERVICO_CAMPO } from '@/types/atendimento'
import { CalendarDays, Ban } from 'lucide-react'

// Modal único com as duas ações de manutenção de agendamento:
//  - Editar: abre o formulário já preenchido (data, horário, obra, equipamento, técnico...)
//  - Cancelar: confirmação antes de marcar o agendamento como Cancelado
// O salvamento confirma sucesso só quando o banco devolve a linha gravada.

interface ListasApoio {
  obras: ObraParaAgenda[]
  tecnicos: TecnicoParaAgenda[]
  equipamentos: EquipamentoSimples[]
}

interface ModalEditarAgendamentoProps {
  agendamento: Agendamento | null
  listas: ListasApoio
  onClose: () => void
  onSalvo: (atualizado: Agendamento) => void
}

export function ModalEditarAgendamento({
  agendamento,
  listas,
  onClose,
  onSalvo,
}: ModalEditarAgendamentoProps) {
  const [data, setData] = useState(agendamento?.data || '')
  const [horario, setHorario] = useState(agendamento?.horario || '08:30')
  const [tipoServico, setTipoServico] = useState(agendamento?.tipoServico || TIPOS_SERVICO_CAMPO[0])
  const [obraId, setObraId] = useState(agendamento?.obraId || '')
  const [equipamentoId, setEquipamentoId] = useState(agendamento?.equipamentoId || 'nenhum')
  const [tecnicoId, setTecnicoId] = useState(agendamento?.tecnicoId || '')
  const [prioridade, setPrioridade] = useState<PrioridadeAgendamento>(
    agendamento?.prioridade || 'normal',
  )
  const [observacoes, setObservacoes] = useState(agendamento?.observacoesIniciais || '')
  const [salvando, setSalvando] = useState(false)

  if (!agendamento) return null

  const salvar = async () => {
    if (!data) {
      toast.error('Informe a data do agendamento.')
      return
    }
    if (!obraId) {
      toast.error('Selecione a obra — o técnico precisa do endereço.')
      return
    }
    if (!tecnicoId) {
      toast.error('Selecione o técnico responsável.')
      return
    }
    const obra = listas.obras.find((o) => o.id === obraId)
    const tecnico = listas.tecnicos.find((t) => t.id === tecnicoId)
    const equipamento =
      equipamentoId === 'nenhum' ? null : listas.equipamentos.find((e) => e.id === equipamentoId)

    setSalvando(true)
    try {
      const atualizado = await atualizarAgendamento(agendamento.id, {
        data,
        horario,
        tipoServico,
        obraId,
        obraNome: obra?.nome || '',
        obraEndereco: obra?.endereco || '',
        obraContato: obra?.contato || '',
        obraResponsavel: obra?.responsavel || '',
        equipamentoId: equipamento ? equipamento.id : null,
        equipamentoCodigo: equipamento
          ? `${equipamento.fabricante} ${equipamento.modelo}`
          : equipamentoId === 'nenhum'
            ? ''
            : agendamento.equipamentoCodigo,
        tecnico: tecnico?.nome || '',
        tecnicoId,
        prioridade,
        observacoesIniciais: observacoes,
      })
      toast.success('Agendamento atualizado com sucesso — a agenda já mostra o novo dado.')
      onSalvo(atualizado)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar: motivo desconhecido.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && !salvando && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#004A99]" />
            Editar agendamento {agendamento.codigo ? `· ${agendamento.codigo}` : ''}
          </DialogTitle>
          <DialogDescription>
            Corrija a data, o horário ou qualquer outro dado. A gravação é confirmada no banco antes
            de o sucesso ser mostrado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ed-data">Data</Label>
              <Input
                id="ed-data"
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ed-hora">Horário</Label>
              <Input
                id="ed-hora"
                type="time"
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Tipo de serviço</Label>
            <Select value={tipoServico} onValueChange={setTipoServico}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_SERVICO_CAMPO.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Obra (o endereço vai junto)</Label>
            <Select value={obraId} onValueChange={setObraId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione a obra" />
              </SelectTrigger>
              <SelectContent>
                {listas.obras.length === 0 ? (
                  <SelectItem value="__vazio" disabled>
                    Nenhuma obra cadastrada
                  </SelectItem>
                ) : (
                  listas.obras.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.nome}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Equipamento</Label>
            <Select value={equipamentoId || 'nenhum'} onValueChange={setEquipamentoId}>
              <SelectTrigger>
                <SelectValue placeholder="Nenhum" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nenhum">Nenhum / não se aplica</SelectItem>
                {listas.equipamentos.map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.fabricante} {e.modelo} · {e.numeroSerie}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Técnico responsável</Label>
            <Select value={tecnicoId} onValueChange={setTecnicoId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o técnico" />
              </SelectTrigger>
              <SelectContent>
                {listas.tecnicos.length === 0 ? (
                  <SelectItem value="__vazio" disabled>
                    Nenhum técnico cadastrado
                  </SelectItem>
                ) : (
                  listas.tecnicos.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nome}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Prioridade</Label>
            <Select
              value={prioridade}
              onValueChange={(v) => setPrioridade(v as PrioridadeAgendamento)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="baixa">Baixa</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="alta">Alta</SelectItem>
                <SelectItem value="urgente">Urgente</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="ed-obs">Observações para o técnico</Label>
            <Textarea
              id="ed-obs"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={3}
            />
          </div>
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

interface ModalCancelarAgendamentoProps {
  agendamento: Agendamento | null
  onClose: () => void
  onConfirmado: (atualizado: Agendamento) => void
}

export function ModalCancelarAgendamento({
  agendamento,
  onClose,
  onConfirmado,
}: ModalCancelarAgendamentoProps) {
  const [motivo, setMotivo] = useState('')
  const [processando, setProcessando] = useState(false)

  if (!agendamento) return null

  const confirmar = async () => {
    setProcessando(true)
    try {
      await cancelarAgendamento(agendamento.id, motivo.trim())
      toast.success('Agendamento cancelado. Ele aparece como "Cancelado" até sair da agenda.')
      onConfirmado({ ...agendamento, status: 'Cancelado', motivoNaoExecucao: motivo.trim() })
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao cancelar: motivo desconhecido.')
    } finally {
      setProcessando(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && !processando && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ban className="h-4 w-4 text-red-600" />
            Cancelar agendamento
          </DialogTitle>
          <DialogDescription>
            {agendamento.tipoServico} ·{' '}
            {agendamento.data ? agendamento.data.split('-').reverse().join('/') : ''}
            {agendamento.horario ? ` ${agendamento.horario}` : ''} ·{' '}
            {agendamento.obraNome || 'sem obra'}
          </DialogDescription>
        </DialogHeader>

        <p className="text-sm text-slate-600">
          O agendamento ficará com o status <strong>Cancelado</strong> e sai das próximas execuções.
          Se preferir removê-lo de vez da lista, use a opção de excluir na lista de atendimentos.
        </p>

        <div>
          <Label htmlFor="motivo-cancel">Motivo do cancelamento (opcional)</Label>
          <Textarea
            id="motivo-cancel"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: cliente pediu para adiar; data digitada errada."
            rows={2}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={processando}>
            Não, manter agendado
          </Button>
          <Button variant="destructive" onClick={confirmar} disabled={processando}>
            {processando ? 'Cancelando...' : 'Sim, cancelar agendamento'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface ModalExcluirAgendamentoProps {
  agendamento: Agendamento | null
  onClose: () => void
  onExcluido: (id: string) => void
}

export function ModalExcluirAgendamento({
  agendamento,
  onClose,
  onExcluido,
}: ModalExcluirAgendamentoProps) {
  const [processando, setProcessando] = useState(false)

  if (!agendamento) return null

  const confirmar = async () => {
    setProcessando(true)
    try {
      const { excluirAgendamento } = await import('@/services/atendimentoService')
      await excluirAgendamento(agendamento.id)
      toast.success('Agendamento excluído — ele saiu da lista e da agenda.')
      onExcluido(agendamento.id)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir: motivo desconhecido.')
    } finally {
      setProcessando(false)
    }
  }

  return (
    <Dialog open onOpenChange={(v) => !v && !processando && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ban className="h-4 w-4 text-red-600" />
            Excluir agendamento
          </DialogTitle>
          <DialogDescription>
            {agendamento.tipoServico} ·{' '}
            {agendamento.data ? agendamento.data.split('-').reverse().join('/') : ''} ·{' '}
            {agendamento.obraNome || 'sem obra'}
          </DialogDescription>
        </DialogHeader>

        <p className="text-sm text-slate-600">
          O agendamento será <strong>apagado do banco</strong> e desaparece da lista e da agenda.
          Esta ação não pode ser desfeita. Se quiser apenas marcar como não executado, use
          &ldquo;Cancelar agendamento&rdquo;.
        </p>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={processando}>
            Voltar
          </Button>
          <Button variant="destructive" onClick={confirmar} disabled={processando}>
            {processando ? 'Excluindo...' : 'Sim, excluir de vez'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
