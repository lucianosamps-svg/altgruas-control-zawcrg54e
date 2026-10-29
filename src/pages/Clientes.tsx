import React, { useState, useEffect, useMemo } from 'react'
import {
  Building2,
  Plus,
  Search,
  Filter,
  Users,
  HardHat,
  Truck,
  Compass,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  Edit2,
  Trash2,
  Calendar,
  Wrench,
} from 'lucide-react'
import { Cliente, TipoCliente, Obra, Equipamento } from '@/types/prontuario'
import { carregarClientes, salvarCliente, excluirCliente } from '@/services/clientesService'
import { carregarMinhaAgenda, carregarAgenda } from '@/services/atendimentoService'
import { carregarVinculosTecnicosObras } from '@/services/documentosContratosService'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

export default function Clientes() {
  const { isAdmin, isTecnico, user, profile, perfilEfetivoId } = useAuth()
  const { obras, equipamentos } = useApp()
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtroTipo, setFiltroTipo] = useState<string>('todos')

  // Estado técnico: obras atendidas por ele
  const [obrasAtendidasTecnico, setObrasAtendidasTecnico] = useState<
    Array<{
      obra: Obra
      construtoraNome: string
      equipamentosAlocados: Equipamento[]
      totalAtendimentos: number
      ultimoAtendimento?: string
    }>
  >([])

  // Modal Novo/Editar Cliente
  const [modalAberto, setModalAberto] = useState(false)
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null)
  const [salvando, setSalvando] = useState(false)

  // Form state
  const [razaoSocial, setRazaoSocial] = useState('')
  const [nomeFantasia, setNomeFantasia] = useState('')
  const [cnpj, setCnpj] = useState('')
  const [tipo, setTipo] = useState<TipoCliente>('construtora')
  const [representanteLegal, setRepresentanteLegal] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [endereco, setEndereco] = useState('')

  const recarregar = async () => {
    setLoading(true)
    try {
      if (isTecnico) {
        // Carrega agenda e atendimentos do técnico logado para descobrir obras atendidas
        const [minhaAgenda, vinculos] = await Promise.all([
          carregarMinhaAgenda(user?.id).catch(() => []),
          carregarVinculosTecnicosObras().catch(() => []),
        ])

        // IDs e nomes de obras encontradas nos agendamentos do técnico
        const obrasIdsSet = new Set<string>()
        const obrasNomesSet = new Set<string>()
        const atendimentosPorObra: Record<string, { total: number; ultimo?: string }> = {}

        minhaAgenda.forEach((ag) => {
          if (ag.obraId) obrasIdsSet.add(ag.obraId)
          if (ag.obraNome) obrasNomesSet.add(ag.obraNome.trim().toLowerCase())

          const chave = ag.obraId || ag.obraNome || 'outra'
          const dataAtendimento = ag.data || ag.createdAt
          if (!atendimentosPorObra[chave]) {
            atendimentosPorObra[chave] = { total: 0, ultimo: dataAtendimento }
          }
          atendimentosPorObra[chave].total += 1
          if (
            dataAtendimento &&
            (!atendimentosPorObra[chave].ultimo ||
              new Date(dataAtendimento) > new Date(atendimentosPorObra[chave].ultimo!))
          ) {
            atendimentosPorObra[chave].ultimo = dataAtendimento
          }
        })

        // Vínculos formais do técnico com obras (vinculos_tecnicos_obras)
        const userEmail = (user?.email || '').toLowerCase()
        const userName = (user?.user_metadata?.nome_completo || '').toLowerCase()
        vinculos.forEach((v) => {
          const matchTec =
            (v.tecnico?.userId && v.tecnico.userId === user?.id) ||
            (v.tecnico?.email && v.tecnico.email.toLowerCase() === userEmail) ||
            (v.tecnico?.nomeCompleto &&
              userName &&
              v.tecnico.nomeCompleto.toLowerCase() === userName)

          if (matchTec) {
            if (v.obraId) obrasIdsSet.add(v.obraId)
            if (v.obraNome) obrasNomesSet.add(v.obraNome.trim().toLowerCase())
          }
        })

        // Cruza com a lista de obras do contexto/App
        const obrasFiltradas = obras.filter(
          (o) => obrasIdsSet.has(o.id) || obrasNomesSet.has(o.nome.trim().toLowerCase()),
        )

        // Se o técnico ainda não tem atendimentos em obras cadastradas, mas há agendamentos sem obra no AppContext, cria stubs visuais
        const obrasMapeadas = obrasFiltradas.map((ob) => {
          const eqsObra = equipamentos.filter((eq) => eq.obraId === ob.id)
          const dadosAtendimento = atendimentosPorObra[ob.id] ||
            atendimentosPorObra[ob.nome.trim().toLowerCase()] || { total: 0 }
          return {
            obra: ob,
            construtoraNome: ob.cliente || 'Construtora Cliente',
            equipamentosAlocados: eqsObra,
            totalAtendimentos: dadosAtendimento.total,
            ultimoAtendimento: dadosAtendimento.ultimo,
          }
        })

        // Também inclui obras que só aparecem na agenda (caso ainda não estejam em AppContext.obras)
        minhaAgenda.forEach((ag) => {
          const jaExiste = obrasMapeadas.some(
            (item) =>
              (ag.obraId && item.obra.id === ag.obraId) ||
              item.obra.nome.toLowerCase() === (ag.obraNome || '').toLowerCase(),
          )
          if (!jaExiste && (ag.obraNome || ag.obraId)) {
            const novaObraStub: Obra = {
              id: ag.obraId || `agenda-${Date.now()}`,
              nome: ag.obraNome || 'Obra sem nome',
              cliente: 'Construtora Cliente',
              endereco: ag.obraEndereco || '',
              status: 'em_andamento',
              responsavelTecnico: ag.obraResponsavel || ag.tecnico || '',
              contato: ag.obraContato || '',
              dataInicio: ag.data || new Date().toISOString(),
            }
            const eqsObra = equipamentos.filter(
              (eq) =>
                (ag.obraId && eq.obraId === ag.obraId) ||
                (ag.equipamentoId && eq.id === ag.equipamentoId),
            )
            const dadosAtendimento = atendimentosPorObra[ag.obraId || ''] ||
              atendimentosPorObra[ag.obraNome || ''] || { total: 1, ultimo: ag.data }
            obrasMapeadas.push({
              obra: novaObraStub,
              construtoraNome: 'Construtora Cliente',
              equipamentosAlocados: eqsObra,
              totalAtendimentos: dadosAtendimento.total,
              ultimoAtendimento: dadosAtendimento.ultimo,
            })
          }
        })

        setObrasAtendidasTecnico(obrasMapeadas)
      } else {
        // Visão Administrador / Gestor: carrega empresas clientes
        const data = await carregarClientes()
        setClientes(data)
      }
    } catch (err) {
      console.error('Erro ao carregar clientes/obras:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    recarregar()
  }, [isTecnico, obras, equipamentos, user?.id])

  const abrirModalCriacao = () => {
    setClienteEditando(null)
    setRazaoSocial('')
    setNomeFantasia('')
    setCnpj('')
    setTipo('construtora')
    setRepresentanteLegal('')
    setEmail('')
    setTelefone('')
    setEndereco('')
    setModalAberto(true)
  }

  const abrirModalEdicao = (c: Cliente) => {
    setClienteEditando(c)
    setRazaoSocial(c.razaoSocial)
    setNomeFantasia(c.nomeFantasia || c.razaoSocial)
    setCnpj(c.cnpj || '')
    setTipo(c.tipo)
    setRepresentanteLegal(c.representanteLegal || '')
    setEmail(c.email || '')
    setTelefone(c.telefone || '')
    setEndereco(c.endereco || '')
    setModalAberto(true)
  }

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!razaoSocial.trim()) {
      toast.error('Informe a Razão Social da empresa cliente.')
      return
    }

    setSalvando(true)
    try {
      await salvarCliente({
        id: clienteEditando?.id,
        razaoSocial: razaoSocial.trim(),
        nomeFantasia: nomeFantasia.trim() || razaoSocial.trim(),
        cnpj: cnpj.trim() || undefined,
        tipo,
        representanteLegal: representanteLegal.trim(),
        email: email.trim() || undefined,
        telefone: telefone.trim() || undefined,
        endereco: endereco.trim() || undefined,
      })
      toast.success(
        clienteEditando
          ? 'Dados do cliente atualizados com sucesso!'
          : 'Novo cliente cadastrado com sucesso!',
      )
      setModalAberto(false)
      await recarregar()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar cliente.')
    } finally {
      setSalvando(false)
    }
  }

  const handleExcluir = async (id: string, nome: string) => {
    if (!confirm(`Tem certeza que deseja excluir o cliente "${nome}"?`)) return
    try {
      await excluirCliente(id)
      toast.success('Cliente removido com sucesso.')
      await recarregar()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao excluir cliente.')
    }
  }

  const filtrados = clientes.filter((c) => {
    const matchBusca =
      c.razaoSocial.toLowerCase().includes(busca.toLowerCase()) ||
      (c.nomeFantasia && c.nomeFantasia.toLowerCase().includes(busca.toLowerCase())) ||
      (c.cnpj && c.cnpj.includes(busca)) ||
      (c.representanteLegal && c.representanteLegal.toLowerCase().includes(busca.toLowerCase()))

    const matchTipo = filtroTipo === 'todos' || c.tipo === filtroTipo
    return matchBusca && matchTipo
  })

  // Filtro de busca na visão do técnico
  const obrasTecnicoFiltradas = useMemo(() => {
    if (!busca.trim()) return obrasAtendidasTecnico
    const termo = busca.toLowerCase().trim()
    return obrasAtendidasTecnico.filter(
      (item) =>
        item.obra.nome.toLowerCase().includes(termo) ||
        item.construtoraNome.toLowerCase().includes(termo) ||
        (item.obra.endereco && item.obra.endereco.toLowerCase().includes(termo)) ||
        (item.obra.contato && item.obra.contato.toLowerCase().includes(termo)) ||
        item.equipamentosAlocados.some(
          (eq) =>
            eq.modelo.toLowerCase().includes(termo) ||
            eq.fabricante.toLowerCase().includes(termo) ||
            eq.numeroSerie.toLowerCase().includes(termo),
        ),
    )
  }, [obrasAtendidasTecnico, busca])

  const getBadgeTipo = (tipo: TipoCliente) => {
    switch (tipo) {
      case 'construtora':
        return (
          <Badge className="bg-[#004A99] text-white border-none gap-1 font-bold text-[10px]">
            <Building2 className="w-3 h-3" /> CONSTRUTORA
          </Badge>
        )
      case 'locadora':
        return (
          <Badge className="bg-[#F48024] text-white border-none gap-1 font-bold text-[10px]">
            <Truck className="w-3 h-3" /> LOCADORA
          </Badge>
        )
      case 'prestadora_servico':
        return (
          <Badge className="bg-emerald-600 text-white border-none gap-1 font-bold text-[10px]">
            <HardHat className="w-3 h-3" /> PRESTADORA
          </Badge>
        )
    }
  }

  // RENDERIZAÇÃO ESPECÍFICA DO PERFIL TÉCNICO:
  // Mostra apenas as obras e construtoras em que ele atende, cada card com:
  // Nome da construtora, endereço da obra, equipamentos alocados na obra, contato
  // e botão que abre o Google Maps do endereço
  if (isTecnico) {
    return (
      <div className="space-y-6">
        {/* CABEÇALHO TÉCNICO */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Building2 className="w-6 h-6 text-[#004A99]" />
              <h1 className="text-xl md:text-2xl font-black uppercase text-[#1A1A1A] tracking-tight">
                CLIENTES & OBRAS ATENDIDAS
              </h1>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Construtoras e canteiros vinculados aos seus atendimentos e agenda técnica AltGruas.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge className="bg-[#004A99] text-white font-bold text-xs px-3 py-1 border-none shadow-sm">
              {obrasAtendidasTecnico.length} obra{obrasAtendidasTecnico.length !== 1 ? 's' : ''}{' '}
              designada{obrasAtendidasTecnico.length !== 1 ? 's' : ''}
            </Badge>
          </div>
        </div>

        {/* CAMPO DE BUSCA */}
        <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por obra, construtora, endereço ou equipamento..."
              className="pl-9 h-10 text-xs bg-slate-50 border-slate-200 rounded-xl"
            />
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Exibindo {obrasTecnicoFiltradas.length} de {obrasAtendidasTecnico.length} obras
          </span>
        </div>

        {/* LISTAGEM DE CARDS DO TÉCNICO */}
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200">
            Carregando suas obras e atendimentos...
          </div>
        ) : obrasTecnicoFiltradas.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
            <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-800 text-sm">
              {busca
                ? 'Nenhuma obra encontrada para esta busca'
                : 'Nenhuma obra vinculada à sua agenda ainda'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {busca
                ? 'Tente pesquisar por outro termo ou limpe o campo de busca.'
                : 'Quando a gestão AltGruas agendar atendimentos ou vincular você a um canteiro de obras, a construtora, o endereço e os equipamentos aparecerão aqui automaticamente.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {obrasTecnicoFiltradas.map(
              ({
                obra,
                construtoraNome,
                equipamentosAlocados,
                totalAtendimentos,
                ultimoAtendimento,
              }) => (
                <Card
                  key={obra.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Construtora e Nome da Obra */}
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge className="bg-[#004A99] text-white border-none text-[10px] font-bold uppercase tracking-wider">
                          {construtoraNome}
                        </Badge>
                        {totalAtendimentos > 0 && (
                          <span className="text-[11px] font-semibold text-[#EA6A1E] flex items-center gap-1">
                            <Wrench className="w-3 h-3" />
                            {totalAtendimentos} atendimento{totalAtendimentos > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-black text-slate-900 mt-2 leading-snug">
                        {obra.nome}
                      </h3>
                    </div>

                    {/* Endereço da Obra + Botão Google Maps */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2 text-xs">
                      <div className="flex items-start gap-2 text-slate-700">
                        <MapPin className="w-4 h-4 text-[#EA6A1E] shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Endereço do Canteiro
                          </span>
                          <p className="text-xs text-slate-800 font-medium leading-relaxed">
                            {obra.endereco || 'Endereço da obra não informado no cadastro'}
                          </p>
                        </div>
                      </div>

                      {obra.endereco && (
                        <div className="pt-1">
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              obra.endereco,
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#004A99] hover:text-[#002B49] text-xs font-bold transition-colors border border-blue-200"
                            title="Abrir localização da obra no Google Maps"
                          >
                            <Compass className="w-3.5 h-3.5 text-[#004A99]" />
                            <span>Ver no mapa (Google Maps)</span>
                            <ExternalLink className="w-3 h-3 opacity-70" />
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Equipamentos Alocados na Obra */}
                    <div className="space-y-1.5 text-xs">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                        Equipamentos Alocados ({equipamentosAlocados.length}):
                      </span>
                      {equipamentosAlocados.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">
                          Nenhum equipamento cadastrado diretamente nesta obra no momento.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {equipamentosAlocados.map((eq) => (
                            <span
                              key={eq.id}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200 flex items-center gap-1"
                            >
                              <Wrench className="w-3 h-3 text-[#EA6A1E]" />
                              <span>
                                {eq.fabricante} {eq.modelo}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono">
                                ({eq.numeroSerie})
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Contato da Obra */}
                    <div className="space-y-1.5 text-xs border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">
                          Contato Canteiro:{' '}
                          <strong className="text-slate-900">
                            {obra.contato || 'Não informado'}
                          </strong>
                        </span>
                      </div>

                      {obra.responsavelTecnico && (
                        <div className="flex items-center gap-2 text-slate-700">
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            Resp. Técnico:{' '}
                            <strong className="text-slate-900">{obra.responsavelTecnico}</strong>
                          </span>
                        </div>
                      )}

                      {ultimoAtendimento && (
                        <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            Último atendimento:{' '}
                            <strong className="text-slate-700">
                              {new Date(ultimoAtendimento).toLocaleDateString('pt-BR')}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-emerald-700">
                      Status: {obra.status ? obra.status.replace(/_/g, ' ') : 'Ativa'}
                    </span>
                    <span className="text-slate-400">Atendimento Técnico AltGruas</span>
                  </div>
                </Card>
              ),
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-6 h-6 text-[#004A99]" />
            <h1 className="text-xl md:text-2xl font-black uppercase text-[#1A1A1A] tracking-tight">
              CLIENTES & EMPRESAS
            </h1>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            Módulo dedicado de empresas clientes: Construtoras, Locadoras e Prestadoras de serviço
            vinculadas à operação AltGruas.
          </p>
        </div>

        {isAdmin && (
          <Button
            onClick={abrirModalCriacao}
            className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-10 px-4 rounded-xl shadow-md gap-2 shrink-0 uppercase tracking-wide"
          >
            <Plus className="w-4 h-4" /> Novo Cliente
          </Button>
        )}
      </div>

      {/* CARDS DE RESUMO POR TIPO */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div
          onClick={() => setFiltroTipo(filtroTipo === 'construtora' ? 'todos' : 'construtora')}
          className={`p-4 rounded-2xl bg-white border cursor-pointer transition-all shadow-sm ${
            filtroTipo === 'construtora'
              ? 'ring-2 ring-[#004A99] border-[#004A99]'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Construtoras
            </span>
            <Building2 className="w-4 h-4 text-[#004A99]" />
          </div>
          <div className="text-2xl font-black text-[#1A1A1A] mt-2">
            {clientes.filter((c) => c.tipo === 'construtora').length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Titulares de canteiros de obra</p>
        </div>

        <div
          onClick={() => setFiltroTipo(filtroTipo === 'locadora' ? 'todos' : 'locadora')}
          className={`p-4 rounded-2xl bg-white border cursor-pointer transition-all shadow-sm ${
            filtroTipo === 'locadora'
              ? 'ring-2 ring-[#F48024] border-[#F48024]'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Locadoras
            </span>
            <Truck className="w-4 h-4 text-[#F48024]" />
          </div>
          <div className="text-2xl font-black text-[#1A1A1A] mt-2">
            {clientes.filter((c) => c.tipo === 'locadora').length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Proprietárias de frotas e maquinários</p>
        </div>

        <div
          onClick={() =>
            setFiltroTipo(filtroTipo === 'prestadora_servico' ? 'todos' : 'prestadora_servico')
          }
          className={`p-4 rounded-2xl bg-white border cursor-pointer transition-all shadow-sm ${
            filtroTipo === 'prestadora_servico'
              ? 'ring-2 ring-emerald-600 border-emerald-600'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Prestadoras
            </span>
            <HardHat className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-[#1A1A1A] mt-2">
            {clientes.filter((c) => c.tipo === 'prestadora_servico').length}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Empresas técnicas de montagem/serviço</p>
        </div>
      </div>

      {/* FILTROS E BUSCA */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por razão social, CNPJ ou representante..."
            className="pl-9 h-10 text-xs bg-slate-50 border-slate-200 rounded-xl"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Tipo:
          </span>
          <Button
            size="sm"
            variant={filtroTipo === 'todos' ? 'default' : 'outline'}
            onClick={() => setFiltroTipo('todos')}
            className={`text-xs h-8 rounded-lg ${
              filtroTipo === 'todos' ? 'bg-[#004A99] text-white' : ''
            }`}
          >
            Todos ({clientes.length})
          </Button>
          <Button
            size="sm"
            variant={filtroTipo === 'construtora' ? 'default' : 'outline'}
            onClick={() => setFiltroTipo('construtora')}
            className={`text-xs h-8 rounded-lg ${
              filtroTipo === 'construtora' ? 'bg-[#004A99] text-white' : ''
            }`}
          >
            Construtora
          </Button>
          <Button
            size="sm"
            variant={filtroTipo === 'locadora' ? 'default' : 'outline'}
            onClick={() => setFiltroTipo('locadora')}
            className={`text-xs h-8 rounded-lg ${
              filtroTipo === 'locadora' ? 'bg-[#F48024] text-white' : ''
            }`}
          >
            Locadora
          </Button>
          <Button
            size="sm"
            variant={filtroTipo === 'prestadora_servico' ? 'default' : 'outline'}
            onClick={() => setFiltroTipo('prestadora_servico')}
            className={`text-xs h-8 rounded-lg ${
              filtroTipo === 'prestadora_servico' ? 'bg-emerald-600 text-white' : ''
            }`}
          >
            Prestadora
          </Button>
        </div>
      </div>

      {/* LISTA / GRID DE CLIENTES */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200">
          Carregando clientes cadastrados...
        </div>
      ) : filtrados.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
          <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="font-bold text-slate-800 text-sm">Nenhum cliente encontrado</p>
          <p className="text-xs text-slate-500 mt-1">
            Ajuste os filtros de busca ou cadastre uma nova empresa cliente.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtrados.map((cli) => (
            <div
              key={cli.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    {getBadgeTipo(cli.tipo)}
                    <h3 className="font-black text-sm text-[#1A1A1A] mt-2 leading-snug">
                      {cli.razaoSocial}
                    </h3>
                    {cli.nomeFantasia && cli.nomeFantasia !== cli.razaoSocial && (
                      <p className="text-xs font-semibold text-slate-500">{cli.nomeFantasia}</p>
                    )}
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => abrirModalEdicao(cli)}
                        className="p-1.5 text-slate-400 hover:text-[#004A99] hover:bg-slate-100 rounded-lg"
                        title="Editar cliente"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleExcluir(cli.id, cli.razaoSocial)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg"
                        title="Excluir cliente"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {cli.cnpj && (
                  <p className="text-[11px] font-mono text-slate-500 mt-2">
                    CNPJ: <span className="font-bold text-slate-700">{cli.cnpj}</span>
                  </p>
                )}

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Users className="w-3.5 h-3.5 text-[#004A99] shrink-0" />
                    <span className="truncate">
                      Resp. Legal:{' '}
                      <strong className="text-slate-900">
                        {cli.representanteLegal || 'Não informado'}
                      </strong>
                    </span>
                  </div>

                  {cli.telefone && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{cli.telefone}</span>
                    </div>
                  )}

                  {cli.email && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{cli.email}</span>
                    </div>
                  )}

                  {cli.endereco && (
                    <div className="flex items-start gap-2 text-slate-600 text-[11px]">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{cli.endereco}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">
                  Status:{' '}
                  <strong className="text-emerald-700 uppercase">
                    {cli.statusComercial || 'Ativo'}
                  </strong>
                </span>
                <span className="text-slate-400 font-mono">
                  {cli.clienteNero ? 'Ecossistema NeRo' : 'Cliente Base'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL NOVO / EDITAR CLIENTE */}
      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className="sm:max-w-lg bg-white rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-[#1A1A1A] uppercase">
              {clienteEditando ? 'EDITAR CLIENTE' : 'NOVO CLIENTE'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSalvar} className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-bold text-slate-700">Tipo de Empresa *</Label>
              <div className="grid grid-cols-3 gap-2 mt-1">
                <button
                  type="button"
                  onClick={() => setTipo('construtora')}
                  className={`py-2 px-3 text-xs font-bold rounded-xl border flex flex-col items-center gap-1 transition-all ${
                    tipo === 'construtora'
                      ? 'bg-[#004A99] text-white border-[#004A99]'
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
                      ? 'bg-[#F48024] text-white border-[#F48024]'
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
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <HardHat className="w-4 h-4" />
                  <span>Prestadora</span>
                </button>
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold text-slate-700">Razão Social *</Label>
              <Input
                value={razaoSocial}
                onChange={(e) => setRazaoSocial(e.target.value)}
                placeholder="Ex: EDIFICAR ENGENHARIA E CONSTRUÇÕES LTDA"
                className="mt-1 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold text-slate-700">Nome Fantasia</Label>
                <Input
                  value={nomeFantasia}
                  onChange={(e) => setNomeFantasia(e.target.value)}
                  placeholder="Ex: Edificar Engenharia"
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs font-bold text-slate-700">CNPJ</Label>
                <Input
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold text-slate-700">Representante Legal</Label>
                <Input
                  value={representanteLegal}
                  onChange={(e) => setRepresentanteLegal(e.target.value)}
                  placeholder="Nome do responsável legal"
                  className="mt-1 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs font-bold text-slate-700">Telefone / WhatsApp</Label>
                <Input
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  className="mt-1 text-xs"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold text-slate-700">E-mail de Contato</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contato@empresa.com.br"
                className="mt-1 text-xs"
              />
            </div>

            <div>
              <Label className="text-xs font-bold text-slate-700">Endereço da Sede</Label>
              <Input
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Logradouro, número, bairro, cidade/UF"
                className="mt-1 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalAberto(false)}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={salvando}
                className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs"
              >
                {salvando
                  ? 'Salvando...'
                  : clienteEditando
                    ? 'Salvar Alterações'
                    : 'Cadastrar Cliente'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
