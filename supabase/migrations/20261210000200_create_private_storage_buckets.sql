-- YCS Migration 0007
-- Provision private non-public Supabase Storage buckets for candidate CVs,
-- client compliance contracts, and generated INR/GST statements.

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'ycs-candidate-cvs',
    'ycs-candidate-cvs',
    false,
    10485760,
    ARRAY[
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'ycs-compliance-contracts',
    'ycs-compliance-contracts',
    false,
    10485760,
    ARRAY[
      'application/pdf',
      'image/png',
      'image/jpeg'
    ]
  ),
  (
    'ycs-generated-statements',
    'ycs-generated-statements',
    false,
    10485760,
    ARRAY['application/pdf', 'text/csv']
  )
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Deny all unauthenticated public object reads; server routes generate short-lived signed URLs.
DROP POLICY IF EXISTS ycs_private_buckets_service_only ON storage.objects;
CREATE POLICY ycs_private_buckets_service_only
  ON storage.objects
  FOR ALL TO service_role
  USING (
    bucket_id IN (
      'ycs-candidate-cvs',
      'ycs-compliance-contracts',
      'ycs-generated-statements'
    )
  )
  WITH CHECK (
    bucket_id IN (
      'ycs-candidate-cvs',
      'ycs-compliance-contracts',
      'ycs-generated-statements'
    )
  );

COMMIT;
