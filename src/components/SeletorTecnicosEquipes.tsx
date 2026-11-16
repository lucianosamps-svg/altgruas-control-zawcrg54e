// SELETOR DE TÉCNICOS E EQUIPES — usado no agendamento de campo.
// Permite escolher um ou mais técnicos específicos e/ou escalar uma equipe
// inteira; a equipe pode ser criada ali mesmo (nome + membros).
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { carregarEquipes, criarEquipe, type EquipeTecnicos } from '@/services/equipesService'
import type { TecnicoParaAgenda } from '@/services/atendimentoService'
import { Plus, Trash2, Users } from 'lucide-react'

interface Props {
  tecnicos: TecnicoParaAgenda[]
  /** ids de técnicos selecionados (controlado) */
  selecionados: string[]
  onSelecionadosChange: (ids: string[]) => void
  /** ids de equipes escaladas (controlado) */
  equipesSelecionadas: string[]
  onEquipesSelecionadasChange: (ids: string[]) => void
}

export default function SeletorTecnicosEquipes({
  tecnicos,
  selecionados,
  onSelecionadosChange,
  equipesSelecionadas,
  onEquipesSelecionadasChange,
}: Props) {
  const [equipes, setEquipes] = useState<EquipeTecnicos[]>([])
  const [modalEquipeAberto, setModalEquipeAberto] = useState(false)
  const [nomeEquipe, setNomeEquipe] = useState('')
  const [membrosEquipe, setMembrosEquipe] = useState<string[]>([])
  const [salvandoEquipe, setSalvandoEquipe] = useState(false)

  useEffect(() => {
    let ativo = true
    carregarEquipes()
      .then((eqs) => {
        if (ativo) setEquipes(eqs)
      })
      .catch(() => {
        // sem tabela de equipes ainda, segue só com técnicos individuais
      })
    return () => {
      ativo = false
    }
  }, [modalEquipeAberto])

  const alternarTecnico = (id: string) => {
    if (selecionados.includes(id)) onSelecionadosChange(selecionados.filter((x) => x !== id))
    else onSelecionadosChange([...selecionados, id])
  }

  const alternarEquipe = (id: string) => {
    if (equipesSelecionadas.includes(id))
      onEquipesSelecionadasChange(equipesSelecionadas.filter((x) => x !== id))
    else onEquipesSelecionadasChange([...equipesSelecionadas, id])
  }

  const excluirEquipe = async (id: string) => {
    const { excluirEquipe: excluir } = await import('@/services/equipesService')
    try {
      await excluir(id)
      setEquipes((prev) => prev.filter((e) => e.id !== id))
      if (equipesSelecionadas.includes(id))
        onEquipesSelecionadasChange(equipesSelecionadas.filter((x) => x !== id))
      toast.success('Equipe excluída.')
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível excluir a equipe.')
    }
  }

  const salvarNovaEquipe = async () => {
    if (!nomeEquipe.trim()) {
      toast.error('Dê um nome para a equipe.')
      return
    }
    if (membrosEquipe.length === 0) {
      toast.error('Selecione ao menos um técnico para a equipe.')
      return
    }
    setSalvandoEquipe(true)
    try {
      const nova = await criarEquipe(nomeEquipe, '', membrosEquipe)
      const comMembros = {
        ...nova,
        membros: membrosEquipe.map((id) => ({
          id,
          nome: tecnicos.find((t) => t.id === id)?.nome || '',
          email: '',
        })),
      }
      setEquipes((prev) => [...prev, comMembros])
      onEquipesSelecionadasChange([...equipesSelecionadas, nova.id])
      setNomeEquipe('')
      setMembrosEquipe([])
      setModalEquipeAberto(false)
      toast.success('Equipe criada e escalada para esta tarefa.')
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível criar a equipe.')
    } finally {
      setSalvandoEquipe(false)
    }
  }

  const nomeTecnico = (id: string) => tecnicos.find((t) => t.id === id)?.nome || id

  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center justify-between">
          <Label>Técnicos</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1 h-7 text-xs"
            onClick={() => setModalEquipeAberto(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Criar equipe
          </Button>
        </div>
        {tecnicos.length === 0 ? (
          <p className="text-xs text-slate-500 mt-1">Nenhum técnico cadastrado.</p>
        ) : (
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto border rounded-md p-2">
            {tecnicos.map((t) => (
              <label
                key={t.id}
                className="flex items-center gap-2 text-sm cursor-pointer rounded px-1 py-0.5 hover:bg-slate-50"
              >
                <Checkbox
                  checked={selecionados.includes(t.id)}
                  onCheckedChange={() => alternarTecnico(t.id)}
                />
                <span className="truncate">{t.nome}</span>
              </label>
            ))}
          </div>
        )}
        {selecionados.length > 0 && (
          <p className="text-xs text-slate-500 mt-1">
            {selecionados.length} técnico{selecionados.length > 1 ? 's' : ''} selecionado
            {selecionados.length > 1 ? 's' : ''}
          </p>
        )}
      </div>

      {equipes.length > 0 && (
        <div>
          <Label>Equipes</Label>
          <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto border rounded-md p-2">
            {equipes.map((eq) => (
              <div key={eq.id} className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer flex-1 min-w-0 rounded px-1 py-0.5 hover:bg-slate-50">
                  <Checkbox
                    checked={equipesSelecionadas.includes(eq.id)}
                    onCheckedChange={() => alternarEquipe(eq.id)}
                  />
                  <span className="truncate flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {eq.nome}
                  </span>
                  <span className="text-xs text-slate-400 truncate">
                    {eq.membros
                      .map((m) => m.nome)
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 text-red-500 hover:text-red-600"
                  title="Excluir equipe"
                  onClick={() => excluirEquipe(eq.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resumo do escalado */}
      {(selecionados.length > 0 || equipesSelecionadas.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {selecionados.map((id) => (
            <Badge key={id} variant="outline" className="text-xs">
              {nomeTecnico(id)}
            </Badge>
          ))}
          {equipesSelecionadas.map((id) => {
            const eq = equipes.find((e) => e.id === id)
            return (
              <Badge key={id} variant="outline" className="text-xs bg-blue-50 border-blue-200">
                Equipe: {eq?.nome || id}
              </Badge>
            )
          })}
        </div>
      )}

      {/* Modal de criação de equipe */}
      <Dialog open={modalEquipeAberto} onOpenChange={setModalEquipeAberto}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova equipe de técnicos</DialogTitle>
            <DialogDescription>
              A equipe fica salva para reutilizar em outros agendamentos.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="nome-equipe">Nome da equipe</Label>
              <Input
                id="nome-equipe"
                value={nomeEquipe}
                onChange={(e) => setNomeEquipe(e.target.value)}
                placeholder="Ex.: Equipe de manutenção preventiva"
              />
            </div>
            <div>
              <Label>Membros</Label>
              {tecnicos.length === 0 ? (
                <p className="text-xs text-slate-500 mt-1">Nenhum técnico cadastrado.</p>
              ) : (
                <div className="mt-2 space-y-1.5 max-h-52 overflow-y-auto border rounded-md p-2">
                  {tecnicos.map((t) => (
                    <label
                      key={t.id}
                      className="flex items-center gap-2 text-sm cursor-pointer rounded px-1 py-0.5 hover:bg-slate-50"
                    >
                      <Checkbox
                        checked={membrosEquipe.includes(t.id)}
                        onCheckedChange={() =>
                          setMembrosEquipe((prev) =>
                            prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id],
                          )
                        }
                      />
                      <span className="truncate">{t.nome}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setModalEquipeAberto(false)}
              disabled={salvandoEquipe}
            >
              Cancelar
            </Button>
            <Button onClick={salvarNovaEquipe} disabled={salvandoEquipe}>
              {salvandoEquipe ? 'Salvando...' : 'Criar e escalar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
