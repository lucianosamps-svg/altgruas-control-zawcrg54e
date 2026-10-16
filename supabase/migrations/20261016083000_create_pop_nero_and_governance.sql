-- Migração para Matriz POP NeRo × Registro e Governança Documental
-- Data: 2026-10-16 08:30:00

-- 1. Criação da tabela pop_nero
CREATE TABLE IF NOT EXISTS public.pop_nero (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero INTEGER NOT NULL UNIQUE,
  codigo TEXT NOT NULL UNIQUE,
  categoria TEXT NOT NULL,
  titulo TEXT NOT NULL,
  tipos_registro JSONB NOT NULL DEFAULT '[]'::jsonb,
  quando_registrar TEXT NOT NULL,
  descricao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pop_nero_categoria ON public.pop_nero(categoria);
CREATE INDEX IF NOT EXISTS idx_pop_nero_numero ON public.pop_nero(numero);

-- 2. Habilitar RLS e criar políticas idempotentes para pop_nero
ALTER TABLE public.pop_nero ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pop_nero_select_authenticated" ON public.pop_nero;
CREATE POLICY "pop_nero_select_authenticated" ON public.pop_nero
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "pop_nero_insert_manage" ON public.pop_nero;
CREATE POLICY "pop_nero_insert_manage" ON public.pop_nero
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.papel IN ('admin', 'gestor')
    )
  );

DROP POLICY IF EXISTS "pop_nero_update_manage" ON public.pop_nero;
CREATE POLICY "pop_nero_update_manage" ON public.pop_nero
  FOR UPDATE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.papel IN ('admin', 'gestor')
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.papel IN ('admin', 'gestor')
    )
  );

DROP POLICY IF EXISTS "pop_nero_delete_manage" ON public.pop_nero;
CREATE POLICY "pop_nero_delete_manage" ON public.pop_nero
  FOR DELETE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.papel = 'admin'
    )
  );

-- 3. Adicionar colunas de governança documental e POPs associados à tabela eventos
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS pops_associados JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS tipo_registro_nero TEXT;
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS elaborado_por TEXT;
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS revisado_por TEXT;
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS validado_por TEXT;
ALTER TABLE public.eventos ADD COLUMN IF NOT EXISTS aprovado_por TEXT;

-- 4. Seed da Matriz POP NeRo (56 POPs na íntegra conforme definição do produto)
INSERT INTO public.pop_nero (numero, codigo, categoria, titulo, tipos_registro, quando_registrar)
VALUES
-- Planejamento (POPs 01 a 09)
(1, 'POP 01', 'Planejamento', 'Operação sem plano de carga', '["Checklist pré-operação", "Permissão/análise"]'::jsonb, 'Antes da operação'),
(2, 'POP 02', 'Planejamento', 'Uso em desacordo com o fabricante', '["Prontuário (documentos)", "Checklist pré-operação"]'::jsonb, 'Antes da operação'),
(3, 'POP 03', 'Planejamento', 'Equipamento inadequado à carga ou alcance', '["Permissão/análise", "Checklist pré-operação"]'::jsonb, 'No planejamento'),
(4, 'POP 04', 'Planejamento', 'Dados da grua fora do planejamento', '["Permissão/análise", "Prontuário (documentos)"]'::jsonb, 'No planejamento'),
(5, 'POP 05', 'Planejamento', 'Obstáculos e redes elétricas ignorados', '["Permissão/análise", "Checklist pré-operação"]'::jsonb, 'No planejamento'),
(6, 'POP 06', 'Planejamento', 'Tarefa não rotineira sem análise ou PT', '["Permissão/análise", "Orientação/treinamento (briefing)"]'::jsonb, 'Antes da tarefa'),
(7, 'POP 07', 'Planejamento', 'Documentação técnica indisponível', '["Prontuário (documentos)", "Desvio/plano de ação"]'::jsonb, 'Antes do uso'),
(8, 'POP 08', 'Planejamento', 'Liberação sem entrega técnica', '["Entrega técnica"]'::jsonb, 'Após intervenção'),
(9, 'POP 09', 'Planejamento', 'Integridade estrutural não avaliada', '["Inspeção", "Entrega técnica"]'::jsonb, 'Quando aplicável'),

