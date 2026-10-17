import React from 'react'
import {
  ShieldCheck,
  FileText,
  Building,
  CheckCircle2,
  Clock,
  Phone,
  Mail,
  Lock,
  Layers,
  Sparkles,
} from 'lucide-react'
import {
  POLITICA_USO_INTEGRAL,
  VERSAO_POLITICA_USO,
  DATA_EMISSAO_POLITICA,
  EMISSOR_POLITICA,
} from '@/data/politicaUsoData'
import {
  TEXTO_RESUMO_POLITICA_SECAO_11,
  CONTATO_PLANTAO_ALTGRUAS,
} from '@/services/politicaUsoService'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface ModalPoliticaUsoProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ModalPoliticaUso({ open, onOpenChange }: ModalPoliticaUsoProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#002B49]/10 text-[#002B49] flex items-center justify-center font-bold shrink-0">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className="bg-[#002B49] text-white text-[10px] font-bold">
                    POLÍTICA DE USO OFICIAL
                  </Badge>
                  <span className="text-[11px] font-mono text-slate-500 font-bold">
                    Versão {VERSAO_POLITICA_USO}
                  </span>
                </div>
                <DialogTitle className="text-xl font-extrabold text-[#002B49] tracking-tight mt-1">
                  Política de Uso do AltGruas Control
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500">
                  Emissor: {EMISSOR_POLITICA} · Vigência: {DATA_EMISSAO_POLITICA}
                </DialogDescription>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-2 text-xs">
          {/* Box Seção 11 em Destaque */}
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 space-y-2">
            <div className="flex items-center gap-2 font-bold text-amber-900 text-xs">
              <ShieldCheck className="w-4 h-4 text-[#EA6A1E] shrink-0" />
              <span>Resumo Institucional da Política (Seção 11)</span>
            </div>
            <p className="text-xs leading-relaxed italic text-amber-950">
              "{TEXTO_RESUMO_POLITICA_SECAO_11}"
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px] text-amber-900 font-semibold">
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#EA6A1E]" />
                {CONTATO_PLANTAO_ALTGRUAS.telefone}
              </span>
              <span className="flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-[#EA6A1E]" />
                {CONTATO_PLANTAO_ALTGRUAS.email}
              </span>
            </div>
          </div>

          {/* Seções Integrais da Política */}
          <div className="space-y-6">
            {POLITICA_USO_INTEGRAL.map((secao) => (
              <section
                key={secao.numero}
                className="space-y-2.5 pb-5 border-b border-slate-100 last:border-b-0"
              >
                <h3 className="text-sm font-bold text-[#002B49] flex items-baseline gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#002B49]/10 text-[#002B49] text-xs font-black shrink-0">
                    {secao.numero}
                  </span>
                  <span>{secao.titulo}</span>
                </h3>

                <div className="pl-8 space-y-2 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  {secao.conteudo.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}

                  {secao.destaque && (
                    <div className="mt-2 p-3 rounded-xl bg-slate-50 border-l-4 border-[#EA6A1E] text-xs font-semibold text-slate-800">
                      {secao.destaque}
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        </div>

        <DialogFooter className="border-t pt-3 flex items-center justify-between">
          <p className="text-[11px] text-slate-500">
            Versão vigente sempre disponível no aplicativo AltGruas Control.
          </p>
          <Button
            type="button"
            className="bg-[#002B49] hover:bg-[#072433] text-white font-bold text-xs"
            onClick={() => onOpenChange(false)}
          >
            Entendido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
