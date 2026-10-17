import React from 'react'
import {
  Phone,
  MessageCircle,
  Mail,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Building2,
  ExternalLink,
} from 'lucide-react'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export function CardContatoFixoAltGruas() {
  const contato = CONTATO_FIXO_ALTGRUAS
  const whatsappUrl = `https://wa.me/${contato.whatsappRaw}?text=${encodeURIComponent(
    contato.mensagemPadraoWhatsApp,
  )}`
  const telefoneUrl = `tel:${contato.telefoneRaw}`
  const emailUrl = `mailto:${contato.email}?subject=${encodeURIComponent(
    '[AltGruas Control] Atendimento / Urgência Canteiro de Obras',
  )}`

  return (
    <Card className="border-2 border-[#0F4C5C]/20 bg-gradient-to-br from-[#0D3B45] to-[#124955] text-white shadow-lg rounded-3xl overflow-hidden relative">
      <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />

      {/* Faixa superior de Alerta de Urgência */}
      <div className="bg-[#FF8C42] text-white px-5 py-3 flex items-center gap-2.5 font-bold text-xs md:text-sm shadow-inner">
        <AlertTriangle className="w-5 h-5 text-white shrink-0 animate-bounce" />
        <span className="leading-snug">
          <strong>Atenção:</strong> Para urgências operacionais, quebras ou risco de paralisação no
          canteiro, <u>ligue imediatamente</u> ou chame no WhatsApp. O formulário é destinado a
          solicitações normais de programação.
        </span>
      </div>

      <CardContent className="p-6 md:p-8 space-y-6 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div className="space-y-1">
            <span className="text-[11px] font-bold tracking-wider text-[#FF8C42] uppercase flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#FF8C42]" />
              Responsável Fixo de Atendimento AltGruas
            </span>
            <h3 className="text-xl md:text-2xl font-black text-white tracking-tight">
              {contato.nome}
            </h3>
            <p className="text-xs text-white/80">
              {contato.cargo} · {contato.empresa}
            </p>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-white/70 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 self-start sm:self-auto">
            <Clock className="w-3.5 h-3.5 text-[#FF8C42]" />
            <span>Plantão 24h para emergências em canteiro</span>
          </div>
        </div>

        {/* Grade com os 3 canais fixos: Telefone, WhatsApp e E-mail */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
          {/* WhatsApp */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex flex-col justify-between p-4 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 transition-all hover:scale-[1.02] active:scale-[0.98] text-white"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/30">
                <MessageCircle className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-emerald-950/60 px-2 py-0.5 rounded-full">
                Mais Rápido
              </span>
            </div>
            <div>
              <span className="text-[11px] text-white/70 block uppercase font-semibold">
                WhatsApp Direto
              </span>
              <p className="text-base font-black text-white group-hover:text-emerald-300 transition-colors">
                {contato.whatsappFormatado}
              </p>
              <p className="text-[11px] text-emerald-200/90 mt-1 flex items-center gap-1 font-medium">
                Abrir conversa wa.me <ExternalLink className="w-3 h-3" />
              </p>
            </div>
          </a>

          {/* Telefone */}
          <a
            href={telefoneUrl}
            className="group flex flex-col justify-between p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all hover:scale-[1.02] active:scale-[0.98] text-white"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF8C42] flex items-center justify-center text-white shadow-md shadow-[#FF8C42]/30">
                <Phone className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                Ligação
              </span>
            </div>
            <div>
              <span className="text-[11px] text-white/70 block uppercase font-semibold">
                Central Telefônica
              </span>
              <p className="text-base font-black text-white group-hover:text-[#FF8C42] transition-colors">
                {contato.telefoneFormatado}
              </p>
              <p className="text-[11px] text-white/70 mt-1 flex items-center gap-1 font-medium">
                Ligar no celular <ExternalLink className="w-3 h-3" />
              </p>
            </div>
          </a>

          {/* E-mail */}
          <a
            href={emailUrl}
            className="group flex flex-col justify-between p-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 transition-all hover:scale-[1.02] active:scale-[0.98] text-white"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center text-white shadow-md shadow-blue-500/30">
                <Mail className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/60">
                Oficial
              </span>
            </div>
            <div>
              <span className="text-[11px] text-white/70 block uppercase font-semibold">
                E-mail Corporativo
              </span>
              <p className="text-sm font-bold text-white group-hover:text-blue-300 transition-colors break-all">
                {contato.email}
              </p>
              <p className="text-[11px] text-white/70 mt-1 flex items-center gap-1 font-medium">
                Enviar mensagem <ExternalLink className="w-3 h-3" />
              </p>
            </div>
          </a>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 text-xs text-white/70">
          <p className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#FF8C42]" />
            <span>Horário de coordenação: {contato.horarioAtendimento}</span>
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
