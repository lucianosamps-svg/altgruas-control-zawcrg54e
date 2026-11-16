import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { aplicarEscopoCliente, construirEscopoCliente } from '@/lib/escopoLadoCliente'
import {
  Equipamento,
  Obra,
  Evento,
  Documento,
  AlertaConfig,
  AlertaItem,
  GravidadeAlerta,
  Construtora,
  Fabricante,
  PopNeRoItem,
  SolicitacaoServico,
  StatusSolicitacao,
  TipoSolicitacaoServico,
  UrgenciaSolicitacao,
  TipoFluxoSolicitacao,
} from '@/types/prontuario'
import {
  carregarSolicitacoesServico,
  criarSolicitacaoServico,
  atualizarStatusSolicitacao,
  excluirSolicitacaoServico,
  CriarSolicitacaoParams,
  AtualizarStatusSolicitacaoParams,
} from '@/services/solicitacoesService'
import { carregarPopsNeRo } from '@/services/popNeroService'
import { supabase } from '@/lib/supabase/client'
import { MATRIZ_POP_NERO_DATA } from '@/data/matrizPopNeroData'
import { DEFAULT_ALERTA_CONFIG } from '@/data/mockData'
import {
  carregarEquipamentos,
  salvarEquipamento,
  excluirEquipamento,
  ExcluirEquipamentoResult,
  carregarObras,
  salvarObra,
  excluirObra,
  vincularObraConstrutora,
  vincularObrasEmLote,
  carregarConstrutoras,
  salvarConstrutora,
  excluirConstrutora,
  carregarFabricantes,
  salvarFabricante,
  excluirFabricante,
  carregarEventos,
  salvarEvento,
  carregarDocumentos,
  salvarDocumento,
  excluirDocumento,
  carregarAlertaConfig,
  salvarAlertaConfig,
} from '@/services/prontuarioService'
import {
  enfileirarEventoOffline,
  obterPendenciasOffline,
  sincronizarFilaOffline,
  subscreverFilaOffline,
  salvarCacheLeitura,
  obterCacheLeitura,
  PendenciaRegistro,
} from '@/services/offlineSyncService'

interface AppContextType {
  equipamentos: Equipamento[]
  construtoras: Construtora[]
  fabricantes: Fabricante[]
  obras: Obra[]
  eventos: Evento[]
  documentos: Documento[]
  alertaConfig: AlertaConfig
  alertas: AlertaItem[]
  alertasAtivos: AlertaItem[]
  // Módulo de Solicitações de Serviço
  solicitacoes: SolicitacaoServico[]
  totalSolicitacoesNovas: number // status === 'recebida'
  recarregarSolicitacoes: () => Promise<void>
  adicionarSolicitacao: (
    params: CriarSolicitacaoParams,
  ) => Promise<{ solicitacao: SolicitacaoServico | null; error: any }>
  atualizarStatusSolicitacaoContext: (
    params: AtualizarStatusSolicitacaoParams,
  ) => Promise<{ solicitacao: SolicitacaoServico | null; error: any }>
  removerSolicitacao: (id: string) => Promise<boolean>
  popsNeRo: PopNeRoItem[]
  recarregarPopsNeRo: () => Promise<void>
  recarregarEventos: () => Promise<void>
  // Fluxo de registro de serviço com pré-configuração (ex: via detalhe de POP)
  abrirModalRegistro: (opcoes?: {
    equipamentoId?: string
    tipoRegistroNeRo?: string
    pop?: PopNeRoItem | null
  }) => void
  modalRegistroConfig: {
    aberto: boolean
    equipamentoId?: string
    tipoRegistroNeRo?: string
    pop?: PopNeRoItem | null
  }
  fecharModalRegistro: () => void
  // Modo Offline e Sincronização
  isOnline: boolean
  totalPendenciasOffline: number
  pendenciasOffline: PendenciaRegistro[]
  sincronizandoOffline: boolean
  sincronizarAgora: () => Promise<void>
  // Ações
  adicionarEquipamento: (eq: Omit<Equipamento, 'id'>) => Promise<Equipamento>
  atualizarEquipamento: (id: string, eq: Partial<Equipamento>) => Promise<void>
  removerEquipamento: (id: string) => Promise<ExcluirEquipamentoResult>
  recarregarEquipamentos: () => Promise<void>
  adicionarObra: (ob: Omit<Obra, 'id'>) => Promise<Obra>
  atualizarObra: (id: string, ob: Partial<Obra>) => void
  removerObra: (id: string) => Promise<boolean>
  vincularObra: (obraId: string, construtoraId: string | null) => Promise<boolean>
  vincularLoteObras: (obrasIds: string[], construtoraId: string | null) => Promise<boolean>
  recarregarObras: () => Promise<void>
  adicionarConstrutora: (
    c: Omit<Construtora, 'id' | 'createdAt' | 'updatedAt'>,
  ) => Promise<Construtora | null>
  atualizarConstrutora: (id: string, c: Partial<Construtora>) => Promise<Construtora | null>
  removerConstrutora: (id: string) => Promise<{ ok: boolean; error?: any }>
  recarregarConstrutoras: () => Promise<void>
  adicionarFabricante: (nome: string) => Promise<Fabricante | null>
  removerFabricante: (id: string) => Promise<boolean>
  recarregarFabricantes: () => Promise<void>
  adicionarEvento: (
    evt: Omit<Evento, 'id'>,
    fotosLocais?: {
      id: string
      nome: string
      dataUrl: string
      legenda?: string
      dataHora: string
      latitude: number
      longitude: number
      local: string
    }[],
  ) => Promise<Evento>
  adicionarEventoOffline: (
    evt: Omit<Evento, 'id'>,
    fotosLocais?: {
      id: string
      nome: string
      dataUrl: string
      legenda?: string
      dataHora: string
      latitude: number
      longitude: number
      local: string
    }[],
  ) => Promise<Evento>
  adicionarDocumento: (doc: Omit<Documento, 'id'>) => Promise<Documento>
  removerDocumento: (id: string) => void
  resolverAlerta: (alertaId: string) => void
  atualizarAlertaConfig: (cfg: Partial<AlertaConfig>) => void
  carregando: boolean
  resetDados: () => void
  // Helpers
  getEquipamentoById: (id: string) => Equipamento | undefined
  getObraById: (id: string) => Obra | undefined
  getConstrutoraById: (id: string) => Construtora | undefined
  getEventosByEquipamento: (equipamentoId: string) => Evento[]
  getDocumentosByEquipamento: (equipamentoId: string) => Documento[]
  getFotosByEquipamento: (equipamentoId: string) => {
    id: string
    url: string
    legenda?: string
    dataHora: string
    latitude: number
    longitude: number
    local: string
    eventoId: string
    eventoTitulo: string
  }[]
}

