import { supabase } from '@/lib/supabase/client'
import {
  SolicitacaoServico,
  StatusSolicitacao,
  TipoSolicitacaoServico,
  UrgenciaSolicitacao,
  TipoFluxoSolicitacao,
} from '@/types/prontuario'
import type { EspecificacaoTecnicaCotacao } from '@/types/cotacao'

export interface CriarSolicitacaoParams {
  construtoraId?: string
  equipamentoId?: string
  tipo: TipoSolicitacaoServico
  descricao: string
  fotoUrl?: string
  urgencia: UrgenciaSolicitacao
  tipoFluxo?: TipoFluxoSolicitacao
  origem?: string
  contatoTelefone?: string
  interesseComercial?: string
  /** Especificação técnica estruturada (wizard de orçamento). */
  especificacaoTecnica?: EspecificacaoTecnicaCotacao
  solicitanteNome?: string
  solicitanteEmail?: string
}

export interface AtualizarStatusSolicitacaoParams {
  solicitacaoId: string
  novoStatus: StatusSolicitacao
  atualizadoPorNome: string
  respostaOrcamento?: string
  valorOrcamento?: number
  eventoId?: string
}

export async function carregarSolicitacoesServico(): Promise<SolicitacaoServico[]> {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('solicitacoes_servico')
      .select(`
        *,
        clientes:cliente_id (id, razao_social, nome_fantasia),
        construtoras:construtora_id (id, nome),
        equipamentos (id, numero_serie, modelo, fabricante, obra_atual_id, obras (id, nome))
      `)
      .order('created_at', { ascending: false })

    if (error) {
      console.warn('Aviso ao carregar solicitacoes_servico:', error.message)
      return []
    }

    if (!data) return []

    return data.map((row: any): SolicitacaoServico => {
      const construtoraNome =
        row.clientes?.nome_fantasia ||
        row.clientes?.razao_social ||
        row.construtoras?.nome ||
        undefined
      const equipamentoSerie = row.equipamentos?.numero_serie || undefined
      const equipamentoModelo = row.equipamentos
        ? `${row.equipamentos.fabricante || ''} ${row.equipamentos.modelo || ''}`.trim()
        : undefined
      const obraNome = row.equipamentos?.obras?.nome || undefined

      return {
        id: row.id,
        clienteId: row.cliente_id || row.construtora_id || undefined,
        clienteNome: construtoraNome || row.empresa_solicitante || undefined,
        construtoraId: row.construtora_id || undefined,
        construtoraNome: construtoraNome || row.empresa_solicitante || undefined,
        empresaSolicitante: row.empresa_solicitante || undefined,
        cargoSolicitante: row.cargo_solicitante || undefined,
        categoria:
          (row.categoria_solicitacao as any) ||
          (row.tipo === 'cotacao_comercial' ? 'cotacao' : 'atendimento'),
        equipamentoId: row.equipamento_id || undefined,
        equipamentoModelo,
        equipamentoSerie,
        obraNome,
        tipo: row.tipo,
        descricao: row.descricao,
        fotoUrl: row.foto_url || undefined,
        urgencia: row.urgencia,
        status: row.status,
        tipoFluxo: row.tipo_fluxo || 'ordem_servico',
        origem: row.origem || undefined,
        contatoTelefone: row.contato_telefone || undefined,
        interesseComercial: row.interesse_comercial || undefined,
        especificacaoTecnica:
          (row.especificacao_tecnica as EspecificacaoTecnicaCotacao) || undefined,
        respostaOrcamento: row.resposta_orcamento || undefined,
        valorOrcamento:
          row.valor_orcamento !== null && row.valor_orcamento !== undefined
            ? Number(row.valor_orcamento)
            : undefined,
        justificativaDecisao: row.justificativa_decisao || undefined,
        aprovadoPorId: row.aprovado_por_id || undefined,
        aprovadoPorNome: row.aprovado_por_nome || undefined,
        eventoId: row.evento_id || undefined,
        recebidaEm: row.recebida_em || row.created_at,
        agendadaEm: row.agendada_em || undefined,
        emExecucaoEm: row.em_execucao_em || undefined,
        concluidaEm: row.concluida_em || undefined,
        solicitanteId: row.solicitante_id || undefined,
        solicitanteNome: row.solicitante_nome || undefined,
        solicitanteEmail: row.solicitante_email || undefined,
        atualizadoPorId: row.atualizado_por_id || undefined,
        atualizadoPorNome: row.atualizado_por_nome || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }
    })
  } catch (err) {
    console.error('Erro na chamada carregarSolicitacoesServico:', err)
    return []
  }
}

