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
  ChevronRight,
} from 'lucide-react'
import { Cliente, TipoCliente, Obra, Equipamento, Construtora } from '@/types/prontuario'
import { carregarClientes, salvarCliente, excluirCliente } from '@/services/clientesService'
import { construirEscopoCliente, aplicarEscopoCliente } from '@/lib/escopoLadoCliente'
import { carregarMinhaAgenda, carregarAgenda } from '@/services/atendimentoService'
import { carregarVinculosTecnicosObras } from '@/services/documentosContratosService'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { CardListagemPadrao, CorBadgeCard } from '@/components/CardListagemPadrao'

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
  const { isAdmin, isTecnico, user, profile, perfilEfetivoId, perfilReal } = useAuth()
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

  const getClienteBadgeInfo = (tipo: TipoCliente): { label: string; cor: CorBadgeCard } => {
    switch (tipo) {
      case 'construtora':
        return { label: 'CLIENTE', cor: 'azul' }
      case 'locadora':
        return { label: 'PARCEIRA', cor: 'laranja' }
      case 'prestadora_servico':
        return { label: 'OPERACIONAL', cor: 'verde' }
    }
  }

  const getClienteIcone = (tipo: TipoCliente) => {
    switch (tipo) {
      case 'construtora':
        return <Building2 className="w-6 h-6 stroke-[2.2]" />
      case 'locadora':
        return <Truck className="w-6 h-6 stroke-[2.2]" />
      case 'prestadora_servico':
        return <HardHat className="w-6 h-6 stroke-[2.2]" />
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {obrasTecnicoFiltradas.map(
              ({
                obra,
                construtoraNome,
                equipamentosAlocados,
                totalAtendimentos,
                ultimoAtendimento,
              }) => {
                const abrirMaps = () => {
                  if (obra.endereco) {
                    window.open(
                      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(obra.endereco)}`,
                      '_blank',
                      'noopener,noreferrer',
                    )
                  }
                }

                return (
                  <CardListagemPadrao
                    key={obra.id}
                    icone={<Building2 className="w-6 h-6 stroke-[2.2]" />}
                    varianteCor="azul"
                    badgeTexto={construtoraNome}
                    titulo={obra.nome}
                    subtitulo={obra.cliente ? `CLIENTE: ${obra.cliente}` : undefined}
                    descricao={
                      <span className="block text-xs text-slate-600 space-y-1">
                        <span className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#004A99] shrink-0 mt-0.5" />
                          <span className="line-clamp-2">
                            {obra.endereco || 'Endereço não informado'}
                          </span>
                        </span>
                        {obra.contato && (
                          <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>Contato: {obra.contato}</span>
                          </span>
                        )}
                        {obra.responsavelTecnico ? (
                          <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Users className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">RT: {obra.responsavelTecnico}</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">
                              Vinculada a: {construtoraNome || obra.cliente}
                            </span>
                          </span>
                        )}
                      </span>
                    }
                    conteudoExtra={
                      <div className="space-y-2 pt-1">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                            <span className="font-bold uppercase tracking-wider text-[10px]">
                              Equipamentos ({equipamentosAlocados.length}):
                            </span>
                            {totalAtendimentos > 0 && (
                              <span className="font-semibold text-[#004A99] flex items-center gap-1">
                                <Wrench className="w-3 h-3" />
                                {totalAtendimentos} atendimento{totalAtendimentos > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {equipamentosAlocados.length === 0 ? (
                              <span className="text-xs text-slate-400 italic">
                                Nenhum equipamento alocado
                              </span>
                            ) : (
                              equipamentosAlocados.map((eq) => (
                                <span
                                  key={eq.id}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200 truncate max-w-[170px]"
                                >
                                  {eq.modelo} ({eq.numeroSerie})
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        {ultimoAtendimento && (
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 bg-slate-50 px-2 py-1 rounded-lg border border-slate-200/60">
                            <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>
                              Último atendimento:{' '}
                              {new Date(ultimoAtendimento).toLocaleDateString('pt-BR')}
                            </span>
                          </div>
                        )}
                      </div>
                    }
                    botaoRotulo="Ver no Mapa (Google Maps)"
                    botaoIcone={<Compass className="w-4 h-4" />}
                    onAcaoPrincipal={abrirMaps}
                    onClickCard={abrirMaps}
                  />
                )
              },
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

      {/* LISTA / GRID DE CLIENTES NO ESTILO CENTRAL DE CADASTROS */}
      {loading ? (
        <div className="p-12 text-center text-xs text-slate-500 bg-white rounded-3xl border border-slate-200">
          Carregando clientes cadastrados...
        </div>
      ) : filtrados.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-2">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-800 text-sm">Nenhum cliente ou empresa encontrada</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Ajuste os filtros de busca por nome. Para cadastrar novas empresas parceiras
            (Construtoras, Locadoras ou Prestadoras), acesse a aba Central de Cadastros.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtrados.map((cli) => {
            const badgeInfo = getClienteBadgeInfo(cli.tipo)
            const icone = getClienteIcone(cli.tipo)

            // Contabiliza obras e equipamentos vinculados
            const obrasEmpresa = obras.filter(
              (o) =>
                o.cliente?.toLowerCase() === cli.razaoSocial.toLowerCase() ||
                (cli.nomeFantasia && o.cliente?.toLowerCase() === cli.nomeFantasia.toLowerCase()),
            )
            const idsObrasEmpresa = new Set(obrasEmpresa.map((o) => o.id))
            const eqsEmpresa = equipamentos.filter((e) => idsObrasEmpresa.has(e.obraId))

            return (
              <CardListagemPadrao
                key={cli.id}
                icone={icone}
                varianteCor={badgeInfo.cor}
                badgeTexto={badgeInfo.label}
                titulo={cli.razaoSocial}
                subtitulo={cli.cnpj ? `CNPJ: ${cli.cnpj}` : undefined}
                descricao={
                  <span className="block text-xs text-slate-600 space-y-1">
                    {cli.nomeFantasia && cli.nomeFantasia !== cli.razaoSocial && (
                      <span className="block font-medium text-slate-700">
                        Nome fantasia: {cli.nomeFantasia}
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        Resp.: {cli.representanteLegal || 'Não informado'}
                      </span>
                    </span>
                    {(cli.telefone || cli.email) && (
                      <span className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{cli.telefone || cli.email}</span>
                      </span>
                    )}
                  </span>
                }
                conteudoExtra={
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-500 font-medium">
                        {obrasEmpresa.length} {obrasEmpresa.length === 1 ? 'obra' : 'obras'} ·{' '}
                        {eqsEmpresa.length}{' '}
                        {eqsEmpresa.length === 1 ? 'equipamento' : 'equipamentos'}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {cli.statusComercial || 'Ativo'}
                      </span>
                    </div>
                  </div>
                }
                acoesTopo={
                  isAdmin ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          abrirModalEdicao(cli)
                        }}
                        className="p-1.5 text-slate-400 hover:text-[#004A99] hover:bg-slate-100 rounded-lg transition-colors"
                        title="Editar empresa"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleExcluir(cli.id, cli.razaoSocial)
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Excluir empresa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : null
                }
                botaoRotulo="Ver Empresa"
                botaoIcone={<ChevronRight className="w-4 h-4" />}
                onAcaoPrincipal={() => abrirModalEdicao(cli)}
                onClickCard={() => abrirModalEdicao(cli)}
              />
            )
          })}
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
