import { supabase } from '@/lib/supabase/client'
import { Cliente, TipoCliente } from '@/types/prontuario'

export const mapearClienteDb = (row: any): Cliente => ({
  id: row.id,
  razaoSocial: row.razao_social || row.nome || 'Cliente sem razão social',
  nomeFantasia: row.nome_fantasia || row.razao_social || row.nome,
  cnpj: row.cnpj || '',
  tipo: (row.tipo as TipoCliente) || 'construtora',
  representanteLegal: row.representante_legal || row.contato || '',
  email: row.email || '',
  telefone: row.telefone || '',
  endereco: row.endereco || '',
  clienteBase: row.cliente_base ?? true,
  clienteNero: row.cliente_nero ?? false,
  statusComercial: row.status_comercial || 'ativo',
  createdAt: row.created_at,
  updatedAt: row.updated_at,
})

export const carregarClientes = async (): Promise<Cliente[]> => {
  try {
    const client = supabase as any
    const { data, error } = await client
      .from('clientes')
      .select('*')
      .order('razao_social', { ascending: true })

    if (error) {
      console.error('Erro ao carregar clientes da tabela clientes:', error.message)
      return []
    }

    return (data || []).map(mapearClienteDb)
  } catch (err) {
    console.error('Falha ao carregar clientes:', err)
    return []
  }
}

export const salvarCliente = async (
  cliente: Partial<Cliente> & { razaoSocial: string; tipo: TipoCliente },
): Promise<Cliente | null> => {
  try {
    const client = supabase as any
    const { data: sessionData } = await supabase.auth.getSession()
    const currentUserId = sessionData?.session?.user?.id || null

    const payload: any = {
      razao_social: cliente.razaoSocial,
      nome_fantasia: cliente.nomeFantasia || cliente.razaoSocial,
      cnpj: cliente.cnpj || null,
      tipo: cliente.tipo,
      representante_legal: cliente.representanteLegal || '',
      email: cliente.email || null,
      telefone: cliente.telefone || null,
      endereco: cliente.endereco || null,
      cliente_base: cliente.clienteBase ?? true,
      cliente_nero: cliente.clienteNero ?? false,
      status_comercial: cliente.statusComercial || 'ativo',
    }

    if (!cliente.id && currentUserId) {
      payload.criado_por_id = currentUserId
    }

    if ((cliente as any).gestoresIds && Array.isArray((cliente as any).gestoresIds)) {
      payload.gestores_ids = Array.from(
        new Set(((cliente as any).gestoresIds || []).filter(Boolean)),
      )
    }

    if (cliente.id) {
      const { data, error } = await client
        .from('clientes')
        .update(payload)
        .eq('id', cliente.id)
        .select()
        .single()

      if (error) throw error
      return mapearClienteDb(data)
    } else {
      const { data, error } = await client.from('clientes').insert(payload).select().single()

      if (error) throw error
      return mapearClienteDb(data)
    }
  } catch (err) {
    console.error('Erro ao salvar cliente:', err)
    throw err
  }
}

export const excluirCliente = async (id: string): Promise<boolean> => {
  try {
    const client = supabase as any
    const { error } = await client.from('clientes').delete().eq('id', id)
    if (error) throw error
    return true
  } catch (err) {
    console.error('Erro ao excluir cliente:', err)
    throw err
  }
}
