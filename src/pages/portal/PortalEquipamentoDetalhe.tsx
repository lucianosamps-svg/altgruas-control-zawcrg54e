import React, { useState, useEffect, useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Wrench,
  Building2,
  Calendar,
  Clock,
  FileText,
  Camera,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  Eye,
  Download,
  ExternalLink,
  Layers,
  Sparkles,
  QrCode,
} from 'lucide-react'
import { QRCodeSVG } from '@/components/QRCodeSVG'
import { DialogDescription } from '@/components/ui/dialog'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/hooks/use-auth'
import { AcessoNegado } from '@/components/AcessoNegado'
import { carregarModelosEquipamento } from '@/services/modeloEquipamentoService'
import type { ModeloEquipamento } from '@/types/modeloEquipamento'
import { BlocoMateriaisNecessarios } from '@/components/modelos/BlocoMateriaisNecessarios'
import { Badge } from '@/components/ui/badge'
import { BadgeProprietarioEquipamento } from '@/components/BadgeProprietarioEquipamento'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function PortalEquipamentoDetalhe() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    getEquipamentoById,
    getObraById,
    getEventosByEquipamento,
    getDocumentosByEquipamento,
    getFotosByEquipamento,
    alertasAtivos,
  } = useApp()
  const {
    profile,
    canSolicitarAtendimento,
    canSolicitarServico,
    canSolicitarCotacao,
    canAcessarModulo,
  } = useAuth()
  const podeSolicitarServico = canSolicitarAtendimento || canSolicitarServico

  const equipamento = getEquipamentoById(id || '')
  const obra = equipamento ? getObraById(equipamento.obraId) : undefined

  // Empresa vinculada ao perfil logado (construtora/cliente)
  const empresaId = profile?.clienteId || profile?.construtoraId

  // Validação: o equipamento precisa pertencer à construtora do usuário
  // (alocado em obra da construtora OU de propriedade da construtora).
  const pertenceAEstaConstrutora = useMemo(() => {
    if (!empresaId) return false
    if (!equipamento) return false
    // 1. Se é proprietária do equipamento
    if (equipamento.proprietarioClienteId === empresaId) return true
    // 2. Se está alocado em obra da construtora
    if (obra) {
      return obra.construtoraId === empresaId || obra.clienteId === empresaId
    }
    return false
  }, [empresaId, equipamento, obra])

  const eventos = getEventosByEquipamento(id || '')
  const documentos = getDocumentosByEquipamento(id || '')
  const fotos = getFotosByEquipamento(id || '')

  // Alertas deste equipamento
  const alertasDoEquipamento = useMemo(() => {
    return alertasAtivos.filter((a) => a.equipamentoId === id)
  }, [alertasAtivos, id])

  // Lightbox de foto
  const [fotoSelecionada, setFotoSelecionada] = useState<{
    url: string
    legenda?: string
    dataHora: string
    local: string
    latitude: number
    longitude: number
    eventoTitulo: string
  } | null>(null)

  // Estado para visualização do QR Code do equipamento
  const [modalQrOpen, setModalQrOpen] = useState(false)

  // Modelo de Equipamento vinculado hidratado
  const [modeloVinculado, setModeloVinculado] = useState<ModeloEquipamento | null>(null)

  useEffect(() => {
    if (equipamento) {
      carregarModelosEquipamento().then((mods) => {
        const encontrado =
          (equipamento.modeloId && mods.find((m) => m.id === equipamento.modeloId)) ||
          mods.find(
            (m) =>
              m.modeloComercial.toLowerCase() === equipamento.modelo.toLowerCase() ||
              (m.fabricante.toLowerCase() === equipamento.fabricante.toLowerCase() &&
                equipamento.modelo.toLowerCase().includes(m.modeloComercial.toLowerCase())),
          ) ||
          null
        setModeloVinculado(encontrado)
      })
    }
  }, [equipamento])

  if (!equipamento) {
    return (
      <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm max-w-xl mx-auto space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-800">Equipamento não localizado</h3>
        <p className="text-xs text-slate-500">
          O equipamento solicitado não foi encontrado no sistema.
        </p>
        <Button asChild variant="outline" size="sm" className="text-xs">
          <Link to="/portal/equipamentos">
            <ChevronLeft className="w-4 h-4 mr-1" /> Voltar aos Equipamentos
          </Link>
        </Button>
      </div>
    )
  }

  // Bloqueio estrito de acesso para link direto ou QR: renderiza AcessoNegado
  if (!pertenceAEstaConstrutora) {
    return (
      <AcessoNegado
        moduloNome="Ficha do Equipamento"
        mensagem="Este equipamento não pertence nem está alocado nas obras vinculadas à sua construtora."
      />
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* NAVEGAÇÃO TOPO */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-xs font-semibold text-slate-600 hover:text-[#0F4C5C] self-start"
        >
          <Link to="/portal/equipamentos">
            <ChevronLeft className="w-4 h-4 mr-1" /> Voltar para Meus Equipamentos
          </Link>
        </Button>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-bold text-xs gap-1">
            <Eye className="w-3.5 h-3.5" /> Modo Consulta · Construtora
          </Badge>

          {/* Consulta do QR Code do equipamento pelo cliente */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setModalQrOpen(true)}
            className="border-[#002B49] text-[#002B49] hover:bg-[#002B49] hover:text-white font-bold text-xs h-8 shadow-sm flex items-center gap-1.5 transition-colors"
            title="Visualizar QR Code de rastreabilidade deste equipamento"
          >
            <QrCode className="w-3.5 h-3.5 text-[#EA6A1E]" />
            <span>Ver QR Code</span>
          </Button>

          {podeSolicitarServico && (
            <Button
              asChild
              size="sm"
              className="bg-[#FF8C42] hover:bg-[#E6782E] text-white font-bold text-xs h-8 shadow-sm"
            >
              <Link to="/portal/solicitacoes">
                <Wrench className="w-3.5 h-3.5 mr-1.5" /> Solicitar Serviço
              </Link>
            </Button>
          )}

          {canSolicitarCotacao && (
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-orange-300 text-orange-800 hover:bg-orange-50 font-bold text-xs h-8 shadow-sm"
            >
              <Link to="/portal/solicitacoes?tipo=orcamento">
                <Sparkles className="w-3.5 h-3.5 mr-1.5 text-[#FF8C42]" /> Solicitar Cotação
              </Link>
            </Button>
          )}

          {canAcessarModulo('Relatórios NR 18/35') && (
            <Button
              asChild
              size="sm"
              className="bg-[#0F4C5C] hover:bg-[#0C3E4B] text-white font-bold text-xs h-8 shadow-sm"
            >
              <Link to="/portal/relatorios">
                <FileText className="w-3.5 h-3.5 mr-1.5" /> Relatório Técnico PDF
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* CABEÇALHO DO EQUIPAMENTO */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                SÉRIE: {equipamento.numeroSerie}
              </span>
              <Badge
                className={`text-xs font-bold ${
                  equipamento.status === 'em_obra'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : equipamento.status === 'em_manutencao'
                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                      : 'bg-slate-100 text-slate-700'
                }`}
              >
                {equipamento.status.replace('_', ' ')}
              </Badge>
              {/* Badge destacado de identificação do dono/proprietário do equipamento */}
              <BadgeProprietarioEquipamento
                tipo={equipamento.proprietarioTipo}
                nome={equipamento.proprietarioNome}
                tamanho="md"
              />
            </div>

            <h1 className="text-2xl md:text-3xl font-black text-[#0F4C5C] tracking-tight">
              {equipamento.fabricante} {equipamento.modelo}
            </h1>
            <p className="text-xs md:text-sm text-slate-500 capitalize">
              {equipamento.tipo.replace(/_/g, ' ')} · Fabricado em {equipamento.anoFabricacao}
            </p>
          </div>

          <div className="flex items-stretch gap-3">
            {/* Bloco QR em miniatura clicável para consulta da construtora */}
            <button
              type="button"
              onClick={() => setModalQrOpen(true)}
              className="bg-white hover:bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-1.5 text-center transition-all group flex flex-col items-center justify-center shrink-0"
              title="Clique para ampliar o QR Code de rastreabilidade"
            >
              <QRCodeSVG
                value={`https://app.altgruas.com.br/e/${encodeURIComponent(equipamento.numeroSerie)}`}
                size={54}
                fgColor="#002B49"
                bgColor="#FFFFFF"
              />
              <span className="text-[10px] font-bold text-[#002B49] group-hover:text-[#EA6A1E] flex items-center gap-1">
                <QrCode className="w-3 h-3" /> Ver QR
              </span>
            </button>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1 text-xs">
              <span className="text-slate-400 block text-[11px] font-semibold uppercase">
                Horímetro Atual
              </span>
              <div className="flex items-baseline gap-1 text-xl font-extrabold text-[#0F4C5C]">
                <span>{equipamento.horasUso}</span>
                <span className="text-xs font-medium text-slate-500">horas de operação</span>
              </div>
              <p className="text-[10px] text-slate-400">Rastreado a cada serviço técnico</p>
            </div>
          </div>
        </div>

        {/* BLOCO MATERIAIS NECESSÁRIOS: EPIS DO MODELO (VISÍVEL A ENGENHEIRO / SST / MESTRE) */}
        <BlocoMateriaisNecessarios
          modelo={modeloVinculado}
          perfilUsuario={profile?.papel || ''}
          tecnicoNome={profile?.nome || 'Profissional da Obra'}
          tecnicoId={profile?.id}
        />

        {/* DADOS TÉCNICOS EM GRADE COM LINHA DO PROPRIETÁRIO */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">Dono / Proprietário</span>
            <strong className="text-[#004A99] block truncate">
              {equipamento.proprietarioNome || 'AltGruas'}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Capacidade Nominal</span>
            <strong className="text-slate-800">{equipamento.capacidadeCarga || '—'}</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Altura de Trabalho</span>
            <strong className="text-slate-800">{equipamento.alturaMaxima || '—'}</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Obra Alocada</span>
            <strong className="text-slate-800">{obra ? obra.nome : 'Pátio Central'}</strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">Responsável Técnico</span>
            <strong className="text-slate-800">
              {equipamento.responsavelTecnico || 'AltGruas Engenharia'}
            </strong>
          </div>
        </div>
      </div>

      {/* ALERTAS DO EQUIPAMENTO */}
      {alertasDoEquipamento.length > 0 && (
        <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
            <AlertTriangle className="w-4 h-4 text-[#FF8C42]" />
            <span>Pendências e Prazos Relevantes a Este Equipamento</span>
          </div>
          <div className="space-y-1.5">
            {alertasDoEquipamento.map((al) => (
              <div
                key={al.id}
                className="bg-white p-2.5 rounded-xl border border-amber-200/60 text-xs flex items-center justify-between gap-3"
              >
                <div>
                  <span className="font-bold text-slate-900">{al.titulo}</span>
                  <p className="text-[11px] text-slate-500">{al.descricao}</p>
                </div>
                <Badge
                  className={`text-[10px] shrink-0 ${
                    al.gravidade === 'critico'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {al.gravidade}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABAS: HISTÓRICO/TIMELINE, DOCUMENTOS/LAUDOS, EVIDÊNCIAS FOTOGRÁFICAS */}
      <Tabs defaultValue="timeline" className="space-y-4">
        <TabsList className="bg-white border border-slate-200/80 p-1 rounded-2xl h-11 w-full sm:w-auto grid grid-cols-3">
          <TabsTrigger
            value="timeline"
            className="text-xs font-bold rounded-xl data-[state=active]:bg-[#0F4C5C] data-[state=active]:text-white"
          >
            Histórico & Timeline ({eventos.length})
          </TabsTrigger>
          <TabsTrigger
            value="documentos"
            className="text-xs font-bold rounded-xl data-[state=active]:bg-[#0F4C5C] data-[state=active]:text-white"
          >
            Documentos & Laudos ({documentos.length})
          </TabsTrigger>
          <TabsTrigger
            value="fotos"
            className="text-xs font-bold rounded-xl data-[state=active]:bg-[#0F4C5C] data-[state=active]:text-white"
          >
            Fotos & GPS ({fotos.length})
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: TIMELINE DE EVENTOS (SOMENTE LEITURA) */}
        <TabsContent value="timeline" className="space-y-4">
          {eventos.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm space-y-2">
              <Clock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Nenhum evento registrado</p>
              <p className="text-xs text-slate-400">
                Os registros de manutenção preventiva, corretiva e laudos feitos pela AltGruas serão
                listados aqui cronologicamente.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {eventos.map((evt) => (
                <div
                  key={evt.id}
                  className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3 text-xs"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{evt.titulo}</span>
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] uppercase font-bold bg-slate-100 text-slate-700">
                        {evt.tipo.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                      <span>{new Date(evt.data).toLocaleDateString('pt-BR')}</span>
                      <span>·</span>
                      <span>Horímetro: {evt.horasUso}h</span>
                      <span>·</span>
                      <span className="text-[#0F4C5C] font-semibold">Técnico: {evt.tecnico}</span>
                    </div>
                  </div>

                  <p className="text-slate-700 leading-relaxed">{evt.descricao}</p>

                  {/* Alerta de Operação Interrompida (Modo Leitura Construtora) */}
                  {evt.operacaoInterrompida && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-950 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block text-xs text-rose-900">
                          Operação do equipamento interrompida por determinação de segurança
                        </strong>
                        <span className="text-[11px] text-rose-800">
                          Interrompida por:{' '}
                          <strong>{evt.interrompidoPor || 'Profissional de campo'}</strong>
                          {evt.interrompidoPorPapel && ` (${evt.interrompidoPorPapel})`}
                          {evt.interrompidoEm &&
                            ` em ${new Date(evt.interrompidoEm).toLocaleString('pt-BR')}`}
                        </span>
                      </div>
                    </div>
                  )}

                  {(evt.problema || evt.solucao) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                      {evt.problema && (
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Constatação / Problema
                          </span>
                          <p className="text-slate-700 mt-0.5">{evt.problema}</p>
                        </div>
                      )}
                      {evt.solucao && (
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">
                            Ação Executada / Solução
                          </span>
                          <p className="text-slate-700 mt-0.5">{evt.solucao}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Peças substituídas */}
                  {evt.pecas && evt.pecas.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                        Peças / Componentes Trocados:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {evt.pecas.map((p, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded text-[11px] bg-slate-100 text-slate-700 font-medium"
                          >
                            {p.quantidade}x {p.nome}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Resumo do Checklist NR-18 / NR-35 (se houver) */}
                  {evt.checklist && evt.checklist.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          Checklist de Inspeção NR-18/35
                        </span>
                        <div className="flex items-center gap-1 font-semibold text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            {evt.checklist.filter((i) => i.status === 'conforme').length} Conformes
                          </span>
                          {evt.checklist.filter((i) => i.status === 'nao_conforme').length > 0 && (
                            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                              {evt.checklist.filter((i) => i.status === 'nao_conforme').length} Não
                              Conformes
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                        {evt.checklist.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-[11px] p-1.5 rounded bg-white border border-slate-100"
                          >
                            <span className="font-medium text-slate-700 truncate max-w-[280px]">
                              {item.norma} - {item.item}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                item.status === 'conforme'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : item.status === 'nao_conforme'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.status === 'conforme'
                                ? 'Conforme'
                                : item.status === 'nao_conforme'
                                  ? 'Não Conforme'
                                  : 'N/A'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Miniaturas de fotos */}
                  {evt.fotos && evt.fotos.length > 0 && (
                    <div className="pt-2 flex items-center gap-2 overflow-x-auto">
                      {evt.fotos.map((f) => (
                        <img
                          key={f.id}
                          src={f.url}
                          alt="Foto do serviço"
                          onClick={() =>
                            setFotoSelecionada({
                              ...f,
                              eventoTitulo: evt.titulo,
                            })
                          }
                          className="w-16 h-16 rounded-xl object-cover cursor-pointer hover:opacity-80 transition-opacity border border-slate-200 shrink-0"
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ABA 2: DOCUMENTOS E LAUDOS (SOMENTE LEITURA) */}
        <TabsContent value="documentos" className="space-y-4">
          {documentos.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Nenhum documento anexado</p>
              <p className="text-xs text-slate-400">
                Laudos, ARTs e manuais técnicos serão disponibilizados pela engenharia da AltGruas.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {documentos.map((doc) => {
                const hoje = new Date()
                hoje.setHours(0, 0, 0, 0)
                const val = new Date(doc.validade)
                val.setHours(0, 0, 0, 0)
                const diasRestantes = Math.ceil((val.getTime() - hoje.getTime()) / 86400000)
                const vencido = diasRestantes < 0

                return (
                  <div
                    key={doc.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-[#0F4C5C]/10 text-[#0F4C5C] flex items-center justify-center">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm leading-tight">
                            {doc.nomeArquivo}
                          </h4>
                          <span className="text-[11px] text-slate-400 uppercase font-mono">
                            {doc.tipo.replace('_', ' ')}
                            {doc.numeroRegistro ? ` · Reg: ${doc.numeroRegistro}` : ''}
                          </span>
                        </div>
                      </div>

                      <Badge
                        className={`text-[10px] font-bold ${
                          vencido
                            ? 'bg-rose-100 text-rose-700'
                            : diasRestantes <= 15
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {vencido
                          ? `Vencido há ${Math.abs(diasRestantes)} dias`
                          : `Válido por ${diasRestantes} dias`}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Emissão</span>
                        <strong>{new Date(doc.dataEmissao).toLocaleDateString('pt-BR')}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Validade Normativa</span>
                        <strong>{new Date(doc.validade).toLocaleDateString('pt-BR')}</strong>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">
                        {doc.tamanho ? `Tamanho: ${doc.tamanho}` : 'PDF Digitalizado'}
                      </span>

                      <a
                        href={doc.nomeArquivo.startsWith('http') ? doc.nomeArquivo : '#'}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => {
                          if (!doc.nomeArquivo.startsWith('http')) {
                            e.preventDefault()
                            alert('Visualização do documento arquivado pela AltGruas.')
                          }
                        }}
                        className="text-xs font-bold text-[#0F4C5C] hover:text-[#FF8C42] flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" /> Acessar Documento
                      </a>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </TabsContent>

        {/* ABA 3: FOTOS COM DATA/HORA/GPS */}
        <TabsContent value="fotos" className="space-y-4">
          {fotos.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-sm space-y-2">
              <Camera className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Nenhuma evidência fotográfica</p>
              <p className="text-xs text-slate-400">
                Fotos de inspeção e intervenção técnica com geolocalização e carimbo de data/hora
                aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {fotos.map((f) => (
                <div
                  key={f.id}
                  onClick={() => setFotoSelecionada(f)}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="relative aspect-video bg-slate-100 overflow-hidden">
                    <img
                      src={f.url}
                      alt={f.legenda || 'Foto técnica'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2 text-white text-[10px]">
                      Clique para ampliar
                    </div>
                  </div>

                  <div className="p-3 space-y-1 text-xs">
                    <p className="font-bold text-slate-800 truncate">
                      {f.legenda || f.eventoTitulo || 'Registro Fotográfico'}
                    </p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#FF8C42]" /> {f.dataHora}
                    </p>
                    <p className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[#0F4C5C]" /> {f.local || 'Canteiro'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* LIGHTBOX DE FOTO COM GPS & METADADOS */}
      <Dialog open={Boolean(fotoSelecionada)} onOpenChange={() => setFotoSelecionada(null)}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
          {fotoSelecionada && (
            <div>
              <div className="bg-black flex items-center justify-center max-h-[60vh] overflow-hidden">
                <img
                  src={fotoSelecionada.url}
                  alt={fotoSelecionada.legenda || 'Evidência'}
                  className="max-h-[60vh] w-auto object-contain"
                />
              </div>

              <div className="p-5 space-y-3 bg-white text-xs">
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    {fotoSelecionada.legenda ||
                      fotoSelecionada.eventoTitulo ||
                      'Evidência Fotográfica'}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Serviço vinculado: {fotoSelecionada.eventoTitulo}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Data & Hora de Captura</span>
                    <strong className="text-slate-800 flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-[#FF8C42]" />
                      {fotoSelecionada.dataHora}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Coordenadas GPS</span>
                    <strong className="text-slate-800 flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                      {fotoSelecionada.latitude
                        ? `${fotoSelecionada.latitude.toFixed(5)}, ${fotoSelecionada.longitude.toFixed(5)}`
                        : 'GPS do canteiro'}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL CONSULTA DO QR CODE DA FICHA RASTREÁVEL */}
      <Dialog open={modalQrOpen} onOpenChange={setModalQrOpen}>
        <DialogContent className="max-w-sm bg-white p-6 text-center">
          <DialogHeader>
            <DialogTitle className="text-base font-black uppercase text-[#002B49] flex items-center justify-center gap-2">
              <QrCode className="w-5 h-5 text-[#EA6A1E]" />
              QR Code do Equipamento
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Identificador público de rastreabilidade do equipamento {equipamento.numeroSerie}.
            </DialogDescription>
          </DialogHeader>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col items-center justify-center space-y-3 my-2">
            <QRCodeSVG
              value={`https://app.altgruas.com.br/e/${encodeURIComponent(equipamento.numeroSerie)}`}
              size={180}
              fgColor="#002B49"
              bgColor="#F8FAFC"
            />
            <div className="space-y-0.5">
              <p className="font-mono text-sm font-bold text-slate-900">
                {equipamento.numeroSerie}
              </p>
              <p className="text-[11px] text-slate-500">
                {equipamento.fabricante} {equipamento.modelo}
              </p>
              <p className="font-mono text-[9px] text-slate-400 break-all select-all pt-1">
                https://app.altgruas.com.br/e/{equipamento.numeroSerie}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2">
            <Button
              asChild
              className="bg-[#002B49] hover:bg-[#001E33] text-white font-bold text-xs h-9 px-4 rounded-lg"
            >
              <Link
                to={`/e/${encodeURIComponent(equipamento.numeroSerie)}`}
                target="_blank"
                rel="noreferrer"
              >
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Abrir Ficha Rastreável
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => setModalQrOpen(false)}
              className="text-xs font-semibold text-slate-700 h-9"
            >
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
