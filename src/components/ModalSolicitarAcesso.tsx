import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ShieldAlert,
  Send,
  CheckCircle2,
  Phone,
  Mail,
  Building,
  User,
  Info,
  ExternalLink,
  MessageSquare,
} from 'lucide-react'
import { CONTATO_FIXO_ALTGRUAS, PAPEL_PRETENDIDO_ACESSO_MAP } from '@/data/contatoAltGruasData'
import { criarSolicitacaoAcesso } from '@/services/solicitacoesAcessoService'
import { PapelPretendidoAcesso } from '@/types/prontuario'
import { toast } from 'sonner'

export interface ModalSolicitarAcessoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Máscara simples para telefone brasileiro (DDD + 8 ou 9 dígitos)
function formatarTelefone(valor: string): string {
  const limpo = valor.replace(/\D/g, '')
  if (limpo.length <= 2) return limpo
  if (limpo.length <= 6) return `(${limpo.slice(0, 2)}) ${limpo.slice(2)}`
  if (limpo.length <= 10) {
    return `(${limpo.slice(0, 2)}) ${limpo.slice(2, 6)}-${limpo.slice(6)}`
  }
  return `(${limpo.slice(0, 2)}) ${limpo.slice(2, 7)}-${limpo.slice(7, 11)}`
}

