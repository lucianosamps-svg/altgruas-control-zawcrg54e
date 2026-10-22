import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { PERFIS_SISTEMA } from '@/data/perfisPermissoesData'
import {
  User,
  Shield,
  Building2,
  CheckCircle2,
  Mail,
  Info,
  Layers,
  Wrench,
  AlertTriangle,
  ClipboardCheck,
  FileText,
  UserCheck,
  Briefcase,
  Eye,
  KeyRound,
} from 'lucide-react'

export interface ModalVerPerfilAtualProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAbrirAlterarSenha?: () => void
}

export function ModalVerPerfilAtual({
  open,
  onOpenChange,
  onAbrirAlterarSenha,
}: ModalVerPerfilAtualProps) {
  const {
    user,
    profile,
    perfilEfetivoId,
    perfilSimuladoAtivo,
    isAdmin,
    canAcessarModulo,
    canRegistrarServicoEvento,
    canSolicitarCotacao,
    canSolicitarAtendimento,
    canCheckinCheckoutRelatorio,
    canCriarGerenciarAlertas,
    canRegistrarChecklistPreOp,
    canRegistrarDesviosOrientar,
    canValidarAssinarRelatoriosEngenheiro,
    canAssinarRecebimentoMestre,
    canAprovarSolicitacoesUsuariosEmpresa,
    canManageUsers,
    canManageFleet,
    canAcessarMatrizPop,
  } = useAuth()

  const definicaoPerfil = PERFIS_SISTEMA.find((p) => p.id === perfilEfetivoId) || PERFIS_SISTEMA[0]

  const nomeUsuario = profile?.nome || user?.email?.split('@')[0] || 'Usuário AltGruas'
  const emailUsuario = profile?.email || user?.email || '—'
  const empresaVinculada =
    profile?.construtoraNome ||
    (definicaoPerfil.lado === 'altgruas'
      ? 'AltGruas Locadora & Equipamentos'
      : 'Construtora / Cliente não vinculada')

  // Módulos do menu permitidos conforme a matriz já existente
  const modulosDisponiveis = definicaoPerfil.modulosPermitidos || []

  // Lista de capacidades e funções principais derivadas dos helpers existentes no useAuth
  const funcoesPrincipais: {
    id: string
    titulo: string
    descricao: string
    autorizada: boolean
    icone: React.ElementType
  }[] = [
    {
      id: 'registro_servico',
      titulo: 'Registrar Serviços e Eventos',
      descricao: 'Abertura e registro de manutenções, montagens, ascensões e inspeções.',
      autorizada: canRegistrarServicoEvento,
      icone: Wrench,
    },
    {
      id: 'checkin_checkout',
      titulo: 'Check-in, Check-out e Relatórios de Atendimento',
      descricao: 'Execução de serviço em campo com cronômetro, fotos e evidências.',
      autorizada: canCheckinCheckoutRelatorio,
      icone: ClipboardCheck,
    },
    {
      id: 'alertas',
      titulo: 'Criar e Gerenciar Alertas da Frota',
      descricao: 'Avaliação de risco operacional e emissão de alertas preventivos.',
      autorizada: canCriarGerenciarAlertas,
      icone: AlertTriangle,
    },
    {
      id: 'checklist_preop',
      titulo: 'Checklist Diário Pré-Operação (NR-18/NR-35)',
      descricao: 'Preenchimento do checklist obrigatório da grua ou elevador.',
      autorizada: canRegistrarChecklistPreOp,
      icone: CheckCircle2,
    },
    {
      id: 'solicitar_atendimento',
      titulo: 'Solicitar Atendimento Técnico',
      descricao: 'Abertura de chamados para manutenção preventiva ou corretiva na obra.',
      autorizada: canSolicitarAtendimento,
      icone: Wrench,
    },
    {
      id: 'solicitar_cotacao',
      titulo: 'Solicitar Cotação Comercial',
      descricao: 'Cotação de novos equipamentos para locação e ampliação de obras.',
      autorizada: canSolicitarCotacao,
      icone: Briefcase,
    },
    {
      id: 'desvios_sst',
      titulo: 'Registrar Desvios e Acompanhamento SST',
      descricao: 'Relato de condições inseguras, auditoria e plano de ação corretiva.',
      autorizada: canRegistrarDesviosOrientar,
      icone: Shield,
    },
    {
      id: 'validar_engenheiro',
      titulo: 'Validação e Assinatura Técnica de Relatórios',
      descricao: 'Conferência técnica e validação formal como Engenheiro responsável.',
      autorizada: canValidarAssinarRelatoriosEngenheiro,
      icone: FileText,
    },
    {
      id: 'assinar_mestre',
      titulo: 'Assinar Recebimento de Serviços na Obra',
      descricao: 'Conferência de entrega e aceite formal das intervenções na frente de obra.',
      autorizada: canAssinarRecebimentoMestre,
      icone: UserCheck,
    },
    {
      id: 'aprovar_usuarios',
      titulo: 'Aprovar Solicitações de Acesso da Empresa',
      descricao: 'Aprovação e gestão de novos usuários cadastrados para sua construtora.',
      autorizada: canAprovarSolicitacoesUsuariosEmpresa,
      icone: User,
    },
    {
      id: 'matriz_pop',
      titulo: 'Consultar Matriz de POPs NeRo',
      descricao: 'Procedimentos Operacionais Padrão e critérios de interrupção de segurança.',
      autorizada: canAcessarMatrizPop,
      icone: Layers,
    },
    {
      id: 'gestao_frota',
      titulo: 'Gestão da Frota de Equipamentos',
      descricao: 'Acesso a fichas técnicas completas, rastreabilidade e prontuário digital.',
      autorizada: canManageFleet,
      icone: Wrench,
    },
    {
      id: 'gestao_usuarios',
      titulo: 'Administração de Usuários e Perfis',
      descricao: 'Gestão institucional de contas de acesso ao ecossistema AltGruas Control.',
      autorizada: canManageUsers,
      icone: Shield,
    },
  ]

  const funcoesHabilitadas = funcoesPrincipais.filter((f) => f.autorizada)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-[calc(100vw-1.5rem)] sm:w-full max-h-[90vh] overflow-y-auto p-0 border-0 rounded-2xl shadow-2xl bg-[#F0F0F0]">
        {/* CABEÇALHO AZUL #004A99 COM LARANJA #F48024 */}
        <div className="bg-[#004A99] p-4 sm:p-6 text-white rounded-t-2xl relative">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F48024]" />
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#F48024]">
                ALTGRUAS CONTROL v2
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="text-[10px] uppercase font-black px-2 py-0.5 border-white/30 text-white bg-white/10"
              >
                Perfil #{definicaoPerfil.numero} ·{' '}
                {definicaoPerfil.lado === 'altgruas' ? 'AltGruas' : 'Cliente'}
              </Badge>
              {perfilSimuladoAtivo && (
                <Badge className="bg-amber-500 text-slate-950 text-[10px] font-black uppercase">
                  Simulação Ativa
                </Badge>
              )}
            </div>
          </div>

          <DialogHeader className="text-left">
            <DialogTitle className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2">
              <Eye className="w-6 h-6 text-[#F48024] shrink-0" />
              <span>VER PERFIL ATUAL</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-white/80 mt-1 font-medium">
              Consulta em modo somente leitura dos dados de acesso, módulos autorizados e funções
              principais habilitadas para o seu usuário.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* CORPO DO MODAL (Fundo #F0F0F0 com Cards Brancos) */}
        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* CARD 1: DADOS DO USUÁRIO E PERFIL ATIVO */}
          <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-[#004A99] flex items-center gap-2">
                <User className="w-4 h-4 text-[#F48024]" />
                DADOS DO USUÁRIO & PERFIL ATIVO
              </span>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase">
                Modo Somente Leitura
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block">
                  Nome do Usuário
                </span>
                <span className="text-sm font-black text-[#1A1A1A] block mt-0.5 truncate">
                  {nomeUsuario}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide block flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" />
                    E-mail de Acesso
                  </span>
                  <span className="text-xs font-bold text-slate-800 font-mono block mt-0.5 truncate">
                    {emailUsuario}
                  </span>
                </div>
                {onAbrirAlterarSenha && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false)
                      onAbrirAlterarSenha()
                    }}
                    className="mt-2 text-[11px] font-bold text-[#004A99] hover:text-[#EA6A1E] flex items-center gap-1 transition-colors text-left"
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>Alterar minha senha &rarr;</span>
                  </button>
                )}
              </div>

              <div className="p-3 bg-blue-50/60 rounded-lg border border-blue-100/80">
                <span className="text-[10px] font-extrabold text-[#004A99] uppercase tracking-wide block flex items-center gap-1">
                  <Shield className="w-3 h-3 text-[#004A99]" />
                  Perfil Ativo no Sistema (1 dos 9 v2)
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm font-black text-[#004A99]">{definicaoPerfil.nome}</span>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-black border-[#004A99]/40 text-[#004A99]"
                  >
                    #{definicaoPerfil.numero}
                  </Badge>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-snug">
                  {definicaoPerfil.descricao}
                </p>
              </div>

              <div className="p-3 bg-orange-50/60 rounded-lg border border-orange-100/80">
                <span className="text-[10px] font-extrabold text-[#F48024] uppercase tracking-wide block flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-[#F48024]" />
                  Vínculo / Empresa
                </span>
                <span className="text-xs font-black text-slate-900 block mt-1">
                  {empresaVinculada}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Lado:{' '}
                  <strong className="text-slate-700">
                    {definicaoPerfil.lado === 'altgruas'
                      ? 'Equipe AltGruas (Interno)'
                      : 'Cliente / Construtora'}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* CARD 2: MÓDULOS DE ACESSO DO MENU */}
          <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-[#004A99] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#F48024]" />
                MÓDULOS DISPONÍVEIS NO MENU ({modulosDisponiveis.length})
              </span>
              <span className="text-[10px] font-bold text-slate-400">Matriz de Acesso v2</span>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              O menu lateral exibe apenas os módulos autorizados para o perfil{' '}
              <strong className="text-[#004A99]">{definicaoPerfil.nome}</strong>, aplicando a regra
              de segurança "esconder em vez de falhar":
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {modulosDisponiveis.map((modulo) => (
                <div
                  key={modulo}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{modulo}</span>
                </div>
              ))}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Tutorial & Ajuda/FAQ</span>
              </div>
            </div>
          </div>

          {/* CARD 3: PRINCIPAIS FUNÇÕES E PERMISSÕES HABILITADAS */}
          <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-[#004A99] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#F48024]" />
                FUNÇÕES PRINCIPAIS HABILITADAS ({funcoesHabilitadas.length})
              </span>
              <span className="text-[10px] font-bold text-slate-400">
                Operação em Campo & Governança
              </span>
            </div>

            <div className="space-y-2">
              {funcoesHabilitadas.length === 0 ? (
                <div className="p-3 text-center text-xs text-slate-500 bg-slate-50 rounded-lg">
                  Nenhuma função de edição ativa para este perfil. Modo consulta e acompanhamento.
                </div>
              ) : (
                funcoesHabilitadas.map((funcao) => {
                  const Icone = funcao.icone
                  return (
                    <div
                      key={funcao.id}
                      className="p-2.5 bg-slate-50/80 hover:bg-slate-50 rounded-lg border border-slate-200/70 flex items-start gap-2.5 text-xs transition-colors"
                    >
                      <div className="w-6 h-6 rounded bg-[#004A99]/10 text-[#004A99] flex items-center justify-center shrink-0 mt-0.5">
                        <Icone className="w-3.5 h-3.5 text-[#004A99]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 leading-tight">
                            {funcao.titulo}
                          </span>
                          <Badge className="bg-emerald-100 hover:bg-emerald-100 text-emerald-800 text-[9px] px-1.5 py-0 h-4 border-0 font-bold shrink-0">
                            Autorizado
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                          {funcao.descricao}
                        </p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* AVISO INSTITUCIONAL DE SOMENTE LEITURA */}
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">Regra de Segurança e Governança NeRo / AltGruas Control:</p>
              <p className="text-[11px] text-slate-700 leading-relaxed">
                Esta tela é estritamente somente leitura. Não é permitido alterar o perfil ou trocar
                de perfil por aqui. Alterações cadastrais e de atribuição de perfil são realizadas
                exclusivamente pela AltGruas mediante solicitação formal do Representante Legal.
              </p>
            </div>
          </div>
        </div>

        {/* RODAPÉ DO MODAL */}
        <DialogFooter className="p-4 bg-white border-t border-slate-200/80 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2 rounded-b-2xl">
          <div className="text-[11px] text-slate-500 text-center sm:text-left">
            {isAdmin ? (
              <span className="font-semibold text-purple-700">
                Perfil Administrador (Governança Geral)
              </span>
            ) : (
              <span>Modo consulta de perfil</span>
            )}
          </div>
          <div className="flex items-center gap-2 justify-end">
            {onAbrirAlterarSenha && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onOpenChange(false)
                  onAbrirAlterarSenha()
                }}
                className="border-[#004A99]/30 text-[#004A99] hover:bg-[#004A99]/10 font-bold text-xs h-9 px-3.5 rounded-lg flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#EA6A1E]" />
                <span>Alterar Senha</span>
              </Button>
            )}
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="bg-[#004A99] hover:bg-[#003875] text-white font-bold text-xs h-9 px-5 rounded-lg shadow-sm"
            >
              Fechar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
