// Módulo ATENDIMENTO DE CAMPO — service
// Regras centrais:
//  - Check-in grava hora + geolocalização e muda o status para "Em atendimento".
//  - Check-out só é permitido com o checklist respondido; gera o relatório.
//  - A duração é calculada no servidor a partir do check-in (nunca digitada).
//  - Tabelas ausentes no Supabase externo retornam vazio sem quebrar a tela.
import { supabase } from '@/lib/supabase/client'
import type { ItemChecklistPreenchido, EventoFoto } from '@/types/prontuario'
import type {
  Agendamento,
  NovoAgendamentoPayload,
  FinalizarAtendimentoPayload,
  RelatorioAtendimento,
  CheckinInfo,
  CheckoutInfo,
  StatusAgendamento,
  PrioridadeAgendamento,
} from '@/types/atendimento'
import { calcularDuracao, horaAgora } from '@/types/atendimento'
import type { EquipeTecnicos } from '@/services/equipesService'

// ---------------------------------------------------------------- mapeadores

const mapAgendamento = (row: any): Agendamento => ({
  id: row.id,
  codigo: row.codigo || '',
  data: row.data || '',
  horario: row.horario || '',
  janelaInicio: row.janela_inicio || '',
  janelaFim: row.janela_fim || '',
  tipoServico: row.tipo_servico || '',
  equipamentoId: row.equipamento_id ?? null,
  equipamentoCodigo: row.equipamento_codigo || '',
  obraId: row.obra_id ?? null,
  obraNome: row.obra_nome || '',
  obraEndereco: row.obra_endereco || '',
  obraContato: row.obra_contato || '',
  obraResponsavel: row.obra_responsavel || '',
  tecnico: row.tecnico || '',
  tecnicoId: row.tecnico_id ?? null,
  tecnicosIds: Array.isArray(row.tecnicos_ids) ? (row.tecnicos_ids as string[]) : [],
  tecnicosNomes: Array.isArray(row.tecnicos_nomes) ? (row.tecnicos_nomes as string[]) : [],
  equipeIds: Array.isArray(row.equipe_ids) ? (row.equipe_ids as string[]) : [],
  status: (row.status as StatusAgendamento) || 'Agendado',
  prioridade: (row.prioridade as PrioridadeAgendamento) || 'normal',
  solicitacaoId: row.solicitacao_id ?? null,
  observacoesIniciais: row.observacoes_iniciais || '',
  checkin: (row.checkin as CheckinInfo) || null,
  checkout: (row.checkout as CheckoutInfo) || null,
  checklist: Array.isArray(row.checklist) ? (row.checklist as ItemChecklistPreenchido[]) : [],
  fotos: Array.isArray(row.fotos) ? (row.fotos as EventoFoto[]) : [],
  relatorioId: row.relatorio_id ?? null,
  assinaturaResponsavel: row.assinatura_responsavel || '',
  assinaturaResponsavelEm: row.assinatura_responsavel_em ?? null,
  motivoNaoExecucao: row.motivo_nao_execucao || '',
  iniciadoEm: row.iniciado_em ?? null,
  finalizadoEm: row.finalizado_em ?? null,
  criadoOffline: row.criado_offline ?? false,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

const mapRelatorio = (row: any): RelatorioAtendimento => ({
  id: row.id,
  agendamentoId: row.agendamento_id ?? null,
  equipamentoId: row.equipamento_id ?? null,
  equipamentoCodigo: row.equipamento_codigo || '',
  tipoServico: row.tipo_servico || '',
  obraId: row.obra_id ?? null,
  obraNome: row.obra_nome || '',
  tecnico: row.tecnico || '',
  tecnicoId: row.tecnico_id ?? null,
  data: row.data || '',
  checkinHora: row.checkin_hora || '',
  checkoutHora: row.checkout_hora || '',
  duracao: row.duracao || '',
  localizacao: row.localizacao || '',
  checklist: Array.isArray(row.checklist) ? (row.checklist as ItemChecklistPreenchido[]) : [],
  resumoChecklist: row.resumo_checklist ?? null,
  tipoChecklist: row.tipo_checklist || '',
  fotos: Array.isArray(row.fotos) ? (row.fotos as EventoFoto[]) : [],
  qtdFotos: row.qtd_fotos ?? 0,
  observacoes: row.observacoes || '',
  responsavelObra: row.responsavel_obra || '',
  houveNaoConformidade: row.houve_nao_conformidade ?? false,
  operacaoInterrompida: row.operacao_interrompida ?? false,
  assinaturaResponsavelObra: row.assinatura_responsavel_obra || '',
  assinaturaResponsavelObraEm: row.assinatura_responsavel_obra_em ?? null,
  latitudeCheckin: row.latitude_checkin ?? null,
  longitudeCheckin: row.longitude_checkin ?? null,
  criadoOffline: row.criado_offline ?? false,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

// ------------------------------------------------------------------ leitura

/** Agenda de um dia (ou todos os dias se `data` for vazia). */
export async function carregarAgenda(data?: string): Promise<Agendamento[]> {
  try {
    const client = supabase as any
    let q = client.from('agendamentos').select('*').order('data', { ascending: true })
    if (data) q = q.eq('data', data)
    const { data: rows, error } = await q
    if (error) {
      console.error('Erro ao carregar agenda:', error.message)
      return []
    }
    return (rows || []).map(mapAgendamento)
  } catch (err) {
    console.error('Falha ao carregar agenda:', err)
    return []
  }
}

/**
 * Atendimentos do técnico logado. A tarefa é "dele" quando ele é o técnico
 * principal OU está na seleção de técnicos OU pertence a uma equipe escalada
 * (equipes carregadas uma vez e resolvidas em memória — o volume é pequeno).
 */
export async function carregarMinhaAgenda(tecnicoId?: string): Promise<Agendamento[]> {
  try {
    const client = supabase as any
    const { data: rows, error } = await client
      .from('agendamentos')
      .select('*')
      .order('data', { ascending: true })
    if (error) {
      console.error('Erro ao carregar minha agenda:', error.message)
      return []
    }
    if (!tecnicoId) return (rows || []).map(mapAgendamento)

    let equipesDoTecnico: string[] = []
    try {
      const { data: membros } = await client
        .from('equipe_membros')
        .select('equipe_id')
        .eq('tecnico_id', tecnicoId)
      equipesDoTecnico = (membros || []).map((m: any) => m.equipe_id)
    } catch {
      // sem a tabela de equipes, o filtro cai para o técnico principal
    }

    const ehMeu = (row: any): boolean => {
      if (row.tecnico_id === tecnicoId) return true
      if (Array.isArray(row.tecnicos_ids) && row.tecnicos_ids.includes(tecnicoId)) return true
      if (
        equipesDoTecnico.length > 0 &&
        Array.isArray(row.equipe_ids) &&
        row.equipe_ids.some((eid: string) => equipesDoTecnico.includes(eid))
      )
        return true
      return false
    }

    return (rows || []).filter(ehMeu).map(mapAgendamento)
  } catch (err) {
    console.error('Falha ao carregar minha agenda:', err)
    return []
  }
}

export async function carregarAgendamento(id: string): Promise<Agendamento | null> {
  try {
    const client = supabase as any
    const { data, error } = await client.from('agendamentos').select('*').eq('id', id).maybeSingle()
    if (error || !data) return null
    return mapAgendamento(data)
  } catch {
    return null
  }
}

export async function carregarRelatorio(id: string): Promise<RelatorioAtendimento | null> {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('relatorios_atendimento')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error || !data) return null
    return mapRelatorio(data)
  } catch {
    return null
  }
}

/**
 * Relatórios de atendimento visíveis para o usuário logado.
 *
 * Não filtra por empresa aqui de propósito: quem recorta é a RLS
 * (relatorios_select_escopo_v2). O lado AltGruas vê tudo; o cliente vê
 * apenas os atendimentos feitos nas obras da própria empresa. Filtro em
 * memória seria segurança de fachada — um cliente conseguiria puxar
 * relatório de outro trocando o parâmetro.
 */
export async function carregarRelatoriosVisiveis(): Promise<RelatorioAtendimento[]> {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('relatorios_atendimento')
      .select('*')
      .order('data', { ascending: false })
      .limit(500)
    if (error) {
      console.error('Erro ao carregar relatórios:', error.message)
      return []
    }
    return (data || []).map(mapRelatorio)
  } catch (err) {
    console.error('Falha ao carregar relatórios:', err)
    return []
  }
}

export async function carregarRelatoriosDoTecnico(
  tecnicoId?: string,
): Promise<RelatorioAtendimento[]> {
  try {
    const client = supabase as any
    let q = client.from('relatorios_atendimento').select('*').order('data', { ascending: false })
    if (tecnicoId) q = q.eq('tecnico_id', tecnicoId)
    const { data, error } = await q
    if (error) {
      console.error('Erro ao carregar relatórios:', error.message)
      return []
    }
    return (data || []).map(mapRelatorio)
  } catch {
    return []
  }
}

// ------------------------------------------------------------------ escrita

export async function criarAgendamento(payload: NovoAgendamentoPayload): Promise<Agendamento> {
  const client = supabase as any
  const codigo = `AG-${Date.now().toString().slice(-8)}`
  const { data, error } = await client
    .from('agendamentos')
    .insert({
      codigo,
      data: payload.data,
      horario: payload.horario,
      tipo_servico: payload.tipoServico,
      equipamento_id: payload.equipamentoId || null,
      equipamento_codigo: payload.equipamentoCodigo || '',
      obra_id: payload.obraId || null,
      obra_nome: payload.obraNome || '',
      obra_endereco: payload.obraEndereco || '',
      obra_contato: payload.obraContato || '',
      obra_responsavel: payload.obraResponsavel || '',
      tecnico: payload.tecnico || '',
      tecnico_id: payload.tecnicoId || null,
      tecnicos_ids:
        payload.tecnicosIds && payload.tecnicosIds.length > 0
          ? payload.tecnicosIds
          : payload.tecnicoId
            ? [payload.tecnicoId]
            : [],
      tecnicos_nomes:
        payload.tecnicosNomes && payload.tecnicosNomes.length > 0
          ? payload.tecnicosNomes
          : payload.tecnico
            ? [payload.tecnico]
            : [],
      equipe_ids: payload.equipeIds || [],
      prioridade: payload.prioridade || 'normal',
      solicitacao_id: payload.solicitacaoId || null,
      observacoes_iniciais: payload.observacoesIniciais || '',
      status: 'Agendado',
    })
    .select()
    .single()

  if (error) throw new Error(error.message || 'Não foi possível criar o agendamento.')
  return mapAgendamento(data)
}

/**
 * CHECK-IN — registra a hora de chegada e a posição. Muda o status para
 * "Em atendimento" e trava a hora de início (o técnico não digita hora).
 */
export async function iniciarAtendimento(
  agendamentoId: string,
  coords?: { latitude?: number; longitude?: number; local?: string },
): Promise<Agendamento> {
  const client = supabase as any
  const agora = new Date()
  const hora = horaAgora()
  const checkin: CheckinInfo = {
    hora,
    em: agora.toISOString(),
    latitude: coords?.latitude,
    longitude: coords?.longitude,
    local: coords?.local,
  }

  const { data, error } = await client
    .from('agendamentos')
    .update({
      status: 'Em atendimento',
      checkin,
      iniciado_em: agora.toISOString(),
    })
    .eq('id', agendamentoId)
    .select()
    .single()

  if (error) throw new Error(error.message || 'Não foi possível iniciar o atendimento.')
  return mapAgendamento(data)
}

/** Marca que o técnico saiu para a obra (opcional, útil para o gestor). */
export async function marcarEmDeslocamento(agendamentoId: string): Promise<void> {
  const client = supabase as any
  const { error } = await client
    .from('agendamentos')
    .update({ status: 'Em deslocamento' })
    .eq('id', agendamentoId)
  if (error) throw new Error(error.message)
}

/**
 * Salva o progresso do checklist/fotos sem finalizar (evita perder trabalho).
 *
 * IMPORTANTE: esta função NÃO pode engolir o erro. Antes ela apenas fazia
 * console.warn, então quando o UPDATE falhava (RLS, rede, sessão expirada) a
 * foto já estava no Storage mas o vínculo com o atendimento nunca era gravado —
 * e ao reabrir a tela a lista voltava vazia. O técnico tirava 27 fotos e o
 * relatório saía sem nenhuma.
 *
 * Agora devolve { ok } e a tela mostra o aviso quando falha.
 */
export async function salvarRascunhoAtendimento(
  agendamentoId: string,
  checklist: ItemChecklistPreenchido[],
  fotos: EventoFoto[],
): Promise<{ ok: boolean; erro?: string }> {
  const client = supabase as any
  const { error } = await client
    .from('agendamentos')
    .update({ checklist, fotos })
    .eq('id', agendamentoId)

  if (error) {
    console.error('Falha ao salvar o rascunho do atendimento:', error.message)
    return { ok: false, erro: error.message }
  }
  return { ok: true }
}

export async function cancelarAgendamento(id: string, motivo: string): Promise<void> {
  const client = supabase as any
  const { error } = await client
    .from('agendamentos')
    .update({ status: 'Cancelado', motivo_nao_execucao: motivo || '' })
    .eq('id', id)
  if (error) throw new Error(traduzirErroAgendamento(error, 'cancelar'))
}

export interface AtualizarAgendamentoPayload {
  data: string
  horario: string
  tipoServico: string
  obraId: string | null
  obraNome: string
  obraEndereco: string
  obraContato: string
  obraResponsavel: string
  equipamentoId: string | null
  equipamentoCodigo: string
  tecnico: string
  tecnicoId: string | null
  tecnicosIds?: string[]
  tecnicosNomes?: string[]
  equipeIds?: string[]
  prioridade: PrioridadeAgendamento
  observacoesIniciais: string
}

/**
 * EDITAR agendamento — grava no banco e SÓ confirma sucesso quando o banco
 * devolve a linha atualizada (mesmo padrão do salvamento de equipamentos).
 * Erros voltam em português, no formato "Erro ao salvar: <motivo>".
 */
export async function atualizarAgendamento(
  id: string,
  payload: AtualizarAgendamentoPayload,
): Promise<Agendamento> {
  const client = supabase as any
  const { data, error } = await client
    .from('agendamentos')
    .update({
      data: payload.data,
      horario: payload.horario,
      tipo_servico: payload.tipoServico,
      equipamento_id: payload.equipamentoId || null,
      equipamento_codigo: payload.equipamentoCodigo || '',
      obra_id: payload.obraId || null,
      obra_nome: payload.obraNome || '',
      obra_endereco: payload.obraEndereco || '',
      obra_contato: payload.obraContato || '',
      obra_responsavel: payload.obraResponsavel || '',
      tecnico: payload.tecnico || '',
      tecnico_id: payload.tecnicoId || null,
      tecnicos_ids:
        payload.tecnicosIds && payload.tecnicosIds.length > 0
          ? payload.tecnicosIds
          : payload.tecnicoId
            ? [payload.tecnicoId]
            : [],
      tecnicos_nomes:
        payload.tecnicosNomes && payload.tecnicosNomes.length > 0
          ? payload.tecnicosNomes
          : payload.tecnico
            ? [payload.tecnico]
            : [],
      equipe_ids: payload.equipeIds || [],
      prioridade: payload.prioridade || 'normal',
      observacoes_iniciais: payload.observacoesIniciais || '',
    })
    .eq('id', id)
    .select()
    .single()

  if (error || !data) {
    throw new Error(
      traduzirErroAgendamento(error || { message: 'Registro não devolvido.' }, 'salvar'),
    )
  }
  return mapAgendamento(data)
}

/** EXCLUIR agendamento — remove da agenda de vez (o registro sai da lista). */
export async function excluirAgendamento(id: string): Promise<void> {
  const client = supabase as any
  const { error } = await client.from('agendamentos').delete().eq('id', id)
  if (error) throw new Error(traduzirErroAgendamento(error, 'excluir'))
}

/** Traduz erros do Supabase/Postgres para mensagens claras em português. */
function traduzirErroAgendamento(error: any, acao: 'salvar' | 'cancelar' | 'excluir'): string {
  const msg = String(error?.message || '').toLowerCase()
  const code = String(error?.code || '')
  const prefixo =
    acao === 'salvar'
      ? 'Erro ao salvar'
      : acao === 'cancelar'
        ? 'Erro ao cancelar'
        : 'Erro ao excluir'

  if (code === '42501' || msg.includes('row-level security') || msg.includes('permiss')) {
    return `${prefixo}: você não tem permissão para alterar este agendamento.`
  }
  if (code === '23503' || msg.includes('foreign key')) {
    return `${prefixo}: vínculo inválido — verifique a obra, o equipamento ou o técnico selecionado.`
  }
  if (code === '23514' || msg.includes('check constraint')) {
    return `${prefixo}: valor inválido em um dos campos (status ou prioridade).`
  }
  if (code === '22P02') {
    return `${prefixo}: valor inválido em um dos campos.`
  }
  if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('timeout')) {
    return `${prefixo}: falha de conexão com o servidor. Verifique a internet e tente de novo.`
  }
  return `${prefixo}: ${error?.message || 'motivo desconhecido.'}`
}