export function ModalSolicitarAcesso({ open, onOpenChange }: ModalSolicitarAcessoProps) {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [telefone, setTelefone] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [obra, setObra] = useState('')
  const [papelPretendido, setPapelPretendido] = useState<PapelPretendidoAcesso>('operador')
  const [observacao, setObservacao] = useState('')
  const [honeypot, setHoneypot] = useState('') // armadilha anti-bot
  const [enviando, setEnviando] = useState(false)
  const [sucesso, setSucesso] = useState(false)

  const handleTelefoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTelefone(formatarTelefone(e.target.value))
  }

  const handleReset = () => {
    setNome('')
    setEmail('')
    setTelefone('')
    setEmpresa('')
    setObra('')
    setPapelPretendido('operador')
    setObservacao('')
    setHoneypot('')
    setSucesso(false)
    setEnviando(false)
  }

  const handleClose = (novoEstado: boolean) => {
    if (!novoEstado) {
      handleReset()
    }
    onOpenChange(novoEstado)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!nome.trim() || !email.trim() || !telefone.trim() || !empresa.trim()) {
      toast.error('Preencha todos os campos obrigatórios (*).')
      return
    }

    setEnviando(true)
    try {
      const res = await criarSolicitacaoAcesso({
        nome: nome.trim(),
        email: email.trim().toLowerCase(),
        telefone: telefone.trim(),
        empresa: empresa.trim(),
        obra: obra.trim() || undefined,
        papelPretendido,
        observacao: observacao.trim() || undefined,
        honeypot,
      })

      if (res.ok) {
        setSucesso(true)
        toast.success('Solicitação de acesso enviada com sucesso!')
      } else {
        toast.error(res.error || 'Não foi possível registrar sua solicitação.')
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro inesperado ao enviar solicitação.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg w-[calc(100vw-1.5rem)] sm:w-full max-h-[92vh] overflow-y-auto p-0 rounded-2xl">
        <DialogHeader className="bg-[#002B49] text-white p-4 sm:p-5 rounded-t-2xl border-b-2 border-[#EA6A1E]">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#EA6A1E] flex items-center justify-center text-white shadow-md">
              <User className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-white tracking-tight">
                Solicitação de Acesso ao App
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-200 mt-0.5">
                AltGruas Control · Apoio à rastreabilidade técnica NR-18 e NR-35
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {sucesso ? (
          <div className="p-4 sm:p-6 space-y-5 animate-fade-in text-xs">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Solicitação Registrada na Fila de Aprovação!
              </h3>
              <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                Seu pedido foi recebido com sucesso pela coordenação da AltGruas.
              </p>
            </div>

            {/* Aviso transparente sobre a política de cadastro sem prometer prazo */}
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1.5 leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-xs text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Política de Acesso & Verificação Cadastral</span>
              </div>
              <p className="text-[11px] text-amber-900">
                O cadastro no <strong>AltGruas Control</strong> é realizado exclusivamente pela
                AltGruas após conferência cadastral da construtora e validação do papel operacional.
                O retorno será realizado pelo <strong>Plantão de Atendimento AltGruas</strong> pelos
                contatos informados.
              </p>
            </div>

            {/* Resumo do pedido enviado */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">Solicitante:</span>
                <span className="font-bold text-slate-900">{nome}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">E-mail:</span>
                <span className="font-mono text-slate-900">{email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Empresa:</span>
                <span className="font-semibold text-slate-900">{empresa}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Papel pretendido:</span>
                <span className="font-semibold text-[#002B49]">
                  {PAPEL_PRETENDIDO_ACESSO_MAP[papelPretendido]?.label || papelPretendido}
                </span>
              </div>
            </div>

            {/* Contato Fixo do Plantão para urgências */}
            <div className="p-3.5 bg-slate-900 text-white rounded-xl space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#EA6A1E] block">
                Plantão de Atendimento AltGruas (Urgências)
              </span>
              <p className="text-[11px] text-slate-300 leading-snug">
                Caso sua obra necessite de liberação urgente para checklist ou início de turno, fale
                diretamente com nossa equipe:
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-800 text-[11px]">
                <a
                  href={`https://wa.me/${CONTATO_FIXO_ALTGRUAS.whatsappRaw}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-400 hover:underline font-bold"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>WhatsApp: {CONTATO_FIXO_ALTGRUAS.telefoneFormatado}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={`mailto:${CONTATO_FIXO_ALTGRUAS.email}`}
                  className="inline-flex items-center gap-1.5 text-amber-300 hover:underline"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{CONTATO_FIXO_ALTGRUAS.email}</span>
                </a>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => handleClose(false)}
              className="w-full bg-[#002B49] hover:bg-[#072433] text-white font-bold h-9 text-xs"
            >
              Voltar para a tela de login
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs">
            {/* Aviso informativo de governança e política */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 text-slate-600 space-y-1.5 leading-relaxed">
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#002B49]">
                <Info className="w-4 h-4 text-[#EA6A1E] shrink-0" />
                <span>Cadastro centralizado pela AltGruas</span>
              </div>
              <p className="text-[11px]">
                A construtora não realiza auto-cadastro. Este formulário envia seu pedido para a
                nossa fila de aprovação interna. O retorno e credenciais oficiais são fornecidos
                pelo <strong>Plantão AltGruas</strong> via e-mail ou WhatsApp após a validação.
              </p>
            </div>

            {/* Campo Honeypot invisível (anti-spam) */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="website_hp">Não preencha este campo:</label>
              <input
                id="website_hp"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {/* Campos do Formulário */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <Label className="text-xs font-semibold text-slate-700">Nome Completo *</Label>
                <Input
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: João Silva de Almeida"
                  className="mt-1 h-9 text-xs"
                  maxLength={100}
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">
                  E-mail Profissional *
                </Label>
                <Input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="joao@construtora.com.br"
                  className="mt-1 h-9 text-xs"
                  maxLength={120}
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">
                  Telefone / WhatsApp *
                </Label>
                <Input
                  required
                  type="tel"
                  value={telefone}
                  onChange={handleTelefoneChange}
                  placeholder="(47) 99999-9999"
                  className="mt-1 h-9 text-xs font-mono"
                  maxLength={16}
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">
                  Empresa / Construtora *
                </Label>
                <Input
                  required
                  value={empresa}
                  onChange={(e) => setEmpresa(e.target.value)}
                  placeholder="Ex: Construtora Exemplo Ltda"
                  className="mt-1 h-9 text-xs"
                  maxLength={100}
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700">
                  Obra / Canteiro (Opcional)
                </Label>
                <Input
                  value={obra}
                  onChange={(e) => setObra(e.target.value)}
                  placeholder="Ex: Edifício Horizonte - Torre A"
                  className="mt-1 h-9 text-xs"
                  maxLength={100}
                />
              </div>

              <div className="sm:col-span-2">
                <Label className="text-xs font-semibold text-slate-700">
                  Perfil Pretendido no App *
                </Label>
                <Select
                  value={papelPretendido}
                  onValueChange={(val: any) => setPapelPretendido(val)}
                >
                  <SelectTrigger className="mt-1 h-9 text-xs">
                    <SelectValue placeholder="Selecione seu perfil no sistema" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="representante_legal">
                      4. Representante legal (Dono da conta do cliente e solicitações)
                    </SelectItem>
                    <SelectItem value="engenheiro">
                      5. Engenheiro (Validação técnica, laudos e relatórios)
                    </SelectItem>
                    <SelectItem value="tecnico_seguranca">
                      6. Técnico de segurança do trabalho (Auditoria NR-18/NR-35 e riscos)
                    </SelectItem>
                    <SelectItem value="mestre_obra">
                      7. Mestre de obra (Canteiro e acompanhamento de intervenções)
                    </SelectItem>
                    <SelectItem value="operador">
                      8. Operador de equipamento (Checklist diário e horímetro)
                    </SelectItem>
                    <SelectItem value="sinaleiro">
                      9. Sinaleiro (Inspeções e amarração de carga)
                    </SelectItem>
                    <SelectItem value="tecnico_manutencao">
                      2. Técnico especialista de manutenção (AltGruas)
                    </SelectItem>
                    <SelectItem value="tecnico_diagnostico">
                      3. Técnico de diagnóstico e avaliação de risco (AltGruas)
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-slate-500 mt-1">
                  {PAPEL_PRETENDIDO_ACESSO_MAP[papelPretendido]?.descricao}
                </p>
              </div>

              <div className="sm:col-span-2">
                <Label className="text-xs font-semibold text-slate-700">
                  Observações / Detalhes Adicionais (Opcional)
                </Label>
                <Textarea
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Ex: Equipamento alugado com a AltGruas na obra de Balneário Camboriú, preciso emitir checklist diário da grua."
                  rows={2}
                  className="mt-1 text-xs"
                  maxLength={400}
                />
              </div>
            </div>

            {/* Rodapé com contatos fixos para suporte */}
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-[#002B49]" />
                Plantão AltGruas: <strong>{CONTATO_FIXO_ALTGRUAS.telefoneFormatado}</strong>
              </span>
              <span className="font-mono text-slate-500">{CONTATO_FIXO_ALTGRUAS.email}</span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleClose(false)}
                disabled={enviando}
                className="text-xs"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={enviando}
                className="bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs gap-1.5"
              >
                <Send className="w-3.5 h-3.5 text-[#EA6A1E]" />
                {enviando ? 'Enviando Pedido...' : 'Enviar Solicitação de Acesso'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
