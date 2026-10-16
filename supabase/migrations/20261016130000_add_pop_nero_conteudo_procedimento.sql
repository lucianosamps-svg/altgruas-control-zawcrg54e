-- Migração para suporte a Conteúdo Completo dos POPs NeRo:
-- Diagnóstico (situação), Avaliação de Risco, Solução / Procedimento Operacional Padrão e Anexo PDF oficial.

ALTER TABLE public.pop_nero
  ADD COLUMN IF NOT EXISTS avaliacao_risco TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS solucao_procedimento TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS anexo_pdf_url TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS anexo_pdf_nome TEXT DEFAULT NULL;

COMMENT ON COLUMN public.pop_nero.avaliacao_risco IS 'Avaliação de risco técnico do POP conforme NeRo (editável por admin/gestor)';
COMMENT ON COLUMN public.pop_nero.solucao_procedimento IS 'Solução / Procedimento Operacional Padrão proposto para a situação de risco (editável por admin/gestor)';
COMMENT ON COLUMN public.pop_nero.anexo_pdf_url IS 'URL do documento oficial do POP em PDF (Supabase Storage altgruas-arquivos)';
COMMENT ON COLUMN public.pop_nero.anexo_pdf_nome IS 'Nome original do arquivo PDF anexado';
