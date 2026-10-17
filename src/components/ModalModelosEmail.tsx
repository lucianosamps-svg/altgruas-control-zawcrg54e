import React, { useState } from 'react'
import {
  Mail,
  Copy,
  Check,
  ExternalLink,
  Code2,
  FileText,
  Eye,
  Info,
  Sparkles,
  ShieldCheck,
  Send,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { EMAIL_TEMPLATES, EmailTemplateItem } from '@/data/emailTemplatesData'

interface ModalModelosEmailProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ModalModelosEmail({ open, onOpenChange }: ModalModelosEmailProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<'signup' | 'reset' | 'invite'>(
    'signup',
  )
  const [modoVisualizacao, setModoVisualizacao] = useState<'preview' | 'html' | 'text'>('preview')
  const [copiadoCampo, setCopiadoCampo] = useState<string | null>(null)

  const templateAtual: EmailTemplateItem =
    EMAIL_TEMPLATES.find((t) => t.id === selectedTemplateId) || EMAIL_TEMPLATES[0]

  const copiarTexto = async (texto: string, label: string) => {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiadoCampo(label)
      toast.success(`${label} copiado para a área de transferência!`)
      setTimeout(() => setCopiadoCampo(null), 2500)
    } catch (err) {
      toast.error('Erro ao copiar texto.')
    }
  }

  // Gera HTML de preview preenchendo as variáveis Go de exemplo
  const htmlParaPreview = templateAtual.htmlContent
    .replace(/\{\{\s*if\s*\.Data\.nome\s*\}\}(.*?)\{\{\s*end\s*\}\}/gis, '$1')
    .replace(/\{\{\s*\.Data\.nome\s*\}\}/g, 'Carlos Mota (Técnico)')
    .replace(/\{\{\s*\.Email\s*\}\}/g, 'carlos.mota@altgruas.com.br')
    .replace(/\{\{\s*\.ConfirmationURL\s*\}\}/g, 'https://app.altgruas.com.br/#confirmacao-exemplo')
    .replace(/\{\{\s*\.Token\s*\}\}/g, '849201')
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden">
        {/* Cabeçalho */}
        <DialogHeader className="p-5 md:p-6 pb-4 bg-gradient-to-r from-[#0F4C5C] to-[#0A343F] text-white">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF8C42] flex items-center justify-center text-white shadow-md">
                <Mail className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div>
                <DialogTitle className="text-lg md:text-xl font-extrabold text-white flex items-center gap-2">
                  Modelos de E-mail — AltGruas Control
                  <Badge className="bg-[#FF8C42] text-white text-[10px] font-bold border-0">
                    Nível 1 Ativo
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-white/80 text-xs mt-0.5">
                  Templates com identidade visual oficial (#0F4C5C / #FF8C42) prontos para colar no
                  Supabase Auth.
                </DialogDescription>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open('https://supabase.com/dashboard/project/_/auth/templates', '_blank')
              }
              className="hidden sm:flex text-xs bg-white/10 hover:bg-white/20 text-white border-white/20 gap-1.5"
            >
              <span>Abrir Supabase Dashboard</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Button>
          </div>
        </DialogHeader>

        {/* Banner explicativo sobre confirmação de e-mail e nível 1 */}
        <div className="bg-amber-50/90 border-b border-amber-200/80 px-5 py-3 text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800">
                Confirmação de e-mail <strong>LIGADA</strong> (Nível 1: sem SMTP próprio)
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                O Supabase envia mensagens automáticas com o remetente oficial exibido como{' '}
                <strong className="text-[#0F4C5C]">"AltGruas Control"</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 self-end sm:self-auto shrink-0">
            <span className="font-mono bg-white px-2 py-1 rounded border border-amber-200 text-slate-700">
              Passo manual: Copiar &rarr; Colar na aba correspondente
            </span>
          </div>
        </div>

        {/* Bloco de Domínio Próprio Hostinger & Redirect URLs */}
        <div className="bg-emerald-50/90 border-b border-emerald-200/80 px-5 py-2.5 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[#FF8C42] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-emerald-900">
                Domínio Próprio Hostinger:{' '}
                <code className="text-[#0F4C5C] font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                  app.altgruas.com.br
                </code>
              </p>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                Para que confirmações e recuperações de senha funcionem neste endereço, adicione{' '}
                <code className="font-mono bg-white px-1 rounded border border-emerald-200">
                  https://app.altgruas.com.br/**
                </code>{' '}
                em <strong>Authentication &gt; URL Configuration &gt; Redirect URLs</strong> no
                Dashboard Supabase.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => copiarTexto('https://app.altgruas.com.br/**', 'Redirect URL')}
            className="h-7 text-[11px] border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-900 shrink-0 font-semibold gap-1"
          >
            <Copy className="w-3 h-3 text-emerald-700" />
            Copiar Redirect URL
          </Button>
        </div>

        {/* Seleção do Template */}
        <div className="p-4 md:px-6 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-700 mr-1">Selecione o Modelo:</span>
          {EMAIL_TEMPLATES.map((tmpl) => {
            const isSelected = tmpl.id === selectedTemplateId
            return (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => setSelectedTemplateId(tmpl.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#0F4C5C] text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{tmpl.nome}</span>
                {isSelected && <Sparkles className="w-3 h-3 text-[#FF8C42]" />}
              </button>
            )
          })}
        </div>

        {/* Painel com Informações e Código */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-4">
          {/* Card com Metadados do Template e Botões Rápidos */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 text-xs space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  {templateAtual.nome}
                  <Badge variant="outline" className="text-[10px] bg-white font-mono">
                    Aba Supabase: {templateAtual.abaSupabase}
                  </Badge>
                </h3>
                <p className="text-slate-500 text-[11px] mt-0.5">{templateAtual.descricao}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  onClick={() => copiarTexto(templateAtual.htmlContent, 'HTML do Template')}
                  className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs h-8"
                >
                  {copiadoCampo === 'HTML do Template' ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-300" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      Copiar HTML
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copiarTexto(templateAtual.assuntoSugerido, 'Assunto')}
                  className="text-xs h-8 border-slate-300"
                >
                  {copiadoCampo === 'Assunto' ? (
                    <>
                      <Check className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                      Assunto Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 mr-1 text-slate-500" />
                      Copiar Assunto
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Grid com Campos Obrigatórios */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-[11px]">
              <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 block font-semibold text-[10px] uppercase tracking-wider">
                    Assunto do E-mail (Subject)
                  </span>
                  <span className="font-bold text-slate-800">{templateAtual.assuntoSugerido}</span>
                </div>
                <button
                  onClick={() => copiarTexto(templateAtual.assuntoSugerido, 'Assunto')}
                  className="p-1 hover:bg-slate-100 rounded text-slate-500"
                  title="Copiar assunto"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-slate-400 block font-semibold text-[10px] uppercase tracking-wider">
                    Nome do Remetente (Sender Name)
                  </span>
                  <span className="font-bold text-[#0F4C5C]">
                    {templateAtual.remetenteSugerido}
                  </span>
                </div>
                <button
                  onClick={() => copiarTexto(templateAtual.remetenteSugerido, 'Nome do Remetente')}
                  className="p-1 hover:bg-slate-100 rounded text-slate-500"
                  title="Copiar remetente"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Abas de Modo: Pré-visualização / Código HTML / Versão Texto */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Tabs
                value={modoVisualizacao}
                onValueChange={(v: any) => setModoVisualizacao(v)}
                className="w-full"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-2">
                  <TabsList className="bg-slate-100 h-8">
                    <TabsTrigger value="preview" className="text-xs h-7 gap-1.5">
                      <Eye className="w-3.5 h-3.5" />
                      Visualização
                    </TabsTrigger>
                    <TabsTrigger value="html" className="text-xs h-7 gap-1.5">
                      <Code2 className="w-3.5 h-3.5" />
                      Código HTML Inline
                    </TabsTrigger>
                    <TabsTrigger value="text" className="text-xs h-7 gap-1.5">
                      <FileText className="w-3.5 h-3.5" />
                      Texto Puro (Fallback)
                    </TabsTrigger>
                  </TabsList>

                  <span className="text-[11px] text-slate-400">
                    Compatível com Gmail, Outlook, Apple Mail e Webmail
                  </span>
                </div>

                {/* Conteúdo Aba Visualização */}
                <TabsContent value="preview" className="mt-3">
                  <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-100 shadow-inner">
                    <div className="bg-slate-200/80 px-4 py-2 border-b border-slate-300/80 flex items-center justify-between text-[11px] text-slate-600">
                      <span>Preview simulado (dados de exemplo)</span>
                      <span className="font-mono text-[10px]">
                        De: AltGruas Control &lt;noreply@mail...&gt;
                      </span>
                    </div>
                    <div className="p-4 md:p-6 overflow-x-auto flex justify-center">
                      <iframe
                        title="Preview de E-mail"
                        srcDoc={htmlParaPreview}
                        className="w-full max-w-[620px] h-[520px] bg-white rounded-xl shadow border border-slate-200"
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* Conteúdo Aba Código HTML */}
                <TabsContent value="html" className="mt-3 space-y-2">
                  <div className="relative">
                    <pre className="p-4 bg-slate-900 text-slate-100 text-xs font-mono rounded-2xl overflow-x-auto max-h-[460px] leading-relaxed select-all">
                      {templateAtual.htmlContent}
                    </pre>
                    <Button
                      size="sm"
                      onClick={() => copiarTexto(templateAtual.htmlContent, 'Código HTML')}
                      className="absolute top-3 right-3 bg-[#FF8C42] hover:bg-[#E67831] text-white text-xs h-8"
                    >
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      Copiar Código
                    </Button>
                  </div>
                </TabsContent>

                {/* Conteúdo Aba Texto Puro */}
                <TabsContent value="text" className="mt-3 space-y-2">
                  <div className="relative">
                    <pre className="p-4 bg-slate-50 border border-slate-200 text-slate-800 text-xs font-mono rounded-2xl overflow-x-auto max-h-[460px] leading-relaxed whitespace-pre-wrap select-all">
                      {templateAtual.textContent}
                    </pre>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copiarTexto(templateAtual.textContent, 'Versão Texto')}
                      className="absolute top-3 right-3 bg-white text-xs h-8"
                    >
                      <Copy className="w-3.5 h-3.5 mr-1" />
                      Copiar Texto
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Guia Rápido de Instruções Passo a Passo */}
          <div className="p-4 rounded-xl bg-blue-50/80 border border-blue-200 text-blue-900 text-xs space-y-2">
            <p className="font-bold flex items-center gap-1.5 text-blue-950">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              Como aplicar no painel do Supabase:
            </p>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-blue-900/90 leading-relaxed ml-1">
              <li>
                Acesse o painel do Supabase em{' '}
                <a
                  href="https://supabase.com/dashboard/project/_/auth/templates"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline text-[#0F4C5C]"
                >
                  Authentication &gt; Email Templates
                </a>
                .
              </li>
              <li>
                Em <strong>Email Settings</strong>, defina o <strong>Sender Name</strong> como{' '}
                <code>AltGruas Control</code>.
              </li>
              <li>
                Abra a aba correspondente ao modelo desejado (ex:{' '}
                <code>{templateAtual.abaSupabase}</code>).
              </li>
              <li>
                Cole o <strong>Subject</strong> (Assunto) e o <strong>HTML</strong> fornecidos nos
                botões acima.
              </li>
              <li>
                Clique em <strong>Save changes</strong> no rodapé da página.
              </li>
              <li>
                Em <strong>Authentication &gt; URL Configuration &gt; Redirect URLs</strong>,
                adicione <code>https://app.altgruas.com.br/**</code> (mantendo também os endereços
                goskip.app).
              </li>
            </ol>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
