# ADEVERSE

**The World Within Your World**  
*ONE LIFE. MANY EXPERIENCES. UNLIMITED POSSIBILITIES.*

ADEVERSE is a private, owner-controlled personal digital universe. It is being developed as a modular, mobile-first web application that will grow from a secure foundation into connected personal departments, creative studios, learning spaces and immersive experiences.

## Current foundation
- React + TypeScript + Vite application shell
- Responsive owner dashboard and department directory
- Initial department catalogue and roadmap-oriented navigation
- Vercel single-page application rewrite
- No live authentication, database, AI, media storage or 3D world is claimed as implemented yet

## Local development
```bash
npm install
npm run dev
npm run build
```

## Deployment
The production hosting target is **Vercel**. Connect this repository and deploy the `main` branch. The `vercel.json` rewrite supports client-side routes.

## Planned architecture
- Supabase: authentication, PostgreSQL database and private object storage
- OpenRouter: permission-aware AI services
- Three.js / React Three Fiber: future immersive 3D environment
- GitHub: source control and reviewable milestones

## Privacy principles
- Private by default
- Owner-controlled access
- Guest access only through explicit, limited invitations
- Secrets and API keys must be stored in environment variables, never committed to Git

## Development status
Foundation milestone 01 is in progress. The dashboard is a frontend shell; features will be connected incrementally and tested before being marked active.
