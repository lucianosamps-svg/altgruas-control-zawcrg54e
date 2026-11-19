import { MessageCircle, Phone, Mail, Sparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'

// Gatilho de UPGRADE — piloto com cobrança MANUAL (sem gateway, sem checkout).
// Sempre que um recurso premium está bloqueado, esta tela aparece com os
// contatos fixos do Plantão AltGruas para conversar sobre o plano.
// Regra NeRo: nada de prometer conformidade/certificação — o app dá
// "apoio à rastreabilidade e organização de controles conforme NR-18/NR-35".

export const MENSAGEM_WHATSAPP_UPGRADE =
  'Olá, equipe AltGruas! Tenho interesse em ampliar meu plano no AltGruas Control (upgrade de recursos).'

interface AvisoUpgradeProps {
  /** Quando informado, o aviso é genérico de um módulo bloqueado por plano. */
  moduloNome?: string
  titulo?: string
  descricao?: string
  recurso?: string
  compacto?: boolean
}

export function AvisoUpgrade({
  moduloNome,
  titulo,
  descricao,
  recurso,
  compacto,
}: AvisoUpgradeProps) {
  // Uso como guard de módulo (3º estado da regra de abas): a tela se monta
  // sozinha a partir do nome do módulo.
  const tituloFinal = titulo || 'Faça o upgrade da sua conta'
  const descricaoFinal =
    descricao ||
    (moduloNome
      ? `O módulo "${moduloNome}" não está liberado no seu plano atual. Fale com a equipe AltGruas para ampliar a sua conta e liberar esta função.`
      : 'Este recurso não está liberado no seu plano atual. Fale com a equipe AltGruas para ampliar a sua conta.')
  const recursoFinal = recurso || moduloNome
  const contato = CONTATO_FIXO_ALTGRUAS
  const whatsappUrl = `https://wa.me/${contato.whatsappRaw}?text=${encodeURIComponent(
    MENSAGEM_WHATSAPP_UPGRADE,
  )}`
  const telUrl = `tel:${contato.telefoneRaw}`
  const emailUrl = `mailto:${contato.email}?subject=${encodeURIComponent(
    `[AltGruas Control] Upgrade de plano${recursoFinal ? ` — ${recursoFinal}` : ''}`,
  )}`

  if (compacto) {
    return (
      <div className="rounded-2xl border border-[#EA6A1E]/30 bg-gradient-to-br from-[#EA6A1E]/10 to-[#002B49]/5 p-4 space-y-2">
        <div className="flex items-center gap-2 text-[#002B49]">
          <Sparkles className="w-4 h-4 text-[#EA6A1E] shrink-0" />
          <p className="text-xs font-bold">{tituloFinal}</p>
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed">{descricaoFinal}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
            <Button
              size="sm"
              className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold gap-1.5 rounded-lg"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Falar no WhatsApp
            </Button>
          </a>
          <a href={emailUrl}>
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-[11px] font-bold gap-1.5 rounded-lg border-slate-300"
            >
              <Mail className="w-3.5 h-3.5" /> E-mail
            </Button>
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-lg border border-[#EA6A1E]/25 p-6 sm:p-8 text-center space-y-5">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-[#EA6A1E] to-[#002B49] flex items-center justify-center text-white shadow-md">
          <Sparkles className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider rounded-full bg-[#EA6A1E]/10 text-[#EA6A1E] border border-[#EA6A1E]/30">
            Recurso não liberado no seu plano
          </span>
          <h2 className="text-xl font-black text-[#002B49] tracking-tight">{tituloFinal}</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{descricaoFinal}</p>
        </div>

        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left space-y-2 text-xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Fale com o Plantão AltGruas
          </p>
          <p className="text-[11px] text-slate-500 leading-normal">
            No piloto a ampliação do plano é combinada diretamente com a nossa equipe — sem checkout
            automático. O app dá apoio à rastreabilidade e organização de controles conforme
            NR-18/NR-35.
          </p>
          <div className="grid grid-cols-1 gap-2 pt-1">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 hover:bg-emerald-100 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs font-bold text-emerald-800">
                WhatsApp {contato.whatsappFormatado}
              </span>
            </a>
            <a
              href={telUrl}
              className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 hover:bg-slate-100 transition-colors"
            >
              <Phone className="w-4 h-4 text-[#EA6A1E] shrink-0" />
              <span className="text-xs font-bold text-slate-800">
                Telefone {contato.telefoneFormatado}
              </span>
            </a>
            <a
              href={emailUrl}
              className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 hover:bg-slate-100 transition-colors"
            >
              <Mail className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-xs font-bold text-slate-800 break-all">{contato.email}</span>
            </a>
          </div>
        </div>

        <p className="text-[10px] text-slate-400 flex items-center justify-center gap-1.5">
          <X className="w-3 h-3" /> Aqui não há cobrança automática — o contato é direto com a
          equipe.
        </p>
      </div>
    </div>
  )
}

export default AvisoUpgrade
