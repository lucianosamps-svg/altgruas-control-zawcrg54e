import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { PerfilId } from '@/data/perfisPermissoesData'
import {
  ONBOARDING_PERFIS,
  FluxoOnboardingPerfil,
  DicaContextualId,
  DICAS_CONTEXTUAIS,
  DefinicaoDicaContextual,
} from '@/data/onboardingData'
import { useAuth } from '@/hooks/use-auth'

const STORAGE_PREFIX_TUTORIAL = 'altgruas_tutorial_visto_'
const STORAGE_PREFIX_DICA = 'altgruas_dica_vista_'

interface OnboardingContextType {
  // Estado do modal de onboarding/tutorial
  tutorialAberto: boolean
  abrirTutorial: (perfilCustom?: PerfilId) => void
  fecharTutorial: () => void
  pularTutorial: () => void
  concluirTutorial: () => void
  telaAtual: number
  proximaTela: () => void
  telaAnterior: () => void
  irParaTela: (idx: number) => void
  fluxoAtivo: FluxoOnboardingPerfil
  // Controle de tutorial visto por perfil
  isTutorialVistoPorPerfil: (perfilId: PerfilId) => boolean
  marcarTutorialComoVisto: (perfilId: PerfilId) => void
  redefinirTutorialPerfil: (perfilId: PerfilId) => void
  // Dicas contextuais (balão laranja #F48024)
  dicaAtiva: DefinicaoDicaContextual | null
  dispararDicaContextual: (dicaId: DicaContextualId) => void
  fecharDicaAtiva: () => void
  isDicaVista: (dicaId: DicaContextualId, perfilId?: PerfilId) => boolean
  redefinirDicasPerfil: (perfilId: PerfilId) => void
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined)

