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
  gestor: {
    perfilId: 'gestor',
    perfilNome: 'Gestor',
    subtitulo: 'Gestão de clientes e equipe no lado AltGruas',
    telas: [
      {
        numero: 1,
        titulo: 'Bem-vindo ao AltGruas Control',
        texto:
          'Como gestor do lado AltGruas, você coordena o cadastramento de clientes, obras, equipamentos e técnicos, acompanhando a evolução dos atendimentos.',
      },
      {
        numero: 2,
        titulo: 'Cadastros e parceiros',
        texto:
          'Cadastre construtoras, locadoras parceiras e técnicos de campo, mantendo a estrutura da frota e dos canteiros organizada.',
      },
      {
        numero: 3,
        titulo: 'Painel e acompanhamento',
        texto:
          'Acompanhe os equipamentos e clientes cadastrados por você, visualizando indicadores da operação e o andamento dos serviços.',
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
  {
    numero: 7,
    pergunta: 'Como funciona o módulo "Documentos e Contratos"?',
    resposta:
      'Armazena os documentos corporativos da AltGruas (CNPJ, certidões federais/estaduais/FGTS, ARTs e apólices), perfis e certificados dos técnicos habilitados, e os contratos com aditivos de cada construtora cliente. Construtoras com contrato ativo têm acesso direto e download ilimitado pelo portal, eliminando pedidos repetidos por WhatsApp ou e-mail.',
  },
  {
    numero: 8,
    pergunta: 'Como funcionam os alertas de vencimento de documentos e certificados?',
    resposta:
      'O sistema monitora automaticamente os prazos de validade e gera alertas com 60, 30 e 7 dias de antecedência para o administrador. Documentos ou certificados com prazo expirado ficam destacados em vermelho com status "vencido".',
  },
  {
    numero: 9,
    pergunta: 'Como funciona a cobrança e o prazo mínimo de contrato?',
    resposta:
      'A cobrança é MENSAL, por boleto ou PIX, mas o CONTRATO tem prazo mínimo de 12 meses. O pagamento mensal não encurta o contrato: sair antes do fim dos 12 meses é possível, sem multa, desde que haja aviso prévio de 30 dias — e o setup de implantação não é devolvido. Depois dos 12 meses, a renovação é mensal e livre.',
  },
]

// FAQ Contextual para os perfis não-admin
export const FAQ_POR_PERFIL: Record<Exclude<PerfilId, 'admin'>, ItemFaqAdmin[]> = {
  gestor: [
    {
      numero: 1,
      pergunta: 'Como cadastrar clientes, obras e equipamentos?',
      resposta:
        'Acesse a Central de Cadastros (ou os menus Clientes, Obras e Equipamentos). Clique em "Novo" e preencha as informações básicas para estruturar os canteiros e frotas.',
    },
    {
      numero: 2,
      pergunta: 'Quais tipos de usuários posso cadastrar?',
      resposta:
        'Como gestor do lado AltGruas, você pode cadastrar técnicos de manutenção e técnicos de diagnóstico para compor a equipe técnica de campo.',
    },
    {
      numero: 3,
      pergunta: 'Como acompanhar os atendimentos e registros?',
      resposta:
        'Acompanhe pelo seu painel e pela listagem de equipamentos os registros de serviços, manutenções e documentação dos clientes sob sua gestão.',
    },
  ],

  representante_legal: [
    {
      numero: 1,
      pergunta: 'Como solicitar cotação, atendimento ou serviço?',
      resposta:
        'Acesse Solicitações (ou Portal do Cliente) → Nova Solicitação. Escolha o tipo desejado (Cotação comercial, Atendimento técnico ou Serviço com contrato), selecione o equipamento ou obra, descreva a necessidade e envie. A AltGruas recebe e responde pelo próprio app.',
    },
    {
      numero: 2,
      pergunta: 'Como aprovar solicitações da própria empresa?',
      resposta:
        'No painel de Solicitações do Portal, você visualiza todas as solicitações abertas pelos colaboradores da sua construtora. Como representante legal, você tem permissão para aprovar, autorizar o direcionamento à AltGruas ou solicitar ajustes internos.',
    },
    {
      numero: 3,
      pergunta: 'Como cadastrar e aprovar usuários da própria empresa?',
      resposta:
        'Acesse o menu Usuários. Lá você pode convidar novos membros da sua equipe por e-mail ou WhatsApp, definir o perfil de cada um (engenheiro, técnico de segurança, mestre de obra, operador ou sinaleiro) e aprovar solicitações de acesso pendentes da sua empresa.',
    },
    {
      numero: 4,
      pergunta: 'Onde ver os relatórios NR 18/35?',
      resposta:
        'Acesse o menu Relatórios NR 18/35 (ou pela Ficha do Equipamento). Todos os atendimentos concluídos pela AltGruas geram relatórios detalhados com checklist, fotos comprobatórias, data, horário e assinaturas digitais.',
    },
    {
      numero: 5,
      pergunta: 'Como funciona o fim da demonstração?',
      resposta:
        'Conforme a política oficial (Opção C), após os 30 dias de demonstração o acesso vira consulta permanente com visualização e exportação preservadas. Retomar novas solicitações e registros exige virar cliente (contrato/NeRo) ou assinar uma licença, sem nenhuma suspensão automática.',
    },
    {
      numero: 6,
      pergunta: 'Quem assina o relatório de atendimento?',
      resposta:
        'A cadeia de assinatura funciona em 3 etapas: o técnico especialista da AltGruas gera o relatório em campo com fotos e checklist; o engenheiro da sua construtora valida e assina tecnicamente; e o mestre de obra assina o recebimento presencial do serviço.',
    },
  ],

  engenheiro: [
    {
      numero: 1,
      pergunta: 'Como validar e assinar relatórios como responsável técnico?',
      resposta:
        'Acesse Relatórios NR 18/35, selecione o relatório emitido pelo técnico da AltGruas, revise o checklist de campo, fotos anexadas e observações. Clique no botão "Validar Relatório (Engenheiro)", insira seu CREA e confirme a assinatura digital técnica.',
    },
    {
      numero: 2,
      pergunta: 'Onde consultar a Matriz POP NeRo?',
      resposta:
        'Acesse o menu Matriz POP NeRo. Nela você encontra os procedimentos operacionais padrão de montagem, manutenção, desmontagem, ascensão e operação, com critérios de interrupção e registros sugeridos para adaptar à sua obra.',
    },
    {
      numero: 3,
      pergunta: 'Como registrar desvios?',
      resposta:
        'Ao inspecionar a obra ou equipamento, acesse Alertas ou a Ficha do Equipamento e clique em "Registrar Desvio". Descreva a não conformidade identificada, o plano de ação corretivo e os prazos, notificando a equipe de segurança e a gestão.',
    },
    {
      numero: 4,
      pergunta: 'Quem assina o relatório de serviço?',
      resposta:
        'O técnico da AltGruas gera o relatório com dados de campo; você (engenheiro responsável) valida e assina tecnicamente o cumprimento dos requisitos; e o mestre de obra assina o recebimento presencial na obra.',
    },
  ],

  tecnico_seguranca: [
    {
      numero: 1,
      pergunta: 'Como acompanhar relatórios NR 18/35?',
      resposta:
        'No menu Relatórios NR 18/35, você tem acesso integral a todos os relatórios emitidos para as gruas e elevadores da sua empresa. Você pode filtrar por obra, equipamento e período, e exportar em PDF para auditorias do trabalho.',
    },
    {
      numero: 2,
      pergunta: 'Como registrar desvios e orientar equipes?',
      resposta:
        'Identificou condição insegura, falta de EPI/EPC ou descumprimento de procedimento? Registre o desvio no módulo de Alertas com fotos e descrição. Isso gera uma ação corretiva com acompanhamento e orientações diretas à equipe de frente.',
    },
    {
      numero: 3,
      pergunta: 'Onde consultar a Matriz POP NeRo?',
      resposta:
        'Acesse Matriz POP NeRo e POPs NeRo na barra lateral. Lá estão disponíveis os procedimentos técnicos de segurança em trabalho em altura (NR 35) e maquinário de elevação (NR 18), com diretrizes claras de paralisação em risco iminente.',
    },
  ],

  mestre_obra: [
    {
      numero: 1,
      pergunta: 'Como solicitar atendimento para a própria obra?',
      resposta:
        'Acesse Solicitações → Nova Solicitação (ou no Portal da Construtora). Indique o equipamento da sua obra que necessita de intervenção (preventiva, corretiva, ascensão ou montagem), informe a urgência e confirme o pedido.',
    },
    {
      numero: 2,
      pergunta: 'Como assinar o recebimento do serviço?',
      resposta:
        'Quando o técnico da AltGruas concluir o trabalho na sua obra e fizer o check-out, acesse Relatórios NR 18/35, abra o relatório correspondente e clique em "Assinar Recebimento (Mestre de Obra)". Isso comprova formalmente que o serviço foi entregue no canteiro.',
    },
    {
      numero: 3,
      pergunta: 'Por que só vejo as obras designadas a mim?',
      resposta:
        'Para manter o foco operacional e segurança da informação, o perfil de Mestre de Obra é configurado com visualização restrita aos canteiros e equipamentos sob sua responsabilidade direta.',
    },
  ],

  operador: [
    {
      numero: 1,
      pergunta: 'Como fazer o checklist pré-operação?',
      resposta:
        'Antes de iniciar a operação diária da grua ou elevador, escaneie a etiqueta QR no equipamento ou acesse seu painel e clique em "Checklist Pré-Operação". Responda aos itens de inspeção visual, elétrica e mecânica.',
    },
    {
      numero: 2,
      pergunta: 'O que fazer se um item estiver fora do padrão?',
      resposta:
        'Regra fundamental de segurança: NÃO OPERE! Marque o item como não conforme no checklist, registre a anomalia no app e comunique imediatamente o mestre de obra, sinaleiro e a equipe técnica da AltGruas.',
    },
    {
      numero: 3,
      pergunta: 'Onde ver os alertas do próprio equipamento?',
      resposta:
        'No menu Alertas ou diretamente na tela inicial do seu equipamento designado, visualize os alertas ativos de manutenção, condições climáticas (vento) ou pendências de inspeção periódica.',
    },
  ],

  sinaleiro: [
    {
      numero: 1,
      pergunta: 'Onde consultar os POPs de comunicação e sinalização?',
      resposta:
        'Acesse o menu POPs NeRo. Consulte os procedimentos padronizados de comunicação por rádio, sinalização por gestos manuais e delimitação do raio de giro e trajetória de cargas.',
    },
    {
      numero: 2,
      pergunta: 'Como apoiar o checklist pré-operação?',
      resposta:
        'No início do turno, acompanhe o operador na checagem dos itens de amarração, estropo, gancho, trava de segurança, rádio comunicador e isolamento de solo antes do início do içamento.',
    },
    {
      numero: 3,
      pergunta: 'O que fazer em condição insegura?',
      resposta:
        'Interrompa a movimentação de carga imediatamente! Qualquer risco na área de içamento ou interferência autoriza você a paralisar o trabalho, sinalizar o operador e comunicar a segurança.',
    },
  ],

  tecnico_manutencao: [
    {
      numero: 1,
      pergunta: 'Como funciona o check-in e check-out?',
      resposta:
        'Ao chegar ao canteiro de obras, clique em "Check-in": o app captura o horário exato, coordenadas GPS e inicia o cronômetro do serviço. Ao finalizar o checklist de atendimento e os reparos, clique em "Check-out" para registrar o encerramento do atendimento.',
    },
    {
      numero: 2,
      pergunta: 'Como anexar fotos durante o serviço?',
      resposta:
        'Durante o preenchimento do checklist no app, utilize o campo "Adicionar Foto" para anexar evidências visuais de peças substituídas, testes realizados e condição final da máquina. As fotos são integradas automaticamente ao relatório.',
    },
    {
      numero: 3,
      pergunta: 'Como o relatório é gerado automaticamente?',
      resposta:
        'Ao confirmar o check-out e enviar o atendimento, o sistema compila os horários, checklist, peças, fotos e assinaturas em um relatório em conformidade com as normas NR 18 e NR 35, salvando diretamente na ficha do equipamento.',
    },
    {
      numero: 4,
      pergunta: 'Como funciona o modo offline no canteiro?',
      resposta:
        'Se a obra estiver sem conexão com a internet, continue operando normalmente. O check-in, checklists e fotos ficam na fila local "Pendente de sincronização" e serão enviados para o banco de dados assim que o dispositivo recuperar o sinal.',
    },
  ],

  tecnico_diagnostico: [
    {
      numero: 1,
      pergunta: 'Como criar e gerenciar alertas da frota?',
      resposta:
        'Acesse o menu Alertas e clique em "Novo Alerta". Defina o equipamento, o nível de gravidade (informativo, atenção ou crítico), a data de vencimento e a recomendação preventiva. Você pode editar o status conforme a intervenção for executada.',
    },
    {
      numero: 2,
      pergunta: 'Como manter e revisar a Matriz POP NeRo?',
      resposta:
        'Acesse Matriz POP NeRo e selecione o procedimento desejado. Você pode atualizar a versão de revisão técnica, critérios de inspeção de risco e anexar notas operacionais que orientem as equipes em campo.',
    },
    {
      numero: 3,
      pergunta: 'Como o alerta alimenta a agenda e avisa o cliente?',
      resposta:
        'Alertas criados com data futura geram automaticamente itens pendentes na agenda preventiva da AltGruas e exibem notificações no portal do cliente, permitindo antecipar paradas planejadas e cotações de peças.',
    },
  ],
}