-- Instalação/Base (POPs 10 a 18)
(10, 'POP 10', 'Instalação/Base', 'Base ou terreno sem verificação', '["Evento de frota (montagem)", "Inspeção"]'::jsonb, 'Na montagem'),
(11, 'POP 11', 'Instalação/Base', 'Apoios mal posicionados', '["Evento de frota (montagem)", "Inspeção"]'::jsonb, 'Na montagem'),
(12, 'POP 12', 'Instalação/Base', 'Montagem divergente do projeto', '["Evento de frota (montagem)", "Entrega técnica"]'::jsonb, 'Na montagem'),
(13, 'POP 13', 'Instalação/Base', 'Ancoragens ou estaiamento divergentes', '["Evento de frota (montagem)", "Inspeção"]'::jsonb, 'Na montagem'),
(14, 'POP 14', 'Instalação/Base', 'Dano, deformação ou corrosão', '["Ocorrência/anomalia", "Manutenção"]'::jsonb, 'Na inspeção'),
(15, 'POP 15', 'Instalação/Base', 'Evento comprometedor sem avaliação', '["Ocorrência/anomalia", "Entrega técnica"]'::jsonb, 'Após o evento'),
(16, 'POP 16', 'Instalação/Base', 'Instalação incompatível com documentos', '["Inspeção", "Desvio/plano de ação"]'::jsonb, 'Na instalação'),
(17, 'POP 17', 'Instalação/Base', 'Telescopagem sem fixação ou quadro-guia', '["Evento de frota (ascensão)", "Entrega técnica"]'::jsonb, 'Na ascensão'),
(18, 'POP 18', 'Instalação/Base', 'Pessoas na torre na telescopagem', '["Evento de frota (ascensão)", "Orientação/treinamento (briefing)"]'::jsonb, 'Na ascensão'),

-- Carga/Acessórios (POPs 19 a 30)
(19, 'POP 19', 'Carga/Acessórios', 'Peso desconhecido ou sobrecarga', '["Checklist pré-operação"]'::jsonb, 'Antes do içamento'),
(20, 'POP 20', 'Carga/Acessórios', 'Carga presa ou enroscada', '["Checklist pré-operação", "Ocorrência/anomalia"]'::jsonb, 'Antes do içamento'),
(21, 'POP 21', 'Carga/Acessórios', 'Arraste ou movimentação inclinada', '["Ocorrência/anomalia", "Desvio/plano de ação"]'::jsonb, 'Durante a operação'),
(22, 'POP 22', 'Carga/Acessórios', 'Acessório incompatível ou danificado', '["Inspeção (acessórios)", "Manutenção"]'::jsonb, 'Antes do uso'),
(23, 'POP 23', 'Carga/Acessórios', 'Acessório sem identificação', '["Inspeção (acessórios)", "Prontuário (rastreabilidade)"]'::jsonb, 'Antes do uso'),
(24, 'POP 24', 'Carga/Acessórios', 'Acessórios sem inspeção prévia', '["Inspeção (acessórios)"]'::jsonb, 'Antes do uso'),
(25, 'POP 25', 'Carga/Acessórios', 'Trava do gancho inoperante', '["Inspeção", "Manutenção"]'::jsonb, 'Antes do uso'),
(26, 'POP 26', 'Carga/Acessórios', 'Cabo com risco de escape', '["Inspeção", "Manutenção"]'::jsonb, 'Na inspeção'),
(27, 'POP 27', 'Carga/Acessórios', 'Percurso completo não considerado', '["Permissão/análise", "Checklist pré-operação"]'::jsonb, 'No planejamento'),
(28, 'POP 28', 'Carga/Acessórios', 'Carga suspensa sobre pessoas', '["Checklist pré-operação", "Ocorrência/anomalia"]'::jsonb, 'Durante a operação'),
(29, 'POP 29', 'Carga/Acessórios', 'Carga oscilando sem controle', '["Ocorrência/anomalia"]'::jsonb, 'Durante a operação'),
(30, 'POP 30', 'Carga/Acessórios', 'Transporte de pessoas na carga', '["Ocorrência/anomalia", "Orientação/treinamento (briefing)"]'::jsonb, 'Quando detectado'),

