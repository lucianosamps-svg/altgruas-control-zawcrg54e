import { TEXTO_DISCLAIMER_CONFORMIDADE } from '@/components/DisclaimerConformidade'

import {
  TEXTO_RESUMO_POLITICA_SECAO_11,
  CONTATO_PLANTAO_ALTGRUAS,
} from '@/services/politicaUsoService'

export const VERSAO_TERMOS_ATUAL = '1.1 — 18 de outubro de 2026'
export const DATA_VIGENCIA_TERMOS = '18 de outubro de 2026'
export const EMISSOR_TERMOS = 'AltGruas em conjunto com a Fator 4'

export interface SecaoTermo {
  numero: string
  titulo: string
  conteudo: string[]
  destaque?: string
}

export const SECOES_TERMOS_USO: SecaoTermo[] = [
  {
    numero: '1',
    titulo: 'Política de Uso do AltGruas Control — Resumo Institucional (Seção 11)',
    conteudo: [
      TEXTO_RESUMO_POLITICA_SECAO_11,
      `Emissão conjunta: AltGruas & Fator 4 — Versão 1.1 (18 de outubro de 2026). Atendimento permanente: ${CONTATO_PLANTAO_ALTGRUAS.textoContato}.`,
    ],
    destaque:
      'Clientes da base e clientes NeRo usam gratuitamente sem limite de equipamentos. Não clientes podem testar por 30 dias com 1 equipamento; depois, continuam com acesso de consulta e exportação até contratar ou assinar.',
  },
  {
    numero: '2',
    titulo: 'Natureza dos Registros e Diretriz Regulatória NeRo',
    conteudo: [
      TEXTO_DISCLAIMER_CONFORMIDADE,
      'O aplicativo AltGruas Control é um instrumento de tecnologia operacional desenvolvido pela AltGruas em conjunto com a Fator 4 para organização sistêmica de rotinas, históricos de manutenção, cronogramas de preventivas e apoio à rastreabilidade técnica de gruas e elevadores de cremalheira.',
      'O sistema em nenhuma hipótese emite certificações de conformidade automáticas, tampouco substitui laudos periciais, inspeções visuais em campo, relatórios de entregas técnicas ou a responsabilidade legal e técnica de engenheiro mecânico ou de segurança legalmente habilitado (PLH).',
    ],
    destaque:
      'A liberação de qualquer equipamento para operação em canteiro de obras depende indispensavelmente da avaliação presencial, responsabilidade de profissional legalmente habilitado e formalização de entrega técnica.',
  },
  {
    numero: '3',
    titulo: 'Perfis de Acesso e Modo Demonstração',
    conteudo: [
      '1. Cliente da Base: construtora com relacionamento comercial ativo com a Fator 4 ou a AltGruas. Uso gratuito sem limite de equipamentos enquanto durar o relacionamento.',
      '2. Cliente NeRo: construtora que contratou qualquer pacote do Projeto NeRo (Base, Implantação, Formação, Gestão ou Licença Parceira). Uso gratuito sem limite de equipamentos durante a vigência do pacote.',
      '3. Demonstração: empresa sem qualificação anterior. Uso gratuito por 30 dias corridos para 1 equipamento. Ao final dos 30 dias: novos registros são bloqueados e a conta permanece em modo de consulta e exportação, de forma permanente, até a conversão em cliente da base, cliente NeRo ou assinante. Os registros pertencem à construtora e a exportação é garantida a qualquer momento.',
      '4. Conversão: ao contratar serviços ou pacotes NeRo, o perfil é ampliado imediatamente e todos os dados e históricos do período de demonstração são preservados.',
    ],
  },
  {
    numero: '2',
    titulo: 'Titularidade dos Registros e Dados Operacionais',
    conteudo: [
      'Todos os dados brutos e registros operacionais inseridos no sistema relativos aos canteiros de obras, laudos de inspeção, fotografias comprobatórias de serviços, preenchimento de checklists e ordens de manutenção pertencem às respectivas partes contratantes conforme o contrato de prestação de serviços e locação vigente.',
      'A AltGruas Control mantém os registros como custodiante tecnológico para fins de rastreabilidade, integridade documental e suporte à governança dos equipamentos.',
    ],
  },
  {
    numero: '3',
    titulo: 'Direito de Exportação de Dados em até 10 Dias Corridos',
    conteudo: [
      'O cliente contratante ou gestor responsável tem o direito expressamente garantido de solicitar e obter a exportação integral de seus relatórios, laudos técnicos, cópias de checklists pré-operacionais e históricos das manutenções em formato digital estruturado.',
      'A disponibilização do arquivo completo para download ou transmissão segura dar-se-á em até 10 (dez) dias corridos a contar da solicitação formal via canal oficial de suporte da AltGruas.',
    ],
    destaque:
      'Garantia de exportação e interoperabilidade documental no prazo de até 10 dias corridos.',
  },
  {
    numero: '4',
    titulo: 'Custódia Documental Pós-Rescisão de 90 Dias',
    conteudo: [
      'Em caso de encerramento do contrato de locação, prestação de serviços ou rescisão do vínculo com a AltGruas Control, a plataforma assegura a custódia e preservação segura dos dados da respectiva conta pelo prazo improrrogável de 90 (noventa) dias corridos.',
      'Durante esse intervalo de 90 dias, a construtora ou gestor poderá requerer a extração final de todo o acervo histórico acumulado. Transcorrido o período de custódia e cumpridas as exigências legais cabíveis, as bases de dados poderão ser arquivadas ou expurgadas de acordo com as normas de privacidade e governança corporativa.',
    ],
  },
  {
    numero: '5',
    titulo: 'Confidencialidade, Sigilo Industrial e Segurança da Informação',
    conteudo: [
      'Todas as informações comerciais, cronogramas de obras, estratégias construtivas, relatórios de anomalias, dados técnicos de fabricantes e credenciais de colaboradores armazenadas no AltGruas Control são estritamente confidenciais.',
      'As partes comprometem-se a resguardar o sigilo e a não divulgar, transferir ou fornecer acesso a quaisquer terceiros não autorizados sobre informações obtidas através do aplicativo, exceto mediante ordem judicial expressa ou requisição fundamentada de órgãos fiscalizadores da fiscalização do trabalho (MTE/SIT).',
    ],
  },
  {
    numero: '6',
    titulo: 'Acesso Restrito e Credenciais Individuais Intransferíveis',
    conteudo: [
      'O acesso ao AltGruas Control é restrito a colaboradores e parceiros expressamente autorizados e cadastrados pela administração da AltGruas.',
      'O login (e-mail corporativo) e a senha de acesso são de uso estritamente pessoal e intransferível. É expressamente vedado o compartilhamento de senhas entre operadores, sinaleiros, técnicos de manutenção ou gestores.',
      'Cada registro efetuado no sistema (checklists, apontamentos de avarias, laudos e fotos) vincula a assinatura digital e o perfil do usuário logado, constituindo trilha de auditoria para fins de compliance e governança.',
    ],
    destaque:
      'O compartilhamento de senhas viola esta política e compromete a rastreabilidade exigida pelas Normas Regulamentadoras NR-18 e NR-35.',
  },
  {
    numero: '7',
    titulo: 'Disponibilidade, Modo Offline e Sincronização em Campo',
    conteudo: [
      'O aplicativo oferece suporte a trabalho offline progressivo em canteiros de obra com sinal intermitente ou ausente.',
      'Os apontamentos realizados offline são armazenados de forma temporária e segura no dispositivo móvel do técnico ou operador e deverão ser sincronizados com os servidores centrais assim que a conexão de dados for restabelecida.',
      'O aceite destes termos exige conexão ativa com a internet para validação e registro no banco de dados da AltGruas Control.',
    ],
  },
  {
    numero: '8',
    titulo: 'Atualizações destes Termos e Aceite Obrigatório',
    conteudo: [
      'A AltGruas reserva-se o direito de atualizar este instrumento em decorrência de revisões regulatórias das Normas Regulamentadoras (NR-18, NR-35), melhorias na plataforma ou adequações legais.',
      'Sempre que houver alteração material ou incremento de versão deste documento, será exigido novo aceite formal do usuário no momento do próximo acesso à plataforma antes de prosseguir ao conteúdo operacional.',
    ],
  },
]
