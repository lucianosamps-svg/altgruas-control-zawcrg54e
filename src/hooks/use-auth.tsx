import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  ReactNode,
  useCallback,
} from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase/client'
import { PerfilUsuario, PapelUsuario } from '@/types/prontuario'
import { PerfilId, normalizarPerfil, PERFIS_SISTEMA } from '@/data/perfisPermissoesData'
import {
  verificarAceiteTermos,
  registrarAceiteTermos as registrarAceiteTermosService,
  limparCacheTermos,
} from '@/services/termosService'
import { VERSAO_TERMOS_ATUAL } from '@/data/termosUsoData'

const STORAGE_KEY_PERFIL_SIMULADO = 'altgruas_perfil_simulado_v2'

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: PerfilUsuario | null
  hasProfile: boolean
  loading: boolean
  hasAnyUser: boolean | null
  checkHasAnyUser: () => Promise<boolean>
  signUp: (
    email: string,
    password: string,
    nome?: string,
    papel?: PapelUsuario,
    construtoraId?: string,
  ) => Promise<{ error: any; data?: any }>
  signIn: (email: string, password: string) => Promise<{ error: any }>
  signOut: () => Promise<{ error: any }>
  resetPasswordForEmail: (email: string) => Promise<{ error: any }>
  resendConfirmationEmail: (email: string) => Promise<{ error: any }>
  changePassword: (senhaAtual: string, novaSenha: string) => Promise<{ error: any }>
  refreshProfile: () => Promise<void>
  // V2: Seletor de Perfil (Simulação de Login e troca em tempo real)
  perfilReal: PerfilId
  perfilEfetivoId: PerfilId
  perfilSimuladoAtivo: boolean
  canSimularPerfis: boolean
  isAdminReal: boolean
  setPerfilSimulado: (perfilId: PerfilId | null) => void
  // Controle de aceite de Termos de Uso & Confidencialidade
  termosAceitos: boolean | null
  termosAceitosEm: string | null
  verificandoTermos: boolean
  erroVerificacaoTermos: string | null
  versaoTermosVigente: string
  aceitarTermos: () => Promise<{ sucesso: boolean; error?: string | null }>
  reverificarTermos: () => Promise<boolean>
  // 9 Perfis V2
  isAdmin: boolean // 1. Administrador
  isTecnicoManutencao: boolean // 2. Técnico especialista de manutenção
  isTecnicoDiagnostico: boolean // 3. Técnico de diagnóstico e avaliação de risco
  isRepresentanteLegal: boolean // 4. Representante legal
  isEngenheiro: boolean // 5. Engenheiro
  isTecnicoSeguranca: boolean // 6. Técnico de segurança do trabalho
  isMestreObra: boolean // 7. Mestre de obra
  isOperador: boolean // 8. Operador de equipamento
  isSinaleiro: boolean // 9. Sinaleiro
  // Compatibilidade legada
  isGestor: boolean
  /** Papel REAL do usuário é 'gestor' (parceiro comercial de região). */
  isGestorParceiroReal: boolean
  /** Região de atuação cadastrada no perfil do parceiro comercial. */
  regiaoAtuacao: string | null
  isTecnico: boolean
  isConstrutora: boolean
  isOperadorOuSinaleiro: boolean
  isSST: boolean
  // Lado do sistema: true para TODO perfil do lado cliente (representante legal,
  // engenheiro, SST, mestre de obra, operador, sinaleiro).
  // isConstrutora só é true para representante legal — use isLadoCliente em
  // guards de rota e no menu, senão os demais perfis de cliente caem no lado interno.
  isLadoCliente: boolean
  // Matriz de visibilidade de módulos (Item 4)
  modulosPermitidos: string[]
  canAcessarModulo: (moduloNome: string) => boolean
  // Funções Ocultas e Ações Permitidas (Item 5)
  canRegistrarServicoEvento: boolean // técnicos AltGruas e admin
  canSolicitarCotacao: boolean // representante legal
  canSolicitarAtendimento: boolean // representante legal, engenheiro, TST e mestre de obra
  canSolicitarServico: boolean // representante legal e engenheiro
  canCheckinCheckoutRelatorio: boolean // técnico especialista de manutenção
  canCriarGerenciarAlertas: boolean // técnico de diagnóstico e admin
  canRegistrarChecklistPreOp: boolean // operador de equipamento e sinaleiro (+ equipe técnica)
  canRegistrarDesviosOrientar: boolean // técnico de segurança do trabalho (+ gestores)
  canValidarAssinarRelatoriosEngenheiro: boolean // engenheiro
  canAssinarRecebimentoMestre: boolean // mestre de obra
  canAprovarSolicitacoesUsuariosEmpresa: boolean // representante legal
  canVerTodasSolicitacoesGlobais: boolean // administrador
  canManageUsers: boolean
  canManageFleet: boolean
  canRegistrarEventos: boolean
  canRegistrarOcorrencia: boolean
  canRegistrarDesvioPlanoAcao: boolean
  canInterromperOperacao: boolean
  canAcessarMatrizPop: boolean
  canAcessarPainelSolicitacoes: boolean
  canAcessarDocumentosContratos: boolean
  canAcessarMeuPerfilTecnico: boolean
  canAcessarPortalDocumentos: boolean
  isAcessoApenasChecklist: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<PerfilUsuario | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasAnyUser, setHasAnyUser] = useState<boolean | null>(null)

  // V2: Seletor de Perfil no topo (simulação em tempo real sobre usuário autenticado)
  const [perfilSimulado, setPerfilSimuladoState] = useState<PerfilId | null>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY_PERFIL_SIMULADO)
      if (stored) return stored as PerfilId
    }
    return null
  })

  const setPerfilSimulado = useCallback((novo: PerfilId | null) => {
    if (novo) {
      localStorage.setItem(STORAGE_KEY_PERFIL_SIMULADO, novo)
      setPerfilSimuladoState(novo)
    } else {
      localStorage.removeItem(STORAGE_KEY_PERFIL_SIMULADO)
      setPerfilSimuladoState(null)
    }
  }, [])

  // Estado de aceite dos termos
  const [termosAceitos, setTermosAceitos] = useState<boolean | null>(null)
  const [termosAceitosEm, setTermosAceitosEm] = useState<string | null>(null)
  const [verificandoTermos, setVerificandoTermos] = useState(false)
  const [erroVerificacaoTermos, setErroVerificacaoTermos] = useState<string | null>(null)

  // Verifica se o banco já tem usuários cadastrados (útil para indicar o modo bootstrap na tela de login)
  const checkHasAnyUser = useCallback(async (): Promise<boolean> => {
    try {
      const { data, error } = await supabase.rpc('has_any_user')
      if (error) {
        // Fallback: tentar consulta direta
        const { count } = await supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
        const exists = Boolean(count && count > 0)
        setHasAnyUser(exists)
        return exists
      }
      const exists = Boolean(data)
      setHasAnyUser(exists)
      return exists
    } catch {
      setHasAnyUser(false)
      return false
    }
  }, [])

  // Carrega o perfil do usuário autenticado a partir de public.profiles
  // Regra de segurança: Se NÃO houver linha em public.profiles, profile deve ser NULL.
  // Nenhum fallback permissivo: conta sem perfil tem acesso a NADA.
  const fetchProfile = useCallback(async (userId: string, userEmail?: string) => {
    try {
      const client = supabase as any
      // Busca perfil com join em clientes (unificado).
      //
      // A relação PRECISA ser nomeada como `clientes!profiles_cliente_id_fkey`:
      // existem DUAS ligações entre profiles e clientes
      // (profiles.cliente_id -> clientes.id e clientes.gestor_parceiro_id -> profiles.id),
      // e o PostgREST devolve erro de relação ambígua ("more than one relationship")
      // quando o embed é escrito só como `clientes`. O erro fazia o fetchProfile
      // cair no ramo de conta sem perfil e a tela mostrar
      // "Conta sem perfil definido" para admin e gestor.
      // CORREÇÃO (28/11/2026) — falha transitória não pode derrubar o acesso:
      // um erro momentâneo nesta consulta (rede instável no celular, timeout do
      // PostgREST, 5xx) era tratado como "conta sem perfil", mostrando
      // "Conta sem perfil definido" para um admin com sessão VÁLIDA e
      // empurrando o usuário de volta para /login. Agora a consulta é tentada
      // até 3 vezes com pausa curta antes de declarar falha.
      const buscarPerfil = () =>
        client
          .from('profiles')
          .select('*, clientes!profiles_cliente_id_fkey(id, razao_social, nome_fantasia)')
          .eq('id', userId)
          .maybeSingle()

      let data: any = null
      let ultimoErro: any = null
      for (let tentativa = 1; tentativa <= 3; tentativa++) {
        const { data: linha, error } = await buscarPerfil()
        if (!error) {
          data = linha
          break
        }
        ultimoErro = error
        console.warn(
          `Aviso ao carregar perfil do Supabase (tentativa ${tentativa}/3):`,
          error.message,
        )
        if (tentativa < 3) {
          await new Promise((r) => setTimeout(r, 1200 * tentativa))
        }
      }

      if (ultimoErro && !data) {
        console.warn('Perfil não carregado após 3 tentativas:', ultimoErro.message)
      }

      if (data) {
        const papelCarregado = (data.papel as PapelUsuario) || null
        const perfilCarregadoReal = normalizarPerfil(papelCarregado)
        // Se a conta não for admin real, descarta imediatamente qualquer simulação persistida no storage
        if (perfilCarregadoReal !== 'admin') {
          if (typeof window !== 'undefined') {
            localStorage.removeItem(STORAGE_KEY_PERFIL_SIMULADO)
          }
          setPerfilSimuladoState(null)
        }

        const empresaNome = data.clientes?.nome_fantasia || data.clientes?.razao_social || undefined
        const empresaId = data.cliente_id || data.construtora_id || undefined

        setProfile({
          id: data.id,
          email: data.email || userEmail || '',
          nome: data.nome || (userEmail ? userEmail.split('@')[0] : 'Usuário'),
          papel: papelCarregado,
          clienteId: empresaId,
          clienteNome: empresaNome,
          vinculoTipo: data.vinculo_tipo || (empresaId ? 'cliente' : 'altgruas'),
          obraDesignadaId: data.obra_designada_id || undefined,
          cargoFuncao: data.cargo_funcao || '',
          construtoraId: empresaId,
          construtoraNome: empresaNome,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
          hasProfile: true,
        })
      } else {
        // Conta autenticada sem linha em public.profiles.
        // Padrão seguro estrito: perfil nulo, sem acesso a rotas do app.
        setProfile(null)
      }
    } catch (err) {
      console.warn('Erro ao carregar perfil:', err)
      setProfile(null)
    }
  }, [])

  // Checa se o usuário atual já aceitou a versão vigente dos termos
  const checarTermosUsuario = useCallback(async (userId: string): Promise<boolean> => {
    setVerificandoTermos(true)
    setErroVerificacaoTermos(null)
    try {
      // CORREÇÃO (28/11/2026) — antes, uma falha de rede ao consultar o aceite
      // era tratada como "termos NÃO aceitos" (aceito=false). Com sessão
      // válida, isso exibia a tela de aceite de novo (com botão "Sair da
      // conta" => de volta ao /login) e a falha transitória parecia
      // "sessão deslogada sozinha". Agora a verificação é tentada até 3
      // vezes e, se ainda falhar por rede, o estado fica null/indefinido:
      // a UI mostra o carregando com a mensagem de erro, e NÃO pede aceite
      // nem derruba a sessão.
      const TENTATIVAS_TERMOS = 3
      let res: Awaited<ReturnType<typeof verificarAceiteTermos>> | null = null
      for (let tentativa = 1; tentativa <= TENTATIVAS_TERMOS; tentativa++) {
        res = await verificarAceiteTermos(userId, VERSAO_TERMOS_ATUAL)
        if (!res.error) break
        console.warn(
          `Verificação de aceite de termos falhou (tentativa ${tentativa}/${TENTATIVAS_TERMOS}):`,
          res.error?.message,
        )
        if (tentativa < TENTATIVAS_TERMOS) {
          await new Promise((r) => setTimeout(r, 1200 * tentativa))
        }
      }

      if (res?.error) {
        setErroVerificacaoTermos(
          'Não foi possível verificar a assinatura dos Termos de Uso no servidor. Verifique sua conexão à internet.',
        )
        setTermosAceitos(null)
        return false
      }

      setTermosAceitos(res?.aceito ?? null)
      setTermosAceitosEm(res?.dataAceite || null)
      return Boolean(res?.aceito)
    } catch (err: any) {
      setErroVerificacaoTermos('Falha ao validar Termos de Uso com o servidor AltGruas.')
      setTermosAceitos(null)
      return false
    } finally {
      setVerificandoTermos(false)
    }
  }, [])

  const reverificarTermos = useCallback(async (): Promise<boolean> => {
    if (!user) return false
    return await checarTermosUsuario(user.id)
  }, [user, checarTermosUsuario])

  const aceitarTermos = useCallback(async (): Promise<{
    sucesso: boolean
    error?: string | null
  }> => {
    if (!user) {
      return { sucesso: false, error: 'Sessão de usuário não encontrada.' }
    }
    const res = await registrarAceiteTermosService(user.id, VERSAO_TERMOS_ATUAL)
    if (res.sucesso) {
      setTermosAceitos(true)
      setTermosAceitosEm(res.dataAceite || new Date().toISOString())
      setErroVerificacaoTermos(null)
      return { sucesso: true }
    }
    return { sucesso: false, error: res.error }
  }, [user])

  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfile(user.id, user.email)
    }
  }, [user, fetchProfile])

  useEffect(() => {
    // 1. Ouvinte do estado de auth do Supabase (NUNCA async/await dentro do callback — sync only)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession)
      setUser(newSession?.user ?? null)

      // Se a sessão expirou ou foi encerrada inesperadamente durante o uso
      if (!newSession?.user) {
        setProfile(null)
        setTermosAceitos(null)
        setTermosAceitosEm(null)
        setLoading(false)

        // Se o evento foi SIGNED_OUT e havia uma sessão prévia conhecida no localStorage
        if (event === 'SIGNED_OUT') {
          const wasExplicit = sessionStorage.getItem('altgruas_explicit_signout')
          if (!wasExplicit) {
            // Sessão expirou silenciosamente no Supabase
            sessionStorage.setItem(
              'altgruas_session_expired_message',
              'Sua sessão expirou, entre novamente para continuar.',
            )
            // Dispara evento para fechar modais abertos no DOM imediatamente
            window.dispatchEvent(new CustomEvent('altgruas:session-expired'))
          } else {
            sessionStorage.removeItem('altgruas_explicit_signout')
          }
        }
        return
      }

      // Disparar busca de perfil fora da função síncrona
      Promise.all([
        fetchProfile(newSession.user.id, newSession.user.email),
        checarTermosUsuario(newSession.user.id),
      ]).finally(() => {
        setLoading(false)
      })
    })

    // 2. Leitura inicial da sessão
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession)
      setUser(initialSession?.user ?? null)
      if (initialSession?.user) {
        Promise.all([
          fetchProfile(initialSession.user.id, initialSession.user.email),
          checarTermosUsuario(initialSession.user.id),
        ]).finally(() => {
          setLoading(false)
        })
      } else {
        setProfile(null)
        setTermosAceitos(null)
        setTermosAceitosEm(null)
        setLoading(false)
      }
    })

    // Checa se há algum usuário no sistema
    checkHasAnyUser()

    return () => {
      subscription.unsubscribe()
    }
  }, [fetchProfile, checarTermosUsuario, checkHasAnyUser])

  // Cadastro de usuário
  const signUp = async (
    email: string,
    password: string,
    nome?: string,
    papel: PapelUsuario = 'tecnico_manutencao',
    construtoraId?: string,
  ) => {
    const nomeNormalizado = nome?.trim() || email.split('@')[0]
    const metadata: any = {
      nome: nomeNormalizado,
      papel,
    }
    if (construtoraId) {
      metadata.construtora_id = construtoraId
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: metadata,
        emailRedirectTo: `${window.location.origin}/`,
      },
    })

    if (!error) {
      // Se já obteve sessão imediata (e-mail sem confirmação obrigatória)
      if (data?.session) {
        setSession(data.session)
        setUser(data.user)
        if (data.user) {
          await fetchProfile(data.user.id, data.user.email)
        }
      }
      await checkHasAnyUser()
    }

    return { data, error }
  }

  const signIn = async (email: string, password: string) => {
    const { error, data } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (!error && data?.user) {
      setSession(data.session)
      setUser(data.user)
      await Promise.all([
        fetchProfile(data.user.id, data.user.email),
        checarTermosUsuario(data.user.id),
      ])
      await checkHasAnyUser()
    }
    return { error }
  }

  // Alteração de senha da conta real do usuário logado: valida senha atual via signInWithPassword e atualiza com updateUser
  const changePassword = async (senhaAtual: string, novaSenha: string) => {
    if (!user || !user.email) {
      return { error: new Error('Sessão de usuário não encontrada. Faça login novamente.') }
    }

    if (!senhaAtual) {
      return { error: new Error('Informe a senha atual.') }
    }

    if (!novaSenha || novaSenha.length < 6) {
      return { error: new Error('A nova senha deve ter no mínimo 6 caracteres.') }
    }

    // 1. Reautenticar para validar se a senha atual está correta
    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: senhaAtual,
    })

    if (reauthError) {
      if (
        reauthError.message.includes('Invalid login credentials') ||
        reauthError.message.includes('invalid_grant')
      ) {
        return { error: new Error('A senha atual está incorreta. Verifique e tente novamente.') }
      }
      return { error: new Error(reauthError.message || 'Erro ao validar a senha atual.') }
    }

    // 2. Atualizar a senha da conta real do usuário logado
    const { error: updateError } = await supabase.auth.updateUser({
      password: novaSenha,
    })

    if (updateError) {
      return { error: new Error(updateError.message || 'Erro ao alterar a senha.') }
    }

    return { error: null }
  }

  // Solicitação de redefinição de senha.
  //
  // CORREÇÃO (26/11/2026): antes o redirectTo era `/`, a home. O link do e-mail
  // levava o usuário para a tela inicial JÁ LOGADO — e a senha nunca era
  // trocada. O Supabase devolve `type=recovery` e a pessoa caía no app sem
  // nenhum lugar para digitar a nova senha. Agora o link aponta para
  // /redefinir-senha, que é onde a troca acontece de fato.
  //
  // CORREÇÃO (28/11/2026): quando a pessoa entra pelo domínio próprio
  // (app.altgruas.com.br), o redirectTo usava o origin da própria página e o
  // Supabase NÃO envia o e-mail — origin fora da lista "Redirect URLs" da
  // auth é erro silencioso (o auth até aceita, o provedor de e-mail falha).
  // Quando o origin da página é um dos domínios oficiais, usamos ele mesmo;
  // em qualquer outro caso (ex.: /login aberto em outro endereço), caímos
  // para o domínio oficial fixo, que está autorizado no painel.
  const DOMINIOS_OFICIAIS_APP = ['app.altgruas.com.br', 'prontuario-altgruas-0e7eb.goskip.app']

  const obterOriginAutorizadoReset = (): string => {
    const originPagina = typeof window !== 'undefined' ? window.location.origin : ''
    try {
      const hostPagina = originPagina ? new URL(originPagina).hostname : ''
      if (hostPagina && DOMINIOS_OFICIAIS_APP.includes(hostPagina)) {
        return originPagina
      }
    } catch {
      // origin malformado — cai para o domínio oficial
    }
    return 'https://app.altgruas.com.br'
  }

  const resetPasswordForEmail = async (email: string) => {
    const redirectTo = `${obterOriginAutorizadoReset()}/redefinir-senha`
    console.info('[auth] Solicitando e-mail de redefinição de senha. redirectTo:', redirectTo)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    })
    if (error) {
      console.error('[auth] Falha ao solicitar redefinição de senha:', error)
    }
    return { error }
  }

  // Reenvio de e-mail de confirmação de cadastro
  const resendConfirmationEmail = async (email: string) => {
    const emailLimpo = email.trim().toLowerCase()
    const redirectOrigin = typeof window !== 'undefined' ? window.location.origin : ''

    // Tentar Edge Function primeiro para evitar rate limit client-side
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('admin-create-user', {
        body: {
          action: 'resend',
          email: emailLimpo,
          emailRedirectTo: `${redirectOrigin}/`,
        },
      })
      if (!fnErr && data?.success) {
        return { error: null }
      }
    } catch {
      // continua para o fallback client-side
    }

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: emailLimpo,
      options: {
        emailRedirectTo: `${redirectOrigin}/`,
      },
    })
    return { error }
  }

  const signOut = async () => {
    limparCacheTermos(user?.id)
    setPerfilSimulado(null)
    try {
      sessionStorage.setItem('altgruas_explicit_signout', 'true')
    } catch {
      // ignora se sessionStorage inacessível
    }
    const { error } = await supabase.auth.signOut()
    setProfile(null)
    setUser(null)
    setSession(null)
    setTermosAceitos(null)
    setTermosAceitosEm(null)
    setErroVerificacaoTermos(null)
    // Notifica fechamento de modais
    window.dispatchEvent(new CustomEvent('altgruas:session-expired'))
    return { error }
  }

  // Determinação do perfil efetivo v2: seletor no topo prevalece quando ativo (para admin real), com fallback para perfil real
  const hasProfile = Boolean(profile && profile.papel)
  const perfilReal = normalizarPerfil(profile?.papel)
  const isAdminReal = perfilReal === 'admin'
  const canSimularPerfis = isAdminReal
  // Parceiro comercial de região (papel 'gestor' redefinido): escopado pela
  // carteira de construtoras vinculadas a ele pelo admin.
  const isGestorParceiroReal = perfilReal === 'gestor'
  const regiaoAtuacao = (profile as any)?.regiao_atuacao || null

  // Se a conta não for admin real, qualquer simulação persistida é descartada
  useEffect(() => {
    if (profile && !isAdminReal && perfilSimulado) {
      setPerfilSimulado(null)
    }
  }, [profile, isAdminReal, perfilSimulado, setPerfilSimulado])

  // PERFIL EFETIVO: sessão real quando existe, com RECURSO de pré-visualização
  // em tela (18/11/2026).
  //
  // O defeito original era esse seletor trocar SÓ o rótulo e continuar lendo o
  // perfil do banco como admin. A troca de perfil de verdade agora é feita pelo
  // serviço de simulação (sai do admin, entra no perfil com sessão real). Este
  // estado aqui é apenas a pré-visualização de menu dentro da própria sessão do
  // admin — e por isso NÃO pode valer para nada que dependa da conta.
  const perfilEfetivoId: PerfilId = canSimularPerfis && perfilSimulado ? perfilSimulado : perfilReal
  const perfilSimuladoAtivo = Boolean(
    canSimularPerfis && perfilSimulado && perfilSimulado !== perfilReal,
  )

  // Perfis do Sistema (AltGruas e Cliente)
  const isAdmin = Boolean(hasProfile && perfilEfetivoId === 'admin')
  const isGestor = Boolean(hasProfile && perfilEfetivoId === 'gestor')
  const isTecnicoManutencao = Boolean(hasProfile && perfilEfetivoId === 'tecnico_manutencao')
  const isTecnicoDiagnostico = Boolean(hasProfile && perfilEfetivoId === 'tecnico_diagnostico')
  const isRepresentanteLegal = Boolean(hasProfile && perfilEfetivoId === 'representante_legal')
  const isEngenheiro = Boolean(hasProfile && perfilEfetivoId === 'engenheiro')
  const isTecnicoSeguranca = Boolean(hasProfile && perfilEfetivoId === 'tecnico_seguranca')
  const isMestreObra = Boolean(hasProfile && perfilEfetivoId === 'mestre_obra')
  const isOperador = Boolean(hasProfile && perfilEfetivoId === 'operador')
  const isSinaleiro = Boolean(hasProfile && perfilEfetivoId === 'sinaleiro')
  const isTecnico = isTecnicoManutencao || isTecnicoDiagnostico
  const isConstrutora = isRepresentanteLegal
  const isOperadorOuSinaleiro = isOperador || isSinaleiro
  const isSST = isTecnicoSeguranca

  // Matriz de módulos visíveis no menu conforme Item 4 do prompt
  const definicaoPerfilAtual =
    PERFIS_SISTEMA.find((p) => p.id === perfilEfetivoId) || PERFIS_SISTEMA[0]

  // Lado do sistema derivado da MESMA matriz de perfis (fonte única de verdade).
  // Se não houver perfil autenticado (visitante/deslogado), isLadoCliente é false.
  const isLadoCliente = Boolean(hasProfile && definicaoPerfilAtual.lado === 'cliente')
  const modulosPermitidos = hasProfile ? definicaoPerfilAtual.modulosPermitidos : []

  const canAcessarModulo = useCallback(
    (moduloNome: string): boolean => {
      return modulosPermitidos.includes(moduloNome)
    },
    [modulosPermitidos],
  )

  // Funções Ocultas do Item 5 do prompt
  const canRegistrarServicoEvento = isAdmin || isTecnicoManutencao || isTecnicoDiagnostico
  const canSolicitarCotacao = isAdmin || isRepresentanteLegal
  const canSolicitarAtendimento =
    isAdmin || isRepresentanteLegal || isEngenheiro || isTecnicoSeguranca || isMestreObra
  const canSolicitarServico = isAdmin || isRepresentanteLegal || isEngenheiro
  const canCheckinCheckoutRelatorio = isAdmin || isTecnicoManutencao
  const canCriarGerenciarAlertas = isAdmin || isTecnicoDiagnostico
  const canRegistrarChecklistPreOp =
    isAdmin || isOperador || isSinaleiro || isTecnicoManutencao || isMestreObra
  const canRegistrarDesviosOrientar = isAdmin || isTecnicoSeguranca
  const canValidarAssinarRelatoriosEngenheiro = isAdmin || isEngenheiro
  const canAssinarRecebimentoMestre = isAdmin || isMestreObra
  const canAprovarSolicitacoesUsuariosEmpresa = isAdmin || isRepresentanteLegal
  const canVerTodasSolicitacoesGlobais = isAdmin

  const canManageUsers = isAdmin || isGestor || isRepresentanteLegal
  const canManageFleet = isAdmin || isGestor || isTecnicoManutencao || isTecnicoDiagnostico
  const canRegistrarEventos = canRegistrarServicoEvento || canRegistrarChecklistPreOp
  const canRegistrarOcorrencia = true
  const canRegistrarDesvioPlanoAcao = canRegistrarDesviosOrientar || isAdmin || isEngenheiro
  const canInterromperOperacao =
    isTecnicoSeguranca || isEngenheiro || isOperador || isSinaleiro || isAdmin
  // Matriz NeRo e POPs NeRo são de acesso estrito e exclusivo a administradores (papel 'admin' da AltGruas)
  const canAcessarMatrizPop = isAdmin
  const canAcessarPainelSolicitacoes = modulosPermitidos.includes('Solicitações')
  const canAcessarDocumentosContratos =
    isAdmin ||
    isGestor ||
    modulosPermitidos.includes('Documentos e Contratos') ||
    modulosPermitidos.includes('Central de Documentos')
  const canAcessarMeuPerfilTecnico = modulosPermitidos.includes('Meu Perfil Técnico')
  const canAcessarPortalDocumentos = modulosPermitidos.includes('Documentos & Contrato')
  const isAcessoApenasChecklist = isOperadorOuSinaleiro

  const value = useMemo(
    () => ({
      user,
      session,
      profile,
      hasProfile,
      loading,
      hasAnyUser,
      checkHasAnyUser,
      signUp,
      signIn,
      signOut,
      resetPasswordForEmail,
      resendConfirmationEmail,
      changePassword,
      refreshProfile,
      termosAceitos,
      termosAceitosEm,
      verificandoTermos,
      erroVerificacaoTermos,
      versaoTermosVigente: VERSAO_TERMOS_ATUAL,
      aceitarTermos,
      reverificarTermos,
      perfilReal,
      perfilEfetivoId,
      perfilSimuladoAtivo,
      canSimularPerfis,
      isAdminReal,
      setPerfilSimulado,
      isAdmin,
      isTecnicoManutencao,
      isTecnicoDiagnostico,
      isRepresentanteLegal,
      isEngenheiro,
      isTecnicoSeguranca,
      isMestreObra,
      isOperador,
      isSinaleiro,
      isGestor,
      isGestorParceiroReal,
      regiaoAtuacao,
      isTecnico,
      isConstrutora,
      isOperadorOuSinaleiro,
      isLadoCliente,
      isSST,
      modulosPermitidos,
      canAcessarModulo,
      canRegistrarServicoEvento,
      canSolicitarCotacao,
      canSolicitarAtendimento,
      canSolicitarServico,
      canCheckinCheckoutRelatorio,
      canCriarGerenciarAlertas,
      canRegistrarChecklistPreOp,
      canRegistrarDesviosOrientar,
      canValidarAssinarRelatoriosEngenheiro,
      canAssinarRecebimentoMestre,
      canAprovarSolicitacoesUsuariosEmpresa,
      canVerTodasSolicitacoesGlobais,
      canManageUsers,
      canManageFleet,
      canRegistrarEventos,
      canRegistrarOcorrencia,
      canRegistrarDesvioPlanoAcao,
      canInterromperOperacao,
      canAcessarMatrizPop,
      canAcessarPainelSolicitacoes,
      canAcessarDocumentosContratos,
      canAcessarMeuPerfilTecnico,
      canAcessarPortalDocumentos,
      isAcessoApenasChecklist,
    }),
    [
      user,
      session,
      profile,
      hasProfile,
      loading,
      hasAnyUser,
      checkHasAnyUser,
      refreshProfile,
      perfilReal,
      perfilEfetivoId,
      perfilSimuladoAtivo,
      canSimularPerfis,
      isAdminReal,
      setPerfilSimulado,
      termosAceitos,
      termosAceitosEm,
      verificandoTermos,
      erroVerificacaoTermos,
      aceitarTermos,
      reverificarTermos,
      resetPasswordForEmail,
      resendConfirmationEmail,
      changePassword,
      isAdmin,
      isTecnicoManutencao,
      isTecnicoDiagnostico,
      isRepresentanteLegal,
      isEngenheiro,
      isTecnicoSeguranca,
      isMestreObra,
      isOperador,
      isSinaleiro,
      isGestor,
      isGestorParceiroReal,
      regiaoAtuacao,
      isTecnico,
      isConstrutora,
      isOperadorOuSinaleiro,
      isLadoCliente,
      isSST,
      modulosPermitidos,
      canAcessarModulo,
      canRegistrarServicoEvento,
      canSolicitarCotacao,
      canSolicitarAtendimento,
      canSolicitarServico,
      canCheckinCheckoutRelatorio,
      canCriarGerenciarAlertas,
      canRegistrarChecklistPreOp,
      canRegistrarDesviosOrientar,
      canValidarAssinarRelatoriosEngenheiro,
      canAssinarRecebimentoMestre,
      canAprovarSolicitacoesUsuariosEmpresa,
      canVerTodasSolicitacoesGlobais,
      canManageUsers,
      canManageFleet,
      canRegistrarEventos,
      canRegistrarOcorrencia,
      canRegistrarDesvioPlanoAcao,
      canInterromperOperacao,
      canAcessarMatrizPop,
      canAcessarPainelSolicitacoes,
      canAcessarDocumentosContratos,
      canAcessarMeuPerfilTecnico,
      canAcessarPortalDocumentos,
      isAcessoApenasChecklist,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