/**
 * FINALIZAR — check-out + geração do relatório.
 * Bloqueia se o checklist estiver vazio (o fluxo não pode terminar sem ele).
 */
export async function finalizarAtendimento(
  payload: FinalizarAtendimentoPayload,
): Promise<RelatorioAtendimento> {
  const client = supabase as any

  if (!payload.checklist || payload.checklist.length === 0) {
    throw new Error('Responda o checklist antes de finalizar o atendimento.')
  }

  const ag = await carregarAgendamento(payload.agendamentoId)
  if (!ag) throw new Error('Agendamento não encontrado.')

  const horaCheckout = horaAgora()
  const horaCheckin = ag.checkin?.hora || horaCheckout
  const duracao = calcularDuracao(horaCheckin, horaCheckout)
  const agora = new Date()
  const relatorioId = `REL-${Date.now()}`

  const checkout: CheckoutInfo = { hora: horaCheckout, em: agora.toISOString() }

  const { data: rel, error: errRel } = await client
    .from('relatorios_atendimento')
    .insert({
      id: relatorioId,
      agendamento_id: ag.id,
      equipamento_id: ag.equipamentoId || null,
      equipamento_codigo: ag.equipamentoCodigo || '',
      tipo_servico: ag.tipoServico || '',
      obra_id: ag.obraId || null,
      obra_nome: ag.obraNome || '',
      tecnico: ag.tecnico || '',
      tecnico_id: ag.tecnicoId || null,
      data: ag.data,
      checkin_hora: horaCheckin,
      checkout_hora: horaCheckout,
      duracao,
      localizacao: ag.checkin?.local || '',
      latitude_checkin: ag.checkin?.latitude ?? null,
      longitude_checkin: ag.checkin?.longitude ?? null,
      checklist: payload.checklist,
      resumo_checklist: payload.resumoChecklist,
      tipo_checklist: payload.tipoChecklist || '',
      fotos: payload.fotos || [],
      qtd_fotos: (payload.fotos || []).length,
      observacoes: payload.observacoes || '',
      responsavel_obra: payload.responsavelObra || '',
      houve_nao_conformidade: payload.houveNaoConformidade ?? false,
      operacao_interrompida: payload.operacaoInterrompida ?? false,
      assinatura_responsavel_obra: payload.assinaturaResponsavelObra || '',
      assinatura_responsavel_obra_em: payload.assinaturaResponsavelObra
        ? agora.toISOString()
        : null,
    })
    .select()
    .single()

  if (errRel) throw new Error(errRel.message || 'Não foi possível gerar o relatório.')

  const { error: errAg } = await client
    .from('agendamentos')
    .update({
      status: 'Finalizado',
      checkout,
      checklist: payload.checklist,
      fotos: payload.fotos || [],
      relatorio_id: relatorioId,
      finalizado_em: agora.toISOString(),
      assinatura_responsavel: payload.assinaturaResponsavelObra || '',
      assinatura_responsavel_em: payload.assinaturaResponsavelObra ? agora.toISOString() : null,
    })
    .eq('id', payload.agendamentoId)

  if (errAg) console.warn('Relatório gerado, mas o agendamento não foi fechado:', errAg.message)

  return mapRelatorio(rel)
}

