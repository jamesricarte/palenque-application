ALTER POLICY "Enable insert for users based on user_id"
ON "public"."users"
TO "authenticated"
WITH CHECK ((SELECT "auth"."uid"()) = "user_id");
