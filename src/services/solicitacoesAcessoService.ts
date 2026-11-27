import { supabase } from '@/lib/supabase/client'
import {
  SolicitacaoAcesso,
  PapelPretendidoAcesso,
  StatusSolicitacaoAcesso,
} from '@/types/prontuario'

export interface CriarSolicitacaoAcessoParams {
  nome: string
  email: string
  telefone: string
  empresa: string
  obra?: string
  papelPretendido: PapelPretendidoAcesso
  observacao?: string
  honeypot?: string // Campo anti-spam armadilha
}

export interface AtualizarStatusAcessoParams {
  id: string
  status: StatusSolicitacaoAcesso
  motivoRecusa?: string
  aprovadoPorId?: string
  aprovadoPorNome?: string
  usuarioCriadoId?: string
}

// Chave local de controle simples de taxa de envio anti-spam
const STORAGE_RATE_KEY = 'altgruas_ultimo_envio_solicitacao_acesso'
const INTERVALO_MINIMO_MS = 15000 // 15 segundos entre envios do mesmo navegador

/**
 * Cria uma nova solicitação de acesso (PÚBLICO - não cria conta de usuário).
 * Inclui proteção anti-spam via honeypot e rate limit de envio.
 */
export async function criarSolicitacaoAcesso(
  params: CriarSolicitacaoAcessoParams,
): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    // 1. Verificação Honeypot (robôs costumam preencher todos os campos invisíveis)
    if (params.honeypot && params.honeypot.trim().length > 0) {
      console.warn(
        '[Anti-Spam] Tentativa de submissão com honeypot preenchido descartada silenciosamente.',
      )
      // Retorna sucesso aparente para enganar o bot sem poluir o banco
      return { ok: true, id: 'honeypot-blocked' }
    }

    // 2. Rate limit simples no navegador
    const agora = Date.now()
    const ultimoEnvioStr = localStorage.getItem(STORAGE_RATE_KEY)
    if (ultimoEnvioStr) {
      const ultimoEnvio = parseInt(ultimoEnvioStr, 10)
      if (!isNaN(ultimoEnvio) && agora - ultimoEnvio < INTERVALO_MINIMO_MS) {
        return {
          ok: false,
          error: 'Por favor, aguarde alguns instantes antes de enviar uma nova solicitação.',
        }
      }
    }

    // 3. Validações mínimas de integridade
    const nomeLimpo = (params.nome || '').trim()
    const emailLimpo = (params.email || '').trim().toLowerCase()
    const telefoneLimpo = (params.telefone || '').trim()
    const empresaLimpa = (params.empresa || '').trim()

    if (nomeLimpo.length < 2) {
      return { ok: false, error: 'Informe seu nome completo.' }
    }
    if (!emailLimpo.includes('@') || !emailLimpo.includes('.')) {
      return { ok: false, error: 'Informe um e-mail válido.' }
    }
    if (telefoneLimpo.length < 8) {
      return { ok: false, error: 'Informe um telefone/WhatsApp válido.' }
    }
    if (empresaLimpa.length < 2) {
      return { ok: false, error: 'Informe o nome da sua empresa/construtora.' }
    }

    // 4. Inserção na tabela solicitacoes_acesso
    // Não encadeamos .select('id') porque a leitura (SELECT) é restrita a admin/gestor interno.
    // Em Postgres RLS, um INSERT com RETURNING/SELECT requer política de SELECT para a linha inserida;
    // usuários públicos/anônimos não têm permissão de leitura por segurança e privacidade.
    const { error } = await supabase.from('solicitacoes_acesso').insert({
      nome: nomeLimpo,
      email: emailLimpo,
      telefone: telefoneLimpo,
      empresa: empresaLimpa,
      obra: params.obra?.trim() || null,
      papel_pretendido: params.papelPretendido,
      observacao: params.observacao?.trim() || null,
      status: 'pendente',
    })

    if (error) {
      console.error('Erro ao registrar solicitação de acesso:', error)
      // Mensagem sempre visível ao solicitante (nunca falha em silêncio),
      // sempre com os contatos fixos da AltGruas como plano B.
      const detalhe = error.message ? ` (${error.message})` : ''
      const msgAmigavel =
        'Não foi possível registrar sua solicitação agora. Por favor, entre em contato direto com o Plantão AltGruas pelos contatos exibidos nesta tela.' +
        detalhe
      return { ok: false, error: msgAmigavel }
    }

    // Registra carimbo de envio para rate limit
    try {
      localStorage.setItem(STORAGE_RATE_KEY, agora.toString())
    } catch {
      // Ignora erro de storage restrito
    }

    // 5. Dispara notificação assíncrona para a equipe AltGruas (Edge Function + Alerta)
    dispararNotificacaoNovaSolicitacaoAcesso({
      nome: nomeLimpo,
      email: emailLimpo,
      telefone: telefoneLimpo,
      empresa: empresaLimpa,
      obra: params.obra?.trim(),
      papelPretendido: params.papelPretendido,
      observacao: params.observacao?.trim(),
      dataHora: new Date().toLocaleString('pt-BR'),
    }).catch((err) => {
      console.warn('Falha silenciosa ao notificar solicitação de acesso:', err)
    })

    return { ok: true }
  } catch (err: any) {
    console.error('Exceção ao criar solicitação de acesso:', err)
    return { ok: false, error: err?.message || 'Falha de conexão ao enviar solicitação.' }
  }
}

