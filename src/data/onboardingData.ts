import { PerfilId } from '@/data/perfisPermissoesData'

export interface TelaOnboarding {
  numero: number
  titulo: string
  texto: string
  destaqueBadge?: string
}

export interface FluxoOnboardingPerfil {
  perfilId: PerfilId
  perfilNome: string
  subtitulo: string
  telas: TelaOnboarding[]
  isTourCurtoAdmin?: boolean
}

// Textos EXATOS conforme especificação do usuário
export const ONBOARDING_PERFIS: Record<PerfilId, FluxoOnboardingPerfil> = {
  operador: {
    perfilId: 'operador',
    perfilNome: 'Operador de Equipamento',
    subtitulo: 'Guia rápido de uso diário',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Este é o app do seu equipamento. Aqui você acompanha a grua ou o elevador que você opera: prontuário, alertas e checklist.',
      },
      {
        numero: 2,
        titulo: 'Seu checklist diário',
        texto:
          'Antes de operar, preencha o checklist pré-operação. Marque cada item e registre qualquer anomalia. Item fora do padrão? Não opere: registre e comunique.',
      },
      {
        numero: 3,
        titulo: 'Alertas e POPs',
        texto:
          'Receba os alertas do seu equipamento e consulte os POPs NeRo sempre que precisar. Em caso de dúvida ou condição insegura, pare e comunique.',
      },
    ],
  },
  sinaleiro: {
    perfilId: 'sinaleiro',
    perfilNome: 'Sinaleiro',
    subtitulo: 'Guia de comunicação e campo',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Este é o app das frentes de serviço que você acompanha. Aqui estão os equipamentos, os alertas e os POPs de comunicação.',
      },
      {
        numero: 2,
        titulo: 'Comunicação e sinalização',
        texto:
          'Consulte os POPs NeRo de comunicação entre operador e sinaleiro. Posicione-se fora da trajetória da carga e mantenha a comunicação sempre ativa.',
      },
      {
        numero: 3,
        titulo: 'Alertas e checklist',
        texto:
          'Acompanhe os alertas dos equipamentos e apoie o checklist pré-operação junto com o operador. Condição insegura? Interrompa e comunique.',
      },
    ],
  },
  mestre_obra: {
    perfilId: 'mestre_obra',
    perfilNome: 'Mestre de Obra',
    subtitulo: 'Guia de atendimento e entrega',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Você acompanha as obras designadas a você. Aqui você pede atendimento e assina o recebimento dos serviços executados.',
      },
      {
        numero: 2,
        titulo: 'Solicitar atendimento',
        texto:
          'Equipamento da sua obra precisa de manutenção, montagem ou inspeção? Crie uma solicitação de atendimento. A AltGruas recebe e agenda.',
      },
      {
        numero: 3,
        titulo: 'Assinar o recebimento',
        texto:
          'Após cada serviço, o técnico gera um relatório. Confira e assine o recebimento — isso registra que o serviço foi entregue na sua obra.',
      },
    ],
  },
  representante_legal: {
    perfilId: 'representante_legal',
    perfilNome: 'Representante Legal',
    subtitulo: 'Painel geral da sua empresa',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Este é o painel da sua empresa no app da AltGruas. Equipamentos, obras, solicitações e usuários — tudo em um só lugar.',
      },
      {
        numero: 2,
        titulo: 'Seu painel',
        texto:
          'O dashboard resume a operação: equipamentos, alertas ativos, solicitações em andamento e serviços concluídos da sua empresa.',
      },
      {
        numero: 3,
        titulo: 'Solicitar cotação e atendimento',
        texto:
          'Precisa de equipamento novo ou de manutenção? Crie uma solicitação de cotação ou de atendimento e acompanhe o status até a conclusão.',
      },
      {
        numero: 4,
        titulo: 'Sua equipe',
        texto:
          'Cadastre os usuários da sua empresa e defina o perfil de cada um: engenheiro, técnico de segurança, mestre de obra, operador, sinaleiro. Você aprova os acessos.',
      },
      {
        numero: 5,
        titulo: 'Tudo rastreado',
        texto:
          'Cada equipamento tem um QR Code. Escaneie na obra e veja o prontuário completo: montagem, manutenções, laudos e relatórios.',
      },
    ],
  },
  engenheiro: {
    perfilId: 'engenheiro',
    perfilNome: 'Engenheiro',
    subtitulo: 'Responsabilidade técnica e validação',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Você é o responsável técnico. Aqui você valida os serviços executados nos equipamentos de elevação da sua empresa.',
      },
      {
        numero: 2,
        titulo: 'Valide os relatórios',
        texto:
          'Os técnicos da AltGruas geram relatórios em campo. Confira checklist, fotos e observações, e valide com sua assinatura — isso fecha o ciclo do serviço.',
      },
      {
        numero: 3,
        titulo: 'Matriz POP NeRo',
        texto:
          'Consulte a matriz de POPs NeRo: procedimentos, critérios de interrupção e registros. Use para adaptar e validar os procedimentos da sua obra.',
      },
      {
        numero: 4,
        titulo: 'Registre desvios',
        texto:
          'Identificou condição insegura ou desvio? Registre no app. O registro alimenta os alertas e o acompanhamento das ações corretivas.',
      },
    ],
  },
  tecnico_seguranca: {
    perfilId: 'tecnico_seguranca',
    perfilNome: 'Técnico de Segurança do Trabalho',
    subtitulo: 'Gestão de SST e campo',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Você acompanha a segurança dos equipamentos de elevação da sua empresa. Aqui estão os relatórios, os POPs e os registros de campo.',
      },
      {
        numero: 2,
        titulo: 'Acompanhe os relatórios',
        texto:
          'Os técnicos da AltGruas registram cada serviço com checklist, fotos e horários. Acompanhe os relatórios NR 18/35 da sua empresa.',
      },
      {
        numero: 3,
        titulo: 'Matriz POP NeRo',
        texto:
          'Consulte a matriz de POPs NeRo para orientar as equipes: procedimentos, critérios de interrupção e registros sugeridos.',
      },
      {
        numero: 4,
        titulo: 'Registre desvios',
        texto:
          'Viu uma condição insegura? Registre o desvio no app e oriente a equipe. O registro alimenta os alertas e as ações corretivas.',
      },
    ],
  },
  tecnico_manutencao: {
    perfilId: 'tecnico_manutencao',
    perfilNome: 'Técnico Especialista de Manutenção',
    subtitulo: 'Operação técnica de campo',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Este é o app de campo da AltGruas. O que você registra aqui vira o prontuário do equipamento — por isso, registre tudo.',
      },
      {
        numero: 2,
        titulo: 'Sua agenda',
        texto:
          'Consulte seus compromissos por data: manutenção, montagem, desmontagem, ascensão e inspeção. Cada item mostra equipamento, obra e horário.',
      },
      {
        numero: 3,
        titulo: 'Chegou? Faça check-in',
        texto:
          'Ao chegar na obra, faça o check-in: o app registra hora, obra e localização, e o cronômetro começa a contar o serviço.',
      },
      {
        numero: 4,
        titulo: 'Execute o checklist',
        texto:
          'Durante o serviço, marque cada item do checklist e anexe fotos. As fotos são a evidência do trabalho executado.',
      },
      {
        numero: 5,
        titulo: 'Termine com check-out',
        texto:
          'Ao concluir, faça o check-out e registre as observações. O relatório de atendimento é gerado automaticamente e vai para o prontuário.',
      },
    ],
  },
  tecnico_diagnostico: {
    perfilId: 'tecnico_diagnostico',
    perfilNome: 'Técnico de Diagnóstico e Avaliação de Risco',
    subtitulo: 'Diagnóstico e alertas da frota',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Este é o app de campo da AltGruas. O que você registra aqui vira o prontuário do equipamento — por isso, registre tudo.',
      },
      {
        numero: 2,
        titulo: 'Sua agenda',
        texto:
          'Consulte seus compromissos por data: manutenção, montagem, desmontagem, ascensão e inspeção. Cada item mostra equipamento, obra e horário.',
      },
      {
        numero: 3,
        titulo: 'Chegou? Faça check-in',
        texto:
          'Ao chegar na obra, faça o check-in: o app registra hora, obra e localização, e o cronômetro começa a contar o serviço.',
      },
      {
        numero: 4,
        titulo: 'Execute o checklist',
        texto:
          'Durante o serviço, marque cada item do checklist e anexe fotos. As fotos são a evidência do trabalho executado.',
      },
      {
        numero: 5,
        titulo: 'Termine com check-out',
        texto:
          'Ao concluir, faça o check-out e registre as observações. O relatório de atendimento é gerado automaticamente e vai para o prontuário.',
      },
      {
        numero: 6,
        titulo: 'Crie e gerencie alertas',
        texto:
          'Como técnico de diagnóstico, você avalia riscos e cria alertas de vencimento e manutenção. Os alertas alimentam a agenda e avisam o cliente.',
      },
    ],
  },
  admin: {
    perfilId: 'admin',
    perfilNome: 'Administrador',
    subtitulo: 'Visão global e governança',
    isTourCurtoAdmin: true,
    telas: [
      {
        numero: 1,
        titulo: 'Todas as solicitações',
        texto:
          'Você vê e gerencia todas as solicitações de todos os clientes: cotação, atendimento e serviço.',
      },
      {
        numero: 2,
        titulo: 'Usuários e clientes',
        texto: 'Cadastre clientes, obras, equipamentos e usuários, e defina o perfil de cada um.',
      },
      {
        numero: 3,
        titulo: 'Visão global',
        texto: 'O dashboard mostra tudo: frota, alertas, serviços e solicitações.',
      },
    ],
  },
}

