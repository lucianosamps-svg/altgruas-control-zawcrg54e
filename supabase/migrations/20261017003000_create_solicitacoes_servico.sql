-- Migration: 20261017003000_create_solicitacoes_servico.sql
-- Módulo de Solicitação de Serviço no Portal da Construtora e Gestão Interna AltGruas

-- 1. Criação da tabela solicitacoes_servico
CREATE TABLE IF NOT EXISTS public.solicitacoes_servico (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  construtora_id UUID REFERENCES public.construtoras(id) ON DELETE SET NULL,
  equipamento_id UUID REFERENCES public.equipamentos(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL CHECK (tipo IN (
    'manutencao_corretiva',
    'manutencao_preventiva',
    'ascensao',
    'montagem_desmontagem',
    'vistoria'
  )),
  descricao TEXT NOT NULL,
  foto_url TEXT,
  urgencia TEXT NOT NULL DEFAULT 'normal' CHECK (urgencia IN ('baixa', 'normal', 'urgente')),
  status TEXT NOT NULL DEFAULT 'recebida' CHECK (status IN ('recebida', 'agendada', 'em_execucao', 'concluida')),
  tipo_fluxo TEXT NOT NULL DEFAULT 'ordem_servico' CHECK (tipo_fluxo IN ('ordem_servico', 'orcamento')),
  resposta_orcamento TEXT,
  valor_orcamento NUMERIC,
  evento_id UUID REFERENCES public.eventos(id) ON DELETE SET NULL,
  
  -- Timestamps das mudanças de status (rastreabilidade exigida)
  recebida_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  agendada_em TIMESTAMPTZ,
  em_execucao_em TIMESTAMPTZ,
  concluida_em TIMESTAMPTZ,
  
  -- Usuário solicitante (construtora) e responsável pela última atualização
  solicitante_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  solicitante_nome TEXT,
  solicitante_email TEXT,
  atualizado_por_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  atualizado_por_nome TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Índices para performance
CREATE INDEX IF NOT EXISTS idx_solicitacoes_construtora_id ON public.solicitacoes_servico(construtora_id);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_equipamento_id ON public.solicitacoes_servico(equipamento_id);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_status ON public.solicitacoes_servico(status);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_urgencia ON public.solicitacoes_servico(urgencia);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_created_at ON public.solicitacoes_servico(created_at DESC);

-- 3. Habilitar RLS
ALTER TABLE public.solicitacoes_servico ENABLE ROW LEVEL SECURITY;

-- 4. Políticas RLS
-- SELECT:
-- Construtora só vê as solicitações da sua construtora_id (ou criadas por ela).
-- Equipe AltGruas (admin, gestor, tecnico_manutencao, tecnico_diagnostico, tecnico, sst) vê todas.
DROP POLICY IF EXISTS "solicitacoes_servico_select" ON public.solicitacoes_servico;
CREATE POLICY "solicitacoes_servico_select" ON public.solicitacoes_servico
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico_diagnostico', 'tecnico', 'sst')
    OR (
      public.current_user_role() = 'construtora'
      AND (
        (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
        OR solicitante_id = auth.uid()
      )
    )
  );

-- INSERT:
-- Qualquer usuário autenticado da construtora pode inserir (inclusive clientes sem contrato de manutenção)
-- Usuários internos (admin, gestor, tecnico) também podem abrir solicitações diretamente
DROP POLICY IF EXISTS "solicitacoes_servico_insert" ON public.solicitacoes_servico;
CREATE POLICY "solicitacoes_servico_insert" ON public.solicitacoes_servico
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico', 'construtora', 'operador', 'sst')
  );

-- UPDATE:
-- Equipe AltGruas (admin, gestor, tecnico_manutencao) tem permissão de gerenciar status, vincular evento e responder orçamento
-- Usuário construtora pode atualizar apenas sua própria solicitação enquanto estiver 'recebida'
DROP POLICY IF EXISTS "solicitacoes_servico_update" ON public.solicitacoes_servico;
CREATE POLICY "solicitacoes_servico_update" ON public.solicitacoes_servico
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND status = 'recebida'
      AND (
        (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
        OR solicitante_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.current_user_role() IN ('admin', 'gestor', 'tecnico_manutencao', 'tecnico')
    OR (
      public.current_user_role() = 'construtora'
      AND (
        (construtora_id IS NOT NULL AND construtora_id = public.current_user_construtora_id())
        OR solicitante_id = auth.uid()
      )
    )
  );

-- DELETE:
-- Apenas admin e gestor podem remover uma solicitação
DROP POLICY IF EXISTS "solicitacoes_servico_delete" ON public.solicitacoes_servico;
CREATE POLICY "solicitacoes_servico_delete" ON public.solicitacoes_servico
  FOR DELETE TO authenticated
  USING (
    public.current_user_role() IN ('admin', 'gestor')
  );
