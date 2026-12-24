-- Migration 0004: Supabase Storage Bucket & Policies for Custom Watches
-- Target Project: custom-watches (xnvkvjetdpghgkvatjcx)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'media_public_read'
  ) THEN
    CREATE POLICY "media_public_read"
      ON storage.objects FOR SELECT
      TO anon, authenticated
      USING (bucket_id = 'media');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'media_admin_insert'
  ) THEN
    CREATE POLICY "media_admin_insert"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'media' AND public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'media_admin_update'
  ) THEN
    CREATE POLICY "media_admin_update"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (bucket_id = 'media' AND public.is_admin())
      WITH CHECK (bucket_id = 'media' AND public.is_admin());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'media_admin_delete'
  ) THEN
    CREATE POLICY "media_admin_delete"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (bucket_id = 'media' AND public.is_admin());
  END IF;
END $$;