/**
 * Notificação ao Plantão AltGruas via Edge Function (suporte@altgruas.com.br).
 * NUNCA envia e-mail ao solicitante.
 */
export async function dispararNotificacaoNovaSolicitacaoAcesso(payload: {
  solicitacaoId?: string
  nome: string
  email: string
  telefone: string
  empresa: string
  obra?: string
  papelPretendido: string
  observacao?: string
  dataHora?: string
}) {
  try {
    const res = await supabase.functions.invoke('notificar-solicitacao-acesso', {
      body: payload,
    })

    if (res.error) {
      console.warn('Alerta Edge Function de acesso retornou aviso:', res.error)
    }
    return res.data
  } catch (err) {
    console.warn('Não foi possível contatar Edge Function de notificação:', err)
    return null
  }
}

/**
 * Carrega lista de solicitações de acesso (apenas admin/gestor interno).
 */
export async function carregarSolicitacoesAcesso(): Promise<SolicitacaoAcesso[]> {
  try {
    const { data, error } = await supabase
      .from('solicitacoes_acesso')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Erro ao carregar solicitações de acesso:', error)
      return []
    }

    return (data || []).map(
      (row: any): SolicitacaoAcesso => ({
        id: row.id,
        nome: row.nome,
        email: row.email,
        telefone: row.telefone,
        empresa: row.empresa,
        obra: row.obra || undefined,
        papelPretendido: row.papel_pretendido as PapelPretendidoAcesso,
        observacao: row.observacao || undefined,
        status: row.status as StatusSolicitacaoAcesso,
        motivoRecusa: row.motivo_recusa || undefined,
        aprovadoPorId: row.aprovado_por_id || undefined,
        aprovadoPorNome: row.aprovado_por_nome || undefined,
        usuarioCriadoId: row.usuario_criado_id || undefined,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }),
    )
  } catch (err) {
    console.error('Falha de conexão ao carregar solicitações de acesso:', err)
    return []
  }
}

/**
 * Atualiza o status de uma solicitação de acesso (aprovar/recusar/converter).
 */
export async function atualizarStatusSolicitacaoAcesso(
  params: AtualizarStatusAcessoParams,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const updatePayload: any = {
      status: params.status,
    }

    if (params.motivoRecusa !== undefined) {
      updatePayload.motivo_recusa = params.motivoRecusa
    }
    if (params.aprovadoPorId !== undefined) {
      updatePayload.aprovado_por_id = params.aprovadoPorId
    }
    if (params.aprovadoPorNome !== undefined) {
      updatePayload.aprovado_por_nome = params.aprovadoPorNome
    }
    if (params.usuarioCriadoId !== undefined) {
      updatePayload.usuario_criado_id = params.usuarioCriadoId
    }

    const { error } = await supabase
      .from('solicitacoes_acesso')
      .update(updatePayload)
      .eq('id', params.id)

    if (error) {
      console.error('Erro ao atualizar status da solicitação de acesso:', error)
      return { ok: false, error: error.message }
    }

    return { ok: true }
  } catch (err: any) {
    console.error('Exceção ao atualizar status da solicitação de acesso:', err)
    return { ok: false, error: err?.message || 'Falha ao atualizar status.' }
  }
}

/**
 * Exclusão de solicitação de acesso (exclusivo admin).
 */
export async function excluirSolicitacaoAcesso(
  id: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await supabase.from('solicitacoes_acesso').delete().eq('id', id)
    if (error) {
      return { ok: false, error: error.message }
    }
    return { ok: true }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Erro ao excluir solicitação.' }
  }
}
