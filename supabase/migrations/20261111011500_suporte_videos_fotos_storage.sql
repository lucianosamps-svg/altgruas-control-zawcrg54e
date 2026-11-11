-- Migração para suporte completo a fotos e vídeos de relatórios de atendimento e eventos
-- Permite mídias de vídeo e imagens ampliadas no bucket fotos
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'video/3gpp',
    'video/x-m4v'
  ]
WHERE id = 'fotos';

-- Políticas de RLS para o bucket fotos (garante upload por authenticated e visualização pública)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'fotos_storage_insert_authenticated'
  ) THEN
    CREATE POLICY "fotos_storage_insert_authenticated"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'fotos');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'fotos_storage_update_authenticated'
  ) THEN
    CREATE POLICY "fotos_storage_update_authenticated"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (bucket_id = 'fotos')
      WITH CHECK (bucket_id = 'fotos');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND policyname = 'fotos_storage_select_public'
  ) THEN
    CREATE POLICY "fotos_storage_select_public"
      ON storage.objects FOR SELECT
      TO public
      USING (bucket_id = 'fotos');
  END IF;
END $$;

-- Coluna opcional tipo_midia na tabela fotos (caso não exista)
ALTER TABLE public.fotos ADD COLUMN IF NOT EXISTS tipo_midia TEXT DEFAULT 'foto';
ALTER TABLE public.fotos ADD COLUMN IF NOT EXISTS nome_arquivo TEXT;
ALTER TABLE public.fotos ADD COLUMN IF NOT EXISTS tamanho_bytes BIGINT;
ALTER TABLE public.fotos ADD COLUMN IF NOT EXISTS duracao_segundos INTEGER;

-- Comentário para rastreabilidade
COMMENT ON COLUMN public.fotos.tipo_midia IS 'Tipo da mídia registrada: foto ou video';
