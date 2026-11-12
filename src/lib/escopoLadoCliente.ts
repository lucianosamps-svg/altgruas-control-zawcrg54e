// Escopo de acesso (v3)
//
// Regra: o papel 'representante_legal' (lado construtora) só pode ver os dados
// da própria construtora — obras, equipamentos, eventos, documentos,
// solicitações e a própria empresa na listagem de clientes. Sem construtora
// vinculada, as listas ficam VAZIAS (nunca exibimos dados de terceiros).
//
// Regra NOVA (parceiro comercial): o papel 'gestor' NÃO é mais equipe interna
// da AltGruas. Ele é um PARCEIRO COMERCIAL DE REGIÃO que vende o app para
// construtoras e recebe 40% de comissão. Ele vê SOMENTE a carteira dele — as
// construtoras vinculadas a ele pelo admin (clientes.gestor_parceiro_id).
// Gestor sem carteira não vê dado de cliente nenhum.
//
// Importante: o escopo considera o papel REAL do usuário (perfilReal), não o
// perfil efetivo do seletor. Assim, quando o admin simula o perfil
// "representante legal" ou "gestor" para testes, ele continua vendo tudo.
//
// v2/v3 (fail-safe): a decisão de escopar NÃO depende de reconhecer
// exatamente o papel. Só é 'interno' quem está explicitamente na lista de
// perfis AltGruas (admin e equipe técnica). Engenheiro também mantém visão
// ampla (funções de validação que a matriz atribui a ele hoje). Qualquer outro
// papel — incluindo desconhecidos, nulos ou variantes — é escopado: o pior
// caso é uma lista vazia, nunca "todas as obras do sistema".
import type {
  Construtora,
  Documento,
  Equipamento,
  Evento,
  Obra,
  SolicitacaoServico,
} from '@/types/prontuario'
import type { PerfilId } from '@/data/perfisPermissoesData'

export type TipoEscopoCliente = 'interno' | 'escopado'

export interface EscopoCliente {
  tipo: TipoEscopoCliente
  /** Construtora (cliente) vinculada ao representante legal, quando houver. */
  construtoraId: string | null
  /** Usuário autenticado (para solicitações criadas por ele mesmo). */
  usuarioId: string | null
  /**
   * Carteira do gestor parceiro: ids das construtoras vinculadas a ele.
   * Preenchido só quando o papel real é 'gestor' (parceiro comercial).
   */
  carteiraGestorIds: string[]
}

/** Perfis internos AltGruas com visão global (lado AltGruas). */
const PERFIS_INTERNOS: PerfilId[] = ['admin', 'tecnico_manutencao', 'tecnico_diagnostico']

/** Percentual de comissão do parceiro comercial sobre o valor mensal do serviço. */
export const PERCENTUAL_COMISSAO_GESTOR = 0.4

/**
 * Define se o usuário logado tem visão interna (AltGruas) ou escopada (cliente
 * / parceiro comercial).
 */
export function construirEscopoCliente(
  perfilReal?: PerfilId | null,
  empresaVinculadaId?: string | null,
  usuarioId?: string | null,
  carteiraGestorIds?: string[] | null,
): EscopoCliente {
  if ((perfilReal && PERFIS_INTERNOS.includes(perfilReal)) || perfilReal === 'engenheiro') {
    return {
      tipo: 'interno',
      construtoraId: null,
      usuarioId: usuarioId || null,
      carteiraGestorIds: [],
    }
  }
  // Papel 'gestor' = parceiro comercial de região: escopado pela CARTEIRA dele
  // (construtoras vinculadas pelo admin). Sem carteira, todas as listas ficam
  // vazias — ele não é mais equipe interna e não vê dado de cliente nenhum.
  if (perfilReal === 'gestor') {
    const carteira = Array.isArray(carteiraGestorIds) ? carteiraGestorIds.filter(Boolean) : []
    return {
      tipo: 'escopado',
      construtoraId: null,
      usuarioId: usuarioId || null,
      carteiraGestorIds: carteira,
    }
  }
  // Lado cliente (representante legal, técnico de segurança, mestre de obra,
  // operador, sinaleiro) OU papel desconhecido/nulo: SEMPRE escopado.
  return {
    tipo: 'escopado',
    construtoraId: empresaVinculadaId || null,
    usuarioId: usuarioId || null,
    carteiraGestorIds: [],
  }
}

