import { supabase } from '@/lib/supabase/client'
import {
  AgendamentoServico,
  RelatorioAtendimento,
  ItemChecklistRastreabilidade,
  normalizarFotos,
} from '@/types/rastreabilidade'

const STORAGE_AGENDA_KEY = 'altgruas_offline_agenda_v1'
const STORAGE_RELATORIOS_KEY = 'altgruas_offline_relatorios_v1'

// ============================================
// AGENDAMENTOS
// ============================================

export async function carregarAgendamentos(): Promise<AgendamentoServico[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('agendamentos')
      .select('*')
      .order('data', { ascending: true })
      .order('horario', { ascending: true })

    if (error) throw error

    if (data && data.length > 0) {
      const lista: AgendamentoServico[] = data.map((row: any) => ({
        id: row.id,
        codigo: row.codigo || row.id.slice(0, 8),
        data: row.data,
        horario: row.horario,
        tipoServico: row.tipo_servico,
        equipamentoId: row.equipamento_id || undefined,
        equipamentoCodigo: row.equipamento_codigo || '',
        obraId: row.obra_id || undefined,
        obraNome: row.obra_nome || '',
        tecnico: row.tecnico || '',
        tecnicoId: row.tecnico_id || undefined,
        status: row.status,
        observacoesIniciais: row.observacoes_iniciais || '',
        checkin: row.checkin || null,
        checkout: row.checkout || null,
        checklist: row.checklist || [],
        fotos: normalizarFotos(row.fotos),
        relatorioId: row.relatorio_id || null,
        criadoOffline: row.criado_offline || false,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }))
      salvarLocalAgenda(lista)
      return lista
    }

    return obterLocalAgenda()
  } catch (err) {
    console.warn('Falha ao carregar agendamentos do banco, usando cache local:', err)
    return obterLocalAgenda()
  }
}

export async function salvarAgendamento(
  agendamento: AgendamentoServico,
  isOfflineSimulado = false,
): Promise<AgendamentoServico> {
  const payload: any = {
    codigo: agendamento.codigo,
    data: agendamento.data,
    horario: agendamento.horario,
    tipo_servico: agendamento.tipoServico,
    equipamento_id: agendamento.equipamentoId || null,
    equipamento_codigo: agendamento.equipamentoCodigo,
    obra_id: agendamento.obraId || null,
    obra_nome: agendamento.obraNome,
    tecnico: agendamento.tecnico,
    tecnico_id: agendamento.tecnicoId || null,
    status: agendamento.status,
    observacoes_iniciais: agendamento.observacoesIniciais || '',
    checkin: agendamento.checkin || null,
    checkout: agendamento.checkout || null,
    checklist: agendamento.checklist || [],
    fotos: agendamento.fotos || [],
    relatorio_id: agendamento.relatorioId || null,
    criado_offline: isOfflineSimulado || !navigator.onLine,
    updated_at: new Date().toISOString(),
  }

  // Atualizar cache local
  const locais = obterLocalAgenda()
  const idx = locais.findIndex((a) => a.id === agendamento.id)
  if (idx >= 0) {
    locais[idx] = agendamento
  } else {
    locais.unshift(agendamento)
  }
  salvarLocalAgenda(locais)

  if (isOfflineSimulado || !navigator.onLine) {
    return agendamento
  }

  try {
    if (agendamento.id && !agendamento.id.startsWith('local-')) {
      const { data, error } = await (supabase as any)
        .from('agendamentos')
        .update(payload)
        .eq('id', agendamento.id)
        .select()
        .single()
      if (error) throw error
      return { ...agendamento, ...data } as AgendamentoServico
    } else {
      const { data, error } = await (supabase as any)
        .from('agendamentos')
        .insert({ ...payload, id: undefined })
        .select()
        .single()
      if (error) throw error
      const atualizado: AgendamentoServico = {
        ...agendamento,
        id: data.id,
      }
      // Atualiza o id no cache local
      const atualizadosLocais = locais.map((a) => (a.id === agendamento.id ? atualizado : a))
      salvarLocalAgenda(atualizadosLocais)
      return atualizado
    }
  } catch (err) {
    console.warn('Erro ao salvar agendamento no Supabase, mantido localmente:', err)
    return agendamento
  }
}

// ============================================
// RELATÓRIOS DE ATENDIMENTO
// ============================================

