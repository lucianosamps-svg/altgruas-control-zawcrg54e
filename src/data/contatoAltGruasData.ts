// Constantes institucionais da AltGruas Control
// Responsável Fixo de Contato para Suporte e Urgências (exibido na tela de Solicitação de Serviço)

export interface ContatoFixoAltGruas {
  nome: string
  cargo: string
  empresa: string
  telefoneFormatado: string
  telefoneRaw: string // apenas dígitos com DDD (55...)
  whatsappFormatado: string
  whatsappRaw: string // formato internacional para https://wa.me/55...
  email: string
  horarioAtendimento: string
  mensagemPadraoWhatsApp: string
  avisoUrgencia: string
}

export const CONTATO_FIXO_ALTGRUAS: ContatoFixoAltGruas = {
  nome: 'Plantão de Atendimento AltGruas',
  cargo: 'Coordenação Técnica e Atendimento de Frotas',
  empresa: 'AltGruas Equipamentos e Serviços',
  telefoneFormatado: '(47) 99675-5038',
  telefoneRaw: '47996755038',
  whatsappFormatado: '(47) 99675-5038',
  whatsappRaw: '5547996755038',
  email: 'suporte@altgruas.com.br',
  horarioAtendimento:
    'Segunda a Sexta das 07h30 às 18h00 · Plantão 24h para emergências em canteiro',
  mensagemPadraoWhatsApp:
    'Olá, equipe AltGruas! Estou em contato através do AltGruas Control sobre uma solicitação de serviço.',
  avisoUrgencia:
    'Para urgências, quebras imprevistas ou risco operacional em canteiro, ligue imediatamente ou chame no WhatsApp acima. O formulário abaixo é destinado a solicitações normais de programação.',
}

export const TIPOS_SOLICITACAO_MAP: Record<
  string,
  { label: string; descricao: string; badgeColor: string }
> = {
  manutencao_corretiva: {
    label: 'Manutenção Corretiva',
    descricao:
      'Reparo de falha, substituição de componente danificado ou anomalia mecânica/elétrica',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-300',
  },
  manutencao_preventiva: {
    label: 'Manutenção Preventiva',
    descricao: 'Revisão periódica programada, lubrificação, aperto e checagem de folgas',
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-300',
  },
  ascensao: {
    label: 'Ascensão / Telescopagem',
    descricao: 'Subida de torre, inserção de módulos ou ancoragens conforme evolução da edificação',
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-300',
  },
  montagem_desmontagem: {
    label: 'Montagem / Desmontagem',
    descricao: 'Instalação inicial em canteiro ou desmontagem final para desmobilização',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  vistoria: {
    label: 'Vistoria Técnica',
    descricao: 'Inspeção preliminar, validação de base, laudo pericial ou teste de carga',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  cotacao_comercial: {
    label: 'Cotação Comercial',
    descricao: 'Consulta de ampliação ou renovação de frota (gruas e elevadores de cremalheira)',
    badgeColor: 'bg-orange-100 text-orange-800 border-orange-300',
  },
}

export const STATUS_SOLICITACAO_MAP: Record<
  string,
  { label: string; ordem: number; cor: string; descricao: string }
> = {
  recebida: {
    label: 'Recebida',
    ordem: 1,
    cor: 'bg-slate-100 text-slate-800 border-slate-300',
    descricao: 'Solicitação registrada no sistema, aguardando análise técnica da AltGruas',
  },
  agendada: {
    label: 'Agendada',
    ordem: 2,
    cor: 'bg-blue-100 text-blue-800 border-blue-300',
    descricao: 'Data de atendimento programada pela coordenação técnica da AltGruas',
  },
  em_execucao: {
    label: 'Em Execução',
    ordem: 3,
    cor: 'bg-amber-100 text-amber-900 border-amber-300',
    descricao: 'Técnicos especialistas atuando no canteiro de obras',
  },
  concluida: {
    label: 'Concluída',
    ordem: 4,
    cor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    descricao: 'Serviço finalizado com registros técnicos arquivados no equipamento',
  },
}

export const URGENCIA_MAP: Record<
  string,
  { label: string; badge: string; border: string; destaque: string }
> = {
  baixa: {
    label: 'Baixa',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    border: 'border-slate-200',
    destaque: 'text-slate-600',
  },
  normal: {
    label: 'Normal',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    border: 'border-blue-200',
    destaque: 'text-blue-700',
  },
  urgente: {
    label: 'Urgente',
    badge: 'bg-rose-600 text-white font-black shadow-sm ring-2 ring-rose-400/50 animate-pulse',
    border: 'border-rose-400 bg-rose-50/40',
    destaque: 'text-rose-700 font-bold',
  },
}

export const PAPEL_PRETENDIDO_ACESSO_MAP: Record<
  string,
  { label: string; papelSistema: string; descricao: string }
> = {
  // Lado AltGruas
  admin: {
    label: '1. Administrador',
    papelSistema: 'admin',
    descricao: 'Gestão administrativa global AltGruas',
  },
  tecnico_manutencao: {
    label: '2. Técnico especialista de manutenção',
    papelSistema: 'tecnico_manutencao',
    descricao: 'Atuação técnica em campo, manutenção e inspeções',
  },
  tecnico_diagnostico: {
    label: '3. Técnico de diagnóstico e avaliação de risco',
    papelSistema: 'tecnico_diagnostico',
    descricao: 'Avaliação de integridade e auditoria de risco NeRo',
  },
  // Lado Cliente
  representante_legal: {
    label: '4. Representante legal',
    papelSistema: 'representante_legal',
    descricao: 'Dono da conta do cliente, aprovação de serviços e solicitações',
  },
  engenheiro: {
    label: '5. Engenheiro',
    papelSistema: 'engenheiro',
    descricao: 'Responsabilidade técnica de obra, validação de laudos e fichas',
  },
  tecnico_seguranca: {
    label: '6. Técnico de segurança do trabalho',
    papelSistema: 'tecnico_seguranca',
    descricao: 'Acompanhamento de SST, conformidade de canteiro e controle de riscos',
  },
  mestre_obra: {
    label: '7. Mestre de obra',
    papelSistema: 'mestre_obra',
    descricao: 'Liberação e acompanhamento de intervenções no canteiro',
  },
  operador: {
    label: '8. Operador de equipamento',
    papelSistema: 'operador',
    descricao: 'Checklists diários e apontamento de horímetro',
  },
  sinaleiro: {
    label: '9. Sinaleiro',
    papelSistema: 'sinaleiro',
    descricao: 'Inspeção de amarração e apoio à operação',
  },
  // Legados mapeados para a v2
  sst: {
    label: 'Técnico de segurança do trabalho',
    papelSistema: 'tecnico_seguranca',
    descricao: 'Auditoria de checklists e rastreabilidade NR-18/NR-35',
  },
  gestor: {
    label: 'Representante legal',
    papelSistema: 'representante_legal',
    descricao: 'Gestão da empresa cliente, obras e solicitações',
  },
}

export const STATUS_SOLICITACAO_ACESSO_MAP: Record<
  string,
  { label: string; cor: string; badgeClass: string }
> = {
  pendente: {
    label: 'Pendente',
    cor: '#D97706',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
  aprovada: {
    label: 'Aprovada / Convite Enviado',
    cor: '#0284C7',
    badgeClass: 'bg-blue-100 text-blue-900 border-blue-300',
  },
  convertida: {
    label: 'Convertida em Usuário',
    cor: '#059669',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  recusada: {
    label: 'Recusada',
    cor: '#DC2626',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
  },
}
