# IYCON Template Headquarters

Standalone public organisational design and document workspace in the ADEVERSE repository.

## Features
- Responsive template library, search, departments, favourites, grid/list views and document previews.
- Document Studio with editable official documents and Word, PDF and PNG exports.
- Poster Maker and Invitation Card Maker with editable layouts and PNG/PDF downloads.
- Public Executives and Members directories.
- Two-logo branding support.
- Installable PWA with an offline app shell, plus Android APK workflow.

## Supabase setup — required for shared data
1. Open the Supabase SQL Editor for the project you want this app to use.
2. Run `supabase/migrations/001_public_shared_workspace.sql`.
3. In the separate Vercel project, add:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase publishable/anon key
4. Redeploy the standalone Vercel project.

The app has no sign-in screen by design. The SQL intentionally grants public read, insert, update and delete access to the app's tables and public media bucket. Anyone with the URL can change or delete shared records and upload media. Do not store confidential or sensitive information; use public-facing directory details only.

Without the Supabase environment variables and migration, the app falls back to this device's local storage. Cloud sharing will not work until both setup steps are completed.

## Vercel deployment
Create a separate Vercel project from this same GitHub repository and set **Root Directory** to `apps/iycon-template-headquarters`. Framework: Vite. Build command: `npm run build`; output directory: `dist`. Do not change ADEVERSE's root project settings.

## Android APK
The workflow at `.github/workflows/iycon-template-headquarters-android.yml` builds an Android APK when this app folder changes or the workflow is manually run. The APK is Android-only. iPhone users should use the PWA in Safari and choose Share → Add to Home Screen.
