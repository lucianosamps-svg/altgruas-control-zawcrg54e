/**
 * REGRA PERMANENTE DO DONO DO PRODUTO (AltGruas Control):
 * =======================================================
 * A CADA PUBLICAÇÃO / RELEASE DE NOVA VERSÃO:
 * 1. O desenvolvedor DEVE atualizar a constante VERSAO_ATUAL neste arquivo.
 * 2. O desenvolvedor DEVE adicionar as notas da nova versão no topo do array HISTORICO_NOTAS_VERSAO,
 *    descrevendo em português simples O QUE MUDOU para o usuário.
 * 3. Mantenha também sincronizado o arquivo public/version.json e package.json ("version").
 *
 * O aviso de atualização do app consulta este arquivo central e exibe o que foi atualizado
 * para todo usuário que abre o app com uma versão mais recente do que a última que ele já viu.
 */

export interface NotaVersao {
  versao: string
  data: string
  titulo: string
  resumo: string
  mudancas: string[]
}

/**
 * Versão atual publicada do AltGruas Control
 */
export const VERSAO_ATUAL = '0.0.257'

/**
 * Histórico de notas de versão em português.
 * A versão mais recente DEVE ficar sempre na primeira posição (índice 0).
 */
export const HISTORICO_NOTAS_VERSAO: NotaVersao[] = [
  {
    versao: '0.0.257',
    data: '03/12/2026',
    titulo: 'POPs NeRo e Matriz POP NeRo saem do app: entra a aba Projeto NeRo',
    resumo:
      'O NeRo passou a ser um produto vendido separadamente, com ferramenta própria, e as duas telas de consulta de procedimentos deixaram de fazer parte do AltGruas Control. No lugar delas, uma aba aberta a todos os perfis apresenta o projeto NeRo: o que é, o que a construtora recebe e como acontece a implantação.',
    mudancas: [
      'Novo: aba "Projeto NeRo", aberta a todos os perfis, apresenta o produto e o caminho de contato.',
      'Removido do menu: as abas "POPs NeRo" e "Matriz POP NeRo" não aparecem mais para nenhum perfil, incluindo o administrador.',
      'Quem abrir um link antigo de POPs NeRo ou Matriz POP NeRo é levado à aba de apresentação do projeto.',
      'Atualizado: textos de ajuda, FAQ e tutorial passam a indicar a aba Projeto NeRo em vez das telas retiradas.',
    ],
  },
  {
    versao: '0.0.253',
    data: '28/11/2026',
    titulo: 'Acesso do administrador estabilizado: o app não desloga mais sozinho',
    resumo:
      'Relatamos que administradores eram devolvidos à tela de login mesmo com a sessão válida. A causa: falhas momentâneas de rede ao carregar o perfil ou verificar o aceite dos Termos eram tratadas como se a conta fosse inválida ou os Termos não aceitos. Agora essas verificações são repetidas automaticamente e a sessão nunca é descartada por um erro passageiro.',
    mudancas: [
      "Corrigido: falha momentânea de rede ao carregar o perfil não mostra mais 'Conta sem perfil definido' para quem tem conta válida — a consulta é repetida até 3 vezes antes de reportar problema.",
      "Corrigido: falha de rede na verificação dos Termos de Uso não exibe mais o fluxo de aceite nem o botão 'Sair da conta' como se fosse pendência real — o app aguarda e oferece 'Tentar novamente'.",
      'Reforçado: a sessão ativa nunca é descartada por erro de consulta; o usuário autenticado permanece dentro do app.',
      'Melhorado: telas de espera agora explicam o que aconteceu, em português, com botão para tentar de novo.',
    ],
  },
  {
    versao: '0.0.252',
    data: '28/11/2026',
    titulo: 'Recuperação de senha reparada: o e-mail volta a chegar',
    resumo:
      'Quem clicava em "Esqueci minha senha" não recebia o e-mail para definir uma nova senha. O problema estava no endereço de retorno do link: quando o app era aberto pelo domínio próprio (app.altgruas.com.br), o link de recuperação apontava para um endereço não autorizado no servidor de acesso — e o e-mail nem era enviado. Além disso, se o envio falhasse, a tela fingia que havia enviado.',
    mudancas: [
      'Corrigido: o e-mail de recuperação volta a ser enviado, com link que abre o app direto na tela de definir a nova senha.',
      'Corrigido: se o envio falhar por qualquer motivo, a tela mostra uma mensagem de erro clara em português — nunca mais finge que enviou.',
      'Melhorado: a confirmação na tela agora é honesta: diz que o pedido foi registrado e que, se o e-mail estiver cadastrado, o link chega em alguns minutos (evita expor quais e-mails existem no sistema).',
      'Reforçado: na tela "Definir nova senha" o link vencido ou já usado continua sendo detectado, com orientação para pedir um novo.',
    ],
  },
  {
    versao: '0.0.251',
    data: '27/11/2026',
    titulo: 'Pedidos de acesso aparecem no sino de notificações',
    resumo:
      'Quando alguém pede acesso ao app, o administrador e o gestor AltGruas agora veem um aviso no sino de notificações — mesmo que só abram o app horas depois do pedido. E se algo falhar ao solicitar acesso, a tela mostra uma mensagem de erro clara em vez de ficar em silêncio.',
    mudancas: [
      "Novo: bloco 'N pedidos de acesso ao app' no sino de notificações do admin/gestor, listando quantos pedidos estão aguardando aprovação e apontando para a fila de acessos.",
      'Novo: o aviso vem do banco de dados, então ele persiste — o pedido feito de manhã continua visível no fim do dia, até alguém aprovar ou recusar.',
      'Corrigido: erros ao solicitar acesso agora aparecem com mensagem clara em português, sem engolir a falha.',
      'Corrigido: o app voltou a compilar depois de um erro de build da versão anterior (ícone não importado no Layout).',
    ],
  },
  {
    versao: '0.0.247',
    data: '24/11/2026',
    titulo: 'Observações do relatório editáveis pelo administrador',
    resumo:
      'O administrador AltGruas agora pode corrigir ou completar as observações do relatório de atendimento mesmo depois de o atendimento ter sido finalizado e o relatório emitido — sem precisar mexer no checklist, nas fotos ou nas assinaturas.',
    mudancas: [
      "Novo: no relatório do atendimento técnico, o administrador ganhou o botão 'Editar observações'. Ele abre o campo para edição com botões Salvar e Cancelar e grava direto no relatório.",
      'Regra mantida: a edição após a conclusão continua exclusiva do administrador — gestor e técnico veem o campo somente leitura.',
      'Corrigido: para o administrador, o cartão de Observações aparece mesmo quando o relatório foi emitido sem texto, permitindo preencher depois.',
    ],
  },
  {
    versao: '0.0.245',
    data: '22/11/2026',
    titulo: 'Aba de Suporte e ícones do app',
    resumo:
      'Chegou a aba Suporte: qualquer pessoa relata um problema, envia uma sugestão ou fala de qualquer coisa da operação — e acompanha a resposta no próprio app. Os ícones de instalação também foram refeitos.',
    mudancas: [
      'Novo: aba Suporte no menu, aberta a todos os perfis. Escolha o tipo (algo não funcionou, sugestão, elogio ou outro), descreva e, se quiser, anexe um print da tela.',
      'Novo: ao enviar, o app registra sozinho a tela, o navegador e a versão — você não digita nada técnico.',
      "Novo: em 'Meus chamados' você acompanha o status (Aberto, Em análise, Resolvido) e lê a resposta da equipe no mesmo lugar.",
      'Melhorado: os ícones de instalação do app foram gerados nos tamanhos que o Android e o iPhone exigem, com versão própria para o atalho da tela inicial.',
    ],
  },
  {
    versao: '0.0.237',
    data: '19/11/2026',
    titulo: 'Trocar de perfil ficou um clique — e a lista de usuários ficou limpa',
    resumo:
      'Ao escolher um perfil no seletor do topo, o app entra nele na hora: não pede mais senha. E a lista de Usuários voltou a mostrar apenas as pessoas reais, sem as contas internas de simulação.',
    mudancas: [
      'Corrigido: escolher um perfil no seletor do topo agora entra direto, sem pedir senha de administrador. A troca já era segura no servidor — só o administrador real consegue simular —, então a senha só atrapalhava.',
      'Corrigido: a lista de Usuários não mostra mais as contas de simulação (persona-admin, persona-gestor e as demais). Elas existem só para o seletor de perfil e não são pessoas da operação.',
      "Corrigido: o perfil 'Gestor' voltou a aparecer no seletor de perfil.",
      "Novo: a persona de SC passou a se chamar 'Fator 4 (gestor SC)' — é a Fator 4 quem opera o app no estado, como dona da marca, sem repasse.",
    ],
  },
  {
    versao: '0.0.233',
    data: '18/11/2026',
    titulo: 'Trocou de perfil no topo? Agora é o perfil de verdade',
    resumo:
      'O seletor de perfil do topo deixou de ser só um rótulo na tela: ao escolher um perfil, o administrador entra naquele perfil com sessão real, sem tela de login aparecendo, e volta ao seu com um clique. E as abas do menu não somem mais por causa do perfil.',
    mudancas: [
      "Corrigido: ao escolher um perfil no seletor do topo, o app entra mesmo naquele perfil. Antes ele trocava só o nome na tela e continuava lendo tudo como administrador — era por isso que o teste 'mentia'.",
      'Corrigido: a troca é oculta. Você digita sua senha de administrador uma vez, confirma, e o app reabre já naquele perfil — sem tela de login ou logout.',
      "Corrigido: o botão 'Voltar ao meu perfil' continua funcionando mesmo depois de recarregar a página.",
      'Regra restaurada: TODA aba do menu fica sempre visível, para todo perfil. O que muda é o conteúdo — a função, a mensagem "seu perfil não tem acesso a esta função" ou "faça o upgrade da sua conta".',
      'Corrigido: o gestor parceiro voltou a ver Cadastros e as demais abas. Ele não conseguia cadastrar construtora, equipamento nem obra porque o menu dele tinha sido reduzido a dois itens.',
      'Corrigido: abrir uma aba sem permissão mostra o motivo na própria tela; o app não devolve mais a pessoa para a home sem explicação.',
      "Removido: o painel 'Simulação de Perfis' da barra lateral. Ele era uma segunda solução para a mesma coisa — o seletor do topo é o caminho oficial e agora funciona de verdade.",
    ],
  },
  {
    versao: '0.0.228',
    data: '17/11/2026',
    titulo: 'Simulação de Perfis: o admin entra na visão de cada perfil',
    resumo:
      'Novo painel exclusivo do administrador para avaliar o que cada perfil vê no app. Com login e senha criados só para isso, o admin entra na conta do perfil, vê exatamente o que ele vê e volta ao próprio perfil com um clique — sem risco de perder a sessão se errar a senha.',
    mudancas: [
      "Novo: painel 'Simulação de Perfis' no menu do administrador — um cartão por perfil (gestor, representante legal, engenheiro, técnicos, operador, sinaleiro e outros).",
      'Novo: para cada perfil, o admin define a senha da conta de simulação no próprio painel, antes de simular.',
      "Novo: ao simular, o app avisa com o banner fixo 'Você está simulando o perfil X' e traz o botão para voltar ao perfil de administrador.",
      'Segurança: a senha do administrador é conferida no servidor ANTES de sair da sessão — senha errada não desloga mais o admin.',
      'As contas de simulação passam pelas mesmas regras de acesso do perfil real: nada de permissão extra durante a simulação.',
    ],
  },
  {
    versao: '0.0.226',
    data: '17/11/2026',
    titulo: 'Construtora com múltiplos gestores e painel de gestão no menu',
    resumo:
      "No cadastro de construtora agora é possível escolher um ou mais gestores parceiros — a gestão vale pelo lugar da obra, não pelo CNPJ de quem constrói. O administrador ganhou o painel 'Ver como gestor' no menu e os avisos de upgrade voltaram aos recursos premium do portal.",
    mudancas: [
      'Novo: no cadastro/edição de construtora, multi-seleção de gestores parceiros — a carteira do gestor segue a OBRA, não o CNPJ da construtora. Quando o próprio gestor cadastra, ele já entra na gestão automaticamente.',
      "Novo: menu 'Ver como gestor' para o administrador — escolhe o gestor no seletor e acompanha a carteira dele em modo somente-leitura.",
      'Novo: avisos de upgrade com os contatos do Plantão AltGruas nos recursos premium do portal (indicadores avançados, gestão NeRo, multiobra e banner de demonstração).',
      'Corrigido: carregamento do app — as áreas de cadastro (usuários, obras, equipamentos) voltaram ao menu do administrador.',
    ],
  },
  {
    versao: '0.0.222',
    data: '16/11/2026',
    titulo: 'Meu Perfil Técnico: o administrador volta a ver todos os técnicos',
    resumo:
      'Corrigido: ao abrir "Meu Perfil Técnico" como administrador, aparecia apenas 1 técnico. Agora a tela lista todos os técnicos cadastrados e permite abrir a ficha completa de qualquer um.',
    mudancas: [
      "Corrigido: o administrador vê TODOS os técnicos cadastrados em 'Meu Perfil Técnico' — antes aparecia só o primeiro da lista.",
      'Novo: seletor de técnicos no topo da tela — clique num técnico para ver a ficha completa dele (contato, currículo, agenda e certificados).',
      'A agenda da tela passa a mostrar os atendimentos do técnico selecionado (quando ele está vinculado a um usuário), em vez de sempre os do usuário logado.',
      'Técnico logado continua vendo somente o próprio perfil, como antes.',
    ],
  },
  {
    versao: '0.0.221',
    data: '16/11/2026',
    titulo: 'Atendimento concluído: corrigir data/hora agora é só do admin',
    resumo:
      'Novo botão "Editar data/hora" para o administrador corrigir data, horário e horas de chegada/saída de um atendimento já finalizado — o relatório e a agenda acompanham. E as alterações depois da conclusão ficaram restritas ao admin.',
    mudancas: [
      "Novo: no atendimento finalizado, o administrador tem o botão 'Editar data/hora' — ajusta data, horário previsto e horas de chegada/saída, com a duração recalculada.",
      'O relatório vinculado e a agenda do técnico passam a mostrar imediatamente a data/hora corrigida.',
      'Regra nova: anexar fotos ou vídeos num atendimento já concluído agora é exclusividade do administrador — antes gestor e técnico participante também podiam.',
      'Corrigido: num atendimento concluído sem observações, o texto de instrução do campo (que parecia conteúdo) não aparece mais.',
      'Cliente (representante legal) continua só visualizando — nenhuma ação de edição ou anexo depois da conclusão.',
    ],
  },
  {
    versao: '0.0.219',
    data: '16/11/2026',
    titulo: 'Anexar evidências depois: seletor e envio agora em uma única vez',
    resumo:
      'Corrigido: ao anexar fotos ou vídeos num atendimento já concluído, o seletor de arquivos abria duas vezes e a mídia subia em dobro. Agora abre uma vez, sobe uma vez e entra no agendamento e no relatório — sem duplicar.',
    mudancas: [
      'Corrigido: o seletor de arquivos abre uma única vez ao anexar mídia num atendimento concluído.',
      'Corrigido: cada foto/vídeo é enviada ao servidor uma única vez — antes subia em dobro.',
      'Novo: a mesma mídia nunca aparece duas vezes na galeria do atendimento, mesmo se tentar anexar o arquivo de novo.',
      'O selo "Anexada depois" continua marcando no app e no PDF o que foi incluído após a conclusão.',
    ],
  },
  {
    versao: '0.0.214',
    data: '16/11/2026',
    titulo: 'Módulo Obra: o prazo da obra medido pela ascensão da grua',
    resumo:
      'Cada obra agora mostra se vai entregar no prazo: lajes vencidas, desvio em dias, projeção de término e contagem regressiva da desmontagem — sem ninguém digitar no canteiro.',
    mudancas: [
      "Novo: painel 'Prazo da Obra' dentro da obra, no app interno e no portal da construtora.",
      'Novo: quatro números — lajes vencidas / total, desvio acumulado em dias, projeção de término e dias até a desmontagem.',
      'Novo: linha do tempo das ascensões, com a data agendada e a data em que a equipe fez check-in no canteiro.',
      'Novo: o construtor escolhe a régua da obra — laje (estrutura), paletes içados (fechamento) ou acabamento (ambiente/apto).',
      'Novo: quatro campos de configuração na obra — pavimentos, passo da ascensão, data da desmontagem e régua.',
      'A posição da obra nasce do serviço: o planejado é o agendamento, o realizado é o check-in. Ninguém no canteiro preenche nada.',
      "O app não inventa: quando não há ascensão há mais de 21 dias, mostra 'sem ascensão registrada desde…' em vez de projetar com dado velho.",
      'Corrigido: salvar a configuração da obra avisa quando o banco bloqueia, em vez de parecer que salvou.',
    ],
  },
  {
    versao: '0.0.199',
    data: '12/11/2026',
    titulo: 'Fotos do atendimento não se perdem mais',
    resumo:
      'Corrigido: as fotos subiam para o servidor mas não eram vinculadas ao atendimento, e o relatório saía sem imagem.',
    mudancas: [
      'Corrigido: a foto passa a ser vinculada ao atendimento no momento em que sobe — antes o vínculo podia falhar em silêncio.',
      'Corrigido: quando a gravação falha, o técnico recebe um aviso claro em vez de achar que a foto foi salva.',
      'Corrigido: salvar fotos não sobrescreve mais o checklist que o técnico acabou de preencher.',
      'Corrigido: foto sem endereço de acesso agora dá erro visível, em vez de ser gravada em branco.',
      'Recuperadas 13 fotos de um atendimento de 10/11 que tinha ido para o relatório sem nenhuma imagem.',
    ],
  },
  {
    versao: '0.0.197',
    data: '12/11/2026',
    titulo: 'Correção: acesso restrito indevido',
    resumo:
      'Corrigido o erro que mostrava "Conta sem perfil definido" para administradores e demais perfis.',
    mudancas: [
      'Corrigido: admin, gestor, técnico e cliente voltaram a entrar normalmente no app.',
      'Causa: a leitura do perfil passou a ter duas ligações possíveis com a tabela de clientes e a consulta ficou ambígua; agora a ligação correta é indicada explicitamente.',
    ],
  },
  {
    versao: '0.0.195',
    data: '12/11/2026',
    titulo: 'Território do gestor e painel de canais',
    resumo:
      'O app agora sabe de onde cada gestor é gestor: território no perfil, página própria para o gestor e painel de canais para o administrador.',
    mudancas: [
      'Novo: cada gestor tem território (UF) e o selo aparece no perfil — "Gestor · SP", "White label · GO/DF/TO".',
      'Novo: "Minha gestão" — o gestor vê só a carteira e o repasse do território dele.',
      'Novo: "Canais e territórios" (administrador) — todos os territórios, a carteira de cada um e o repasse do mês.',
      'Novo: três tipos de canal — operação própria (SC), gestor comissionado (Ivan 50%, demais 40%) e white label (mensalidade fixa, sem comissão).',
      'Corrigido: o gestor deixa de enxergar a operação inteira da AltGruas; o recorte é aplicado no banco de dados.',
    ],
  },
  {
    versao: '0.0.193',
    data: '10/11/2026',
    titulo: 'Troca de senha e recuperação de acesso',
    resumo:
      'Troca de senha self-service e link de recuperação de acesso sem depender de suporte manual.',
    mudancas: [
      "Novo: 'Alterar senha' no menu do usuário para qualquer usuário logado trocar a própria senha com segurança.",
      "Novo: 'Esqueci minha senha' na tela de login para solicitar e-mail de recuperação de acesso.",
    ],
  },
  {
    versao: '0.0.186',
    data: '05/11/2026',
    titulo: 'Contrato de 12 meses e transparência na vigência',
    resumo:
      'Prazo mínimo de 12 meses visível no checkout, termos de uso e painel, com cobrança mensal por boleto ou PIX.',
    mudancas: [
      'Checkout com bloco do prazo mínimo de 12 meses e aceite explícito obrigatório.',
      'Painel administrativo com coluna de vigência, meses restantes e aviso prévio.',
      'Termos de Uso 2.1 com regras claras de rescisão antecipada sem multa.',
    ],
  },
]

/**
 * Retorna as notas de uma versão específica ou da versão atual se não for informada.
 */
export function obterNotasVersaoAtual(versao?: string): NotaVersao | undefined {
  const alvo = (versao || VERSAO_ATUAL).replace(/^v/i, '').trim()
  return HISTORICO_NOTAS_VERSAO.find((n) => n.versao.replace(/^v/i, '').trim() === alvo)
}
