import React, { useState, useEffect } from 'react'
import {
  UserPlus,
  Mail,
  User,
  KeyRound,
  AlertCircle,
  Building,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react'
import { Construtora, PapelUsuario } from '@/types/prontuario'
import { cadastrarUsuarioPeloAdmin, traduzirErroSupabase } from '@/services/adminUsersService'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

export interface UsuarioCriadoSucessoInfo {
  id?: string
  nome: string
  email: string
  papel: PapelUsuario
  construtoraId?: string
  construtoraNome?: string
  link?: string | null
  aviso?: string
}

interface ModalNovoUsuarioProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  construtoras: Construtora[]
  isAdmin: boolean
  // Quando fornecido, fixa a construtora e trava o papel como 'construtora'
  construtoraPredefinida?: Construtora | null
  // Dados pré-preenchidos vindos de aprovação de solicitação de acesso
  dadosPredefinidos?: {
    nome?: string
    email?: string
    papel?: PapelUsuario
    empresa?: string
    obra?: string
    telefone?: string
    solicitacaoAcessoId?: string
  } | null
  // Callback opcional para abrir modal de criação de construtora
  onAbrirNovaConstrutora?: () => void
  // Callback executado ao concluir cadastro com sucesso
  onUsuarioCriado: (info: UsuarioCriadoSucessoInfo) => Promise<void> | void
}

