import { TEXTO_DISCLAIMER_CONFORMIDADE } from '@/components/DisclaimerConformidade'

import {
  TEXTO_RESUMO_POLITICA_SECAO_11,
  CONTATO_PLANTAO_ALTGRUAS,
} from '@/services/politicaUsoService'

export const VERSAO_TERMOS_ATUAL = '2.1 — 05 de novembro de 2026'
export const DATA_VIGENCIA_TERMOS = '05 de novembro de 2026'
export const EMISSOR_TERMOS = 'AltGruas Equipamentos e Locações Ltda em conjunto com a Fator 4'

export interface SecaoTermo {
  numero: string
  titulo: string
  conteudo: string[]
  destaque?: string
}

export const SECOES_TERMOS_USO: SecaoTermo[] = [
  {
    numero: '1',
    titulo: 'Identificação do Serviço, Natureza da Plataforma e Objeto',
    conteudo: [
      'A plataforma AltGruas Control é um software como serviço (SaaS) operacional desenvolvido pela AltGruas em conjunto com a Fator 4, destinado à gestão operacional de frotas, histórico de equipamentos de elevação (gruas e elevadores de cremalheira), organização de apontamentos de canteiro, ordens de serviço e apoio à rastreabilidade técnica documental.',
      TEXTO_RESUMO_POLITICA_SECAO_11,
      `Atendimento técnico e operacional permanente: ${CONTATO_PLANTAO_ALTGRUAS.textoContato} (e-mail: ${CONTATO_PLANTAO_ALTGRUAS.email}).`,
    ],
    destaque:
      'Clientes da base e clientes NeRo utilizam a plataforma sem limite de equipamentos. Não clientes podem usufruir de período de demonstração por 30 dias para 1 equipamento, mantendo posterior acesso para consulta e exportação de seus dados.',
  },
  {
    numero: '2',
    titulo: 'Diretriz Regulatória NeRo e Limitação Expressa de Responsabilidade',
    conteudo: [
      TEXTO_DISCLAIMER_CONFORMIDADE,
      'A plataforma AltGruas Control funciona estritamente como instrumento de apoio à organização, histórico e rastreabilidade conforme as diretrizes operacionais das Normas Regulamentadoras NR-18 (Condições de Segurança e Saúde no Trabalho na Indústria da Construção) e NR-35 (Trabalho em Altura).',
      'O sistema em nenhuma hipótese emite certificações automáticas de conformidade legal, tampouco aprova, libera ou atesta a integridade mecânica ou estrutural de máquinas. Toda liberação técnica e operacional de grua ou elevador de cremalheira para trabalho em canteiro de obras depende indispensavelmente de inspeção presencial, laudo pericial, formalização de entrega técnica e emissão de Anotação de Responsabilidade Técnica (ART) por Profissional Legalmente Habilitado (Engenheiro Mecânico / Segurança do Trabalho).',
      'A AltGruas e seus desenvolvedores não respondem por acidentes, paralisações de obra, decisões de engenharia ou descumprimento de normas regulamentadoras praticados por usuários ou operadores no canteiro.',
    ],
    destaque:
      'O AltGruas Control não certifica nem aprova equipamentos: a liberação depende exclusivamente de profissional legalmente habilitado em campo.',
  },
  {
    numero: '3',
    titulo: 'Perfis de Usuários Autorizados e Escopo de Acesso',
    conteudo: [
      'O acesso à plataforma é estritamente condicionado ao credenciamento prévio realizado pela administração da AltGruas ou por representantes autorizados, abrangendo os seguintes perfis operacionais:',
      '1. Administrador AltGruas: coordenação técnica, gestão de clientes, equipamentos, faturamento, aprovações e auditoria global.',
      '2. Gestor AltGruas: operação comercial, cadastros operacionais e acompanhamento de chamados.',
      '3. Técnicos de Manutenção e de Diagnóstico: execução de ordens de serviço, vistorias, registros de horímetro, inserção de evidências e preenchimento de checklists em campo.',
      '4. Construtoras e Clientes Contratantes (Representante Legal, Engenheiro Residente, SST e Mestre de Obra): consulta a fichas técnicas dos equipamentos alocados na respectiva obra, abertura de chamados, visualização de laudos técnicos e acompanhamento de intervenções.',
      '5. Locadoras Parceiras: gestão de equipamentos próprios ou locados sob seu escopo de contratação.',
      '6. Licenciados Whitelabel (Marca Completa): empresas que contrataram a licença de uso para operação com sua própria identidade visual, mantidas as regras técnicas deste termo.',
    ],
  },
  {
    numero: '4',
    titulo: 'Obrigações e Deveres do Usuário',
    conteudo: [
      'São deveres fundamentais de todos os usuários credenciados no AltGruas Control:',
      'a) Fornecer e manter dados verdadeiros, completos e atualizados em seus cadastros e apontamentos de campo.',
      'b) Guardar absoluto sigilo de suas credenciais individuais de acesso (login e senha), sendo expressamente vedado o compartilhamento entre colaboradores, operadores ou terceiros.',
      'c) Registrar com exatidão técnica as condições reais observadas nos equipamentos inspecionados, sem omissão de desvios, anomalias ou interrupções de operação necessárias.',
      'd) Não utilizar a ferramenta para fins ilícitos, engenharia reversa, tentativa de violação de segurança ou transmissão de arquivos maliciosos.',
      'e) Respeitar os direitos de propriedade intelectual da AltGruas, da Fator 4 e das metodologias NeRo incorporadas ao sistema.',
    ],
    destaque:
      'O compartilhamento de credenciais de acesso anula a rastreabilidade individual exigida pelas normas de segurança do trabalho.',
  },
  {
    numero: '5',
    titulo: 'Uso de Câmera, Fotografias, Geolocalização e Armazenamento Local',
    conteudo: [
      'Para viabilizar a rastreabilidade documental dos atendimentos de campo e a emissão de relatórios técnicos, o aplicativo utiliza recursos do dispositivo móvel do usuário mediante sua autorização prévia no sistema operacional:',
      'a) Câmera e Armazenamento do Dispositivo: captura e upload de fotos comprobatórias das intervenções, peças substituídas, placas de identificação e checklists de segurança.',
      'b) Geolocalização e Registro Temporal: marcação de data, hora e coordenadas geográficas no momento do check-in, check-out e captura de fotos, constituindo prova de comparecimento técnico no canteiro da obra.',
      'c) Armazenamento Local (PWA / Cache): gravação segura de dados temporários no dispositivo do técnico para viabilizar operação offline em subsolos ou áreas de canteiro sem sinal de internet, com sincronização automática tão logo haja conexão.',
    ],
  },
  {
    numero: '6',
    titulo: 'Titularidade dos Registros Operacionais e Garantia de Exportação',
    conteudo: [
      'Todos os dados operacionais inseridos no sistema referentes aos canteiros de obras, históricos de manutenções, apontamentos preventivos, fotografias de ordens de serviço e preenchimento de checklists pertencem exclusivamente à respectiva construtora ou empresa contratante.',
      'A AltGruas Control atua como custodiante técnica e garante ao cliente contratante o direito de solicitar e obter a exportação integral de seus relatórios, laudos e históricos em formato digital estruturado.',
      'O prazo máximo para disponibilização do pacote de exportação completo é de até 10 (dez) dias corridos após solicitação formal ao suporte da AltGruas.',
      'Em caso de rescisão ou encerramento de contrato, a plataforma assegura a custódia segura do acervo pelo prazo de 90 (noventa) dias corridos, viabilizando o download final das informações.',
    ],
    destaque:
      'Garantia de exportação e interoperabilidade documental no prazo de até 10 dias corridos; custódia pós-rescisão mantida por 90 dias.',
  },
  {
    numero: '7',
    titulo: 'Regime Whitelabel (Marca Completa)',
    conteudo: [
      'Empresas que contratam a Licença Whitelabel recebem autorização não exclusiva e revogável para aplicação de sua marca comercial (logotipo, denominação e cores) no portal e na capa de acesso de seus clientes.',
      'A contratação da licença whitelabel não transfere a titularidade do código-fonte, infraestrutura, patentes ou metodologias do AltGruas Control ou do Projeto NeRo, mantendo-se a responsabilidade operacional e legal de cada licenciado sobre seus próprios canteiros e equipamentos.',
    ],
  },
  {
    numero: '8',
    titulo: 'Vigência Mínima de 12 Meses, Forma de Pagamento e Rescisão Antecipada',
    conteudo: [
      'As licenças comerciais do AltGruas Control têm PRAZO MÍNIMO DE VIGÊNCIA DE 12 (DOZE) MESES, contados da data de início da licença.',
      'A cobrança é MENSAL e o pagamento pode ser realizado por BOLETO BANCÁRIO OU PIX, conforme a escolha do licenciado a cada ciclo. O prazo mínimo de 12 meses é do CONTRATO e não se confunde com a periodicidade mensal da cobrança: o contrato não pode ser encerrado pelo licenciado antes do fim dos 12 meses, salvo nas hipóteses abaixo.',
      'RESCISÃO ANTECIPADA: o licenciado pode encerrar o contrato antes do fim do prazo mínimo, SEM QUALQUER MULTA, desde que comunique a AltGruas com AVISO PRÉVIO DE 30 (TRINTA) DIAS. O acesso permanece ativo durante o período de aviso prévio e a cobrança é devida somente até a data efetiva de encerramento.',
      'O VALOR DO SETUP DE IMPLANTAÇÃO NÃO É DEVOLVIDO, no todo ou em parte, em caso de rescisão antecipada, pois remunera atividade de cadastro, configuração e treinamento já executada.',
      'Decorrido o prazo mínimo de 12 meses, a licença passa a vigorar por prazo indeterminado, com renovação mensal e possibilidade de encerramento por qualquer das partes mediante aviso prévio de 30 (trinta) dias, sem multa.',
      'O licenciado permanece responsável pelo pagamento das mensalidades vencidas e não quitadas até a data efetiva de encerramento, independentemente do motivo da rescisão.',
    ],
    destaque:
      'Cobrança mensal por boleto ou PIX, contrato de 12 meses. Sair antes: sem multa, com aviso prévio de 30 dias; o setup de implantação não é devolvido.',
  },
  {
    numero: '9',
    titulo: 'Suspensão, Cancelamento e Encerramento de Contas',
    conteudo: [
      'A AltGruas poderá suspender temporariamente ou encerrar o acesso à plataforma em caso de: inadimplemento contratual; violação comprovada das obrigações deste termo; inserção deliberada de informações falsas que comprometam a segurança de terceiros; ou determinação de autoridade judicial ou regulatória competente.',
      'A suspensão do acesso não exime as partes das obrigações de sigilo e das responsabilidades civis e penais decorrentes dos atos praticados durante a vigência do cadastro.',
      'A rescisão antecipada promovida pelo LICENCIADO segue a cláusula 8: sem multa, mediante aviso prévio de 30 dias, sem devolução do setup de implantação.',
    ],
  },
  {
    numero: '10',
    titulo: 'Atualizações dos Termos e Reaceite Obrigatório',
    conteudo: [
      'Estes Termos de Uso poderão ser alterados para refletir melhorias do aplicativo, novas exigências normativas (incluindo revisões de NR-18 e NR-35) ou adequações legislativas.',
      'Sempre que houver alteração substantiva e publicação de nova versão dos termos, será exigido reaceite obrigatório de todos os usuários no próximo acesso antes de prosseguir às telas operacionais.',
    ],
  },
  {
    numero: '11',
    titulo: 'Foro de Eleição e Legislação Aplicável',
    conteudo: [
      'Estes Termos de Uso são regidos pelas leis da República Federativa do Brasil, em especial o Marco Civil da Internet (Lei nº 12.965/2014), a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018) e a legislação trabalhista/normativa aplicável.',
      'Fica eleito o Foro da Comarca da sede da AltGruas Control para dirimir quaisquer litígios oriundos deste instrumento, com expressa renúncia a qualquer outro, por mais privilegiado que seja.',
    ],
  },
]