export async function carregarRelatoriosAtendimento(): Promise<RelatorioAtendimento[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('relatorios_atendimento')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error

    if (data && data.length > 0) {
      const lista: RelatorioAtendimento[] = data.map((row: any) => ({
        id: row.id,
        agendamentoId: row.agendamento_id || undefined,
        equipamentoId: row.equipamento_id || undefined,
        equipamentoCodigo: row.equipamento_codigo || '',
        tipoServico: row.tipo_servico,
        obraId: row.obra_id || undefined,
        obraNome: row.obra_nome || '',
        tecnico: row.tecnico || '',
        tecnicoId: row.tecnico_id || undefined,
        data: row.data,
        checkinHora: row.checkin_hora || '',
        checkoutHora: row.checkout_hora || '',
        duracao: row.duracao || '',
        localizacao: row.localizacao || '',
        checklist: row.checklist || [],
        fotos: normalizarFotos(row.fotos),
        qtdFotos: row.qtd_fotos || 0,
        observacoes: row.observacoes || '',
        responsavelObra: row.responsavel_obra || '',
        criadoOffline: row.criado_offline || false,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        assinaturaTecnicoNome: row.assinatura_tecnico_nome || undefined,
        assinaturaTecnicoEm: row.assinatura_tecnico_em || undefined,
        engenheiroAprovadorId: row.engenheiro_aprovador_id || undefined,
        engenheiroAprovadorNome: row.engenheiro_aprovador_nome || undefined,
        engenheiroCrea: row.engenheiro_crea || undefined,
        engenheiroAssinadoEm: row.engenheiro_assinado_em || undefined,
        sstAcompanhanteNome: row.sst_acompanhante_nome || undefined,
        sstRegistro: row.sst_registro || undefined,
        sstAcompanhadoEm: row.sst_acompanhado_em || undefined,
        mestreObraNome: row.mestre_obra_nome || undefined,
        mestreObraAssinadoEm: row.mestre_obra_assinado_em || undefined,
        statusCadeiaAssinatura: row.status_cadeia_assinatura || undefined,
      }))
      salvarLocalRelatorios(lista)
      return lista
    }

    return obterLocalRelatorios()
  } catch (err) {
    console.warn('Falha ao carregar relatórios do banco, usando cache local:', err)
    return obterLocalRelatorios()
  }
}

export async function salvarRelatorioAtendimento(
  relatorio: RelatorioAtendimento,
  isOfflineSimulado = false,
): Promise<RelatorioAtendimento> {
  const payload: any = {
    id: relatorio.id,
    agendamento_id:
      relatorio.agendamentoId && !relatorio.agendamentoId.startsWith('local-')
        ? relatorio.agendamentoId
        : null,
    equipamento_id:
      relatorio.equipamentoId && !relatorio.equipamentoId.startsWith('local-')
        ? relatorio.equipamentoId
        : null,
    equipamento_codigo: relatorio.equipamentoCodigo,
    tipo_servico: relatorio.tipoServico,
    obra_id: relatorio.obraId || null,
    obra_nome: relatorio.obraNome,
    tecnico: relatorio.tecnico,
    tecnico_id: relatorio.tecnicoId || null,
    data: relatorio.data,
    checkin_hora: relatorio.checkinHora,
    checkout_hora: relatorio.checkoutHora,
    duracao: relatorio.duracao,
    localizacao: relatorio.localizacao,
    checklist: relatorio.checklist || [],
    fotos: relatorio.fotos || [],
    qtd_fotos: relatorio.qtdFotos || 0,
    observacoes: relatorio.observacoes || '',
    responsavel_obra: relatorio.responsavelObra || '',
    criado_offline: isOfflineSimulado || !navigator.onLine,
    assinatura_tecnico_nome: relatorio.assinaturaTecnicoNome || null,
    assinatura_tecnico_em: relatorio.assinaturaTecnicoEm || null,
    engenheiro_aprovador_id: relatorio.engenheiroAprovadorId || null,
    engenheiro_aprovador_nome: relatorio.engenheiroAprovadorNome || null,
    engenheiro_crea: relatorio.engenheiroCrea || null,
    engenheiro_assinado_em: relatorio.engenheiroAssinadoEm || null,
    sst_acompanhante_nome: relatorio.sstAcompanhanteNome || null,
    sst_registro: relatorio.sstRegistro || null,
    sst_acompanhado_em: relatorio.sstAcompanhadoEm || null,
    mestre_obra_nome: relatorio.mestreObraNome || null,
    mestre_obra_assinado_em: relatorio.mestreObraAssinadoEm || null,
    status_cadeia_assinatura: relatorio.statusCadeiaAssinatura || null,
    updated_at: new Date().toISOString(),
  }

  // Atualizar cache local
  const locais = obterLocalRelatorios()
  const idx = locais.findIndex((r) => r.id === relatorio.id)
  if (idx >= 0) {
    locais[idx] = relatorio
  } else {
    locais.unshift(relatorio)
  }
  salvarLocalRelatorios(locais)

  if (isOfflineSimulado || !navigator.onLine) {
    return relatorio
  }

  try {
    const { error } = await (supabase as any).from('relatorios_atendimento').upsert(payload)
    if (error) throw error
    return relatorio
  } catch (err) {
    console.warn('Erro ao salvar relatório no Supabase, mantido localmente:', err)
    return relatorio
  }
}

