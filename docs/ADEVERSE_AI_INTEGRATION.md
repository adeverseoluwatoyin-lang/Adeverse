# ADEVERSE AI integration — Phase 1

## What this phase establishes
- One central ADEVERSE AI workspace with a shared provider gateway.
- Fourteen specialised assistant profiles: Personal AI, Personal Secretary, Academic, Islamic Learning, Science & Research, Software Development, Tiling & Business, Creative, Video Production, Photo Editing, Learning Coach and Personal Development.
- Founder-only authentication enforced by the Edge Function against `app_access.role = owner`; client-side visibility is not treated as security.
- Private, owner-scoped conversations, messages and saved-memory records protected by Supabase RLS.
- Searchable recent conversation list, conversation loading and deletion.
- Server-side AI credentials. No provider key is placed in browser code or committed to Git.

## Provider configuration
OpenRouter is the selected AI provider. The Edge Function uses the OpenRouter chat-completions endpoint by default; the exact model remains configurable.

Configure these Supabase Edge Function secrets:
- `AI_API_KEY` — provider API key.
- `AI_MODEL` — exact model identifier supported by that provider.
- `AI_API_URL` — optional; defaults to `https://openrouter.ai/api/v1/chat/completions`.
- `APP_BASE_URL` — the exact deployed ADEVERSE origin, with no trailing slash.

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to deployed Edge Functions. Never expose the service-role key in Vite environment variables.

## Deployment sequence
1. Apply `supabase/migrations/017_adeverse_ai_foundation.sql` to the ADEVERSE Supabase project.
2. Set the Edge Function secrets listed above.
3. Deploy the `adeverse-ai` Edge Function.
4. Deploy the web app after the GitHub Actions build succeeds.
5. Sign in with the founder account and test the central Personal AI conversation.

## Current boundaries
- AI is not yet connected to departmental records or able to perform actions in departments. This is intentional: department integrations come only after the shared engine and access boundaries are validated.
- Virtual Friend and Virtual Girlfriend are fictional adult companion profiles. The companion foundation stores character persona, emotional-state data, relationship stage, memories and interaction events. The AI gateway loads the selected companion's profile and shared memories to shape replies. A second OpenRouter model pass updates persistent emotional signals (mood, energy, trust, affection and stress), relationship stage and durable shared memories. The full Virtual Universe integration will embody these companions as explorable 3D characters with facial expressions, body language, voice, animations, autonomous routines, social interactions, world-aware memories and evolving friendships/romance.\n- The first UI release is text-chat focused. Voice, file/image input, richer memory controls, and department-specific tool permissions remain subsequent integration work.
- The assistant does not automatically ingest all ADEVERSE records. Only conversation history and explicitly saved memory records are supplied to the model.
- Do not use the Islamic assistant as a replacement for qualified scholarship or the science assistant as a substitute for validated research.
