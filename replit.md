# DRIP. — AI-Powered Outfit Rating App

## Overview

pnpm workspace monorepo for **DRIP.**, an AI-powered outfit rating mobile app. Users take mirror selfies, get detailed outfit analysis with scores, style archetypes, upgrade recommendations, and celebrity style matches.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **AI**: OpenAI GPT-5.2 (vision) via Replit AI Integrations
- **Auth**: JWT (jsonwebtoken) + bcrypt
- **Image processing**: sharp (resize/compress uploads)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server (DRIP. backend)
│   └── drip-app/           # Expo React Native mobile app (DRIP. frontend)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
│   └── src/
│       └── seed-outfits.ts # Seeds 33 curated outfits into DB
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

- **users** — id, email, username, passwordHash (nullable for social-only users), authProvider (email/google/apple), isPremium, totalScans, highestScore, avgScore, timestamps
- **scans** — id, userId, imageHash (SHA-256 for dupe detection), imageUrl, overallScore, scores (JSON: fit/color/coherence/trend/signature), styleArchetype, gender, upgradeRecommendations (JSON), celebrityMatch (JSON), celebrityImageUrl (Wikipedia image), similarQueries (JSON), timestamps
- **curated_outfits** — id, imageUrl, styleArchetype, gender, tags, description (legacy, no longer used for similar outfits display)

## API Endpoints

All routes are prefixed with `/api`:

### Auth
- `POST /auth/register` — Create account (email, username, password) → JWT token + user
- `POST /auth/login` — Login (email, password) → JWT token + user
- `POST /auth/social` — Social login via Google or Apple (provider, idToken) → JWT token + user (creates account if new email, links if existing)
- `GET /auth/me` — Get current user profile (requires auth)

### Scan
- `POST /scan` — Upload outfit image (multipart form `image` field) → AI analysis with overall score, breakdown scores, style archetype, upgrade recommendations, celebrity match (requires auth)
- `GET /scans` — Get scan history for current user (requires auth)
- `GET /scans/:id` — Get full scan result by ID (requires auth, ownership check)
- `DELETE /scans/:id` — Delete a scan and its image file (requires auth, ownership check)

### Style DNA
- `GET /style-dna` — Get style profile (unlocked after 5 scans, aggregates archetype distribution, avg scores, style traits) (requires auth)

### Similar Outfits (Legacy)
- `GET /similar/:scanId` — Get curated outfits similar to a scan's style archetype (legacy; result screen now uses similarQueries from scan data directly)

### Health
- `GET /healthz` — Health check

## AI Integration

Uses OpenAI GPT-5.2 vision via Replit AI Integrations proxy:
- `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY` are auto-provisioned
- 30-second timeout with fallback system: if OpenAI fails/times out, returns one of 6 pre-built fallback results
- AI response validation: malformed responses auto-fallback to pre-built results
- Image is base64-encoded and sent as a vision message
- AI returns structured JSON: overallScore, scores breakdown, styleArchetype, gender, upgradeRecommendations, celebrityMatch

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection (auto-provisioned by Replit)
- `JWT_SECRET` — Secret for JWT signing
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — OpenAI proxy URL (auto-provisioned)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI proxy key (auto-provisioned)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

- **Always typecheck from the root** — run `pnpm run typecheck`
- **`emitDeclarationOnly`** — only `.d.ts` files during typecheck; JS bundling by esbuild/tsx/vite
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server for DRIP. Routes in `src/routes/`:
- `auth/` — register, login, social (Google/Apple OAuth), me (JWT + bcrypt)
- `scan/` — image upload (multer + sharp), OpenAI vision analysis, fallback system
- `style/` — style DNA aggregation, similar outfits
- `src/middlewares/auth.ts` — JWT auth middleware
- `src/lib/fallback-results.ts` — 6 pre-built fallback results for AI failures

Dependencies: `@workspace/db`, `@workspace/api-zod`, `bcrypt`, `sharp`, `jsonwebtoken`, `multer`, `openai`

### `lib/db` (`@workspace/db`)

Database layer. Drizzle ORM with PostgreSQL.
- Tables: `users`, `scans`, `curatedOutfits`
- Push schema: `pnpm --filter @workspace/db run push`

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI 3.1 spec and Orval codegen config.
- Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from OpenAPI spec.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client.

### `artifacts/drip-app` (`@workspace/drip-app`)

Expo React Native mobile app. "Editorial Noir" design aesthetic — pure black backgrounds, Syne (display) + Outfit (sans) fonts, white accents.

**Navigation:**
- Splash screen (`app/index.tsx`) → Auth flow (`app/(auth)/login.tsx`) → Tabs
- 3 tabs: Camera/Home, Archive, Style DNA
- Modal screens: Analyzing, Result, Settings, Premium

**Key packages:** expo-camera, expo-image-picker, expo-secure-store, expo-auth-session, expo-crypto, expo-apple-authentication, react-native-svg, expo-linear-gradient
**API client:** Uses generated hooks from `@workspace/api-client-react` (`setBaseUrl` + `setAuthTokenGetter`)
**Auth:** JWT stored via expo-secure-store, token getter wired to API client. Supports Google Sign-In (via expo-auth-session) and Apple Sign-In (via expo-apple-authentication on iOS)
**Demo mode:** 5x logo tap unlocks demo features

### `scripts` (`@workspace/scripts`)

Utility scripts. Run via `pnpm --filter @workspace/scripts run <script>`.
- `seed-outfits` — Seeds 33 curated outfits into the database