-- Operação/Pessoas (POPs 31 a 42)
(31, 'POP 31', 'Operação/Pessoas', 'Operador sem capacitação ou autorização', '["Orientação/treinamento", "Prontuário (operador)"]'::jsonb, 'Antes da designação'),
(32, 'POP 32', 'Operação/Pessoas', 'Controle remoto sem identificação', '["Checklist pré-operação", "Inspeção"]'::jsonb, 'Antes do uso'),
(33, 'POP 33', 'Operação/Pessoas', 'Controle remoto com falha', '["Checklist pré-operação", "Manutenção"]'::jsonb, 'Antes do uso'),
(34, 'POP 34', 'Operação/Pessoas', 'Comunicação operador-sinaleiro falha', '["Checklist pré-operação", "Orientação/treinamento (briefing)"]'::jsonb, 'Antes da operação'),
(35, 'POP 35', 'Operação/Pessoas', 'Carga fora do campo de visão', '["Permissão/análise", "Checklist pré-operação"]'::jsonb, 'Antes e durante'),
(36, 'POP 36', 'Operação/Pessoas', 'Sinaleiro sob a carga', '["Checklist pré-operação", "Orientação/treinamento (briefing)"]'::jsonb, 'Antes do içamento'),
(37, 'POP 37', 'Operação/Pessoas', 'Comandos conflitantes', '["Checklist pré-operação", "Ocorrência/anomalia"]'::jsonb, 'Antes da operação'),
(38, 'POP 38', 'Operação/Pessoas', 'Inspeções diárias não realizadas', '["Checklist pré-operação"]'::jsonb, 'Diário'),
(39, 'POP 39', 'Operação/Pessoas', 'Alarmes e sinais anormais ignorados', '["Ocorrência/anomalia", "Manutenção"]'::jsonb, 'Durante a operação'),
(40, 'POP 40', 'Operação/Pessoas', 'Acesso inseguro à cabine ou escadas', '["Inspeção", "Ocorrência/anomalia"]'::jsonb, 'Na inspeção'),
(41, 'POP 41', 'Operação/Pessoas', 'Proteção contra quedas ausente', '["Permissão/análise", "Inspeção"]'::jsonb, 'Antes da tarefa'),
(42, 'POP 42', 'Operação/Pessoas', 'Sanitário distante sem alternativa', '["Checklist pré-operação"]'::jsonb, 'Diário'),

-- Dispositivos/Ambiente (POPs 43 a 51)
(43, 'POP 43', 'Dispositivos/Ambiente', 'Limitadores ausentes ou desativados', '["Inspeção", "Manutenção"]'::jsonb, 'Antes da operação'),
(44, 'POP 44', 'Dispositivos/Ambiente', 'Anemômetro ou instrumentos indisponíveis', '["Inspeção", "Manutenção"]'::jsonb, 'Antes do uso'),
(45, 'POP 45', 'Dispositivos/Ambiente', 'Alarmes ou luz de obstáculo inoperantes', '["Inspeção", "Manutenção"]'::jsonb, 'Antes do uso'),
(46, 'POP 46', 'Dispositivos/Ambiente', 'Limitadores de movimento ou giro inoperantes', '["Inspeção", "Manutenção"]'::jsonb, 'Antes da operação'),
(47, 'POP 47', 'Dispositivos/Ambiente', 'Vento acima dos limites', '["Checklist pré-operação", "Ocorrência/anomalia"]'::jsonb, 'Antes e durante'),
(48, 'POP 48', 'Dispositivos/Ambiente', 'Interferência entre gruas sem controle', '["Permissão/análise", "Checklist pré-operação"]'::jsonb, 'No planejamento'),
(49, 'POP 49', 'Dispositivos/Ambiente', 'Proximidade de redes elétricas', '["Permissão/análise", "Checklist pré-operação"]'::jsonb, 'No planejamento'),
(50, 'POP 50', 'Dispositivos/Ambiente', 'Grua parada com lança impedida', '["Evento de frota (parada)", "Desvio/plano de ação"]'::jsonb, 'Ao parar o equipamento'),
(51, 'POP 51', 'Dispositivos/Ambiente', 'Chuva ou baixa visibilidade', '["Checklist pré-operação", "Ocorrência/anomalia"]'::jsonb, 'Antes e durante'),

-- Grua pequeno porte (POPs 52 a 56)
(52, 'POP 52', 'Grua pequeno porte', 'Enquadramento não confirmado', '["Prontuário (cadastro)", "Inspeção"]'::jsonb, 'Antes do uso'),
(53, 'POP 53', 'Grua pequeno porte', 'Botoeira ou comando com falha', '["Checklist pré-operação", "Manutenção"]'::jsonb, 'Antes do uso'),
(54, 'POP 54', 'Grua pequeno porte', 'Requisitos específicos não verificados', '["Inspeção", "Entrega técnica"]'::jsonb, 'Antes do uso'),
(55, 'POP 55', 'Grua pequeno porte', 'Giro inferior a 180°', '["Prontuário (configuração)", "Entrega técnica"]'::jsonb, 'Antes do uso'),
(56, 'POP 56', 'Grua pequeno porte', 'Giro manual da lança', '["Orientação/treinamento (briefing)", "Ocorrência/anomalia"]'::jsonb, 'Quando detectado')
ON CONFLICT (numero) DO UPDATE SET
  codigo = EXCLUDED.codigo,
  categoria = EXCLUDED.categoria,
  titulo = EXCLUDED.titulo,
  tipos_registro = EXCLUDED.tipos_registro,
  quando_registrar = EXCLUDED.quando_registrar,
  updated_at = NOW();
