import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Users,
  UserPlus,
  Shield,
  ShieldCheck,
  Wrench,
  Building,
  KeyRound,
  Trash2,
  Mail,
  User,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Lock,
  Search,
  RefreshCw,
  Pencil,
  Send,
  Copy,
  ExternalLink,
  Clock,
  ShieldAlert,
  Layers,
  Sparkles,
  Eye,
} from 'lucide-react'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { PerfilUsuario, PapelUsuario, Construtora } from '@/types/prontuario'
import { useApp } from '@/context/AppContext'
import {
  cadastrarUsuarioPeloAdmin,
  confirmarUsuarioPeloAdmin,
  reenviarConfirmacaoUsuario,
  excluirUsuarioPeloAdmin,
  traduzirErroSupabase,
} from '@/services/adminUsersService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { BadgePerfilConstrutora } from '@/components/BadgePerfilConstrutora'
import { avaliarStatusConstrutora } from '@/services/politicaUsoService'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { ModalModelosEmail } from '@/components/ModalModelosEmail'
import { ModalGerenciarObras } from '@/components/ModalGerenciarObras'
import { ModalNovoUsuario, UsuarioCriadoSucessoInfo } from '@/components/ModalNovoUsuario'
import { ModalLinkAtivacao } from '@/components/ModalLinkAtivacao'
import { ModalDetalheUsuario } from '@/components/ModalDetalheUsuario'
import { ModalDetalhesConstrutora } from '@/components/ModalDetalhesConstrutora'
import { ModalVerPerfilAtual } from '@/components/ModalVerPerfilAtual'
import { ModalConviteUsuario, ConviteUsuarioTarget } from '@/components/ModalConviteUsuario'