export async function criarSolicitacaoServico(
  params: CriarSolicitacaoParams,
): Promise<{ solicitacao: SolicitacaoServico | null; error: any }> {
  try {
    const client = supabase as any
    const { data: authData } = await supabase.auth.getUser()
    const currentUser = authData?.user

    const categoriaSolicitacao = params.tipo === 'cotacao_comercial' ? 'cotacao' : 'atendimento'

    const payload: any = {
      construtora_id: params.construtoraId || null,
      cliente_id: params.construtoraId || null,
      categoria_solicitacao: categoriaSolicitacao,
      equipamento_id: params.equipamentoId || null,
      tipo: params.tipo,
      descricao: params.descricao.trim(),
      foto_url: params.fotoUrl || null,
      urgencia: params.urgencia,
      status: 'criada', // v2: fluxo inicia como 'criada'
      tipo_fluxo: params.tipoFluxo || 'ordem_servico',
      origem: params.origem || 'portal_servicos',
      contato_telefone: params.contatoTelefone || null,
      interesse_comercial: params.interesseComercial || null,
      especificacao_tecnica: params.especificacaoTecnica || null,
      recebida_em: new Date().toISOString(),
      solicitante_id: currentUser?.id || null,
      solicitante_nome:
        params.solicitanteNome || currentUser?.email?.split('@')[0] || 'Solicitante',
      solicitante_email: params.solicitanteEmail || currentUser?.email || null,
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await client
      .from('solicitacoes_servico')
      .insert(payload)
      .select(`
        *,
        clientes:cliente_id (id, razao_social, nome_fantasia),
        construtoras:construtora_id (id, nome),
        equipamentos (id, numero_serie, modelo, fabricante, obra_atual_id, obras (id, nome))
      `)
      .single()

    if (error) {
      console.error('Erro ao inserir solicitacao_servico:', error)
      return { solicitacao: null, error }
    }

    const nomeEmpresa =
      data.clientes?.nome_fantasia ||
      data.clientes?.razao_social ||
      data.construtoras?.nome ||
      undefined

    const nova: SolicitacaoServico = {
      id: data.id,
      construtoraId: data.construtora_id || undefined,
      construtoraNome: nomeEmpresa,
      equipamentoId: data.equipamento_id || undefined,
      equipamentoModelo: data.equipamentos
        ? `${data.equipamentos.fabricante || ''} ${data.equipamentos.modelo || ''}`.trim()
        : undefined,
      equipamentoSerie: data.equipamentos?.numero_serie || undefined,
      obraNome: data.equipamentos?.obras?.nome || undefined,
      tipo: data.tipo,
      descricao: data.descricao,
      fotoUrl: data.foto_url || undefined,
      urgencia: data.urgencia,
      status: data.status,
      tipoFluxo: data.tipo_fluxo || 'ordem_servico',
      origem: data.origem || undefined,
      contatoTelefone: data.contato_telefone || undefined,
      interesseComercial: data.interesse_comercial || undefined,
      especificacaoTecnica:
        (data.especificacao_tecnica as EspecificacaoTecnicaCotacao) || undefined,
      respostaOrcamento: data.resposta_orcamento || undefined,
      valorOrcamento: data.valor_orcamento !== null ? Number(data.valor_orcamento) : undefined,
      eventoId: data.evento_id || undefined,
      recebidaEm: data.recebida_em || data.created_at,
      solicitanteId: data.solicitante_id || undefined,
      solicitanteNome: data.solicitante_nome || undefined,
      solicitanteEmail: data.solicitante_email || undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }

    // Disparar notificação em segundo plano para a equipe AltGruas (não bloqueia UI)
    dispararNotificacaoNovaSolicitacao(nova).catch((notifErr) => {
      console.warn('Aviso ao disparar notificação da nova solicitação:', notifErr)
    })

    return { solicitacao: nova, error: null }
  } catch (err) {
    console.error('Exceção em criarSolicitacaoServico:', err)
    return { solicitacao: null, error: err }
  }
}

export async function atualizarStatusSolicitacao(
  params: AtualizarStatusSolicitacaoParams,
): Promise<{ solicitacao: SolicitacaoServico | null; error: any }> {
  try {
    const client = supabase as any
    const { data: authData } = await supabase.auth.getUser()
    const currentUser = authData?.user
    const agora = new Date().toISOString()

    const payload: any = {
      status: params.novoStatus,
      atualizado_por_id: currentUser?.id || null,
      atualizado_por_nome: params.atualizadoPorNome,
      updated_at: agora,
    }

    if (params.novoStatus === 'agendada') {
      payload.agendada_em = agora
    } else if (params.novoStatus === 'em_execucao') {
      payload.em_execucao_em = agora
    } else if (params.novoStatus === 'concluida') {
      payload.concluida_em = agora
    }

    if (params.respostaOrcamento !== undefined) {
      payload.resposta_orcamento = params.respostaOrcamento || null
    }

    if (params.valorOrcamento !== undefined) {
      payload.valor_orcamento = params.valorOrcamento
    }

    if (params.eventoId !== undefined) {
      payload.evento_id = params.eventoId || null
    }

    const { data, error } = await client
      .from('solicitacoes_servico')
      .update(payload)
      .eq('id', params.solicitacaoId)
      .select(`
        *,
        clientes:cliente_id (id, razao_social, nome_fantasia),
        construtoras:construtora_id (id, nome),
        equipamentos (id, numero_serie, modelo, fabricante, obra_atual_id, obras (id, nome))
      `)
      .single()

    if (error) {
      console.error('Erro ao atualizar status da solicitacao_servico:', error)
      return { solicitacao: null, error }
    }

    const nomeEmpresaAtualizada =
      data.clientes?.nome_fantasia ||
      data.clientes?.razao_social ||
      data.construtoras?.nome ||
      undefined

    const atualizada: SolicitacaoServico = {
      id: data.id,
      construtoraId: data.construtora_id || undefined,
      construtoraNome: nomeEmpresaAtualizada,
      equipamentoId: data.equipamento_id || undefined,
      equipamentoModelo: data.equipamentos
        ? `${data.equipamentos.fabricante || ''} ${data.equipamentos.modelo || ''}`.trim()
        : undefined,
      equipamentoSerie: data.equipamentos?.numero_serie || undefined,
      obraNome: data.equipamentos?.obras?.nome || undefined,
      tipo: data.tipo,
      descricao: data.descricao,
      fotoUrl: data.foto_url || undefined,
      urgencia: data.urgencia,
      status: data.status,
      tipoFluxo: data.tipo_fluxo || 'ordem_servico',
      origem: data.origem || undefined,
      contatoTelefone: data.contato_telefone || undefined,
      interesseComercial: data.interesse_comercial || undefined,
      especificacaoTecnica:
        (data.especificacao_tecnica as EspecificacaoTecnicaCotacao) || undefined,
      respostaOrcamento: data.resposta_orcamento || undefined,
      valorOrcamento: data.valor_orcamento !== null ? Number(data.valor_orcamento) : undefined,
      eventoId: data.evento_id || undefined,
      recebidaEm: data.recebida_em,
      agendadaEm: data.agendada_em || undefined,
      emExecucaoEm: data.em_execucao_em || undefined,
      concluidaEm: data.concluida_em || undefined,
      solicitanteId: data.solicitante_id || undefined,
      solicitanteNome: data.solicitante_nome || undefined,
      solicitanteEmail: data.solicitante_email || undefined,
      atualizadoPorId: data.atualizado_por_id || undefined,
      atualizadoPorNome: data.atualizado_por_nome || undefined,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    }

    return { solicitacao: atualizada, error: null }
  } catch (err) {
    console.error('Exceção em atualizarStatusSolicitacao:', err)
    return { solicitacao: null, error: err }
  }
}

export async function excluirSolicitacaoServico(id: string): Promise<boolean> {
  try {
    const client = supabase as any
    const { error } = await client.from('solicitacoes_servico').delete().eq('id', id)
    if (error) {
      console.error('Erro ao excluir solicitação:', error)
      return false
    }
    return true
  } catch (err) {
    console.error('Exceção ao excluir solicitação:', err)
    return false
  }
}

// Disparo de notificação por e-mail para a equipe AltGruas via Edge Function
export async function dispararNotificacaoNovaSolicitacao(
  solicitacao: SolicitacaoServico,
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('notificar-solicitacao-servico', {
      body: {
        solicitacaoId: solicitacao.id,
        tipo: solicitacao.tipo,
        urgencia: solicitacao.urgencia,
        tipoFluxo: solicitacao.tipoFluxo,
        origem: solicitacao.origem,
        contatoTelefone: solicitacao.contatoTelefone,
        interesseComercial: solicitacao.interesseComercial,
        descricao: solicitacao.descricao,
        construtoraNome: solicitacao.construtoraNome || 'Construtora Cliente',
        equipamentoModelo: solicitacao.equipamentoModelo || 'Equipamento não especificado',
        equipamentoSerie: solicitacao.equipamentoSerie || 'S/N',
        obraNome: solicitacao.obraNome || 'Canteiro da Construtora',
        solicitanteNome: solicitacao.solicitanteNome || 'Usuário do Portal',
        solicitanteEmail: solicitacao.solicitanteEmail || '',
        fotoUrl: solicitacao.fotoUrl || null,
        dataHora: new Date().toLocaleString('pt-BR'),
      },
    })

    if (error) {
      console.warn(
        'Falha na invocação da Edge Function notificar-solicitacao-servico:',
        error.message,
      )
      return { success: false, error: error.message }
    }

    return { success: data?.success ?? true }
  } catch (err: any) {
    console.warn(
      'Aviso: Edge Function notificar-solicitacao-servico não respondeu ou erro de rede:',
      err?.message,
    )
    return { success: false, error: err?.message }
  }
}
