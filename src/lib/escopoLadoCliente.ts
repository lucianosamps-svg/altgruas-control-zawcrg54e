// Escopo de acesso do lado cliente (v1)
//
// Regra: o papel 'representante_legal' (lado construtora) só pode ver os dados
// da própria construtora — obras, equipamentos, eventos, documentos,
// solicitações e a própria empresa na listagem de clientes. Sem construtora
// vinculada, as listas ficam VAZIAS (nunca exibimos dados de terceiros).
// Papéis internos da AltGruas (admin, gestor, equipe técnica) continuam vendo
// tudo — este módulo não altera nada para eles.
//
// Importante: o escopo considera o papel REAL do usuário (perfilReal), não o
// perfil efetivo do seletor. Assim, quando o admin simula o perfil
// "representante legal" para testes, ele continua vendo tudo.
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
}

/** Define se o usuário logado tem visão interna (AltGruas) ou escopada (cliente). */
export function construirEscopoCliente(
  perfilReal?: PerfilId | null,
  empresaVinculadaId?: string | null,
  usuarioId?: string | null,
): EscopoCliente {
  if (perfilReal !== 'representante_legal') {
    return { tipo: 'interno', construtoraId: null, usuarioId: usuarioId || null }
  }
  return {
    tipo: 'escopado',
    construtoraId: empresaVinculadaId || null,
    usuarioId: usuarioId || null,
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

/**
 * Aplica o escopo do lado cliente às listas globais.
 * - interno: devolve as listas originais (mesmas referências), sem custo.
 * - escopado sem vínculo: devolve TODAS as listas vazias.
 * - escopado com vínculo: filtra cada lista pela construtora do usuário.
 */
export function aplicarEscopoCliente(escopo: EscopoCliente, dados: DadosEscopo): DadosEscopo {
  if (escopo.tipo !== 'escopado') {
    return dados
  }

  const empresaId = escopo.construtoraId
  if (!empresaId) {
    return {
      obras: [],
      equipamentos: [],
      eventos: [],
      documentos: [],
      construtoras: [],
      solicitacoes: [],
    }
  }

  // Obras da construtora (clienteId é a FK atual; construtoraId é legado)
  const obrasDaEmpresa = dados.obras.filter(
    (o) => o.clienteId === empresaId || o.construtoraId === empresaId,
  )
  const idsObrasEmpresa = new Set(obrasDaEmpresa.map((o) => o.id))

  // Equipamentos: alocados em obras da construtora OU de propriedade dela
  const equipamentosDaEmpresa = dados.equipamentos.filter(
    (eq) =>
      (eq.obraId ? idsObrasEmpresa.has(eq.obraId) : false) ||
      eq.proprietarioClienteId === empresaId,
  )
  const idsEquipamentosEmpresa = new Set(equipamentosDaEmpresa.map((e) => e.id))

  // Eventos e documentos seguem o equipamento: só os dos equipamentos no escopo
  const eventosDaEmpresa = dados.eventos.filter((e) => idsEquipamentosEmpresa.has(e.equipamentoId))
  const documentosDaEmpresa = dados.documentos.filter((d) =>
    idsEquipamentosEmpresa.has(d.equipamentoId),
  )

  // Solicitações: da construtora, ou criadas pelo próprio usuário logado
  const solicitacoesDaEmpresa = dados.solicitacoes.filter(
    (s) =>
      s.clienteId === empresaId ||
      s.construtoraId === empresaId ||
      (escopo.usuarioId ? s.solicitanteId === escopo.usuarioId : false),
  )

  return {
    obras: obrasDaEmpresa,
    equipamentos: equipamentosDaEmpresa,
    eventos: eventosDaEmpresa,
    documentos: documentosDaEmpresa,
    construtoras: dados.construtoras.filter((c) => c.id === empresaId),
    solicitacoes: solicitacoesDaEmpresa,
  }
}
