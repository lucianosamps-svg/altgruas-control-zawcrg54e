-- Bucket de armazenamento 'fotos' para imagens de atendimento de campo e eventos
-- Cria o bucket se não existir com acesso público
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'fotos',
  'fotos',
  true,
  15728640, -- 15MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = true;

-- Políticas de Storage para o bucket 'fotos'
DROP POLICY IF EXISTS "permitir_leitura_publica_fotos" ON storage.objects;
CREATE POLICY "permitir_leitura_publica_fotos" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'fotos');

DROP POLICY IF EXISTS "permitir_upload_fotos" ON storage.objects;
CREATE POLICY "permitir_upload_fotos" ON storage.objects
  FOR INSERT TO authenticated, anon
  WITH CHECK (bucket_id = 'fotos');

DROP POLICY IF EXISTS "permitir_update_fotos" ON storage.objects;
CREATE POLICY "permitir_update_fotos" ON storage.objects
  FOR UPDATE TO authenticated, anon
  USING (bucket_id = 'fotos');

DROP POLICY IF EXISTS "permitir_delete_fotos" ON storage.objects;
CREATE POLICY "permitir_delete_fotos" ON storage.objects
  FOR DELETE TO authenticated, anon
  USING (bucket_id = 'fotos');
