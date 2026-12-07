-- ============================================================================
-- AURELIA GLOBAL UNIVERSITY — STORAGE BUCKETS & ACCESS POLICIES
-- Migration: 003_storage_buckets.sql
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', TRUE, 2097152, ARRAY['image/jpeg','image/png','image/webp']),
  ('course-media', 'course-media', TRUE, 52428800, ARRAY['image/jpeg','image/png','image/webp','video/mp4','video/webm']),
  ('lesson-resources', 'lesson-resources', FALSE, 26214400, ARRAY['application/pdf','text/plain','text/markdown','application/zip']),
  ('submissions', 'submissions', FALSE, 15728640, ARRAY['application/pdf','text/plain','text/markdown','application/zip','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('certificates', 'certificates', FALSE, 5242880, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Avatars: users can upload/update only inside their own user_id folder
CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "avatars_owner_write" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Submissions: strictly private to student owner, course instructor, or admin
CREATE POLICY "submissions_private_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'submissions'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.is_admin()
    )
  );

CREATE POLICY "submissions_student_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'submissions'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
