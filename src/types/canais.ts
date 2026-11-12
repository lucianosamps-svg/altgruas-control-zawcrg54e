// Tipos do canal comercial (território do gestor).
//
// Três tipos de canal, com regra de dinheiro DIFERENTE:
//   proprio    -> SC / Fator 4. Dona do app. Receita cheia, sem repasse.
//   gestor     -> parceiro comissionado. Ivan (SP) 50/50; Rodrigo (RJ/MG),
//                 Moisés (RS), Brum (MS) 40% da recorrente do território.
//   whitelabel -> Tec-Grua (GO/DF/TO). Mensalidade fixa; a receita das
//                 construtoras é 100% dela. NÃO existe comissão aqui.
//
// O percentual vive no banco (profiles.percentual_comissao), nunca no código:
// o 50/50 do Ivan é exceção e não pode virar constante.

export type CanalTipo = 'proprio' | 'gestor' | 'whitelabel'

export const CANAL_LABEL: Record<CanalTipo, string> = {
  proprio: 'Operação própria',
  gestor: 'Gestor comissionado',
  whitelabel: 'White label',
}

export const CANAL_DESCRICAO: Record<CanalTipo, string> = {
  proprio: 'Receita cheia. Sem repasse.',
  gestor: 'Recebe percentual da recorrente do território.',
  whitelabel: 'Mensalidade fixa. Receita da construtora é do gestor.',
}

export interface CanalResumo {
  profileId: string
  nome: string
  email: string
  canalTipo: CanalTipo
  regiaoAtuacao: string
  ufsAtuacao: string[]
  percentualComissao: number
  construtoras: number
  mrrTerritorio: number
  repasseMensal: number
}

export interface ClienteCarteira {
  clienteId: string
  razaoSocial: string
  nomeFantasia: string | null
  uf: string | null
  statusComercial: string
  valorMensalServico: number
  gestorParceiroId: string | null
  gestorNome: string | null
  gestorRegiao: string | null
  gestorPercentual: number
  repasseCliente: number
}

/** Rótulo curto do território, como aparece no selo do perfil. */
export const rotuloTerritorio = (canal?: Partial<CanalResumo> | null): string => {
  if (!canal) return ''
  if (canal.regiaoAtuacao) return canal.regiaoAtuacao
  if (canal.ufsAtuacao?.length) return canal.ufsAtuacao.join('/')
  return ''
}

/**
 * Texto do selo exibido ao lado do nome do usuário.
 * Ex.: "Gestor · SP", "White label · GO/DF/TO". Vazio para operação própria.
 */
export const seloTerritorio = (canal?: Partial<CanalResumo> | null): string => {
  if (!canal) return ''
  const t = rotuloTerritorio(canal)
  if (!t) return ''
  if (canal.canalTipo === 'gestor') return `Gestor · ${t}`
  if (canal.canalTipo === 'whitelabel') return `White label · ${t}`
  return ''
}

export const formatarMoeda = (valor: number): string =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor || 0)
