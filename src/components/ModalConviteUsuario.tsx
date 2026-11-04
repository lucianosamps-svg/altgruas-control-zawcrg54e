import React, { useState, useId } from 'react'
import {
  Send,
  MessageCircle,
  Copy,
  Printer,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Smartphone,
  ShieldCheck,
  Shield,
  Wrench,
  Building,
  Layers,
  Sparkles,
  Info,
  Phone,
  Mail,
  Share2,
  KeyRound,
} from 'lucide-react'
import { PerfilUsuario, PapelUsuario, Construtora } from '@/types/prontuario'
import { APP_PUBLIC_URL } from '@/components/CompartilharAppCard'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import { QRCodeSVG } from '@/components/QRCodeSVG'
import { confirmarUsuarioPeloAdmin } from '@/services/adminUsersService'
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
} from '@/components/ui/dialog'
import { toast } from 'sonner'

export interface ConviteUsuarioTarget {
  id?: string
  nome: string
  email: string
  papel?: PapelUsuario | null
  construtoraId?: string
  construtoraNome?: string
  empresaNome?: string
  obraNome?: string
  telefone?: string
  isConfirmed?: boolean
  linkAtivacao?: string | null
}
export interface ModalConviteUsuarioProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  usuario: ConviteUsuarioTarget | null
  construtoras?: Construtora[]
  canConfirmAdmin?: boolean
  isAdmin?: boolean
  onUsuarioConfirmado?: (userId: string, email: string) => void
  onConviteEnviado?: () => void
}

export function formatarPapelParaConvite(papel?: PapelUsuario | null): string {
  if (!papel) return 'Sem perfil definido'
  switch (papel) {
    // Perfis AltGruas
    case 'admin':
      return 'Administrador'
    case 'gestor':
      return 'Gestor'
    case 'tecnico_manutencao':
    case 'tecnico':
      return 'Técnico especialista de manutenção'
    case 'tecnico_diagnostico':
      return 'Técnico de diagnóstico e avaliação de risco'
    // Perfis Cliente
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
      return papel
  }
}