/**
 * EDITAR OBSERVAÇÕES DO RELATÓRIO — exclusividade do admin (regra pós-conclusão
 * v0.0.247). Permite corrigir/completar o texto de observações de um relatório
 * já emitido, sem tocar em checklist, fotos ou assinaturas.
 * A RLS do banco (relatorios_update_escopo) já restringe o UPDATE ao admin.
 */
export async function atualizarObservacoesRelatorio(
  relatorioId: string,
  observacoes: string,
): Promise<RelatorioAtendimento> {
  const client = supabase as any
  const { data, error } = await client
    .from('relatorios_atendimento')
    .update({ observacoes: observacoes.trim() })
    .eq('id', relatorioId)
    .select()
    .single()

  if (error || !data) {
    throw new Error(
      traduzirErroAgendamento(error || { message: 'Registro não devolvido.' }, 'salvar'),
    )
  }
  return mapRelatorio(data)
}

export interface AtualizarDataHoraConcluidoPayload {
  data: string
  horario: string
  checkinHora?: string
  checkoutHora?: string
}

/**
 * EDITAR DATA/HORA de um atendimento JÁ FINALIZADO — exclusividade do admin.
 * Atualiza data/horario no agendamento e sincroniza o relatório vinculado
 * (data, checkin_hora, checkout_hora e duração recalculada).
 */
