CREATE POLICY "Users can select their own profile images for deletion"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  storage.allow_only_operation('storage.object.delete_many')
  AND bucket_id = 'users'
  AND (storage.foldername(name))[1] = 'profile-images'
  AND (storage.foldername(name))[2] = (SELECT auth.uid()::text)
  AND array_length(storage.foldername(name), 1) = 2
);
