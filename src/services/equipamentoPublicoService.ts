import { supabase } from '@/lib/supabase/client'

export type StatusManutencaoPublico =
  | 'em_dia'
  | 'atencao'
  | 'pendente'
  | 'sem_informacao'
  | 'em_manutencao'

export interface EquipamentoPublicoInfo {
  id: string
  codigo: string
  fabricante: string
  modelo: string
  tipo: string
  manutencaoStatus: StatusManutencaoPublico
}

/**
 * Consulta a view pública de ficha técnica do equipamento (equipamento_publico_view).
 * Retorna ESTRITAMENTE:
 * - codigo (identificador da etiqueta / número de série público)
 * - fabricante (marca)
 * - modelo
 * - tipo (grua_ascensional, grua_torre_fixa, elevador_cremalheira)
 * - manutencaoStatus (em_dia, atencao, pendente, sem_informacao, em_manutencao)
 *
 * Não expõe dados confidenciais (cliente, obra, custos, eventos, histórico, fotos, docs).
 */
export async function carregarEquipamentoPublico(
  codigo: string,
): Promise<EquipamentoPublicoInfo | null> {
  if (!codigo) return null

  const codigoLimpo = codigo.trim()
  if (!codigoLimpo) return null

  try {
    const client = supabase as any
    const { data, error } = await client
      .from('equipamento_publico_view')
      .select('id, codigo, fabricante, modelo, tipo, manutencao_status')
      .ilike('codigo', codigoLimpo)
      .maybeSingle()

    if (error || !data) {
      return null
    }

    return {
      id: data.id,
      codigo: data.codigo || codigoLimpo,
      fabricante: data.fabricante || 'Não informado',
      modelo: data.modelo || 'Não informado',
      tipo: data.tipo || 'grua',
      manutencaoStatus: (data.manutencao_status as StatusManutencaoPublico) || 'sem_informacao',
    }
  } catch (err) {
    console.error('Erro ao consultar ficha pública do equipamento:', err)
    return null
  }
}
