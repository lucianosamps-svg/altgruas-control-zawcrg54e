import { Construtora, PerfilAcessoConstrutora, StatusComercial } from '@/types/prontuario'

export const CONTATO_PLANTAO_ALTGRUAS = {
  nome: 'Plantão de Atendimento AltGruas',
  telefone: '(47) 99675-5038',
  telefoneLink: 'tel:+5547996755038',
  whatsappLink: 'https://wa.me/5547996755038',
  email: 'suporte@altgruas.com.br',
  emailLink: 'mailto:suporte@altgruas.com.br',
  textoContato: 'Plantão de Atendimento AltGruas: (47) 99675-5038 · suporte@altgruas.com.br',
}

export const TEXTO_RESUMO_POLITICA_SECAO_11 =
  'O AltGruas Control é o prontuário digital da AltGruas para gruas e elevadores de cremalheira. Clientes da base e clientes NeRo usam gratuitamente, sem limite de equipamentos. Não clientes podem testar por 30 dias com 1 equipamento; depois, continuam com acesso de consulta e exportação até contratar ou assinar. O app registra e organiza informações; não substitui entrega técnica, laudo, ART ou avaliação de profissional habilitado, e não aprova operações ou equipamentos. Seus registros pertencem à sua empresa e podem ser exportados a qualquer momento.'

export const MENSAGEM_BLOQUEIO_SEGUNDO_EQUIPAMENTO = `Modo Demonstração: sua conta permite cadastrar 1 equipamento. Contrate um serviço da Fator 4/AltGruas ou um pacote NeRo para liberar a frota completa — fale com o ${CONTATO_PLANTAO_ALTGRUAS.textoContato}.`

export interface EstadoDemoConstrutora {
  perfilCalculado: PerfilAcessoConstrutora
  isCliente: boolean // true se base ou nero (pleno)
  isDemo: boolean // true se perfil é demonstracao
  isSuspenso: boolean // true se statusComercial === 'suspenso' ou perfil === 'suspenso' (suspensão MANUAL por decisão comercial/inadimplência)
  isSomenteLeitura: boolean // true se demo passou dos 30 dias (consulta permanente) ou statusComercial === 'somente_leitura'
  isConsultaPermanente: boolean // true se demo completou os 30 dias de registros e está em consulta/exportação permanente
  isDemoExpiradaTotal: boolean // mantido por compatibilidade: fim do trial NÃO expira mais o acesso (sempre false na demo por tempo)
  diasAtivaRestantes: number // 30 - diasCorridos (se positivo)
  diasSomenteLeituraRestantes: number // mantido por compatibilidade de tipagem (retorna 0 ou ilimitado)
  diasDesdeAtivacao: number
  limiteEquipamentos: number | null // 1 na demo, null (ilimitado) para clientes
  permiteNovoEquipamento: boolean
  permiteNovosRegistros: boolean // false se consulta permanente, somente leitura ou suspenso
  recursosBloqueados: {
    multiobra: boolean
    indicadoresAvancados: boolean
    integracaoNeRo: boolean
  }
}

/**
 * Avalia o status e restrições comerciais da construtora de acordo com a
 * POLÍTICA DE USO DO ALTGRUAS CONTROL (Versão 1.1 — Opção C: Consulta Permanente Pós-Trial)
 */
