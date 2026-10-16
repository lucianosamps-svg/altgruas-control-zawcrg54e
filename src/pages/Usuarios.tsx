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
} from 'lucide-react'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/use-auth'
import { PerfilUsuario, PapelUsuario } from '@/types/prontuario'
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

export default function Usuarios() {
  const { profile, isAdmin, isGestor, canManageUsers } = useAuth()
  const [usuarios, setUsuarios] = useState<PerfilUsuario[]>([])
  const [loading, setLoading] = useState(true)
  const [busca, setBusca] = useState('')
  const [filtroPapel, setFiltroPapel] = useState<string>('todos')

  // Modal Modelos de E-mail
  const [modalTemplatesOpen, setModalTemplatesOpen] = useState(false)

  // Modal Novo Usuário
  const [modalNovoOpen, setModalNovoOpen] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [novoEmail, setNovoEmail] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [novoPapel, setNovoPapel] = useState<PapelUsuario>('tecnico')
  const [criando, setCriando] = useState(false)
  const [erroModal, setErroModal] = useState<string | null>(null)

  // Carregar lista de perfis do Supabase
  const carregarUsuarios = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true })

      if (error) {
        console.error('Erro ao listar perfis:', error)
        toast.error('Erro ao carregar lista de usuários')
      } else {
        const formatados: PerfilUsuario[] = (data || []).map((row: any) => ({
          id: row.id,
          email: row.email,
          nome: row.nome,
          papel: row.papel as PapelUsuario,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }))
        setUsuarios(formatados)
      }
    } catch (err) {
      console.error('Falha na consulta de usuários:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    carregarUsuarios()
  }, [carregarUsuarios])

  // Cadastro de novo usuário pelo Admin / Gestor
  const handleCriarUsuario = async (e: React.FormEvent) => {
    e.preventDefault()
    setErroModal(null)

    if (!novoNome.trim() || !novoEmail.trim() || !novaSenha) {
      setErroModal('Preencha todos os campos obrigatórios.')
      return
    }

    if (novaSenha.length < 6) {
      setErroModal('A senha provisória deve ter no mínimo 6 caracteres.')
      return
    }

    setCriando(true)

    try {
      // Cria a conta no Supabase Auth com metadata de papel e nome
      const emailLimpo = novoEmail.trim().toLowerCase()
      const { data, error } = await supabase.auth.signUp({
        email: emailLimpo,
        password: novaSenha,
        options: {
          data: {
            nome: novoNome.trim(),
            papel: novoPapel,
          },
        },
      })

      if (error) {
        setErroModal(error.message || 'Erro ao criar conta no Supabase.')
        return
      }

      // Se a conta foi criada, a trigger handle_new_user já cuida de inserir na tabela profiles.
      // Opcionalmente atualizamos caso tenha metadados específicos.
      if (data?.user) {
        const { error: upsertErr } = await supabase.from('profiles').upsert({
          id: data.user.id,
          email: emailLimpo,
          nome: novoNome.trim(),
          papel: novoPapel,
        })
        if (upsertErr) {
          console.warn('Aviso upsert profile:', upsertErr)
        }
      }

      toast.success(`Usuário ${novoNome.trim()} criado com sucesso!`, {
        description: `E-mail: ${emailLimpo} · Papel: ${getPapelLabel(novoPapel)}`,
      })

      setModalNovoOpen(false)
      setNovoNome('')
      setNovoEmail('')
      setNovaSenha('')
      setNovoPapel('tecnico')

      // Recarrega lista
      await carregarUsuarios()
    } catch (err: any) {
      console.error('Erro na criação de usuário:', err)
      setErroModal(err.message || 'Falha inesperada ao cadastrar usuário.')
    } finally {
      setCriando(false)
    }
  }

  // Alteração de papel (apenas Admin)
  const handleAlterarPapel = async (userId: string, novoPapelVal: PapelUsuario) => {
    if (!isAdmin) {
      toast.error('Apenas Administradores podem alterar papéis de usuários.')
      return
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ papel: novoPapelVal })
        .eq('id', userId)

      if (error) {
        toast.error('Erro ao atualizar papel do usuário.')
      } else {
        toast.success('Papel atualizado com sucesso!')
        setUsuarios((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, papel: novoPapelVal } : u)),
        )
      }
    } catch (err) {
      console.error('Erro ao alterar papel:', err)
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
  const getPapelBadge = (papel: PapelUsuario) => {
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
            <Building className="w-3 h-3 text-amber-600" /> Construtora (Fase 3)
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
                <SelectItem value="construtora">Construtora (Fase 3)</SelectItem>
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
                <th className="py-3.5 px-6">Permissões Principais</th>
                <th className="py-3.5 px-6">Data de Cadastro</th>
                {isAdmin && <th className="py-3.5 px-6 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Carregando usuários cadastrados...
                  </td>
                </tr>
              ) : usuariosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Nenhum usuário encontrado com os filtros informados.
                  </td>
                </tr>
              ) : (
                usuariosFiltrados.map((u) => {
                  const isCurrent = u.id === profile?.id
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
                              <SelectValue>{getPapelBadge(u.papel)}</SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Administrador</SelectItem>
                              <SelectItem value="gestor">Gestor de Frota</SelectItem>
                              <SelectItem value="tecnico">Técnico de Campo</SelectItem>
                              <SelectItem value="construtora">Construtora</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          getPapelBadge(u.papel)
                        )}
                      </td>

                      <td className="py-3.5 px-6 text-[11px] text-slate-500">
                        {u.papel === 'admin' && 'Tudo + Gestão de Usuários + Exclusões'}
                        {u.papel === 'gestor' && 'Cadastra Equipamentos, Obras, Docs e Eventos'}
                        {u.papel === 'tecnico' &&
                          'Registra Serviços, Fotos e Consulta toda a frota'}
                        {u.papel === 'construtora' &&
                          'Visualização restrita da própria obra (Fase 3)'}
                      </td>

                      <td className="py-3.5 px-6 text-slate-500">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString('pt-BR') : '—'}
                      </td>

                      {isAdmin && (
                        <td className="py-3.5 px-6 text-right">
                          {!isCurrent && (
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
              <span>{erroModal}</span>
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
                    Construtora (Portal da construtora - Fase 3)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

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

      {/* MODAL DE MODELOS DE E-MAIL (NÍVEL 1) */}
      <ModalModelosEmail open={modalTemplatesOpen} onOpenChange={setModalTemplatesOpen} />
    </div>
  )
}
