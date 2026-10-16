import { supabase } from '@/lib/supabase/client'
import { PopNeRoItem } from '@/types/prontuario'
import { MATRIZ_POP_NERO_DATA } from '@/data/matrizPopNeroData'

/**
 * Serviço de acesso à Matriz POP NeRo.
 * Conecta ao banco de dados Supabase e utiliza o catálogo estático completo
 * como fallback robusto para garantir funcionamento mesmo offline.
 */
export async function carregarPopsNeRo(): Promise<PopNeRoItem[]> {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('pop_nero')
      .select('*')
      .order('numero', { ascending: true })

    if (error || !data || data.length === 0) {
      console.warn('Usando catálogo estático dos 56 POPs NeRo:', error?.message)
      return MATRIZ_POP_NERO_DATA
    }

    return data.map((item: any) => ({
      id: item.id,
      numero: item.numero,
      codigo: item.codigo,
      categoria: item.categoria,
      titulo: item.titulo,
      tiposRegistro: Array.isArray(item.tipos_registro)
        ? item.tipos_registro
        : typeof item.tipos_registro === 'string'
          ? JSON.parse(item.tipos_registro)
          : [],
      quandoRegistrar: item.quando_registrar,
      descricao: item.descricao || undefined,
      revisao: item.revisao || 'Rev. 01',
      dataRevisao: item.data_revisao || '2026-01-15',
      avaliacaoRisco: item.avaliacao_risco || undefined,
      solucaoProcedimento: item.solucao_procedimento || undefined,
      anexoPdfUrl: item.anexo_pdf_url || undefined,
      anexoPdfNome: item.anexo_pdf_nome || undefined,
    }))
  } catch (err) {
    console.warn('Erro ao carregar POPs do Supabase, fallback acionado:', err)
    return MATRIZ_POP_NERO_DATA
  }
}

/**
 * Atualiza a revisão e a data de revisão de um POP NeRo no banco de dados.
 * Restrito para gestores e administradores da AltGruas Control.
 */
export async function atualizarRevisaoPop(
  id: string,
  revisao: string,
  dataRevisao: string,
): Promise<{ sucesso: boolean; erro?: string }> {
  try {
    const client = supabase as any
    const { error } = await client
      .from('pop_nero')
      .update({
        revisao: revisao.trim(),
        data_revisao: dataRevisao,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)

    if (error) {
      console.error('Erro ao atualizar revisão do POP:', error)
      return { sucesso: false, erro: error.message }
    }
    return { sucesso: true }
  } catch (err: any) {
    console.error('Exceção ao atualizar revisão do POP:', err)
    return { sucesso: false, erro: err?.message || 'Falha de comunicação' }
  }
}

export interface AtualizarConteudoPopParams {
  avaliacaoRisco?: string | null
  solucaoProcedimento?: string | null
  anexoPdfUrl?: string | null
  anexoPdfNome?: string | null
  revisao?: string
  dataRevisao?: string
}

/**
 * Atualiza o conteúdo completo do POP (Avaliação de Risco, Solução/Procedimento, Anexo PDF, Revisão).
 * Restrito a gestores e administradores.
 */
export async function atualizarConteudoPop(
  id: string,
  params: AtualizarConteudoPopParams,
): Promise<{ sucesso: boolean; erro?: string }> {
  try {
    const client = supabase as any
    const payload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    }

    if (params.avaliacaoRisco !== undefined) {
      payload.avaliacao_risco = params.avaliacaoRisco?.trim() || null
    }
    if (params.solucaoProcedimento !== undefined) {
      payload.solucao_procedimento = params.solucaoProcedimento?.trim() || null
    }
    if (params.anexoPdfUrl !== undefined) {
      payload.anexo_pdf_url = params.anexoPdfUrl || null
    }
    if (params.anexoPdfNome !== undefined) {
      payload.anexo_pdf_nome = params.anexoPdfNome || null
    }
    if (params.revisao !== undefined) {
      payload.revisao = params.revisao.trim()
    }
    if (params.dataRevisao !== undefined) {
      payload.data_revisao = params.dataRevisao
    }

    const { error } = await client.from('pop_nero').update(payload).eq('id', id)

    if (error) {
      console.error('Erro ao salvar conteúdo do POP:', error)
      return { sucesso: false, erro: error.message }
    }
    return { sucesso: true }
  } catch (err: any) {
    console.error('Exceção ao atualizar conteúdo do POP:', err)
    return { sucesso: false, erro: err?.message || 'Falha de comunicação' }
  }
}
