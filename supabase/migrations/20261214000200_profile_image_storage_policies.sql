CREATE POLICY "Users can upload their own profile images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'users'
  AND (storage.foldername(name))[1] = 'profile-images'
  AND (storage.foldername(name))[2] = (SELECT auth.uid()::text)
  AND array_length(storage.foldername(name), 1) = 2
  AND storage.extension(name) IS NOT NULL
);

CREATE POLICY "Users can delete their own profile images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'users'
  AND (storage.foldername(name))[1] = 'profile-images'
  AND (storage.foldername(name))[2] = (SELECT auth.uid()::text)
  AND array_length(storage.foldername(name), 1) = 2
);
