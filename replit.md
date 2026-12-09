# GEM Mosaic

Adaptive, personalized museum journey companion web app for the Grand Egyptian Museum (GEM) Hackathon ("Your GEM, Your Way" — One Museum. Millions of Perspectives.).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from `lib/api-spec/openapi.yaml`
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite (`artifacts/gem-mosaic`), Tailwind CSS, wouter, TanStack Query, Framer Motion, Recharts
- API: Express 5 (`artifacts/api-server`), Zod validation (`@workspace/api-zod`)
- DB: PostgreSQL + Drizzle ORM (`lib/db/src/schema/gemMosaic.ts`)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI 3.1 contract for museum catalog, Visual DNA, journeys, dynamic replanning, keepsakes, and operational analytics
- `lib/db/src/schema/gemMosaic.ts` — Drizzle tables (`dna_profiles`, `journeys`)
- `artifacts/api-server/src/lib/gemData.ts` — 14 curated GEM stops with 6D vectors, 6 perspective lenses each, Look Up prompts, verified Access Gates (Gates 1–10 from GEM Layout + Access PDF), demonstration schedule, and Source Registry
- `artifacts/api-server/src/lib/dnaEngine.ts` — Uncertainty-aware Adaptive Visual DNA pairwise preference estimator and active pair selector
- `artifacts/api-server/src/lib/journeyEngine.ts` — Discovery Balance, Fairness-Aware Group Harmony, Narrative Thread, Dynamic Replanning, Visual DNA evolution, and Mosaic Keepsake generator
- `artifacts/api-server/src/routes/` — Express routers (`museum.ts`, `dna.ts`, `journeys.ts`, `analytics.ts`)
- `artifacts/gem-mosaic/` — Mobile-first React PWA frontend (7 routes: `/`, `/discover`, `/plan`, `/journey/:id`, `/keepsake/:id`, `/explore`, `/insights`)

## Architecture decisions

- **Deterministic, explainable personalization without external LLMs:** Adaptive Visual DNA uses an uncertainty-aware pairwise estimator starting from a uniform prior across 6 dimensions, selecting the highest-information-gain pair each round.
- **Verified vs. demonstration data transparency:** Access gates (Gates 1–10) and campus zones are grounded directly in the attached `GEM_Layout_+_Access_1796851156237.pdf`; crowd levels, dwell/walking estimates, and daily schedule windows are explicitly labeled as demonstration/simulated data and tracked in `/explore` via the Source Registry.
- **Zero-login, offline-resilient visit flow:** Visitors start immediately without accounts; generated journeys cache in browser storage so the companion remains usable in weak-signal galleries.

## Product

- **Adaptive Visual DNA (`/discover`)**: 3–4 quick visual (or accessible text-only) comparisons producing a 6D fingerprint, derived explorer title, and editable sliders, with one-device pass-the-phone group mode.
- **Journey Setup (`/plan`)**: Time budget, verified GEM entry gate, first-time/returning status, 5 accessibility & child-friendly toggles, and dining options.
- **Active Companion (`/journey/:id`)**: Narrative Thread, Discovery Balance, Fairness-Aware Group Harmony (Crossroads, Your Moment, Shared Discovery), interactive GEM site map, per-member perspective switcher, Web Speech API audio narration, Look Up prompts, gentle Visual DNA evolution with consent-based suggestions, and one-tap Dynamic Replanning.
- **Mosaic Keepsake (`/keepsake/:id`)**: Shareable/printable end-of-visit visual summary comparing initial vs. evolved Visual DNA and a privacy-preserving Chapter 2 continuation code.
- **Explore & Insights (`/explore`, `/insights`)**: Full 14-stop catalog, verified gates, Source Registry, and aggregated anonymous operational analytics.