const STORAGE_KEY_PREFIX = 'altgruas_session_'

const AppContext = createContext<AppContextType | null>(null)

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Limpeza de cache residual de sessões antigas que continham mockData
  // Como o usuário solicitou reset completo da frota (banco zerado), o estado inicial é estritamente vazio.
  const [construtoras, setConstrutoras] = useState<Construtora[]>([])
  const [fabricantes, setFabricantes] = useState<Fabricante[]>([])
  const [equipamentos, setEquipamentos] = useState<Equipamento[]>([])
  const [obras, setObras] = useState<Obra[]>([])
  const [eventos, setEventos] = useState<Evento[]>([])
  const [documentos, setDocumentos] = useState<Documento[]>([])
  const [alertaConfig, setAlertaConfig] = useState<AlertaConfig>(DEFAULT_ALERTA_CONFIG)
  const [alertasResolvidos, setAlertasResolvidos] = useState<string[]>([])
  const [popsNeRo, setPopsNeRo] = useState<PopNeRoItem[]>(MATRIZ_POP_NERO_DATA)
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoServico[]>([])
  const [carregando, setCarregando] = useState<boolean>(true)

  // Escopo de acesso (vazamento corrigido): representante_legal só vê a própria
  // construtora. Papéis internos AltGruas continuam vendo tudo.
  // Usa o perfil REAL do usuário (perfilReal, não o efetivo do seletor), para
  // que a simulação de perfis do admin continue vendo tudo.
  const { profile, perfilReal, user, isGestorParceiroReal } = useAuth()
  const empresaVinculadaId = profile?.clienteId || profile?.construtoraId || null

  // Carteira do parceiro comercial (papel 'gestor'): construtoras vinculadas a
  // ele pelo admin (clientes.gestor_parceiro_id). Só é buscada quando o papel
  // REAL é gestor — e rebuscada quando o admin altera a carteira do parceiro.
  const [carteiraGestorIds, setCarteiraGestorIds] = useState<string[]>([])
  useEffect(() => {
    let ativo = true
    if (!isGestorParceiroReal || !user?.id) {
      setCarteiraGestorIds([])
      return
    }
    supabase
      .from('clientes')
      .select('id')
      .eq('gestor_parceiro_id', user.id)
      .then(({ data }: { data: { id: string }[] | null }) => {
        if (ativo && data) setCarteiraGestorIds(data.map((r) => r.id))
        if (ativo && !data) setCarteiraGestorIds([])
      })
    return () => {
      ativo = false
    }
  }, [isGestorParceiroReal, user?.id])

  const escopoLadoCliente = useMemo(
    () =>
      construirEscopoCliente(perfilReal, empresaVinculadaId, user?.id || null, carteiraGestorIds),
    [perfilReal, empresaVinculadaId, user?.id, carteiraGestorIds],
  )
  // Recarrega as listas globais quando a carteira do parceiro muda
  const recarregarDadosEscopo = useCallback(() => {
    carregarConstrutoras().then((c) => c && setConstrutoras(c))
    carregarObras().then((o) => o && setObras(o))
    carregarEquipamentos().then((e) => e && setEquipamentos(e))
  }, [])
  const dadosEscopados = useMemo(
    () =>
      aplicarEscopoCliente(escopoLadoCliente, {
        obras,
        equipamentos,
        eventos,
        documentos,
        construtoras,
        solicitacoes,
      }),
    [escopoLadoCliente, obras, equipamentos, eventos, documentos, construtoras, solicitacoes],
  )

  // Modal global de registro com pré-configuração
  const [modalRegistroConfig, setModalRegistroConfig] = useState<{
    aberto: boolean
    equipamentoId?: string
    tipoRegistroNeRo?: string
    pop?: PopNeRoItem | null
  }>({ aberto: false })

  const abrirModalRegistro = useCallback(
    (opcoes?: { equipamentoId?: string; tipoRegistroNeRo?: string; pop?: PopNeRoItem | null }) => {
      setModalRegistroConfig({
        aberto: true,
        equipamentoId: opcoes?.equipamentoId,
        tipoRegistroNeRo: opcoes?.tipoRegistroNeRo,
        pop: opcoes?.pop || null,
      })
    },
    [],
  )

  const fecharModalRegistro = useCallback(() => {
    setModalRegistroConfig((prev) => ({ ...prev, aberto: false }))
  }, [])

  // Estado da Conexão e Fila Offline
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  const [totalPendenciasOffline, setTotalPendenciasOffline] = useState<number>(0)
  const [pendenciasOffline, setPendenciasOffline] = useState<PendenciaRegistro[]>([])
  const [sincronizandoOffline, setSincronizandoOffline] = useState<boolean>(false)

  // Monitorar navigator.onLine e fila do IndexedDB
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      // Dispara sincronização automática de registros pendentes
      sincronizarFilaOffline().then(({ sucessos }) => {
        if (sucessos > 0) {
          // Atualiza lista de eventos após sincronizar
          carregarEventos().then((evts) => {
            if (evts) setEventos(evts)
          })
        }
      })
    }

    const handleOffline = () => {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Subscreve às mudanças da fila offline
    const unsubscribe = subscreverFilaOffline((total, lista) => {
      setTotalPendenciasOffline(total)
      setPendenciasOffline(lista)
    })

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      unsubscribe()
    }
  }, [])

  // Carregar dados reais do Supabase na inicialização — sem dados de exemplo
  useEffect(() => {
    let isMounted = true

    // Limpa qualquer dado salvo anteriormente no sessionStorage para assegurar o reset real
    try {
      sessionStorage.removeItem(`${STORAGE_KEY_PREFIX}equipamentos`)
      sessionStorage.removeItem(`${STORAGE_KEY_PREFIX}obras`)
      sessionStorage.removeItem(`${STORAGE_KEY_PREFIX}eventos`)
      sessionStorage.removeItem(`${STORAGE_KEY_PREFIX}documentos`)
    } catch {
      // Ignora erro se sessionStorage não estiver disponível
    }

    async function carregarDadosDoBanco() {
      try {
        const [
          dbConstrutoras,
          dbFabricantes,
          dbObras,
          dbEquipamentos,
          dbEventos,
          dbDocumentos,
          dbConfig,
          dbPops,
          dbSolicitacoes,
        ] = await Promise.all([
          carregarConstrutoras(),
          carregarFabricantes(),
          carregarObras(),
          carregarEquipamentos(),
          carregarEventos(),
          carregarDocumentos(),
          carregarAlertaConfig(),
          carregarPopsNeRo(),
          carregarSolicitacoesServico(),
        ])

        if (!isMounted) return

        // Sempre sincroniza com o banco Supabase: se retornar vazio ([]), o estado será vazio []
        setConstrutoras(dbConstrutoras || [])
        setFabricantes(dbFabricantes || [])
        setObras(dbObras || [])
        setEquipamentos(dbEquipamentos || [])
        setEventos(dbEventos || [])
        setDocumentos(dbDocumentos || [])
        setSolicitacoes(dbSolicitacoes || [])
        if (dbConfig) {
          setAlertaConfig(dbConfig.config)
          setAlertasResolvidos(dbConfig.alertasResolvidos || [])
        }
        if (dbPops && dbPops.length > 0) {
          setPopsNeRo(dbPops)
        }

        // Armazena no cache IndexedDB para leitura offline caso a conexão caia depois
        salvarCacheLeitura('equipamentos', dbEquipamentos || [])
        salvarCacheLeitura('obras', dbObras || [])
        salvarCacheLeitura('eventos', dbEventos || [])
        salvarCacheLeitura('documentos', dbDocumentos || [])
      } catch (err) {
        console.warn('Erro ao conectar ao banco Supabase:', err)
        // Se estiver offline ou falhar a rede, recupera do cache IndexedDB
        const [cEqs, cObras, cEvts, cDocs] = await Promise.all([
          obterCacheLeitura<Equipamento[]>('equipamentos'),
          obterCacheLeitura<Obra[]>('obras'),
          obterCacheLeitura<Evento[]>('eventos'),
          obterCacheLeitura<Documento[]>('documentos'),
        ])
        if (!isMounted) return
        if (cEqs) setEquipamentos(cEqs)
        if (cObras) setObras(cObras)
        if (cEvts) setEventos(cEvts)
        if (cDocs) setDocumentos(cDocs)
        setPopsNeRo(MATRIZ_POP_NERO_DATA)
      } finally {
        if (isMounted) {
          setCarregando(false)
        }
      }
    }

    carregarDadosDoBanco()

    return () => {
      isMounted = false
    }
  }, [])

  // Parceiro comercial: quando a carteira dele muda (admin vincula/desvincula
  // construtoras), recarrega as listas para o novo escopo.
  useEffect(() => {
    if (isGestorParceiroReal && escopoLadoCliente.carteiraGestorIds.length > 0) {
      recarregarDadosEscopo()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escopoLadoCliente.carteiraGestorIds.join(',')])

  // Gerenciamento das Solicitações de Serviço
  const recarregarSolicitacoes = useCallback(async () => {
    const list = await carregarSolicitacoesServico()
    setSolicitacoes(list)
  }, [])

  const adicionarSolicitacao = useCallback(async (params: CriarSolicitacaoParams) => {
    const res = await criarSolicitacaoServico(params)
    if (res.solicitacao) {
      setSolicitacoes((prev) => [res.solicitacao!, ...prev])
    }
    return res
  }, [])

  const atualizarStatusSolicitacaoContext = useCallback(
    async (params: AtualizarStatusSolicitacaoParams) => {
      const res = await atualizarStatusSolicitacao(params)
      if (res.solicitacao) {
        setSolicitacoes((prev) =>
          prev.map((s) => (s.id === res.solicitacao!.id ? res.solicitacao! : s)),
        )
      }
      return res
    },
    [],
  )

  const removerSolicitacao = useCallback(async (id: string) => {
    const ok = await excluirSolicitacaoServico(id)
    if (ok) {
      setSolicitacoes((prev) => prev.filter((s) => s.id !== id))
    }
    return ok
  }, [])

  const totalSolicitacoesNovas = useMemo(
    () => solicitacoes.filter((s) => s.status === 'recebida').length,
    [solicitacoes],
  )

  // Sincroniza com sessionStorage para cache rápido
  useEffect(() => {
    sessionStorage.setItem(`${STORAGE_KEY_PREFIX}equipamentos`, JSON.stringify(equipamentos))
  }, [equipamentos])

  useEffect(() => {
    sessionStorage.setItem(`${STORAGE_KEY_PREFIX}obras`, JSON.stringify(obras))
  }, [obras])

  useEffect(() => {
    sessionStorage.setItem(`${STORAGE_KEY_PREFIX}eventos`, JSON.stringify(eventos))
  }, [eventos])

  useEffect(() => {
    sessionStorage.setItem(`${STORAGE_KEY_PREFIX}documentos`, JSON.stringify(documentos))
  }, [documentos])

  useEffect(() => {
    sessionStorage.setItem(`${STORAGE_KEY_PREFIX}alertaConfig`, JSON.stringify(alertaConfig))
  }, [alertaConfig])

  useEffect(() => {
    sessionStorage.setItem(
      `${STORAGE_KEY_PREFIX}alertasResolvidos`,
      JSON.stringify(alertasResolvidos),
    )
  }, [alertasResolvidos])

  // Ações CRUD com persistência no Supabase
  const adicionarEquipamento = useCallback(
    async (eqData: Omit<Equipamento, 'id'>): Promise<Equipamento> => {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `eq-${Date.now()}`
      const novo: Equipamento = {
        ...eqData,
        id,
      }
      // Persiste no Supabase primeiro; se falhar lança exceção para a UI tratar sem inserção otimista enganosa
      const persistido = await salvarEquipamento(novo)
      const equipamentoFinal = persistido || novo
      setEquipamentos((prev) => [equipamentoFinal, ...prev])
      salvarCacheLeitura('equipamentos', [equipamentoFinal, ...equipamentos])
      return equipamentoFinal
    },
    [equipamentos],
  )

  const atualizarEquipamento = useCallback(
    async (id: string, eqData: Partial<Equipamento>) => {
      const atual = equipamentos.find((eq) => eq.id === id)
      if (!atual) return
      const modificado = { ...atual, ...eqData }
      // Persiste no Supabase primeiro; se falhar lança exceção
      const salvo = await salvarEquipamento(modificado)
      const eqFinal = salvo || modificado
      setEquipamentos((prev) => {
        const atualizados = prev.map((eq) => (eq.id === id ? eqFinal : eq))
        salvarCacheLeitura('equipamentos', atualizados)
        return atualizados
      })
    },
    [equipamentos],
  )

  const recarregarEquipamentos = useCallback(async () => {
    const lista = await carregarEquipamentos()
    setEquipamentos(lista)
    salvarCacheLeitura('equipamentos', lista)
  }, [])

  const removerEquipamento = useCallback(async (id: string): Promise<ExcluirEquipamentoResult> => {
    const res = await excluirEquipamento(id)
    if (res.ok) {
      // 1. Remove do estado reativo de equipamentos
      setEquipamentos((prev) => {
        const filtrados = prev.filter((e) => e.id !== id)
        salvarCacheLeitura('equipamentos', filtrados)
        return filtrados
      })

      // 2. Remove eventos do equipamento excluído
      setEventos((prev) => {
        const filtrados = prev.filter((e) => e.equipamentoId !== id)
        salvarCacheLeitura('eventos', filtrados)
        return filtrados
      })

      // 3. Remove documentos do equipamento excluído
      setDocumentos((prev) => {
        const filtrados = prev.filter((d) => d.equipamentoId !== id)
        salvarCacheLeitura('documentos', filtrados)
        return filtrados
      })

      // 4. Desvincula o equipamento de qualquer solicitação em memória
      setSolicitacoes((prev) =>
        prev.map((s) => (s.equipamentoId === id ? { ...s, equipamentoId: undefined } : s)),
      )
    }
    return res
  }, [])

  const recarregarConstrutoras = useCallback(async () => {
    const lista = await carregarConstrutoras()
    setConstrutoras(lista)
  }, [])

  const adicionarConstrutora = useCallback(
    async (
      cData: Omit<Construtora, 'id' | 'createdAt' | 'updatedAt'>,
    ): Promise<Construtora | null> => {
      const criada = await salvarConstrutora(cData)
      if (criada) {
        setConstrutoras((prev) => [...prev, criada].sort((a, b) => a.nome.localeCompare(b.nome)))
      }
      return criada
    },
    [],
  )

  const atualizarConstrutora = useCallback(
    async (id: string, cData: Partial<Construtora>): Promise<Construtora | null> => {
      const atual = construtoras.find((c) => c.id === id)
      const mesclada = atual ? { ...atual, ...cData, id } : ({ ...cData, id } as any)
      const salva = await salvarConstrutora(mesclada)
      if (salva) {
        setConstrutoras((prev) =>
          prev.map((c) => (c.id === id ? salva : c)).sort((a, b) => a.nome.localeCompare(b.nome)),
        )
      }
      return salva
    },
    [construtoras],
  )

  const removerConstrutora = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: any }> => {
      const res = await excluirConstrutora(id)
      if (res.ok) {
        // 1. Remove a construtora do estado reativo
        setConstrutoras((prev) => prev.filter((c) => c.id !== id))

        // 2. Desvincula com segurança as obras da construtora no estado reativo
        // preservando as obras e todos os equipamentos e histórico
        setObras((prev) =>
          prev.map((o) => (o.construtoraId === id ? { ...o, construtoraId: undefined } : o)),
        )
      }
      return res
    },
    [],
  )

  const recarregarPopsNeRo = useCallback(async () => {
    const lista = await carregarPopsNeRo()
    setPopsNeRo(lista)
  }, [])

  const recarregarEventos = useCallback(async () => {
    const lista = await carregarEventos()
    if (lista) {
      setEventos(lista)
      salvarCacheLeitura('eventos', lista)
    }
  }, [])

  const recarregarFabricantes = useCallback(async () => {
    const lista = await carregarFabricantes()
    setFabricantes(lista)
  }, [])

  const adicionarFabricante = useCallback(
    async (nome: string): Promise<Fabricante | null> => {
      const nomeLimpo = nome.trim()
      if (!nomeLimpo) return null
      // Verifica se já existe localmente
      const jaExiste = fabricantes.find((f) => f.nome.toLowerCase() === nomeLimpo.toLowerCase())
      if (jaExiste) return jaExiste

      const criado = await salvarFabricante({ nome: nomeLimpo })
      if (criado) {
        setFabricantes((prev) => [...prev, criado].sort((a, b) => a.nome.localeCompare(b.nome)))
      }
      return criado
    },
    [fabricantes],
  )

  const removerFabricante = useCallback(async (id: string): Promise<boolean> => {
    const ok = await excluirFabricante(id)
    if (ok) {
      setFabricantes((prev) => prev.filter((f) => f.id !== id))
    }
    return ok
  }, [])

  const adicionarObra = useCallback(async (obData: Omit<Obra, 'id'>): Promise<Obra> => {
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `obr-${Date.now()}`
    const nova: Obra = {
      ...obData,
      id,
    }
    setObras((prev) => [nova, ...prev])
    try {
      await salvarObra(nova)
    } catch (err) {
      console.error('Erro ao persistir obra:', err)
    }
    return nova
  }, [])

  const recarregarObras = useCallback(async () => {
    const lista = await carregarObras()
    setObras(lista)
  }, [])

  const atualizarObra = useCallback((id: string, obData: Partial<Obra>) => {
    setObras((prev) => {
      const atualizados = prev.map((o) => {
        if (o.id === id) {
          const mod = { ...o, ...obData, id }
          salvarObra(mod).catch((err) => console.error('Erro ao atualizar obra:', err))
          return mod
        }
        return o
      })
      return atualizados
    })
  }, [])

  const removerObra = useCallback(async (id: string): Promise<boolean> => {
    const ok = await excluirObra(id)
    if (ok) {
      // 1. Remove a obra do estado reativo
      setObras((prev) => prev.filter((o) => o.id !== id))

      // 2. Desvincula com segurança os equipamentos alocados nesta obra no estado reativo
      // mantendo todo o equipamento, histórico de eventos, fotos e documentos intactos
      setEquipamentos((prev) =>
        prev.map((eq) => {
          if (eq.obraId === id) {
            return { ...eq, obraId: '' }
          }
          return eq
        }),
      )
    }
    return ok
  }, [])

  const vincularObra = useCallback(
    async (obraId: string, construtoraId: string | null): Promise<boolean> => {
      const construtoraAlvo = construtoraId
        ? construtoras.find((c) => c.id === construtoraId)
        : null
      const novoNomeCliente = construtoraAlvo ? construtoraAlvo.nome : undefined

      const ok = await vincularObraConstrutora(obraId, construtoraId, novoNomeCliente)
      if (ok) {
        setObras((prev) =>
          prev.map((o) => {
            if (o.id === obraId) {
              return {
                ...o,
                construtoraId: construtoraId || undefined,
                cliente: novoNomeCliente || o.cliente,
              }
            }
            return o
          }),
        )
      }
      return ok
    },
    [construtoras],
  )

  const vincularLoteObras = useCallback(
    async (obrasIds: string[], construtoraId: string | null): Promise<boolean> => {
      if (obrasIds.length === 0) return true
      const construtoraAlvo = construtoraId
        ? construtoras.find((c) => c.id === construtoraId)
        : null
      const novoNomeCliente = construtoraAlvo ? construtoraAlvo.nome : undefined

      const ok = await vincularObrasEmLote(obrasIds, construtoraId, novoNomeCliente)
      if (ok) {
        const idSet = new Set(obrasIds)
        setObras((prev) =>
          prev.map((o) => {
            if (idSet.has(o.id)) {
              return {
                ...o,
                construtoraId: construtoraId || undefined,
                cliente: novoNomeCliente || o.cliente,
              }
            }
            return o
          }),
        )
      }
      return ok
    },
    [construtoras],
  )

  const adicionarEvento = useCallback(
    async (
      evtData: Omit<Evento, 'id'>,
      fotosLocais?: {
        id: string
        nome: string
        dataUrl: string
        legenda?: string
        dataHora: string
        latitude: number
        longitude: number
        local: string
      }[],
    ): Promise<Evento> => {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `evt-${Date.now()}`
      const novo: Evento = {
        ...evtData,
        id,
      }

      // Adiciona imediatamente à memória/UI (otimista)
      setEventos((prev) => [novo, ...prev])

      // Atualiza horímetro do equipamento se o novo for maior
      if (evtData.horasUso) {
        setEquipamentos((prev) =>
          prev.map((eq) => {
            if (eq.id === evtData.equipamentoId) {
              const horasAtualizadas = Math.max(eq.horasUso, evtData.horasUso)
              const eqAtualizado = { ...eq, horasUso: horasAtualizadas }
              if (navigator.onLine) {
                salvarEquipamento(eqAtualizado).catch((err) =>
                  console.error('Erro ao atualizar horímetro:', err),
                )
              }
              return eqAtualizado
            }
            return eq
          }),
        )
      }

      // Se offline ou rede instável, salva diretamente na fila do IndexedDB
      if (!navigator.onLine) {
        await enfileirarEventoOffline(novo, fotosLocais)
        return novo
      }

      // Se online, tenta salvar no Supabase; em caso de falha de rede, enfileira
      try {
        await salvarEvento(novo)
      } catch (err) {
        console.warn('Falha de rede ao salvar evento online. Enfileirando offline:', err)
        await enfileirarEventoOffline(novo, fotosLocais)
      }

      return novo
    },
    [],
  )

  const adicionarEventoOffline = useCallback(
    async (
      evtData: Omit<Evento, 'id'>,
      fotosLocais?: {
        id: string
        nome: string
        dataUrl: string
        legenda?: string
        dataHora: string
        latitude: number
        longitude: number
        local: string
      }[],
    ): Promise<Evento> => {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `evt-${Date.now()}`
      const novo: Evento = {
        ...evtData,
        id,
      }

      setEventos((prev) => [novo, ...prev])
      await enfileirarEventoOffline(novo, fotosLocais)
      return novo
    },
    [],
  )

  const sincronizarAgora = useCallback(async () => {
    if (!navigator.onLine) {
      throw new Error('Sem conexão com a internet no momento')
    }
    setSincronizandoOffline(true)
    try {
      const { sucessos, falhas } = await sincronizarFilaOffline()
      if (sucessos > 0) {
        const evts = await carregarEventos()
        if (evts) setEventos(evts)
      }
    } finally {
      setSincronizandoOffline(false)
    }
  }, [])

  const adicionarDocumento = useCallback(
    async (docData: Omit<Documento, 'id'>): Promise<Documento> => {
      const id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `doc-${Date.now()}`
      const novo: Documento = {
        ...docData,
        id,
      }
      setDocumentos((prev) => [novo, ...prev])
      try {
        await salvarDocumento(novo)
      } catch (err) {
        console.error('Erro ao persistir documento no Supabase:', err)
        throw err
      }
      return novo
    },
    [],
  )

  const removerDocumento = useCallback((id: string) => {
    setDocumentos((prev) => prev.filter((d) => d.id !== id))
    excluirDocumento(id).catch((err) => console.error('Erro ao excluir documento:', err))
  }, [])

  const resolverAlerta = useCallback(
    (alertaId: string) => {
      setAlertasResolvidos((prev) => {
        const novaLista = prev.includes(alertaId) ? prev : [...prev, alertaId]
        salvarAlertaConfig(alertaConfig, novaLista).catch((err) =>
          console.error('Erro ao persistir alerta resolvido:', err),
        )
        return novaLista
      })
    },
    [alertaConfig],
  )

  const atualizarAlertaConfig = useCallback(
    (cfg: Partial<AlertaConfig>) => {
      setAlertaConfig((prev) => {
        const novaConfig = { ...prev, ...cfg }
        salvarAlertaConfig(novaConfig, alertasResolvidos).catch((err) =>
          console.error('Erro ao persistir nova config de alertas:', err),
        )
        return novaConfig
      })
    },
    [alertasResolvidos],
  )

  const resetDados = useCallback(() => {
    setEquipamentos([])
    setObras([])
    setEventos([])
    setDocumentos([])
    setAlertaConfig(DEFAULT_ALERTA_CONFIG)
    setAlertasResolvidos([])
    try {
      sessionStorage.clear()
    } catch {
      // ignora
    }
  }, [])

  // Geração dinâmica de alertas com base nos documentos, horímetros e datas
  const alertas = useMemo<AlertaItem[]>(() => {
    const list: AlertaItem[] = []
    const hoje = new Date()
    hoje.setHours(0, 0, 0, 0)

    // Mapa rápido de obras
    const obrasMap = new Map(obras.map((o) => [o.id, o]))

    // 1. Alertas de Documentos (Validades: Laudos, Certificados, ARTs, etc.)
    for (const doc of documentos) {
      const eq = equipamentos.find((e) => e.id === doc.equipamentoId)
      if (!eq) continue

      const obra = obrasMap.get(eq.obraId)
      const dataVal = new Date(doc.validade)
      dataVal.setHours(0, 0, 0, 0)

      const diffTime = dataVal.getTime() - hoje.getTime()
      const diffDias = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      let gravidade: GravidadeAlerta | null = null
      let tipoAlerta: AlertaItem['tipo'] = 'vencimento_laudo'
      let docTipoTexto = 'Documento'

      switch (doc.tipo) {
        case 'laudo':
          tipoAlerta = 'vencimento_laudo'
          docTipoTexto = 'Laudo Técnico'
          break
        case 'art':
          tipoAlerta = 'vencimento_art'
          docTipoTexto = 'ART (Anotação de Responsabilidade)'
          break
        case 'certificado_ensaio':
          tipoAlerta = 'vencimento_inspecao'
          docTipoTexto = 'Certificado / Ensaio de Segurança'
          break
        case 'contrato':
          tipoAlerta = 'vencimento_contrato'
          docTipoTexto = 'Contrato de Locação'
          break
        default:
          docTipoTexto = 'Manual / Registro'
      }

      if (diffDias <= alertaConfig.limiarCriticoDias) {
        gravidade = 'critico'
      } else if (diffDias <= alertaConfig.limiarAtencaoDias) {
        gravidade = 'atencao'
      } else if (diffDias <= alertaConfig.limiarModeradoDias) {
        gravidade = 'moderado'
      }

      if (gravidade) {
        const isVencido = diffDias < 0
        const alertId = `alerta-doc-${doc.id}`
        list.push({
          id: alertId,
          tipo: tipoAlerta,
          titulo: isVencido
            ? `${docTipoTexto} Vencido (${Math.abs(diffDias)} dias atrasado)`
            : `${docTipoTexto} a vencer em ${diffDias} dias`,
          descricao: `${doc.nomeArquivo} (${doc.numeroRegistro || 'S/N'})`,
          equipamentoId: eq.id,
          equipamentoNome: `${eq.fabricante} ${eq.modelo}`,
          equipamentoSerie: eq.numeroSerie,
          obraNome: obra ? obra.nome : 'Sem obra',
          gravidade,
          diasRestantes: diffDias,
          dataReferencia: doc.validade,
          resolvido: alertasResolvidos.includes(alertId),
        })
      }
    }

    // 2. Alertas de Manutenção Preventiva por Horas
    for (const eq of equipamentos) {
      if (eq.status === 'desmobilizado') continue
      const obra = obrasMap.get(eq.obraId)

      // Achar último horímetro de manutenção preventiva realizada
      const evtsPrev = eventos
        .filter((e) => e.equipamentoId === eq.id && e.tipo === 'preventiva')
        .sort((a, b) => b.horasUso - a.horasUso)

      const ultimaPreventivaHoras = evtsPrev.length > 0 ? evtsPrev[0].horasUso : 0
      const horasDesdeUltima = eq.horasUso - ultimaPreventivaHoras
      const proximaMetaHoras = ultimaPreventivaHoras + alertaConfig.intervaloPreventivaHoras
      const horasRestantes = proximaMetaHoras - eq.horasUso

      const alertaHorasId = `alerta-horas-${eq.id}-${proximaMetaHoras}`

      if (horasRestantes <= 25) {
        // Crítico se passou ou faltam menos de 25h de trabalho
        list.push({
          id: alertaHorasId,
          tipo: 'preventiva_horas',
          titulo:
            horasRestantes <= 0
              ? `Preventiva Vencida por Horímetro (+${Math.abs(horasRestantes)}h)`
              : `Preventiva próxima do limite (${horasRestantes}h restantes)`,
          descricao: `Horímetro atual: ${eq.horasUso}h (intervalo de ${alertaConfig.intervaloPreventivaHoras}h). Última revisão em ${ultimaPreventivaHoras}h.`,
          equipamentoId: eq.id,
          equipamentoNome: `${eq.fabricante} ${eq.modelo}`,
          equipamentoSerie: eq.numeroSerie,
          obraNome: obra ? obra.nome : 'Sem obra',
          gravidade: horasRestantes <= 0 ? 'critico' : 'atencao',
          horasRestantes,
          dataReferencia: `${proximaMetaHoras}h de horímetro`,
          resolvido: alertasResolvidos.includes(alertaHorasId),
        })
      }

      // 3. Alertas por Intervalo de Meses
      const ultimaData =
        evtsPrev.length > 0
          ? new Date(evtsPrev[0].data)
          : eq.dataAquisicao
            ? new Date(eq.dataAquisicao)
            : new Date(Date.now() - 180 * 86400000)

      const mesesPassados = (hoje.getTime() - ultimaData.getTime()) / (1000 * 60 * 60 * 24 * 30.4)
      if (mesesPassados >= alertaConfig.intervaloPreventivaMeses && horasRestantes > 25) {
        const alertaMesesId = `alerta-meses-${eq.id}`
        const mesesExcedentes = (mesesPassados - alertaConfig.intervaloPreventivaMeses).toFixed(1)
        list.push({
          id: alertaMesesId,
          tipo: 'preventiva_meses',
          titulo: `Preventiva por tempo recomendada (+${mesesExcedentes} meses sem revisão)`,
          descricao: `Última revisão preventiva registrada em ${ultimaData.toISOString().split('T')[0]}.`,
          equipamentoId: eq.id,
          equipamentoNome: `${eq.fabricante} ${eq.modelo}`,
          equipamentoSerie: eq.numeroSerie,
          obraNome: obra ? obra.nome : 'Sem obra',
          gravidade: 'moderado',
          diasRestantes: -Math.round(mesesPassados * 30),
          dataReferencia: ultimaData.toISOString().split('T')[0],
          resolvido: alertasResolvidos.includes(alertaMesesId),
        })
      }

      // 4. Pendências de Inspeção NR-18 / NR-35 (Não conformidades em checklists)
      const evtsEquip = eventos.filter((e) => e.equipamentoId === eq.id)
      const evtsChecklistComNC = evtsEquip.filter(
        (e) => e.checklist && e.checklist.some((item) => item.status === 'nao_conforme'),
      )

      evtsChecklistComNC.forEach((evt) => {
        const itensNC = (evt.checklist || []).filter((item) => item.status === 'nao_conforme')
        const alertCheckId = `checklist-nc-${evt.id}`

        // Verifica se há evento posterior que regularizou
        const temRegularizacaoPosterior = evtsEquip.some(
          (e) =>
            e.id !== evt.id &&
            new Date(e.data) > new Date(evt.data) &&
            (e.tipo === 'inspecao' || e.tipo === 'corretiva'),
        )

        if (!temRegularizacaoPosterior) {
          const resumoItens = itensNC
            .slice(0, 2)
            .map((i) => `${i.norma}: ${i.item.slice(0, 45)}...`)
            .join('; ')

          list.push({
            id: alertCheckId,
            tipo: 'nao_conformidade_nr',
            titulo: `Não Conformidade NR-18/35 (${itensNC.length} item/itens)`,
            descricao: `Inspeção em ${evt.data}: ${resumoItens}`,
            equipamentoId: eq.id,
            equipamentoNome: `${eq.fabricante} ${eq.modelo}`,
            equipamentoSerie: eq.numeroSerie,
            obraNome: obra ? obra.nome : 'Sem obra',
            gravidade: 'critico',
            diasRestantes: -1,
            dataReferencia: evt.data,
            resolvido: alertasResolvidos.includes(alertCheckId),
          })
        }
      })
    }

    // Ordenar: críticos primeiro, depois atenção, depois moderado; e dias restantes crescente
    return list.sort((a, b) => {
      const order = { critico: 1, atencao: 2, moderado: 3 }
      if (order[a.gravidade] !== order[b.gravidade]) {
        return order[a.gravidade] - order[b.gravidade]
      }
      return (a.diasRestantes ?? 0) - (b.diasRestantes ?? 0)
    })
  }, [equipamentos, obras, documentos, eventos, alertaConfig, alertasResolvidos])

  const alertasAtivos = useMemo(() => alertas.filter((a) => !a.resolvido), [alertas])

  // Helpers
  const getEquipamentoById = useCallback(
    (id: string) => {
      return equipamentos.find((e) => e.id === id)
    },
    [equipamentos],
  )

  const getObraById = useCallback(
    (id: string) => {
      return obras.find((o) => o.id === id)
    },
    [obras],
  )

  const getConstrutoraById = useCallback(
    (id: string) => {
      return construtoras.find((c) => c.id === id)
    },
    [construtoras],
  )

  const getEventosByEquipamento = useCallback(
    (equipamentoId: string) => {
      return eventos
        .filter((e) => e.equipamentoId === equipamentoId)
        .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
    },
    [eventos],
  )

  const getDocumentosByEquipamento = useCallback(
    (equipamentoId: string) => {
      return documentos
        .filter((d) => d.equipamentoId === equipamentoId)
        .sort((a, b) => new Date(a.validade).getTime() - new Date(b.validade).getTime())
    },
    [documentos],
  )

  const getFotosByEquipamento = useCallback(
    (equipamentoId: string) => {
      const evts = eventos.filter((e) => e.equipamentoId === equipamentoId)
      const fotos: {
        id: string
        url: string
        legenda?: string
        dataHora: string
        latitude: number
        longitude: number
        local: string
        eventoId: string
        eventoTitulo: string
      }[] = []

      for (const evt of evts) {
        if (evt.fotos && evt.fotos.length > 0) {
          for (const f of evt.fotos) {
            fotos.push({
              ...f,
              eventoId: evt.id,
              eventoTitulo: evt.titulo,
            })
          }
        }
      }
      return fotos
    },
    [eventos],
  )

  return (
    <AppContext.Provider
      value={{
        construtoras: dadosEscopados.construtoras,
        fabricantes,
        equipamentos: dadosEscopados.equipamentos,
        obras: dadosEscopados.obras,
        eventos: dadosEscopados.eventos,
        documentos: dadosEscopados.documentos,
        alertaConfig,
        alertas,
        alertasAtivos,
        solicitacoes: dadosEscopados.solicitacoes,
        totalSolicitacoesNovas,
        recarregarSolicitacoes,
        adicionarSolicitacao,
        atualizarStatusSolicitacaoContext,
        removerSolicitacao,
        popsNeRo,
        recarregarPopsNeRo,
        recarregarEventos,
        abrirModalRegistro,
        modalRegistroConfig,
        fecharModalRegistro,
        isOnline,
        totalPendenciasOffline,
        pendenciasOffline,
        sincronizandoOffline,
        sincronizarAgora,
        carregando,
        adicionarEquipamento,
        atualizarEquipamento,
        removerEquipamento,
        recarregarEquipamentos,
        adicionarObra,
        atualizarObra,
        removerObra,
        vincularObra,
        vincularLoteObras,
        recarregarObras,
        adicionarConstrutora,
        atualizarConstrutora,
        removerConstrutora,
        recarregarConstrutoras,
        adicionarFabricante,
        removerFabricante,
        recarregarFabricantes,
        adicionarEvento,
        adicionarEventoOffline,
        adicionarDocumento,
        removerDocumento,
        resolverAlerta,
        atualizarAlertaConfig,
        resetDados,
        getEquipamentoById,
        getObraById,
        getConstrutoraById,
        getEventosByEquipamento,
        getDocumentosByEquipamento,
        getFotosByEquipamento,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp deve ser usado dentro de um AppProvider')
  }
  return context
}