export function ModalNovoUsuario({
  open,
  onOpenChange,
  construtoras,
  isAdmin,
  construtoraPredefinida,
  dadosPredefinidos,
  onAbrirNovaConstrutora,
  onUsuarioCriado,
}: ModalNovoUsuarioProps) {
  const SENHA_PADRAO_NOVO_USUARIO = '123456'

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState(SENHA_PADRAO_NOVO_USUARIO)
  const [mostrarSenha, setMostrarSenha] = useState(true)
  const [papel, setPapel] = useState<PapelUsuario>(
    construtoraPredefinida ? 'representante_legal' : 'tecnico_manutencao',
  )
  const [construtoraId, setConstrutoraId] = useState<string>(
    construtoraPredefinida ? construtoraPredefinida.id : '',
  )
  const [criando, setCriando] = useState(false)
  const [erroModal, setErroModal] = useState<string | null>(null)
  const [rateLimitAlerta, setRateLimitAlerta] = useState<boolean>(false)

  // Sempre que o modal abrir ou dados predefinidos mudarem, reseta o formulário com a senha padrão pré-preenchida
  useEffect(() => {
    if (open) {
      setNome(dadosPredefinidos?.nome || '')
      setEmail(dadosPredefinidos?.email || '')
      setSenha(SENHA_PADRAO_NOVO_USUARIO)
      setMostrarSenha(true)
      setErroModal(null)
      setRateLimitAlerta(false)

      if (construtoraPredefinida) {
        setPapel('representante_legal')
        setConstrutoraId(construtoraPredefinida.id)
      } else if (dadosPredefinidos?.papel) {
        setPapel(dadosPredefinidos.papel)
        setConstrutoraId('')
      } else {
        setPapel('tecnico_manutencao')
        setConstrutoraId('')
      }
    }
  }, [open, construtoraPredefinida, dadosPredefinidos])

  const getPapelLabel = (p: PapelUsuario) => {
    switch (p) {
      case 'admin':
        return 'Administrador'
      case 'tecnico_manutencao':
      case 'tecnico':
        return 'Técnico especialista de manutenção'
      case 'tecnico_diagnostico':
        return 'Técnico de diagnóstico e avaliação de risco'
      case 'gestor':
        return 'Gestor'
      case 'representante_legal':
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
        return p
    }
  }

  const handleSubmeter = async (e: React.FormEvent) => {
    e.preventDefault()
    setErroModal(null)
    setRateLimitAlerta(false)

    if (!nome.trim() || !email.trim() || !senha) {
      setErroModal('Preencha todos os campos obrigatórios.')
      return
    }

    if (senha.length < 6) {
      setErroModal('A senha provisória deve ter no mínimo 6 caracteres.')
      return
    }

    const construtoraAlvoId = construtoraPredefinida ? construtoraPredefinida.id : construtoraId
    // Validação estrita para Gestor: só pode criar técnicos de manutenção e técnicos de diagnóstico
    if (!isAdmin) {
      const papeisValidosParaGestor = ['tecnico_manutencao', 'tecnico_diagnostico', 'tecnico']
      if (!papeisValidosParaGestor.includes(papel)) {
        setErroModal(
          'O perfil Gestor pode cadastrar apenas técnicos de manutenção e de diagnóstico.',
        )
        return
      }
    }

    const isLadoCliente = [
      'representante_legal',
      'engenheiro',
      'tecnico_seguranca',
      'mestre_obra',
      'operador',
      'sinaleiro',
      'construtora',
      'sst',
    ].includes(papel)

    if (isLadoCliente && !construtoraAlvoId) {
      setErroModal(
        'Para perfis do lado cliente, é obrigatório selecionar a construtora/empresa vinculada.',
      )
      return
    }

    if (isLadoCliente && !isAdmin && !construtoraAlvoId) {
      setErroModal('Para criar usuários da empresa, a construtora vinculada é obrigatória.')
      return
    }

    if (isLadoCliente && construtoraPredefinida && !construtoraAlvoId) {
      setErroModal('Para perfis do cliente, selecione a empresa/construtora vinculada.')
      return
    }

    setCriando(true)

    try {
      const emailLimpo = email.trim().toLowerCase()
      const nomeLimpo = nome.trim()

      const res = await cadastrarUsuarioPeloAdmin({
        nome: nomeLimpo,
        email: emailLimpo,
        senha,
        papel,
        construtoraId: construtoraAlvoId || undefined,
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
      const papelDesc = getPapelLabel(papel)
      const nomeConstrutoraAlvo = construtoraPredefinida
        ? construtoraPredefinida.nome
        : construtoras.find((c) => c.id === construtoraAlvoId)?.nome

      toast.success(`Usuário ${nomeLimpo} cadastrado com sucesso!`, {
        description: nomeConstrutoraAlvo
          ? `E-mail: ${emailLimpo} · Perfil: ${papelDesc} · Vínculo: ${nomeConstrutoraAlvo}`
          : `E-mail: ${emailLimpo} · Perfil: ${papelDesc}`,
      })

      const infoSucesso: UsuarioCriadoSucessoInfo = {
        id: res.userId,
        nome: nomeLimpo,
        email: emailLimpo,
        papel,
        construtoraId: construtoraAlvoId || undefined,
        construtoraNome: nomeConstrutoraAlvo || undefined,
        link: res.confirmationLink,
        aviso: res.aviso,
      }

      onOpenChange(false)
      await onUsuarioCriado(infoSucesso)
    } catch (err: any) {
      console.error('Erro na criação de usuário:', err)
      setErroModal(traduzirErroSupabase(err))
    } finally {
      setCriando(false)
    }
  }

  const isFluxoConstrutoraTravada = Boolean(construtoraPredefinida)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-[#002B49] flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#EA6A1E]" />
            {dadosPredefinidos?.solicitacaoAcessoId
              ? 'Aprovar Pedido & Criar Usuário'
              : isFluxoConstrutoraTravada
                ? `Novo Usuário — ${construtoraPredefinida?.nome}`
                : 'Cadastrar Novo Usuário'}
          </DialogTitle>
          <DialogDescription>
            {dadosPredefinidos?.solicitacaoAcessoId
              ? `Dados pré-preenchidos a partir da solicitação de ${dadosPredefinidos.nome || 'acesso'}. O pedido será convertido automaticamente.`
              : isFluxoConstrutoraTravada
                ? `Crie a conta de acesso ao portal para um colaborador da construtora ${construtoraPredefinida?.nome}.`
                : 'Crie a conta corporativa de um técnico, gestor ou construtora com senha inicial.'}
          </DialogDescription>
        </DialogHeader>

        {dadosPredefinidos?.solicitacaoAcessoId && (
          <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center justify-between">
            <div>
              <span className="font-bold block">Origem: Solicitação de Acesso ao App</span>
              <span className="text-[11px] text-blue-700">
                Empresa: {dadosPredefinidos.empresa || 'Não informada'}
                {dadosPredefinidos.obra ? ` · Obra: ${dadosPredefinidos.obra}` : ''}
              </span>
            </div>
            <span className="text-[10px] font-bold bg-blue-200 text-blue-900 px-2 py-0.5 rounded-full uppercase">
              Fila de Aprovação
            </span>
          </div>
        )}

        {erroModal && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold block">{erroModal}</span>
              {rateLimitAlerta && (
                <p className="text-[11px] text-rose-700 leading-snug">
                  Dica: o Supabase impõe limites temporários no envio de e-mails em lote. Você pode
                  confirmar o usuário imediatamente pelo botão{' '}
                  <strong>"Confirmar e-mail agora"</strong> na lista de usuários sem depender do
                  e-mail, ou utilizar o link de ativação gerado.
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmeter} className="space-y-3.5 py-1 text-xs">
          <div>
            <Label className="text-xs font-semibold text-slate-700">Nome Completo *</Label>
            <div className="relative mt-1">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Carlos Mota"
                className="pl-9 text-xs h-9"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs font-semibold text-slate-700">
              {isFluxoConstrutoraTravada ? 'E-mail do Colaborador *' : 'E-mail Corporativo *'}
            </Label>
            <div className="relative mt-1">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  isFluxoConstrutoraTravada
                    ? 'contato@construtora.com.br'
                    : 'carlos.mota@altgruas.com.br'
                }
                className="pl-9 text-xs h-9"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-slate-700">
                Senha Inicial de Acesso *
              </Label>
              {senha !== SENHA_PADRAO_NOVO_USUARIO ? (
                <button
                  type="button"
                  onClick={() => setSenha(SENHA_PADRAO_NOVO_USUARIO)}
                  className="text-[11px] font-bold text-[#EA6A1E] hover:underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Restaurar padrão (123456)
                </button>
              ) : (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Padrão AltGruas: 123456
                </span>
              )}
            </div>
            <div className="relative mt-1">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type={mostrarSenha ? 'text' : 'password'}
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Defina uma senha (mín. 6 chars)"
                className="pl-9 pr-10 text-xs h-9 font-mono"
              />
              <button
                type="button"
                onClick={() => setMostrarSenha((v) => !v)}
                tabIndex={-1}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Exibir senha'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                {mostrarSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block leading-snug">
              A senha padrão <strong>123456</strong> já vem preenchida para todo novo usuário. Você
              pode alterá-la caso queira.
            </span>
          </div>

          {/* Se a construtora está pré-definida pelo painel, exibe fixo e travado */}
          {isFluxoConstrutoraTravada ? (
            <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200/90 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-[#EA6A1E]" />
                  Construtora Vinculada (Fixada)
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-200/80 text-amber-900 px-2 py-0.5 rounded-full">
                  Lado Cliente
                </span>
              </div>
              <div className="bg-white px-3 py-2 rounded-lg border border-amber-200/70 font-semibold text-slate-800 text-xs flex items-center justify-between">
                <span>{construtoraPredefinida?.nome}</span>
                {construtoraPredefinida?.cnpj && (
                  <span className="text-[11px] font-mono text-slate-500">
                    {construtoraPredefinida.cnpj}
                  </span>
                )}
              </div>
              <div className="pt-1">
                <Label className="text-xs font-semibold text-slate-700">
                  Perfil do Usuário no Cliente *
                </Label>
                <Select value={papel} onValueChange={(val: PapelUsuario) => setPapel(val)}>
                  <SelectTrigger className="mt-1 text-xs h-9 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="representante_legal">
                      4. Representante legal (Dono da conta da empresa, aprova solicitações)
                    </SelectItem>
                    <SelectItem value="engenheiro">
                      5. Engenheiro (Responsável técnico, valida documentos e laudos)
                    </SelectItem>
                    <SelectItem value="tecnico_seguranca">
                      6. Técnico de segurança do trabalho (Audita conformidade e desvios)
                    </SelectItem>
                    <SelectItem value="mestre_obra">
                      7. Mestre de obra (Recebe técnicos e assina relatórios)
                    </SelectItem>
                    <SelectItem value="operador">
                      8. Operador de equipamento (Checklist diário pré-operação)
                    </SelectItem>
                    <SelectItem value="sinaleiro">
                      9. Sinaleiro (Sinalização e apoio à amarração)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            /* Fluxo normal da tela /usuarios */
            <>
              <div>
                <Label className="text-xs font-semibold text-slate-700">Perfil do Usuário *</Label>
                <Select value={papel} onValueChange={(val: PapelUsuario) => setPapel(val)}>
                  <SelectTrigger className="mt-1 text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {/* LADO ALTGRUAS */}
                    {isAdmin && (
                      <>
                        <SelectItem value="admin">
                          1. Administrador (Acesso global total AltGruas)
                        </SelectItem>
                        <SelectItem value="gestor">
                          2. Gestor (Lado AltGruas: cadastra empresas, técnicos e visualiza o que
                          cadastrar)
                        </SelectItem>
                      </>
                    )}
                    <SelectItem value="tecnico_manutencao">
                      Técnico especialista de manutenção (Executa serviços em campo e check-in/out)
                    </SelectItem>
                    <SelectItem value="tecnico_diagnostico">
                      Técnico de diagnóstico e avaliação de risco (Avalia risco e Matriz POP NeRo)
                    </SelectItem>
                    {/* LADO CLIENTE - apenas para Admin Geral */}
                    {isAdmin && (
                      <>
                        <SelectItem value="representante_legal">
                          Representante legal (Dono da conta cliente no app, aprova solicitações)
                        </SelectItem>
                        <SelectItem value="engenheiro">
                          Engenheiro (Valida e assina documentos, relatórios e laudos)
                        </SelectItem>
                        <SelectItem value="tecnico_seguranca">
                          Técnico de segurança do trabalho (Acompanha SST e desvios)
                        </SelectItem>
                        <SelectItem value="mestre_obra">
                          Mestre de obra (Recebe técnico na obra e assina relatórios)
                        </SelectItem>
                        <SelectItem value="operador">
                          Operador de equipamento (Checklist diário pré-operação e horímetro)
                        </SelectItem>
                        <SelectItem value="sinaleiro">
                          Sinaleiro (Sinalização e comunicação na operação)
                        </SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Se o perfil for do lado cliente, permite vincular à construtora */}
              {[
                'representante_legal',
                'engenheiro',
                'tecnico_seguranca',
                'mestre_obra',
                'operador',
                'sinaleiro',
                'construtora',
                'gestor',
                'sst',
              ].includes(papel) && (
                <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-amber-900">
                      Vincular à Construtora / Empresa Cliente (Opcional)
                    </Label>
                    {onAbrirNovaConstrutora && (
                      <button
                        type="button"
                        onClick={onAbrirNovaConstrutora}
                        className="text-[11px] font-bold text-[#EA6A1E] hover:underline"
                      >
                        + Criar nova agora
                      </button>
                    )}
                  </div>
                  <Select
                    value={construtoraId || 'nenhuma'}
                    onValueChange={(val) => setConstrutoraId(val === 'nenhuma' ? '' : val)}
                  >
                    <SelectTrigger className="text-xs h-9 bg-white">
                      <SelectValue placeholder="Selecione a construtora..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nenhuma" className="text-slate-400 italic">
                        Sem vínculo inicial de construtora
                      </SelectItem>
                      {construtoras.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome} {c.cnpj ? `(${c.cnpj})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-[11px] text-amber-800 block">
                    Define o escopo de obras e equipamentos que o usuário do cliente poderá
                    visualizar no portal.
                  </span>
                </div>
              )}
            </>
          )}

          <DialogFooter className="border-t pt-3 mt-4">
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={criando}
              size="sm"
              className="bg-[#002B49] hover:bg-[#072433] text-white font-bold"
            >
              {criando ? 'Criando Conta...' : 'Cadastrar Usuário'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