// 6 Dicas Contextuais exatas (aparecem uma única vez na primeira execução da ação)
export type DicaContextualId =
  | 'checkin_tecnico'
  | 'foto_anexada_tecnico'
  | 'assinatura_mestre'
  | 'validacao_engenheiro'
  | 'checklist_preop_operador'
  | 'desvio_tst_engenheiro'

export interface DefinicaoDicaContextual {
  id: DicaContextualId
  titulo: string
  texto: string
  perfilAlvo?: string
}

export const DICAS_CONTEXTUAIS: Record<DicaContextualId, DefinicaoDicaContextual> = {
  checkin_tecnico: {
    id: 'checkin_tecnico',
    titulo: 'Primeiro check-in',
    texto: 'O check-in registra hora e local. O cronômetro começa agora.',
    perfilAlvo: 'técnicos AltGruas',
  },
  foto_anexada_tecnico: {
    id: 'foto_anexada_tecnico',
    titulo: 'Primeira foto anexada',
    texto: 'A foto é a evidência do serviço. Anexe antes de concluir o checklist.',
    perfilAlvo: 'técnicos AltGruas',
  },
  assinatura_mestre: {
    id: 'assinatura_mestre',
    titulo: 'Primeira assinatura de recebimento',
    texto:
      'Confira o checklist, as fotos e as observações antes de assinar. Sua assinatura registra o recebimento do serviço.',
    perfilAlvo: 'mestre de obra',
  },
  validacao_engenheiro: {
    id: 'validacao_engenheiro',
    titulo: 'Primeira validação técnica',
    texto:
      'Ao validar, confira o checklist, as fotos e as observações do técnico. Sua assinatura registra a validação técnica.',
    perfilAlvo: 'engenheiro',
  },
  checklist_preop_operador: {
    id: 'checklist_preop_operador',
    titulo: 'Primeiro checklist pré-operação',
    texto: 'Se algum item estiver fora do padrão, não opere: registre e comunique.',
    perfilAlvo: 'operador de equipamento',
  },
  desvio_tst_engenheiro: {
    id: 'desvio_tst_engenheiro',
    titulo: 'Primeiro registro de desvio',
    texto:
      'Descreva o que aconteceu, onde e com quem. O desvio registrado vira acompanhamento até a correção.',
    perfilAlvo: 'TST e engenheiro',
  },
}