// Sincronizar todos os registros pendentes do cache local para o Supabase
export async function sincronizarRastreabilidadeOffline(): Promise<{
  agendamentosSincronizados: number
  relatoriosSincronizados: number
}> {
  let agendamentosSincronizados = 0
  let relatoriosSincronizados = 0

  const locaisAgenda = obterLocalAgenda()
  for (const ag of locaisAgenda) {
    if (ag.status === 'Pendente de sincronização' || ag.criadoOffline) {
      try {
        const payload: any = {
          codigo: ag.codigo,
          data: ag.data,
          horario: ag.horario,
          tipo_servico: ag.tipoServico,
          equipamento_id: ag.equipamentoId || null,
          equipamento_codigo: ag.equipamentoCodigo,
          obra_id: ag.obraId || null,
          obra_nome: ag.obraNome,
          tecnico: ag.tecnico,
          tecnico_id: ag.tecnicoId || null,
          status: 'Concluído',
          observacoes_iniciais: ag.observacoesIniciais || '',
          checkin: ag.checkin || null,
          checkout: ag.checkout || null,
          checklist: ag.checklist || [],
          fotos: ag.fotos || [],
          relatorio_id: ag.relatorioId || null,
          criado_offline: false,
          updated_at: new Date().toISOString(),
        }

        if (ag.id && !ag.id.startsWith('local-')) {
          await (supabase as any).from('agendamentos').update(payload).eq('id', ag.id)
        } else {
          const { data } = await (supabase as any)
            .from('agendamentos')
            .insert({ ...payload, id: undefined })
            .select()
            .single()
          if (data) ag.id = data.id
        }

        ag.status = 'Concluído'
        ag.criadoOffline = false
        agendamentosSincronizados++
      } catch (e) {
        console.warn('Erro ao sincronizar agendamento:', e)
      }
    }
  }
  salvarLocalAgenda(locaisAgenda)

  const locaisRelatorios = obterLocalRelatorios()
  for (const rep of locaisRelatorios) {
    if (rep.criadoOffline) {
      try {
        const payload: any = {
          id: rep.id,
          agendamento_id:
            rep.agendamentoId && !rep.agendamentoId.startsWith('local-') ? rep.agendamentoId : null,
          equipamento_id:
            rep.equipamentoId && !rep.equipamentoId.startsWith('local-') ? rep.equipamentoId : null,
          equipamento_codigo: rep.equipamentoCodigo,
          tipo_servico: rep.tipoServico,
          obra_id: rep.obraId || null,
          obra_nome: rep.obraNome,
          tecnico: rep.tecnico,
          tecnico_id: rep.tecnicoId || null,
          data: rep.data,
          checkin_hora: rep.checkinHora,
          checkout_hora: rep.checkoutHora,
          duracao: rep.duracao,
          localizacao: rep.localizacao,
          checklist: rep.checklist || [],
          fotos: rep.fotos || [],
          qtd_fotos: rep.qtdFotos || 0,
          observacoes: rep.observacoes || '',
          responsavel_obra: rep.responsavelObra || '',
          criado_offline: false,
          assinatura_tecnico_nome: rep.assinaturaTecnicoNome || null,
          assinatura_tecnico_em: rep.assinaturaTecnicoEm || null,
          engenheiro_aprovador_id: rep.engenheiroAprovadorId || null,
          engenheiro_aprovador_nome: rep.engenheiroAprovadorNome || null,
          engenheiro_crea: rep.engenheiroCrea || null,
          engenheiro_assinado_em: rep.engenheiroAssinadoEm || null,
          sst_acompanhante_nome: rep.sstAcompanhanteNome || null,
          sst_registro: rep.sstRegistro || null,
          sst_acompanhado_em: rep.sstAcompanhadoEm || null,
          mestre_obra_nome: rep.mestreObraNome || null,
          mestre_obra_assinado_em: rep.mestreObraAssinadoEm || null,
          status_cadeia_assinatura: rep.statusCadeiaAssinatura || null,
          updated_at: new Date().toISOString(),
        }

        await (supabase as any).from('relatorios_atendimento').upsert(payload)
        rep.criadoOffline = false
        relatoriosSincronizados++
      } catch (e) {
        console.warn('Erro ao sincronizar relatório:', e)
      }
    }
  }
  salvarLocalRelatorios(locaisRelatorios)

  return { agendamentosSincronizados, relatoriosSincronizados }
}

// Helpers de LocalStorage
function obterLocalAgenda(): AgendamentoServico[] {
  try {
    const raw = localStorage.getItem(STORAGE_AGENDA_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function salvarLocalAgenda(itens: AgendamentoServico[]) {
  try {
    localStorage.setItem(STORAGE_AGENDA_KEY, JSON.stringify(itens))
  } catch {
    // ignora
  }
}

function obterLocalRelatorios(): RelatorioAtendimento[] {
  try {
    const raw = localStorage.getItem(STORAGE_RELATORIOS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function salvarLocalRelatorios(itens: RelatorioAtendimento[]) {
  try {
    localStorage.setItem(STORAGE_RELATORIOS_KEY, JSON.stringify(itens))
  } catch {
    // ignora
  }
}