export function ModalConviteUsuario({
  open,
  onOpenChange,
  usuario,
  construtoras = [],
  canConfirmAdmin = true,
  isAdmin,
  onUsuarioConfirmado,
  onConviteEnviado,
}: ModalConviteUsuarioProps) {
  const permissaoAdminEfetiva = isAdmin !== undefined ? isAdmin : canConfirmAdmin
  const [copiadoTexto, setCopiadoTexto] = useState(false)
  const [copiadoLink, setCopiadoLink] = useState(false)
  const [copiadoAtivacao, setCopiadoAtivacao] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [telefoneDestino, setTelefoneDestino] = useState('')
  const [contatoSuporte, setContatoSuporte] = useState(CONTATO_FIXO_ALTGRUAS.email)
  const [telefoneSuporte, setTelefoneSuporte] = useState(CONTATO_FIXO_ALTGRUAS.telefoneFormatado)

  const printableId = useId()

  // Sincroniza telefone padrão quando o modal abrir para um novo usuário
  React.useEffect(() => {
    if (usuario) {
      // Se o modal for aberto para o usuário, garante dados de suporte oficiais caso estejam vazios
      if (!contatoSuporte) setContatoSuporte(CONTATO_FIXO_ALTGRUAS.email)
      if (!telefoneSuporte) setTelefoneSuporte(CONTATO_FIXO_ALTGRUAS.telefoneFormatado)

      // Se tiver telefone na construtora vinculada ou no perfil, usa como ponto de partida
      let tel = usuario.telefone || ''
      if (!tel && usuario.construtoraId) {
        const c = construtoras.find((item) => item.id === usuario.construtoraId)
        if (c?.telefone) tel = c.telefone
      }
      setTelefoneDestino(tel)
    }
  }, [usuario, construtoras, contatoSuporte, telefoneSuporte])

  if (!usuario) return null

  const nomeConstrutora =
    usuario.construtoraNome ||
    usuario.empresaNome ||
    (usuario.construtoraId
      ? construtoras.find((c) => c.id === usuario.construtoraId)?.nome
      : undefined)

  const papelFormatado = formatarPapelParaConvite(usuario.papel)
  const precisaConfirmacao = usuario.isConfirmed === false
  const linkAtivacaoDisponivel = usuario.linkAtivacao || null
  const linkPrincipalAcesso = APP_PUBLIC_URL

  // Gera o texto personalizado completo do convite
  const gerarTextoConvite = (): string => {
    const saudacao = `Olá, ${usuario.nome}!`
    const introConvite = `Você foi convidado(a) para acessar o *AltGruas Control* como *${papelFormatado}*${
      nomeConstrutora ? ` vinculado(a) à *${nomeConstrutora}*` : ''
    }.`
    const descricaoOficial = `Gestão de frota, gruas e elevadores de cremalheira. Rastreabilidade, controles, compliance, diagnóstico de risco e implantação de POPs (apoio à rastreabilidade e organização de controles conforme NR-18/NR-35).`

    const passos: string[] = []

    // Passo 1
    if (precisaConfirmacao && linkAtivacaoDisponivel) {
      passos.push(
        `1️⃣ *Primeiro Acesso / Ativação:*\n   Seu e-mail precisa de confirmação. Acesse o link de ativação direto:\n   👉 ${linkAtivacaoDisponivel}`,
      )
    } else {
      passos.push(`1️⃣ *Acesse o aplicativo:*\n   👉 ${linkPrincipalAcesso}`)
    }

    // Passo 2
    if (precisaConfirmacao && !linkAtivacaoDisponivel) {
      passos.push(
        `2️⃣ *Entre com sua conta:*\n   E-mail: *${usuario.email}*\n   Senha padrão inicial: *123456*\n   ⚠️ Seu e-mail precisa de confirmação: verifique a mensagem enviada pelo AltGruas Control na sua caixa de entrada antes ou durante o primeiro login (ou solicite ativação direta ao gestor da AltGruas).`,
      )
    } else {
      passos.push(
        `2️⃣ *Entre com sua conta:*\n   E-mail: *${usuario.email}*\n   Senha padrão inicial: *123456* (ou a senha combinada com a equipe AltGruas).`,
      )
    }

    // Passo 3
    passos.push(
      `3️⃣ *Termos de Uso & Confidencialidade:*\n   Leia e aceite os Termos de Uso no primeiro acesso para liberar as funcionalidades do app.`,
    )

    // Passo 4
    passos.push(
      `4️⃣ *Instale no seu dispositivo (PWA):*\n   • No celular Android (Chrome): abra o link, toque no menu ⋮ e selecione "Instalar aplicativo".\n   • No iPhone (Safari): toque no botão Compartilhar ⎋ e selecione "Adicionar à Tela de Início".\n   • No computador (Chrome/Edge): clique no ícone de instalação na barra de endereço.`,
    )

    const rodapeSuporte = `Dúvidas ou suporte AltGruas:\n📧 ${contatoSuporte}${telefoneSuporte ? ` | 📞 ${telefoneSuporte}` : ''}`

    return [
      `🏗️ *ALTGRUAS CONTROL — CONVITE DE ACESSO*`,
      saudacao,
      introConvite,
      `\n📌 *Sobre a plataforma:*`,
      descricaoOficial,
      `\n🚀 *Passo a passo para começar:*`,
      passos.join('\n\n'),
      `\n${rodapeSuporte}`,
    ].join('\n')
  }

  const handleCopiarTexto = async () => {
    try {
      const texto = gerarTextoConvite()
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(texto)
      } else {
        const ta = document.createElement('textarea')
        ta.value = texto
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopiadoTexto(true)
      toast.success('Texto do convite copiado!', {
        description: 'Pronto para colar em qualquer canal de comunicação.',
      })
      setTimeout(() => setCopiadoTexto(false), 2500)
    } catch {
      toast.error('Não foi possível copiar o texto.')
    }
  }

  const handleCopiarLinkAcesso = async () => {
    try {
      await navigator.clipboard.writeText(linkPrincipalAcesso)
      setCopiadoLink(true)
      toast.success('Link do app copiado!')
      setTimeout(() => setCopiadoLink(false), 2500)
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  const handleCopiarLinkAtivacao = async () => {
    if (!linkAtivacaoDisponivel) return
    try {
      await navigator.clipboard.writeText(linkAtivacaoDisponivel)
      setCopiadoAtivacao(true)
      toast.success('Link de ativação copiado!')
      setTimeout(() => setCopiadoAtivacao(false), 2500)
    } catch {
      toast.error('Não foi possível copiar o link de ativação.')
    }
  }

  const handleEnviarWhatsApp = () => {
    const texto = gerarTextoConvite()
    const textoCodificado = encodeURIComponent(texto)
    // Se o telefone de destino foi informado, limpa caracteres não-numéricos
    const numerosApenas = telefoneDestino.replace(/\D/g, '')
    let url = ''
    if (numerosApenas.length >= 10) {
      // Se não tiver DDI (55 do Brasil) e tiver 10 ou 11 dígitos, adiciona 55
      const ddiNumero = numerosApenas.startsWith('55') ? numerosApenas : `55${numerosApenas}`
      url = `https://wa.me/${ddiNumero}?text=${textoCodificado}`
    } else {
      // Fallback padrão para o canal oficial de atendimento/plantão AltGruas (5547996755038)
      url = `https://wa.me/${CONTATO_FIXO_ALTGRUAS.whatsappRaw}?text=${textoCodificado}`
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleImprimirConvite = () => {
    const cardPrint = document.getElementById(`convite-print-area-${printableId}`)
    if (!cardPrint) {
      window.print()
      return
    }

    const janelaPrint = window.open('', '_blank', 'width=840,height=960')
    if (!janelaPrint) {
      toast.error('Bloqueador de pop-ups ativo. Permita pop-ups para gerar a impressão.')
      return
    }

    const htmlImpressao = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Convite AltGruas Control — ${usuario.nome}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background: #ffffff;
            color: #0f172a;
            padding: 28px;
            font-size: 13px;
            line-height: 1.5;
          }
          .card {
            border: 2px solid #002B49;
            border-radius: 16px;
            overflow: hidden;
            max-width: 720px;
            margin: 0 auto;
          }
          .header {
            background-color: #002B49;
            color: #ffffff;
            padding: 24px 28px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 4px solid #EA6A1E;
          }
          .header h1 {
            font-size: 22px;
            font-weight: 800;
            letter-spacing: -0.5px;
          }
          .header h1 span {
            color: #EA6A1E;
            font-size: 13px;
            text-transform: uppercase;
            letter-spacing: 2px;
          }
          .header p {
            font-size: 12px;
            color: #e2e8f0;
            margin-top: 4px;
          }
          .badge {
            background: #ffffff;
            color: #002B49;
            font-weight: 700;
            padding: 6px 12px;
            border-radius: 9999px;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .content {
            padding: 24px 28px;
          }
          .saudacao {
            font-size: 17px;
            font-weight: 700;
            color: #002B49;
            margin-bottom: 8px;
          }
          .cargo-box {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 12px 16px;
            margin: 14px 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .passo {
            margin: 14px 0;
            padding: 10px 14px;
            background: #f8fafc;
            border-left: 3px solid #002B49;
            border-radius: 4px;
          }
          .passo-num {
            font-weight: 800;
            color: #002B49;
          }
          .qr-section {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin: 20px 0;
            padding: 16px;
            background: #f0fdf4;
            border: 1px dashed #86efac;
            border-radius: 12px;
            gap: 16px;
          }
          .disclaimer {
            font-size: 10px;
            color: #64748b;
            background: #f8fafc;
            border-top: 1px solid #e2e8f0;
            padding: 14px 28px;
            line-height: 1.4;
          }
          .suporte {
            padding: 12px 28px;
            background: #002B49;
            color: #ffffff;
            font-size: 11px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          @media print {
            body { padding: 0; }
            .card { border: 1px solid #002B49; }
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="header">
            <div>
              <h1>AltGruas <span>Control</span></h1>
              <p>Gestão de Frota, Gruas e Elevadores de Cremalheira</p>
            </div>
            <div class="badge">Convite Oficial</div>
          </div>
          <div class="content">
            <div class="saudacao">Olá, ${usuario.nome}!</div>
            <p>Você foi convidado(a) para acessar o <strong>AltGruas Control</strong> com credenciais autorizadas pela AltGruas.</p>

            <div class="cargo-box">
              <div>
                <div style="font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 700;">Perfil no Sistema</div>
                <div style="font-size: 14px; font-weight: 700; color: #002B49;">${papelFormatado}</div>
              </div>
              <div style="text-align: right;">
                <div style="font-size: 11px; color: #64748b; text-transform: uppercase; font-weight: 700;">E-mail Cadastrado</div>
                <div style="font-family: monospace; font-size: 13px; color: #1e293b;">${usuario.email}</div>
              </div>
            </div>

            ${
              nomeConstrutora
                ? `<p style="margin-bottom: 12px;"><strong>Construtora vinculada:</strong> ${nomeConstrutora}</p>`
                : ''
            }

            <p style="font-size: 12px; color: #475569; margin: 12px 0;">
              <strong>Sobre a plataforma:</strong> Gestão de frota, gruas e elevadores de cremalheira. Rastreabilidade, controles, compliance, diagnóstico de risco e implantação de POPs. Apoio à rastreabilidade e organização de controles conforme NR-18/NR-35.
            </p>

            <div style="margin-top: 18px;">
              <div style="font-weight: 800; color: #002B49; font-size: 13px; margin-bottom: 8px;">COMO COMEÇAR (PASSO A PASSO):</div>
              <div class="passo">
                <span class="passo-num">1. Acesse o Link Oficial:</span><br>
                <a href="${linkPrincipalAcesso}" style="color: #002B49; word-break: break-all; font-weight: 600;">${linkPrincipalAcesso}</a>
                ${
                  precisaConfirmacao && linkAtivacaoDisponivel
                    ? `<br><span style="font-size: 11px; color: #b45309;">Link de primeiro acesso / confirmação: <code>${linkAtivacaoDisponivel}</code></span>`
                    : ''
                }
              </div>
              <div class="passo">
                <span class="passo-num">2. Entre com suas Credenciais:</span><br>
                Informe o e-mail <strong>${usuario.email}</strong> e a senha inicial <strong>123456</strong> (senha padrão AltGruas).
                ${
                  precisaConfirmacao
                    ? '<br><span style="color: #b45309; font-size: 11px;">⚠️ E-mail com confirmação pendente: utilize o link de ativação ou confirme sua caixa de entrada.</span>'
                    : ''
                }
              </div>
              <div class="passo">
                <span class="passo-num">3. Termos de Uso:</span><br>
                Leia e aceite os Termos de Uso e Confidencialidade no primeiro acesso para liberar o painel.
              </div>
              <div class="passo">
                <span class="passo-num">4. Instale o Aplicativo (PWA):</span><br>
                • <strong>Android / Chrome:</strong> Menu ⋮ &rarr; "Instalar aplicativo".<br>
                • <strong>iPhone / Safari:</strong> Compartilhar ⎋ &rarr; "Adicionar à Tela de Início".<br>
                • <strong>Computador:</strong> Ícone de instalação na barra de endereços.
              </div>
            </div>

            <div class="qr-section">
              <div>
                <div style="font-weight: 700; color: #166534; font-size: 13px;">Acesse direto pelo Celular</div>
                <p style="font-size: 11px; color: #166534; margin-top: 2px;">Aponte a câmera para o QR Code ao lado para abrir o AltGruas Control instantaneamente.</p>
              </div>
              <div>${cardPrint.querySelector('#convite-qr-svg-wrapper')?.innerHTML || ''}</div>
            </div>
          </div>

          <div class="disclaimer">
            <strong>Nota NeRo / Responsabilidade Técnica:</strong> O AltGruas Control é ferramenta de apoio à rastreabilidade e organização de controles operacionais e de manutenção conforme NR-18 e NR-35. O app não aprova operações nem substitui inspeções e laudos emitidos por profissionais legalmente habilitados.
          </div>

          <div class="suporte">
            <div>Dúvidas: <strong>${contatoSuporte}</strong></div>
            <div>${telefoneSuporte ? `Suporte AltGruas: <strong>${telefoneSuporte}</strong>` : ''}</div>
          </div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
          };
        </script>
      </body>
      </html>
    `

    janelaPrint.document.write(htmlImpressao)
    janelaPrint.document.close()
  }

  // Ação de confirmar e-mail agora pelo admin direto no modal de convite
  const handleConfirmarAgora = async () => {
    if (!usuario.id && !usuario.email) return
    setConfirmando(true)
    try {
      const res = await confirmarUsuarioPeloAdmin({
        userId: usuario.id,
        email: usuario.email,
      })
      if (res.sucesso) {
        toast.success('E-mail confirmado com sucesso!', {
          description: 'A conta agora está ativa e liberada para login imediato.',
        })
        usuario.isConfirmed = true
        if (usuario.id && onUsuarioConfirmado) {
          onUsuarioConfirmado(usuario.id, usuario.email)
        }
      } else {
        toast.error(res.erro || 'Falha ao confirmar e-mail.')
      }
    } catch (err: any) {
      toast.error(err?.message || 'Erro inesperado.')
    } finally {
      setConfirmando(false)
    }
  }

  const getPapelBadge = (p: PapelUsuario) => {
    switch (p) {
      // 3 AltGruas
      case 'admin':
        return (
          <Badge className="bg-purple-100 text-purple-800 border-purple-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-purple-600" /> Administrador
          </Badge>
        )
      case 'tecnico_manutencao':
      case 'tecnico':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-bold text-[11px] gap-1">
            <Wrench className="w-3 h-3 text-emerald-600" /> Técnico especialista de manutenção
          </Badge>
        )
      case 'tecnico_diagnostico':
        return (
          <Badge className="bg-cyan-100 text-cyan-800 border-cyan-200 font-bold text-[11px] gap-1">
            <Layers className="w-3 h-3 text-cyan-600" /> Técnico de diagnóstico e avaliação de risco
          </Badge>
        )
      // 2 Gestor (AltGruas, legado de papel)
      case 'gestor':
        return (
          <Badge className="bg-sky-100 text-sky-800 border-sky-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-sky-600" /> Gestor
          </Badge>
        )
      // 6 Cliente
      case 'representante_legal':
      case 'construtora':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-bold text-[11px] gap-1">
            <Shield className="w-3 h-3 text-blue-600" /> Representante legal
          </Badge>
        )
      case 'engenheiro':
        return (
          <Badge className="bg-indigo-100 text-indigo-800 border-indigo-200 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-indigo-600" /> Engenheiro
          </Badge>
        )
      case 'tecnico_seguranca':
      case 'sst':
        return (
          <Badge className="bg-teal-100 text-teal-900 border-teal-300 font-bold text-[11px] gap-1">
            <ShieldCheck className="w-3 h-3 text-teal-700" /> Técnico de segurança do trabalho
          </Badge>
        )
      case 'mestre_obra':
        return (
          <Badge className="bg-yellow-100 text-yellow-900 border-yellow-300 font-bold text-[11px] gap-1">
            <Building className="w-3 h-3 text-yellow-700" /> Mestre de obra
          </Badge>
        )
      case 'operador':
        return (
          <Badge className="bg-amber-100 text-amber-900 border-amber-300 font-bold text-[11px] gap-1">
            <Wrench className="w-3 h-3 text-amber-700" /> Operador de equipamento
          </Badge>
        )
      case 'sinaleiro':
        return (
          <Badge className="bg-orange-100 text-orange-900 border-orange-300 font-bold text-[11px] gap-1">
            <Shield className="w-3 h-3 text-orange-700" /> Sinaleiro
          </Badge>
        )
      default:
        return <Badge variant="outline">{p}</Badge>
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 gap-0 bg-slate-50">
        {/* CABEÇALHO DO MODAL */}
        <div className="bg-[#002B49] text-white p-5 sm:p-6 border-b-4 border-[#EA6A1E] rounded-t-lg relative">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EA6A1E] text-white text-[11px] font-bold uppercase tracking-wider">
                  <KeyRound className="w-3 h-3" />
                  Ativação & Convite
                </span>
                <span className="text-xs text-white/70">Produção Oficial</span>
              </div>
              <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                AltGruas <span className="text-[#EA6A1E] font-bold">Control</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-white/80 max-w-xl">
                Gere e compartilhe as credenciais e o passo a passo com o destinatário por WhatsApp,
                E-mail ou Ficha Impressa.
              </DialogDescription>
            </div>

            <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur border border-white/20 text-[#EA6A1E] flex items-center justify-center shrink-0">
              <Share2 className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* CORPO DO CONVITE */}
        <div className="p-4 sm:p-6 space-y-5 text-xs text-slate-700">
          {/* BARRA DE AÇÕES RÁPIDAS (TOPO) */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-slate-800 font-bold text-xs">
              <Share2 className="w-4 h-4 text-[#EA6A1E]" />
              <span>Canais de envio rápido:</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                type="button"
                size="sm"
                onClick={handleEnviarWhatsApp}
                className="bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold text-xs shadow-sm h-8 gap-1.5"
                title="Abrir WhatsApp com o convite preenchido"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Enviar por WhatsApp</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopiarTexto}
                className="border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs h-8 gap-1.5"
                title="Copiar texto completo para área de transferência"
              >
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>{copiadoTexto ? 'Copiado!' : 'Copiar texto'}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleImprimirConvite}
                className="border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/10 font-bold text-xs h-8 gap-1.5"
                title="Gerar / Baixar versão em PDF imprimível"
              >
                <Printer className="w-3.5 h-3.5 text-[#002B49]" />
                <span>Baixar convite (PDF)</span>
              </Button>
            </div>
          </div>

          {/* ALERTA DE E-MAIL NÃO CONFIRMADO (SE APLICÁVEL) */}
          {precisaConfirmacao && (
            <div className="p-4 bg-amber-50/90 rounded-2xl border border-amber-200 text-amber-900 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block text-xs text-amber-950">
                      E-mail pendente de confirmação
                    </span>
                    <p className="text-[11px] text-amber-800 leading-relaxed mt-0.5">
                      Este usuário ainda não confirmou o endereço de e-mail. Para evitar bloqueio no
                      primeiro acesso, envie o link de ativação direto ou confirme agora pelo botão
                      abaixo.
                    </p>
                  </div>
                </div>

                {permissaoAdminEfetiva && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={confirmando}
                    onClick={handleConfirmarAgora}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 h-8 gap-1.5 shadow-sm"
                    title="Confirmar imediatamente o e-mail deste usuário sem depender do e-mail chegar"
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${confirmando ? 'animate-spin' : ''}`} />
                    <span>{confirmando ? 'Confirmando...' : 'Confirmar e-mail agora'}</span>
                  </Button>
                )}
              </div>

              {linkAtivacaoDisponivel && (
                <div className="bg-white p-2.5 rounded-xl border border-amber-200/80 space-y-1 mt-1">
                  <Label className="text-[10px] font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1">
                    <ExternalLink className="w-3 h-3 text-[#EA6A1E]" /> Link Direto de Ativação /
                    Primeiro Acesso:
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={linkAtivacaoDisponivel}
                      className="text-[11px] font-mono bg-slate-50 select-all h-7"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleCopiarLinkAtivacao}
                      className="h-7 text-xs font-bold shrink-0 border-amber-300 text-amber-900 hover:bg-amber-100"
                    >
                      {copiadoAtivacao ? 'Copiado!' : 'Copiar'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CARD VISUAL PRINCIPAL DO CONVITE (ESTILO ALTGRUAS CONTROL) */}
          <div
            id={`convite-print-area-${printableId}`}
            className="bg-white rounded-2xl border-2 border-slate-200 overflow-hidden shadow-sm"
          >
            {/* Faixa superior do card com identidade visual AltGruas */}
            <div className="bg-gradient-to-r from-[#002B49] to-[#072433] p-4 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EA6A1E] text-white flex items-center justify-center font-bold shrink-0 shadow-sm">
                  <Building className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base tracking-tight text-white flex items-center gap-1.5">
                    AltGruas <span className="text-[#EA6A1E]">Control</span>
                  </h3>
                  <p className="text-[11px] text-cyan-100">
                    Gestão de Frota, Gruas & Elevadores de Cremalheira
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 px-2 py-0.5 rounded-full border border-white/20">
                  Convite de Usuário
                </span>
              </div>
            </div>

            {/* Conteúdo do Card */}
            <div className="p-4 sm:p-5 space-y-4">
              {/* Saudação e identificação */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="text-base font-extrabold text-[#002B49]">
                    Olá, {usuario.nome}!
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Você foi convidado(a) para acessar o <strong>AltGruas Control</strong> com a
                    conta{' '}
                    <span className="font-mono font-semibold text-slate-800">{usuario.email}</span>.
                  </p>
                </div>

                <div className="flex flex-col sm:items-end gap-1 shrink-0">
                  <div className="flex items-center gap-1.5">{getPapelBadge(usuario.papel)}</div>
                  {nomeConstrutora && (
                    <span className="text-[11px] font-semibold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      {nomeConstrutora}
                    </span>
                  )}
                </div>
              </div>

              {/* Apresentação oficial e NeRo */}
              <div className="p-3 bg-cyan-50/70 rounded-xl border border-cyan-200/80 text-cyan-950 space-y-1">
                <span className="text-[11px] font-bold text-[#002B49] uppercase tracking-wider block">
                  Sobre o AltGruas Control:
                </span>
                <p className="text-xs leading-relaxed text-slate-700">
                  Gestão de frota, gruas e elevadores de cremalheira. Rastreabilidade, controles,
                  compliance, diagnóstico de risco e implantação de POPs.
                </p>
                <p className="text-[10px] text-slate-500 italic pt-0.5">
                  🛡️ Apoio à rastreabilidade e organização de controles conforme NR-18 e NR-35.
                  Liberação operacional depende de profissional habilitado.
                </p>
              </div>

              {/* Passo a Passo Numerado */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                  Passo a Passo para Começar:
                </span>

                <div className="grid grid-cols-1 gap-2">
                  {/* Passo 1 */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#002B49] text-white flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      1
                    </span>
                    <div className="min-w-0 space-y-1 flex-1">
                      <span className="font-bold text-slate-900 block text-xs">
                        Acesse o link do aplicativo
                      </span>
                      <p className="text-[11px] text-slate-600">
                        O sistema roda diretamente no navegador e funciona como aplicativo instalado
                        no celular ou computador.
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <a
                          href={linkPrincipalAcesso}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-xs text-[#002B49] hover:underline font-semibold truncate flex items-center gap-1"
                        >
                          <span>{linkPrincipalAcesso}</span>
                          <ExternalLink className="w-3 h-3 text-[#EA6A1E] shrink-0" />
                        </a>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleCopiarLinkAcesso}
                          className="h-6 px-2 text-[10px] text-slate-600 hover:text-slate-900 font-bold"
                        >
                          {copiadoLink ? 'Copiado!' : 'Copiar'}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Passo 2 */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#002B49] text-white flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      2
                    </span>
                    <div className="space-y-1 flex-1">
                      <span className="font-bold text-slate-900 block text-xs">
                        Entre com seu e-mail e senha
                      </span>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Faça login utilizando seu e-mail{' '}
                        <strong className="font-mono text-slate-900">{usuario.email}</strong> e a
                        senha inicial padrão{' '}
                        <strong className="font-mono text-slate-900 bg-amber-100 px-1 py-0.5 rounded">
                          123456
                        </strong>{' '}
                        (ou a senha definida pela equipe AltGruas).
                      </p>
                      {precisaConfirmacao && (
                        <div className="p-2 bg-amber-100/70 border border-amber-200 rounded-lg text-[11px] text-amber-900 font-medium">
                          ⚠️ <strong>Importante:</strong> Seu e-mail precisa de confirmação antes ou
                          durante o primeiro login. Se a mensagem não estiver na caixa de entrada,
                          solicite confirmação direta à administração da AltGruas.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Passo 3 */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#002B49] text-white flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      3
                    </span>
                    <div className="space-y-1 flex-1">
                      <span className="font-bold text-slate-900 block text-xs">
                        Leia e aceite os Termos de Uso & Confidencialidade
                      </span>
                      <p className="text-[11px] text-slate-600">
                        O AltGruas Control exige o aceite formal das diretrizes de segurança e
                        confidencialidade. O acesso às fichas e ordens de serviço é liberado
                        automaticamente após o aceite.
                      </p>
                    </div>
                  </div>

                  {/* Passo 4 */}
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#EA6A1E] text-white flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      4
                    </span>
                    <div className="space-y-1.5 flex-1">
                      <span className="font-bold text-slate-900 block text-xs flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-[#EA6A1E]" />
                        Instale o app no celular ou computador (PWA)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600 pt-0.5">
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <strong className="text-slate-900 block">📱 Android (Chrome):</strong>
                          Toque no menu <strong>⋮</strong> e selecione{' '}
                          <em>"Instalar aplicativo"</em>.
                        </div>
                        <div className="p-2 bg-white rounded-lg border border-slate-200">
                          <strong className="text-slate-900 block">🍏 iPhone (Safari):</strong>
                          Toque no ícone <strong>Compartilhar ⎋</strong> e escolha{' '}
                          <em>"Adicionar à Tela de Início"</em>.
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-500">
                        💻 No computador (Chrome/Edge): clique no ícone de instalação na barra de
                        endereços do navegador.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* QR Code de Produção Oficial integrado no card */}
              <div className="p-3.5 bg-gradient-to-r from-emerald-50/70 via-white to-slate-50 rounded-xl border border-emerald-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="space-y-1 text-center sm:text-left">
                  <div className="flex items-center gap-1.5 justify-center sm:justify-start">
                    <span className="font-bold text-emerald-900 text-xs">
                      QR Code de Acesso Imediato
                    </span>
                    <Badge className="bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      Câmera Celular
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-600 max-w-sm">
                    Aponte a câmera do celular para este código para abrir o AltGruas Control
                    diretamente na obra ou escritório.
                  </p>
                  <p className="font-mono text-[10px] text-slate-500 pt-0.5">
                    {linkPrincipalAcesso}
                  </p>
                </div>

                <div
                  id="convite-qr-svg-wrapper"
                  className="p-2.5 bg-white border-2 border-emerald-300 rounded-xl shadow-sm shrink-0"
                >
                  <QRCodeSVG
                    value={linkPrincipalAcesso}
                    size={110}
                    fgColor="#002B49"
                    bgColor="#FFFFFF"
                    includeMargin={false}
                  />
                </div>
              </div>

              {/* Suporte da AltGruas editável */}
              <div className="p-3 bg-slate-100/80 rounded-xl border border-slate-200 text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-[#002B49] shrink-0" />
                  <span className="text-[11px] font-bold text-slate-800">
                    Suporte & Contato AltGruas:
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-700 font-medium">
                  <span className="flex items-center gap-1">
                    <Mail className="w-3 h-3 text-[#EA6A1E]" /> {contatoSuporte}
                  </span>
                  {telefoneSuporte && (
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3 text-[#002B49]" /> {telefoneSuporte}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* AJUSTES ADICIONAIS DO CONVITE (TELEFONE DESTINO / DADOS DE SUPORTE) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
              Personalizar Envio & Suporte
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <Label className="text-[11px] font-semibold text-slate-700">
                  WhatsApp / Celular do Destinatário
                </Label>
                <div className="relative mt-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={telefoneDestino}
                    onChange={(e) => setTelefoneDestino(e.target.value)}
                    placeholder="Ex: (11) 99999-9999"
                    className="pl-8 text-xs h-8"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Usado no botão "Enviar por WhatsApp"
                </span>
              </div>

              <div>
                <Label className="text-[11px] font-semibold text-slate-700">
                  E-mail de Suporte da AltGruas
                </Label>
                <div className="relative mt-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={contatoSuporte}
                    onChange={(e) => setContatoSuporte(e.target.value)}
                    placeholder="suporte@altgruas.com.br"
                    className="pl-8 text-xs h-8"
                  />
                </div>
              </div>

              <div>
                <Label className="text-[11px] font-semibold text-slate-700">
                  Telefone de Suporte
                </Label>
                <div className="relative mt-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <Input
                    value={telefoneSuporte}
                    onChange={(e) => setTelefoneSuporte(e.target.value)}
                    placeholder="(47) 99675-5038"
                    className="pl-8 text-xs h-8"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RODAPÉ DO DIALOG */}
        <div className="bg-slate-100/90 p-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5 rounded-b-lg">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopiarLinkAcesso}
            className="text-xs text-slate-600 hover:text-slate-900 font-semibold gap-1.5"
          >
            <Copy className="w-3.5 h-3.5 text-slate-400" />
            <span>Copiar link simples</span>
          </Button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs font-semibold"
            >
              Fechar
            </Button>

            {onConviteEnviado && (
              <Button
                type="button"
                size="sm"
                onClick={onConviteEnviado}
                className="bg-[#EA6A1E] hover:bg-[#D55C15] text-white font-bold text-xs gap-1.5 shadow-sm"
                title="Registra que o convite foi despachado e atualiza a solicitação para aprovada"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                <span>Marcar Convite Enviado</span>
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              onClick={handleEnviarWhatsApp}
              className="bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs gap-1.5 shadow-sm"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>Enviar WhatsApp</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
