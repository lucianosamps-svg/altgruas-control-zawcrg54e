// AVOID UPDATING THIS FILE DIRECTLY. It is automatically generated.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.17'
  }
  public: {
    Tables: {
      agendamentos: {
        Row: {
          assinatura_responsavel: string
          assinatura_responsavel_em: string | null
          checkin: Json | null
          checklist: Json | null
          checkout: Json | null
          ciencia_materiais: Json | null
          codigo: string
          created_at: string
          criado_offline: boolean
          criado_por_id: string | null
          data: string
          equipamento_codigo: string
          equipamento_id: string | null
          equipe_ids: string[]
          finalizado_em: string | null
          fotos: Json | null
          horario: string
          id: string
          iniciado_em: string | null
          janela_fim: string
          janela_inicio: string
          motivo_nao_execucao: string
          obra_contato: string
          obra_endereco: string
          obra_id: string | null
          obra_nome: string
          obra_responsavel: string
          observacoes_iniciais: string | null
          prioridade: string
          relatorio_id: string | null
          solicitacao_id: string | null
          status: string
          tecnico: string
          tecnico_id: string | null
          tecnicos_ids: string[]
          tecnicos_nomes: string[]
          tipo_servico: string
          updated_at: string
        }
        Insert: {
          assinatura_responsavel?: string
          assinatura_responsavel_em?: string | null
          checkin?: Json | null
          checklist?: Json | null
          checkout?: Json | null
          ciencia_materiais?: Json | null
          codigo?: string
          created_at?: string
          criado_offline?: boolean
          criado_por_id?: string | null
          data?: string
          equipamento_codigo?: string
          equipamento_id?: string | null
          equipe_ids?: string[]
          finalizado_em?: string | null
          fotos?: Json | null
          horario?: string
          id?: string
          iniciado_em?: string | null
          janela_fim?: string
          janela_inicio?: string
          motivo_nao_execucao?: string
          obra_contato?: string
          obra_endereco?: string
          obra_id?: string | null
          obra_nome?: string
          obra_responsavel?: string
          observacoes_iniciais?: string | null
          prioridade?: string
          relatorio_id?: string | null
          solicitacao_id?: string | null
          status?: string
          tecnico?: string
          tecnico_id?: string | null
          tecnicos_ids?: string[]
          tecnicos_nomes?: string[]
          tipo_servico: string
          updated_at?: string
        }
        Update: {
          assinatura_responsavel?: string
          assinatura_responsavel_em?: string | null
          checkin?: Json | null
          checklist?: Json | null
          checkout?: Json | null
          ciencia_materiais?: Json | null
          codigo?: string
          created_at?: string
          criado_offline?: boolean
          criado_por_id?: string | null
          data?: string
          equipamento_codigo?: string
          equipamento_id?: string | null
          equipe_ids?: string[]
          finalizado_em?: string | null
          fotos?: Json | null
          horario?: string
          id?: string
          iniciado_em?: string | null
          janela_fim?: string
          janela_inicio?: string
          motivo_nao_execucao?: string
          obra_contato?: string
          obra_endereco?: string
          obra_id?: string | null
          obra_nome?: string
          obra_responsavel?: string
          observacoes_iniciais?: string | null
          prioridade?: string
          relatorio_id?: string | null
          solicitacao_id?: string | null
          status?: string
          tecnico?: string
          tecnico_id?: string | null
          tecnicos_ids?: string[]
          tecnicos_nomes?: string[]
          tipo_servico?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'agendamentos_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamento_publico_view'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'agendamentos_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamentos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'agendamentos_obra_id_fkey'
            columns: ['obra_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'agendamentos_solicitacao_id_fkey'
            columns: ['solicitacao_id']
            isOneToOne: false
            referencedRelation: 'solicitacoes_servico'
            referencedColumns: ['id']
          },
        ]
      }
      alerta_configs: {
        Row: {
          alertas_resolvidos: Json
          id: string
          intervalo_preventiva_horas: number
          intervalo_preventiva_meses: number
          limiar_atencao_dias: number
          limiar_critico_dias: number
          limiar_moderado_dias: number
          updated_at: string
        }
        Insert: {
          alertas_resolvidos?: Json
          id?: string
          intervalo_preventiva_horas?: number
          intervalo_preventiva_meses?: number
          limiar_atencao_dias?: number
          limiar_critico_dias?: number
          limiar_moderado_dias?: number
          updated_at?: string
        }
        Update: {
          alertas_resolvidos?: Json
          id?: string
          intervalo_preventiva_horas?: number
          intervalo_preventiva_meses?: number
          limiar_atencao_dias?: number
          limiar_critico_dias?: number
          limiar_moderado_dias?: number
          updated_at?: string
        }
        Relationships: []
      }
      asaas_cobrancas: {
        Row: {
          asaas_payment_id: string
          assinatura_id: string
          bank_slip_url: string | null
          billing_type: string
          ciclo_referencia: string | null
          created_at: string
          due_date: string
          id: string
          invoice_url: string | null
          pix_payload: string | null
          pix_qr_code: string | null
          status: string
          updated_at: string
          valor: number
        }
        Insert: {
          asaas_payment_id: string
          assinatura_id: string
          bank_slip_url?: string | null
          billing_type: string
          ciclo_referencia?: string | null
          created_at?: string
          due_date: string
          id?: string
          invoice_url?: string | null
          pix_payload?: string | null
          pix_qr_code?: string | null
          status?: string
          updated_at?: string
          valor: number
        }
        Update: {
          asaas_payment_id?: string
          assinatura_id?: string
          bank_slip_url?: string | null
          billing_type?: string
          ciclo_referencia?: string | null
          created_at?: string
          due_date?: string
          id?: string
          invoice_url?: string | null
          pix_payload?: string | null
          pix_qr_code?: string | null
          status?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: 'asaas_cobrancas_assinatura_id_fkey'
            columns: ['assinatura_id']
            isOneToOne: false
            referencedRelation: 'assinaturas_whitelabel'
            referencedColumns: ['id']
          },
        ]
      }
      asaas_eventos: {
        Row: {
          asaas_event_id: string
          asaas_payment_id: string | null
          event_type: string
          id: string
          payload: Json
          processado: boolean
          recebido_em: string
          resultado: string | null
        }
        Insert: {
          asaas_event_id: string
          asaas_payment_id?: string | null
          event_type: string
          id?: string
          payload: Json
          processado?: boolean
          recebido_em?: string
          resultado?: string | null
        }
        Update: {
          asaas_event_id?: string
          asaas_payment_id?: string | null
          event_type?: string
          id?: string
          payload?: Json
          processado?: boolean
          recebido_em?: string
          resultado?: string | null
        }
        Relationships: []
      }
      assinaturas_whitelabel: {
        Row: {
          asaas_customer_id: string | null
          aviso_previo_dias: number
          banco_pix_admin: string | null
          brand_cor: string | null
          brand_logo_url: string | null
          brand_nome: string | null
          chave_pix_admin: string | null
          ciclo_dias: number
          cliente_id: string | null
          cnpj: string | null
          created_at: string
          criado_por_id: string | null
          data_fim_minimo: string | null
          data_inicio: string
          data_vencimento: string
          desconto_percentual: number
          empresa_nome: string
          faixa: string | null
          id: string
          marca_propria: boolean
          multa_rescisao_percentual: number
          observacoes: string | null
          prazo_minimo_meses: number
          qtd_equipamentos: number | null
          responsavel_email: string | null
          responsavel_nome: string | null
          responsavel_telefone: string | null
          setup_devolvivel: boolean
          status: string
          titular_pix_admin: string | null
          updated_at: string
          valor_mensal: number
          valor_mensal_base: number | null
          valor_setup: number
        }
        Insert: {
          asaas_customer_id?: string | null
          aviso_previo_dias?: number
          banco_pix_admin?: string | null
          brand_cor?: string | null
          brand_logo_url?: string | null
          brand_nome?: string | null
          chave_pix_admin?: string | null
          ciclo_dias?: number
          cliente_id?: string | null
          cnpj?: string | null
          created_at?: string
          criado_por_id?: string | null
          data_fim_minimo?: string | null
          data_inicio?: string
          data_vencimento?: string
          desconto_percentual?: number
          empresa_nome: string
          faixa?: string | null
          id?: string
          marca_propria?: boolean
          multa_rescisao_percentual?: number
          observacoes?: string | null
          prazo_minimo_meses?: number
          qtd_equipamentos?: number | null
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_telefone?: string | null
          setup_devolvivel?: boolean
          status?: string
          titular_pix_admin?: string | null
          updated_at?: string
          valor_mensal: number
          valor_mensal_base?: number | null
          valor_setup?: number
        }
        Update: {
          asaas_customer_id?: string | null
          aviso_previo_dias?: number
          banco_pix_admin?: string | null
          brand_cor?: string | null
          brand_logo_url?: string | null
          brand_nome?: string | null
          chave_pix_admin?: string | null
          ciclo_dias?: number
          cliente_id?: string | null
          cnpj?: string | null
          created_at?: string
          criado_por_id?: string | null
          data_fim_minimo?: string | null
          data_inicio?: string
          data_vencimento?: string
          desconto_percentual?: number
          empresa_nome?: string
          faixa?: string | null
          id?: string
          marca_propria?: boolean
          multa_rescisao_percentual?: number
          observacoes?: string | null
          prazo_minimo_meses?: number
          qtd_equipamentos?: number | null
          responsavel_email?: string | null
          responsavel_nome?: string | null
          responsavel_telefone?: string | null
          setup_devolvivel?: boolean
          status?: string
          titular_pix_admin?: string | null
          updated_at?: string
          valor_mensal?: number
          valor_mensal_base?: number | null
          valor_setup?: number
        }
        Relationships: [
          {
            foreignKeyName: 'assinaturas_whitelabel_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'assinaturas_whitelabel_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_carteira_gestor'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'assinaturas_whitelabel_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_gestor_carteira'
            referencedColumns: ['cliente_id']
          },
        ]
      }
      auditoria_acessos: {
        Row: {
          acao: string
          construtora_id: string | null
          construtora_nome: string
          created_at: string
          criado_por_id: string | null
          documento_id: string
          documento_nome: string
          id: string
          ip_address: string | null
          tipo_documento: string
          user_agent: string | null
          usuario_email: string
          usuario_id: string | null
          usuario_nome: string
          usuario_papel: string
        }
        Insert: {
          acao: string
          construtora_id?: string | null
          construtora_nome?: string
          created_at?: string
          criado_por_id?: string | null
          documento_id?: string
          documento_nome: string
          id?: string
          ip_address?: string | null
          tipo_documento: string
          user_agent?: string | null
          usuario_email?: string
          usuario_id?: string | null
          usuario_nome?: string
          usuario_papel?: string
        }
        Update: {
          acao?: string
          construtora_id?: string | null
          construtora_nome?: string
          created_at?: string
          criado_por_id?: string | null
          documento_id?: string
          documento_nome?: string
          id?: string
          ip_address?: string | null
          tipo_documento?: string
          user_agent?: string | null
          usuario_email?: string
          usuario_id?: string | null
          usuario_nome?: string
          usuario_papel?: string
        }
        Relationships: []
      }
      chamados_suporte: {
        Row: {
          anexo_url: string | null
          created_at: string
          descricao: string
          id: string
          navegador: string | null
          prioridade: string | null
          respondido_em: string | null
          resposta: string | null
          status: string
          tela: string | null
          tipo: string
          titulo: string
          updated_at: string
          usuario_id: string | null
          versao_app: string | null
        }
        Insert: {
          anexo_url?: string | null
          created_at?: string
          descricao: string
          id?: string
          navegador?: string | null
          prioridade?: string | null
          respondido_em?: string | null
          resposta?: string | null
          status?: string
          tela?: string | null
          tipo: string
          titulo: string
          updated_at?: string
          usuario_id?: string | null
          versao_app?: string | null
        }
        Update: {
          anexo_url?: string | null
          created_at?: string
          descricao?: string
          id?: string
          navegador?: string | null
          prioridade?: string | null
          respondido_em?: string | null
          resposta?: string | null
          status?: string
          tela?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
          usuario_id?: string | null
          versao_app?: string | null
        }
        Relationships: []
      }
      clientes: {
        Row: {
          cliente_base: boolean
          cliente_nero: boolean
          cnpj: string | null
          created_at: string
          criado_por_id: string | null
          email: string | null
          endereco: string | null
          gestor_parceiro_id: string | null
          gestores_ids: string[]
          id: string
          nome_fantasia: string | null
          portal_brand_cor: string | null
          portal_brand_logo_url: string | null
          portal_brand_nome: string | null
          razao_social: string
          representante_legal: string | null
          status_comercial: string
          telefone: string | null
          tipo: string
          uf: string | null
          updated_at: string
          valor_mensal_servico: number
        }
        Insert: {
          cliente_base?: boolean
          cliente_nero?: boolean
          cnpj?: string | null
          created_at?: string
          criado_por_id?: string | null
          email?: string | null
          endereco?: string | null
          gestor_parceiro_id?: string | null
          gestores_ids?: string[]
          id?: string
          nome_fantasia?: string | null
          portal_brand_cor?: string | null
          portal_brand_logo_url?: string | null
          portal_brand_nome?: string | null
          razao_social: string
          representante_legal?: string | null
          status_comercial?: string
          telefone?: string | null
          tipo: string
          uf?: string | null
          updated_at?: string
          valor_mensal_servico?: number
        }
        Update: {
          cliente_base?: boolean
          cliente_nero?: boolean
          cnpj?: string | null
          created_at?: string
          criado_por_id?: string | null
          email?: string | null
          endereco?: string | null
          gestor_parceiro_id?: string | null
          gestores_ids?: string[]
          id?: string
          nome_fantasia?: string | null
          portal_brand_cor?: string | null
          portal_brand_logo_url?: string | null
          portal_brand_nome?: string | null
          razao_social?: string
          representante_legal?: string | null
          status_comercial?: string
          telefone?: string | null
          tipo?: string
          uf?: string | null
          updated_at?: string
          valor_mensal_servico?: number
        }
        Relationships: [
          {
            foreignKeyName: 'clientes_gestor_parceiro_id_fkey'
            columns: ['gestor_parceiro_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'clientes_gestor_parceiro_id_fkey'
            columns: ['gestor_parceiro_id']
            isOneToOne: false
            referencedRelation: 'vw_canais_resumo'
            referencedColumns: ['profile_id']
          },
        ]
      }
      construtoras: {
        Row: {
          cliente_base: boolean
          cliente_nero: boolean
          cnpj: string | null
          contato: string | null
          created_at: string
          criado_por_id: string | null
          decisao_encerramento: string | null
          demo_ativado_em: string | null
          email: string | null
          endereco: string | null
          gestor_parceiro_id: string | null
          id: string
          nome: string
          perfil_acesso: string | null
          status_comercial: string | null
          telefone: string | null
          updated_at: string
        }
        Insert: {
          cliente_base?: boolean
          cliente_nero?: boolean
          cnpj?: string | null
          contato?: string | null
          created_at?: string
          criado_por_id?: string | null
          decisao_encerramento?: string | null
          demo_ativado_em?: string | null
          email?: string | null
          endereco?: string | null
          gestor_parceiro_id?: string | null
          id?: string
          nome: string
          perfil_acesso?: string | null
          status_comercial?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          cliente_base?: boolean
          cliente_nero?: boolean
          cnpj?: string | null
          contato?: string | null
          created_at?: string
          criado_por_id?: string | null
          decisao_encerramento?: string | null
          demo_ativado_em?: string | null
          email?: string | null
          endereco?: string | null
          gestor_parceiro_id?: string | null
          id?: string
          nome?: string
          perfil_acesso?: string | null
          status_comercial?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      contratos: {
        Row: {
          aditivos: Json
          arquivo_assinado_nome: string
          arquivo_assinado_url: string
          construtora_id: string
          created_at: string
          criado_por_id: string | null
          data_fim: string | null
          data_inicio: string
          escopo_servico: string | null
          id: string
          numero_contrato: string
          observacoes: string | null
          status: string
          titulo: string
          updated_at: string
        }
        Insert: {
          aditivos?: Json
          arquivo_assinado_nome?: string
          arquivo_assinado_url: string
          construtora_id: string
          created_at?: string
          criado_por_id?: string | null
          data_fim?: string | null
          data_inicio: string
          escopo_servico?: string | null
          id?: string
          numero_contrato?: string
          observacoes?: string | null
          status?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          aditivos?: Json
          arquivo_assinado_nome?: string
          arquivo_assinado_url?: string
          construtora_id?: string
          created_at?: string
          criado_por_id?: string | null
          data_fim?: string | null
          data_inicio?: string
          escopo_servico?: string | null
          id?: string
          numero_contrato?: string
          observacoes?: string | null
          status?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      documentos: {
        Row: {
          arquivo_url: string | null
          created_at: string | null
          criado_por_id: string | null
          data_emissao: string | null
          equipamento_id: string
          id: string
          nome_arquivo: string
          numero_registro: string | null
          tamanho: string | null
          tipo: string
          updated_at: string
          validade: string | null
        }
        Insert: {
          arquivo_url?: string | null
          created_at?: string | null
          criado_por_id?: string | null
          data_emissao?: string | null
          equipamento_id: string
          id?: string
          nome_arquivo?: string
          numero_registro?: string | null
          tamanho?: string | null
          tipo: string
          updated_at?: string
          validade?: string | null
        }
        Update: {
          arquivo_url?: string | null
          created_at?: string | null
          criado_por_id?: string | null
          data_emissao?: string | null
          equipamento_id?: string
          id?: string
          nome_arquivo?: string
          numero_registro?: string | null
          tamanho?: string | null
          tipo?: string
          updated_at?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'documentos_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamento_publico_view'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'documentos_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamentos'
            referencedColumns: ['id']
          },
        ]
      }
      documentos_empresa: {
        Row: {
          arquivo_url: string
          categoria: string
          created_at: string
          criado_por_id: string | null
          data_emissao: string
          data_vencimento: string | null
          descricao: string | null
          documento_pai_id: string | null
          id: string
          nome: string
          nome_arquivo: string
          sem_validade: boolean
          status: string
          substituido_por_id: string | null
          tamanho: string | null
          updated_at: string
          versao: number
          versao_atual: boolean
        }
        Insert: {
          arquivo_url: string
          categoria: string
          created_at?: string
          criado_por_id?: string | null
          data_emissao: string
          data_vencimento?: string | null
          descricao?: string | null
          documento_pai_id?: string | null
          id?: string
          nome: string
          nome_arquivo?: string
          sem_validade?: boolean
          status?: string
          substituido_por_id?: string | null
          tamanho?: string | null
          updated_at?: string
          versao?: number
          versao_atual?: boolean
        }
        Update: {
          arquivo_url?: string
          categoria?: string
          created_at?: string
          criado_por_id?: string | null
          data_emissao?: string
          data_vencimento?: string | null
          descricao?: string | null
          documento_pai_id?: string | null
          id?: string
          nome?: string
          nome_arquivo?: string
          sem_validade?: boolean
          status?: string
          substituido_por_id?: string | null
          tamanho?: string | null
          updated_at?: string
          versao?: number
          versao_atual?: boolean
        }
        Relationships: [
          {
            foreignKeyName: 'documentos_empresa_documento_pai_id_fkey'
            columns: ['documento_pai_id']
            isOneToOne: false
            referencedRelation: 'documentos_empresa'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'documentos_empresa_substituido_por_id_fkey'
            columns: ['substituido_por_id']
            isOneToOne: false
            referencedRelation: 'documentos_empresa'
            referencedColumns: ['id']
          },
        ]
      }
      envios_documentos: {
        Row: {
          canal_envio: string
          construtora_id: string
          contrato_id: string | null
          created_at: string
          criado_por_id: string | null
          destinatario_email: string
          destinatario_nome: string
          enviado_por_id: string | null
          enviado_por_nome: string
          id: string
          obra_id: string | null
          observacoes: string | null
          pacote_id: string | null
          resumo_itens: Json
          status_envio: string
          titulo: string
          versao_enviada: number
        }
        Insert: {
          canal_envio?: string
          construtora_id: string
          contrato_id?: string | null
          created_at?: string
          criado_por_id?: string | null
          destinatario_email?: string
          destinatario_nome?: string
          enviado_por_id?: string | null
          enviado_por_nome?: string
          id?: string
          obra_id?: string | null
          observacoes?: string | null
          pacote_id?: string | null
          resumo_itens?: Json
          status_envio?: string
          titulo: string
          versao_enviada?: number
        }
        Update: {
          canal_envio?: string
          construtora_id?: string
          contrato_id?: string | null
          created_at?: string
          criado_por_id?: string | null
          destinatario_email?: string
          destinatario_nome?: string
          enviado_por_id?: string | null
          enviado_por_nome?: string
          id?: string
          obra_id?: string | null
          observacoes?: string | null
          pacote_id?: string | null
          resumo_itens?: Json
          status_envio?: string
          titulo?: string
          versao_enviada?: number
        }
        Relationships: [
          {
            foreignKeyName: 'envios_documentos_contrato_id_fkey'
            columns: ['contrato_id']
            isOneToOne: false
            referencedRelation: 'contratos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'envios_documentos_obra_id_fkey'
            columns: ['obra_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'envios_documentos_pacote_id_fkey'
            columns: ['pacote_id']
            isOneToOne: false
            referencedRelation: 'pacotes_fechamento'
            referencedColumns: ['id']
          },
        ]
      }
      equipamentos: {
        Row: {
          altura_maxima: string
          altura_maxima_m: number | null
          ano_fabricacao: number | null
          capacidade_carga: string
          capacidade_kg: number | null
          created_at: string | null
          criado_por_id: string | null
          data_aquisicao: string | null
          fabricante: string
          horas_uso: number
          id: string
          localizacao_detalhe: string | null
          localizacao_tipo: string | null
          modelo: string
          modelo_id: string | null
          numero_serie: string
          obra_atual_id: string | null
          proprietario_cliente_id: string | null
          proprietario_nome: string | null
          proprietario_tipo: string | null
          responsavel_tecnico: string
          status: string | null
          tipo: string
          updated_at: string
        }
        Insert: {
          altura_maxima?: string
          altura_maxima_m?: number | null
          ano_fabricacao?: number | null
          capacidade_carga?: string
          capacidade_kg?: number | null
          created_at?: string | null
          criado_por_id?: string | null
          data_aquisicao?: string | null
          fabricante: string
          horas_uso?: number
          id?: string
          localizacao_detalhe?: string | null
          localizacao_tipo?: string | null
          modelo: string
          modelo_id?: string | null
          numero_serie: string
          obra_atual_id?: string | null
          proprietario_cliente_id?: string | null
          proprietario_nome?: string | null
          proprietario_tipo?: string | null
          responsavel_tecnico?: string
          status?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          altura_maxima?: string
          altura_maxima_m?: number | null
          ano_fabricacao?: number | null
          capacidade_carga?: string
          capacidade_kg?: number | null
          created_at?: string | null
          criado_por_id?: string | null
          data_aquisicao?: string | null
          fabricante?: string
          horas_uso?: number
          id?: string
          localizacao_detalhe?: string | null
          localizacao_tipo?: string | null
          modelo?: string
          modelo_id?: string | null
          numero_serie?: string
          obra_atual_id?: string | null
          proprietario_cliente_id?: string | null
          proprietario_nome?: string | null
          proprietario_tipo?: string | null
          responsavel_tecnico?: string
          status?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'equipamentos_modelo_id_fkey'
            columns: ['modelo_id']
            isOneToOne: false
            referencedRelation: 'modelos_equipamento'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'equipamentos_obra_atual_id_fkey'
            columns: ['obra_atual_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'equipamentos_proprietario_cliente_id_fkey'
            columns: ['proprietario_cliente_id']
            isOneToOne: false
            referencedRelation: 'clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'equipamentos_proprietario_cliente_id_fkey'
            columns: ['proprietario_cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_carteira_gestor'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'equipamentos_proprietario_cliente_id_fkey'
            columns: ['proprietario_cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_gestor_carteira'
            referencedColumns: ['cliente_id']
          },
        ]
      }
      equipe_membros: {
        Row: {
          criado_em: string
          equipe_id: string
          id: string
          tecnico_id: string
        }
        Insert: {
          criado_em?: string
          equipe_id: string
          id?: string
          tecnico_id: string
        }
        Update: {
          criado_em?: string
          equipe_id?: string
          id?: string
          tecnico_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'equipe_membros_equipe_id_fkey'
            columns: ['equipe_id']
            isOneToOne: false
            referencedRelation: 'equipes_tecnicos'
            referencedColumns: ['id']
          },
        ]
      }
      equipes_tecnicos: {
        Row: {
          criado_em: string
          criado_por: string | null
          descricao: string
          id: string
          nome: string
        }
        Insert: {
          criado_em?: string
          criado_por?: string | null
          descricao?: string
          id?: string
          nome: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          descricao?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      eventos: {
        Row: {
          aprovado_por: string | null
          causa: string | null
          checklist: Json | null
          created_at: string | null
          criado_por_id: string | null
          custo: number | null
          data: string
          descricao: string | null
          elaborado_por: string | null
          equipamento_id: string
          horas_uso: number | null
          id: string
          interrompido_em: string | null
          interrompido_por: string | null
          interrompido_por_papel: string | null
          operacao_interrompida: boolean
          pecas: Json
          pops_associados: Json | null
          pops_versoes: Json | null
          problema: string | null
          providencias: string | null
          revisado_por: string | null
          solucao: string | null
          tecnico: string | null
          tipo: string
          tipo_registro_nero: string | null
          titulo: string
          updated_at: string
          validado_por: string | null
        }
        Insert: {
          aprovado_por?: string | null
          causa?: string | null
          checklist?: Json | null
          created_at?: string | null
          criado_por_id?: string | null
          custo?: number | null
          data: string
          descricao?: string | null
          elaborado_por?: string | null
          equipamento_id: string
          horas_uso?: number | null
          id?: string
          interrompido_em?: string | null
          interrompido_por?: string | null
          interrompido_por_papel?: string | null
          operacao_interrompida?: boolean
          pecas?: Json
          pops_associados?: Json | null
          pops_versoes?: Json | null
          problema?: string | null
          providencias?: string | null
          revisado_por?: string | null
          solucao?: string | null
          tecnico?: string | null
          tipo: string
          tipo_registro_nero?: string | null
          titulo?: string
          updated_at?: string
          validado_por?: string | null
        }
        Update: {
          aprovado_por?: string | null
          causa?: string | null
          checklist?: Json | null
          created_at?: string | null
          criado_por_id?: string | null
          custo?: number | null
          data?: string
          descricao?: string | null
          elaborado_por?: string | null
          equipamento_id?: string
          horas_uso?: number | null
          id?: string
          interrompido_em?: string | null
          interrompido_por?: string | null
          interrompido_por_papel?: string | null
          operacao_interrompida?: boolean
          pecas?: Json
          pops_associados?: Json | null
          pops_versoes?: Json | null
          problema?: string | null
          providencias?: string | null
          revisado_por?: string | null
          solucao?: string | null
          tecnico?: string | null
          tipo?: string
          tipo_registro_nero?: string | null
          titulo?: string
          updated_at?: string
          validado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'eventos_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamento_publico_view'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'eventos_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamentos'
            referencedColumns: ['id']
          },
        ]
      }
      fabricantes: {
        Row: {
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      fornecedores: {
        Row: {
          ativo: boolean
          cidade: string | null
          created_at: string
          criado_por_id: string | null
          email: string | null
          id: string
          nome: string
          observacoes: string | null
          site: string | null
          telefone: string | null
          tipo: string
          uf: string | null
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          ativo?: boolean
          cidade?: string | null
          created_at?: string
          criado_por_id?: string | null
          email?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          site?: string | null
          telefone?: string | null
          tipo?: string
          uf?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          ativo?: boolean
          cidade?: string | null
          created_at?: string
          criado_por_id?: string | null
          email?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          site?: string | null
          telefone?: string | null
          tipo?: string
          uf?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'fornecedores_criado_por_id_fkey'
            columns: ['criado_por_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'fornecedores_criado_por_id_fkey'
            columns: ['criado_por_id']
            isOneToOne: false
            referencedRelation: 'vw_canais_resumo'
            referencedColumns: ['profile_id']
          },
        ]
      }
      fotos: {
        Row: {
          arquivo_url: string
          created_at: string | null
          criado_por_id: string | null
          data_hora: string | null
          duracao_segundos: number | null
          evento_id: string | null
          id: string
          latitude: number | null
          legenda: string | null
          local: string
          longitude: number | null
          nome_arquivo: string | null
          tamanho_bytes: number | null
          tipo_midia: string | null
        }
        Insert: {
          arquivo_url: string
          created_at?: string | null
          criado_por_id?: string | null
          data_hora?: string | null
          duracao_segundos?: number | null
          evento_id?: string | null
          id?: string
          latitude?: number | null
          legenda?: string | null
          local?: string
          longitude?: number | null
          nome_arquivo?: string | null
          tamanho_bytes?: number | null
          tipo_midia?: string | null
        }
        Update: {
          arquivo_url?: string
          created_at?: string | null
          criado_por_id?: string | null
          data_hora?: string | null
          duracao_segundos?: number | null
          evento_id?: string | null
          id?: string
          latitude?: number | null
          legenda?: string | null
          local?: string
          longitude?: number | null
          nome_arquivo?: string | null
          tamanho_bytes?: number | null
          tipo_midia?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'fotos_evento_id_fkey'
            columns: ['evento_id']
            isOneToOne: false
            referencedRelation: 'eventos'
            referencedColumns: ['id']
          },
        ]
      }
      galeria_fotos: {
        Row: {
          created_at: string | null
          criado_por_id: string | null
          curtidas: number | null
          data_servico: string | null
          descricao: string | null
          equipamento_id: string | null
          hashtags: string | null
          id: string
          legenda_redes: string | null
          obra_id: string | null
          relatorio_id: string | null
          status: string | null
          tecnico_id: string | null
          tipo_servico: string | null
          titulo: string | null
          updated_at: string | null
          url: string
        }
        Insert: {
          created_at?: string | null
          criado_por_id?: string | null
          curtidas?: number | null
          data_servico?: string | null
          descricao?: string | null
          equipamento_id?: string | null
          hashtags?: string | null
          id?: string
          legenda_redes?: string | null
          obra_id?: string | null
          relatorio_id?: string | null
          status?: string | null
          tecnico_id?: string | null
          tipo_servico?: string | null
          titulo?: string | null
          updated_at?: string | null
          url: string
        }
        Update: {
          created_at?: string | null
          criado_por_id?: string | null
          curtidas?: number | null
          data_servico?: string | null
          descricao?: string | null
          equipamento_id?: string | null
          hashtags?: string | null
          id?: string
          legenda_redes?: string | null
          obra_id?: string | null
          relatorio_id?: string | null
          status?: string | null
          tecnico_id?: string | null
          tipo_servico?: string | null
          titulo?: string | null
          updated_at?: string | null
          url?: string
        }
        Relationships: []
      }
      inventario_itens: {
        Row: {
          ativo: boolean
          ca: string | null
          categoria: string
          created_at: string
          criado_por_id: string | null
          id: string
          localizacao: string
          nome: string
          observacao: string | null
          saldo_atual: number
          saldo_minimo: number
          unidade: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          ca?: string | null
          categoria: string
          created_at?: string
          criado_por_id?: string | null
          id?: string
          localizacao?: string
          nome: string
          observacao?: string | null
          saldo_atual?: number
          saldo_minimo?: number
          unidade?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          ca?: string | null
          categoria?: string
          created_at?: string
          criado_por_id?: string | null
          id?: string
          localizacao?: string
          nome?: string
          observacao?: string | null
          saldo_atual?: number
          saldo_minimo?: number
          unidade?: string
          updated_at?: string
        }
        Relationships: []
      }
      locacoes: {
        Row: {
          cliente_locatario_id: string
          created_at: string
          criado_por_id: string | null
          data_fim_prevista: string | null
          data_fim_real: string | null
          data_inicio: string
          equipamento_id: string
          id: string
          obra_id: string | null
          observacoes: string | null
          responsavel_tecnico: string | null
          status: string
          updated_at: string
        }
        Insert: {
          cliente_locatario_id: string
          created_at?: string
          criado_por_id?: string | null
          data_fim_prevista?: string | null
          data_fim_real?: string | null
          data_inicio?: string
          equipamento_id: string
          id?: string
          obra_id?: string | null
          observacoes?: string | null
          responsavel_tecnico?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          cliente_locatario_id?: string
          created_at?: string
          criado_por_id?: string | null
          data_fim_prevista?: string | null
          data_fim_real?: string | null
          data_inicio?: string
          equipamento_id?: string
          id?: string
          obra_id?: string | null
          observacoes?: string | null
          responsavel_tecnico?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'locacoes_cliente_locatario_id_fkey'
            columns: ['cliente_locatario_id']
            isOneToOne: false
            referencedRelation: 'clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'locacoes_cliente_locatario_id_fkey'
            columns: ['cliente_locatario_id']
            isOneToOne: false
            referencedRelation: 'vw_carteira_gestor'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'locacoes_cliente_locatario_id_fkey'
            columns: ['cliente_locatario_id']
            isOneToOne: false
            referencedRelation: 'vw_gestor_carteira'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'locacoes_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamento_publico_view'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'locacoes_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamentos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'locacoes_obra_id_fkey'
            columns: ['obra_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
        ]
      }
      modelo_epis: {
        Row: {
          created_at: string
          id: string
          inventario_item_id: string | null
          modelo_id: string
          nome_epi: string
          obrigatorio: boolean
          observacao: string | null
          quantidade: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          inventario_item_id?: string | null
          modelo_id: string
          nome_epi: string
          obrigatorio?: boolean
          observacao?: string | null
          quantidade?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          inventario_item_id?: string | null
          modelo_id?: string
          nome_epi?: string
          obrigatorio?: boolean
          observacao?: string | null
          quantidade?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'modelo_epis_inventario_item_id_fkey'
            columns: ['inventario_item_id']
            isOneToOne: false
            referencedRelation: 'inventario_itens'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'modelo_epis_modelo_id_fkey'
            columns: ['modelo_id']
            isOneToOne: false
            referencedRelation: 'modelos_equipamento'
            referencedColumns: ['id']
          },
        ]
      }
      modelo_ferramentas: {
        Row: {
          created_at: string
          finalidade: string | null
          id: string
          inventario_item_id: string | null
          modelo_id: string
          nome_ferramenta: string
          obrigatoria: boolean
          ordem_uso: number | null
          quantidade: number
          unidade: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          finalidade?: string | null
          id?: string
          inventario_item_id?: string | null
          modelo_id: string
          nome_ferramenta: string
          obrigatoria?: boolean
          ordem_uso?: number | null
          quantidade?: number
          unidade?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          finalidade?: string | null
          id?: string
          inventario_item_id?: string | null
          modelo_id?: string
          nome_ferramenta?: string
          obrigatoria?: boolean
          ordem_uso?: number | null
          quantidade?: number
          unidade?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'modelo_ferramentas_inventario_item_id_fkey'
            columns: ['inventario_item_id']
            isOneToOne: false
            referencedRelation: 'inventario_itens'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'modelo_ferramentas_modelo_id_fkey'
            columns: ['modelo_id']
            isOneToOne: false
            referencedRelation: 'modelos_equipamento'
            referencedColumns: ['id']
          },
        ]
      }
      modelo_rankings: {
        Row: {
          autor_ultima_revisao: string | null
          classificacao_derivada: string
          complexidade_tecnica: number
          created_at: string
          data_ultima_revisao: string
          dificuldade_geral: number
          equipe_minima: number
          exige_especialista: boolean
          exigencia_equipe: number
          exigencia_recursos: number
          id: string
          modelo_id: string
          observacao_tecnica_interna: string | null
          operacao: string
          tempo_referencia_horas: number
          updated_at: string
          versao_ranking: string
        }
        Insert: {
          autor_ultima_revisao?: string | null
          classificacao_derivada?: string
          complexidade_tecnica?: number
          created_at?: string
          data_ultima_revisao?: string
          dificuldade_geral?: number
          equipe_minima?: number
          exige_especialista?: boolean
          exigencia_equipe?: number
          exigencia_recursos?: number
          id?: string
          modelo_id: string
          observacao_tecnica_interna?: string | null
          operacao: string
          tempo_referencia_horas?: number
          updated_at?: string
          versao_ranking?: string
        }
        Update: {
          autor_ultima_revisao?: string | null
          classificacao_derivada?: string
          complexidade_tecnica?: number
          created_at?: string
          data_ultima_revisao?: string
          dificuldade_geral?: number
          equipe_minima?: number
          exige_especialista?: boolean
          exigencia_equipe?: number
          exigencia_recursos?: number
          id?: string
          modelo_id?: string
          observacao_tecnica_interna?: string | null
          operacao?: string
          tempo_referencia_horas?: number
          updated_at?: string
          versao_ranking?: string
        }
        Relationships: [
          {
            foreignKeyName: 'modelo_rankings_modelo_id_fkey'
            columns: ['modelo_id']
            isOneToOne: false
            referencedRelation: 'modelos_equipamento'
            referencedColumns: ['id']
          },
        ]
      }
      modelos_equipamento: {
        Row: {
          codigo_interno: string | null
          created_at: string
          criado_por_id: string | null
          fabricante: string
          familia_geracao: string | null
          id: string
          modelo_comercial: string
          observacoes: string | null
          status: string
          tipo: string
          updated_at: string
        }
        Insert: {
          codigo_interno?: string | null
          created_at?: string
          criado_por_id?: string | null
          fabricante: string
          familia_geracao?: string | null
          id?: string
          modelo_comercial: string
          observacoes?: string | null
          status?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          codigo_interno?: string | null
          created_at?: string
          criado_por_id?: string | null
          fabricante?: string
          familia_geracao?: string | null
          id?: string
          modelo_comercial?: string
          observacoes?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      obras: {
        Row: {
          cliente: string
          cliente_id: string | null
          construtora_id: string | null
          contato: string | null
          created_at: string | null
          criado_por_id: string | null
          data_desmontagem: string | null
          data_inicio: string | null
          endereco: string | null
          id: string
          kpi_obra: string | null
          nome: string
          passo_ascensao: number | null
          pavimentos: number | null
          responsavel: string | null
          responsavel_tecnico: string | null
          status: string | null
          updated_at: string
        }
        Insert: {
          cliente?: string
          cliente_id?: string | null
          construtora_id?: string | null
          contato?: string | null
          created_at?: string | null
          criado_por_id?: string | null
          data_desmontagem?: string | null
          data_inicio?: string | null
          endereco?: string | null
          id?: string
          kpi_obra?: string | null
          nome: string
          passo_ascensao?: number | null
          pavimentos?: number | null
          responsavel?: string | null
          responsavel_tecnico?: string | null
          status?: string | null
          updated_at?: string
        }
        Update: {
          cliente?: string
          cliente_id?: string | null
          construtora_id?: string | null
          contato?: string | null
          created_at?: string | null
          criado_por_id?: string | null
          data_desmontagem?: string | null
          data_inicio?: string | null
          endereco?: string | null
          id?: string
          kpi_obra?: string | null
          nome?: string
          passo_ascensao?: number | null
          pavimentos?: number | null
          responsavel?: string | null
          responsavel_tecnico?: string | null
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'obras_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'obras_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_carteira_gestor'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'obras_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_gestor_carteira'
            referencedColumns: ['cliente_id']
          },
        ]
      }
      pacotes_fechamento: {
        Row: {
          arquivo_consolidado_nome: string | null
          arquivo_consolidado_url: string | null
          certificados_ids: Json
          codigo: string
          construtora_id: string
          contrato_id: string | null
          created_at: string
          criado_por_id: string | null
          criado_por_nome: string
          descricao: string | null
          documentos_empresa_ids: Json
          id: string
          itens_manifesto: Json
          obra_id: string | null
          status: string
          tecnicos_ids: Json
          titulo: string
          updated_at: string
          versao_pacote: number
        }
        Insert: {
          arquivo_consolidado_nome?: string | null
          arquivo_consolidado_url?: string | null
          certificados_ids?: Json
          codigo?: string
          construtora_id: string
          contrato_id?: string | null
          created_at?: string
          criado_por_id?: string | null
          criado_por_nome?: string
          descricao?: string | null
          documentos_empresa_ids?: Json
          id?: string
          itens_manifesto?: Json
          obra_id?: string | null
          status?: string
          tecnicos_ids?: Json
          titulo: string
          updated_at?: string
          versao_pacote?: number
        }
        Update: {
          arquivo_consolidado_nome?: string | null
          arquivo_consolidado_url?: string | null
          certificados_ids?: Json
          codigo?: string
          construtora_id?: string
          contrato_id?: string | null
          created_at?: string
          criado_por_id?: string | null
          criado_por_nome?: string
          descricao?: string | null
          documentos_empresa_ids?: Json
          id?: string
          itens_manifesto?: Json
          obra_id?: string | null
          status?: string
          tecnicos_ids?: Json
          titulo?: string
          updated_at?: string
          versao_pacote?: number
        }
        Relationships: [
          {
            foreignKeyName: 'pacotes_fechamento_contrato_id_fkey'
            columns: ['contrato_id']
            isOneToOne: false
            referencedRelation: 'contratos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'pacotes_fechamento_obra_id_fkey'
            columns: ['obra_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
        ]
      }
      pagamentos_licenca: {
        Row: {
          assinatura_id: string
          comprovante_identificador: string | null
          comprovante_url: string | null
          confirmado_em: string | null
          confirmado_por_id: string | null
          confirmado_por_nome: string | null
          created_at: string
          data_pagamento: string
          data_proximo_vencimento: string | null
          forma_pagamento: string
          id: string
          observacoes: string | null
          status: string
          valor: number
        }
        Insert: {
          assinatura_id: string
          comprovante_identificador?: string | null
          comprovante_url?: string | null
          confirmado_em?: string | null
          confirmado_por_id?: string | null
          confirmado_por_nome?: string | null
          created_at?: string
          data_pagamento?: string
          data_proximo_vencimento?: string | null
          forma_pagamento?: string
          id?: string
          observacoes?: string | null
          status?: string
          valor?: number
        }
        Update: {
          assinatura_id?: string
          comprovante_identificador?: string | null
          comprovante_url?: string | null
          confirmado_em?: string | null
          confirmado_por_id?: string | null
          confirmado_por_nome?: string | null
          created_at?: string
          data_pagamento?: string
          data_proximo_vencimento?: string | null
          forma_pagamento?: string
          id?: string
          observacoes?: string | null
          status?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: 'pagamentos_licenca_assinatura_id_fkey'
            columns: ['assinatura_id']
            isOneToOne: false
            referencedRelation: 'assinaturas_whitelabel'
            referencedColumns: ['id']
          },
        ]
      }
      peca_fornecedores: {
        Row: {
          created_at: string
          fornecedor_id: string
          id: string
          link_produto: string | null
          observacoes: string | null
          peca_id: string
          prazo_dias: number | null
          preco_referencia: number | null
        }
        Insert: {
          created_at?: string
          fornecedor_id: string
          id?: string
          link_produto?: string | null
          observacoes?: string | null
          peca_id: string
          prazo_dias?: number | null
          preco_referencia?: number | null
        }
        Update: {
          created_at?: string
          fornecedor_id?: string
          id?: string
          link_produto?: string | null
          observacoes?: string | null
          peca_id?: string
          prazo_dias?: number | null
          preco_referencia?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'peca_fornecedores_fornecedor_id_fkey'
            columns: ['fornecedor_id']
            isOneToOne: false
            referencedRelation: 'fornecedores'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'peca_fornecedores_peca_id_fkey'
            columns: ['peca_id']
            isOneToOne: false
            referencedRelation: 'pecas'
            referencedColumns: ['id']
          },
        ]
      }
      pecas: {
        Row: {
          ativo: boolean
          categoria: string
          codigo: string | null
          created_at: string
          critica: boolean
          especificacao: string | null
          fabricante: string | null
          id: string
          modelo_id: string | null
          nome: string
          observacoes: string | null
          periodicidade_meses: number | null
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          categoria?: string
          codigo?: string | null
          created_at?: string
          critica?: boolean
          especificacao?: string | null
          fabricante?: string | null
          id?: string
          modelo_id?: string | null
          nome: string
          observacoes?: string | null
          periodicidade_meses?: number | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          codigo?: string | null
          created_at?: string
          critica?: boolean
          especificacao?: string | null
          fabricante?: string | null
          id?: string
          modelo_id?: string | null
          nome?: string
          observacoes?: string | null
          periodicidade_meses?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'pecas_modelo_id_fkey'
            columns: ['modelo_id']
            isOneToOne: false
            referencedRelation: 'modelos_equipamento'
            referencedColumns: ['id']
          },
        ]
      }
      personas_simulacao: {
        Row: {
          app: string
          ativo: boolean
          cliente_id: string | null
          criado_em: string
          descricao: string | null
          id: string
          ordem: number
          perfil: string
          profile_id: string
          rotulo: string
        }
        Insert: {
          app?: string
          ativo?: boolean
          cliente_id?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          ordem?: number
          perfil: string
          profile_id: string
          rotulo: string
        }
        Update: {
          app?: string
          ativo?: boolean
          cliente_id?: string | null
          criado_em?: string
          descricao?: string | null
          id?: string
          ordem?: number
          perfil?: string
          profile_id?: string
          rotulo?: string
        }
        Relationships: [
          {
            foreignKeyName: 'personas_simulacao_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'personas_simulacao_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_carteira_gestor'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'personas_simulacao_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_gestor_carteira'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'personas_simulacao_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'personas_simulacao_profile_id_fkey'
            columns: ['profile_id']
            isOneToOne: false
            referencedRelation: 'vw_canais_resumo'
            referencedColumns: ['profile_id']
          },
        ]
      }
      pop_nero: {
        Row: {
          anexo_pdf_nome: string | null
          anexo_pdf_url: string | null
          avaliacao_risco: string | null
          categoria: string
          codigo: string
          created_at: string
          data_revisao: string
          descricao: string | null
          id: string
          numero: number
          quando_registrar: string
          revisao: string
          solucao_procedimento: string | null
          tipos_registro: Json
          titulo: string
          updated_at: string
        }
        Insert: {
          anexo_pdf_nome?: string | null
          anexo_pdf_url?: string | null
          avaliacao_risco?: string | null
          categoria: string
          codigo: string
          created_at?: string
          data_revisao?: string
          descricao?: string | null
          id?: string
          numero: number
          quando_registrar: string
          revisao?: string
          solucao_procedimento?: string | null
          tipos_registro?: Json
          titulo: string
          updated_at?: string
        }
        Update: {
          anexo_pdf_nome?: string | null
          anexo_pdf_url?: string | null
          avaliacao_risco?: string | null
          categoria?: string
          codigo?: string
          created_at?: string
          data_revisao?: string
          descricao?: string | null
          id?: string
          numero?: number
          quando_registrar?: string
          revisao?: string
          solucao_procedimento?: string | null
          tipos_registro?: Json
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          bio_curta: string | null
          canal_tipo: string
          cargo_funcao: string | null
          cliente_id: string | null
          construtora_id: string | null
          conta_simulacao: boolean
          created_at: string
          criado_por_id: string | null
          email: string
          foto_url: string | null
          id: string
          is_persona: boolean
          nome: string
          obra_designada_id: string | null
          papel: string
          papel_simulado: string | null
          percentual_comissao: number
          persona_app: string | null
          persona_perfil: string | null
          regiao_atuacao: string
          ufs_atuacao: string[]
          updated_at: string
          vinculo_tipo: string | null
        }
        Insert: {
          bio_curta?: string | null
          canal_tipo?: string
          cargo_funcao?: string | null
          cliente_id?: string | null
          construtora_id?: string | null
          conta_simulacao?: boolean
          created_at?: string
          criado_por_id?: string | null
          email?: string
          foto_url?: string | null
          id: string
          is_persona?: boolean
          nome?: string
          obra_designada_id?: string | null
          papel?: string
          papel_simulado?: string | null
          percentual_comissao?: number
          persona_app?: string | null
          persona_perfil?: string | null
          regiao_atuacao?: string
          ufs_atuacao?: string[]
          updated_at?: string
          vinculo_tipo?: string | null
        }
        Update: {
          bio_curta?: string | null
          canal_tipo?: string
          cargo_funcao?: string | null
          cliente_id?: string | null
          construtora_id?: string | null
          conta_simulacao?: boolean
          created_at?: string
          criado_por_id?: string | null
          email?: string
          foto_url?: string | null
          id?: string
          is_persona?: boolean
          nome?: string
          obra_designada_id?: string | null
          papel?: string
          papel_simulado?: string | null
          percentual_comissao?: number
          persona_app?: string | null
          persona_perfil?: string | null
          regiao_atuacao?: string
          ufs_atuacao?: string[]
          updated_at?: string
          vinculo_tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'profiles_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_carteira_gestor'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'profiles_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_gestor_carteira'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'profiles_obra_designada_id_fkey'
            columns: ['obra_designada_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
        ]
      }
      relatorios_atendimento: {
        Row: {
          agendamento_id: string | null
          assinatura_responsavel_cargo: string | null
          assinatura_responsavel_cpf: string | null
          assinatura_responsavel_obra: string
          assinatura_responsavel_obra_em: string | null
          assinatura_tecnico_em: string | null
          assinatura_tecnico_nome: string | null
          checkin_hora: string
          checklist: Json | null
          checkout_hora: string
          ciencia_materiais: Json | null
          created_at: string
          criado_offline: boolean
          criado_por_id: string | null
          data: string
          duracao: string
          engenheiro_aprovador_id: string | null
          engenheiro_aprovador_nome: string | null
          engenheiro_assinado_em: string | null
          engenheiro_crea: string | null
          equipamento_codigo: string
          equipamento_id: string | null
          fotos: Json | null
          houve_nao_conformidade: boolean
          id: string
          latitude_checkin: number | null
          localizacao: string
          longitude_checkin: number | null
          mestre_obra_assinado_em: string | null
          mestre_obra_nome: string | null
          obra_id: string | null
          obra_nome: string
          observacoes: string
          operacao_interrompida: boolean
          qtd_fotos: number
          responsavel_obra: string
          resumo_checklist: Json | null
          sst_acompanhado_em: string | null
          sst_acompanhante_nome: string | null
          sst_registro: string | null
          status_cadeia_assinatura: string | null
          tecnico: string
          tecnico_id: string | null
          tipo_checklist: string
          tipo_servico: string
          updated_at: string
        }
        Insert: {
          agendamento_id?: string | null
          assinatura_responsavel_cargo?: string | null
          assinatura_responsavel_cpf?: string | null
          assinatura_responsavel_obra?: string
          assinatura_responsavel_obra_em?: string | null
          assinatura_tecnico_em?: string | null
          assinatura_tecnico_nome?: string | null
          checkin_hora?: string
          checklist?: Json | null
          checkout_hora?: string
          ciencia_materiais?: Json | null
          created_at?: string
          criado_offline?: boolean
          criado_por_id?: string | null
          data?: string
          duracao?: string
          engenheiro_aprovador_id?: string | null
          engenheiro_aprovador_nome?: string | null
          engenheiro_assinado_em?: string | null
          engenheiro_crea?: string | null
          equipamento_codigo?: string
          equipamento_id?: string | null
          fotos?: Json | null
          houve_nao_conformidade?: boolean
          id: string
          latitude_checkin?: number | null
          localizacao?: string
          longitude_checkin?: number | null
          mestre_obra_assinado_em?: string | null
          mestre_obra_nome?: string | null
          obra_id?: string | null
          obra_nome?: string
          observacoes?: string
          operacao_interrompida?: boolean
          qtd_fotos?: number
          responsavel_obra?: string
          resumo_checklist?: Json | null
          sst_acompanhado_em?: string | null
          sst_acompanhante_nome?: string | null
          sst_registro?: string | null
          status_cadeia_assinatura?: string | null
          tecnico?: string
          tecnico_id?: string | null
          tipo_checklist?: string
          tipo_servico: string
          updated_at?: string
        }
        Update: {
          agendamento_id?: string | null
          assinatura_responsavel_cargo?: string | null
          assinatura_responsavel_cpf?: string | null
          assinatura_responsavel_obra?: string
          assinatura_responsavel_obra_em?: string | null
          assinatura_tecnico_em?: string | null
          assinatura_tecnico_nome?: string | null
          checkin_hora?: string
          checklist?: Json | null
          checkout_hora?: string
          ciencia_materiais?: Json | null
          created_at?: string
          criado_offline?: boolean
          criado_por_id?: string | null
          data?: string
          duracao?: string
          engenheiro_aprovador_id?: string | null
          engenheiro_aprovador_nome?: string | null
          engenheiro_assinado_em?: string | null
          engenheiro_crea?: string | null
          equipamento_codigo?: string
          equipamento_id?: string | null
          fotos?: Json | null
          houve_nao_conformidade?: boolean
          id?: string
          latitude_checkin?: number | null
          localizacao?: string
          longitude_checkin?: number | null
          mestre_obra_assinado_em?: string | null
          mestre_obra_nome?: string | null
          obra_id?: string | null
          obra_nome?: string
          observacoes?: string
          operacao_interrompida?: boolean
          qtd_fotos?: number
          responsavel_obra?: string
          resumo_checklist?: Json | null
          sst_acompanhado_em?: string | null
          sst_acompanhante_nome?: string | null
          sst_registro?: string | null
          status_cadeia_assinatura?: string | null
          tecnico?: string
          tecnico_id?: string | null
          tipo_checklist?: string
          tipo_servico?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'relatorios_atendimento_agendamento_id_fkey'
            columns: ['agendamento_id']
            isOneToOne: false
            referencedRelation: 'agendamentos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'relatorios_atendimento_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamento_publico_view'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'relatorios_atendimento_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamentos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'relatorios_atendimento_obra_id_fkey'
            columns: ['obra_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
        ]
      }
      simulacoes_log: {
        Row: {
          admin_id: string
          encerrada_em: string | null
          id: string
          iniciada_em: string
          ip: string | null
          perfil: string | null
          persona_id: string | null
        }
        Insert: {
          admin_id: string
          encerrada_em?: string | null
          id?: string
          iniciada_em?: string
          ip?: string | null
          perfil?: string | null
          persona_id?: string | null
        }
        Update: {
          admin_id?: string
          encerrada_em?: string | null
          id?: string
          iniciada_em?: string
          ip?: string | null
          perfil?: string | null
          persona_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'simulacoes_log_persona_id_fkey'
            columns: ['persona_id']
            isOneToOne: false
            referencedRelation: 'personas_simulacao'
            referencedColumns: ['id']
          },
        ]
      }
      solicitacoes_acesso: {
        Row: {
          aprovado_por_id: string | null
          aprovado_por_nome: string | null
          created_at: string
          email: string
          empresa: string
          id: string
          motivo_recusa: string | null
          nome: string
          obra: string | null
          observacao: string | null
          papel_pretendido: string
          status: string
          telefone: string
          updated_at: string
          usuario_criado_id: string | null
        }
        Insert: {
          aprovado_por_id?: string | null
          aprovado_por_nome?: string | null
          created_at?: string
          email: string
          empresa: string
          id?: string
          motivo_recusa?: string | null
          nome: string
          obra?: string | null
          observacao?: string | null
          papel_pretendido: string
          status?: string
          telefone: string
          updated_at?: string
          usuario_criado_id?: string | null
        }
        Update: {
          aprovado_por_id?: string | null
          aprovado_por_nome?: string | null
          created_at?: string
          email?: string
          empresa?: string
          id?: string
          motivo_recusa?: string | null
          nome?: string
          obra?: string | null
          observacao?: string | null
          papel_pretendido?: string
          status?: string
          telefone?: string
          updated_at?: string
          usuario_criado_id?: string | null
        }
        Relationships: []
      }
      solicitacoes_servico: {
        Row: {
          agendada_em: string | null
          aprovado_por_id: string | null
          aprovado_por_nome: string | null
          atualizado_por_id: string | null
          atualizado_por_nome: string | null
          cargo_solicitante: string | null
          categoria_solicitacao: string | null
          cliente_id: string | null
          concluida_em: string | null
          construtora_id: string | null
          contato_telefone: string | null
          created_at: string
          criado_por_id: string | null
          descricao: string
          em_execucao_em: string | null
          empresa_solicitante: string | null
          equipamento_id: string | null
          especificacao_tecnica: Json | null
          evento_id: string | null
          foto_url: string | null
          id: string
          interesse_comercial: string | null
          justificativa_decisao: string | null
          origem: string | null
          recebida_em: string
          resposta_orcamento: string | null
          solicitante_email: string | null
          solicitante_id: string | null
          solicitante_nome: string | null
          status: string
          tipo: string
          tipo_fluxo: string
          updated_at: string
          urgencia: string
          valor_orcamento: number | null
        }
        Insert: {
          agendada_em?: string | null
          aprovado_por_id?: string | null
          aprovado_por_nome?: string | null
          atualizado_por_id?: string | null
          atualizado_por_nome?: string | null
          cargo_solicitante?: string | null
          categoria_solicitacao?: string | null
          cliente_id?: string | null
          concluida_em?: string | null
          construtora_id?: string | null
          contato_telefone?: string | null
          created_at?: string
          criado_por_id?: string | null
          descricao: string
          em_execucao_em?: string | null
          empresa_solicitante?: string | null
          equipamento_id?: string | null
          especificacao_tecnica?: Json | null
          evento_id?: string | null
          foto_url?: string | null
          id?: string
          interesse_comercial?: string | null
          justificativa_decisao?: string | null
          origem?: string | null
          recebida_em?: string
          resposta_orcamento?: string | null
          solicitante_email?: string | null
          solicitante_id?: string | null
          solicitante_nome?: string | null
          status?: string
          tipo: string
          tipo_fluxo?: string
          updated_at?: string
          urgencia?: string
          valor_orcamento?: number | null
        }
        Update: {
          agendada_em?: string | null
          aprovado_por_id?: string | null
          aprovado_por_nome?: string | null
          atualizado_por_id?: string | null
          atualizado_por_nome?: string | null
          cargo_solicitante?: string | null
          categoria_solicitacao?: string | null
          cliente_id?: string | null
          concluida_em?: string | null
          construtora_id?: string | null
          contato_telefone?: string | null
          created_at?: string
          criado_por_id?: string | null
          descricao?: string
          em_execucao_em?: string | null
          empresa_solicitante?: string | null
          equipamento_id?: string | null
          especificacao_tecnica?: Json | null
          evento_id?: string | null
          foto_url?: string | null
          id?: string
          interesse_comercial?: string | null
          justificativa_decisao?: string | null
          origem?: string | null
          recebida_em?: string
          resposta_orcamento?: string | null
          solicitante_email?: string | null
          solicitante_id?: string | null
          solicitante_nome?: string | null
          status?: string
          tipo?: string
          tipo_fluxo?: string
          updated_at?: string
          urgencia?: string
          valor_orcamento?: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'solicitacoes_servico_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'clientes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'solicitacoes_servico_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_carteira_gestor'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'solicitacoes_servico_cliente_id_fkey'
            columns: ['cliente_id']
            isOneToOne: false
            referencedRelation: 'vw_gestor_carteira'
            referencedColumns: ['cliente_id']
          },
          {
            foreignKeyName: 'solicitacoes_servico_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamento_publico_view'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'solicitacoes_servico_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamentos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'solicitacoes_servico_evento_id_fkey'
            columns: ['evento_id']
            isOneToOne: false
            referencedRelation: 'eventos'
            referencedColumns: ['id']
          },
        ]
      }
      tecnico_certificados: {
        Row: {
          arquivo_url: string
          carga_horaria: string | null
          created_at: string
          criado_por_id: string | null
          curso: string
          data_emissao: string
          data_validade: string | null
          id: string
          instituicao: string | null
          nome_arquivo: string
          obrigatorio_escalacao: boolean
          observacao: string | null
          tecnico_id: string
          tipo_nr: string | null
          updated_at: string
        }
        Insert: {
          arquivo_url: string
          carga_horaria?: string | null
          created_at?: string
          criado_por_id?: string | null
          curso: string
          data_emissao: string
          data_validade?: string | null
          id?: string
          instituicao?: string | null
          nome_arquivo?: string
          obrigatorio_escalacao?: boolean
          observacao?: string | null
          tecnico_id: string
          tipo_nr?: string | null
          updated_at?: string
        }
        Update: {
          arquivo_url?: string
          carga_horaria?: string | null
          created_at?: string
          criado_por_id?: string | null
          curso?: string
          data_emissao?: string
          data_validade?: string | null
          id?: string
          instituicao?: string | null
          nome_arquivo?: string
          obrigatorio_escalacao?: boolean
          observacao?: string | null
          tecnico_id?: string
          tipo_nr?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'tecnico_certificados_tecnico_id_fkey'
            columns: ['tecnico_id']
            isOneToOne: false
            referencedRelation: 'tecnicos_perfis'
            referencedColumns: ['id']
          },
        ]
      }
      tecnicos_perfis: {
        Row: {
          created_at: string
          curriculo_resumido: string | null
          email: string | null
          experiencia_tempo: string
          foto_url: string | null
          funcao: string
          id: string
          nome_completo: string
          status: string
          telefone: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          curriculo_resumido?: string | null
          email?: string | null
          experiencia_tempo?: string
          foto_url?: string | null
          funcao: string
          id?: string
          nome_completo: string
          status?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          curriculo_resumido?: string | null
          email?: string | null
          experiencia_tempo?: string
          foto_url?: string | null
          funcao?: string
          id?: string
          nome_completo?: string
          status?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      termos_aceites: {
        Row: {
          aceito_em: string
          id: string
          ip_address: string | null
          user_agent: string | null
          user_id: string
          versao_termos: string
        }
        Insert: {
          aceito_em?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id: string
          versao_termos: string
        }
        Update: {
          aceito_em?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id?: string
          versao_termos?: string
        }
        Relationships: []
      }
      trocas_peca: {
        Row: {
          created_at: string
          data_troca: string
          equipamento_id: string | null
          fornecedor_id: string | null
          id: string
          motivo: string | null
          nome_peca: string | null
          obra_id: string | null
          peca_id: string | null
          preco_pago: number | null
          quantidade: number
          registrado_por_id: string | null
        }
        Insert: {
          created_at?: string
          data_troca?: string
          equipamento_id?: string | null
          fornecedor_id?: string | null
          id?: string
          motivo?: string | null
          nome_peca?: string | null
          obra_id?: string | null
          peca_id?: string | null
          preco_pago?: number | null
          quantidade?: number
          registrado_por_id?: string | null
        }
        Update: {
          created_at?: string
          data_troca?: string
          equipamento_id?: string | null
          fornecedor_id?: string | null
          id?: string
          motivo?: string | null
          nome_peca?: string | null
          obra_id?: string | null
          peca_id?: string | null
          preco_pago?: number | null
          quantidade?: number
          registrado_por_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'trocas_peca_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamento_publico_view'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'trocas_peca_equipamento_id_fkey'
            columns: ['equipamento_id']
            isOneToOne: false
            referencedRelation: 'equipamentos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'trocas_peca_fornecedor_id_fkey'
            columns: ['fornecedor_id']
            isOneToOne: false
            referencedRelation: 'fornecedores'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'trocas_peca_obra_id_fkey'
            columns: ['obra_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'trocas_peca_peca_id_fkey'
            columns: ['peca_id']
            isOneToOne: false
            referencedRelation: 'pecas'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'trocas_peca_registrado_por_id_fkey'
            columns: ['registrado_por_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'trocas_peca_registrado_por_id_fkey'
            columns: ['registrado_por_id']
            isOneToOne: false
            referencedRelation: 'vw_canais_resumo'
            referencedColumns: ['profile_id']
          },
        ]
      }
      vinculos_tecnicos_obras: {
        Row: {
          ativo: boolean
          bloqueado_motivo: string | null
          construtora_id: string | null
          contrato_id: string | null
          created_at: string
          criado_por_id: string | null
          data_fim: string | null
          data_inicio: string
          funcao_designada: string | null
          id: string
          obra_id: string | null
          status_escalacao: string
          tecnico_id: string
        }
        Insert: {
          ativo?: boolean
          bloqueado_motivo?: string | null
          construtora_id?: string | null
          contrato_id?: string | null
          created_at?: string
          criado_por_id?: string | null
          data_fim?: string | null
          data_inicio?: string
          funcao_designada?: string | null
          id?: string
          obra_id?: string | null
          status_escalacao?: string
          tecnico_id: string
        }
        Update: {
          ativo?: boolean
          bloqueado_motivo?: string | null
          construtora_id?: string | null
          contrato_id?: string | null
          created_at?: string
          criado_por_id?: string | null
          data_fim?: string | null
          data_inicio?: string
          funcao_designada?: string | null
          id?: string
          obra_id?: string | null
          status_escalacao?: string
          tecnico_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'vinculos_tecnicos_obras_contrato_id_fkey'
            columns: ['contrato_id']
            isOneToOne: false
            referencedRelation: 'contratos'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'vinculos_tecnicos_obras_obra_id_fkey'
            columns: ['obra_id']
            isOneToOne: false
            referencedRelation: 'obras'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'vinculos_tecnicos_obras_tecnico_id_fkey'
            columns: ['tecnico_id']
            isOneToOne: false
            referencedRelation: 'tecnicos_perfis'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      equipamento_publico_view: {
        Row: {
          codigo: string | null
          fabricante: string | null
          id: string | null
          manutencao_status: string | null
          modelo: string | null
          tipo: string | null
        }
        Insert: {
          codigo?: string | null
          fabricante?: string | null
          id?: string | null
          manutencao_status?: never
          modelo?: string | null
          tipo?: string | null
        }
        Update: {
          codigo?: string | null
          fabricante?: string | null
          id?: string | null
          manutencao_status?: never
          modelo?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      vw_canais_resumo: {
        Row: {
          canal_tipo: string | null
          construtoras: number | null
          email: string | null
          mrr_territorio: number | null
          nome: string | null
          percentual_comissao: number | null
          profile_id: string | null
          regiao_atuacao: string | null
          repasse_mensal: number | null
          ufs_atuacao: string[] | null
        }
        Relationships: []
      }
      vw_carteira_gestor: {
        Row: {
          cliente_id: string | null
          comissao_gestor: number | null
          gestor_id: string | null
          gestor_nome: string | null
          gestor_percentual: number | null
          gestor_regiao: string | null
          nome_fantasia: string | null
          razao_social: string | null
          status_comercial: string | null
          uf: string | null
          valor_mensal_servico: number | null
        }
        Relationships: []
      }
      vw_gestor_carteira: {
        Row: {
          cliente_id: string | null
          gestor_nome: string | null
          gestor_parceiro_id: string | null
          gestor_percentual: number | null
          gestor_regiao: string | null
          nome_fantasia: string | null
          razao_social: string | null
          repasse_cliente: number | null
          status_comercial: string | null
          uf: string | null
          valor_mensal_servico: number | null
        }
        Relationships: [
          {
            foreignKeyName: 'clientes_gestor_parceiro_id_fkey'
            columns: ['gestor_parceiro_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'clientes_gestor_parceiro_id_fkey'
            columns: ['gestor_parceiro_id']
            isOneToOne: false
            referencedRelation: 'vw_canais_resumo'
            referencedColumns: ['profile_id']
          },
        ]
      }
    }
    Functions: {
      _r2: { Args: { e: string; r: string }; Returns: undefined }
      admin_delete_user: { Args: { target_user_id: string }; Returns: Json }
      atendimento_finalizado: { Args: { status: string }; Returns: boolean }
      baixar_pagamento_asaas: {
        Args: {
          p_asaas_payment_id: string
          p_billing_type: string
          p_pago_em: string
          p_valor: number
        }
        Returns: Json
      }
      calcular_perfil_acesso: {
        Args: {
          p_cliente_base: boolean
          p_cliente_nero: boolean
          p_status_comercial: string
        }
        Returns: string
      }
      calcular_status_manutencao_equipamento: {
        Args: {
          p_data_aquisicao: string
          p_equipamento_id: string
          p_horas_uso: number
          p_status: string
        }
        Returns: string
      }
      can_ver_epis_modelo: { Args: never; Returns: boolean }
      current_user_construtora_id: { Args: never; Returns: string }
      current_user_role: { Args: never; Returns: string }
      eh_persona: { Args: never; Returns: boolean }
      fn_licenca_data_fim_minimo: {
        Args: { p_inicio: string; p_meses: number }
        Returns: string
      }
      fn_licenca_faixa: { Args: { p_qtd: number }; Returns: string }
      fn_licenca_valor_base: { Args: { p_qtd: number }; Returns: number }
      fn_licenca_valor_marca: { Args: { p_qtd: number }; Returns: number }
      fn_licenca_valor_tabela: {
        Args: { p_marca: boolean; p_qtd: number }
        Returns: number
      }
      fn_licenca_valor_total: {
        Args: { p_desconto?: number; p_marca: boolean; p_qtd: number }
        Returns: number
      }
      gestor_carteira_ids: { Args: never; Returns: string[] }
      has_any_user: { Args: never; Returns: boolean }
      is_altgruas_billing: { Args: never; Returns: boolean }
      is_altgruas_team: { Args: never; Returns: boolean }
      is_gestor_altgruas: { Args: never; Returns: boolean }
      is_gestor_parceiro: { Args: never; Returns: boolean }
      is_meu_registro: { Args: { p_criado_por: string }; Returns: boolean }
      is_modelo_equipe_altgruas: { Args: never; Returns: boolean }
      is_modelo_gestor_tecnico: { Args: never; Returns: boolean }
      is_user_lado_cliente: { Args: never; Returns: boolean }
      licenca_do_usuario: {
        Args: { p_assinatura_id: string }
        Returns: boolean
      }
      listar_usuarios_com_status: {
        Args: never
        Returns: {
          construtora_id: string
          construtora_nome: string
          created_at: string
          email: string
          email_confirmed_at: string
          id: string
          is_confirmed: boolean
          last_sign_in_at: string
          nome: string
          papel: string
          updated_at: string
        }[]
      }
      papel_atual_e_lado_cliente: { Args: never; Returns: boolean }
      pode_simular: { Args: never; Returns: boolean }
      registrar_rescisao_antecipada: {
        Args: { p_assinatura_id: string; p_motivo?: string }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
