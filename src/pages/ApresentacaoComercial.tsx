import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Printer,
  Shield,
  ShieldCheck,
  CheckCircle2,
  QrCode,
  FileText,
  Phone,
  Mail,
  MessageCircle,
  Building2,
  Wrench,
  Layers,
  ArrowRight,
  HardHat,
  Clock,
  Sparkles,
  Lock,
  ExternalLink,
  ChevronRight,
  Check,
  BadgeAlert,
  ArrowLeft,
  Calendar,
  UserCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CONTATO_FIXO_ALTGRUAS } from '@/data/contatoAltGruasData'
import { PERFIS_SISTEMA } from '@/data/perfisPermissoesData'
import logoAltGruasControl from '@/assets/imagemgerada1792255941688-6ee2c.png'
import { TEXTO_DISCLAIMER_CONFORMIDADE } from '@/components/DisclaimerConformidade'

export default function ApresentacaoComercial() {
  const [apresentador, setApresentador] = useState('')
  const [clienteAlvo, setClienteAlvo] = useState('')
  const [dataApresentacao, setDataApresentacao] = useState(() => {
    const hoje = new Date()
    return hoje.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
  })

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="apresentacao-comercial-root min-h-screen bg-[#F0F0F0] text-[#1A1A1A] antialiased">
      {/* BARRA SUPERIOR FIXA FLUTUANTE (Modo visualização na tela; escondida no @media print) */}
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm px-4 md:px-8 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004A99] hover:text-[#003875] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao Sistema</span>
            </Link>
            <div className="hidden sm:flex items-center gap-2 border-l border-slate-200 pl-3">
              <span className="text-[11px] font-black uppercase text-[#F48024] tracking-wider">
                Exclusivo Administrador
              </span>
              <span className="text-xs text-slate-500 font-medium">
                · Apresentação Comercial Oficial
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 mr-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Versão 1.1 pronta para PDF</span>
            </div>
            <Button
              type="button"
              onClick={handlePrint}
              className="bg-[#004A99] hover:bg-[#003875] text-white font-black text-xs md:text-sm h-10 px-5 rounded-xl shadow-md flex items-center gap-2 transition-transform active:scale-95"
            >
              <Printer className="w-4 h-4 text-[#F48024]" />
              <span>Salvar como PDF / Imprimir</span>
            </Button>
          </div>
        </div>
      </header>

      {/* PAINEL DE PERSONALIZAÇÃO RÁPIDA (apenas na tela, escondido no print) */}
      <div className="no-print max-w-5xl mx-auto px-4 pt-6">
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider bg-[#F48024]/10 text-[#F48024] px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3 h-3" />
              Personalização Pré-Reunião
            </div>
            <p className="text-xs font-bold text-slate-800">
              Preencha os dados da reunião antes de gerar o PDF ou projetar na tela:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full md:w-auto">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Apresentado por
              </label>
              <input
                type="text"
                value={apresentador}
                onChange={(e) => setApresentador(e.target.value)}
                placeholder="Ex.: Eng. Carlos AltGruas"
                className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#004A99] bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Cliente / Construtora
              </label>
              <input
                type="text"
                value={clienteAlvo}
                onChange={(e) => setClienteAlvo(e.target.value)}
                placeholder="Ex.: Construtora Horizonte"
                className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#004A99] bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Data da Reunião
              </label>
              <input
                type="text"
                value={dataApresentacao}
                onChange={(e) => setDataApresentacao(e.target.value)}
                placeholder="Ex.: 24 de Outubro de 2026"
                className="w-full text-xs px-3 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#004A99] bg-slate-50"
              />
            </div>
          </div>
        </div>
      </div>

      {/* DOCUMENTO PRINCIPAL (Estruturado em blocos paginados para PDF) */}
      <main className="max-w-5xl mx-auto px-4 md:px-8 py-6 space-y-10 print:p-0 print:m-0 print:max-w-none print:space-y-8">
        {/* ========================================================================= */}
        {/* SEÇÃO 1: CAPA INSTITUCIONAL                                              */}
        {/* ========================================================================= */}
        <section className="print-page bg-white rounded-3xl border border-slate-200/90 shadow-lg overflow-hidden flex flex-col justify-between print:rounded-none print:shadow-none print:border-none print:min-h-[297mm]">
          {/* Header Superior da Capa */}
          <div className="bg-[#004A99] text-white p-8 md:p-12 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/3 translate-x-1/3 pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-[#002D5A] p-2 border-2 border-white/20 shadow-xl flex items-center justify-center shrink-0">
                  <img
                    src={logoAltGruasControl}
                    alt="Logo AltGruas Control"
                    className="w-full h-full object-contain rounded-xl select-none"
                  />
                </div>
                <div>
                  <span className="inline-block text-[11px] font-black tracking-widest uppercase bg-[#F48024] text-white px-3 py-1 rounded-full mb-1">
                    APRESENTAÇÃO COMERCIAL & TÉCNICA
                  </span>
                  <h1 className="text-3xl md:text-5xl font-black uppercase tracking-tight text-white leading-none">
                    ALTGRUAS CONTROL
                  </h1>
                  <span className="text-sm md:text-base font-bold text-white/80 block mt-1">
                    AltGruas Equipamentos & Fator 4
                  </span>
                </div>
              </div>

              <div className="shrink-0 bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-4 text-right md:min-w-[200px]">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#F48024] block">
                  Classificação
                </span>
                <span className="text-xs font-bold text-white block">Documento Comercial v1.1</span>
                <span className="text-[11px] text-white/70 block mt-1">
                  Diretrizes NR-18 &bull; NR-35 &bull; NeRo
                </span>
              </div>
            </div>
          </div>

          {/* Corpo da Capa */}
          <div className="p-8 md:p-12 space-y-8 flex-1 flex flex-col justify-center bg-gradient-to-b from-white via-slate-50/50 to-white">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 bg-[#004A99]/10 text-[#004A99] text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full">
                <ShieldCheck className="w-4 h-4 text-[#F48024]" />
                <span>Gestão Especializada & Rastreabilidade Técnica</span>
              </div>
              <h2 className="text-2xl md:text-4xl font-black uppercase text-[#1A1A1A] tracking-tight leading-tight">
                Gestão e Rastreabilidade de Gruas de Torre e Elevadores de Cremalheira
              </h2>
              <p className="text-sm md:text-base text-slate-600 font-medium leading-relaxed">
                Plataforma digital industrial com apoio à rastreabilidade e organização de controles
                conforme as diretrizes das Normas Regulamentadoras <strong>NR-18</strong> e{' '}
                <strong>NR-35</strong>, conectando canteiro de obras, engenharia, manutenção e
                segurança do trabalho em tempo real.
              </p>
            </div>

            {/* Metadados da Reunião / Apresentado Para */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-200">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                  Apresentado por
                </span>
                <p className="text-sm font-bold text-[#1A1A1A]">
                  {apresentador.trim() || 'Equipe Comercial AltGruas'}
                </p>
                <span className="text-[11px] text-slate-500 block">AltGruas &bull; Fator 4</span>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                  Apresentado para
                </span>
                <p className="text-sm font-bold text-[#004A99]">
                  {clienteAlvo.trim() || 'Diretoria / Gestão de Obras'}
                </p>
                <span className="text-[11px] text-slate-500 block">Cliente / Construtora</span>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                  Data da Sessão
                </span>
                <p className="text-sm font-bold text-[#1A1A1A]">{dataApresentacao}</p>
                <span className="text-[11px] text-slate-500 block">Fase Piloto Oficial</span>
              </div>
            </div>

            {/* Disclaimer Regulatório NeRo (Obrigatório em todas as peças) */}
            <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
              <BadgeAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 leading-relaxed font-medium">
                <strong className="font-extrabold uppercase text-amber-900 block mb-0.5">
                  Princípio Regulatório NeRo — Transparência & Governança:
                </strong>
                {TEXTO_DISCLAIMER_CONFORMIDADE} O AltGruas Control é ferramenta de governança e
                rastreabilidade documental que não aprova operações de forma autônoma.
              </div>
            </div>
          </div>

          {/* Rodapé da Capa */}
          <div className="bg-slate-100 border-t border-slate-200 px-8 py-4 flex flex-wrap items-center justify-between text-xs text-slate-600 font-semibold gap-2">
            <span>AltGruas Control &bull; Solução Industrial para Elevação Pesada</span>
            <span>app.altgruas.com.br &bull; suporte@altgruas.com.br</span>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SEÇÃO 2: O PROBLEMA DO MERCADO                                           */}
        {/* ========================================================================= */}
        <section className="print-page bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 md:p-10 space-y-6 print:rounded-none print:shadow-none print:border-none">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-rose-100 text-rose-800 text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
              <span>01 &bull; O CENÁRIO REAL NO BRASIL</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-[#1A1A1A]">
              O PROBLEMA: RISCO JURÍDICO, OPERACIONAL E DISPERSÃO DOCUMENTAL
            </h2>
            <p className="text-xs md:text-sm text-slate-600 font-medium max-w-3xl leading-relaxed">
              Equipamentos de grande porte em canteiro (gruas e elevadores cremalheira) exigem rigor
              absoluto de conformidade. No dia a dia das obras, a gestão frequentemente enfrenta
              gargalos críticos:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border border-slate-200 rounded-2xl bg-slate-50/60 p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm uppercase text-[#1A1A1A]">
                Histórico Disperso em Papel & Pastas Físicas
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Livros de ordem rasgados, folhas de checklist perdidas pela chuva ou poeira da obra
                e fichas incompletas que deixam a construtora vulnerável em fiscalizações do
                Ministério do Trabalho ou perícias judiciais.
              </p>
            </Card>

            <Card className="border border-slate-200 rounded-2xl bg-slate-50/60 p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm uppercase text-[#1A1A1A]">
                Vencimentos Críticos Esquecidos
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Laudos de ancoragem vencidos, calibração de instrumentos expirada, ART sem renovação
                na subida de torre (ascensão/telescopagem) e falta de alerta automático de
                preventivas periódicas.
              </p>
            </Card>

            <Card className="border border-slate-200 rounded-2xl bg-slate-50/60 p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm uppercase text-[#1A1A1A]">
                Frota Sem Rastreio Centralizado
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Diretoria e gerência de obras não têm visão consolidada de quais equipamentos estão
                em quais canteiros, quem operou, quantas horas trabalharam e qual o histórico de
                intervenções mecânicas/elétricas de cada máquina.
              </p>
            </Card>

            <Card className="border border-slate-200 rounded-2xl bg-slate-50/60 p-5 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm uppercase text-[#1A1A1A]">
                Responsabilidade Difusa (Construtora vs. Locadora vs. Prestadora)
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Em caso de quebra ou incidente, há jogo de empurra entre quem fez a manutenção, quem
                liberou a máquina e quem operou. Não havia trilha de auditoria digital com GPS,
                fotos e cadeia de assinaturas técnicas.
              </p>
            </Card>
          </div>

          <div className="bg-[#004A99] text-white p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-[#F48024] tracking-wider">
                A RESPOSTA ALTGRUAS CONTROL
              </span>
              <p className="text-sm font-bold">
                Substituição definitiva de papel por rastreabilidade digital imutável com QR Code
                físico na máquina.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2 text-xs font-bold bg-white/10 px-3 py-2 rounded-xl">
              <CheckCircle2 className="w-4 h-4 text-[#F48024]" />
              <span>NR-18 &bull; NR-35 &bull; POP NeRo</span>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SEÇÃO 3: A SOLUÇÃO POR PERFIL (9 PERFIS DO ECOSSISTEMA)                  */}
        {/* ========================================================================= */}
        <section className="print-page bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 md:p-10 space-y-6 print:rounded-none print:shadow-none print:border-none">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-[#004A99]/10 text-[#004A99] text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
              <span>02 &bull; ECOSSISTEMA INTEGRADO</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-[#1A1A1A]">
              A SOLUÇÃO: MATRIZ DE 9 PERFIS & FLUXO DE CAMPO EM TEMPO REAL
            </h2>
            <p className="text-xs md:text-sm text-slate-600 font-medium max-w-3xl leading-relaxed">
              Cada colaborador tem exatamente a visão e o poder de ação condizentes com sua função.
              O fluxo de atendimento é à prova de fraudes:{' '}
              <strong className="text-[#004A99]">
                Técnico faz Check-in com GPS no canteiro &rarr; Preenche checklist obrigatório com
                fotos &rarr; Check-out gera relatório automático e notifica a construtora.
              </strong>
            </p>
          </div>

          {/* Destaque do Fluxo Real de Atendimento */}
          <div className="bg-gradient-to-r from-[#004A99] to-[#002D5A] text-white p-5 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-white/10 p-3.5 rounded-xl border border-white/15 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#F48024] block">
                PASSO 1 &bull; CHEGADA NA OBRA
              </span>
              <p className="font-bold text-sm">Check-in com Geolocalização (GPS)</p>
              <p className="text-white/80 text-[11px]">
                O técnico registra a entrada pelo celular com coordenadas de GPS, garantindo
                presença física diante do equipamento.
              </p>
            </div>

            <div className="bg-white/10 p-3.5 rounded-xl border border-white/15 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#F48024] block">
                PASSO 2 &bull; EXECUÇÃO TÉCNICA
              </span>
              <p className="font-bold text-sm">Checklist Padronizado + Fotos</p>
              <p className="text-white/80 text-[11px]">
                Aplicação do POP NeRo (revisado), teste de freio, limites, sensores e registro
                fotográfico com carimbo de data/hora.
              </p>
            </div>

            <div className="bg-white/10 p-3.5 rounded-xl border border-white/15 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#F48024] block">
                PASSO 3 &bull; CONCLUSÃO IMEDIATA
              </span>
              <p className="font-bold text-sm">Check-out & Relatório em PDF</p>
              <p className="text-white/80 text-[11px]">
                Geração do relatório técnico consolidado enviado na hora para a construtora e
                incorporado à linha do tempo da máquina.
              </p>
            </div>
          </div>

          {/* Tabela Comparativa dos 9 Perfis */}
          <div className="space-y-4">
            <h3 className="text-sm font-black uppercase text-[#1A1A1A] tracking-wider flex items-center gap-2">
              <HardHat className="w-4 h-4 text-[#F48024]" />
              <span>Os 9 Perfis do Sistema (3 Lado AltGruas + 6 Lado Cliente)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Lado AltGruas (3 Perfis) */}
              <div className="space-y-2.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#004A99] block px-1">
                  LADO ALTGRUAS (OPERAÇÃO & MANUTENÇÃO)
                </span>
                {PERFIS_SISTEMA.filter((p) => p.lado === 'altgruas').map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl border border-[#004A99]/20 bg-[#004A99]/5 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-[#004A99]">
                        #{p.numero}. {p.nome}
                      </span>
                      <Badge className="bg-[#004A99] text-white text-[9px] uppercase font-bold">
                        AltGruas
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {p.descricao}
                    </p>
                  </div>
                ))}
              </div>

              {/* Lado Cliente (6 Perfis) */}
              <div className="space-y-2.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#F48024] block px-1">
                  LADO CLIENTE (CONSTRUTORA / LOCATÁRIA)
                </span>
                {PERFIS_SISTEMA.filter((p) => p.lado === 'cliente').map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-[#1A1A1A]">
                        #{p.numero}. {p.nome}
                      </span>
                      <Badge className="bg-slate-100 text-slate-700 border border-slate-300 text-[9px] uppercase font-bold">
                        Cliente
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      {p.descricao}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SEÇÃO 4: RASTREABILIDADE QR & CADEIA DE ASSINATURA NR 18/35               */}
        {/* ========================================================================= */}
        <section className="print-page bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 md:p-10 space-y-6 print:rounded-none print:shadow-none print:border-none">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Bloco Rastreabilidade QR */}
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 bg-[#F48024]/10 text-[#F48024] text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                <QrCode className="w-3.5 h-3.5" />
                <span>03 &bull; TAG FÍSICA NO EQUIPAMENTO</span>
              </div>
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight text-[#1A1A1A]">
                RASTREABILIDADE QR DIRETO NO CANTEIRO
              </h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Cada grua ou cremalheira recebe uma etiqueta de alumínio anodizado/vinil de alta
                resistência com QR Code vinculado à URL pública e segura:
              </p>

              <div className="p-4 rounded-2xl bg-slate-900 text-white font-mono text-xs flex items-center justify-between">
                <span>app.altgruas.com.br/e/{'{código}'}</span>
                <span className="text-[10px] text-[#F48024] uppercase font-bold font-sans">
                  Acesso Instantâneo
                </span>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-[#1A1A1A] block">
                  Linha do Tempo Completa Disponível à Fiscalização:
                </span>
                <ul className="text-xs text-slate-600 space-y-1.5 font-medium">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Montagem inicial e relatórios de ancoragem</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Ascensões e telescopagens com ART vinculada</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Manutenções preventivas, corretivas e lubrificações</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Inspeções não destrutivas, testes de carga e laudo pericial</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Certificados de acessórios de içamento (cabos, manilhas, cintas)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Projetos mecânicos e elétricos do fabricante</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Bloco Cadeia de Assinatura NR 18/35 */}
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 bg-[#004A99]/10 text-[#004A99] text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
                <UserCheck className="w-3.5 h-3.5 text-[#004A99]" />
                <span>04 &bull; GOVERNANÇA JURÍDICA</span>
              </div>
              <h2 className="text-xl md:text-2xl font-black uppercase tracking-tight text-[#1A1A1A]">
                CADEIA DE ASSINATURA NR 18/35
              </h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Nenhum serviço relevante fica "sem dono". O AltGruas Control implementa uma cadeia
                formal de 4 etapas sucessivas com rastro de data, hora e IP:
              </p>

              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#004A99] text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <strong className="text-xs font-bold text-[#1A1A1A] block">
                      Técnico em Campo Cria o Registro
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      Executa a intervenção, preenche o checklist e anexa fotos no local.
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#F48024] text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <strong className="text-xs font-bold text-[#1A1A1A] block">
                      Engenheiro do Cliente Valida e Assina
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      Atua como Responsável Técnico (PLH), revisa os apontamentos e homologa.
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <div>
                    <strong className="text-xs font-bold text-[#1A1A1A] block">
                      Técnico de Segurança (TST) Acompanha
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      Audita conformidade de canteiro, EPIs, isolamento e registra desvios.
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-700 text-white text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                    4
                  </span>
                  <div>
                    <strong className="text-xs font-bold text-[#1A1A1A] block">
                      Mestre de Obra Assina Recebimento
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      Formaliza que a equipe de obra recebeu o equipamento liberado para trabalho.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SEÇÃO 5: POLÍTICA DE ACESSO (VERSÃO 1.1 OFICIAL)                         */}
        {/* ========================================================================= */}
        <section className="print-page bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 md:p-10 space-y-6 print:rounded-none print:shadow-none print:border-none">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-[#004A99]/10 text-[#004A99] text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
              <span>05 &bull; DIRETRIZES CONTRATUAIS</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-[#1A1A1A]">
              POLÍTICA DE ACESSO & GOVERNANÇA (VERSÃO 1.1)
            </h2>
            <p className="text-xs md:text-sm text-slate-600 font-medium max-w-3xl leading-relaxed">
              Regras comerciais e de custódia documental transparentes, acordadas entre AltGruas e
              Fator 4 (vigência atualizada com consulta permanente):
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 space-y-2">
              <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider block">
                CLIENTES BASE & NERO
              </span>
              <h3 className="font-black text-sm text-[#1A1A1A]">Acesso Gratuito Sem Limite</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Clientes com contrato ativo com a AltGruas ou Fator 4, e contratantes de qualquer
                pacote NeRo usam gratuitamente, sem limite de equipamentos cadastrados.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/60 space-y-2">
              <span className="text-[10px] font-black uppercase text-blue-800 tracking-wider block">
                PERÍODO DE DEMONSTRAÇÃO
              </span>
              <h3 className="font-black text-sm text-[#1A1A1A]">30 Dias / 1 Equipamento</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Não clientes testam a solução com 1 equipamento durante 30 dias corridos com acesso
                a checklists, inspeções e geração de relatórios técnicos.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-[#F48024]/30 bg-[#F48024]/5 space-y-2">
              <span className="text-[10px] font-black uppercase text-[#F48024] tracking-wider block">
                FIM DO TRIAL &bull; OPÇÃO C
              </span>
              <h3 className="font-black text-sm text-[#1A1A1A]">Consulta Permanente</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Ao fim dos 30 dias, a conta vira consulta permanente com aviso de conversão. Exporta
                PDF/planilha normalmente, mas não cria novos registros.
              </p>
            </div>
          </div>

          {/* Regras Detalhadas da Versão 1.1 */}
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-3">
            <h4 className="text-xs font-black uppercase text-[#1A1A1A] tracking-wider">
              Regras Contratuais Oficiais (Versão 1.1):
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-700 font-medium">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Retomada de registros:</strong> Retomar a criação de registros exige virar
                  cliente ativo (contrato/NeRo) ou assinar o plano.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Sem suspensão automática:</strong> A conta não expira nem apaga dados.
                  Suspensão ocorre unicamente por inadimplência formal.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Acúmulo de perfis:</strong> Um cliente pode acumular condições comerciais;
                  prevalece sempre a condição mais ampla e vantajosa.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Preservação integral:</strong> A conversão comercial para cliente preserva
                  100% do histórico, checklists, laudos e fotos da fase de teste.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SEÇÃO 6: TABELA DE PREÇOS (OFICIAL — 26/10/2026)                          */}
        {/* ========================================================================= */}
        <section className="print-page bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 md:p-10 space-y-6 print:rounded-none print:shadow-none print:border-none">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-[#F48024]/10 text-[#F48024] text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
              <span>06 &bull; MODELO COMERCIAL</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-[#1A1A1A]">
              TABELA DE PREÇOS &bull; LICENÇA POR FAIXA DE FROTA
            </h2>
            <p className="text-xs md:text-sm text-slate-600 font-medium max-w-3xl leading-relaxed">
              A licença é definida pela quantidade de equipamentos da frota. Cobrança{' '}
              <strong>mensal por boleto ou PIX</strong>, com <strong>contrato de 12 meses</strong> e
              setup único de implantação:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Faixa 1 — START */}
            <Card className="border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 hover:border-[#004A99] transition-colors">
              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  FROTA START
                </span>
                <h3 className="text-base font-black text-[#1A1A1A]">1 a 5 equipamentos</h3>
                <div className="py-2">
                  <span className="text-2xl font-black text-[#004A99]">R$ 590</span>
                  <span className="text-xs text-slate-500 font-bold"> / mês</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Construtoras e locadoras com frota pequena, que precisam do prontuário digital
                  completo desde a primeira obra.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                Até 5 equipamentos ativos
              </div>
            </Card>

            {/* Faixa 2 — PRO */}
            <Card className="border-2 border-[#004A99] rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-sm relative">
              <div className="space-y-2">
                <span className="inline-block text-[9px] font-black uppercase tracking-wider bg-[#004A99] text-white px-2 py-0.5 rounded-full mb-1">
                  MAIS POPULAR
                </span>
                <h3 className="text-base font-black text-[#1A1A1A]">6 a 15 equipamentos</h3>
                <div className="py-2">
                  <span className="text-2xl font-black text-[#004A99]">R$ 1.290</span>
                  <span className="text-xs text-slate-500 font-bold"> / mês</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Para construtoras de médio porte e empreendimentos verticais com várias obras
                  simultâneas.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 text-[11px] text-[#004A99] font-bold">
                R$ 86 a R$ 215 por equipamento
              </div>
            </Card>

            {/* Faixa 3 — ENTERPRISE */}
            <Card className="border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 hover:border-[#004A99] transition-colors">
              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  FROTA ENTERPRISE
                </span>
                <h3 className="text-base font-black text-[#1A1A1A]">16 a 40 equipamentos</h3>
                <div className="py-2">
                  <span className="text-2xl font-black text-[#004A99]">R$ 2.190</span>
                  <span className="text-xs text-slate-500 font-bold"> / mês</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Operação de grande volume, com suporte dedicado e relatórios consolidados de
                  frota.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                R$ 55 a R$ 137 por equipamento &bull; 40+ sob consulta
              </div>
            </Card>

            {/* Faixa 4 — Setup e marca própria */}
            <Card className="border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 bg-slate-50/60">
              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#F48024] block">
                  IMPLANTAÇÃO E MARCA
                </span>
                <h3 className="text-base font-black text-[#1A1A1A]">Setup único</h3>
                <div className="py-2">
                  <span className="text-2xl font-black text-[#1A1A1A]">R$ 2.900</span>
                  <span className="text-xs text-slate-500 font-bold"> uma vez</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Cadastro da frota, configuração e treinamento da equipe. Marca própria no portal é
                  opcional: <strong>+R$ 490</strong> (Start), <strong>+R$ 890</strong> (Pro) ou{' '}
                  <strong>+R$ 1.290</strong> (Enterprise) por mês.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-200 text-[11px] font-bold text-[#F48024]">
                Não devolvido em rescisão antecipada
              </div>
            </Card>
          </div>

          {/* Comparativo com Clientes Base/NeRo e Notas de Piloto */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                  CONDIÇÃO ESPECIAL ALTGRUAS / FATOR 4
                </span>
                <p className="text-sm font-black text-emerald-950">
                  Clientes da Base e Contratantes NeRo
                </p>
                <p className="text-xs text-emerald-900 font-medium">
                  Uso 100% gratuito sem limite de máquinas cadastradas.
                </p>
              </div>
              <span className="text-xl font-black text-emerald-700 bg-white px-3 py-1.5 rounded-xl border border-emerald-300">
                GRÁTIS
              </span>
            </div>

            <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-800">
                VIGÊNCIA MÍNIMA E FORMA DE PAGAMENTO
              </span>
              <p className="text-xs font-bold text-amber-950">
                Cobrança mensal por boleto ou PIX &bull; Contrato de 12 meses
              </p>
              <p className="text-[11px] text-amber-900 leading-relaxed font-medium">
                O contrato tem <strong>prazo mínimo de 12 meses</strong>, com cobrança mensal em{' '}
                <strong>boleto ou PIX</strong> — sem travas de cartão de crédito no canteiro. A
                rescisão antecipada é <strong>sem multa</strong>, mediante{' '}
                <strong>aviso prévio de 30 dias</strong>, e o{' '}
                <strong>setup de implantação não é devolvido</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* SEÇÃO 7: CONTATOS ALTGRUAS & PRÓXIMOS PASSOS                             */}
        {/* ========================================================================= */}
        <section className="print-page bg-white rounded-3xl border border-slate-200/90 shadow-md p-6 md:p-10 space-y-8 print:rounded-none print:shadow-none print:border-none">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-[#004A99]/10 text-[#004A99] text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full">
              <span>07 &bull; CANAIS OFICIAIS</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-[#1A1A1A]">
              CONTATOS ALTGRUAS & PRÓXIMOS PASSOS
            </h2>
            <p className="text-xs md:text-sm text-slate-600 font-medium max-w-3xl leading-relaxed">
              Inicie seu piloto ou tire dúvidas diretamente com nossa coordenação técnica e plantão
              especializado:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-[#004A99]/10 text-[#004A99] flex items-center justify-center font-bold">
                <Phone className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                Telefone & Plantão 24h
              </span>
              <p className="text-sm font-black text-[#1A1A1A]">
                {CONTATO_FIXO_ALTGRUAS.telefoneFormatado}
              </p>
              <p className="text-[11px] text-slate-500 font-medium">
                Emergências e agendamento de vistorias técnicas.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <MessageCircle className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                WhatsApp Oficial
              </span>
              <p className="text-sm font-black text-emerald-800">
                {CONTATO_FIXO_ALTGRUAS.whatsappFormatado}
              </p>
              <p className="text-[11px] text-slate-500 font-medium">
                Atendimento rápido para gestores e mestres de obra.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2">
              <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Mail className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                E-mail Institucional
              </span>
              <p className="text-sm font-black text-[#004A99]">{CONTATO_FIXO_ALTGRUAS.email}</p>
              <p className="text-[11px] text-slate-500 font-medium">
                Envio de propostas comerciais e cadastro de frotas.
              </p>
            </div>
          </div>

          {/* Espaço de Próximos Passos & Observações da Reunião (Ideal para anotações em reuniões e no PDF gerado) */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-black uppercase text-[#1A1A1A] tracking-wider flex items-center justify-between">
              <span>PRÓXIMOS PASSOS / OBSERVAÇÕES ACORDADAS NA REUNIÃO:</span>
              <span className="text-[10px] text-slate-400 font-normal">
                Preencha na reunião ou anote manualmente no impresso
              </span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white min-h-[110px] space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  1. Equipamentos e Canteiros Alvo da Fase Piloto:
                </span>
                <p className="text-xs text-slate-400 italic">
                  [ Espaço para registrar os números de série, marcas e obras selecionadas para os
                  primeiros 30 dias de teste ]
                </p>
              </div>

              <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white min-h-[110px] space-y-2">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  2. Prazos e Responsáveis de Ambas as Partes:
                </span>
                <p className="text-xs text-slate-400 italic">
                  [ Espaço para cadastrar o Representante Legal, Engenheiro PLH da construtora e
                  técnico AltGruas designado ]
                </p>
              </div>
            </div>
          </div>

          {/* Assinaturas Formais na Apresentação */}
          <div className="pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-8 text-center">
            <div className="space-y-2">
              <div className="border-b border-slate-400/80 w-3/4 mx-auto h-8" />
              <p className="text-xs font-bold text-[#1A1A1A]">Pela AltGruas / Fator 4</p>
              <p className="text-[11px] text-slate-500">
                {apresentador.trim() || 'Coordenação Comercial & Técnica AltGruas'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="border-b border-slate-400/80 w-3/4 mx-auto h-8" />
              <p className="text-xs font-bold text-[#1A1A1A]">Pela Construtora / Cliente</p>
              <p className="text-[11px] text-slate-500">
                {clienteAlvo.trim() || 'Representante Legal / Engenheiro Responsável'}
              </p>
            </div>
          </div>

          {/* Rodapé com Disclaimer Regulatório Oficial */}
          <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-500 text-center leading-relaxed">
            <strong className="text-slate-700">Aviso Regulatório Obrigatório: </strong>
            {TEXTO_DISCLAIMER_CONFORMIDADE}
          </div>
        </section>
      </main>

      {/* ESTILOS ESPECÍFICOS DE IMPRESSÃO / PDF (@media print) */}
      <style>{`
        @media print {
          /* Esconder cabeçalhos do navegador e elementos auxiliares da tela */
          .no-print, header.no-print, nav, aside {
            display: none !important;
          }

          body, html {
            background-color: #FFFFFF !important;
            color: #1A1A1A !important;
            font-size: 11pt !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .apresentacao-comercial-root {
            background: #FFFFFF !important;
            min-height: auto !important;
            padding: 0 !important;
          }

          /* Cada seção como bloco limpo de página, evitando quebras acidentais */
          .print-page {
            page-break-after: always;
            break-after: page;
            page-break-inside: avoid;
            break-inside: avoid;
            border: 1px solid #E2E8F0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            margin-bottom: 24px !important;
            padding: 24px !important;
            background: #FFFFFF !important;
          }

          .print-page:last-child {
            page-break-after: auto;
            break-after: auto;
          }

          /* Forçar cores de fundo da identidade visual */
          .bg-\\[\\#004A99\\] {
            background-color: #004A99 !important;
            color: #FFFFFF !important;
          }

          .bg-\\[\\#F48024\\] {
            background-color: #F48024 !important;
            color: #FFFFFF !important;
          }

          /* Evitar quebras no meio de cards e tabelas */
          .card, [class*="rounded-2xl"], [class*="rounded-3xl"] {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          /* Links limpos sem URL impressa ao lado */
          a[href]:after {
            content: "" !important;
          }
        }
      `}</style>
    </div>
  )
}
