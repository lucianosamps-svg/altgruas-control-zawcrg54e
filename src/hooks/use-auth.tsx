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

interface AuthContextType {
  user: User | null
  session: Session | null
  profile: PerfilUsuario | null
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
  // Helpers de permissão
  isAdmin: boolean
  isGestor: boolean
  isTecnico: boolean
  isTecnicoManutencao: boolean
  isTecnicoDiagnostico: boolean
  isConstrutora: boolean
  isOperador: boolean
  isSinaleiro: boolean
  isSST: boolean
  canManageUsers: boolean
  canManageFleet: boolean // Criar/editar obras, equipamentos, configs de alerta
  canRegistrarEventos: boolean // Admin, gestor, técnico de manutenção, operador, sinaleiro ou SST
  canRegistrarChecklistPreOp: boolean // Operador, sinaleiro, técnico manutenção, gestor, admin
  canRegistrarOcorrencia: boolean // Operador, sinaleiro, SST, técnico manutenção, gestor, admin
  canRegistrarDesvioPlanoAcao: boolean // SST, técnico manutenção, gestor, admin
  canInterromperOperacao: boolean // SST, operador, sinaleiro, técnico manutenção, gestor, admin
  canAcessarMatrizPop: boolean // Admin, gestor, técnico de diagnóstico e SST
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
  const fetchProfile = useCallback(
    async (userId: string, userEmail?: string, userMetadata?: any) => {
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
            papel: (data.papel as PapelUsuario) || 'tecnico_manutencao',
            construtoraId: data.construtora_id || undefined,
            construtoraNome,
            createdAt: data.created_at,
            updatedAt: data.updated_at,
          })
        } else {
          // Fallback transitório enquanto a trigger grava
          const fallbackNome =
            userMetadata?.nome || (userEmail ? userEmail.split('@')[0] : 'Usuário')
          const fallbackPapel = (userMetadata?.papel as PapelUsuario) || 'tecnico_manutencao'
          const fallbackCid = userMetadata?.construtora_id || undefined
          setProfile({
            id: userId,
            email: userEmail || '',
            nome: fallbackNome,
            papel: fallbackPapel,
            construtoraId: fallbackCid,
          })
        }
      } catch (err) {
        console.warn('Erro ao carregar perfil:', err)
      }
    },
    [],
  )

  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfile(user.id, user.email, user.user_metadata)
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
        fetchProfile(
          newSession.user.id,
          newSession.user.email,
          newSession.user.user_metadata,
        ).finally(() => {
          setLoading(false)
        })
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    // 2. Leitura inicial da sessão
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession)
      setUser(initialSession?.user ?? null)
      if (initialSession?.user) {
        fetchProfile(
          initialSession.user.id,
          initialSession.user.email,
          initialSession.user.user_metadata,
        ).finally(() => {
          setLoading(false)
        })
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    // Checa se há algum usuário no sistema
    checkHasAnyUser()

    return () => {
      subscription.unsubscribe()
    }
  }, [fetchProfile, checkHasAnyUser])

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
          await fetchProfile(data.user.id, data.user.email, data.user.user_metadata)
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
      await fetchProfile(data.user.id, data.user.email, data.user.user_metadata)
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
    const { error } = await supabase.auth.signOut()
    setProfile(null)
    setUser(null)
    setSession(null)
    return { error }
  }

  // Helpers de permissão derivados
  const role = profile?.papel || 'tecnico_manutencao'
  const isAdmin = role === 'admin'
  const isGestor = role === 'gestor'
  const isTecnicoManutencao = role === 'tecnico_manutencao' || role === 'tecnico'
  const isTecnicoDiagnostico = role === 'tecnico_diagnostico'
  const isTecnico = isTecnicoManutencao || isTecnicoDiagnostico
  const isConstrutora = role === 'construtora'
  const isOperador = role === 'operador'
  const isSinaleiro = role === 'sinaleiro'
  const isSST = role === 'sst'
  const canManageUsers = isAdmin
  const canManageFleet = isAdmin || isGestor

  // Permissões granulares NeRo:
  // - Checklist pré-operação: admin, gestor, tecnico_manutencao, operador, sinaleiro
  const canRegistrarChecklistPreOp =
    isAdmin || isGestor || isTecnicoManutencao || isOperador || isSinaleiro

  // - Ocorrência/anomalia: admin, gestor, tecnico_manutencao, operador, sinaleiro, sst
  const canRegistrarOcorrencia =
    isAdmin || isGestor || isTecnicoManutencao || isOperador || isSinaleiro || isSST

  // - Desvio/plano de ação: admin, gestor, tecnico_manutencao, sst
  const canRegistrarDesvioPlanoAcao = isAdmin || isGestor || isTecnicoManutencao || isSST

  // - Interromper operação (durante ocorrência ou desvio): admin, gestor, tecnico_manutencao, operador, sinaleiro, sst
  const canInterromperOperacao =
    isAdmin || isGestor || isTecnicoManutencao || isOperador || isSinaleiro || isSST

  // Pode registrar pelo menos um tipo de evento no sistema
  const canRegistrarEventos =
    isAdmin || isGestor || isTecnicoManutencao || isOperador || isSinaleiro || isSST

  // Matriz 56 POPs NeRo: admin, gestor, tecnico_diagnostico e SST (SST audita e acompanha os riscos)
  const canAcessarMatrizPop = isAdmin || isGestor || isTecnicoDiagnostico || isSST

  const value = useMemo(
    () => ({
      user,
      session,
      profile,
      loading,
      hasAnyUser,
      checkHasAnyUser,
      signUp,
      signIn,
      signOut,
      resetPasswordForEmail,
      resendConfirmationEmail,
      refreshProfile,
      isAdmin,
      isGestor,
      isTecnico,
      isTecnicoManutencao,
      isTecnicoDiagnostico,
      isConstrutora,
      isOperador,
      isSinaleiro,
      isSST,
      canManageUsers,
      canManageFleet,
      canRegistrarEventos,
      canRegistrarChecklistPreOp,
      canRegistrarOcorrencia,
      canRegistrarDesvioPlanoAcao,
      canInterromperOperacao,
      canAcessarMatrizPop,
    }),
    [
      user,
      session,
      profile,
      loading,
      hasAnyUser,
      checkHasAnyUser,
      refreshProfile,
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
      isSST,
      canManageUsers,
      canManageFleet,
      canRegistrarEventos,
      canRegistrarChecklistPreOp,
      canRegistrarOcorrencia,
      canRegistrarDesvioPlanoAcao,
      canInterromperOperacao,
      canAcessarMatrizPop,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
