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
import {
  verificarAceiteTermos,
  registrarAceiteTermos as registrarAceiteTermosService,
  limparCacheTermos,
} from '@/services/termosService'
import { VERSAO_TERMOS_ATUAL } from '@/data/termosUsoData'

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
  refreshProfile: () => Promise<void>
  // Controle de aceite de Termos de Uso & Confidencialidade
  termosAceitos: boolean | null
  termosAceitosEm: string | null
  verificandoTermos: boolean
  erroVerificacaoTermos: string | null
  versaoTermosVigente: string
  aceitarTermos: () => Promise<{ sucesso: boolean; error?: string | null }>
  reverificarTermos: () => Promise<boolean>
  // Helpers de permissão
  isAdmin: boolean
  isGestor: boolean
  isTecnico: boolean
  isTecnicoManutencao: boolean
  isTecnicoDiagnostico: boolean
  isConstrutora: boolean
  isOperador: boolean
  isSinaleiro: boolean
  isOperadorOuSinaleiro: boolean
  isSST: boolean
  canManageUsers: boolean
  canManageFleet: boolean // Criar/editar obras, equipamentos, configs de alerta
  canRegistrarEventos: boolean // Admin, gestor, técnico de manutenção, operador, sinaleiro ou SST
  canRegistrarChecklistPreOp: boolean // Operador, sinaleiro, técnico manutenção, gestor, admin
  canRegistrarOcorrencia: boolean // Operador, sinaleiro, SST, técnico manutenção, gestor, admin
  canRegistrarDesvioPlanoAcao: boolean // SST, técnico manutenção, gestor, admin
  canInterromperOperacao: boolean // SST, operador, sinaleiro, técnico manutenção, gestor, admin
  canAcessarMatrizPop: boolean // Admin, gestor, técnico de diagnóstico e SST
  canAcessarPainelSolicitacoes: boolean // hasProfile && !isOperadorOuSinaleiro
  isAcessoApenasChecklist: boolean // isOperadorOuSinaleiro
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
      const { data, error } = await client
        .from('profiles')
        .select('*, construtoras(id, nome)')
        .eq('id', userId)
        .maybeSingle()

      if (error) {
        console.warn('Aviso ao carregar perfil do Supabase:', error.message)
      }

      if (data) {
        const construtoraNome = data.construtoras?.nome || undefined
        setProfile({
          id: data.id,
          email: data.email || userEmail || '',
          nome: data.nome || (userEmail ? userEmail.split('@')[0] : 'Usuário'),
          papel: (data.papel as PapelUsuario) || null,
          construtoraId: data.construtora_id || undefined,
          construtoraNome,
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
      const res = await verificarAceiteTermos(userId, VERSAO_TERMOS_ATUAL)
      if (res.error) {
        setErroVerificacaoTermos(
          'Não foi possível verificar a assinatura dos Termos de Uso no servidor. Verifique sua conexão à internet.',
        )
        setTermosAceitos(false)
        return false
      }
      setTermosAceitos(res.aceito)
      setTermosAceitosEm(res.dataAceite || null)
      return res.aceito
    } catch (err: any) {
      setErroVerificacaoTermos('Falha ao validar Termos de Uso com o servidor AltGruas.')
      setTermosAceitos(false)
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
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setUser(newSession?.user ?? null)
      if (newSession?.user) {
        // Disparar busca de perfil fora da função síncrona
        Promise.all([
          fetchProfile(newSession.user.id, newSession.user.email),
          checarTermosUsuario(newSession.user.id),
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

  // Solicitação de redefinição de senha com redirect para a origem atual
  const resetPasswordForEmail = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/`,
    })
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
    const { error } = await supabase.auth.signOut()
    setProfile(null)
    setUser(null)
    setSession(null)
    setTermosAceitos(null)
    setTermosAceitosEm(null)
    setErroVerificacaoTermos(null)
    return { error }
  }

  // Helpers de permissão derivados
  // PADRÃO SEGURO: se profile for null ou não tiver papel, NENHUMA permissão é concedida (acesso a NADA).
  const hasProfile = Boolean(profile && profile.papel)
  const role = profile?.papel || null

  const isAdmin = hasProfile && role === 'admin'
  const isGestor = hasProfile && role === 'gestor'
  const isTecnicoManutencao = hasProfile && (role === 'tecnico_manutencao' || role === 'tecnico')
  const isTecnicoDiagnostico = hasProfile && role === 'tecnico_diagnostico'
  const isTecnico = isTecnicoManutencao || isTecnicoDiagnostico
  const isConstrutora = hasProfile && role === 'construtora'
  const isOperador = hasProfile && role === 'operador'
  const isSinaleiro = hasProfile && role === 'sinaleiro'
  const isOperadorOuSinaleiro = isOperador || isSinaleiro
  const isSST = hasProfile && role === 'sst'
  const canManageUsers = isAdmin
  const canManageFleet = isAdmin || isGestor

  // Permissões específicas de painel e checklist (regra do usuário):
  // "Sinaleiro e operador acessam ao canteiro de obras ao equipamento, não acessa matriz POP nem POP,
  // apenas checklist diário, não acessa painel de solicitação, mas pode fazer solicitação."
  const canAcessarPainelSolicitacoes = hasProfile && !isOperadorOuSinaleiro
  const isAcessoApenasChecklist = isOperadorOuSinaleiro

  // Permissões granulares NeRo:
  // - Checklist pré-operação: admin, gestor, tecnico_manutencao, operador, sinaleiro
  const canRegistrarChecklistPreOp =
    hasProfile && (isAdmin || isGestor || isTecnicoManutencao || isOperador || isSinaleiro)

  // - Ocorrência/anomalia: admin, gestor, tecnico_manutencao, operador, sinaleiro, sst
  const canRegistrarOcorrencia =
    hasProfile && (isAdmin || isGestor || isTecnicoManutencao || isOperador || isSinaleiro || isSST)

  // - Desvio/plano de ação: admin, gestor, tecnico_manutencao, sst
  const canRegistrarDesvioPlanoAcao =
    hasProfile && (isAdmin || isGestor || isTecnicoManutencao || isSST)

  // - Interromper operação (durante ocorrência ou desvio): admin, gestor, tecnico_manutencao, operador, sinaleiro, sst
  const canInterromperOperacao =
    hasProfile && (isAdmin || isGestor || isTecnicoManutencao || isOperador || isSinaleiro || isSST)

  // Pode registrar pelo menos um tipo de evento no sistema
  const canRegistrarEventos =
    hasProfile && (isAdmin || isGestor || isTecnicoManutencao || isOperador || isSinaleiro || isSST)

  // Matriz 56 POPs NeRo: admin, gestor, tecnico_diagnostico e SST (SST audita e acompanha os riscos)
  const canAcessarMatrizPop = hasProfile && (isAdmin || isGestor || isTecnicoDiagnostico || isSST)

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
      refreshProfile,
      termosAceitos,
      termosAceitosEm,
      verificandoTermos,
      erroVerificacaoTermos,
      versaoTermosVigente: VERSAO_TERMOS_ATUAL,
      aceitarTermos,
      reverificarTermos,
      isAdmin,
      isGestor,
      isTecnico,
      isTecnicoManutencao,
      isTecnicoDiagnostico,
      isConstrutora,
      isOperador,
      isSinaleiro,
      isOperadorOuSinaleiro,
      isSST,
      canManageUsers,
      canManageFleet,
      canRegistrarEventos,
      canRegistrarChecklistPreOp,
      canRegistrarOcorrencia,
      canRegistrarDesvioPlanoAcao,
      canInterromperOperacao,
      canAcessarMatrizPop,
      canAcessarPainelSolicitacoes,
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
      termosAceitos,
      termosAceitosEm,
      verificandoTermos,
      erroVerificacaoTermos,
      aceitarTermos,
      reverificarTermos,
      resetPasswordForEmail,
      resendConfirmationEmail,
      isAdmin,
      isGestor,
      isTecnico,
      isTecnicoManutencao,
      isTecnicoDiagnostico,
      isConstrutora,
      isOperador,
      isSinaleiro,
      isOperadorOuSinaleiro,
      isSST,
      canManageUsers,
      canManageFleet,
      canRegistrarEventos,
      canRegistrarChecklistPreOp,
      canRegistrarOcorrencia,
      canRegistrarDesvioPlanoAcao,
      canInterromperOperacao,
      canAcessarMatrizPop,
      canAcessarPainelSolicitacoes,
      isAcessoApenasChecklist,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
