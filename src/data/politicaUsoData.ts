import {
  TEXTO_RESUMO_POLITICA_SECAO_11,
  CONTATO_PLANTAO_ALTGRUAS,
} from '@/services/politicaUsoService'

export const VERSAO_POLITICA_USO = '1.1 — 18 de outubro de 2026'
export const DATA_EMISSAO_POLITICA = '18 de outubro de 2026'
export const EMISSOR_POLITICA = 'AltGruas em conjunto com a Fator 4'

export interface SecaoPoliticaIntegral {
  numero: string
  titulo: string
  subtopicos?: string[]
  conteudo: string[]
  destaque?: string
}

export const POLITICA_USO_INTEGRAL: SecaoPoliticaIntegral[] = [
  {
    numero: '1',
    titulo: 'Finalidade e Natureza do AltGruas Control',
    conteudo: [
      'O AltGruas Control é uma solução digital desenvolvida em conjunto pela AltGruas e pela Fator 4, destinada à organização de controles operacionais, gestão técnica e apoio à rastreabilidade de gruas e elevadores de cremalheira em canteiros de obras.',
      'O aplicativo atua como ferramenta de apoio à rastreabilidade e organização de controles operacionais em conformidade com as diretrizes das Normas Regulamentadoras NR-18 e NR-35.',
      'O app registra e organiza informações; não substitui entrega técnica, laudo, ART ou avaliação de profissional habilitado, e não aprova operações ou equipamentos.',
    ],
    destaque:
      'Regra Fundamental: O AltGruas Control não promete certificação nem conformidade automática e não aprova nada — a liberação de qualquer equipamento depende indispensavelmente da avaliação e responsabilidade de profissional legalmente habilitado (PLH).',
  },
  {
    numero: '2',
    titulo: 'Perfis de Acesso no Portal da Construtora',
    conteudo: [
      'O acesso das construtoras parceiras e clientes ao portal é classificado nos seguintes perfis de uso:',
      '2.1. Cliente da Base: construtora com relacionamento comercial ativo com a Fator 4 ou a AltGruas (equipamento adquirido, contrato de manutenção, montagem, ascensão ou serviços contratados). Uso gratuito do sistema, sem limite de equipamentos cadastrados, enquanto o relacionamento comercial estiver ativo.',
      '2.2. Cliente NeRo: construtora que contratou qualquer pacote do Projeto NeRo (Base, Implantação, Formação, Gestão ou Licença Parceira). Uso gratuito do sistema, sem limite de equipamentos, durante a vigência do pacote.',
      '2.3. Demonstração: empresa que não se enquadra nos perfis anteriores. Uso gratuito por 30 (trinta) dias corridos a partir da ativação da conta, com cadastro limitado a 1 (um) equipamento.',
      '2.4. Acúmulo de Perfis: um mesmo cliente pode acumular perfis (exemplo: cliente da base que também contratou o NeRo). Prevalece sempre a condição mais ampla.',
    ],
    destaque:
      'Prevalece sempre a condição mais ampla: clientes da base e clientes NeRo usam gratuitamente sem limite de equipamentos cadastrados.',
  },
  {
    numero: '3',
    titulo: 'Qualificação do Cliente e Governança Comercial',
    conteudo: [
      'No cadastro de construtoras do sistema interno da AltGruas, constam as qualificações comerciais "Cliente da base" e "Cliente NeRo", com edição restrita a administradores e gestores da AltGruas.',
      'A marcação dessas caixas define automaticamente o perfil de acesso da construtora no app. Responsável pela marcação: administração e gestão comercial da AltGruas.',
      'Se nenhuma caixa estiver marcada e a conta não for qualificada como cliente ativo, a conta opera no perfil Demonstração (30 dias corridos, 1 equipamento).',
    ],
  },
  {
    numero: '4',
    titulo: 'Regras e Limites do Modo Demonstração',
    conteudo: [
      '4.1. Limite de Frota: a conta em demonstração permite cadastrar e vincular no máximo 1 (um) equipamento.',
      '4.2. Período de Ativação: uso gratuito por 30 (trinta) dias corridos a partir da ativação da conta.',
      '4.3. Funcionalidades da Demonstração: no período de 30 dias, a conta de demonstração permite o registro de checklist pré-operação, inspeções, ocorrências e consultas à ficha técnica do equipamento demonstrado. Recursos de gestão multiobra, indicadores e integração NeRo ficam reservados aos perfis de cliente.',
      '4.4. Transição para Modo Consulta Permanente: ao final dos 30 dias corridos, novos registros são bloqueados e a conta permanece em modo de consulta e exportação, de forma permanente, até a conversão em cliente da base, cliente NeRo ou assinante. Os registros pertencem à construtora e a exportação é garantida a qualquer momento.',
      '4.5. Bloqueio de novos registros: durante a consulta permanente, novos registros técnicos do prontuário (checklists, inspeções, ocorrências, fotos e alterações) e cadastro de novos equipamentos ficam bloqueados, mantendo-se irrestrita a visualização e emissão de relatórios.',
    ],
    destaque: `Tentativa de cadastrar 2º equipamento na Demonstração: bloqueada com aviso para contato com o ${CONTATO_PLANTAO_ALTGRUAS.textoContato}.`,
  },
  {
    numero: '5',
    titulo: 'Conversão Comercial e Preservação Integral de Dados',
    conteudo: [
      'Ao contratar qualquer serviço da Fator 4/AltGruas ou qualquer pacote NeRo, o perfil da construtora é atualizado imediatamente no sistema por admin/gestor.',
      'TODOS os dados, históricos, checklists, inspeções, relatórios e fotos do período de demonstração são integralmente preservados.',
      'Todos os limites são removidos imediatamente, sem necessidade de recadastro ou perda de apontamentos operacionais.',
    ],
  },
  {
    numero: '6',
    titulo: 'Titularidade dos Dados e Custódia Documental',
    conteudo: [
      '6.1. Titularidade: Todos os registros operacionais pertencem à respectiva empresa construtora e podem ser exportados a qualquer momento em formato digital.',
      '6.2. Custódia: A AltGruas e a Fator 4 mantêm os registros como custodiantes tecnológicos de apoio à rastreabilidade.',
      '6.3. Prazo de Exportação: A construtora tem o direito garantido de solicitar e obter a exportação integral de relatórios em até 10 dias corridos.',
      '6.4. Consulta Permanente Pós-Demonstração: Concluídos os 30 dias de trial, a conta permanece em modo de consulta e exportação indefinidamente, sem expiração da janela de leitura e sem suspensão automática da conta.',
      '6.5. Arquivamento e Segurança: Todos os registros operacionais são custodiados com segurança tecnológica e integridade histórica para suporte à governança e conformidade regulamentar.',
    ],
  },
  {
    numero: '7',
    titulo: 'Encerramento de Contrato ou Pacote NeRo (Seção 9.1)',
    conteudo: [
      'Em caso de encerramento do contrato comercial de prestação de serviços ou expiração do pacote NeRo, a conta da construtora:',
      'a) Muda para o perfil Demonstração (30 dias corridos, 1 equipamento); OU',
      'b) Tem seu acesso suspenso,',
      'conforme a decisão comercial registrada pela gestão da AltGruas no cadastro do cliente.',
      'Em qualquer das hipóteses, a política garante a preservação de dados pelo prazo regulamentar para fins de segurança jurídica e histórico técnico.',
    ],
  },
  {
    numero: '8',
    titulo: 'Segurança da Informação, Sigilo e Credenciais Individuais',
    conteudo: [
      'O login e senha são de uso pessoal e intransferível. É expressamente vedado o compartilhamento de credenciais.',
      'Cada registro efetuado vincula o perfil do autor, compondo trilha de auditoria digital indispensável para a governança das operações em canteiro de obras.',
    ],
  },
  {
    numero: '9',
    titulo: 'Suporte, Plantão de Atendimento e Canais Oficiais',
    conteudo: [
      'Para conversão de planos, ativação de pacotes NeRo, contratação de serviços técnicos ou dúvidas sobre esta política, o canal oficial permanente é:',
      `• ${CONTATO_PLANTAO_ALTGRUAS.nome}`,
      `• Telefone / WhatsApp: ${CONTATO_PLANTAO_ALTGRUAS.telefone}`,
      `• E-mail: ${CONTATO_PLANTAO_ALTGRUAS.email}`,
    ],
  },
  {
    numero: '10',
    titulo: 'Vigência e Atualizações',
    conteudo: [
      'Versão 1.1 — 18 de outubro de 2026, emitida pela AltGruas em conjunto com a Fator 4 (atualização da regra do fim do trial para Consulta Permanente — Opção C).',
      'A versão vigente deste documento estará sempre disponível no aplicativo para consulta pública e de todos os usuários cadastrados.',
    ],
  },
  {
    numero: '11',
    titulo: 'Resumo Institucional da Política (Exibição no App)',
    conteudo: [TEXTO_RESUMO_POLITICA_SECAO_11],
    destaque: 'Texto de síntese oficial para consulta direta em rodapés, gates e fichas técnicas.',
  },
]