export function useOnboarding() {
  const ctx = useContext(OnboardingContext)
  if (!ctx) {
    throw new Error('useOnboarding deve ser utilizado dentro de um OnboardingProvider')
  }
  return ctx
}

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const { perfilEfetivoId } = useAuth()

  const [tutorialAberto, setTutorialAberto] = useState(false)
  const [telaAtual, setTelaAtual] = useState(0)
  const [perfilTutorialCustom, setPerfilTutorialCustom] = useState<PerfilId | null>(null)
  const [dicaAtiva, setDicaAtiva] = useState<DefinicaoDicaContextual | null>(null)

  // Perfil que está sendo exibido no tutorial (o efetivo ou um escolhido explicitamente)
  const perfilExibicaoId: PerfilId = perfilTutorialCustom || perfilEfetivoId
  const fluxoAtivo = useMemo(() => {
    return ONBOARDING_PERFIS[perfilExibicaoId] || ONBOARDING_PERFIS.operador
  }, [perfilExibicaoId])

  // Helpers de LocalStorage
  const getStorageKeyTutorial = (perfilId: PerfilId) => `${STORAGE_PREFIX_TUTORIAL}${perfilId}`
  const getStorageKeyDica = (dicaId: DicaContextualId, perfilId: PerfilId) =>
    `${STORAGE_PREFIX_DICA}${perfilId}_${dicaId}`

  const isTutorialVistoPorPerfil = useCallback((perfilId: PerfilId): boolean => {
    if (typeof window === 'undefined') return true
    try {
      return localStorage.getItem(getStorageKeyTutorial(perfilId)) === 'true'
    } catch {
      return true
    }
  }, [])

  const marcarTutorialComoVisto = useCallback((perfilId: PerfilId) => {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem(getStorageKeyTutorial(perfilId), 'true')
    } catch (e) {
      console.warn('Erro ao salvar tutorial no localStorage', e)
    }
  }, [])

  const redefinirTutorialPerfil = useCallback((perfilId: PerfilId) => {
    if (typeof window === 'undefined') return
    try {
      localStorage.removeItem(getStorageKeyTutorial(perfilId))
    } catch (e) {
      console.warn('Erro ao remover tutorial no localStorage', e)
    }
  }, [])

  const isDicaVista = useCallback(
    (dicaId: DicaContextualId, perfilId?: PerfilId): boolean => {
      if (typeof window === 'undefined') return true
      const pId = perfilId || perfilEfetivoId
      try {
        return localStorage.getItem(getStorageKeyDica(dicaId, pId)) === 'true'
      } catch {
        return true
      }
    },
    [perfilEfetivoId],
  )

  const marcarDicaVista = useCallback(
    (dicaId: DicaContextualId, perfilId?: PerfilId) => {
      if (typeof window === 'undefined') return
      const pId = perfilId || perfilEfetivoId
      try {
        localStorage.setItem(getStorageKeyDica(dicaId, pId), 'true')
      } catch (e) {
        console.warn('Erro ao salvar dica no localStorage', e)
      }
    },
    [perfilEfetivoId],
  )

  const redefinirDicasPerfil = useCallback((perfilId: PerfilId) => {
    if (typeof window === 'undefined') return
    try {
      const keysToRemove: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.startsWith(`${STORAGE_PREFIX_DICA}${perfilId}_`)) {
          keysToRemove.push(key)
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k))
    } catch (e) {
      console.warn('Erro ao limpar dicas', e)
    }
  }, [])

  // Dispara o onboarding automaticamente na PRIMEIRA entrada de cada perfil
  useEffect(() => {
    if (!perfilEfetivoId) return
    const jaViu = isTutorialVistoPorPerfil(perfilEfetivoId)
    if (!jaViu) {
      // Abre o tutorial para o novo perfil
      setPerfilTutorialCustom(null)
      setTelaAtual(0)
      setTutorialAberto(true)
    }
  }, [perfilEfetivoId, isTutorialVistoPorPerfil])

  // Abertura manual do tutorial (via menu ou botão '?')
  const abrirTutorial = useCallback((perfilCustom?: PerfilId) => {
    if (perfilCustom) {
      setPerfilTutorialCustom(perfilCustom)
    } else {
      setPerfilTutorialCustom(null)
    }
    setTelaAtual(0)
    setTutorialAberto(true)
  }, [])

  const fecharTutorial = useCallback(() => {
    setTutorialAberto(false)
    setPerfilTutorialCustom(null)
  }, [])

  const pularTutorial = useCallback(() => {
    marcarTutorialComoVisto(perfilExibicaoId)
    setTutorialAberto(false)
    setPerfilTutorialCustom(null)
  }, [marcarTutorialComoVisto, perfilExibicaoId])

  const concluirTutorial = useCallback(() => {
    marcarTutorialComoVisto(perfilExibicaoId)
    setTutorialAberto(false)
    setPerfilTutorialCustom(null)
  }, [marcarTutorialComoVisto, perfilExibicaoId])

  const proximaTela = useCallback(() => {
    setTelaAtual((prev) => {
      if (prev < fluxoAtivo.telas.length - 1) {
        return prev + 1
      }
      concluirTutorial()
      return prev
    })
  }, [fluxoAtivo.telas.length, concluirTutorial])

  const telaAnterior = useCallback(() => {
    setTelaAtual((prev) => Math.max(0, prev - 1))
  }, [])

  const irParaTela = useCallback((idx: number) => {
    setTelaAtual(idx)
  }, [])

  // Dica contextual: dispara apenas se ainda não foi vista para o perfil ativo
  const dispararDicaContextual = useCallback(
    (dicaId: DicaContextualId) => {
      if (isDicaVista(dicaId, perfilEfetivoId)) {
        return
      }
      const def = DICAS_CONTEXTUAIS[dicaId]
      if (def) {
        setDicaAtiva(def)
        marcarDicaVista(dicaId, perfilEfetivoId)
      }
    },
    [isDicaVista, marcarDicaVista, perfilEfetivoId],
  )

  const fecharDicaAtiva = useCallback(() => {
    setDicaAtiva(null)
  }, [])

  const value = useMemo(
    () => ({
      tutorialAberto,
      abrirTutorial,
      fecharTutorial,
      pularTutorial,
      concluirTutorial,
      telaAtual,
      proximaTela,
      telaAnterior,
      irParaTela,
      fluxoAtivo,
      isTutorialVistoPorPerfil,
      marcarTutorialComoVisto,
      redefinirTutorialPerfil,
      dicaAtiva,
      dispararDicaContextual,
      fecharDicaAtiva,
      isDicaVista,
      redefinirDicasPerfil,
    }),
    [
      tutorialAberto,
      abrirTutorial,
      fecharTutorial,
      pularTutorial,
      concluirTutorial,
      telaAtual,
      proximaTela,
      telaAnterior,
      irParaTela,
      fluxoAtivo,
      isTutorialVistoPorPerfil,
      marcarTutorialComoVisto,
      redefinirTutorialPerfil,
      dicaAtiva,
      dispararDicaContextual,
      fecharDicaAtiva,
      isDicaVista,
      redefinirDicasPerfil,
    ],
  )

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>
}
