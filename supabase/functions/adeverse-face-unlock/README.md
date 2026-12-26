# ADEVERSE Face Unlock setup

This feature uses WebAuthn/passkeys. The phone's secure authenticator performs the biometric or screen-lock check. ADEVERSE does **not** receive or store a face image, fingerprint image, or biometric template.

## 1. Apply the database migration

Run `supabase/migrations/202612260007_adeverse_face_unlock.sql` once in the ADEVERSE Supabase SQL Editor.

The migration creates an owner-scoped credential registry and a challenge table. Public-key credentials are stored; challenge rows are writable only by the Edge Function service role.

## 2. Deploy the Edge Function

Deploy `supabase/functions/adeverse-face-unlock/index.ts` as a Supabase Edge Function named exactly:

`adeverse-face-unlock`

Keep JWT verification enabled. The function uses the standard Supabase Edge Function environment values `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.

## 3. Deploy the web app

Push the repository changes to the production branch and wait for a successful Vercel build. Open ADEVERSE over HTTPS, sign in, and use the fingerprint icon in the top bar to open Face Unlock.

## 4. Test

1. Choose **Enrol this device** and complete the phone's native verification prompt.
2. Confirm the device appears in the enrolled list.
3. Refresh the list and confirm it remains.
4. Remove the credential and confirm it disappears.
5. Confirm password sign-in remains available.

## Important scope

This first release implements credential enrolment, listing and removal. It does not yet replace Supabase password sign-in or automatically unlock a fresh browser session. That requires a separate, carefully tested authentication/session hand-off. A device may offer face recognition, fingerprint, PIN or another screen-lock method depending on its hardware, OS and browser.
