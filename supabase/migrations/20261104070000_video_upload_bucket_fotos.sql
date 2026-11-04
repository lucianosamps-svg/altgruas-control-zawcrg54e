-- v0.0.179 — Vídeo da galeria como mídia anexa de registro/atendimento
--
-- O bucket `fotos` (criado em 20261029023000_create_bucket_fotos_storage) limita
-- tamanho a 15 MB e mime types somente de imagem. Um vídeo típico de celular tem
-- 20–60 MB, então o upload de vídeo falharia no bucket existente.
--
-- Ação: eleva o limite de tamanho do bucket `fotos` para 100 MB e libera os mime
-- types de vídeo comuns (mp4/mov/webm/3gpp). Fotos continuam passando por lá.
-- Nenhuma tabela é alterada; as políticas RLS de INSERT/UPDATE do bucket já
-- existem e não dependem do mime type.

update storage.buckets
set file_size_limit = 104857600,
    allowed_mime_types = array[
      'image/jpeg', 'image/png', 'image/webp', 'image/jpg',
      'video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp'
    ]
where name = 'fotos';