export default function Usuarios() {
  const {
    profile,
    isAdmin,
    isGestor,
    canManageUsers,
    canManageFleet,
    canAprovarSolicitacoesUsuariosEmpresa,
  } = useAuth()
  const {
    construtoras,
    obras,
    equipamentos,
    adicionarConstrutora,
    atualizarConstrutora,
    removerConstrutora,
    recarregarConstrutoras,
  } = useApp()
  const [usuarios, setUsuarios] = useState<PerfilUsuario[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtroPapel, setFiltroPapel] = useState<string>('todos')

  // Abas de visualização (Usuários / Gestão de Construtoras)
  // Para quem não for administrador (ex: representante legal), a visualização fica fixada em 'usuarios'
  const [abaAtiva, setAbaAtiva] = useState<'usuarios' | 'construtoras'>('usuarios')

  // Se não for admin, força a aba ativa a ser 'usuarios'
  useEffect(() => {
    if (!isAdmin && abaAtiva !== 'usuarios') {
      setAbaAtiva('usuarios')
    }
  }, [isAdmin, abaAtiva])

  // Modal Gerenciador de Obras da Construtora
  const [modalObrasConstrutoraOpen, setModalObrasConstrutoraOpen] = useState(false)
  const [construtoraSelecionadaObras, setConstrutoraSelecionadaObras] =
    useState<Construtora | null>(null)

  // Modal Modelos de E-mail
  const [modalTemplatesOpen, setModalTemplatesOpen] = useState(false)

  // Modal Nova / Edição de Construtora
  const [modalConstrutoraOpen, setModalConstrutoraOpen] = useState(false)
  const [construtoraEmEdicao, setConstrutoraEmEdicao] = useState<Construtora | null>(null)
  const [formConstrutoraNome, setFormConstrutoraNome] = useState('')
  const [formConstrutoraCnpj, setFormConstrutoraCnpj] = useState('')
  const [formConstrutoraContato, setFormConstrutoraContato] = useState('')
  const [formConstrutoraEmail, setFormConstrutoraEmail] = useState('')
  const [formConstrutoraTel, setFormConstrutoraTel] = useState('')
  const [formConstrutoraEndereco, setFormConstrutoraEndereco] = useState('')
  const [formClienteBase, setFormClienteBase] = useState(true)
  const [formClienteNero, setFormClienteNero] = useState(false)
  const [formDecisaoEncerramento, setFormDecisaoEncerramento] = useState<
    'demonstracao' | 'suspender'
  >('demonstracao')
  const [formStatusComercial, setFormStatusComercial] = useState<
    'ativo' | 'somente_leitura' | 'suspenso'
  >('ativo')
  const [salvandoConstrutora, setSalvandoConstrutora] = useState(false)

  // Filtro de perfil de construtoras na aba construtoras
  const [filtroPerfilConstrutora, setFiltroPerfilConstrutora] = useState<string>('todos')

  // Diálogo de confirmação de exclusão de construtora (exclusivo admin)
  const [construtoraParaExcluir, setConstrutoraParaExcluir] = useState<Construtora | null>(null)
  const [excluindoConstrutora, setExcluindoConstrutora] = useState(false)

  // Diálogo de confirmação de exclusão de usuário (exclusivo admin)
  const [usuarioParaExcluir, setUsuarioParaExcluir] = useState<PerfilUsuario | null>(null)
  const [excluindoUsuario, setExcluindoUsuario] = useState(false)

  // Modal Novo Usuário (geral e vinculado à construtora)
  const [modalNovoOpen, setModalNovoOpen] = useState(false)
  const [construtoraAlvoUsuario, setConstrutoraAlvoUsuario] = useState<Construtora | null>(null)

  // Modal com Link de Ativação / Sucesso de Cadastro
  const [modalLinkOpen, setModalLinkOpen] = useState(false)
  const [usuarioCriadoInfo, setUsuarioCriadoInfo] = useState<UsuarioCriadoSucessoInfo | null>(null)

  // Modal de Convite Personalizado
  const [modalConviteOpen, setModalConviteOpen] = useState(false)
  const [usuarioParaConvite, setUsuarioParaConvite] = useState<ConviteUsuarioTarget | null>(null)

  // Estado de reenvio de confirmação
  const [reenviandoEmail, setReenviandoEmail] = useState<string | null>(null)
  // Estado de confirmação manual direta pelo admin
  const [confirmandoEmail, setConfirmandoEmail] = useState<string | null>(null)

  // Modal de Detalhe de Usuário (navegação cruzada a partir da lista ou do card da construtora)
  const [modalDetalheUsuarioOpen, setModalDetalheUsuarioOpen] = useState(false)
  const [usuarioEmDetalhe, setUsuarioEmDetalhe] = useState<PerfilUsuario | null>(null)

  // Modal de Detalhes da Construtora (visão detalhada a partir do clique na construtora vinculada)
  const [modalDetalheConstrutoraOpen, setModalDetalheConstrutoraOpen] = useState(false)
  const [construtoraEmDetalhe, setConstrutoraEmDetalhe] = useState<Construtora | null>(null)
  const [modalVerPerfilAtualOpen, setModalVerPerfilAtualOpen] = useState(false)

  // Carregar lista de perfis do Supabase com status de confirmação
  const carregarUsuarios = useCallback(async () => {
    setLoading(true)
    try {
      // 1. Tentar RPC enriquecido com status de confirmação de e-mail (auth.users)
      const { data: rpcData, error: rpcError } = await (supabase.rpc as any)(
        'listar_usuarios_com_status',
      )

      if (!rpcError && Array.isArray(rpcData) && rpcData.length > 0) {
        const formatados: PerfilUsuario[] = rpcData.map((row: any) => {
          const constrObj = construtoras.find((c) => c.id === row.construtora_id)
          return {
            id: row.id,
            email: row.email,
            nome: row.nome,
            papel: row.papel as PapelUsuario,
            construtoraId: row.construtora_id || undefined,
            construtoraNome: row.construtora_nome || constrObj?.nome,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            isConfirmed: Boolean(row.is_confirmed),
            emailConfirmedAt: row.email_confirmed_at,
            lastSignInAt: row.last_sign_in_at,
          }
        })
        setUsuarios(formatados)
        return
      }

      // 2. Fallback caso a RPC não esteja disponível: busca profiles com join em clientes
      const { data, error } = await (supabase as any)
        .from('profiles')
        .select('*, clientes(id, razao_social, nome_fantasia)')
        .order('created_at', { ascending: true })

      if (error) {
        console.error('Erro ao listar perfis:', error)
        // Fallback secundário simples
        const { data: fallbackData, error: fallbackErr } = await (supabase as any)
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: true })

        if (fallbackErr) {
          toast.error('Erro ao carregar lista de usuários')
        } else {
          const formatados: PerfilUsuario[] = (fallbackData || []).map((row: any) => {
            const cId = row.cliente_id || row.construtora_id
            const constrObj = construtoras.find((c) => c.id === cId)
            return {
              id: row.id,
              email: row.email,
              nome: row.nome,
              papel: row.papel as PapelUsuario,
              construtoraId: cId || undefined,
              construtoraNome: constrObj?.nome,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
            }
          })
          setUsuarios(formatados)
        }
      } else {
        const formatados: PerfilUsuario[] = (data || []).map((row: any) => {
          const cId = row.cliente_id || row.construtora_id
          const cNome =
            row.clientes?.nome_fantasia ||
            row.clientes?.razao_social ||
            (cId ? construtoras.find((c) => c.id === cId)?.nome : undefined)
          return {
            id: row.id,
            email: row.email,
            nome: row.nome,
            papel: row.papel as PapelUsuario,
            construtoraId: cId || undefined,
            construtoraNome: cNome,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          }
        })
        setUsuarios(formatados)
      }
    } catch (err) {
      console.error('Falha na consulta de usuários:', err)
    } finally {
      setLoading(false)
    }
  }, [construtoras])

  useEffect(() => {
    carregarUsuarios()
  }, [carregarUsuarios])

  // Callback disparado quando um usuário for cadastrado com sucesso pelo modal
  const handleUsuarioCriadoSucesso = async (info: UsuarioCriadoSucessoInfo) => {
    setUsuarioCriadoInfo(info)
    // Abre diretamente o fluxo rico de convite personalizado com os dados do usuário cadastrado
    setUsuarioParaConvite({
      id: info.id,
      nome: info.nome,
      email: info.email,
      papel: info.papel,
      construtoraId: info.construtoraId,
      construtoraNome: info.construtoraNome,
      isConfirmed: false,
      linkAtivacao: info.link,
    })
    setModalConviteOpen(true)
    // Recarrega a lista de usuários no estado da página
    await carregarUsuarios()
  }

  // Abrir modal de convite personalizado para qualquer usuário da lista
  const handleAbrirConvite = (u: PerfilUsuario) => {
    // Busca telefone da construtora se houver
    let tel: string | undefined = undefined
    if (u.construtoraId) {
      const c = construtoras.find((item) => item.id === u.construtoraId)
      tel = c?.telefone
    }

    setUsuarioParaConvite({
      id: u.id,
      nome: u.nome,
      email: u.email,
      papel: u.papel,
      construtoraId: u.construtoraId,
      construtoraNome: u.construtoraNome,
      isConfirmed: u.isConfirmed,
      telefone: tel,
    })
    setModalConviteOpen(true)
  }

  // Abrir modal de criação geral de usuário (tela /usuarios)
  // Para representante legal, pré-vincula e trava a construtora na sua própria empresa
  const handleAbrirModalNovoGeral = () => {
    if (!isAdmin) {
      const cIdLogado = profile?.construtoraId || profile?.clienteId
      const cObj = cIdLogado ? construtoras.find((c) => c.id === cIdLogado) : null
      if (cObj) {
        setConstrutoraAlvoUsuario(cObj)
      } else if (cIdLogado) {
        setConstrutoraAlvoUsuario({
          id: cIdLogado,
          nome: profile?.construtoraNome || profile?.clienteNome || 'Minha Empresa',
        } as Construtora)
      } else {
        setConstrutoraAlvoUsuario(null)
      }
    } else {
      setConstrutoraAlvoUsuario(null)
    }
    setModalNovoOpen(true)
  }

  // Abrir modal de criação de usuário pré-vinculado a uma construtora (painel da construtora)
  const handleAbrirModalNovoParaConstrutora = (c: Construtora) => {
    setConstrutoraAlvoUsuario(c)
    setModalNovoOpen(true)
  }

  // Abrir modal de detalhes do usuário
  const handleAbrirDetalhesUsuario = (u: PerfilUsuario) => {
    setUsuarioEmDetalhe(u)
    setModalDetalheUsuarioOpen(true)
  }

  // Abrir detalhes de uma construtora (navegação a partir do usuário ou do card)
  const handleAbrirDetalhesConstrutora = (c: Construtora) => {
    setConstrutoraEmDetalhe(c)
    setModalDetalheConstrutoraOpen(true)
  }

  // Navegar da lista de usuários para os dados da construtora pelo ID
  const handleClicarConstrutoraDoUsuario = (construtoraId: string) => {
    const alvo = construtoras.find((c) => c.id === construtoraId)
    if (alvo) {
      handleAbrirDetalhesConstrutora(alvo)
    } else if (isAdmin) {
      // Se não encontrou no cache, chaveia para a aba Construtoras (somente se admin)
      setAbaAtiva('construtoras')
    }
  }

  // Callback quando usuário for confirmado pelo modal de convite
  const handleUsuarioConfirmadoNoConvite = (userId: string, email: string) => {
    setUsuarios((prev) =>
      prev.map((item) =>
        item.id === userId || item.email === email
          ? {
              ...item,
              isConfirmed: true,
              emailConfirmedAt: new Date().toISOString(),
            }
          : item,
      ),
    )
    if (usuarioEmDetalhe && (usuarioEmDetalhe.id === userId || usuarioEmDetalhe.email === email)) {
      setUsuarioEmDetalhe((prev) =>
        prev
          ? {
              ...prev,
              isConfirmed: true,
              emailConfirmedAt: new Date().toISOString(),
            }
          : null,
      )
    }
  }

  // Confirmação manual de e-mail pelo Administrador/Gestor (sem depender do e-mail chegar)
  const handleConfirmarEmailAgora = async (u: PerfilUsuario) => {
    setConfirmandoEmail(u.email)
    try {
      const res = await confirmarUsuarioPeloAdmin({ userId: u.id, email: u.email })
      if (res.sucesso) {
        toast.success('E-mail confirmado! O usuário já pode entrar no app.')
        // Atualiza estado local imediatamente para refletir na lista
        setUsuarios((prev) =>
          prev.map((item) =>
            item.id === u.id || item.email === u.email
              ? {
                  ...item,
                  isConfirmed: true,
                  emailConfirmedAt: res.emailConfirmedAt || new Date().toISOString(),
                }
              : item,
          ),
        )
        // Se a ficha de detalhes estiver aberta para este usuário, atualiza também
        setUsuarioEmDetalhe((prev) =>
          prev && (prev.id === u.id || prev.email === u.email)
            ? {
                ...prev,
                isConfirmed: true,
                emailConfirmedAt: res.emailConfirmedAt || new Date().toISOString(),
              }
            : prev,
        )
        // Sincroniza em segundo plano com o banco
        await carregarUsuarios()
      } else {
        toast.error(res.erro || 'Falha ao confirmar o e-mail do usuário.')
      }
    } catch (err: any) {
      toast.error(traduzirErroSupabase(err))
    } finally {
      setConfirmandoEmail(null)
    }
  }

  // Reenviar confirmação de e-mail a partir da listagem
  const handleReenviarConfirmacao = async (u: PerfilUsuario) => {
    setReenviandoEmail(u.email)
    try {
      const res = await reenviarConfirmacaoUsuario(u.email)
      if (res.sucesso) {
        if (res.actionLink) {
          setUsuarioCriadoInfo({
            nome: u.nome,
            email: u.email,
            papel: u.papel,
            link: res.actionLink,
          })
          setModalLinkOpen(true)
          toast.success(`Novo link de ativação gerado para ${u.email}!`)
        } else {
          toast.success(`E-mail de confirmação enviado para ${u.email}!`, {
            description: 'O usuário deve checar a caixa de entrada para ativar a conta.',
          })
        }
      } else {
        toast.error(res.erro || 'Erro ao reenviar confirmação.')
      }
    } catch (err: any) {
      toast.error(traduzirErroSupabase(err))
    } finally {
      setReenviandoEmail(null)
    }
  }

  // Abrir Gerenciador de Obras para uma construtora (fecha detalhes da construtora para não sobrepor modais)
  const handleAbrirGerenciadorObras = (c: Construtora) => {
    setModalDetalheConstrutoraOpen(false)
    setConstrutoraEmDetalhe(null)
    setConstrutoraSelecionadaObras(c)
    setModalObrasConstrutoraOpen(true)
  }

  // Abrir modal para Nova Construtora
  const handleAbrirNovaConstrutora = () => {
    setConstrutoraEmEdicao(null)
    setFormConstrutoraNome('')
    setFormConstrutoraCnpj('')
    setFormConstrutoraContato('')
    setFormConstrutoraEmail('')
    setFormConstrutoraTel('')
    setFormConstrutoraEndereco('')
    setFormClienteBase(true) // Padrão amigável do piloto
    setFormClienteNero(false)
    setFormDecisaoEncerramento('demonstracao')
    setFormStatusComercial('ativo')
    setModalConstrutoraOpen(true)
  }

  // Abrir modal para Editar Construtora existente
  const handleAbrirEditarConstrutora = (c: Construtora) => {
    setConstrutoraEmEdicao(c)
    setFormConstrutoraNome(c.nome || '')
    setFormConstrutoraCnpj(c.cnpj || '')
    setFormConstrutoraContato(c.contato || '')
    setFormConstrutoraEmail(c.email || '')
    setFormConstrutoraTel(c.telefone || '')
    setFormConstrutoraEndereco(c.endereco || '')
    setFormClienteBase(c.clienteBase ?? true)
    setFormClienteNero(c.clienteNero ?? false)
    setFormDecisaoEncerramento(c.decisaoEncerramento ?? 'demonstracao')
    setFormStatusComercial(c.statusComercial ?? 'ativo')
    setModalConstrutoraOpen(true)
  }

  // Abrir confirmação de exclusão de construtora (apenas Admin)
  const handleAbrirConfirmacaoExclusaoConstrutora = (c: Construtora) => {
    if (!isAdmin) {
      toast.error('Apenas Administradores podem excluir construtoras.')
      return
    }
    setConstrutoraParaExcluir(c)
  }

  // Confirmar exclusão de construtora (apenas Admin)
  const handleConfirmarExclusaoConstrutora = async () => {
    if (!construtoraParaExcluir) return
    if (!isAdmin) {
      toast.error('Apenas Administradores têm permissão para excluir construtoras.')
      return
    }

    setExcluindoConstrutora(true)
    const nomeAlvo = construtoraParaExcluir.nome
    try {
      const res = await removerConstrutora(construtoraParaExcluir.id)
      if (res.ok) {
        toast.success(`Construtora "${nomeAlvo}" excluída com sucesso!`)
        setConstrutoraParaExcluir(null)
        // Atualiza lista de usuários para refletir a desvinculação em tempo real
        await carregarUsuarios()
      } else {
        const msg = res.error
          ? traduzirErroSupabase(res.error)
          : 'Erro ao excluir a construtora. Verifique suas permissões de administrador.'
        toast.error(msg)
      }
    } catch (err: any) {
      console.error('Erro ao excluir construtora:', err)
      toast.error(traduzirErroSupabase(err))
    } finally {
      setExcluindoConstrutora(false)
    }
  }

  // Salvar Construtora (Criar ou Atualizar)
  const handleSalvarConstrutora = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formConstrutoraNome.trim()) {
      toast.error('Informe o nome da construtora.')
      return
    }

    setSalvandoConstrutora(true)
    try {
      if (construtoraEmEdicao) {
        // Atualização de construtora existente
        const atualizada = await atualizarConstrutora(construtoraEmEdicao.id, {
          nome: formConstrutoraNome.trim(),
          cnpj: formConstrutoraCnpj.trim() || undefined,
          contato: formConstrutoraContato.trim() || undefined,
          email: formConstrutoraEmail.trim() || undefined,
          telefone: formConstrutoraTel.trim() || undefined,
          endereco: formConstrutoraEndereco.trim() || undefined,
          clienteBase: formClienteBase,
          clienteNero: formClienteNero,
          decisaoEncerramento: formDecisaoEncerramento,
          statusComercial: formStatusComercial,
        })

        if (atualizada) {
          toast.success(`Construtora "${atualizada.nome}" atualizada com sucesso!`)
          setModalConstrutoraOpen(false)
          setConstrutoraEmEdicao(null)
          // Se houver lista de usuários com esse nome exibido, atualiza a lista de usuários para sincronizar
          await carregarUsuarios()
        } else {
          toast.error('Erro ao atualizar construtora.')
        }
      } else {
        // Nova construtora
        const criada = await adicionarConstrutora({
          nome: formConstrutoraNome.trim(),
          cnpj: formConstrutoraCnpj.trim() || undefined,
          contato: formConstrutoraContato.trim() || undefined,
          email: formConstrutoraEmail.trim() || undefined,
          telefone: formConstrutoraTel.trim() || undefined,
          endereco: formConstrutoraEndereco.trim() || undefined,
          clienteBase: formClienteBase,
          clienteNero: formClienteNero,
          decisaoEncerramento: formDecisaoEncerramento,
          statusComercial: formStatusComercial,
        })

        if (criada) {
          toast.success(`Construtora "${criada.nome}" cadastrada com sucesso!`)
          setModalConstrutoraOpen(false)
        } else {
          toast.error('Erro ao cadastrar construtora.')
        }
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar construtora.')
    } finally {
      setSalvandoConstrutora(false)
    }
  }

  // Alteração de perfil (apenas Admin) — cria ou atualiza perfil em public.profiles
  const handleAlterarPapel = async (
    userId: string,
    novoPapelVal: PapelUsuario,
    novoConstrutoraIdVal?: string | null,
    dadosUsuario?: { nome?: string; email?: string },
  ) => {
    if (!isAdmin) {
      toast.error('Apenas Administradores podem alterar perfis de usuários.')
      return
    }

    try {
      const alvo = usuarios.find((u) => u.id === userId)
      const nomeFinal = dadosUsuario?.nome || alvo?.nome || 'Usuário'
      const emailFinal = dadosUsuario?.email || alvo?.email || ''
      const isLadoCliente = [
        'representante_legal',
        'engenheiro',
        'tecnico_seguranca',
        'mestre_obra',
        'operador',
        'sinaleiro',
        'construtora',
        'gestor',
        'sst',
      ].includes(novoPapelVal)
      const cidFinal = isLadoCliente
        ? novoConstrutoraIdVal !== undefined
          ? novoConstrutoraIdVal
          : alvo?.construtoraId || null
        : null

      // Se houver vínculo de construtora, checar existência em clientes
      let clienteIdFinal: string | null = null
      if (cidFinal) {
        try {
          const { data: clData } = await (supabase as any)
            .from('clientes')
            .select('id')
            .eq('id', cidFinal)
            .maybeSingle()
          if (clData?.id) {
            clienteIdFinal = clData.id
          }
        } catch (clErr) {
          console.warn('Aviso checagem clientes:', clErr)
        }
      }

      const vinculoTipoFinal = cidFinal ? 'construtora' : 'altgruas'
      const cargoFuncaoFinal = cidFinal
        ? getPapelLabel(novoPapelVal)
        : novoPapelVal === 'admin'
          ? 'Administrador AltGruas'
          : 'Técnico AltGruas'

      // Usar upsert para garantir que contas criadas sem perfil agora recebam um perfil em public.profiles
      const { error } = await (supabase as any).from('profiles').upsert(
        {
          id: userId,
          nome: nomeFinal,
          email: emailFinal,
          papel: novoPapelVal,
          construtora_id: cidFinal,
          cliente_id: clienteIdFinal,
          vinculo_tipo: vinculoTipoFinal,
          cargo_funcao: cargoFuncaoFinal,
        },
        { onConflict: 'id' },
      )

      if (error) {
        toast.error('Erro ao atualizar perfil do usuário: ' + error.message)
      } else {
        toast.success('Perfil definido com sucesso! Acesso concedido ao usuário.')
        await carregarUsuarios()
      }
    } catch (err) {
      console.error('Erro ao alterar perfil:', err)
    }
  }

  // Alteração da construtora vinculada (apenas Admin)
  const handleAlterarConstrutoraVinculada = async (
    userId: string,
    construtoraIdSelecionada: string | null,
  ) => {
    if (!isAdmin) {
      toast.error('Apenas Administradores podem alterar a construtora vinculada.')
      return
    }

    try {
      let clienteIdFinal: string | null = null
      if (construtoraIdSelecionada) {
        try {
          const { data: clData } = await (supabase as any)
            .from('clientes')
            .select('id')
            .eq('id', construtoraIdSelecionada)
            .maybeSingle()
          if (clData?.id) {
            clienteIdFinal = clData.id
          }
        } catch (clErr) {
          console.warn('Aviso checagem clientes no update construtora:', clErr)
        }
      }

      const vinculoTipoFinal = construtoraIdSelecionada ? 'construtora' : 'altgruas'

      const updatePayload: Record<string, any> = {
        construtora_id: construtoraIdSelecionada,
        cliente_id: clienteIdFinal,
        vinculo_tipo: vinculoTipoFinal,
      }

      const { error } = await (supabase as any)
        .from('profiles')
        .update(updatePayload)
        .eq('id', userId)

      if (error) {
        toast.error('Erro ao atualizar vínculo da construtora.')
      } else {
        toast.success('Construtora vinculada atualizada com sucesso!')
        await carregarUsuarios()
      }
    } catch (err) {
      console.error('Erro ao vincular construtora:', err)
    }
  }

  // Abrir diálogo de confirmação de exclusão de usuário (exclusivo Admin)
  const handleAbrirConfirmacaoExclusaoUsuario = (u: PerfilUsuario) => {
    if (!isAdmin) {
      toast.error('Apenas Administradores têm permissão para excluir usuários.')
      return
    }
    if (u.id === profile?.id) {
      toast.error('Você não pode excluir sua própria conta em uso.')
      return
    }
    setUsuarioParaExcluir(u)
  }

  // Confirmar exclusão de usuário (apenas Admin) de ponta a ponta
  const handleConfirmarExclusaoUsuario = async () => {
    if (!usuarioParaExcluir) return
    if (!isAdmin) {
      toast.error('Apenas Administradores têm permissão para excluir usuários.')
      return
    }
    if (usuarioParaExcluir.id === profile?.id) {
      toast.error('Você não pode excluir sua própria conta em uso.')
      return
    }

    setExcluindoUsuario(true)
    const nomeAlvo = usuarioParaExcluir.nome || 'Usuário'
    const idAlvo = usuarioParaExcluir.id

    try {
      const res = await excluirUsuarioPeloAdmin({
        userId: idAlvo,
        nome: nomeAlvo,
      })

      if (res.sucesso) {
        toast.success(res.mensagem || `Usuário "${nomeAlvo}" excluído com sucesso!`)
        // Atualiza estado local imediatamente
        setUsuarios((prev) => prev.filter((u) => u.id !== idAlvo))
        setUsuarioParaExcluir(null)
        if (usuarioEmDetalhe?.id === idAlvo) {
          setModalDetalheUsuarioOpen(false)
          setUsuarioEmDetalhe(null)
        }
        // Recarrega em segundo plano para sincronizar com auth.users / perfis
        await carregarUsuarios()
      } else {
        const msg = res.erro || 'Não foi possível excluir o usuário. Verifique suas permissões.'
        toast.error(msg)
      }
    } catch (err: any) {
      console.error('Erro ao excluir usuário:', err)
      toast.error(traduzirErroSupabase(err))
    } finally {
      setExcluindoUsuario(false)
    }
  }

  // Escopo de visualização de usuários:
  // Administrador mantém visão global de todas as empresas e equipe interna.
  // Demais perfis (representante legal): filtram para exibir apenas usuários da mesma empresa/construtora.
  const usuariosPorEscopo = useMemo(() => {
    if (isAdmin) {
      return usuarios
    }
    const cIdLogado = profile?.construtoraId || profile?.clienteId
    if (!cIdLogado) {
      // Se não possui construtora vinculada, exibe apenas a si mesmo por segurança
      return usuarios.filter((u) => u.id === profile?.id)
    }
    return usuarios.filter((u) => u.construtoraId === cIdLogado)
  }, [usuarios, isAdmin, profile])

  // Filtragem: opera sobre a lista já restrita por escopo
  const usuariosFiltrados = useMemo(() => {
    return usuariosPorEscopo.filter((u) => {
      const matchBusca =
        !busca.trim() ||
        (u.nome || '').toLowerCase().includes(busca.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(busca.toLowerCase())
      const matchPapel =
        filtroPapel === 'todos' ||
        filtroPapel === 'all' ||
        (filtroPapel === 'sem_perfil' ? !u.papel : u.papel === filtroPapel)
      return matchBusca && matchPapel
    })
  }, [usuariosPorEscopo, busca, filtroPapel])

  // Helpers visuais dos 9 perfis v2
  const getPapelBadge = (papel?: PapelUsuario | null, construtoraNome?: string) => {
    if (!papel) {
      return (
        <Badge className="bg-rose-100 text-rose-800 border-rose-300 font-bold text-[11px] gap-1">
          <ShieldAlert className="w-3 h-3 text-rose-600" /> Sem perfil
        </Badge>
      )
    }
    switch (papel) {
      // 1. Administrador (AltGruas)
      case 'admin':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-purple-600" /> Administrador
          </Badge>
        )
      // 2. Técnico especialista de manutenção (AltGruas)
      case 'tecnico_manutencao':
      case 'tecnico':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-bold text-[11px] gap-1">
            <Wrench className="w-3 h-3 text-emerald-600" /> Técnico especialista de manutenção
          </Badge>
        )
      // 3. Técnico de diagnóstico e avaliação de risco (AltGruas)
      case 'tecnico_diagnostico':
        return (
          <Badge className="bg-cyan-100 text-cyan-800 border-cyan-200 font-bold text-[11px] gap-1">
            <Layers className="w-3 h-3 text-cyan-600" /> Técnico de diagnóstico e avaliação de risco
          </Badge>
        )
      // 4. Representante legal (Cliente) - substitui Gestor de frota e Construtora (portal)
      case 'representante_legal':
      case 'gestor':
      case 'construtora':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-bold text-[11px] gap-1">
            <Shield className="w-3 h-3 text-blue-600" /> Representante legal
            {construtoraNome ? ` (${construtoraNome})` : ''}
          </Badge>
        )
      // 5. Engenheiro (Cliente)
      case 'engenheiro':
        return (
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-indigo-600" /> Engenheiro
          </Badge>
        )
      // 6. Técnico de segurança do trabalho (Cliente) - substitui Profissional de SST
      case 'tecnico_seguranca':
      case 'sst':
        return (
          <Badge className="bg-teal-100 text-teal-900 border-teal-300 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-teal-700" /> Técnico de segurança do trabalho
          </Badge>
        )
      // 7. Mestre de obra (Cliente)
      case 'mestre_obra':
        return (
          <Badge className="bg-yellow-100 text-yellow-900 border-yellow-300 font-bold text-[11px] gap-1">
            <Building className="w-3 h-3 text-yellow-700" /> Mestre de obra
          </Badge>
        )
      // 8. Operador de equipamento (Cliente)
      case 'operador':
        return (
          <Badge className="bg-amber-100 text-amber-900 border-amber-300 font-bold text-[11px] gap-1">
            <Wrench className="w-3 h-3 text-amber-700" /> Operador de equipamento
          </Badge>
        )
      // 9. Sinaleiro (Cliente)
      case 'sinaleiro':
        return (
          <Badge className="bg-orange-100 text-orange-900 border-orange-300 font-bold text-[11px] gap-1">
            <Shield className="w-3 h-3 text-orange-700" /> Sinaleiro
          </Badge>
        )
      default:
        return <Badge variant="outline">{papel}</Badge>
    }
  }

  const getPapelLabel = (papel?: PapelUsuario | null) => {
    if (!papel) return 'Sem perfil definido'
    switch (papel) {
      case 'admin':
        return 'Administrador'
      case 'tecnico_manutencao':
      case 'tecnico':
        return 'Técnico especialista de manutenção'
      case 'tecnico_diagnostico':
        return 'Técnico de diagnóstico e avaliação de risco'
      case 'representante_legal':
      case 'gestor':
      case 'construtora':
        return 'Representante legal'
      case 'engenheiro':
        return 'Engenheiro'
      case 'tecnico_seguranca':
      case 'sst':
        return 'Técnico de segurança do trabalho'
      case 'mestre_obra':
        return 'Mestre de obra'
      case 'operador':
        return 'Operador de equipamento'
      case 'sinaleiro':
        return 'Sinaleiro'
      default:
        return papel
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-[#004A99]" />
            <h2 className="text-xl md:text-2xl font-black uppercase text-[#1A1A1A] tracking-tight">
              USUÁRIOS
            </h2>
          </div>
          <p className="text-xs md:text-sm text-slate-500">
            Módulo próprio que concentra cadastro, perfis e aprovação de acessos vinculados à
            AltGruas ou clientes.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {isAdmin && (
            <>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="text-xs border-[#004A99]/30 text-[#004A99] hover:bg-[#004A99]/10 font-bold"
                title="Acessar página de Apresentação Comercial do AltGruas Control para reuniões e exportação em PDF"
              >
                <a href="/apresentacao-comercial" target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5 text-[#F48024]" />
                  Apresentação Comercial
                </a>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setModalTemplatesOpen(true)}
                className="text-xs border-[#0F4C5C]/30 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 font-bold"
                title="Visualizar e copiar modelos de e-mail personalizados"
              >
                <Mail className="w-3.5 h-3.5 mr-1.5 text-[#FF8C42]" />
                Modelos de E-mail
              </Button>
            </>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={carregarUsuarios}
            disabled={loading}
            className="text-xs border-slate-300 text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>

          {canManageUsers && (
            <Button
              onClick={handleAbrirModalNovoGeral}
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold shadow-md text-xs"
            >
              <UserPlus className="w-4 h-4 mr-1.5" />
              Novo Usuário
            </Button>
          )}
        </div>
      </div>

      {/* ABAS: USUÁRIOS & PERFIS vs CADASTRO DE CONSTRUTORAS (Aba de construtoras visível apenas para administrador) */}
      {isAdmin ? (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setAbaAtiva('usuarios')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              abaAtiva === 'usuarios'
                ? 'bg-[#0F4C5C] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Usuários do Sistema ({usuariosPorEscopo.length})</span>
          </button>

          <button
            onClick={() => setAbaAtiva('construtoras')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              abaAtiva === 'construtoras'
                ? 'bg-[#0F4C5C] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building className="w-4 h-4" />
            <span>Construtoras Cadastradas ({construtoras.length})</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#0F4C5C] text-white shadow-sm">
            <Users className="w-4 h-4" />
            <span>Usuários da Empresa ({usuariosPorEscopo.length})</span>
          </div>
        </div>
      )}

      {/* AVISO DE PERMISSÃO / PERFIL ATUAL */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#004A99]/10 text-[#004A99] flex items-center justify-center font-bold">
            {profile?.nome ? profile.nome.substring(0, 2).toUpperCase() : 'AG'}
          </div>
          <div>
            <p className="font-bold text-slate-900">
              Você está logado como: <span className="text-[#004A99]">{profile?.nome}</span>
            </p>
            <p className="text-slate-500 text-[11px] flex items-center gap-2 flex-wrap">
              <span>
                Perfil atual:{' '}
                <strong>{getPapelLabel(profile?.papel || 'tecnico_manutencao')}</strong> · E-mail:{' '}
                {profile?.email}
              </span>
              <button
                type="button"
                onClick={() => setModalVerPerfilAtualOpen(true)}
                className="text-[11px] font-bold text-[#004A99] hover:text-[#F48024] hover:underline inline-flex items-center gap-1 cursor-pointer"
                title="Ver perfil atual em modo somente leitura"
              >
                <Eye className="w-3 h-3 text-[#F48024]" />
                Ver perfil atual
              </button>
            </p>
          </div>
        </div>

        {/* Resumo e alerta de contas sem perfil */}
        <div className="flex flex-wrap items-center gap-2">
          {usuariosPorEscopo.filter((u) => !u.papel).length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                {usuariosPorEscopo.filter((u) => !u.papel).length}{' '}
                {usuariosPorEscopo.filter((u) => !u.papel).length === 1
                  ? 'conta sem perfil'
                  : 'contas sem perfil'}
              </span>
            </div>
          )}
        </div>

        <div className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1">
          {isAdmin ? (
            <span className="text-purple-700 font-semibold block">
              ✓ Acesso total: Você pode criar novos usuários, confirmar e-mails manualmente, alterar
              perfis e excluir contas.
            </span>
          ) : isGestor ? (
            <span className="text-blue-700 font-semibold block">
              ℹ Acesso de Representante Legal: Você pode visualizar a equipe, confirmar e-mails
              pendentes e criar contas para sua equipe.
            </span>
          ) : (
            <span className="text-slate-600 block">
              Modo Técnico: Consulta permitida para rastreabilidade de equipe.
            </span>
          )}
          <span className="text-[10px] text-slate-500 block">
            💡 Dica: O admin/representante legal pode confirmar o usuário direto pelo botão{' '}
            <strong>"Confirmar e-mail agora"</strong>, sem depender da entrega do e-mail. O envio de
            e-mail é a alternativa automática.
          </span>
        </div>
      </div>

      {abaAtiva === 'usuarios' ? (
        <>
          {/* FILTROS E BUSCA */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por nome ou e-mail..."
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <div>
                <Select value={filtroPapel} onValueChange={setFiltroPapel}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Filtrar por Perfil" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os perfis</SelectItem>
                    <SelectItem value="sem_perfil">Sem perfil (pendente)</SelectItem>
                    {/* 3 Perfis AltGruas */}
                    <SelectItem value="admin">1. Administrador</SelectItem>
                    <SelectItem value="tecnico_manutencao">
                      2. Técnico especialista de manutenção
                    </SelectItem>
                    <SelectItem value="tecnico_diagnostico">
                      3. Técnico de diagnóstico e avaliação de risco
                    </SelectItem>
                    {/* 6 Perfis Cliente */}
                    <SelectItem value="representante_legal">4. Representante legal</SelectItem>
                    <SelectItem value="engenheiro">5. Engenheiro</SelectItem>
                    <SelectItem value="tecnico_seguranca">
                      6. Técnico de segurança do trabalho
                    </SelectItem>
                    <SelectItem value="mestre_obra">7. Mestre de obra</SelectItem>
                    <SelectItem value="operador">8. Operador de equipamento</SelectItem>
                    <SelectItem value="sinaleiro">9. Sinaleiro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* TABELA DE USUÁRIOS */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-6">Usuário</th>
                    <th className="py-3.5 px-6">E-mail</th>
                    <th className="py-3.5 px-6">Perfil no Sistema</th>
                    <th className="py-3.5 px-6">Construtora Vinculada</th>
                    <th className="py-3.5 px-6">Data de Cadastro</th>
                    {canManageUsers && <th className="py-3.5 px-6 text-right">Ações</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={canManageUsers ? 6 : 5}
                        className="py-12 text-center text-slate-400"
                      >
                        Carregando usuários cadastrados...
                      </td>
                    </tr>
                  ) : usuariosFiltrados.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManageUsers ? 6 : 5}
                        className="py-12 text-center text-slate-400"
                      >
                        Nenhum usuário encontrado com os filtros informados.
                      </td>
                    </tr>
                  ) : (
                    usuariosFiltrados.map((u) => {
                      const isCurrent = u.id === profile?.id
                      const isReenviando = reenviandoEmail === u.email
                      const isConfirmando = confirmandoEmail === u.email
                      const precisaConfirmar = u.isConfirmed === false
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-6">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] font-bold flex items-center justify-center shrink-0 text-xs">
                                {u.nome ? u.nome.substring(0, 2).toUpperCase() : 'U'}
                              </div>
                              <div className="min-w-0">
                                {canManageUsers || isGestor ? (
                                  <button
                                    type="button"
                                    onClick={() => handleAbrirDetalhesUsuario(u)}
                                    className="font-bold text-slate-900 hover:text-[#0F4C5C] hover:underline text-left block leading-tight focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] rounded"
                                    title="Clique para ver os dados completos do usuário"
                                  >
                                    {u.nome}
                                  </button>
                                ) : (
                                  <span className="font-bold text-slate-900 block leading-tight">
                                    {u.nome}
                                  </span>
                                )}
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  {isCurrent && (
                                    <span className="text-[10px] text-[#FF8C42] font-semibold">
                                      (Você)
                                    </span>
                                  )}
                                  {u.isConfirmed !== undefined && (
                                    <span
                                      className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                                        u.isConfirmed
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-amber-100 text-amber-800'
                                      }`}
                                    >
                                      {u.isConfirmed ? 'Confirmado' : 'Pendente'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-6 font-mono text-slate-700">{u.email}</td>

                          <td className="py-3.5 px-6">
                            {isAdmin && !isCurrent ? (
                              <div className="flex items-center gap-1.5">
                                <Select
                                  value={u.papel || 'sem_perfil'}
                                  onValueChange={(val: string) => {
                                    if (val !== 'sem_perfil') {
                                      handleAlterarPapel(u.id, val as PapelUsuario, undefined, {
                                        nome: u.nome,
                                        email: u.email,
                                      })
                                    }
                                  }}
                                >
                                  <SelectTrigger
                                    className={`h-7 text-xs w-48 ${!u.papel ? 'border-rose-300 bg-rose-50/50' : ''}`}
                                  >
                                    <SelectValue>
                                      {getPapelBadge(u.papel, u.construtoraNome)}
                                    </SelectValue>
                                  </SelectTrigger>
                                  <SelectContent>
                                    {!u.papel && (
                                      <SelectItem
                                        value="sem_perfil"
                                        disabled
                                        className="text-rose-700 font-bold"
                                      >
                                        Definir perfil abaixo...
                                      </SelectItem>
                                    )}
                                    {/* 3 Perfis AltGruas */}
                                    <SelectItem value="admin">1. Administrador</SelectItem>
                                    <SelectItem value="tecnico_manutencao">
                                      2. Técnico especialista de manutenção
                                    </SelectItem>
                                    <SelectItem value="tecnico_diagnostico">
                                      3. Técnico de diagnóstico e avaliação de risco
                                    </SelectItem>
                                    {/* 6 Perfis Cliente */}
                                    <SelectItem value="representante_legal">
                                      4. Representante legal
                                    </SelectItem>
                                    <SelectItem value="engenheiro">5. Engenheiro</SelectItem>
                                    <SelectItem value="tecnico_seguranca">
                                      6. Técnico de segurança do trabalho
                                    </SelectItem>
                                    <SelectItem value="mestre_obra">7. Mestre de obra</SelectItem>
                                    <SelectItem value="operador">
                                      8. Operador de equipamento
                                    </SelectItem>
                                    <SelectItem value="sinaleiro">9. Sinaleiro</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            ) : (
                              getPapelBadge(u.papel, u.construtoraNome)
                            )}
                          </td>

                          <td className="py-3.5 px-6 text-slate-600">
                            {u.papel === 'construtora' ||
                            u.papel === 'representante_legal' ||
                            u.papel === 'engenheiro' ||
                            u.papel === 'tecnico_seguranca' ||
                            u.papel === 'mestre_obra' ||
                            u.papel === 'operador' ||
                            u.papel === 'sinaleiro' ||
                            u.papel === 'gestor' ||
                            u.papel === 'sst' ||
                            u.construtoraId ? (
                              <div className="flex items-center gap-2">
                                {u.construtoraId ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      u.construtoraId &&
                                      handleClicarConstrutoraDoUsuario(u.construtoraId)
                                    }
                                    className="font-bold text-[#0F4C5C] hover:text-[#FF8C42] hover:underline flex items-center gap-1.5 group text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] rounded px-1 -ml-1 transition-colors"
                                    title={`Abrir detalhes da construtora "${u.construtoraNome || 'vinculada'}"`}
                                  >
                                    <Building className="w-3.5 h-3.5 text-[#FF8C42] shrink-0 group-hover:scale-110 transition-transform" />
                                    <span className="underline decoration-slate-300 group-hover:decoration-[#FF8C42] underline-offset-2">
                                      {u.construtoraNome || 'Construtora vinculada'}
                                    </span>
                                    <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-[#FF8C42] shrink-0 opacity-70 group-hover:opacity-100" />
                                  </button>
                                ) : (
                                  <span className="text-amber-600 italic">Não vinculada</span>
                                )}

                                {isAdmin && (
                                  <Select
                                    value={u.construtoraId || 'none'}
                                    onValueChange={(val) =>
                                      handleAlterarConstrutoraVinculada(
                                        u.id,
                                        val === 'none' ? null : val,
                                      )
                                    }
                                  >
                                    <SelectTrigger
                                      className="h-6 w-6 p-0 border-slate-200 text-slate-400 hover:text-slate-700 ml-1 shrink-0"
                                      title="Alterar vínculo de construtora"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="none" className="text-slate-400 italic">
                                        Nenhuma (desvincular)
                                      </SelectItem>
                                      {construtoras.map((c) => (
                                        <SelectItem key={c.id} value={c.id}>
                                          {c.nome}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">Uso interno AltGruas</span>
                            )}
                          </td>

                          <td className="py-3.5 px-6 text-slate-500">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString('pt-BR') : '—'}
                          </td>

                          {canManageUsers && (
                            <td className="py-3.5 px-6 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Botão Abrir Detalhes do Usuário */}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleAbrirDetalhesUsuario(u)}
                                  className="h-8 px-2.5 text-[11px] font-bold border-slate-300 text-slate-700 hover:bg-slate-100 gap-1"
                                  title="Ver ficha e dados completos do usuário"
                                >
                                  <User className="w-3 h-3 text-[#0F4C5C]" />
                                  <span className="hidden md:inline">Ver dados</span>
                                </Button>

                                {/* Botão Confirmar e-mail agora (apenas quando não confirmado) */}
                                {precisaConfirmar && (
                                  <Button
                                    size="sm"
                                    disabled={isConfirmando || isReenviando}
                                    onClick={() => handleConfirmarEmailAgora(u)}
                                    className="h-8 px-2.5 text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white gap-1 shadow-sm"
                                    title="Confirmar imediatamente o e-mail deste usuário sem depender do e-mail chegar"
                                  >
                                    <CheckCircle2
                                      className={`w-3 h-3 ${isConfirmando ? 'animate-spin' : ''}`}
                                    />
                                    <span className="hidden sm:inline">
                                      {isConfirmando ? 'Confirmando...' : 'Confirmar e-mail'}
                                    </span>
                                    <span className="sm:hidden">Confirmar</span>
                                  </Button>
                                )}

                                {/* Botão Convidar (Personalizado) */}
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => handleAbrirConvite(u)}
                                  className="h-8 px-2.5 text-[11px] font-bold bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white gap-1 shadow-sm"
                                  title="Gerar convite personalizado para WhatsApp, PDF ou cópia de texto"
                                >
                                  <Send className="w-3 h-3 text-[#FF8C42]" />
                                  <span>Convidar</span>
                                </Button>

                                {/* Botão Reenviar Confirmação de E-mail */}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isReenviando || isConfirmando}
                                  onClick={() => handleReenviarConfirmacao(u)}
                                  className="h-8 px-2 text-[11px] font-bold border-amber-300 text-amber-800 hover:bg-amber-50 hover:border-amber-400 gap-1"
                                  title="Reenviar e-mail com link de confirmação/ativação oficial AltGruas"
                                >
                                  <Send
                                    className={`w-3 h-3 ${isReenviando ? 'animate-pulse' : ''}`}
                                  />
                                  <span className="hidden xl:inline">
                                    {isReenviando ? 'Enviando...' : 'Reenviar'}
                                  </span>
                                </Button>

                                {isAdmin && !isCurrent && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleAbrirConfirmacaoExclusaoUsuario(u)}
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 h-8"
                                    title="Excluir usuário (exclusivo admin)"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* ABA: GESTÃO DE CONSTRUTORAS */
        <div className="space-y-4">
          {/* Painel de Gestão Comercial e Demonstrações da Política de Uso */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Clientes da Base
                </span>
                <span className="text-xl font-black text-blue-700">
                  {
                    construtoras.filter(
                      (c) => c.clienteBase && !c.clienteNero && c.statusComercial !== 'suspenso',
                    ).length
                  }
                </span>
                <span className="text-[10px] text-slate-500 block">Frota ilimitada</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                <Building className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Clientes NeRo
                </span>
                <span className="text-xl font-black text-purple-700">
                  {
                    construtoras.filter(
                      (c) => c.clienteNero && !c.clienteBase && c.statusComercial !== 'suspenso',
                    ).length
                  }
                </span>
                <span className="text-[10px] text-slate-500 block">Pacote vigente</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Base + NeRo
                </span>
                <span className="text-xl font-black text-emerald-700">
                  {
                    construtoras.filter(
                      (c) => c.clienteBase && c.clienteNero && c.statusComercial !== 'suspenso',
                    ).length
                  }
                </span>
                <span className="text-[10px] text-slate-500 block">Condição mais ampla</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                  Em Demonstração
                </span>
                <span className="text-xl font-black text-amber-600">
                  {
                    construtoras.filter(
                      (c) => !c.clienteBase && !c.clienteNero && c.statusComercial !== 'suspenso',
                    ).length
                  }
                </span>
                <span className="text-[10px] text-slate-500 block">1 equipamento · 30d</span>
              </div>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-600">Filtrar por Perfil:</span>
              <button
                type="button"
                onClick={() => setFiltroPerfilConstrutora('todos')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  filtroPerfilConstrutora === 'todos'
                    ? 'bg-[#0F4C5C] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Todas ({construtoras.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroPerfilConstrutora('clientes')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  filtroPerfilConstrutora === 'clientes'
                    ? 'bg-[#0F4C5C] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Clientes ({construtoras.filter((c) => c.clienteBase || c.clienteNero).length})
              </button>
              <button
                type="button"
                onClick={() => setFiltroPerfilConstrutora('demonstracao')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                  filtroPerfilConstrutora === 'demonstracao'
                    ? 'bg-[#0F4C5C] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Demonstração ({construtoras.filter((c) => !c.clienteBase && !c.clienteNero).length})
              </button>
            </div>

            {canManageFleet && (
              <Button
                onClick={handleAbrirNovaConstrutora}
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs"
              >
                <Building className="w-4 h-4 mr-1.5" /> Nova Construtora
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {construtoras.length === 0 ? (
              <div className="col-span-full bg-white p-10 text-center rounded-2xl border border-slate-200">
                <Building className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">Nenhuma construtora cadastrada</p>
                <p className="text-xs text-slate-500 mt-1">
                  Cadastre as construtoras para vincular às obras e liberar o Portal da Construtora.
                </p>
                {canManageFleet && (
                  <Button
                    onClick={handleAbrirNovaConstrutora}
                    className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs mt-4"
                  >
                    Cadastrar Primeira Construtora
                  </Button>
                )}
              </div>
            ) : (
              construtoras
                .filter((c) => {
                  if (filtroPerfilConstrutora === 'clientes') {
                    return c.clienteBase || c.clienteNero
                  }
                  if (filtroPerfilConstrutora === 'demonstracao') {
                    return !c.clienteBase && !c.clienteNero
                  }
                  return true
                })
                .map((c) => {
                  const usuariosDesta = usuarios.filter((u) => u.construtoraId === c.id)
                  const obrasDesta = obras.filter((o) => o.construtoraId === c.id)
                  const obrasIdsDesta = new Set(obrasDesta.map((o) => o.id))
                  const equipamentosDesta = equipamentos.filter((eq) =>
                    obrasIdsDesta.has(eq.obraId),
                  )
                  const estadoDemo = avaliarStatusConstrutora(c, equipamentosDesta.length)

                  return (
                    <div
                      key={c.id}
                      className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3.5 hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => handleAbrirDetalhesConstrutora(c)}
                              className="w-10 h-10 rounded-xl bg-[#0F4C5C]/10 hover:bg-[#0F4C5C]/20 text-[#0F4C5C] flex items-center justify-center font-bold transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                              title={`Ver dados completos de ${c.nome}`}
                            >
                              <Building className="w-5 h-5" />
                            </button>
                            <div>
                              <button
                                type="button"
                                onClick={() => handleAbrirDetalhesConstrutora(c)}
                                className="font-bold text-sm text-slate-900 hover:text-[#0F4C5C] hover:underline leading-tight text-left block cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F4C5C] rounded"
                                title={`Abrir dados e resumo de ${c.nome}`}
                              >
                                {c.nome}
                              </button>
                              {c.cnpj && (
                                <span className="text-[11px] text-slate-500 font-mono block">
                                  CNPJ: {c.cnpj}
                                </span>
                              )}
                            </div>
                          </div>
                          <BadgePerfilConstrutora
                            perfil={c.perfilAcesso}
                            clienteBase={c.clienteBase}
                            clienteNero={c.clienteNero}
                            statusComercial={c.statusComercial}
                            tamanho="sm"
                          />
                        </div>

                        {/* Se for demonstração, exibe aviso dos dias restantes ou consulta permanente */}
                        {estadoDemo.isDemo && (
                          <div className="p-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center justify-between">
                            <span className="font-semibold flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              {estadoDemo.isConsultaPermanente || estadoDemo.isSomenteLeitura
                                ? 'Consulta Permanente'
                                : `${estadoDemo.diasAtivaRestantes} dias ativos`}
                            </span>
                            <span className="font-mono text-[10px] text-amber-800">
                              Frota: {equipamentosDesta.length}/1 eq.
                            </span>
                          </div>
                        )}

                        {/* Resumo de Obras e Equipamentos */}
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                              Obras Vinculadas
                            </span>
                            <span className="text-base font-black text-[#0F4C5C]">
                              {obrasDesta.length}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/60">
                            <span className="text-[10px] uppercase font-bold text-amber-700 block tracking-wider">
                              Equipamentos
                            </span>
                            <span className="text-base font-black text-[#FF8C42]">
                              {equipamentosDesta.length}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1 text-xs text-slate-600 border-t border-slate-100 pt-2">
                          {c.contato && (
                            <p>
                              Contato: <strong>{c.contato}</strong>
                            </p>
                          )}
                          {c.email && (
                            <p>
                              E-mail: <span className="font-mono">{c.email}</span>
                            </p>
                          )}
                          {c.telefone && (
                            <p>
                              Telefone: <span>{c.telefone}</span>
                            </p>
                          )}
                          {c.endereco && (
                            <p className="text-slate-500 text-[11px] line-clamp-1">{c.endereco}</p>
                          )}
                        </div>
                      </div>

                      {/* Lista interativa dos usuários vinculados a esta construtora */}
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                            <Users className="w-3 h-3 text-[#FF8C42]" />
                            Usuários do Portal ({usuariosDesta.length})
                          </span>
                          {canManageFleet && (
                            <button
                              type="button"
                              onClick={() => handleAbrirModalNovoParaConstrutora(c)}
                              className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 hover:underline"
                              title={`Cadastrar novo usuário para ${c.nome}`}
                            >
                              + Adicionar
                            </button>
                          )}
                        </div>

                        {usuariosDesta.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic">
                            Nenhum usuário cadastrado para esta construtora.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {usuariosDesta.map((u) =>
                              canManageUsers || isGestor ? (
                                <button
                                  key={u.id}
                                  type="button"
                                  onClick={() => handleAbrirDetalhesUsuario(u)}
                                  className="group inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100/90 border border-amber-200/80 text-amber-950 text-[11px] font-semibold transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                                  title={`Abrir dados de ${u.nome} (${u.email}) — ${
                                    u.isConfirmed ? 'Confirmado' : 'Confirmação pendente'
                                  }`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF8C42] group-hover:scale-125 transition-transform" />
                                  <span className="underline decoration-amber-300 group-hover:decoration-amber-600 underline-offset-2 truncate max-w-[140px]">
                                    {u.nome}
                                  </span>
                                  {u.isConfirmed === false && (
                                    <span
                                      className="w-1.5 h-1.5 rounded-full bg-amber-500"
                                      title="Pendente de confirmação"
                                    />
                                  )}
                                </button>
                              ) : (
                                <span
                                  key={u.id}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]"
                                >
                                  {u.nome}
                                </span>
                              ),
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAbrirDetalhesConstrutora(c)}
                          className="text-[11px] font-bold text-[#0F4C5C] hover:text-[#0C3E4B] hover:bg-[#0F4C5C]/10 h-7 px-2 -ml-1 gap-1"
                          title="Ver todos os detalhes da construtora"
                        >
                          <ExternalLink className="w-3 h-3 text-[#FF8C42]" />
                          <span>Ver Ficha Completa</span>
                        </Button>

                        {canManageFleet && (
                          <div className="flex items-center gap-1.5 self-end sm:self-auto flex-wrap justify-end">
                            {/* Botão Novo Usuário vinculado diretamente a esta construtora (Apenas Admin/Gestor com permissão de usuários) */}
                            {canManageUsers && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleAbrirModalNovoParaConstrutora(c)}
                                className="border-emerald-300 text-emerald-800 hover:bg-emerald-50 hover:border-emerald-400 font-bold text-xs h-8 px-2.5 gap-1"
                                title={`Cadastrar novo usuário vinculado à construtora ${c.nome}`}
                              >
                                <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Novo Usuário</span>
                              </Button>
                            )}

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleAbrirEditarConstrutora(c)}
                              className="border-[#0F4C5C]/30 text-[#0F4C5C] hover:bg-[#0F4C5C]/10 font-bold text-xs h-8 px-2.5"
                              title={`Editar dados de ${c.nome}`}
                            >
                              <Pencil className="w-3.5 h-3.5 mr-1 text-[#FF8C42]" />
                              Editar
                            </Button>
                            <Button
                              onClick={() => handleAbrirGerenciadorObras(c)}
                              size="sm"
                              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs h-8 shadow-sm px-3"
                            >
                              Gerenciar Obras ({obrasDesta.length})
                            </Button>

                            {/* Botão Excluir Construtora (Exclusivo Administrador) */}
                            {isAdmin && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleAbrirConfirmacaoExclusaoConstrutora(c)}
                                className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 h-8 w-8"
                                title={`Excluir construtora "${c.nome}" (exclusivo admin)`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })
            )}
          </div>
        </div>
      )}

      {/* DIÁLOGO DE CONFIRMAÇÃO DE EXCLUSÃO DE CONSTRUTORA (EXCLUSIVO ADMIN) */}
      <Dialog
        open={Boolean(construtoraParaExcluir)}
        onOpenChange={(aberto) => {
          if (!aberto && !excluindoConstrutora) setConstrutoraParaExcluir(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Excluir Construtora Cadastrada?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 pt-1 leading-relaxed space-y-2">
              <span className="block font-semibold text-slate-800">
                Você está prestes a excluir permanentemente a construtora{' '}
                <strong className="text-red-700">"{construtoraParaExcluir?.nome}"</strong>.
              </span>
              <span className="block text-slate-600">
                Esta ação é definitiva e não pode ser desfeita. Apenas usuários com papel de{' '}
                <strong>Administrador</strong> têm autorização para realizar esta operação.
              </span>
            </DialogDescription>
          </DialogHeader>

          {construtoraParaExcluir &&
            (() => {
              const usuariosDesta = usuarios.filter(
                (u) => u.construtoraId === construtoraParaExcluir.id,
              )
              const obrasDesta = obras.filter((o) => o.construtoraId === construtoraParaExcluir.id)
              const obrasIdsDesta = new Set(obrasDesta.map((o) => o.id))
              const equipamentosDesta = equipamentos.filter((eq) => obrasIdsDesta.has(eq.obraId))

              return (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-amber-950">
                    <AlertCircle className="w-4 h-4 text-[#FF8C42] shrink-0" />
                    <span>O que acontecerá com os vínculos:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1.5 text-[11px] text-amber-900 pl-1">
                    <li>
                      <strong>{obrasDesta.length} obra(s) vinculada(s)</strong> serão desvinculadas
                      desta construtora e mantidas no sistema normalmente.
                    </li>
                    <li>
                      <strong>{usuariosDesta.length} usuário(s) vinculado(s)</strong> terão seu
                      vínculo removido, perdendo o acesso específico a este portal.
                    </li>
                    <li>
                      <strong>{equipamentosDesta.length} equipamento(s)</strong> alocado(s) nas
                      obras permanecem totalmente seguros. Todo o histórico técnico (eventos,
                      manutenções, laudos, fotos e documentos) continua 100% preservado.
                    </li>
                  </ul>
                </div>
              )
            })()}

          <DialogFooter className="border-t pt-3 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={excluindoConstrutora}
              onClick={() => setConstrutoraParaExcluir(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={excluindoConstrutora}
              onClick={handleConfirmarExclusaoConstrutora}
              className="bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              {excluindoConstrutora ? 'Excluindo...' : 'Confirmar Exclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* MODAL NOVO USUÁRIO (REUTILIZÁVEL: GERAL OU DIRETO PELO PAINEL DA CONSTRUTORA) */}
      <ModalNovoUsuario
        open={modalNovoOpen}
        onOpenChange={(open) => {
          setModalNovoOpen(open)
          if (!open) {
            setConstrutoraAlvoUsuario(null)
          }
        }}
        construtoras={construtoras}
        isAdmin={isAdmin}
        construtoraPredefinida={construtoraAlvoUsuario}
        onAbrirNovaConstrutora={handleAbrirNovaConstrutora}
        onUsuarioCriado={handleUsuarioCriadoSucesso}
      />

      {/* MODAL CADASTRAR / EDITAR CONSTRUTORA */}
      <Dialog
        open={modalConstrutoraOpen}
        onOpenChange={(open) => {
          setModalConstrutoraOpen(open)
          if (!open) setConstrutoraEmEdicao(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
              {construtoraEmEdicao ? (
                <>
                  <Pencil className="w-5 h-5 text-[#FF8C42]" />
                  Editar Construtora
                </>
              ) : (
                <>
                  <Building className="w-5 h-5 text-[#FF8C42]" />
                  Cadastrar Construtora
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {construtoraEmEdicao
                ? 'Atualize os dados cadastrais da construtora. As alterações refletem imediatamente no sistema.'
                : 'Cadastre a construtora para vincular às obras e permitir acessos ao portal.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSalvarConstrutora} className="space-y-3 py-1 text-xs">
            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Razão Social / Nome Fantasia *
              </Label>
              <Input
                required
                value={formConstrutoraNome}
                onChange={(e) => setFormConstrutoraNome(e.target.value)}
                placeholder="Ex: Construtora Cyrela / Mendes & Cia"
                className="mt-1 text-xs h-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs font-semibold text-slate-700">CNPJ</Label>
                <Input
                  value={formConstrutoraCnpj}
                  onChange={(e) => setFormConstrutoraCnpj(e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className="mt-1 text-xs h-9 font-mono"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">Telefone / Ramal</Label>
                <Input
                  value={formConstrutoraTel}
                  onChange={(e) => setFormConstrutoraTel(e.target.value)}
                  placeholder="(11) 3000-0000"
                  className="mt-1 text-xs h-9"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Contato / Engenheiro Responsável
              </Label>
              <Input
                value={formConstrutoraContato}
                onChange={(e) => setFormConstrutoraContato(e.target.value)}
                placeholder="Ex: Eng. Rafael Almeida"
                className="mt-1 text-xs h-9"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">E-mail de Contato</Label>
              <Input
                type="email"
                value={formConstrutoraEmail}
                onChange={(e) => setFormConstrutoraEmail(e.target.value)}
                placeholder="engenharia@construtora.com.br"
                className="mt-1 text-xs h-9"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Endereço / Sede (Opcional)
              </Label>
              <Input
                value={formConstrutoraEndereco}
                onChange={(e) => setFormConstrutoraEndereco(e.target.value)}
                placeholder="Av. Paulista, 1000 - São Paulo/SP"
                className="mt-1 text-xs h-9"
              />
            </div>

            {/* SEÇÃO QUALIFICAÇÃO DO CLIENTE & POLÍTICA DE USO (RESTRITA A ADMIN/GESTOR) */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#0F4C5C]">
                <ShieldCheck className="w-4 h-4 text-[#FF8C42]" />
                <span>Qualificação Comercial & Perfil de Acesso</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                A marcação dessas caixas define automaticamente o perfil de acesso da construtora no
                app. Responsável: administração e gestão comercial da AltGruas.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <label className="flex items-start gap-2 p-2.5 rounded-lg border bg-white cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={formClienteBase}
                    onChange={(e) => setFormClienteBase(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#0F4C5C] focus:ring-[#0F4C5C]"
                  />
                  <div className="text-[11px]">
                    <span className="font-bold text-slate-900 block">Cliente da base</span>
                    <span className="text-slate-500 text-[10px]">
                      Relacionamento ativo com AltGruas ou Fator 4. Uso gratuito e ilimitado.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2 p-2.5 rounded-lg border bg-white cursor-pointer hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={formClienteNero}
                    onChange={(e) => setFormClienteNero(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#0F4C5C] focus:ring-[#0F4C5C]"
                  />
                  <div className="text-[11px]">
                    <span className="font-bold text-slate-900 block">Cliente NeRo</span>
                    <span className="text-slate-500 text-[10px]">
                      Pacote NeRo contratado. Uso gratuito e ilimitado.
                    </span>
                  </div>
                </label>
              </div>

              {!formClienteBase && !formClienteNero && (
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px]">
                  <strong>Perfil Demonstração (Política v1.1):</strong> Sem marcação de cliente, a
                  construtora opera por 30 dias corridos de registros com limite de 1 equipamento.
                  Após os 30 dias, passa a consulta e exportação permanente até a conversão.
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <Label className="text-[10px] font-bold text-slate-700">Status Comercial</Label>
                  <select
                    value={formStatusComercial}
                    onChange={(e) => setFormStatusComercial(e.target.value as any)}
                    className="w-full text-xs rounded-lg border border-slate-300 bg-white p-1.5 mt-0.5"
                  >
                    <option value="ativo">Ativo</option>
                    <option value="somente_leitura">Somente Leitura</option>
                    <option value="suspenso">Suspenso</option>
                  </select>
                </div>

                <div>
                  <Label className="text-[10px] font-bold text-slate-700">
                    Decisão Encerramento
                  </Label>
                  <select
                    value={formDecisaoEncerramento}
                    onChange={(e) => setFormDecisaoEncerramento(e.target.value as any)}
                    className="w-full text-xs rounded-lg border border-slate-300 bg-white p-1.5 mt-0.5"
                  >
                    <option value="demonstracao">Mover para Demo</option>
                    <option value="suspender">Suspender Acesso</option>
                  </select>
                </div>
              </div>
            </div>

            <DialogFooter className="border-t pt-3 mt-4 flex items-center justify-between">
              {construtoraEmEdicao && isAdmin ? (
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    const target = construtoraEmEdicao
                    setModalConstrutoraOpen(false)
                    setConstrutoraEmEdicao(null)
                    handleAbrirConfirmacaoExclusaoConstrutora(target)
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white font-bold"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" />
                  Excluir Construtora
                </Button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setModalConstrutoraOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={salvandoConstrutora}
                  size="sm"
                  className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold"
                >
                  {salvandoConstrutora
                    ? construtoraEmEdicao
                      ? 'Salvando alterações...'
                      : 'Salvando...'
                    : construtoraEmEdicao
                      ? 'Salvar Alterações'
                      : 'Cadastrar Construtora'}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL DE MODELOS DE E-MAIL (NÍVEL 1) */}
      <ModalModelosEmail open={modalTemplatesOpen} onOpenChange={setModalTemplatesOpen} />

      {/* MODAL GERENCIADOR DE OBRAS DA CONSTRUTORA */}
      <ModalGerenciarObras
        open={modalObrasConstrutoraOpen}
        onOpenChange={(val) => {
          setModalObrasConstrutoraOpen(val)
          if (!val) setConstrutoraSelecionadaObras(null)
        }}
        construtora={construtoraSelecionadaObras}
      />

      {/* MODAL LINK DE ATIVAÇÃO / CONFIRMAÇÃO GERADO (REUTILIZÁVEL) */}
      <ModalLinkAtivacao
        open={modalLinkOpen}
        onOpenChange={setModalLinkOpen}
        usuarioInfo={usuarioCriadoInfo}
        onAbrirConvitePersonalizado={(info) => {
          setUsuarioParaConvite({
            id: info.id,
            nome: info.nome,
            email: info.email,
            papel: info.papel,
            construtoraId: info.construtoraId,
            construtoraNome: info.construtoraNome,
            isConfirmed: false,
            linkAtivacao: info.link,
          })
          setModalConviteOpen(true)
        }}
      />

      {/* MODAL DETALHE DE USUÁRIO (NAVEGAÇÃO CRUZADA) */}
      <ModalDetalheUsuario
        open={modalDetalheUsuarioOpen}
        onOpenChange={(aberto) => {
          setModalDetalheUsuarioOpen(aberto)
          if (!aberto) setUsuarioEmDetalhe(null)
        }}
        usuario={usuarioEmDetalhe}
        construtoras={construtoras}
        isAdmin={isAdmin}
        isGestor={isGestor}
        currentUserId={profile?.id}
        onAbrirConvite={handleAbrirConvite}
        onConfirmarEmailAgora={handleConfirmarEmailAgora}
        onReenviarConfirmacao={handleReenviarConfirmacao}
        onAlterarPapel={async (uid, novoPapel, novoCid) => {
          await handleAlterarPapel(uid, novoPapel, novoCid, {
            nome: usuarioEmDetalhe?.nome,
            email: usuarioEmDetalhe?.email,
          })
          // Atualiza estado do modal
          setUsuarioEmDetalhe((prev) =>
            prev ? { ...prev, papel: novoPapel, construtoraId: novoCid || undefined } : null,
          )
        }}
        onAlterarConstrutoraVinculada={async (uid, cid) => {
          await handleAlterarConstrutoraVinculada(uid, cid)
          const cNome = cid ? construtoras.find((c) => c.id === cid)?.nome : undefined
          setUsuarioEmDetalhe((prev) =>
            prev ? { ...prev, construtoraId: cid || undefined, construtoraNome: cNome } : null,
          )
        }}
        onNavegarParaConstrutora={(c) => {
          handleAbrirDetalhesConstrutora(c)
        }}
        onExcluirUsuario={(u) => {
          handleAbrirConfirmacaoExclusaoUsuario(u)
        }}
      />

      {/* DIÁLOGO DE CONFIRMAÇÃO DE EXCLUSÃO DE USUÁRIO (EXCLUSIVO ADMIN) */}
      <Dialog
        open={Boolean(usuarioParaExcluir)}
        onOpenChange={(aberto) => {
          if (!aberto && !excluindoUsuario) setUsuarioParaExcluir(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-2">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Excluir Usuário do Sistema?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 pt-1 leading-relaxed space-y-2">
              <span className="block font-semibold text-slate-800">
                Você está prestes a excluir a conta de{' '}
                <strong className="text-red-700">"{usuarioParaExcluir?.nome}"</strong> (
                {usuarioParaExcluir?.email}).
              </span>
              <span className="block text-slate-600">
                Esta ação é definitiva e removerá o acesso desta conta ao app. Apenas usuários com
                perfil de <strong>Administrador</strong> têm permissão para executar esta operação.
              </span>
            </DialogDescription>
          </DialogHeader>

          {usuarioParaExcluir && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-amber-950">
                <AlertCircle className="w-4 h-4 text-[#FF8C42] shrink-0" />
                <span>Preservação de Histórico & Rastreabilidade NeRo:</span>
              </div>
              <ul className="list-disc list-inside space-y-1.5 text-[11px] text-amber-900 pl-1">
                <li>
                  <strong>Histórico técnico 100% preservado:</strong> todos os eventos técnicos,
                  inspeções de checklist, ocorrências e fotos elaborados por este usuário permanecem
                  com o nome do autor registrado para fins de apoio à rastreabilidade NR-18/NR-35.
                </li>
                <li>
                  <strong>Equipamentos e Obras:</strong> nenhum equipamento ou obra vinculada é
                  afetado ou excluído pela remoção deste usuário.
                </li>
                <li>
                  {usuarioParaExcluir.papel === 'construtora' ? (
                    <span>
                      <strong>Portal da Construtora:</strong> o acesso específico deste usuário ao
                      portal da parceira{' '}
                      <strong>{usuarioParaExcluir.construtoraNome || 'vinculada'}</strong> será
                      revogado imediatamente.
                    </span>
                  ) : (
                    <span>
                      <strong>Acesso ao Sistema:</strong> a conta de autenticação e as permissões de{' '}
                      <strong>{getPapelLabel(usuarioParaExcluir.papel)}</strong> serão completamente
                      revogadas.
                    </span>
                  )}
                </li>
              </ul>
            </div>
          )}

          <DialogFooter className="border-t pt-3 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={excluindoUsuario}
              onClick={() => setUsuarioParaExcluir(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={excluindoUsuario}
              onClick={handleConfirmarExclusaoUsuario}
              className="bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              {excluindoUsuario ? 'Excluindo...' : 'Confirmar Exclusão'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL DETALHES DA CONSTRUTORA (NAVEGAÇÃO CRUZADA) */}
      <ModalDetalhesConstrutora
        open={modalDetalheConstrutoraOpen}
        onOpenChange={(aberto) => {
          setModalDetalheConstrutoraOpen(aberto)
          if (!aberto) setConstrutoraEmDetalhe(null)
        }}
        construtora={construtoraEmDetalhe}
        obras={obras}
        equipamentos={equipamentos}
        usuarios={usuarios}
        canManageFleet={canManageFleet}
        isAdmin={isAdmin}
        onEditar={(c) => handleAbrirEditarConstrutora(c)}
        onGerenciarObras={(c) => handleAbrirGerenciadorObras(c)}
        onNovoUsuario={(c) => handleAbrirModalNovoParaConstrutora(c)}
        onExcluir={(c) => handleAbrirConfirmacaoExclusaoConstrutora(c)}
        onSelecionarUsuario={(u) => handleAbrirDetalhesUsuario(u)}
        onAtualizarConstrutora={() => {
          recarregarConstrutoras()
          carregarUsuarios()
        }}
      />

      {/* MODAL SOMENTE LEITURA DO PERFIL ATUAL */}
      <ModalVerPerfilAtual
        open={modalVerPerfilAtualOpen}
        onOpenChange={setModalVerPerfilAtualOpen}
      />
      {/* MODAL DE CONVITE PERSONALIZADO (NOVO FLUXO) */}
      <ModalConviteUsuario
        open={modalConviteOpen}
        onOpenChange={(aberto) => {
          setModalConviteOpen(aberto)
          if (!aberto) setUsuarioParaConvite(null)
        }}
        usuario={usuarioParaConvite}
        construtoras={construtoras}
        canConfirmAdmin={canManageUsers}
        onUsuarioConfirmado={handleUsuarioConfirmadoNoConvite}
      />
    </div>
  )
}
