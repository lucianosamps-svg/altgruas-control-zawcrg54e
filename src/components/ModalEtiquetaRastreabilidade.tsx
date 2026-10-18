import React from 'react'
import { QRCodeSVG } from '@/components/QRCodeSVG'
import { Equipamento } from '@/types/prontuario'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Download, Printer, QrCode } from 'lucide-react'
import { toast } from 'sonner'

export interface ModalEtiquetaRastreabilidadeProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  equipamento: Equipamento | null | undefined
  obraNome?: string
}

const formatTipoEquipamento = (tipo: string) => {
  switch (tipo) {
    case 'grua_torre_fixa':
      return 'Grua de Torre Fixa'
    case 'grua_ascensional':
      return 'Grua Ascensional'
    case 'elevador_cremalheira':
      return 'Elevador Cremalheira'
    default:
      return tipo?.replace(/_/g, ' ') || 'Equipamento'
  }
}

/**
 * Faz o download da etiqueta em formato PNG 460x560 oficial com padrão NR-18
 */
export function downloadEtiquetaPNG(eq: Equipamento, obraNomeTexto: string = 'Obra em andamento') {
  const url = `https://app.altgruas.com.br/e/${encodeURIComponent(eq.numeroSerie)}`
  const canvas = document.createElement('canvas')
  canvas.width = 460
  canvas.height = 560
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Fundo branco com borda sólida azul marinho oficial (#002B49)
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = '#002B49'
  ctx.lineWidth = 14
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14)

  // Barra superior institucional
  ctx.fillStyle = '#002B49'
  ctx.fillRect(14, 14, canvas.width - 28, 75)

  // Título institucional
  ctx.fillStyle = '#FFFFFF'
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('▲ ALTGRUAS CONTROL', canvas.width / 2, 48)

  ctx.font = '12px system-ui, -apple-system, sans-serif'
  ctx.fillStyle = '#EA6A1E'
  ctx.fillText('RASTREABILIDADE DE EQUIPAMENTO', canvas.width / 2, 70)

  // Código do Equipamento em destaque
  ctx.fillStyle = '#002B49'
  ctx.font = 'bold 36px monospace'
  ctx.fillText(eq.numeroSerie, canvas.width / 2, 138)

  // Tipo do Equipamento
  ctx.fillStyle = '#334155'
  ctx.font = '600 14px system-ui, -apple-system, sans-serif'
  ctx.fillText(formatTipoEquipamento(eq.tipo).toUpperCase(), canvas.width / 2, 162)

  // Renderizar o QR Code no canvas a partir do SVG existente no DOM
  const svgEl =
    document.querySelector(`#etiqueta-modal-qr-svg-${eq.numeroSerie} svg`) ||
    document.querySelector(`#etiqueta-qr-svg-${eq.numeroSerie} svg`) ||
    document.querySelector('#etiqueta-preview-box svg')

  const qrSize = 210
  const qrX = (canvas.width - qrSize) / 2
  const qrY = 180

  const finalizarDownload = (imgSource?: HTMLImageElement) => {
    if (imgSource) {
      ctx.drawImage(imgSource, qrX, qrY, qrSize, qrSize)
    }

    // Local / Obra
    ctx.fillStyle = '#0F172A'
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif'
    const obraTxt = obraNomeTexto || 'Pátio Central de Equipamentos'
    ctx.fillText(
      obraTxt.length > 38 ? obraTxt.slice(0, 36) + '...' : obraTxt,
      canvas.width / 2,
      432,
    )

    // URL de Acesso
    ctx.fillStyle = '#64748B'
    ctx.font = '11px monospace'
    ctx.fillText(url, canvas.width / 2, 458)

    // Faixa de segurança inferior (laranja do gancho #EA6A1E)
    ctx.fillStyle = '#EA6A1E'
    ctx.fillRect(14, 482, canvas.width - 28, 36)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = 'bold 12px system-ui, -apple-system, sans-serif'
    ctx.fillText('USO OBRIGATÓRIO NR-18 • NÃO REMOVER', canvas.width / 2, 505)

    // Trigger download
    const link = document.createElement('a')
    link.download = `Etiqueta_Rastreabilidade_${eq.numeroSerie}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
    toast.success(`Etiqueta de ${eq.numeroSerie} baixada com sucesso!`)
  }

  if (svgEl) {
    const xml = new XMLSerializer().serializeToString(svgEl)
    const svg64 = btoa(unescape(encodeURIComponent(xml)))
    const b64Start = 'data:image/svg+xml;base64,'
    const image64 = b64Start + svg64

    const img = new Image()
    img.onload = () => finalizarDownload(img)
    img.onerror = () => finalizarDownload()
    img.src = image64
  } else {
    finalizarDownload()
  }
}

export function ModalEtiquetaRastreabilidade({
  open,
  onOpenChange,
  equipamento,
  obraNome,
}: ModalEtiquetaRastreabilidadeProps) {
  if (!equipamento) return null

  const urlTag = `https://app.altgruas.com.br/e/${encodeURIComponent(equipamento.numeroSerie)}`
  const localNome = obraNome || 'Pátio Central de Equipamentos'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-white p-6 text-center">
        <DialogHeader>
          <DialogTitle className="text-base font-black uppercase text-[#002B49] flex items-center justify-center gap-2">
            <QrCode className="w-5 h-5 text-[#EA6A1E]" />
            Etiqueta de Rastreabilidade QR
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Etiqueta oficial impermeável padrão ABNT / NR-18. Pronta para afixação na cabine ou
            mastro do equipamento.
          </DialogDescription>
        </DialogHeader>

        {/* Card da Etiqueta com design oficial (PNG 460x560 equivalente) */}
        <div
          id="etiqueta-preview-box"
          className="max-w-[280px] mx-auto bg-white border-4 border-[#002B49] rounded-xl overflow-hidden shadow-xl my-2 text-center"
        >
          {/* Faixa Superior Azul Marinho */}
          <div className="bg-[#002B49] text-white py-2.5 px-3 text-center">
            <p className="font-black text-xs tracking-wider">▲ ALTGRUAS CONTROL</p>
            <p className="text-[9px] text-[#EA6A1E] font-bold uppercase tracking-tight">
              RASTREABILIDADE DE EQUIPAMENTO
            </p>
          </div>

          <div className="p-4 space-y-2">
            <p className="font-mono text-2xl font-black text-[#002B49] leading-none">
              {equipamento.numeroSerie}
            </p>
            <p className="text-[10px] font-bold text-slate-600 uppercase">
              {formatTipoEquipamento(equipamento.tipo)}
            </p>

            <div
              id={`etiqueta-modal-qr-svg-${equipamento.numeroSerie}`}
              className="flex justify-center py-2"
            >
              <QRCodeSVG value={urlTag} size={140} fgColor="#002B49" bgColor="#FFFFFF" />
            </div>

            <p className="text-[11px] font-bold text-slate-800 truncate px-2" title={localNome}>
              {localNome}
            </p>
            <p className="font-mono text-[9px] text-slate-500 break-all select-all">
              https://app.altgruas.com.br/e/{equipamento.numeroSerie}
            </p>
          </div>

          {/* Faixa Inferior Laranja de Segurança */}
          <div className="bg-[#EA6A1E] text-white py-1.5 px-2 text-[10px] font-black uppercase tracking-wider">
            USO OBRIGATÓRIO NR-18 • NÃO REMOVER
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button
            onClick={() => downloadEtiquetaPNG(equipamento, localNome)}
            className="bg-[#EA6A1E] hover:bg-[#DD5D12] text-white font-bold text-xs h-9 px-4 rounded-lg shadow"
          >
            <Download className="w-4 h-4 mr-1.5" /> Baixar Etiqueta PNG
          </Button>
          <Button
            variant="outline"
            onClick={() => window.print()}
            className="text-xs font-bold text-[#002B49] border-slate-300 h-9"
          >
            <Printer className="w-4 h-4 mr-1.5" /> Imprimir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
