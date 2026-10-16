import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Building2,
  Plus,
  MapPin,
  Phone,
  HardHat,
  Wrench,
  ChevronRight,
  AlertTriangle,
  Calendar,
  Pencil,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Obra } from '@/types/prontuario'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

export default function Obras() {
  const navigate = useNavigate()
  const { obras, equipamentos, alertasAtivos, adicionarObra, atualizarObra, construtoras } =
    useApp()
  const { profile, canManageFleet } = useAuth()

  const responsavelPadrao = profile?.nome || 'AltGruas Gestão'

  const [modalObraAberto, setModalObraAberto] = useState(false)
  const [obraEmEdicao, setObraEmEdicao] = useState<Obra | null>(null)
  const [nome, setNome] = useState('')
  const [cliente, setCliente] = useState('')
  const [construtoraId, setConstrutoraId] = useState<string>('')
  const [endereco, setEndereco] = useState('')
  const [contato, setContato] = useState('')
  const [responsavelTecnico, setResponsavelTecnico] = useState(responsavelPadrao)
  const [dataInicio, setDataInicio] = useState<string>('')

  React.useEffect(() => {
    if (profile?.nome && !obraEmEdicao) {
      setResponsavelTecnico(profile.nome)
    }
  }, [profile?.nome, obraEmEdicao])

  const abrirModalNovaObra = () => {
    setObraEmEdicao(null)
    setNome('')
    setCliente('')
    setConstrutoraId('')
    setEndereco('')
    setContato('')
    setResponsavelTecnico(profile?.nome || responsavelPadrao)
    setDataInicio(new Date().toISOString().split('T')[0])
    setModalObraAberto(true)
  }

  const abrirModalEditarObra = (e: React.MouseEvent, obra: Obra) => {
    e.stopPropagation()
    setObraEmEdicao(obra)
    setNome(obra.nome)
    setCliente(obra.cliente)
    setConstrutoraId(obra.construtoraId || '')
    setEndereco(obra.endereco || '')
    setContato(obra.contato || '')
    setResponsavelTecnico(obra.responsavelTecnico || profile?.nome || responsavelPadrao)
    setDataInicio(obra.dataInicio || '')
    setModalObraAberto(true)
  }

  const handleSalvarObra = () => {
    if (!nome.trim() || !cliente.trim()) {
      toast.error('Preencha o nome da obra e a construtora/cliente')
      return
    }

    // Se houver uma construtora selecionada com nome correspondente ou ID
    const construtoraVinculada = construtoras.find((c) => c.id === construtoraId)
    const clienteFinal = construtoraVinculada ? construtoraVinculada.nome : cliente.trim()

    if (obraEmEdicao) {
      atualizarObra(obraEmEdicao.id, {
        nome: nome.trim(),
        cliente: clienteFinal,
        construtoraId: construtoraId || undefined,
        endereco: endereco.trim() || 'São Paulo - SP',
        contato: contato.trim() || '(11) 98000-0000',
        responsavelTecnico: responsavelTecnico.trim() || responsavelPadrao || 'AltGruas Gestão',
        dataInicio: dataInicio || obraEmEdicao.dataInicio,
      })

      toast.success('Obra atualizada com sucesso!')
      setModalObraAberto(false)
      setObraEmEdicao(null)
      return
    }

    const nova = adicionarObra({
      nome: nome.trim(),
      cliente: clienteFinal,
      construtoraId: construtoraId || undefined,
      endereco: endereco.trim() || 'São Paulo - SP',
      contato: contato.trim() || '(11) 98000-0000',
      responsavelTecnico: responsavelTecnico.trim() || responsavelPadrao || 'AltGruas Gestão',
      dataInicio: dataInicio || new Date().toISOString().split('T')[0],
    })

    toast.success('Obra cadastrada com sucesso!')
    setModalObraAberto(false)
    navigate(`/obras/${nova.id}`)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#0F4C5C] tracking-tight">
            Obras & Clientes
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            Canteiros ativos com gruas e elevadores de cremalheira mobilizados
          </p>
        </div>

        {canManageFleet ? (
          <Button
            onClick={abrirModalNovaObra}
            className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold shadow-md self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Nova Obra
          </Button>
        ) : (
          <div className="text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
            Cadastros restritos a Gestores e Administradores
          </div>
        )}
      </div>

      {/* GRADE DE CARDS POR OBRA */}
      {obras.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">Nenhuma obra cadastrada</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Cadastre os canteiros de obras e construtoras parceiras para alocar gruas e elevadores.
          </p>
          <Button
            onClick={abrirModalNovaObra}
            className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Cadastrar Primeira Obra
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {obras.map((obra) => {
            // Equipamentos alocados nesta obra
            const eqsObra = equipamentos.filter((e) => e.obraId === obra.id)
            // Alertas ativos nos equipamentos desta obra
            const eqsIds = new Set(eqsObra.map((e) => e.id))
            const pendenciasObra = alertasAtivos.filter((a) => eqsIds.has(a.equipamentoId))
            const proximaPendencia = pendenciasObra[0]

            return (
              <Card
                key={obra.id}
                onClick={() => navigate(`/obras/${obra.id}`)}
                className="border border-slate-200/80 shadow-sm hover:shadow-md transition-all rounded-2xl overflow-hidden cursor-pointer group flex flex-col justify-between"
              >
                <CardContent className="p-6 space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF8C42] truncate">
                        {obra.cliente}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {canManageFleet && (
                          <button
                            type="button"
                            onClick={(e) => abrirModalEditarObra(e, obra)}
                            className="p-1 rounded-md text-slate-400 hover:text-[#0F4C5C] hover:bg-slate-100 transition-colors"
                            title="Editar obra"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <Badge variant="outline" className="text-[10px] bg-slate-50 text-slate-600">
                          {eqsObra.length} eq.
                        </Badge>
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0F4C5C] mt-1 transition-colors line-clamp-1">
                      {obra.nome}
                    </h3>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <p className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#FF8C42] shrink-0 mt-0.5" />
                      <span>{obra.endereco}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <HardHat className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                      <span>RT: {obra.responsavelTecnico}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{obra.contato}</span>
                    </p>
                  </div>

                  {/* Equipamentos Alocados */}
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
                      Equipamentos no Canteiro:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {eqsObra.length === 0 ? (
                        <span className="text-xs text-slate-400 italic">Nenhum equipamento</span>
                      ) : (
                        eqsObra.map((eq) => (
                          <span
                            key={eq.id}
                            className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700"
                          >
                            {eq.modelo}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Próxima Pendência */}
                  {proximaPendencia ? (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#FF8C42] shrink-0" />
                      <span className="truncate font-medium">{proximaPendencia.titulo}</span>
                    </div>
                  ) : (
                    <div className="p-2 rounded-xl bg-emerald-50 text-emerald-800 text-[11px] font-semibold text-center">
                      ✓ Todos os equipamentos regulares
                    </div>
                  )}
                </CardContent>

                <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0F4C5C] group-hover:bg-slate-100 transition-colors">
                  <span>Acessar ficha da obra</span>
                  <ChevronRight className="w-4 h-4 text-[#FF8C42] group-hover:translate-x-1 transition-transform" />
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* MODAL NOVA / EDITAR OBRA */}
      <Dialog open={modalObraAberto} onOpenChange={setModalObraAberto}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#FF8C42]" />
              {obraEmEdicao ? 'Editar Obra Cadastrada' : 'Cadastrar Nova Obra'}
            </DialogTitle>
            <DialogDescription>
              {obraEmEdicao
                ? 'Atualize as informações cadastrais e o vínculo com a construtora parceira.'
                : 'Cadastre o canteiro de obras para alocação de gruas e elevadores.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <Label className="text-xs font-semibold text-slate-700">Nome da Obra *</Label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Residencial Alto das Palmeiras"
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-slate-700">
                  Construtora Cadastrada
                </Label>
                <span className="text-[10px] text-slate-400">Vínculo para o Portal</span>
              </div>
              <select
                value={construtoraId}
                onChange={(e) => {
                  const val = e.target.value
                  setConstrutoraId(val)
                  const match = construtoras.find((c) => c.id === val)
                  if (match) {
                    setCliente(match.nome)
                    if (match.contato && !contato) setContato(match.contato)
                  }
                }}
                className="mt-1 w-full h-9 rounded-md border border-slate-200 bg-white px-3 py-1 text-xs shadow-sm focus:border-[#0F4C5C] focus:outline-none"
              >
                <option value="">Selecione ou digite abaixo manualmente...</option>
                {construtoras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} {c.cnpj ? `(${c.cnpj})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Nome do Cliente / Construtora *
              </Label>
              <Input
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                placeholder="Ex: Construtora Cyrela / Mendes & Cia"
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Endereço Completo</Label>
              <Input
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Ex: Av. Nações Unidas, 1200 - Pinheiros, São Paulo - SP"
                className="mt-1 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <Label className="text-xs font-semibold text-slate-700">Contato no Canteiro</Label>
                <Input
                  value={contato}
                  onChange={(e) => setContato(e.target.value)}
                  placeholder="Ex: (11) 98765-4321"
                  className="mt-1 text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Data de Início</Label>
                <Input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Responsável Técnico</Label>
              <Input
                value={responsavelTecnico}
                onChange={(e) => setResponsavelTecnico(e.target.value)}
                placeholder="Nome do engenheiro / CREA"
                className="mt-1 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setModalObraAberto(false)
                setObraEmEdicao(null)
              }}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSalvarObra}
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold"
            >
              {obraEmEdicao ? 'Salvar Alterações' : 'Salvar Obra'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
