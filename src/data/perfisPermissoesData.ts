export type PerfilId =
  | 'admin'
  | 'gestor'
  | 'tecnico_manutencao'
  | 'tecnico_diagnostico'
  | 'representante_legal'
  | 'engenheiro'
  | 'tecnico_seguranca'
  | 'mestre_obra'
  | 'operador'
  | 'sinaleiro'

export interface DefinicaoPerfil {
  id: PerfilId
  numero: number
  nome: string
  lado: 'altgruas' | 'cliente'
  descricao: string
  modulosPermitidos: string[]
}

export const PERFIS_SISTEMA: DefinicaoPerfil[] = [
  {
    id: 'admin',
    numero: 1,
    nome: 'Administrador',
    lado: 'altgruas',
    descricao:
      'Acesso global a tudo, incluindo todas as funções ocultas e solicitações de todos os clientes.',
    modulosPermitidos: [
      'Dashboard',
      'Cadastros',
      'Solicitações',
      'Agenda',
      'Documentos e Contratos',
      'Meu Perfil Técnico',
      'Clientes',
      'Atendimentos',
      'Equipamentos',
      'Modelos de Equipamento',
      'Locações',
      'Marca no Portal',
      'Obras',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      'POPs NeRo',
      'Matriz POP NeRo',
      'Usuários',
    ],
  },
  {
    id: 'gestor',
    numero: 2,
    nome: 'Gestor',
    lado: 'altgruas',
    descricao:
      'Gestão do lado AltGruas com navegação completa, visualizando estritamente o que cadastrar.',
    modulosPermitidos: [
      'Dashboard',
      'Cadastros',
      'Solicitações',
      'Agenda',
      'Documentos e Contratos',
      'Clientes',
      'Atendimentos',
      'Equipamentos',
      'Locações',
      'Relatório de Locações',
      'Obras',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      'POPs NeRo',
      'Matriz POP NeRo',
      'Usuários',
    ],
  },
  {
    id: 'tecnico_manutencao',
    numero: 3,
    nome: 'Técnico especialista de manutenção',
    lado: 'altgruas',
    descricao: 'Executa serviços em campo, check-in, check-out e gera relatórios de atendimento.',
    modulosPermitidos: [
      'Dashboard',
      'Solicitações',
      'Agenda',
      'Central de Documentos',
      'Documentos e Contratos',
      'Meu Perfil Técnico',
      'Clientes',
      'Atendimentos',
      'Modelos de Equipamento',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      'POPs NeRo',
    ],
  },
  {
    id: 'tecnico_diagnostico',
    numero: 4,
    nome: 'Técnico de diagnóstico e avaliação de risco',
    lado: 'altgruas',
    descricao: 'Avalia risco, cria e gerencia alertas, mantém a Matriz POP NeRo.',
    modulosPermitidos: [
      'Dashboard',
      'Solicitações',
      'Agenda',
      'Central de Documentos',
      'Documentos e Contratos',
      'Meu Perfil Técnico',
      'Clientes',
      'Atendimentos',
      'Modelos de Equipamento',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      'POPs NeRo',
      'Matriz POP NeRo',
    ],
  },
  {
    id: 'representante_legal',
    numero: 5,
    nome: 'Representante legal',
    lado: 'cliente',
    descricao:
      'Dono da conta da empresa no app. Aprova solicitações e usuários da própria empresa.',
    modulosPermitidos: [
      'Dashboard',
      'Solicitações',
      'Documentos & Contrato',
      'Equipamentos',
      'Atendimentos',
      'Locações',
      'Licença do App',
      'Obras',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      'POPs NeRo',
      'Usuários',
    ],
  },
  {
    id: 'engenheiro',
    numero: 6,
    nome: 'Engenheiro',
    lado: 'cliente',
    descricao: 'Responsável técnico, valida e assina documentos, relatórios e POPs.',
    modulosPermitidos: [
      'Dashboard',
      'Solicitações',
      'Documentos & Contrato',
      'Equipamentos',
      'Locações',
      'Obras',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      'POPs NeRo',
      'Matriz POP NeRo',
    ],
  },
  {
    id: 'tecnico_seguranca',
    numero: 7,
    nome: 'Técnico de segurança do trabalho',
    lado: 'cliente',
    descricao: 'Acompanha SST, audita conformidade e registra desvios com plano de ação.',
    modulosPermitidos: [
      'Dashboard',
      'Solicitações',
      'Documentos & Contrato',
      'Equipamentos',
      'Obras',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      'POPs NeRo',
      'Matriz POP NeRo',
    ],
  },
  {
    id: 'mestre_obra',
    numero: 8,
    nome: 'Mestre de obra',
    lado: 'cliente',
    descricao: 'Recebe o técnico na obra e assina recebimento de relatórios.',
    modulosPermitidos: [
      'Dashboard',
      'Solicitações',
      'Documentos & Contrato',
      'Equipamentos',
      'Locações',
      'Obras',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      'POPs NeRo',
    ],
  },
  {
    id: 'operador',
    numero: 9,
    nome: 'Operador de equipamento',
    lado: 'cliente',
    descricao: 'Preenche checklist pré-operacional diário antes do içamento.',
    modulosPermitidos: [
      'Dashboard',
      'Documentos & Contrato',
      'Equipamentos',
      'Locações',
      'POPs NeRo',
    ],
  },
  {
    id: 'sinaleiro',
    numero: 10,
    nome: 'Sinaleiro / Amarrador',
    lado: 'cliente',
    descricao: 'Confere plano de içamento, amarrações e apoia o operador na carga.',
    modulosPermitidos: [
      'Dashboard',
      'Documentos & Contrato',
      'Equipamentos',
      'Locações',
      'POPs NeRo',
    ],
  },
]

// Mapeia perfis legados para a nova taxonomia v2
export const normalizarPerfil = (papel?: string | null): PerfilId => {
  if (!papel) return 'operador'
  const p = papel.toLowerCase().trim()
  if (p === 'admin') return 'admin'
  if (p === 'gestor') return 'gestor'
  if (p === 'tecnico_manutencao' || p === 'tecnico') return 'tecnico_manutencao'
  if (p === 'tecnico_diagnostico') return 'tecnico_diagnostico'
  if (p === 'representante_legal' || p === 'construtora') return 'representante_legal'
  if (p === 'engenheiro') return 'engenheiro'
  if (p === 'tecnico_seguranca' || p === 'sst') return 'tecnico_seguranca'
  if (p === 'mestre_obra') return 'mestre_obra'
  if (p === 'operador') return 'operador'
  if (p === 'sinaleiro') return 'sinaleiro'
  return 'operador'
}

export const obterDefinicaoPerfil = (perfilId: PerfilId): DefinicaoPerfil => {
  return PERFIS_SISTEMA.find((p) => p.id === perfilId) || PERFIS_SISTEMA[0]
}
