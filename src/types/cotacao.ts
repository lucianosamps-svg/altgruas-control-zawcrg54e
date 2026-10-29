/**
 * Especificação técnica da cotação comercial (wizard de orçamento do portal).
 *
 * Trazida do projeto "Portal de Orçamentos e Propostas" e adaptada ao modelo do
 * AltGruas Control. É gravada em `solicitacoes_servico.especificacao_tecnica`
 * (JSONB) e é o que permite ao comercial montar a proposta sem pedir tudo de
 * novo ao cliente.
 *
 * IMPORTANTE: as capacidades ficam em TONELADAS (mesma unidade das regras de
 * amarração em src/utils/gruaRules.ts). A interface converte para kg.
 */

export type EquipamentoCotacao = 'grua' | 'elevador'

/** Modelo estrutural da grua, alinhado aos tipos de equipamento do prontuário. */
export type ModeloEstruturalGrua = 'ascensional' | 'fixa_externa'

export type CabineElevador = 'simples' | 'dupla'

/** Categoria de segurança do elevador conforme NR-18. */
export type CategoriaSegurancaElevador = 'CAT 3' | 'CAT 4'

export interface EspecificacaoGrua {
  /** 'ascensional' (interna ao poço/vãos) ou 'fixa_externa' (base chumbada/chassi). */
  modeloEstrutural: ModeloEstruturalGrua
  /** Alcance da lança em metros. */
  lancaM: number
  /** Capacidade na ponta, em toneladas. */
  pontaT: number
  /** Capacidade total/máxima, em toneladas. */
  capacidadeTotalT: number
  /** Altura de elevação sob o moitão, em metros. */
  alturaElevacaoM: number
  /** Marca do equipamento de referência (opcional — cliente pode não saber). */
  marcaReferencia?: string
  /** Modelo do equipamento de referência (opcional). */
  modeloReferencia?: string
}

export interface EspecificacaoElevador {
  cabine: CabineElevador
  /** Capacidade de carga em kg (1.500 ou 2.000). */
  capacidadeKg: number
  /** Metragem da torre, em metros. */
  torreM: number
  /** Número de paradas previstas. */
  paradas: number
  categoriaSeguranca: CategoriaSegurancaElevador
  marcaReferencia?: string
  modeloReferencia?: string
}

/** Serviços que o cliente sinaliza querer junto do equipamento. */
export interface ServicosCotacao {
  montagemDesmontagem: boolean
  ascensaoProgramada: boolean
  preventivaMensal: boolean
  corretivaSobDemanda: boolean
}

/** Opcionais de equipamento assinalados no wizard. */
export interface OpcionaisCotacao {
  base: boolean
  cabine: boolean
  controleRemoto: boolean
  controleReserva: boolean
  iluminacao: boolean
  suporteMarca: boolean
}

export interface EspecificacaoTecnicaCotacao {
  equipamento: EquipamentoCotacao
  grua?: EspecificacaoGrua
  elevador?: EspecificacaoElevador
  servicos?: ServicosCotacao
  opcionais?: OpcionaisCotacao
  /** O cliente pediu simulação de financiamento bancário. */
  financiamento?: boolean
  /** Resumo legível gerado no fechamento do wizard (para e-mail, PDF e leitura rápida). */
  resumo?: string
}

/** Rótulos de exibição — usados nas telas de solicitação (portal e interna). */
export const MODELO_ESTRUTURAL_GRUA_LABEL: Record<ModeloEstruturalGrua, string> = {
  ascensional: 'Grua ascensional (interna ao poço/vãos)',
  fixa_externa: 'Grua fixa externa (base chumbada/chassi)',
}

export const CABINE_ELEVADOR_LABEL: Record<CabineElevador, string> = {
  simples: 'Cabine simples',
  dupla: 'Cabine dupla',
}

/**
 * Converte uma especificação em pares rótulo/valor prontos para exibição.
 * A ordem é a mesma do wizard, para o comercial ler como o cliente preencheu.
 */
export function descreverEspecificacaoTecnica(
  esp?: EspecificacaoTecnicaCotacao | null,
): Array<{ rotulo: string; valor: string }> {
  if (!esp) return []
  const linhas: Array<{ rotulo: string; valor: string }> = []

  if (esp.equipamento === 'grua' && esp.grua) {
    const g = esp.grua
    linhas.push({ rotulo: 'Equipamento', valor: 'Grua de torre' })
    linhas.push({
      rotulo: 'Modelo estrutural',
      valor: MODELO_ESTRUTURAL_GRUA_LABEL[g.modeloEstrutural],
    })
    linhas.push({ rotulo: 'Alcance da lança', valor: `${g.lancaM} m` })
    linhas.push({
      rotulo: 'Capacidade na ponta',
      valor: `${Math.round(g.pontaT * 1000).toLocaleString('pt-BR')} kg`,
    })
    linhas.push({
      rotulo: 'Capacidade total',
      valor: `${Math.round(g.capacidadeTotalT * 1000).toLocaleString('pt-BR')} kg`,
    })
    linhas.push({ rotulo: 'Altura de elevação', valor: `${g.alturaElevacaoM} m (sob moitão)` })
    if (g.marcaReferencia || g.modeloReferencia) {
      linhas.push({
        rotulo: 'Referência do cliente',
        valor: [g.marcaReferencia, g.modeloReferencia].filter(Boolean).join(' '),
      })
    }
  }

  if (esp.equipamento === 'elevador' && esp.elevador) {
    const e = esp.elevador
    linhas.push({ rotulo: 'Equipamento', valor: 'Elevador de cremalheira' })
    linhas.push({ rotulo: 'Cabine', valor: CABINE_ELEVADOR_LABEL[e.cabine] })
    linhas.push({
      rotulo: 'Capacidade de carga',
      valor: `${e.capacidadeKg.toLocaleString('pt-BR')} kg`,
    })
    linhas.push({ rotulo: 'Metragem da torre', valor: `${e.torreM} m` })
    linhas.push({ rotulo: 'Paradas previstas', valor: String(e.paradas) })
    linhas.push({ rotulo: 'Categoria de segurança', valor: e.categoriaSeguranca })
    if (e.marcaReferencia || e.modeloReferencia) {
      linhas.push({
        rotulo: 'Referência do cliente',
        valor: [e.marcaReferencia, e.modeloReferencia].filter(Boolean).join(' '),
      })
    }
  }

  if (esp.servicos) {
    const s = esp.servicos
    const marcados = [
      s.montagemDesmontagem && 'Montagem e desmontagem',
      s.ascensaoProgramada && 'Ascensão programada',
      s.preventivaMensal && 'Preventiva mensal',
      s.corretivaSobDemanda && 'Corretiva sob demanda',
    ].filter(Boolean) as string[]
    linhas.push({
      rotulo: 'Serviços desejados',
      valor: marcados.length > 0 ? marcados.join(' · ') : 'Nenhum serviço assinalado',
    })
  }

  if (esp.opcionais) {
    const o = esp.opcionais
    const marcados = [
      o.base && 'Base',
      o.cabine && 'Cabine',
      o.controleRemoto && 'Controle remoto',
      o.controleReserva && 'Controle reserva',
      o.iluminacao && 'Iluminação',
      o.suporteMarca && 'Suporte de marca',
    ].filter(Boolean) as string[]
    linhas.push({
      rotulo: 'Opcionais',
      valor: marcados.length > 0 ? marcados.join(' · ') : 'Nenhum opcional',
    })
  }

  if (esp.financiamento) {
    linhas.push({ rotulo: 'Financiamento', valor: 'Cliente pediu simulação bancária' })
  }

  return linhas
}
