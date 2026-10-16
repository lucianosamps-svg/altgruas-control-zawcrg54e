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
    }))
  } catch (err) {
    console.warn('Erro ao carregar POPs do Supabase, fallback acionado:', err)
    return MATRIZ_POP_NERO_DATA
  }
}