export function avaliarStatusConstrutora(
  construtora?: Construtora | null,
  totalEquipamentosCadastrados: number = 0,
): EstadoDemoConstrutora {
  if (!construtora) {
    // Fallback permissivo de cliente durante piloto para não travar
    return {
      perfilCalculado: 'base',
      isCliente: true,
      isDemo: false,
      isSuspenso: false,
      isSomenteLeitura: false,
      isConsultaPermanente: false,
      isDemoExpiradaTotal: false,
      diasAtivaRestantes: 30,
      diasSomenteLeituraRestantes: 0,
      diasDesdeAtivacao: 0,
      limiteEquipamentos: null,
      permiteNovoEquipamento: true,
      permiteNovosRegistros: true,
      recursosBloqueados: {
        multiobra: false,
        indicadoresAvancados: false,
        integracaoNeRo: false,
      },
    }
  }

  const isClienteBase = construtora.clienteBase ?? true
  const isClienteNero = construtora.clienteNero ?? false
  const statusComercial = construtora.statusComercial || 'ativo'

  // Prevalece sempre a condição mais ampla
  let perfil: PerfilAcessoConstrutora = 'demonstracao'
  if (statusComercial === 'suspenso') {
    perfil = 'suspenso'
  } else if (isClienteBase && isClienteNero) {
    perfil = 'base_nero'
  } else if (isClienteBase) {
    perfil = 'base'
  } else if (isClienteNero) {
    perfil = 'nero'
  } else {
    perfil = 'demonstracao'
  }

  const isCliente = perfil === 'base' || perfil === 'nero' || perfil === 'base_nero'
  const isSuspenso = perfil === 'suspenso' || statusComercial === 'suspenso'

  if (isSuspenso) {
    return {
      perfilCalculado: 'suspenso',
      isCliente: false,
      isDemo: false,
      isSuspenso: true,
      isSomenteLeitura: true,
      isConsultaPermanente: false,
      isDemoExpiradaTotal: true,
      diasAtivaRestantes: 0,
      diasSomenteLeituraRestantes: 0,
      diasDesdeAtivacao: 999,
      limiteEquipamentos: 0,
      permiteNovoEquipamento: false,
      permiteNovosRegistros: false,
      recursosBloqueados: {
        multiobra: true,
        indicadoresAvancados: true,
        integracaoNeRo: true,
      },
    }
  }

  if (isCliente) {
    return {
      perfilCalculado: perfil,
      isCliente: true,
      isDemo: false,
      isSuspenso: false,
      isSomenteLeitura: statusComercial === 'somente_leitura',
      isConsultaPermanente: false,
      isDemoExpiradaTotal: false,
      diasAtivaRestantes: 999,
      diasSomenteLeituraRestantes: 0,
      diasDesdeAtivacao: 0,
      limiteEquipamentos: null, // sem limite de equipamentos
      permiteNovoEquipamento: statusComercial !== 'somente_leitura',
      permiteNovosRegistros: statusComercial !== 'somente_leitura',
      recursosBloqueados: {
        multiobra: false,
        indicadoresAvancados: false,
        integracaoNeRo: false,
      },
    }
  }

  // É DEMONSTRAÇÃO (Política v1.1 - Opção C)
  // Cálculo de dias corridos desde ativação
  const ativacaoStr = construtora.demoAtivadoEm || construtora.createdAt || new Date().toISOString()
  const dataAtivacao = new Date(ativacaoStr)
  const agora = new Date()
  const diffMs = agora.getTime() - dataAtivacao.getTime()
  const diasCorridos = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)))

  const diasAtivaRestantes = Math.max(0, 30 - diasCorridos)
  const isPeriodoAtivo = diasCorridos < 30
  // Na Opção C (v1.1): após 30 dias vira consulta e exportação permanente (nunca expira por tempo nem suspende)
  const isConsultaPermanente = diasCorridos >= 30
  const isDemoExpiradaTotal = false

  const isSomenteLeitura = statusComercial === 'somente_leitura' || isConsultaPermanente

  const limiteEquipamentos = 1
  const permiteNovoEquipamento = isPeriodoAtivo && totalEquipamentosCadastrados < limiteEquipamentos
  const permiteNovosRegistros = isPeriodoAtivo && !isSomenteLeitura

  return {
    perfilCalculado: 'demonstracao',
    isCliente: false,
    isDemo: true,
    isSuspenso: false,
    isSomenteLeitura,
    isConsultaPermanente,
    isDemoExpiradaTotal,
    diasAtivaRestantes,
    diasSomenteLeituraRestantes: 0,
    diasDesdeAtivacao: diasCorridos,
    limiteEquipamentos,
    permiteNovoEquipamento,
    permiteNovosRegistros,
    recursosBloqueados: {
      multiobra: true, // na demo somente 1 obra/equipamento
      indicadoresAvancados: true,
      integracaoNeRo: true,
    },
  }
}
