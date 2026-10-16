import React, { useState, useEffect, useCallback } from 'react'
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
} from 'lucide-react'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { PerfilUsuario, PapelUsuario, Construtora } from '@/types/prontuario'
import { useApp } from '@/context/AppContext'
import {
  cadastrarUsuarioPeloAdmin,
  reenviarConfirmacaoUsuario,
  traduzirErroSupabase,
} from '@/services/adminUsersService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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

export default function Usuarios() {
  const { profile, isAdmin, isGestor, canManageUsers, canManageFleet } = useAuth()
  const {
    construtoras,
    obras,
    equipamentos,
    adicionarConstrutora,
    atualizarConstrutora,
    recarregarConstrutoras,
  } = useApp()
  const [usuarios, setUsuarios] = useState<PerfilUsuario[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtroPapel, setFiltroPapel] = useState<string>('todos')

  // Abas de visualização (Usuários / Gestão de Construtoras)
  const [abaAtiva, setAbaAtiva] = useState<'usuarios' | 'construtoras'>('usuarios')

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
  const [salvandoConstrutora, setSalvandoConstrutora] = useState(false)

  // Modal Novo Usuário
  const [modalNovoOpen, setModalNovoOpen] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [novoEmail, setNovoEmail] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [novoPapel, setNovoPapel] = useState<PapelUsuario>('tecnico')
  const [novoConstrutoraId, setNovoConstrutoraId] = useState<string>('')
  const [criando, setCriando] = useState(false)
  const [erroModal, setErroModal] = useState<string | null>(null)
  const [rateLimitAlerta, setRateLimitAlerta] = useState<boolean>(false)

  // Modal com Link de Ativação / Sucesso de Cadastro
  const [modalLinkOpen, setModalLinkOpen] = useState(false)
  const [usuarioCriadoInfo, setUsuarioCriadoInfo] = useState<{
    nome: string
    email: string
    papel: PapelUsuario
    link?: string | null
    aviso?: string
  } | null>(null)

  // Estado de reenvio de confirmação
  const [reenviandoEmail, setReenviandoEmail] = useState<string | null>(null)

  // Carregar lista de perfis do Supabase
  const carregarUsuarios = useCallback(async () => {
    setLoading(true)
    try {
      // Busca perfis com relacionamento para construtoras
      const { data, error } = await supabase
        .from('profiles')
        .select('*, construtoras(id, nome)')
        .order('created_at', { ascending: true })

      if (error) {
        console.error('Erro ao listar perfis:', error)
        // Fallback: tentar consulta simples em profiles sem join caso o join falhe
        const { data: fallbackData, error: fallbackErr } = await supabase
          .from('profiles')
          .select('*')
          .order('created_at', { ascending: true })

        if (fallbackErr) {
          toast.error('Erro ao carregar lista de usuários')
        } else {
          const formatados: PerfilUsuario[] = (fallbackData || []).map((row: any) => {
            const constrObj = construtoras.find((c) => c.id === row.construtora_id)
            return {
              id: row.id,
              email: row.email,
              nome: row.nome,
              papel: row.papel as PapelUsuario,
              construtoraId: row.construtora_id || undefined,
              construtoraNome: constrObj?.nome,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
            }
          })
          setUsuarios(formatados)
        }
      } else {
        const formatados: PerfilUsuario[] = (data || []).map((row: any) => {
          // Se o join não trouxe o nome (ex.: cache local de construtoras), faz fallback no estado local
          const cNome =
            row.construtoras?.nome ||
            (row.construtora_id
              ? construtoras.find((c) => c.id === row.construtora_id)?.nome
              : undefined)
          return {
            id: row.id,
            email: row.email,
            nome: row.nome,
            papel: row.papel as PapelUsuario,
            construtoraId: row.construtora_id || undefined,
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

  // Cadastro de novo usuário pelo Admin / Gestor
  const handleCriarUsuario = async (e: React.FormEvent) => {
    e.preventDefault()
    setErroModal(null)
    setRateLimitAlerta(false)

    if (!novoNome.trim() || !novoEmail.trim() || !novaSenha) {
      setErroModal('Preencha todos os campos obrigatórios.')
      return
    }

    if (novaSenha.length < 6) {
      setErroModal('A senha provisória deve ter no mínimo 6 caracteres.')
      return
    }

    if (novoPapel === 'construtora' && !novoConstrutoraId) {
      setErroModal(
        'Para o papel Construtora, você deve selecionar qual construtora ela representa.',
      )
      return
    }

    setCriando(true)

    try {
      const emailLimpo = novoEmail.trim().toLowerCase()
      const nomeLimpo = novoNome.trim()

      const res = await cadastrarUsuarioPeloAdmin({
        nome: nomeLimpo,
        email: emailLimpo,
        senha: novaSenha,
        papel: novoPapel,
        construtoraId: novoPapel === 'construtora' ? novoConstrutoraId : undefined,
      })

      if (!res.sucesso) {
        const msg = res.erro || 'Falha ao criar usuário no sistema.'
        setErroModal(msg)
        if (res.emailRateLimited) {
          setRateLimitAlerta(true)
        }
        return
      }

      // Sucesso na criação!
      toast.success(`Usuário ${nomeLimpo} cadastrado com sucesso!`, {
        description: `E-mail: ${emailLimpo} · Papel: ${getPapelLabel(novoPapel)}`,
      })

      // Se gerou link direto de ativação, abre modal de confirmação para o admin poder copiar se quiser
      setUsuarioCriadoInfo({
        nome: nomeLimpo,
        email: emailLimpo,
        papel: novoPapel,
        link: res.confirmationLink,
        aviso: res.aviso,
      })

      setModalNovoOpen(false)
      setNovoNome('')
      setNovoEmail('')
      setNovaSenha('')
      setNovoPapel('tecnico')
      setNovoConstrutoraId('')

      if (res.confirmationLink) {
        setModalLinkOpen(true)
      }

      // Recarrega lista de usuários
      await carregarUsuarios()
    } catch (err: any) {
      console.error('Erro na criação de usuário:', err)
      setErroModal(traduzirErroSupabase(err))
    } finally {
      setCriando(false)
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

  // Abrir Gerenciador de Obras para uma construtora
  const handleAbrirGerenciadorObras = (c: Construtora) => {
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
    setModalConstrutoraOpen(true)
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
        })

        if (criada) {
          toast.success(`Construtora "${criada.nome}" cadastrada com sucesso!`)
          setModalConstrutoraOpen(false)
          setNovoConstrutoraId(criada.id)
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

  // Alteração de papel (apenas Admin)
  const handleAlterarPapel = async (
    userId: string,
    novoPapelVal: PapelUsuario,
    novoConstrutoraIdVal?: string | null,
  ) => {
    if (!isAdmin) {
      toast.error('Apenas Administradores podem alterar papéis de usuários.')
      return
    }

    try {
      const payload: { papel: PapelUsuario; construtora_id?: string | null } = {
        papel: novoPapelVal,
      }
      if (novoPapelVal !== 'construtora') {
        payload.construtora_id = null
      } else if (novoConstrutoraIdVal !== undefined) {
        payload.construtora_id = novoConstrutoraIdVal
      }

      const { error } = await supabase.from('profiles').update(payload).eq('id', userId)

      if (error) {
        toast.error('Erro ao atualizar papel do usuário: ' + error.message)
      } else {
        toast.success('Papel atualizado com sucesso!')
        await carregarUsuarios()
      }
    } catch (err) {
      console.error('Erro ao alterar papel:', err)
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
      const { error } = await supabase
        .from('profiles')
        .update({ construtora_id: construtoraIdSelecionada })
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

  // Exclusão de perfil (apenas Admin)
  const handleExcluirUsuario = async (userId: string, nomeUsuario: string) => {
    if (!isAdmin) {
      toast.error('Apenas Administradores podem excluir contas.')
      return
    }

    if (userId === profile?.id) {
      toast.error('Você não pode excluir sua própria conta em uso.')
      return
    }

    if (!confirm(`Tem certeza de que deseja remover o usuário "${nomeUsuario}"?`)) {
      return
    }

    try {
      const { error } = await supabase.from('profiles').delete().eq('id', userId)
      if (error) {
        toast.error('Erro ao excluir usuário: ' + error.message)
      } else {
        toast.success(`Usuário ${nomeUsuario} removido.`)
        setUsuarios((prev) => prev.filter((u) => u.id !== userId))
      }
    } catch (err) {
      console.error('Erro ao excluir:', err)
    }
  }

  // Filtragem
  const usuariosFiltrados = usuarios.filter((u) => {
    const matchBusca =
      !busca.trim() ||
      u.nome.toLowerCase().includes(busca.toLowerCase()) ||
      u.email.toLowerCase().includes(busca.toLowerCase())
    const matchPapel = filtroPapel === 'todos' || u.papel === filtroPapel
    return matchBusca && matchPapel
  })

  // Helpers visuais
  const getPapelBadge = (papel: PapelUsuario, construtoraNome?: string) => {
    switch (papel) {
      case 'admin':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-purple-600" /> Admin
          </Badge>
        )
      case 'gestor':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-bold text-[11px] gap-1">
            <Shield className="w-3 h-3 text-blue-600" /> Gestor de Frota
          </Badge>
        )
      case 'tecnico':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-bold text-[11px] gap-1">
            <Wrench className="w-3 h-3 text-emerald-600" /> Técnico de Campo
          </Badge>
        )
      case 'construtora':
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-bold text-[11px] gap-1">
            <Building className="w-3 h-3 text-amber-600" />
            {construtoraNome ? `Construtora (${construtoraNome})` : 'Portal Construtora'}
          </Badge>
        )
      default:
        return <Badge variant="outline">{papel}</Badge>
    }
  }

  const getPapelLabel = (papel: PapelUsuario) => {
    switch (papel) {
      case 'admin':
        return 'Administrador Geral'
      case 'gestor':
        return 'Gestor de Frota'
      case 'tecnico':
        return 'Técnico de Campo'
      case 'construtora':
        return 'Portal Construtora'
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#0F4C5C] tracking-tight flex items-center gap-2">
            <Users className="w-7 h-7 text-[#FF8C42]" />
            Gestão de Usuários & Papéis
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            Controle de acesso por papel: Técnico de Campo, Gestor de Frota e Administrador Geral.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {isAdmin && (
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
              onClick={() => setModalNovoOpen(true)}
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold shadow-md text-xs"
            >
              <UserPlus className="w-4 h-4 mr-1.5" />
              Novo Usuário
            </Button>
          )}
        </div>
      </div>

      {/* ABAS: USUÁRIOS & PAPÉIS vs CADASTRO DE CONSTRUTORAS */}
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
          <span>Usuários do Sistema ({usuarios.length})</span>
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

      {/* AVISO DE PERMISSÃO / PAPEL ATUAL */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center font-bold">
            {profile?.nome ? profile.nome.substring(0, 2).toUpperCase() : 'AG'}
          </div>
          <div>
            <p className="font-bold text-slate-900">
              Você está logado como: <span className="text-[#0F4C5C]">{profile?.nome}</span>
            </p>
            <p className="text-slate-500 text-[11px]">
              Papel atual: <strong>{getPapelLabel(profile?.papel || 'tecnico')}</strong> · E-mail:{' '}
              {profile?.email}
            </p>
          </div>
        </div>

        <div className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          {isAdmin ? (
            <span className="text-purple-700 font-semibold">
              ✓ Acesso total: Você pode criar novos usuários, alterar papéis e excluir contas.
            </span>
          ) : isGestor ? (
            <span className="text-blue-700 font-semibold">
              ℹ Acesso de Gestor: Você pode visualizar a equipe e criar novas contas para técnicos.
            </span>
          ) : (
            <span className="text-slate-600">
              Modo Técnico: Consulta permitida para rastreabilidade de equipe.
            </span>
          )}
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
                    <SelectValue placeholder="Filtrar por Papel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os Papéis</SelectItem>
                    <SelectItem value="admin">Administrador Geral</SelectItem>
                    <SelectItem value="gestor">Gestor de Frota</SelectItem>
                    <SelectItem value="tecnico">Técnico de Campo</SelectItem>
                    <SelectItem value="construtora">Construtora (Portal)</SelectItem>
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
                    <th className="py-3.5 px-6">Papel no Sistema</th>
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
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-6">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-[#0F4C5C]/10 text-[#0F4C5C] font-bold flex items-center justify-center shrink-0 text-xs">
                                {u.nome ? u.nome.substring(0, 2).toUpperCase() : 'U'}
                              </div>
                              <div>
                                <span className="font-bold text-slate-900 block leading-tight">
                                  {u.nome}
                                </span>
                                {isCurrent && (
                                  <span className="text-[10px] text-[#FF8C42] font-semibold">
                                    (Você)
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-6 font-mono text-slate-700">{u.email}</td>

                          <td className="py-3.5 px-6">
                            {isAdmin && !isCurrent ? (
                              <Select
                                value={u.papel}
                                onValueChange={(val: PapelUsuario) => handleAlterarPapel(u.id, val)}
                              >
                                <SelectTrigger className="h-7 text-xs w-44">
                                  <SelectValue>
                                    {getPapelBadge(u.papel, u.construtoraNome)}
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="admin">Administrador Geral</SelectItem>
                                  <SelectItem value="gestor">Gestor de Frota</SelectItem>
                                  <SelectItem value="tecnico">Técnico de Campo</SelectItem>
                                  <SelectItem value="construtora">Construtora (Portal)</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              getPapelBadge(u.papel, u.construtoraNome)
                            )}
                          </td>

                          <td className="py-3.5 px-6 text-slate-600">
                            {u.papel === 'construtora' ? (
                              isAdmin ? (
                                <Select
                                  value={u.construtoraId || 'none'}
                                  onValueChange={(val) =>
                                    handleAlterarConstrutoraVinculada(
                                      u.id,
                                      val === 'none' ? null : val,
                                    )
                                  }
                                >
                                  <SelectTrigger className="h-7 text-xs w-48 font-medium">
                                    <SelectValue placeholder="Selecione a construtora">
                                      {u.construtoraNome ? (
                                        <span className="flex items-center gap-1 text-[#0F4C5C] font-semibold truncate">
                                          <Building className="w-3 h-3 text-[#FF8C42] shrink-0" />
                                          <span className="truncate">{u.construtoraNome}</span>
                                        </span>
                                      ) : (
                                        <span className="text-amber-600 italic">
                                          Selecionar construtora...
                                        </span>
                                      )}
                                    </SelectValue>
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
                              ) : u.construtoraNome ? (
                                <span className="font-bold text-[#0F4C5C] flex items-center gap-1.5">
                                  <Building className="w-3.5 h-3.5 text-[#FF8C42]" />
                                  {u.construtoraNome}
                                </span>
                              ) : (
                                <span className="text-amber-600 italic">Não vinculada</span>
                              )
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
                                {/* Botão Reenviar Confirmação de E-mail */}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={isReenviando}
                                  onClick={() => handleReenviarConfirmacao(u)}
                                  className="h-8 px-2.5 text-[11px] font-bold border-amber-300 text-amber-800 hover:bg-amber-50 hover:border-amber-400 gap-1"
                                  title="Reenviar e-mail com link de confirmação/ativação oficial AltGruas"
                                >
                                  <Send
                                    className={`w-3 h-3 ${isReenviando ? 'animate-pulse' : ''}`}
                                  />
                                  <span className="hidden sm:inline">
                                    {isReenviando ? 'Enviando...' : 'Reenviar confirmação'}
                                  </span>
                                </Button>

                                {isAdmin && !isCurrent && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleExcluirUsuario(u.id, u.nome)}
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 h-8"
                                    title="Remover usuário"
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
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Construtoras parceiras cadastradas. Cada construtora tem acesso somente leitura aos
              equipamentos alocados em suas obras.
            </p>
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
              construtoras.map((c) => {
                const usuariosDesta = usuarios.filter((u) => u.construtoraId === c.id)
                const obrasDesta = obras.filter((o) => o.construtoraId === c.id)
                const obrasIdsDesta = new Set(obrasDesta.map((o) => o.id))
                const equipamentosDesta = equipamentos.filter((eq) => obrasIdsDesta.has(eq.obraId))

                return (
                  <div
                    key={c.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3.5 hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center font-bold">
                            <Building className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-slate-900 leading-tight">
                              {c.nome}
                            </h4>
                            {c.cnpj && (
                              <span className="text-[11px] text-slate-500 font-mono">
                                CNPJ: {c.cnpj}
                              </span>
                            )}
                          </div>
                        </div>
                        <Badge variant="outline" className="text-[10px]">
                          {usuariosDesta.length} usuário(s)
                        </Badge>
                      </div>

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

                    <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <span
                        className="text-[11px] text-slate-400 truncate max-w-[170px]"
                        title={usuariosDesta.map((u) => u.nome).join(', ')}
                      >
                        {usuariosDesta.length > 0
                          ? `Acessos: ${usuariosDesta.map((u) => u.nome).join(', ')}`
                          : 'Nenhum login criado'}
                      </span>

                      {canManageFleet && (
                        <div className="flex items-center gap-1.5 self-end sm:self-auto">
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
      {/* MODAL NOVO USUÁRIO */}
      <Dialog open={modalNovoOpen} onOpenChange={setModalNovoOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[#FF8C42]" />
              Cadastrar Novo Usuário
            </DialogTitle>
            <DialogDescription>
              Crie a conta corporativa de um técnico ou gestor com senha inicial.
            </DialogDescription>
          </DialogHeader>

          {erroModal && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-semibold block">{erroModal}</span>
                {rateLimitAlerta && (
                  <p className="text-[11px] text-rose-700 leading-snug">
                    Dica: o Supabase impõe limites temporários no envio de e-mails em lote. Caso
                    precise que o usuário acesse imediatamente, você pode utilizar a opção{' '}
                    <strong>"Reenviar confirmação"</strong> na lista de usuários assim que a cota
                    liberar, ou copiar o link de ativação gerado.
                  </p>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleCriarUsuario} className="space-y-3.5 py-1 text-xs">
            <div>
              <Label className="text-xs font-semibold text-slate-700">Nome Completo *</Label>
              <div className="relative mt-1">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  required
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  placeholder="Ex: Carlos Mota"
                  className="pl-9 text-xs h-9"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">E-mail Corporativo *</Label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="email"
                  required
                  value={novoEmail}
                  onChange={(e) => setNovoEmail(e.target.value)}
                  placeholder="carlos.mota@altgruas.com.br"
                  className="pl-9 text-xs h-9"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">
                Senha Inicial de Acesso *
              </Label>
              <div className="relative mt-1">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  required
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Defina uma senha provisória (mín. 6 chars)"
                  className="pl-9 text-xs h-9 font-mono"
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                O usuário usará este e-mail e senha na tela de login.
              </span>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700">Papel do Usuário *</Label>
              <Select value={novoPapel} onValueChange={(val: PapelUsuario) => setNovoPapel(val)}>
                <SelectTrigger className="mt-1 text-xs h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tecnico">
                    Técnico de Campo (Registra serviços/fotos e consulta toda a frota)
                  </SelectItem>
                  <SelectItem value="gestor">
                    Gestor de Frota (Cadastra equipamentos, obras, laudos e alertas)
                  </SelectItem>
                  {isAdmin && (
                    <SelectItem value="admin">
                      Administrador Geral (Acesso total + Gestão de Usuários)
                    </SelectItem>
                  )}
                  <SelectItem value="construtora">
                    Construtora (Portal do Cliente — Somente Leitura)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* SE O PAPEL FOR CONSTRUTORA, EXIGE VÍNCULO A UMA CONSTRUTORA */}
            {novoPapel === 'construtora' && (
              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-amber-900">
                    Vincular à Construtora *
                  </Label>
                  <button
                    type="button"
                    onClick={handleAbrirNovaConstrutora}
                    className="text-[11px] font-bold text-[#FF8C42] hover:underline"
                  >
                    + Criar nova agora
                  </button>
                </div>
                <Select value={novoConstrutoraId} onValueChange={setNovoConstrutoraId}>
                  <SelectTrigger className="text-xs h-9 bg-white">
                    <SelectValue placeholder="Selecione a construtora..." />
                  </SelectTrigger>
                  <SelectContent>
                    {construtoras.length === 0 ? (
                      <SelectItem value="none" disabled>
                        Nenhuma construtora cadastrada
                      </SelectItem>
                    ) : (
                      construtoras.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome} {c.cnpj ? `(${c.cnpj})` : ''}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <span className="text-[11px] text-amber-800 block">
                  Este usuário só poderá visualizar as obras e equipamentos alocados para esta
                  construtora, sem permissão de edição.
                </span>
              </div>
            )}

            <DialogFooter className="border-t pt-3 mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalNovoOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={criando}
                size="sm"
                className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold"
              >
                {criando ? 'Criando Conta...' : 'Cadastrar Usuário'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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

            <DialogFooter className="border-t pt-3 mt-4">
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

      {/* MODAL LINK DE ATIVAÇÃO / CONFIRMAÇÃO GERADO */}
      <Dialog open={modalLinkOpen} onOpenChange={setModalLinkOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F4C5C] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Usuário Registrado com Sucesso
            </DialogTitle>
            <DialogDescription>
              A conta foi criada no sistema. Como a confirmação de e-mail é obrigatória, você também
              pode copiar o link direto de ativação abaixo para enviar ao destinatário caso o e-mail
              demore a chegar.
            </DialogDescription>
          </DialogHeader>

          {usuarioCriadoInfo && (
            <div className="space-y-4 py-2 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{usuarioCriadoInfo.nome}</span>
                  {getPapelBadge(usuarioCriadoInfo.papel)}
                </div>
                <p className="font-mono text-slate-600 text-xs">{usuarioCriadoInfo.email}</p>
              </div>

              {usuarioCriadoInfo.link ? (
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-[#0F4C5C] flex items-center gap-1.5">
                    <ExternalLink className="w-4 h-4 text-[#FF8C42]" />
                    Link Direto de Ativação / Confirmação:
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={usuarioCriadoInfo.link}
                      className="text-xs font-mono bg-slate-50 select-all"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (usuarioCriadoInfo.link) {
                          navigator.clipboard.writeText(usuarioCriadoInfo.link)
                          toast.success('Link de ativação copiado para a área de transferência!')
                        }
                      }}
                      className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white shrink-0 font-bold gap-1 text-xs"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copiar
                    </Button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    O usuário pode clicar neste link direto para confirmar o e-mail e acessar o
                    AltGruas Control sem depender da fila de entrega do e-mail.
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-[11px] flex items-start gap-2">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    O e-mail de confirmação foi despachado pelo sistema. Caso o destinatário não
                    receba, utilize o botão <strong>"Reenviar confirmação"</strong> na tabela de
                    usuários.
                  </span>
                </div>
              )}

              {usuarioCriadoInfo.aviso && (
                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-[11px]">
                  {usuarioCriadoInfo.aviso}
                </div>
              )}
            </div>
          )}

          <DialogFooter className="border-t pt-3 mt-2">
            <Button
              type="button"
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs"
              onClick={() => setModalLinkOpen(false)}
            >
              Concluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
