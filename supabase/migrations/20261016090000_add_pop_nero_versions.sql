-- Migração aditiva para Controle de Versões dos POPs NeRo e rastreabilidade documental
-- Adiciona colunas revisao e data_revisao na tabela public.pop_nero
-- Adiciona coluna pops_versoes na tabela public.eventos
-- Preenche seed inicial de governança com Rev. 01 e data plausível para os 56 POPs

ALTER TABLE public.pop_nero
  ADD COLUMN IF NOT EXISTS revisao text NOT NULL DEFAULT 'Rev. 01',
  ADD COLUMN IF NOT EXISTS data_revisao date NOT NULL DEFAULT '2026-01-15';

ALTER TABLE public.eventos
  ADD COLUMN IF NOT EXISTS pops_versoes jsonb DEFAULT '[]'::jsonb;

-- Garantir que os registros existentes recebam o seed inicial de governança documental
UPDATE public.pop_nero
SET
  revisao = COALESCE(NULLIF(revisao, ''), 'Rev. 01'),
  data_revisao = COALESCE(data_revisao, '2026-01-15'::date)
WHERE revisao IS NULL OR data_revisao IS NULL OR revisao = '';
