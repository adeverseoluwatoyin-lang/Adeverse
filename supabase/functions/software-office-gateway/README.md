# Software Development Office — Phase 1 setup

## 1. Apply the database migration
Run `supabase/migrations/202612250001_software_development_phase1.sql` once in the ADEVERSE Supabase SQL Editor. It creates the private project registry, milestones and task tables with owner-scoped RLS.

## 2. Deploy the Edge Function
Deploy `supabase/functions/software-office-gateway/index.ts` as a Supabase Edge Function named exactly `software-office-gateway`. The app calls this function by that name.

## 3. Add Edge Function secrets
Set these in Supabase → Edge Functions → Secrets. Never put their values in the React app or GitHub:
- `SOFTWARE_OFFICE_OWNER_USER_ID` — the owner's Supabase Auth user UUID.
- `GITHUB_TOKEN` — GitHub fine-grained token with read-only repository metadata, contents, commits and branches access for the repositories to manage.
- `VERCEL_TOKEN` — Vercel token with read access to the relevant projects and deployments.
- `VERCEL_TEAM_ID` — optional; required for team-scoped Vercel projects.
- `OPENROUTER_API_KEY` — OpenRouter API key for the engineering assistant.
- `OPENROUTER_MODEL` — optional; defaults to `openai/gpt-4o-mini`.

Supabase provides `SUPABASE_URL` and `SUPABASE_ANON_KEY` to Edge Functions automatically. The gateway validates the signed-in user and checks the owner UUID before allowing provider requests.

## 4. Vercel project mapping
In the Software Development Office, register or update each project with its Vercel Project ID. The Vercel monitor uses that ID to retrieve actual deployment records. CampusPlug NG remains intentionally unlinked until its repository and Vercel project are verified.

## 5. Verify
- Sign in to ADEVERSE.
- Open Software Development Office → Project Registry; confirm the cloud project list loads.
- Open GitHub & Code Lab; choose a project and fetch repository data.
- Add the Vercel Project ID and check deployments.
- Open AI Development Assistant and submit a small test question.

If the migration has not been applied, the registry will show the database error instead of silently claiming cloud sync is active.