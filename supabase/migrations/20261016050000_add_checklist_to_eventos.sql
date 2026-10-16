-- Migration: 20261016050000_add_checklist_to_eventos.sql
-- Adiciona coluna checklist jsonb na tabela eventos para suportar checklists digitais NR-18 / NR-35

ALTER TABLE public.eventos
  ADD COLUMN IF NOT EXISTS checklist JSONB DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.eventos.checklist IS 'Itens avaliados no checklist de inspeção NR-18/NR-35 (id, categoria, norma, item, status, observacao)';
