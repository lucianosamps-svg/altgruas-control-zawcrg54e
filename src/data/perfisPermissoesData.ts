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
      'Área Comercial',
      'Canais e territórios',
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
      'Peças e Reposição',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
      // POPs NeRo e Matriz POP NeRo saíram da matriz de módulos (03/12/2026):
      // o NeRo passou a ser produto vendido à parte, com ferramenta própria.
      // Aqui fica só a aba aberta "Projeto NeRo", que apresenta o produto a
      // qualquer perfil. As duas telas antigas continuam existindo, trancadas.
      'Projeto NeRo',
      'Usuários',
      // Módulos internos que existem no menu do admin e não estavam listados aqui:
      // sem eles, a regra de "aba sempre visível" marcaria como sem acesso algo
      // que o admin usa todo dia (Relatório de Locações e Licença do App).
      'Relatório de Locações',
      'Licença do App',
    ],
  },
  {
    id: 'gestor',
    numero: 2,
    nome: 'Parceiro comercial (gestor)',
    lado: 'altgruas',
    descricao:
      'Gestor da marca em outro território: não é funcionário da AltGruas nem perfil com acesso interno. Vende o Control na região dele e recebe percentual da receita recorrente que gerar (Ivan/SP 50%; demais 40%). No white label a receita da construtora é 100% do parceiro. Vê somente a carteira dele.',
    // O QUE FICA FECHADO PARA O GESTOR (decisão do Samps, 19/11/2026):
    // Canais e territórios · Peças e Reposição · POPs NeRo · Matriz POP NeRo ·
    // Marca no Portal · Locações (e o Relatório de Locações, que é o mesmo
    // assunto) · Licença do App. Todo o resto abre.
    //
    // Abrir o menu NÃO abre os dados: o escopo continua limitado ao que o
    // próprio gestor cadastrou (RLS por `criado_por_id` + carteira). O que
    // muda aqui é só a aba deixar de responder "sem acesso".
    modulosPermitidos: [
      'Dashboard',
      'Área Comercial',
      'Cadastros',
      'Solicitações',
      'Agenda',
      'Documentos e Contratos',
      'Meu Perfil Técnico',
      'Clientes',
      'Atendimentos',
      'Equipamentos',
      'Modelos de Equipamento',
      'Obras',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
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
      'Documentos e Contratos',
      'Meu Perfil Técnico',
      'Clientes',
      'Atendimentos',
      'Modelos de Equipamento',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
    ],
  },
  {
    id: 'tecnico_diagnostico',
    numero: 4,
    nome: 'Técnico de diagnóstico e avaliação de risco',
    lado: 'altgruas',
    descricao: 'Avalia risco, cria e gerencia alertas de manutenção.',
    modulosPermitidos: [
      'Dashboard',
      'Solicitações',
      'Agenda',
      'Documentos e Contratos',
      'Meu Perfil Técnico',
      'Clientes',
      'Atendimentos',
      'Modelos de Equipamento',
      'Alertas',
      'Rastreabilidade QR',
      'Relatórios NR 18/35',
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
      'Usuários',
    ],
  },
  {
    id: 'engenheiro',
    numero: 6,
    nome: 'Engenheiro',
    lado: 'cliente',
    descricao: 'Responsável técnico, valida e assina documentos e relatórios.',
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
    ],
  },
  {
    id: 'operador',
    numero: 9,
    nome: 'Operador de equipamento',
    lado: 'cliente',
    descricao: 'Preenche checklist pré-operacional diário antes do içamento.',
    modulosPermitidos: ['Dashboard', 'Documentos & Contrato', 'Equipamentos', 'Locações'],
  },
  {
    id: 'sinaleiro',
    numero: 10,
    nome: 'Sinaleiro / Amarrador',
    lado: 'cliente',
    descricao: 'Confere plano de içamento, amarrações e apoia o operador na carga.',
    modulosPermitidos: ['Dashboard', 'Documentos & Contrato', 'Equipamentos', 'Locações'],
  },
]

// Mapeia perfis legados para a nova taxonomia v2.
// Importante para o escopo do lado cliente: normalizamos separadores (espaço,
// hífen) e aceitamos variantes legadas — um papel salvo como "representante
// legal" (com espaço) ou "rep_legal" PRECISA resolver para representante_legal,
// senão o filtro de escopo o trata como perfil interno e ele vê dados de todas
// as construtoras (bug do vazamento de obras).
export const normalizarPerfil = (papel?: string | null): PerfilId => {
  if (!papel) return 'operador'
  const p = papel
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z_]/g, '')
  if (p === 'admin' || p === 'administrador' || p === 'administrator') return 'admin'
  if (p === 'gestor' || p === 'gestor_altgruas') return 'gestor'
  if (p === 'tecnico_manutencao' || p === 'tecnico') return 'tecnico_manutencao'
  if (p === 'tecnico_diagnostico') return 'tecnico_diagnostico'
  if (
    p === 'representante_legal' ||
    p === 'representantelegal' ||
    p === 'rep_legal' ||
    p === 'representante' ||
    p === 'construtora'
  )
    return 'representante_legal'
  if (p === 'engenheiro') return 'engenheiro'
  if (p === 'tecnico_seguranca' || p === 'sst') return 'tecnico_seguranca'
  if (p === 'mestre_obra') return 'mestre_obra'
  if (p === 'operador') return 'operador'
  if (p === 'sinaleiro' || p === 'amarrador') return 'sinaleiro'
  return 'operador'
}

export const obterDefinicaoPerfil = (perfilId: PerfilId): DefinicaoPerfil => {
  return PERFIS_SISTEMA.find((p) => p.id === perfilId) || PERFIS_SISTEMA[0]
}
