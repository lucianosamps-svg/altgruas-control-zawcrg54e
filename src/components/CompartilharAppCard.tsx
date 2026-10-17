import React, { useState } from 'react'
import {
  Share2,
  Copy,
  Check,
  QrCode,
  ExternalLink,
  Smartphone,
  ShieldCheck,
  Download,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { QRCodeSVG } from './QRCodeSVG'

// Domínio próprio oficial criado na Hostinger (app.altgruas.com.br)
// Mantemos compatibilidade com https://prontuario-altgruas-0e7eb.goskip.app
export const APP_CUSTOM_DOMAIN = 'https://app.altgruas.com.br'
export const APP_PUBLIC_URL =
  typeof window !== 'undefined' && window.location.hostname.includes('altgruas.com.br')
    ? 'https://app.altgruas.com.br'
    : 'https://prontuario-altgruas-0e7eb.goskip.app'

export const CompartilharAppCard: React.FC = () => {
  const [copiado, setCopiado] = useState(false)
  const [modalQrAberto, setModalQrAberto] = useState(false)

  const handleCopiarLink = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(APP_PUBLIC_URL)
      } else {
        // Fallback para navegadores legados
        const textArea = document.createElement('textarea')
        textArea.value = APP_PUBLIC_URL
        textArea.style.position = 'fixed'
        textArea.style.opacity = '0'
        document.body.appendChild(textArea)
        textArea.select()
        document.execCommand('copy')
        document.body.removeChild(textArea)
      }
      setCopiado(true)
      toast.success('Link copiado!', {
        description: 'Endereço oficial do AltGruas Control pronto para colar e enviar.',
      })
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  const handleCompartilhar = async () => {
    const dadosCompartilhamento = {
      title: 'AltGruas Control',
      text: 'Acesse o AltGruas Control — Gestão de frotas de gruas e elevadores de cremalheira:',
      url: APP_PUBLIC_URL,
    }

    if (navigator?.share) {
      try {
        await navigator.share(dadosCompartilhamento)
        toast.success('Compartilhamento aberto com sucesso!')
      } catch (err: any) {
        // Se usuário cancelou (AbortError), não exibir erro
        if (err?.name !== 'AbortError') {
          handleCopiarLink()
        }
      }
    } else {
      // Fallback em desktop ou sem suporte à Web Share API
      handleCopiarLink()
    }
  }

  const handleBaixarQrCode = () => {
    const svgElement = document.getElementById('qr-code-altgruas-svg')
    if (!svgElement) return

    try {
      const xml = new XMLSerializer().serializeToString(svgElement)
      const svg64 = btoa(unescape(encodeURIComponent(xml)))
      const image64 = `data:image/svg+xml;base64,${svg64}`

      const link = document.createElement('a')
      link.href = image64
      link.download = 'altgruas-control-qrcode.svg'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      toast.success('QR Code baixado em formato SVG!')
    } catch {
      toast.error('Erro ao baixar QR Code.')
    }
  }

  return (
    <>
      <Card className="border border-slate-200/80 bg-gradient-to-r from-slate-50 via-white to-[#002B49]/5 shadow-sm rounded-2xl overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Bloco explicativo com ícone */}
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#002B49]/10 text-[#002B49] flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5 text-[#EA6A1E]" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-[#002B49]">
                    Compartilhar o AltGruas Control
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Produção Oficial
                  </span>
                </div>
                <p className="text-xs text-slate-500 max-w-xl">
                  Envie este link para técnicos e construtoras. O acesso é exclusivo por contas
                  criadas pela AltGruas.
                </p>
              </div>
            </div>

            {/* Input com link e botões de ação */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              {/* Caixa com o link visível e clicável */}
              <div className="flex items-center bg-slate-100/90 hover:bg-slate-100 border border-slate-200/90 rounded-lg px-3 py-1.5 transition-colors max-w-full sm:max-w-xs">
                <a
                  href={APP_PUBLIC_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-slate-700 hover:text-[#002B49] truncate flex-1 flex items-center gap-1.5 mr-2"
                  title="Abrir aplicativo em nova aba"
                >
                  <span className="truncate">{APP_PUBLIC_URL}</span>
                  <ExternalLink className="w-3 h-3 shrink-0 text-slate-400 hover:text-[#002B49]" />
                </a>
              </div>

              {/* Botões de Ação */}
              <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleCopiarLink}
                  className="text-xs font-semibold border-slate-300 text-slate-700 hover:bg-slate-100 flex-1 sm:flex-initial"
                >
                  {copiado ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
                      Copiar link
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleCompartilhar}
                  className="text-xs font-semibold bg-[#EA6A1E] hover:bg-[#DD5D12] text-white flex-1 sm:flex-initial shadow-sm"
                >
                  <Smartphone className="w-3.5 h-3.5 mr-1.5" />
                  Compartilhar
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setModalQrAberto(true)}
                  className="text-xs font-semibold border-[#002B49]/30 text-[#002B49] hover:bg-[#002B49]/5 flex-1 sm:flex-initial"
                  title="Exibir QR Code para escanear ou imprimir"
                >
                  <QrCode className="w-3.5 h-3.5 mr-1.5 text-[#EA6A1E]" />
                  QR Code
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* MODAL DE QR CODE */}
      <Dialog open={modalQrAberto} onOpenChange={setModalQrAberto}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader className="text-center sm:text-center">
            <DialogTitle className="text-lg font-bold text-[#002B49] flex items-center justify-center gap-2">
              <QrCode className="w-5 h-5 text-[#EA6A1E]" />
              QR Code do AltGruas Control
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-1">
              Escaneie com a câmera do celular para abrir o app ou imprima para fixar em obras e
              oficinas.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center justify-center py-4 space-y-4">
            <div className="p-4 bg-white border-2 border-slate-200 rounded-2xl shadow-sm flex items-center justify-center">
              <div id="qr-code-altgruas-svg">
                <QRCodeSVG
                  value={APP_PUBLIC_URL}
                  size={220}
                  fgColor="#002B49"
                  bgColor="#FFFFFF"
                  includeMargin={true}
                />
              </div>
            </div>

            <div className="text-center space-y-1 w-full px-4">
              <p className="text-xs font-mono font-medium text-slate-700 break-all select-all bg-slate-50 p-2 rounded border border-slate-200">
                {APP_PUBLIC_URL}
              </p>
              <p className="text-[11px] text-slate-400">
                O acesso requer login com credenciais autorizadas pela AltGruas.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleBaixarQrCode}
              className="text-xs border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
              Baixar SVG
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopiarLink}
                className="text-xs"
              >
                <Copy className="w-3.5 h-3.5 mr-1.5" />
                Copiar link
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setModalQrAberto(false)}
                className="bg-[#002B49] hover:bg-[#072433] text-white text-xs font-semibold"
              >
                Concluir
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