export async function atualizarDataHoraAtendimentoConcluido(
  id: string,
  payload: AtualizarDataHoraConcluidoPayload,
): Promise<Agendamento> {
  const client = supabase as any

  if (!id) throw new Error('Atendimento não informado.')
  if (!payload.data || !payload.horario) {
    throw new Error('Informe a data e o horário do atendimento.')
  }

  const { data: agAtualizado, error: erroAg } = await client
    .from('agendamentos')
    .update({ data: payload.data, horario: payload.horario })
    .eq('id', id)
    .select()
    .single()

  if (erroAg || !agAtualizado) {
    throw new Error(
      traduzirErroAgendamento(erroAg || { message: 'Registro não devolvido.' }, 'salvar'),
    )
  }

  const relatorioId = (agAtualizado as { relatorio_id?: string | null }).relatorio_id
  if (!relatorioId) return mapAgendamento(agAtualizado)

  const payloadRelatorio: Record<string, unknown> = { data: payload.data }
  if (payload.checkinHora !== undefined) payloadRelatorio.checkin_hora = payload.checkinHora
  if (payload.checkoutHora !== undefined) payloadRelatorio.checkout_hora = payload.checkoutHora
  if (payload.checkinHora !== undefined || payload.checkoutHora !== undefined) {
    payloadRelatorio.duracao = calcularDuracao(
      payload.checkinHora ?? '',
      payload.checkoutHora ?? '',
    )
  }

  const { error: erroRel } = await client
    .from('relatorios_atendimento')
    .update(payloadRelatorio)
    .eq('id', relatorioId)
    .select()
    .single()

  if (erroRel) {
    throw new Error(traduzirErroAgendamento(erroRel, 'salvar'))
  }

  return mapAgendamento(agAtualizado)
}

