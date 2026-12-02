# Implemented Features

- Upgraded the managed React Native app in `mobile/` to Expo SDK 58, including the compatible React Native 0.88, React 19.3, Expo Router, and Expo native module versions.
- Adapted tab icon colors and OTP input refs/events to React Native 0.88's strict TypeScript API, and recorded the Node 22 runtime required by Expo SDK 58.
- Kept Supabase authentication in SecureStore on native devices while using Supabase's browser or server storage defaults for web rendering.
- Kept the native address picker map on iOS and Android, added coordinate entry for web, and removed an unnamed root stack screen that SDK 58 treated as an invalid route.
- Migrated the splash screen configuration to the `expo-splash-screen` config plugin required by the SDK 57 app configuration schema.
- Started the local Supabase stack required by the mobile development environment and aligned OTP requests with the mobile publishable key.
- Added `npm run storage:restore` to upload and verify the 20 real files committed under `supabase/storage-assets/` into local Supabase Storage. The repository uses the exact bucket and object paths from the seeded database, including `users/profile-images/`. The command supports `--dry-run` and accepts only a loopback Supabase URL.
- Fixed registration, OTP verification, and resend to call the configured Supabase project's Edge Functions through a shared Axios client, with publishable keys supplied in the `apikey` header and legacy JWT keys supported.
- Switched the Edge Function admin client to Supabase's runtime-injected URL and service-role key, removing stale custom production overrides from the local functions environment.
- Normalized registration and verification errors to strings so structured API failures display a message instead of crashing React Native. Added focused regression tests for error handling and Edge Function configuration.
- Verified local OTP generation, invalid-code rejection, successful verification and OTP consumption, and resend against the running local stack; confirmed local database writes and removed the synthetic test OTP records afterward.
- Verified the registration flow on the running Android emulator: registration opened phone verification, an invalid OTP displayed a readable error without a React crash, resend restarted the countdown, and a valid OTP opened the create-password screen. Removed the synthetic test OTP records without creating an account.
- Validated the registration fixes with 11 regression tests, mobile TypeScript checking, Android/iOS/web Expo export, the server build, and Git whitespace checks. Stopped the development app after emulator testing.