export interface DadosEscopo {
  obras: Obra[]
  equipamentos: Equipamento[]
  eventos: Evento[]
  documentos: Documento[]
  construtoras: Construtora[]
  solicitacoes: SolicitacaoServico[]
}

/** Listas vazias — pior caso fail-safe para qualquer perfil escopado. */
export function listarVazio(): DadosEscopo {
  return {
    obras: [],
    equipamentos: [],
    eventos: [],
    documentos: [],
    construtoras: [],
    solicitacoes: [],
  }
}

/**
 * Aplica o escopo às listas globais.
 * - interno: devolve as listas originais (mesmas referências), sem custo.
 * - escopado sem vínculo/carteira: devolve TODAS as listas vazias.
 * - escopado com vínculo: filtra cada lista pela construtora do usuário.
 * - gestor parceiro: filtra cada lista pelas construtoras da carteira dele.
 */
export function aplicarEscopoCliente(escopo: EscopoCliente, dados: DadosEscopo): DadosEscopo {
  if (escopo.tipo !== 'escopado') {
    return dados
  }

  // Gestor parceiro: escopo pela CARTEIRA (múltiplas construtoras)
  const ehCarteiraGestor = escopo.carteiraGestorIds.length > 0
  const empresaId = escopo.construtoraId
  if (!empresaId && !ehCarteiraGestor) {
    return listarVazio()
  }

  const carteiraSet = ehCarteiraGestor ? new Set(escopo.carteiraGestorIds) : null

  // Obras no escopo (clienteId é a FK atual; construtoraId é legado)
  const obrasNoEscopo = dados.obras.filter((o) => {
    const empresaDaObra = o.clienteId || o.construtoraId || null
    if (carteiraSet) return !!empresaDaObra && carteiraSet.has(empresaDaObra)
    return empresaId !== null && (o.clienteId === empresaId || o.construtoraId === empresaId)
  })
  const idsObrasEscopo = new Set(obrasNoEscopo.map((o) => o.id))

  // Equipamentos: alocados em obras do escopo OU de propriedade da empresa
  const equipamentosNoEscopo = dados.equipamentos.filter((eq) => {
    const naObra = eq.obraId ? idsObrasEscopo.has(eq.obraId) : false
    const proprio = carteiraSet
      ? eq.proprietarioClienteId !== null && carteiraSet.has(eq.proprietarioClienteId)
      : empresaId !== null && eq.proprietarioClienteId === empresaId
    return naObra || proprio
  })
  const idsEquipamentosEscopo = new Set(equipamentosNoEscopo.map((e) => e.id))

  // Eventos e documentos seguem o equipamento: só os dos equipamentos no escopo
  const eventosNoEscopo = dados.eventos.filter((e) => idsEquipamentosEscopo.has(e.equipamentoId))
  const documentosNoEscopo = dados.documentos.filter((d) =>
    idsEquipamentosEscopo.has(d.equipamentoId),
  )

  // Solicitações: da(s) empresa(s) do escopo, ou criadas pelo próprio usuário
  const solicitacoesNoEscopo = dados.solicitacoes.filter((s) => {
    const daEmpresa = carteiraSet
      ? (s.clienteId !== null && carteiraSet.has(s.clienteId)) ||
        (s.construtoraId !== null && carteiraSet.has(s.construtoraId))
      : s.clienteId === empresaId || s.construtoraId === empresaId
    const minhaSolicitacao = escopo.usuarioId ? s.solicitanteId === escopo.usuarioId : false
    return daEmpresa || minhaSolicitacao
  })

  const construtorasNoEscopo = carteiraSet
    ? dados.construtoras.filter((c) => carteiraSet.has(c.id))
    : dados.construtoras.filter((c) => c.id === empresaId)

  return {
    obras: obrasNoEscopo,
    equipamentos: equipamentosNoEscopo,
    eventos: eventosNoEscopo,
    documentos: documentosNoEscopo,
    construtoras: construtorasNoEscopo,
    solicitacoes: solicitacoesNoEscopo,
  }
}
