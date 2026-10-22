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
  Trash2,
  ShieldAlert,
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
  const {
    obras,
    equipamentos,
    alertasAtivos,
    adicionarObra,
    atualizarObra,
    removerObra,
    construtoras,
  } = useApp()
  const { profile, canManageFleet, isAdmin } = useAuth()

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

  // Diálogo de confirmação de exclusão da obra (exclusivo admin)
  const [obraParaExcluir, setObraParaExcluir] = useState<Obra | null>(null)
  const [excluindo, setExcluindo] = useState(false)

  // Agrupamento hierárquico: Construtora / Cliente -> Obras -> Equipamentos
  const gruposConstrutoras = React.useMemo(() => {
    // Mapa chave: nome normalizado ou construtoraId
    type Grupo = {
      id: string
      nome: string
      cnpj?: string
      contato?: string
      obras: Obra[]
    }
    const gruposMap = new Map<string, Grupo>()

    // Primeiro, registrar construtoras oficiais cadastradas que possuem obras
    obras.forEach((obra) => {
      const match = obra.construtoraId
        ? construtoras.find((c) => c.id === obra.construtoraId)
        : construtoras.find(
            (c) => c.nome.trim().toLowerCase() === (obra.cliente || '').trim().toLowerCase(),
          )

      const chave = match ? `id-${match.id}` : `nome-${(obra.cliente || 'Sem Construtora').trim()}`
      const nomeGrupo = match?.nome || obra.cliente || 'Construtora / Cliente Não Informado'

      if (!gruposMap.has(chave)) {
        gruposMap.set(chave, {
          id: match?.id || chave,
          nome: nomeGrupo,
          cnpj: match?.cnpj,
          contato: match?.contato,
          obras: [],
        })
      }
      gruposMap.get(chave)!.obras.push(obra)
    })

    return Array.from(gruposMap.values()).sort((a, b) => a.nome.localeCompare(b.nome))
  }, [obras, construtoras])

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

  const handleSalvarObra = async () => {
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

    const nova = await adicionarObra({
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

  const abrirConfirmacaoExclusao = (e: React.MouseEvent, obra: Obra) => {
    e.stopPropagation()
    setObraParaExcluir(obra)
  }

  const handleConfirmarExclusao = async () => {
    if (!obraParaExcluir) return
    setExcluindo(true)
    try {
      const nomeObra = obraParaExcluir.nome
      const ok = await removerObra(obraParaExcluir.id)
      if (ok) {
        toast.success(`Obra "${nomeObra}" excluída com sucesso!`)
        setObraParaExcluir(null)
      } else {
        toast.error('Erro ao excluir a obra. Verifique suas permissões de administrador.')
      }
    } catch (err) {
      console.error('Erro ao excluir obra:', err)
      toast.error('Ocorreu um erro ao tentar excluir a obra.')
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-6 h-6 text-[#004A99]" />
            <h2 className="text-xl md:text-2xl font-black uppercase text-[#1A1A1A] tracking-tight">
              OBRAS
            </h2>
          </div>
          <p className="text-xs md:text-sm text-slate-500">
            Canteiros de obras vinculados a clientes do tipo construtora com equipamentos
            mobilizados
          </p>
        </div>

        {canManageFleet ? (
          <Button
            onClick={abrirModalNovaObra}
            className="bg-[#004A99] hover:bg-[#003875] text-white font-bold shadow-md self-start sm:self-auto"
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

      {/* HIERARQUIA CONSTRUTORA (CLIENTE) -> OBRAS -> EQUIPAMENTOS */}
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
        <div className="space-y-6">
          {gruposConstrutoras.map((grupo) => {
            // Contagem de equipamentos sob esta construtora/cliente
            const idsObrasGrupo = new Set(grupo.obras.map((o) => o.id))
            const eqsGrupo = equipamentos.filter((e) => idsObrasGrupo.has(e.obraId))

            return (
              <div
                key={grupo.id}
                className="bg-white border border-slate-200 rounded-3xl p-5 md:p-6 shadow-xs space-y-4"
              >
                {/* TOPO: CONSTRUTORA / CLIENTE AGRUPADOR */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#004A99]/10 text-[#004A99] flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#004A99]/10 text-[#004A99]">
                          Cliente (Construtora)
                        </span>
                        {grupo.cnpj && (
                          <span className="text-[11px] font-mono text-slate-500">
                            CNPJ: {grupo.cnpj}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg md:text-xl font-extrabold text-[#1A1A1A] mt-0.5">
                        {grupo.nome}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-semibold self-start sm:self-auto">
                    <Badge
                      variant="outline"
                      className="border-slate-300 text-slate-700 bg-slate-50"
                    >
                      {grupo.obras.length} {grupo.obras.length === 1 ? 'obra' : 'obras'}
                    </Badge>
                    <Badge className="bg-[#004A99] text-white">
                      {eqsGrupo.length} {eqsGrupo.length === 1 ? 'equipamento' : 'equipamentos'}
                    </Badge>
                  </div>
                </div>

                {/* SUB-ITENS: OBRAS DESTA CONSTRUTORA */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {grupo.obras.map((obra) => {
                    const eqsObra = equipamentos.filter((e) => e.obraId === obra.id)
                    const eqsIds = new Set(eqsObra.map((e) => e.id))
                    const pendenciasObra = alertasAtivos.filter((a) => eqsIds.has(a.equipamentoId))
                    const proximaPendencia = pendenciasObra[0]

                    return (
                      <Card
                        key={obra.id}
                        onClick={() => navigate(`/obras/${obra.id}`)}
                        className="border border-slate-200/80 shadow-2xs hover:shadow-md transition-all rounded-2xl overflow-hidden cursor-pointer group flex flex-col justify-between bg-gradient-to-b from-white to-slate-50/50"
                      >
                        <CardContent className="p-5 space-y-3.5">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                Canteiro de Obra
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {canManageFleet && (
                                  <button
                                    type="button"
                                    onClick={(e) => abrirModalEditarObra(e, obra)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#0F4C5C] hover:bg-slate-100 transition-colors"
                                    title="Editar obra"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={(e) => abrirConfirmacaoExclusao(e, obra)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                    title="Excluir obra (aciona confirmação - exclusivo admin)"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <Badge
                                  variant="outline"
                                  className="text-[10px] bg-white text-slate-700 border-slate-300 font-bold"
                                >
                                  {eqsObra.length} eq.
                                </Badge>
                              </div>
                            </div>
                            <h4 className="text-base font-bold text-slate-900 group-hover:text-[#0F4C5C] mt-1 transition-colors line-clamp-1">
                              {obra.nome}
                            </h4>
                          </div>

                          <div className="space-y-1.5 text-xs text-slate-600">
                            <p className="flex items-start gap-2">
                              <MapPin className="w-3.5 h-3.5 text-[#FF8C42] shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{obra.endereco}</span>
                            </p>
                            <p className="flex items-center gap-2">
                              <HardHat className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
                              <span className="truncate">RT: {obra.responsavelTecnico}</span>
                            </p>
                            {obra.contato && (
                              <p className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{obra.contato}</span>
                              </p>
                            )}
                          </div>

                          {/* Equipamentos Alocados na Obra */}
                          <div className="pt-2 border-t border-slate-100">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                              Equipamentos Alocados:
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {eqsObra.length === 0 ? (
                                <span className="text-xs text-slate-400 italic">
                                  Nenhum equipamento alocado
                                </span>
                              ) : (
                                eqsObra.map((eq) => (
                                  <span
                                    key={eq.id}
                                    className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200"
                                  >
                                    {eq.modelo} ({eq.numeroSerie})
                                  </span>
                                ))
                              )}
                            </div>
                          </div>

                          {/* Status de Alerta */}
                          {proximaPendencia ? (
                            <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-[#FF8C42] shrink-0" />
                              <span className="truncate text-[11px] font-semibold">
                                {proximaPendencia.titulo}
                              </span>
                            </div>
                          ) : (
                            <div className="p-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-[10px] font-semibold text-center border border-emerald-200/60">
                              ✓ Equipamentos regulares
                            </div>
                          )}
                        </CardContent>

                        <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0F4C5C] group-hover:bg-slate-100 transition-colors">
                          <span>Acessar canteiro &rarr;</span>
                          <ChevronRight className="w-4 h-4 text-[#FF8C42] group-hover:translate-x-1 transition-transform" />
                        </div>
                      </Card>
                    )
                  })}
                </div>
              </div>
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

          <DialogFooter className="border-t pt-3 flex items-center justify-between">
            {obraEmEdicao && isAdmin ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={(e) => {
                  const target = obraEmEdicao
                  setModalObraAberto(false)
                  setObraEmEdicao(null)
                  abrirConfirmacaoExclusao(e, target)
                }}
                className="bg-red-600 hover:bg-red-700 text-white font-bold"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" />
                Excluir Obra
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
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
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DIÁLOGO DE CONFIRMAÇÃO DE EXCLUSÃO (EXCLUSIVO ADMIN) */}
      <Dialog
        open={Boolean(obraParaExcluir)}
        onOpenChange={(aberto) => {
          if (!aberto && !excluindo) setObraParaExcluir(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Excluir Obra Cadastrada?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 pt-1 leading-relaxed space-y-2">
              <span className="block font-semibold text-slate-800">
                Você está prestes a excluir permanentemente a obra{' '}
                <strong className="text-red-700">"{obraParaExcluir?.nome}"</strong>.
              </span>
              <span className="block text-slate-600">
                Esta ação é definitiva e não pode ser desfeita. Apenas usuários com papel de{' '}
                <strong>Administrador</strong> têm autorização para realizar esta operação.
              </span>
            </DialogDescription>
          </DialogHeader>

          {obraParaExcluir &&
            (() => {
              const eqsNestaObra = equipamentos.filter((e) => e.obraId === obraParaExcluir.id)
              return (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-[#FF8C42] shrink-0" />
                    <span>O que acontecerá com os registros vinculados:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-900 pl-1">
                    <li>
                      <strong>{eqsNestaObra.length} equipamento(s)</strong> atualmente alocado(s)
                      neste canteiro ficarão <strong>sem obra atribuída</strong> na frota
                      (desvinculados com segurança).
                    </li>
                    <li>
                      <strong>Nenhum dado do equipamento será perdido:</strong> todos os eventos
                      técnicos, manutenções, checklists, laudos, documentos e fotos vinculados aos
                      equipamentos permanecem integralmente preservados no histórico.
                    </li>
                  </ul>
                </div>
              )
            })()}

          <DialogFooter className="border-t pt-3 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={excluindo}
              onClick={() => setObraParaExcluir(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={excluindo}
              onClick={handleConfirmarExclusao}
              className="bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              {excluindo ? 'Excluindo...' : 'Confirmar Exclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