// ------------------------------------------------------------- listas apoio

export interface ObraParaAgenda {
  id: string
  nome: string
  endereco: string
  contato: string
  responsavel: string
  clienteId?: string | null
}

export async function carregarObrasParaAgenda(): Promise<ObraParaAgenda[]> {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('obras')
      .select('id, nome, endereco, contato, responsavel, responsavel_tecnico, cliente_id')
      .order('nome', { ascending: true })
    if (error) return []
    return (data || []).map((o: any) => ({
      id: o.id,
      nome: o.nome || '',
      endereco: o.endereco || '',
      contato: o.contato || '',
      responsavel: o.responsavel || o.responsavel_tecnico || '',
      clienteId: o.cliente_id ?? null,
    }))
  } catch {
    return []
  }
}

export interface TecnicoParaAgenda {
  id: string
  nome: string
  email: string
}

export async function carregarTecnicos(): Promise<TecnicoParaAgenda[]> {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('profiles')
      .select('id, nome, email, papel')
      .in('papel', ['tecnico', 'tecnico_manutencao', 'tecnico_diagnostico'])
      .order('nome', { ascending: true })
    if (error) return []
    return (data || []).map((p: any) => ({ id: p.id, nome: p.nome || '', email: p.email || '' }))
  } catch {
    return []
  }
}
