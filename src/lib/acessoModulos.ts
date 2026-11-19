import { PerfilId, PERFIS_SISTEMA } from '@/data/perfisPermissoesData'

// ============================================================================
// ACESSO A MÓDULOS — fonte ÚNICA de verdade (regra do Samps, 18/11/2026)
// ============================================================================
//
// REGRA DE OURO: a aba NUNCA some do menu. Todo módulo do sistema tem sempre
// exatamente um dos três estados, para qualquer perfil:
//
//   1. funcional   → abre a página normalmente
//   2. sem_acesso  → abre a mensagem "seu perfil não tem acesso a esta função"
//   3. upgrade     → abre a mensagem "faça o upgrade da sua conta"
//
// O que muda por perfil é APENAS o estado da aba — nunca a existência dela.
// Esconder a aba foi o defeito original: o gestor não via "Cadastros" e
// parecia que o app estava quebrado.
//
// A matriz por perfil continua em `PERFIS_SISTEMA[].modulosPermitidos`
// (src/data/perfisPermissoesData.ts). Aqui só traduzimos essa matriz em estado.
// Instituto único, sem exceção escondida no meio do código.
// ----------------------------------------------------------------------------

export type EstadoModulo = 'funcional' | 'sem_acesso' | 'upgrade'

// Módulos que exigem plano/licença paga. VAZIO de propósito: o Samps ainda não
// definiu quais módulos são exclusivos de plano. Enquanto estiver vazio, nenhum
// módulo aparece como "faça o upgrade" — errado seria bloquear por engano.
// Quando ele passar a lista, basta acrescentar o nome do módulo aqui.
export const MODULOS_EXIGEM_UPGRADE: string[] = []

// Ações de navegação, não módulos de negócio: valem para qualquer perfil.
const MODULOS_LIVRES = ['VerCapa']

export function estadoDoModulo(
  modulo: string,
  perfil: PerfilId | null | undefined,
  opcoes?: { assinaturaAtiva?: boolean },
): EstadoModulo {
  if (!perfil) return 'sem_acesso'
  if (MODULOS_LIVRES.includes(modulo)) return 'funcional'

  const definicao = PERFIS_SISTEMA.find((p) => p.id === perfil)
  if (!definicao) return 'sem_acesso'

  if (definicao.modulosPermitidos.includes(modulo)) return 'funcional'

  // Fora da matriz: é upgrade se o módulo for de plano e a conta não tiver
  // assinatura ativa; caso contrário é falta de acesso ao perfil.
  if (MODULOS_EXIGEM_UPGRADE.includes(modulo) && opcoes?.assinaturaAtiva !== true) {
    return 'upgrade'
  }

  return 'sem_acesso'
}

/** Todos os módulos do sistema, na ordem da matriz do admin (referência). */
export function todosOsModulos(): string[] {
  const admin = PERFIS_SISTEMA.find((p) => p.id === 'admin')
  return admin ? [...admin.modulosPermitidos] : []
}

/** Módulos que o perfil acessa hoje (útil para relatórios e testes). */
export function modulosFuncionais(perfil: PerfilId | null | undefined): string[] {
  if (!perfil) return []
  const definicao = PERFIS_SISTEMA.find((p) => p.id === perfil)
  return definicao ? [...definicao.modulosPermitidos] : []
}