// 6 Perguntas e Respostas EXATAS do FAQ do Administrador
export interface ItemFaqAdmin {
  numero: number
  pergunta: string
  resposta: string
}

export const FAQ_ADMINISTRADOR: ItemFaqAdmin[] = [
  {
    numero: 1,
    pergunta: 'Como cadastro um novo cliente?',
    resposta: 'Clientes → Novo cliente: razão social, CNPJ, tipo e representante legal.',
  },
  {
    numero: 2,
    pergunta: 'Como defino o que cada usuário vê?',
    resposta:
      'Usuários → selecione o usuário → defina o perfil. Menu e escopo mudam conforme o perfil.',
  },
  {
    numero: 3,
    pergunta: 'Onde vejo todas as solicitações?',
    resposta: 'Solicitações → filtre por tipo, cliente e status.',
  },
  {
    numero: 4,
    pergunta: 'Como funciona o modo offline?',
    resposta:
      'Em obra sem sinal, check-in, checklist e check-out ficam no aparelho e sincronizam quando a conexão volta.',
  },
  {
    numero: 5,
    pergunta: 'Como gero a etiqueta QR?',
    resposta: 'Equipamentos → selecione o equipamento → Gerar QR Code → Baixar etiqueta.',
  },
  {
    numero: 6,
    pergunta: 'Quem assina o relatório?',
    resposta:
      'O técnico gera, o engenheiro do cliente valida e o mestre de obra assina o recebimento.',
  },
]
