-- Migration: create_agendamentos_e_relatorios_atendimento
-- Permite agendamentos de serviços de campo, execução com checklist e geração de relatórios de atendimento técnico com rastreabilidade QR

CREATE TABLE IF NOT EXISTS public.agendamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT NOT NULL DEFAULT '',
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  horario TEXT NOT NULL DEFAULT '08:30',
  tipo_servico TEXT NOT NULL,
  equipamento_id UUID REFERENCES public.equipamentos(id) ON DELETE SET NULL,
  equipamento_codigo TEXT NOT NULL DEFAULT '',
  obra_id UUID REFERENCES public.obras(id) ON DELETE SET NULL,
  obra_nome TEXT NOT NULL DEFAULT '',
  tecnico TEXT NOT NULL DEFAULT '',
  tecnico_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'Agendado',
  observacoes_iniciais TEXT DEFAULT '',
  checkin JSONB,
  checkout JSONB,
  checklist JSONB DEFAULT '[]'::jsonb,
  fotos JSONB DEFAULT '[]'::jsonb,
  relatorio_id TEXT,
  criado_offline BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.relatorios_atendimento (
  id TEXT PRIMARY KEY,
  agendamento_id UUID REFERENCES public.agendamentos(id) ON DELETE SET NULL,
  equipamento_id UUID REFERENCES public.equipamentos(id) ON DELETE SET NULL,
  equipamento_codigo TEXT NOT NULL DEFAULT '',
  tipo_servico TEXT NOT NULL,
  obra_id UUID REFERENCES public.obras(id) ON DELETE SET NULL,
  obra_nome TEXT NOT NULL DEFAULT '',
  tecnico TEXT NOT NULL DEFAULT '',
  tecnico_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  checkin_hora TEXT NOT NULL DEFAULT '',
  checkout_hora TEXT NOT NULL DEFAULT '',
  duracao TEXT NOT NULL DEFAULT '',
  localizacao TEXT NOT NULL DEFAULT '',
  checklist JSONB DEFAULT '[]'::jsonb,
  fotos JSONB DEFAULT '[]'::jsonb,
  qtd_fotos INTEGER NOT NULL DEFAULT 0,
  observacoes TEXT NOT NULL DEFAULT '',
  responsavel_obra TEXT NOT NULL DEFAULT '',
  criado_offline BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices de consulta rápida
CREATE INDEX IF NOT EXISTS idx_agendamentos_data ON public.agendamentos(data);
CREATE INDEX IF NOT EXISTS idx_agendamentos_equipamento_id ON public.agendamentos(equipamento_id);
CREATE INDEX IF NOT EXISTS idx_agendamentos_tecnico ON public.agendamentos(tecnico);
CREATE INDEX IF NOT EXISTS idx_agendamentos_status ON public.agendamentos(status);

CREATE INDEX IF NOT EXISTS idx_relatorios_data ON public.relatorios_atendimento(data);
CREATE INDEX IF NOT EXISTS idx_relatorios_equipamento_id ON public.relatorios_atendimento(equipamento_id);
CREATE INDEX IF NOT EXISTS idx_relatorios_tecnico ON public.relatorios_atendimento(tecnico);

-- RLS para agendamentos
ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agendamentos_select_authenticated" ON public.agendamentos;
CREATE POLICY "agendamentos_select_authenticated" ON public.agendamentos
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "agendamentos_insert_authenticated" ON public.agendamentos;
CREATE POLICY "agendamentos_insert_authenticated" ON public.agendamentos
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "agendamentos_update_authenticated" ON public.agendamentos;
CREATE POLICY "agendamentos_update_authenticated" ON public.agendamentos
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "agendamentos_delete_authenticated" ON public.agendamentos;
CREATE POLICY "agendamentos_delete_authenticated" ON public.agendamentos
  FOR DELETE TO authenticated USING (true);

-- RLS para relatorios_atendimento
ALTER TABLE public.relatorios_atendimento ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "relatorios_select_authenticated" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_select_authenticated" ON public.relatorios_atendimento
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "relatorios_insert_authenticated" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_insert_authenticated" ON public.relatorios_atendimento
  FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "relatorios_update_authenticated" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_update_authenticated" ON public.relatorios_atendimento
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "relatorios_delete_authenticated" ON public.relatorios_atendimento;
CREATE POLICY "relatorios_delete_authenticated" ON public.relatorios_atendimento
  FOR DELETE TO authenticated USING (true);
