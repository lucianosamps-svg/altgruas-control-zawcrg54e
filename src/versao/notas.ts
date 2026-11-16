/**
 * REGRA PERMANENTE DO DONO DO PRODUTO (AltGruas Control):
 * =======================================================
 * A CADA PUBLICAÇÃO / RELEASE DE NOVA VERSÃO:
 * 1. O desenvolvedor DEVE atualizar a constante VERSAO_ATUAL neste arquivo (ex: '0.0.195').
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
export const VERSAO_ATUAL = '0.0.213'

/**
 * Histórico de notas de versão em português.
 * A versão mais recente DEVE ficar sempre na primeira posição (índice 0).
 */
export const HISTORICO_NOTAS_VERSAO: NotaVersao[] = [
  {
    versao: '0.0.213',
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
    versao: '0.0.198',
    data: '12/11/2026',
    titulo: 'Gestor entra direto na própria gestão',
    resumo:
      'O gestor parceiro abre o app na página do território dele, com menu enxuto; o perfil Gestor saiu da simulação de login.',
    mudancas: [
      'Corrigido: gestor parceiro entra direto em "Minha gestão" — antes caía num dashboard vazio e parecia que o app não abria.',
      'Corrigido: menu do gestor enxuto (só a gestão do território), sem telas de operação que abriam vazias.',
      'Corrigido: o perfil "Gestor" saiu do seletor de simulação — ele é parceiro de outro território, não perfil interno da AltGruas.',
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
    titulo: 'Novidades da versão 0.0.195',
    resumo:
      'O app agora sabe de onde cada gestor é gestor: território no perfil, página própria para o gestor e painel de canais para o administrador.',
    mudancas: [
      'Novo: cada gestor tem território (UF) e o selo aparece no perfil — "Gestor · SP", "White label · GO/DF/TO".',
      'Novo: "Minha gestão" — o gestor vê só a carteira e o repasse do território dele.',
      'Novo: "Canais e territórios" (administrador) — todos os territórios, a carteira de cada um e o repasse do mês.',
      'Novo: três tipos de canal — operação própria (SC), gestor comissionado (Ivan 50%, demais 40%) e white label (mensalidade fixa, sem comissão).',
      'Corrigido: o gestor deixa de enxergar a operação inteira da AltGruas; o recorte é aplicado no banco de dados.',
      'A UF das construtoras passou a ser preenchida a partir do endereço já cadastrado.',
    ],
  },
  {
    versao: '0.0.194',
    data: '10/11/2026',
    titulo: 'Novidades da versão 0.0.194',
    resumo:
      'Ajustes na gestão de usuários da AltGruas: papel Gestor liberado na edição e badge corrigido na listagem.',
    mudancas: [
      "Corrigido: ao editar um usuário na lista de Usuários, a opção 'Gestor' agora aparece na lista de papéis — cadastro, edição e seletor da tabela usam a mesma lista.",
      'Corrigido: badge do papel exibido corretamente na listagem de usuários.',
    ],
  },
  {
    versao: '0.0.193',
    data: '10/11/2026',
    titulo: 'Novidades da versão 0.0.193',
    resumo:
      'Troca de senha self-service e link de recuperação de acesso sem depender de suporte manual.',
    mudancas: [
      "Novo: 'Alterar senha' no menu do usuário para qualquer usuário logado trocar a própria senha com segurança.",
      "Novo: 'Esqueci minha senha' na tela de login para solicitar e-mail de recuperação de acesso.",
    ],
  },
  {
    versao: '0.0.187',
    data: '06/11/2026',
    titulo: 'Redefinição de senha de usuários por admin/gestor',
    resumo:
      'Administradores e gestores da AltGruas agora têm o botão "Redefinir senha" para redefinir o acesso quando o usuário perde a credencial.',
    mudancas: [
      'Novo botão "Redefinir senha" na lista de usuários (visível para admin e gestor da AltGruas).',
      'Modal seguro com mínimo de 6 caracteres e confirmação visual.',
      'A senha atual nunca é exibida em tela — apenas substituída pela nova.',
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
